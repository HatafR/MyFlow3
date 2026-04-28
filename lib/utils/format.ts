import { formatDistanceToNow, format } from 'date-fns';

// ── Fiat ───────────────────────────────────────────────────

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
});

export function formatIDR(value: number): string {
  return idrFormatter.format(value);
}

export function formatUSD(value: number): string {
  return usdFormatter.format(value);
}

export function formatIDRCompact(value: number): string {
  if (value >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(1)}M`;
  if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(1)}jt`;
  if (value >= 1_000) return `Rp ${(value / 1_000).toFixed(0)}rb`;
  return formatIDR(value);
}

// ── Crypto ─────────────────────────────────────────────────

export function weiToEth(wei: string | bigint): number {
  const n = typeof wei === 'string' ? BigInt(wei) : wei;
  return Number(n) / 1e18;
}

export function formatEth(value: number, decimals = 6): string {
  if (value === 0) return '0 ETH';
  if (value < 0.000001) return '< 0.000001 ETH';
  return `${value.toFixed(decimals)} ETH`;
}

export function formatGwei(gweiValue: number): string {
  if (gweiValue < 1) return `${(gweiValue * 1000).toFixed(1)} mGwei`;
  return `${gweiValue.toFixed(2)} Gwei`;
}

export function gasPriceToGwei(gasPrice: string): number {
  return Number(gasPrice) / 1e9;
}

// ── Address ────────────────────────────────────────────────

export function shortenAddress(address: string, chars = 4): string {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}…${address.slice(-chars)}`;
}

export function shortenHash(hash: string, chars = 6): string {
  if (!hash) return '';
  return `${hash.slice(0, chars + 2)}…${hash.slice(-chars)}`;
}

// ── Date ───────────────────────────────────────────────────

export function formatDate(iso: string, pattern = 'dd MMM yyyy'): string {
  return format(new Date(iso), pattern);
}

export function formatDateTime(iso: string): string {
  return format(new Date(iso), 'dd MMM yyyy, HH:mm');
}

export function formatRelativeDate(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true });
}

export function dateToMonthKey(iso: string): string {
  return format(new Date(iso), 'yyyy-MM');
}

export function monthKeyToLabel(key: string): string {
  const [year, month] = key.split('-');
  return format(new Date(Number(year), Number(month) - 1, 1), "MMM ''yy");
}

// ── Numbers ────────────────────────────────────────────────

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
