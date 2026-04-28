import { Suspense } from 'react';
import { getSupabaseServerClient, getSupabaseAdminClient } from '@/lib/supabase/server';
import { getEnrichedTransactions } from '@/server/services/transactionService';
import { computeDashboardStats } from '@/server/services/insightService';
import { DashboardStats } from '@/components/layout/DashboardStats';
import { SpendingChart } from '@/components/charts/SpendingChart';
import { RecentTransactions } from '@/components/transactions/RecentTransactions';
import { SyncButton } from '@/components/wallet/SyncButton';
import { WalletGate } from '@/components/wallet/WalletGate';
import { StatCardSkeleton } from '@/components/ui/skeletons';

export const metadata = { title: 'Dashboard' };

async function DashboardContent() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return <WalletGate />;

  const walletAddress = (user.user_metadata?.wallet_address as string) ?? '';
  if (!walletAddress) return <WalletGate />;

  const adminClient = getSupabaseAdminClient();
  const transactions = await getEnrichedTransactions(walletAddress, adminClient);
  const stats = computeDashboardStats(transactions);

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Overview</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {transactions.length} transactions synced
          </p>
        </div>
        <SyncButton walletAddress={walletAddress} />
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
    </div>
  );
}

export default function DashboardPage() {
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
      <DashboardContent />
    </Suspense>
  );
}
