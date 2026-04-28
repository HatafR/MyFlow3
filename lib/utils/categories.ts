import type { CategoryName, CovalentTransaction } from '@/types';

// ── Known contract addresses ───────────────────────────────
const UNISWAP_ROUTERS = new Set([
  '0xe592427a0aece92de3edee1f18e0157c05861564', // Uniswap V3 Router
  '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45', // Uniswap V3 Router 2
  '0x7a250d5630b4cf539739df2c5dacb4c659f2488d', // Uniswap V2 Router
  '0x000000000022d473030f116ddee9f6b43ac78ba3', // Permit2
]);

const BRIDGE_CONTRACTS = new Set([
  '0x3154cf16ccdb4c6d922629664174b904d80f2c35', // Base Bridge
  '0x99c9fc46f92e8a1c0dec1b1747d010903e884be1', // Optimism Gateway
  '0xa0c68c638235ee32657e8f720a23cec1bfc77c77', // Polygon Bridge
]);

const NFT_SIGNATURES = ['mint', 'safemint', 'claim', 'airdrop'];
const DEFI_KEYWORDS = ['stake', 'deposit', 'withdraw', 'borrow', 'repay', 'supply', 'redeem'];

// ── Auto-categorize a transaction ─────────────────────────
export function autoCategorize(tx: CovalentTransaction): CategoryName {
  const toAddr = tx.to_address?.toLowerCase() ?? '';
  const methodName = (tx.decoded?.name ?? '').toLowerCase();

  // 1. Uniswap / DEX swap
  if (UNISWAP_ROUTERS.has(toAddr)) return 'Swap';

  // 2. Bridge
  if (BRIDGE_CONTRACTS.has(toAddr)) return 'Bridge';

  // 3. NFT (method name contains mint/claim keywords)
  if (NFT_SIGNATURES.some((s) => methodName.includes(s))) return 'NFT';

  // 4. DeFi protocol interactions
  if (DEFI_KEYWORDS.some((s) => methodName.includes(s))) return 'DeFi';

  // 5. Swap via method name
  if (methodName.includes('swap') || methodName.includes('exchange')) return 'Swap';

  // 6. Pure ETH transfer (non-zero value, no input data)
  const hasValue = BigInt(tx.value ?? '0') > 0n;
  const hasMethodCall = !!tx.decoded?.name;
  if (hasValue && !hasMethodCall) return 'Transfer';

  // 7. Contract interaction (gas > 0, no value)
  if (!hasValue && hasMethodCall) return 'Contract Interaction';

  return 'Other';
}

// ── Category metadata map ─────────────────────────────────
export const CATEGORY_META: Record<CategoryName, { icon: string; color: string }> = {
  Swap: { icon: '🔄', color: '#6366F1' },
  NFT: { icon: '🖼️', color: '#EC4899' },
  DeFi: { icon: '🏦', color: '#10B981' },
  Gas: { icon: '⛽', color: '#F59E0B' },
  Transfer: { icon: '➡️', color: '#3B82F6' },
  'Contract Interaction': { icon: '📜', color: '#8B5CF6' },
  Bridge: { icon: '🌉', color: '#14B8A6' },
  Other: { icon: '📦', color: '#6B7280' },
};

export const ALL_CATEGORIES: CategoryName[] = [
  'Swap', 'NFT', 'DeFi', 'Transfer', 'Contract Interaction', 'Bridge', 'Gas', 'Other',
];
