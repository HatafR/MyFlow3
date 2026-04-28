'use client';

import { useState, useTransition } from 'react';
import { RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import { syncTransactions } from '@/server/actions/syncTransactions';
import { cn } from '@/lib/utils/cn';

interface Props {
  walletAddress: string;
}

export function SyncButton({ walletAddress }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  function handleSync() {
    startTransition(async () => {
      setStatus('idle');
      const result = await syncTransactions(walletAddress);
      setStatus(result.success ? 'success' : 'error');
      setMessage(result.message);

      // Reset after 3s
      setTimeout(() => {
        setStatus('idle');
        setMessage('');
      }, 3000);
    });
  }

  return (
    <div className="flex items-center gap-2">
      {message && (
        <span
          className={cn(
            'text-xs font-medium',
            status === 'success' ? 'text-emerald-600' : 'text-red-500'
          )}
        >
          {message}
        </span>
      )}
      <button
        onClick={handleSync}
        disabled={isPending}
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200',
          isPending
            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
            : status === 'success'
            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            : status === 'error'
            ? 'bg-red-50 text-red-700 hover:bg-red-100'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
        )}
      >
        {status === 'success' ? (
          <CheckCircle size={15} />
        ) : status === 'error' ? (
          <AlertCircle size={15} />
        ) : (
          <RefreshCw size={15} className={cn(isPending && 'animate-spin')} />
        )}
        {isPending ? 'Syncing…' : 'Sync'}
      </button>
    </div>
  );
}
