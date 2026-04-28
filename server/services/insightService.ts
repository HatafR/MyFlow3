import type {
  EnrichedTransaction,
  InsightData,
  CategoryBreakdown,
  MonthlyBreakdown,
  DashboardStats,
} from '@/types';
import { CATEGORY_META, ALL_CATEGORIES } from '@/lib/utils/categories';
import { dateToMonthKey, monthKeyToLabel } from '@/lib/utils/format';

export function computeDashboardStats(txs: EnrichedTransaction[]): DashboardStats {
  const outTxs = txs.filter((t) => t.direction === 'out');

  const totalSpentIdr = outTxs.reduce((s, t) => s + (t.value_idr ?? 0), 0);
  const totalGasIdr = txs.reduce((s, t) => s + (t.gas_cost_idr ?? 0), 0);
  const totalGasEth = txs.reduce((s, t) => s + t.gas_cost_eth, 0);

  const categoryCount: Record<string, number> = {};
  for (const tx of txs) {
    const cat = tx.category?.name ?? tx.auto_category;
    categoryCount[cat] = (categoryCount[cat] ?? 0) + 1;
  }
  const topCategory = Object.entries(categoryCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Other';

  return {
    totalSpentIdr,
    totalGasIdr,
    totalGasEth,
    txCount: txs.length,
    avgTxValueIdr: outTxs.length ? totalSpentIdr / outTxs.length : 0,
    topCategory,
  };
}

export function computeInsightData(txs: EnrichedTransaction[]): InsightData {
  // ── Category Breakdown ────────────────────────────────
  const catMap: Record<string, { count: number; totalIdr: number }> = {};
  for (const tx of txs) {
    const cat = tx.category?.name ?? tx.auto_category;
    if (!catMap[cat]) catMap[cat] = { count: 0, totalIdr: 0 };
    catMap[cat].count++;
    catMap[cat].totalIdr += tx.value_idr ?? 0;
  }

  const totalIdr = Object.values(catMap).reduce((s, c) => s + c.totalIdr, 0);

  const categoryBreakdown: CategoryBreakdown[] = Object.entries(catMap)
    .map(([name, data]) => ({
      category: name,
      icon: CATEGORY_META[name as keyof typeof CATEGORY_META]?.icon ?? '📦',
      color: CATEGORY_META[name as keyof typeof CATEGORY_META]?.color ?? '#6B7280',
      count: data.count,
      totalIdr: data.totalIdr,
      percentage: totalIdr > 0 ? (data.totalIdr / totalIdr) * 100 : 0,
    }))
    .sort((a, b) => b.totalIdr - a.totalIdr);

  // ── Monthly Breakdown ─────────────────────────────────
  const monthMap: Record<string, { totalIdr: number; gasIdr: number; txCount: number }> = {};
  for (const tx of txs) {
    const key = dateToMonthKey(tx.block_timestamp);
    if (!monthMap[key]) monthMap[key] = { totalIdr: 0, gasIdr: 0, txCount: 0 };
    monthMap[key].totalIdr += tx.value_idr ?? 0;
    monthMap[key].gasIdr += tx.gas_cost_idr ?? 0;
    monthMap[key].txCount++;
  }

  const monthlyBreakdown: MonthlyBreakdown[] = Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, data]) => ({
      month: key,
      label: monthKeyToLabel(key),
      ...data,
    }));

  // ── Top Spending ──────────────────────────────────────
  const topSpend = [...txs]
    .filter((t) => t.direction === 'out' && t.value_idr !== null)
    .sort((a, b) => (b.value_idr ?? 0) - (a.value_idr ?? 0))
    .slice(0, 5);

  // ── Gas Analysis ──────────────────────────────────────
  const totalGasEth = txs.reduce((s, t) => s + t.gas_cost_eth, 0);
  const totalGasIdr = txs.reduce((s, t) => s + (t.gas_cost_idr ?? 0), 0);
  const avgGasPerTx = txs.length ? totalGasEth / txs.length : 0;
  const highestGasTx =
    txs.reduce<EnrichedTransaction | null>(
      (best, t) => (!best || t.gas_cost_eth > best.gas_cost_eth ? t : best),
      null
    );

  // Gas efficiency per hour (0-23)
  const hourlyGas: Record<number, { count: number; totalGasEth: number }> = {};
  for (let i = 0; i < 24; i++) hourlyGas[i] = { count: 0, totalGasEth: 0 };

  for (const tx of txs) {
    const hour = new Date(tx.block_timestamp).getHours();
    hourlyGas[hour].count++;
    hourlyGas[hour].totalGasEth += tx.gas_cost_eth;
  }

  const gasEfficiency = Object.entries(hourlyGas).map(([hour, data]) => ({
    hour: Number(hour),
    avgGasEth: data.count ? data.totalGasEth / data.count : 0,
    txCount: data.count,
  })).sort((a, b) => a.hour - b.hour);

  return {
    categoryBreakdown,
    monthlyBreakdown,
    topSpend,
    gasAnalysis: { totalGasEth, totalGasIdr, avgGasPerTx, highestGasTx, gasEfficiency },
  };
}
