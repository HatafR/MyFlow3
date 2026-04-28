'use server';

import { syncTransactionsForWallet, cacheFiatRates } from '@/server/services/transactionService';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { SUPPORTED_CHAINS } from '@/types';
import { revalidatePath } from 'next/cache';

interface SyncResult {
  success: boolean;
  synced: number;
  errors: string[];
  message: string;
}

export async function syncTransactions(walletAddress: string): Promise<SyncResult> {
  if (!walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
    return { success: false, synced: 0, errors: ['Invalid wallet address'], message: 'Invalid address' };
  }

  const address = walletAddress.toLowerCase();

  // Verify the authenticated user owns this wallet
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, synced: 0, errors: ['Unauthenticated'], message: 'Please connect wallet' };
  }

  try {
    // Check if cache is fresh (synced in last 5 min)
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: recentCache } = await supabase
      .from('transactions_cache')
      .select('cached_at')
      .eq('wallet_address', address)
      .gte('cached_at', fiveMinAgo)
      .limit(1);

    if (recentCache && recentCache.length > 0) {
      return {
        success: true,
        synced: 0,
        errors: [],
        message: 'Cache is fresh — no sync needed',
      };
    }

    const chainIds = SUPPORTED_CHAINS.map((c) => c.id);

    // Run sync + fiat cache in parallel
    const [syncResult] = await Promise.all([
      syncTransactionsForWallet(address, chainIds),
      cacheFiatRates(90),
    ]);

    revalidatePath('/');
    revalidatePath('/transactions');
    revalidatePath('/insights');

    return {
      success: true,
      synced: syncResult.synced,
      errors: syncResult.errors,
      message: `Synced ${syncResult.synced} transactions`,
    };
  } catch (e) {
    return {
      success: false,
      synced: 0,
      errors: [String(e)],
      message: 'Sync failed — please try again',
    };
  }
}
