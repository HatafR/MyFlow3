import { formatIDRCompact, formatEth, shortenHash, formatRelativeDate } from '@/lib/utils/format';
import { CHAIN_MAP } from '@/types';
import { ExternalLink } from 'lucide-react';
import type { EnrichedTransaction } from '@/types';
import { CATEGORY_META as catMeta } from '@/lib/utils/categories';

interface Props {
  transactions: EnrichedTransaction[];
}

export function TopSpendList({ transactions }: Props) {
  if (!transactions.length) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200">
        <h2 className="font-semibold text-slate-900 mb-4">Top Transactions</h2>
        <p className="text-slate-400 text-sm text-center py-8">No transactions yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200">
      <div className="mb-4">
        <h2 className="font-semibold text-slate-900">Top Transactions by Value</h2>
        <p className="text-sm text-slate-500 mt-0.5">Highest outbound transactions</p>
      </div>

      <div className="space-y-3">
        {transactions.map((tx, i) => {
          const chain = CHAIN_MAP[tx.chain_id];
          const catName = tx.category?.name ?? tx.auto_category;
          const meta = catMeta[catName as keyof typeof catMeta] ?? { icon: '📦', color: '#6B7280' };
          const explorerUrl = chain
            ? `${chain.explorer}/tx/${tx.tx_hash}`
            : `https://etherscan.io/tx/${tx.tx_hash}`;

          return (
            <div
              key={tx.tx_hash}
              className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors group"
            >
              {/* Rank */}
              <div className="w-6 text-center text-sm font-bold text-slate-300">#{i + 1}</div>

              {/* Category icon */}
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                style={{ backgroundColor: `${meta.color}18` }}
              >
                {meta.icon}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-mono text-sm text-slate-700 truncate">
                    {shortenHash(tx.tx_hash)}
                  </p>
                  <a
                    href={explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ExternalLink size={12} className="text-slate-400" />
                  </a>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className="text-xs px-1.5 py-0.5 rounded-md font-medium"
                    style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
                  >
                    {catName}
                  </span>
                  <span className="text-xs text-slate-400">{chain?.name}</span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs text-slate-400">{formatRelativeDate(tx.block_timestamp)}</span>
                </div>
              </div>

              {/* Value */}
              <div className="text-right shrink-0">
                <p className="font-semibold text-slate-900">
                  {formatIDRCompact(tx.value_idr ?? 0)}
                </p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {formatEth(tx.value_eth)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
