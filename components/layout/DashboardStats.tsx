import { TrendingDown, Fuel, Hash, Tag } from 'lucide-react';
import { formatIDRCompact, formatEth } from '@/lib/utils/format';
import type { DashboardStats as Stats } from '@/types';

interface Props {
  stats: Stats;
}

export function DashboardStats({ stats }: Props) {
  const cards = [
    {
      label: 'Total Spent',
      value: formatIDRCompact(stats.totalSpentIdr),
      sub: `${stats.txCount} transactions`,
      icon: TrendingDown,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      label: 'Gas Spent',
      value: formatIDRCompact(stats.totalGasIdr),
      sub: formatEth(stats.totalGasEth, 5),
      icon: Fuel,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Avg Transaction',
      value: formatIDRCompact(stats.avgTxValueIdr),
      sub: 'per outbound tx',
      icon: Hash,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Top Category',
      value: stats.topCategory,
      sub: 'most frequent',
      icon: Tag,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-white rounded-2xl p-5 border border-slate-200 card-hover"
        >
          <div className="flex items-start justify-between mb-3">
            <p className="text-sm text-slate-500 font-medium">{card.label}</p>
            <div className={`p-2 rounded-xl ${card.bg}`}>
              <card.icon size={16} className={card.color} />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mb-1 truncate">{card.value}</p>
          <p className="text-xs text-slate-400">{card.sub}</p>
        </div>
      ))}
    </div>
  );
}
