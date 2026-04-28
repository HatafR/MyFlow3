import { Suspense } from 'react';
import { getSupabaseServerClient, getSupabaseAdminClient } from '@/lib/supabase/server';
import { getEnrichedTransactions } from '@/server/services/transactionService';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { WalletGate } from '@/components/wallet/WalletGate';

export const metadata = { title: 'Transactions' };

async function TransactionsContent() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <WalletGate />;

  const walletAddress = (user.user_metadata?.wallet_address as string) ?? '';
  if (!walletAddress) return <WalletGate />;

  // Fetch categories for the category selector
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .or(`user_id.is.null,user_id.eq.${user.id}`)
    .order('name');

  const adminClient = getSupabaseAdminClient();
  const transactions = await getEnrichedTransactions(walletAddress, adminClient);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Transactions</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          All on-chain activity across connected chains
        </p>
      </div>
      <TransactionTable
        transactions={transactions}
        categories={categories ?? []}
        walletAddress={walletAddress}
      />
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-48 skeleton" />
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 w-full skeleton rounded-xl" />
          ))}
        </div>
      }
    >
      <TransactionsContent />
    </Suspense>
  );
}
