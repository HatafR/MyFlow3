'use client';

import { useState } from 'react';
import {
  Search, Filter, ArrowUpRight, ArrowDownLeft,
  ExternalLink, ChevronRight
} from 'lucide-react';
import {
  formatIDRCompact, formatEth, formatDateTime,
  shortenHash
} from '@/lib/utils/format';
import { CATEGORY_META } from '@/lib/utils/categories';
import { CHAIN_MAP } from '@/types';
import { cn } from '@/lib/utils/cn';
import { TransactionDetailsModal } from './TransactionDetailsModal';
import type { EnrichedTransaction, Category } from '@/types';

interface Props {
  transactions: EnrichedTransaction[];
  categories: Category[];
  walletAddress: string;
  readOnly?: boolean;
}

const DIRECTIONS = ['all', 'out', 'in'] as const;

export function TransactionTable({ transactions, categories, walletAddress, readOnly = false }: Props) {
  const [search, setSearch] = useState('');
  const [dirFilter, setDirFilter] = useState<'all' | 'in' | 'out'>('all');
  const [chainFilter, setChainFilter] = useState<number | null>(null);
  const [selectedTx, setSelectedTx] = useState<EnrichedTransaction | null>(null);

  // Unique chains in data
  const availableChains = [...new Set(transactions.map((t) => t.chain_id))];

  const filtered = transactions.filter((tx) => {
    if (search) {
      const q = search.toLowerCase();
      if (
        !tx.tx_hash.includes(q) &&
        !tx.to_address?.toLowerCase().includes(q) &&
        !tx.notes?.toLowerCase().includes(q)
      )
        return false;
    }
    if (dirFilter !== 'all' && tx.direction !== dirFilter) return false;
    if (chainFilter !== null && tx.chain_id !== chainFilter) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search hash, address, notes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all shadow-sm"
          />
        </div>

        {/* Direction filter */}
        <div className="flex rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          {DIRECTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDirFilter(d)}
              className={cn(
                'px-3 py-2 text-xs font-medium capitalize transition-colors',
                dirFilter === d
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-500 hover:bg-slate-50'
              )}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Chain filter */}
        <select
          value={chainFilter ?? ''}
          onChange={(e) => setChainFilter(e.target.value ? Number(e.target.value) : null)}
          className="px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all text-slate-600 shadow-sm"
        >
          <option value="">All chains</option>
          {availableChains.map((id) => (
            <option key={id} value={id}>
              {CHAIN_MAP[id]?.name ?? `Chain ${id}`}
            </option>
          ))}
        </select>
      </div>

      {/* Result count */}
      <p className="text-xs text-slate-400 font-medium">
        {filtered.length} transaction{filtered.length !== 1 ? 's' : ''}
        {filtered.length !== transactions.length && ` (filtered from ${transactions.length})`}
      </p>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm p-2">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            No transactions match your filters
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((tx) => {
              const catName = tx.category?.name ?? tx.auto_category;
              const meta = CATEGORY_META[catName as keyof typeof CATEGORY_META] ?? {
                icon: '📦',
                color: '#6B7280',
              };
              const chain = CHAIN_MAP[tx.chain_id];
              const isOut = tx.direction === 'out';

              return (
                <div
                  key={tx.tx_hash}
                  className="flex items-center gap-4 px-4 py-4 hover:bg-slate-50 transition-colors cursor-pointer rounded-2xl"
                  onClick={() => setSelectedTx(tx)}
                >
                  {/* Direction icon */}
                  <div
                    className={cn(
                      'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-slate-100/50',
                      isOut ? 'bg-red-50' : 'bg-emerald-50'
                    )}
                  >
                    {isOut ? (
                      <ArrowUpRight size={18} className="text-red-500" />
                    ) : (
                      <ArrowDownLeft size={18} className="text-emerald-600" />
                    )}
                  </div>

                  {/* Hash + meta */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-800">
                        {shortenHash(tx.tx_hash)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span
                        className="text-[11px] px-1.5 py-0.5 rounded-md font-semibold tracking-wide uppercase"
                        style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
                      >
                        {meta.icon} {catName}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">{chain?.name}</span>
                      <span className="text-xs text-slate-300">•</span>
                      <span className="text-xs text-slate-500 font-medium">
                        {formatDateTime(tx.block_timestamp)}
                      </span>
                      {tx.notes && (
                        <>
                          <span className="text-xs text-slate-300">•</span>
                          <span className="text-xs text-slate-500 italic truncate max-w-[120px]">
                            {tx.notes}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Value */}
                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        'font-bold text-sm',
                        isOut ? 'text-red-600' : 'text-emerald-600'
                      )}
                    >
                      {isOut ? '−' : '+'}
                      {tx.value_idr !== null ? formatIDRCompact(tx.value_idr) : '—'}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5 font-medium">
                      {formatEth(tx.value_eth, 5)} {tx.token_symbol}
                    </p>
                  </div>

                  <ChevronRight
                    size={16}
                    className="text-slate-300 shrink-0 ml-2"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TransactionDetailsModal
        transaction={selectedTx}
        categories={categories}
        walletAddress={walletAddress}
        isOpen={!!selectedTx}
        onClose={() => setSelectedTx(null)}
        readOnly={readOnly}
      />
    </div>
  );
}
