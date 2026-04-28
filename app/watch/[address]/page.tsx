import { Suspense } from 'react';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { getEnrichedTransactions } from '@/server/services/transactionService';
import { computeDashboardStats } from '@/server/services/insightService';
import { DashboardStats } from '@/components/layout/DashboardStats';
import { SpendingChart } from '@/components/charts/SpendingChart';
import { RecentTransactions } from '@/components/transactions/RecentTransactions';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { StatCardSkeleton } from '@/components/ui/skeletons';

export const metadata = { title: 'Watch Address' };

async function WatchContent({ address }: { address: string }) {
  const adminClient = getSupabaseAdminClient();

  // Try to sync for this address first (ideally via an API or background job, but for now we just fetch existing cache).
  // In a real app, we might want to trigger a sync if it's the first time watching.
  const transactions = await getEnrichedTransactions(address, adminClient);
  
  if (transactions.length === 0) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-semibold text-slate-800">No data found</h2>
        <p className="text-slate-500 mt-2">
          We haven't indexed this address yet or it has no transactions.
        </p>
      </div>
    );
  }

  const stats = computeDashboardStats(transactions);

  // Fetch categories for read-only table mapping
  const { data: categories } = await adminClient
    .from('categories')
    .select('*')
    .is('user_id', null)
    .order('name');

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Watch Address</h1>
          <p className="text-slate-500 text-sm mt-0.5 font-mono">
            {address}
          </p>
        </div>
        <div className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold uppercase tracking-wide">
          Read Only
        </div>
      </div>

      {/* Stat cards */}
      <DashboardStats stats={stats} />

      {/* Charts + recent txs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SpendingChart transactions={transactions} />
        </div>
        <div>
          <RecentTransactions transactions={transactions.slice(0, 8)} />
        </div>
      </div>

      <div className="pt-8">
        <h2 className="text-xl font-bold text-slate-900 mb-4">All Transactions</h2>
        <TransactionTable
          transactions={transactions}
          categories={categories ?? []}
          walletAddress={address}
          readOnly={true}
        />
      </div>
    </div>
  );
}

export default async function WatchPage(props: { params: Promise<{ address: string }> }) {
  const params = await props.params;
  const address = params.address.toLowerCase();

  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-8 w-48 skeleton" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <StatCardSkeleton key={i} />)}
          </div>
        </div>
      }
    >
      <WatchContent address={address} />
    </Suspense>
  );
}
