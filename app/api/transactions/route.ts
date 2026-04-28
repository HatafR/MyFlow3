import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient, getSupabaseAdminClient } from '@/lib/supabase/server';
import { getEnrichedTransactions } from '@/server/services/transactionService';

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get('address');

  if (!address || !/^0x[a-fA-F0-9]{40}$/i.test(address)) {
    return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
  }

  // Auth check
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const adminClient = getSupabaseAdminClient();
    const transactions = await getEnrichedTransactions(address.toLowerCase(), adminClient);
    return NextResponse.json(transactions);
  } catch (e) {
    console.error('[/api/transactions]', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
