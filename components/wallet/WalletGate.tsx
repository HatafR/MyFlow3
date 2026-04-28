'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { Wallet, Shield, BarChart3 } from 'lucide-react';

export function WalletGate() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6">
        <Wallet size={28} className="text-indigo-600" />
      </div>

      <h2 className="text-2xl font-bold text-slate-900 mb-2">Connect your wallet</h2>
      <p className="text-slate-500 text-sm max-w-sm mb-8 leading-relaxed">
        Connect and sign once to load your on-chain expense history across all supported EVM chains.
      </p>

      <ConnectButton label="Connect Wallet" />

      <div className="flex items-center gap-6 mt-10 text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <Shield size={12} className="text-emerald-500" />
          Read-only access
        </div>
        <div className="flex items-center gap-1.5">
          <BarChart3 size={12} className="text-indigo-500" />
          5 EVM chains
        </div>
      </div>
    </div>
  );
}
