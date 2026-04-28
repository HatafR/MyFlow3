# MyFlow3 — Web3 Personal Finance Management

> Track on-chain expenses across EVM chains (ETH, Polygon, Base, Arbitrum, Optimism) with IDR conversion.

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Database | Supabase (PostgreSQL + RLS) |
| Wallet | Wagmi + Viem + RainbowKit |
| Charts | Recharts |
| Tx History | Covalent GoldRush API |
| Fiat Rates | CoinGecko API |
| State | TanStack Query v5 |

---

## Project Structure

```
myflow3/
├── app/
│   ├── (marketing)/page.tsx        # Landing page
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Sidebar + TopBar shell
│   │   ├── page.tsx                # Dashboard overview
│   │   ├── transactions/page.tsx   # Transaction list
│   │   └── insights/page.tsx       # Spending insights
│   ├── api/
│   │   ├── auth/nonce/route.ts     # Generate auth nonce
│   │   ├── auth/verify/route.ts    # Verify wallet signature
│   │   └── transactions/route.ts   # Fetch enriched transactions
│   ├── layout.tsx                  # Root layout + providers
│   └── globals.css
│
├── components/
│   ├── charts/                     # Recharts wrappers
│   ├── layout/                     # DashboardStats, Sidebar, TopBar
│   ├── transactions/               # TransactionTable, RecentTransactions, etc.
│   ├── wallet/                     # WalletGate, SyncButton
│   └── ui/                         # Skeleton loaders
│
├── hooks/
│   ├── useWallet.ts                # Wallet auth state
│   ├── useTransactions.ts          # Query + filter transactions
│   └── useInsights.ts              # Compute stats from txs
│
├── lib/
│   ├── api/covalent.ts             # Covalent API client
│   ├── api/coingecko.ts            # CoinGecko API client
│   ├── supabase/client.ts          # Browser Supabase client
│   ├── supabase/server.ts          # Server Supabase + admin client
│   ├── utils/format.ts             # IDR, ETH, address formatters
│   ├── utils/categories.ts         # Auto-categorization rules
│   ├── utils/cn.ts                 # Tailwind class merger
│   └── web3/wagmi.ts + providers.tsx
│
├── server/
│   ├── actions/
│   │   ├── syncTransactions.ts     # Server Action: sync from Covalent
│   │   └── saveNote.ts             # Server Action: save tx note/category
│   └── services/
│       ├── transactionService.ts   # Fetch, sync, enrich transactions
│       └── insightService.ts       # Compute dashboard + insight data
│
├── types/index.ts                  # All shared TS types
├── supabase/schema.sql             # DB schema + RLS policies
├── middleware.ts                   # Supabase session refresh
└── .env.example                    # Environment variable template
```

---

## Setup Guide (Step by Step)

### Step 1 — Clone & Install

```bash
# Clone or copy this project
cd myflow3
npm install
```

### Step 2 — Create Supabase Project

1. Go to [supabase.com](https://supabase.com) → New project
2. **Settings → API** — copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ keep secret
3. Go to **SQL Editor** → paste contents of `supabase/schema.sql` → Run

### Step 3 — Get API Keys

**Covalent (transaction history):**
1. Go to [goldrush.dev](https://goldrush.dev) → Sign up → API Keys
2. Copy key → `COVALENT_API_KEY`

**CoinGecko (fiat rates):**
1. Go to [coingecko.com/en/api](https://www.coingecko.com/en/api) → Demo API key (free)
2. Copy key → `COINGECKO_API_KEY`

**WalletConnect (mobile wallets):**
1. Go to [cloud.walletconnect.com](https://cloud.walletconnect.com) → Create project
2. Copy Project ID → `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`

### Step 4 — Configure Environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

COVALENT_API_KEY=cqt_...
COINGECKO_API_KEY=CG-...
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=abc123...

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=MyFlow3
AUTH_SECRET=min-32-random-chars-here
```

### Step 5 — Install shadcn/ui

```bash
npx shadcn@latest init
# Choose: Default style, Slate base color, CSS variables: Yes
```

Then add components as needed:
```bash
npx shadcn@latest add button card badge input select dialog toast
```

### Step 6 — Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## How the Auth Flow Works

```
User clicks "Connect Wallet" (RainbowKit)
         ↓
Wallet connected → call /api/auth/nonce
         ↓
Server returns HMAC-signed nonce
         ↓
User signs message in wallet (MetaMask/etc)
         ↓
Signature sent to /api/auth/verify
         ↓
Server: verify HMAC + verifyMessage (viem)
         ↓
Admin creates Supabase user (wallet@myflow3.wallet)
         ↓
Returns access_token + refresh_token
         ↓
Browser: supabase.auth.setSession(tokens)
         ↓
All subsequent requests use RLS-enforced session
```

## How Data Syncing Works

```
User clicks "Sync"
         ↓
Server Action: syncTransactions(walletAddress)
         ↓
Check transactions_cache — if fresh (< 5 min) → skip
         ↓
Fetch from Covalent API (5 chains × 100 txs)
         ↓
Upsert into transactions_cache (service role bypasses RLS)
         ↓
Fetch 90-day historical rates from CoinGecko
         ↓
Upsert into fiat_rates_cache
         ↓
revalidatePath → Next.js refetches dashboard data
         ↓
getEnrichedTransactions merges:
  - transactions_cache (raw on-chain)
  - transaction_notes (user notes + categories)
  - fiat_rates_cache (IDR conversion)
         ↓
Returns enriched list to UI
```

---

## Customization Guide

### Add a new chain

In `types/index.ts`, add to `SUPPORTED_CHAINS`:
```ts
{
  id: 56,
  name: 'BNB Chain',
  slug: 'bsc-mainnet',
  symbol: 'BNB',
  coingeckoId: 'binancecoin',
  explorer: 'https://bscscan.com',
  color: '#F3BA2F',
},
```

Then add the chain to wagmi config in `lib/web3/wagmi.ts`:
```ts
import { bsc } from 'wagmi/chains';
chains: [mainnet, polygon, base, arbitrum, optimism, bsc],
```

### Add auto-categorization rules

In `lib/utils/categories.ts`:
```ts
// Add a new known contract
const LENDING_PROTOCOLS = new Set([
  '0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2', // Aave V3
]);

// Add in autoCategorize():
if (LENDING_PROTOCOLS.has(toAddr)) return 'DeFi';
```

### Change display currency

Replace IDR references in `lib/utils/format.ts` and update CoinGecko API calls in `lib/api/coingecko.ts` to use `vs_currency=usd` (or any other currency).

---

## Deployment (Vercel)

```bash
npm i -g vercel
vercel
```

Add all env vars in Vercel dashboard under **Settings → Environment Variables**.

---

## Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run type-check   # TypeScript check without emitting
npm run lint         # ESLint
npm run db:generate  # Regenerate Supabase TS types
```
