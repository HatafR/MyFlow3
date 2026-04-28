import { Fuel, Zap, TrendingUp } from 'lucide-react';
import { formatIDRCompact, formatEth, shortenHash } from '@/lib/utils/format';
import { CHAIN_MAP } from '@/types';
import type { InsightData } from '@/types';

interface Props {
  gasAnalysis: InsightData['gasAnalysis'];
}

export function GasAnalysisCard({ gasAnalysis }: Props) {
  const { totalGasEth, totalGasIdr, avgGasPerTx, highestGasTx } = gasAnalysis;

  const stats = [
    {
      label: 'Total Gas Burned',
      value: formatIDRCompact(totalGasIdr),
      sub: formatEth(totalGasEth, 6),
      icon: Fuel,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Avg Gas / Tx',
      value: formatEth(avgGasPerTx, 7),
      sub: 'per transaction',
      icon: Zap,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
  ];

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 flex flex-col gap-4">
      <div>
        <h2 className="font-semibold text-slate-900">Gas Analysis</h2>
        <p className="text-sm text-slate-500 mt-0.5">Burn rate across all chains</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-slate-50 p-4">
            <div className={`inline-flex p-2 rounded-lg ${s.bg} mb-3`}>
              <s.icon size={16} className={s.color} />
            </div>
            <p className="text-lg font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.sub}</p>
            <p className="text-xs font-medium text-slate-500 mt-2">{s.label}</p>
          </div>
        ))}
      </div>

      {highestGasTx && (
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={14} className="text-amber-600" />
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
              Highest Gas Tx
            </span>
          </div>
          <p className="font-mono text-sm text-slate-700">
            {shortenHash(highestGasTx.tx_hash)}
          </p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-slate-500">
              {CHAIN_MAP[highestGasTx.chain_id]?.name ?? 'Unknown'}
            </span>
            <span className="text-sm font-semibold text-amber-700">
              {formatIDRCompact(highestGasTx.gas_cost_idr ?? 0)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
