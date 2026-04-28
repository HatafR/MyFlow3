import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import {
  formatIDRCompact,
  formatRelativeDate,
  shortenHash,
} from '@/lib/utils/format';
import { CATEGORY_META } from '@/lib/utils/categories';
import type { EnrichedTransaction } from '@/types';

interface Props {
  transactions: EnrichedTransaction[];
}

export function RecentTransactions({ transactions }: Props) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-slate-900">Recent</h2>
        <Link
          href="/dashboard/transactions"
          className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium"
        >
          View all <ArrowRight size={12} />
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
          No transactions yet
        </div>
      ) : (
        <div className="space-y-1 flex-1 overflow-y-auto">
          {transactions.map((tx) => {
            const catName = tx.category?.name ?? tx.auto_category;
            const meta = CATEGORY_META[catName as keyof typeof CATEGORY_META] ?? {
              icon: '📦',
              color: '#6B7280',
            };
            const isOut = tx.direction === 'out';

            return (
              <div
                key={tx.tx_hash}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
              >
                {/* Icon */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0"
                  style={{ backgroundColor: `${meta.color}18` }}
                >
                  {meta.icon}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700 truncate font-mono">
                    {shortenHash(tx.tx_hash, 4)}
                  </p>
                  <p className="text-xs text-slate-400">{formatRelativeDate(tx.block_timestamp)}</p>
                </div>

                {/* Value + direction */}
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1 justify-end">
                    {isOut ? (
                      <ArrowUpRight size={11} className="text-red-400" />
                    ) : (
                      <ArrowDownLeft size={11} className="text-emerald-400" />
                    )}
                    <p
                      className={`text-xs font-semibold ${
                        isOut ? 'text-red-500' : 'text-emerald-600'
                      }`}
                    >
                      {tx.value_idr !== null
                        ? formatIDRCompact(tx.value_idr)
                        : '—'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
