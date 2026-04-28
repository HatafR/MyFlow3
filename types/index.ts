// ============================================================
// MyFlow3 – Shared TypeScript Types
// ============================================================

// ── Wallet / Auth ──────────────────────────────────────────
export interface WalletSession {
  address: string;
  chainId: number;
  isAuthenticated: boolean;
}

// ── Database Row Types ──────────────────────────────────────
export interface Profile {
  id: string;
  wallet_address: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string;
  user_id: string | null;
}

export interface TransactionNote {
  tx_hash: string;
  wallet_address: string;
  category_id: string | null;
  notes: string | null;
  fiat_value_at_time: number | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionCache {
  tx_hash: string;
  wallet_address: string;
  chain_id: number;
  block_timestamp: string;
  from_address: string;
  to_address: string | null;
  value_wei: string;
  gas_used: string;
  gas_price: string;
  token_symbol: string | null;
  token_decimal: number | null;
  method_id: string | null;
  raw_data: Record<string, unknown>;
  cached_at: string;
}

export interface FiatRateCache {
  date: string;
  token_symbol: string;
  price_idr: number;
  price_usd: number | null;
  fetched_at: string;
}

// ── Enriched Transaction (merged view) ────────────────────
export interface EnrichedTransaction {
  tx_hash: string;
  chain_id: number;
  block_timestamp: string;
  from_address: string;
  to_address: string | null;
  value_wei: string;
  value_eth: number;
  value_idr: number | null;
  gas_used: number;
  gas_price_gwei: number;
  gas_cost_eth: number;
  gas_cost_idr: number | null;
  token_symbol: string;
  method_id: string | null;
  auto_category: CategoryName;
  category: Category | null;
  notes: string | null;
  direction: 'in' | 'out' | 'self';
}

// ── Categories ──────────────────────────────────────────────
export type CategoryName =
  | 'Swap'
  | 'NFT'
  | 'DeFi'
  | 'Gas'
  | 'Transfer'
  | 'Contract Interaction'
  | 'Bridge'
  | 'Other';

// ── Covalent API ────────────────────────────────────────────
export interface CovalentTransaction {
  block_signed_at: string;
  tx_hash: string;
  from_address: string;
  to_address: string | null;
  value: string;
  gas_offered: number;
  gas_spent: number;
  gas_price: number;
  fees_paid: string | null;
  gas_quote: number | null;
  gas_quote_rate: number | null;
  log_events: CovalentLogEvent[];
  decoded?: {
    name: string;
    signature: string;
    params: Array<{ name: string; type: string; value: unknown }>;
  } | null;
}

export interface CovalentLogEvent {
  block_signed_at: string;
  sender_address: string;
  sender_name: string | null;
  decoded: {
    name: string;
    signature: string;
    params: Array<{ name: string; type: string; value: unknown }>;
  } | null;
}

export interface CovalentResponse {
  data: {
    address: string;
    chain_id: number;
    items: CovalentTransaction[];
    pagination: {
      has_more: boolean;
      page_number: number;
      page_size: number;
      total_count: number | null;
    };
  };
  error: boolean;
  error_message: string | null;
}

// ── CoinGecko API ───────────────────────────────────────────
export interface CoinGeckoPriceResponse {
  [coinId: string]: {
    idr: number;
    usd: number;
  };
}

export interface CoinGeckoHistoricalResponse {
  prices: [number, number][]; // [timestamp_ms, price]
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

// ── Dashboard / Insights ───────────────────────────────────
export interface DashboardStats {
  totalSpentIdr: number;
  totalGasIdr: number;
  totalGasEth: number;
  txCount: number;
  avgTxValueIdr: number;
  topCategory: string;
}

export interface CategoryBreakdown {
  category: string;
  icon: string;
  color: string;
  count: number;
  totalIdr: number;
  percentage: number;
}

export interface MonthlyBreakdown {
  month: string;       // "2024-01"
  label: string;       // "Jan '24"
  totalIdr: number;
  gasIdr: number;
  txCount: number;
}

export interface InsightData {
  categoryBreakdown: CategoryBreakdown[];
  monthlyBreakdown: MonthlyBreakdown[];
  topSpend: EnrichedTransaction[];
  gasAnalysis: {
    totalGasEth: number;
    totalGasIdr: number;
    avgGasPerTx: number;
    highestGasTx: EnrichedTransaction | null;
    gasEfficiency: { hour: number; avgGasEth: number; txCount: number }[];
  };
}

// ── UI State ────────────────────────────────────────────────
export interface FilterState {
  search: string;
  categories: string[];
  dateFrom: string | null;
  dateTo: string | null;
  direction: 'all' | 'in' | 'out';
  chain: number | null;
}

export type SortField = 'date' | 'value' | 'gas';
export type SortDir = 'asc' | 'desc';

export interface SortState {
  field: SortField;
  dir: SortDir;
}

// ── Supported Chains ───────────────────────────────────────
export interface ChainConfig {
  id: number;
  name: string;
  slug: string; // Covalent chain name
  symbol: string;
  coingeckoId: string;
  explorer: string;
  color: string;
}

export const SUPPORTED_CHAINS: ChainConfig[] = [
  {
    id: 1,
    name: 'Ethereum',
    slug: 'eth-mainnet',
    symbol: 'ETH',
    coingeckoId: 'ethereum',
    explorer: 'https://etherscan.io',
    color: '#627EEA',
  },
  {
    id: 137,
    name: 'Polygon',
    slug: 'matic-mainnet',
    symbol: 'MATIC',
    coingeckoId: 'matic-network',
    explorer: 'https://polygonscan.com',
    color: '#8247E5',
  },
  {
    id: 8453,
    name: 'Base',
    slug: 'base-mainnet',
    symbol: 'ETH',
    coingeckoId: 'ethereum',
    explorer: 'https://basescan.org',
    color: '#0052FF',
  },
  {
    id: 42161,
    name: 'Arbitrum',
    slug: 'arbitrum-mainnet',
    symbol: 'ETH',
    coingeckoId: 'ethereum',
    explorer: 'https://arbiscan.io',
    color: '#12AAFF',
  },
  {
    id: 10,
    name: 'Optimism',
    slug: 'optimism-mainnet',
    symbol: 'ETH',
    coingeckoId: 'ethereum',
    explorer: 'https://optimistic.etherscan.io',
    color: '#FF0420',
  },
];

export const CHAIN_MAP: Record<number, ChainConfig> = Object.fromEntries(
  SUPPORTED_CHAINS.map((c) => [c.id, c])
);
