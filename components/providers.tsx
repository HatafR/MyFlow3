'use client';

import dynamic from 'next/dynamic';
import { ReactNode } from 'react';

const Web3Providers = dynamic(
  () => import('@/lib/web3/providers').then((m) => m.Web3Providers),
  { ssr: false }
);

export function Providers({ children }: { children: ReactNode }) {
  return <Web3Providers>{children}</Web3Providers>;
}