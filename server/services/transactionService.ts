import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { fetchCovalentTransactions, normalizeCovalentTx } from '@/lib/api/covalent';
import { getHistoricalPrices } from '@/lib/api/coingecko';
import { autoCategorize } from '@/lib/utils/categories';
import { weiToEth, gasPriceToGwei, dateToMonthKey } from '@/lib/utils/format';
import { CHAIN_MAP, SUPPORTED_CHAINS } from '@/types';
import type { EnrichedTransaction, TransactionCache, TransactionNote, Category } from '@/types';
import { format, parseISO, startOfDay } from 'date-fns';

// ── Sync transactions from Covalent → Supabase ────────────

export async function syncTransactionsForWallet(
  walletAddress: string,
  chainIds: number[] = SUPPORTED_CHAINS.map((c) => c.id)
): Promise<{ synced: number; errors: string[] }> {
  const supabase = getSupabaseAdminClient();
  const address = walletAddress.toLowerCase();
  const errors: string[] = [];
  let synced = 0;

  for (const chainId of chainIds) {
    const chain = CHAIN_MAP[chainId];
    if (!chain) continue;

    try {
      const txs = await fetchCovalentTransactions({
        address,
        chainSlug: chain.slug,
        pageSize: 100,
      });

      if (!txs.length) continue;

      const rows = txs.map((tx) => ({
        ...normalizeCovalentTx(tx, chainId, address),
        token_symbol: chain.symbol,
      }));

      const { error } = await supabase
        .from('transactions_cache')
        .upsert(rows, { onConflict: 'tx_hash', ignoreDuplicates: false });

      if (error) {
        errors.push(`Chain ${chain.name}: ${error.message}`);
      } else {
        synced += rows.length;
      }
    } catch (e) {
      errors.push(`Chain ${chain.name}: ${String(e)}`);
    }
  }

  return { synced, errors };
}

// ── Cache fiat rates ───────────────────────────────────────

export async function cacheFiatRates(days = 90): Promise<void> {
  const supabase = getSupabaseAdminClient();

  const coinIds = [...new Set(SUPPORTED_CHAINS.map((c) => c.coingeckoId))];

  for (const coinId of coinIds) {
    const chain = SUPPORTED_CHAINS.find((c) => c.coingeckoId === coinId)!;
    try {
      const prices = await getHistoricalPrices(coinId, days);
      const rows = prices.map((p) => ({
        date: p.date,
        token_symbol: chain.symbol,
        price_idr: p.price_idr,
        price_usd: p.price_usd,
      }));

      await supabase
        .from('fiat_rates_cache')
        .upsert(rows, { onConflict: 'date,token_symbol', ignoreDuplicates: true });
    } catch {
      // Non-fatal — continue with other coins
    }
  }
}

// ── Build enriched transaction list ───────────────────────

export async function getEnrichedTransactions(
  walletAddress: string,
  supabaseClient: ReturnType<typeof getSupabaseAdminClient>
): Promise<EnrichedTransaction[]> {
  const address = walletAddress.toLowerCase();

  // 1. Fetch cached transactions
  const { data: txRows, error: txErr } = await supabaseClient
    .from('transactions_cache')
    .select('*')
    .eq('wallet_address', address)
    .order('block_timestamp', { ascending: false })
    .limit(500);

  if (txErr || !txRows?.length) return [];

  // 2. Fetch user notes + categories
  const { data: notes } = await supabaseClient
    .from('transaction_notes')
    .select('*, categories(*)')
    .eq('wallet_address', address);

  const noteMap = new Map<string, TransactionNote & { categories: Category | null }>(
    (notes ?? []).map((n: TransactionNote & { categories: Category | null }) => [n.tx_hash, n])
  );

  // 3. Fetch fiat rates
  const dateRange = {
    min: txRows[txRows.length - 1]?.block_timestamp?.slice(0, 10),
    max: txRows[0]?.block_timestamp?.slice(0, 10),
  };

  const { data: rates } = await supabaseClient
    .from('fiat_rates_cache')
    .select('*')
    .gte('date', dateRange.min ?? '2020-01-01')
    .lte('date', dateRange.max ?? new Date().toISOString().slice(0, 10));

  // Build date+symbol → price lookup
  const rateMap = new Map<string, number>();
  for (const rate of rates ?? []) {
    rateMap.set(`${rate.date}|${rate.token_symbol}`, rate.price_idr);
  }

  function getRate(timestamp: string, symbol: string): number | null {
    const date = timestamp.slice(0, 10);
    return rateMap.get(`${date}|${symbol}`) ?? null;
  }

  // 4. Merge and enrich
  const enriched: EnrichedTransaction[] = txRows.map((tx: TransactionCache) => {
    const note = noteMap.get(tx.tx_hash);
    const valueEth = weiToEth(tx.value_wei);
    const gasPriceGwei = gasPriceToGwei(tx.gas_price);
    const gasUsed = Number(tx.gas_used);
    const gasCostEth = (gasUsed * Number(tx.gas_price)) / 1e18;
    const symbol = tx.token_symbol ?? 'ETH';

    const priceIdr = getRate(tx.block_timestamp, symbol);
    const valueIdr = priceIdr ? valueEth * priceIdr : null;
    const gasCostIdr = priceIdr ? gasCostEth * priceIdr : null;

    const rawTx = tx.raw_data as any;
    const direction: 'in' | 'out' | 'self' =
      tx.from_address === address && tx.to_address === address
        ? 'self'
        : tx.from_address === address
        ? 'out'
        : 'in';

    return {
      tx_hash: tx.tx_hash,
      chain_id: tx.chain_id,
      block_timestamp: tx.block_timestamp,
      from_address: tx.from_address,
      to_address: tx.to_address,
      value_wei: tx.value_wei,
      value_eth: valueEth,
      value_idr: valueIdr,
      gas_used: gasUsed,
      gas_price_gwei: gasPriceGwei,
      gas_cost_eth: gasCostEth,
      gas_cost_idr: gasCostIdr,
      token_symbol: symbol,
      method_id: tx.method_id,
      auto_category: autoCategorize(rawTx),
      category: note?.categories ?? null,
      notes: note?.notes ?? null,
      direction,
    };
  });

  return enriched;
}
