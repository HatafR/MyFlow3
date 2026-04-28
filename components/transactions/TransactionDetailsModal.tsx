'use client';

import { useState, useTransition, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { saveNote } from '@/server/actions/saveNote';
import { CATEGORY_META } from '@/lib/utils/categories';
import { formatIDRCompact, formatEth, formatDateTime, shortenHash } from '@/lib/utils/format';
import { CHAIN_MAP } from '@/types';
import type { EnrichedTransaction, Category } from '@/types';

interface Props {
  transaction: EnrichedTransaction | null;
  categories: Category[];
  walletAddress: string;
  isOpen: boolean;
  onClose: () => void;
  readOnly?: boolean;
}

export function TransactionDetailsModal({
  transaction,
  categories,
  walletAddress,
  isOpen,
  onClose,
  readOnly = false,
}: Props) {
  const [note, setNote] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (transaction) {
      setNote(transaction.notes ?? '');
      setCategoryId(transaction.category?.id ?? '');
    }
  }, [transaction]);

  if (!transaction) return null;

  const chain = CHAIN_MAP[transaction.chain_id];
  const isOut = transaction.direction === 'out';
  const catName = transaction.category?.name ?? transaction.auto_category;
  const meta = CATEGORY_META[catName as keyof typeof CATEGORY_META] ?? {
    icon: '📦',
    color: '#6B7280',
  };

  function handleSave() {
    startTransition(async () => {
      await saveNote({
        tx_hash: transaction!.tx_hash,
        wallet_address: walletAddress,
        notes: note || null,
        category_id: categoryId || null,
      });
      onClose();
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px] rounded-3xl bg-white p-6 shadow-xl border-slate-100">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-slate-900">
            Transaction Details
          </DialogTitle>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {/* Summary info */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">Hash</span>
              <a
                href={chain ? `${chain.explorer}/tx/${transaction.tx_hash}` : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-sm text-indigo-600 hover:underline"
              >
                {shortenHash(transaction.tx_hash)}
              </a>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">Date</span>
              <span className="text-sm font-medium text-slate-700">
                {formatDateTime(transaction.block_timestamp)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">Value</span>
              <div className="text-right">
                <span className={`text-sm font-bold ${isOut ? 'text-red-600' : 'text-emerald-600'}`}>
                  {isOut ? '−' : '+'}
                  {transaction.value_idr !== null ? formatIDRCompact(transaction.value_idr) : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Edit form */}
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={readOnly || isPending}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-sm"
              >
                <option value="">Auto ({transaction.auto_category})</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Note</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={readOnly || isPending}
                placeholder="Add a personal note..."
                rows={3}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-sm resize-none"
              />
            </div>
          </div>
        </div>

        {!readOnly && (
          <DialogFooter className="mt-4 border-none bg-transparent p-0 flex-row justify-end gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isPending}
              className="rounded-xl border-slate-200 text-slate-600"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isPending}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
