import { Suspense } from 'react';
import { getSupabaseServerClient, getSupabaseAdminClient } from '@/lib/supabase/server';
import { getEnrichedTransactions } from '@/server/services/transactionService';
import { computeInsightData } from '@/server/services/insightService';
import { WalletGate } from '@/components/wallet/WalletGate';
import { CategoryDistributionChart } from '@/components/charts/CategoryDistributionChart';
import { GasEfficiencyChart } from '@/components/charts/GasEfficiencyChart';
import { StatCardSkeleton } from '@/components/ui/skeletons';

export const metadata = { title: 'Insights' };

async function InsightsContent() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <WalletGate />;

  const walletAddress = (user.user_metadata?.wallet_address as string) ?? '';
  if (!walletAddress) return <WalletGate />;

  const adminClient = getSupabaseAdminClient();
  const transactions = await getEnrichedTransactions(walletAddress, adminClient);
  
  if (transactions.length === 0) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-xl font-semibold text-slate-800">No data available</h2>
        <p className="text-slate-500 mt-2">Sync transactions to generate insights.</p>
      </div>
    );
  }

  const insights = computeInsightData(transactions);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Insights</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          Deep dive into your spending and gas efficiency
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Distribution Donut Chart */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Spending Distribution</h2>
          <CategoryDistributionChart data={insights.categoryBreakdown} />
        </div>

        {/* Gas Efficiency Bar Chart */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Gas Efficiency (by Hour)</h2>
          <GasEfficiencyChart data={insights.gasAnalysis.gasEfficiency} />
        </div>
      </div>
    </div>
  );
}

export default function InsightsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-8 w-48 skeleton" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 w-full skeleton rounded-3xl" />
            <div className="h-80 w-full skeleton rounded-3xl" />
          </div>
        </div>
      }
    >
      <InsightsContent />
    </Suspense>
  );
}
