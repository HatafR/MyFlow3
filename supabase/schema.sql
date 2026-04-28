-- ============================================================
-- MyFlow3 Database Schema + Row Level Security
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

-- profiles
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wallet_address TEXT UNIQUE NOT NULL,
  display_name  TEXT,
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- categories (global + user-defined)
CREATE TABLE IF NOT EXISTS categories (
  id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name    TEXT NOT NULL,
  icon    TEXT,
  color   TEXT DEFAULT '#4F46E5',
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE
);

-- Seed global categories
INSERT INTO categories (name, icon, color, user_id) VALUES
  ('Swap',                 '🔄', '#6366F1', NULL),
  ('NFT',                  '🖼️', '#EC4899', NULL),
  ('DeFi',                 '🏦', '#10B981', NULL),
  ('Gas',                  '⛽', '#F59E0B', NULL),
  ('Transfer',             '➡️', '#3B82F6', NULL),
  ('Contract Interaction', '📜', '#8B5CF6', NULL),
  ('Bridge',               '🌉', '#14B8A6', NULL),
  ('Other',                '📦', '#6B7280', NULL)
ON CONFLICT DO NOTHING;

-- transaction_notes (user enrichment layer)
CREATE TABLE IF NOT EXISTS transaction_notes (
  tx_hash          TEXT PRIMARY KEY,
  wallet_address   TEXT NOT NULL,
  category_id      UUID REFERENCES categories(id) ON DELETE SET NULL,
  notes            TEXT,
  fiat_value_at_time NUMERIC(20, 6),
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- transactions_cache (raw on-chain data)
CREATE TABLE IF NOT EXISTS transactions_cache (
  tx_hash        TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL,
  chain_id       INTEGER NOT NULL,
  block_timestamp TIMESTAMPTZ,
  from_address   TEXT,
  to_address     TEXT,
  value_wei      TEXT,
  gas_used       TEXT,
  gas_price      TEXT,
  token_symbol   TEXT,
  token_decimal  INTEGER,
  method_id      TEXT,
  raw_data       JSONB NOT NULL,
  cached_at      TIMESTAMPTZ DEFAULT NOW()
);

-- fiat_rates_cache
CREATE TABLE IF NOT EXISTS fiat_rates_cache (
  date          DATE NOT NULL,
  token_symbol  TEXT NOT NULL,
  price_idr     NUMERIC(30, 8) NOT NULL,
  price_usd     NUMERIC(30, 8),
  fetched_at    TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (date, token_symbol)
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_tx_cache_wallet     ON transactions_cache(wallet_address);
CREATE INDEX IF NOT EXISTS idx_tx_cache_chain      ON transactions_cache(chain_id);
CREATE INDEX IF NOT EXISTS idx_tx_cache_timestamp  ON transactions_cache(block_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_tx_notes_wallet     ON transaction_notes(wallet_address);
CREATE INDEX IF NOT EXISTS idx_fiat_rates_symbol   ON fiat_rates_cache(token_symbol);
CREATE INDEX IF NOT EXISTS idx_categories_user     ON categories(user_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories            ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_notes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions_cache    ENABLE ROW LEVEL SECURITY;
ALTER TABLE fiat_rates_cache      ENABLE ROW LEVEL SECURITY;

-- -------- profiles --------
-- Users can only view/update their own profile
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  USING (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT
  WITH CHECK (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

-- -------- categories --------
-- Global categories (user_id IS NULL) readable by all authenticated users
CREATE POLICY "categories_select_global"
  ON categories FOR SELECT
  USING (user_id IS NULL OR user_id = (
    SELECT id FROM profiles
    WHERE wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address'
  ));

CREATE POLICY "categories_insert_own"
  ON categories FOR INSERT
  WITH CHECK (user_id = (
    SELECT id FROM profiles
    WHERE wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address'
  ));

CREATE POLICY "categories_update_own"
  ON categories FOR UPDATE
  USING (user_id = (
    SELECT id FROM profiles
    WHERE wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address'
  ));

CREATE POLICY "categories_delete_own"
  ON categories FOR DELETE
  USING (user_id = (
    SELECT id FROM profiles
    WHERE wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address'
  ));

-- -------- transaction_notes --------
CREATE POLICY "notes_select_own"
  ON transaction_notes FOR SELECT
  USING (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

CREATE POLICY "notes_insert_own"
  ON transaction_notes FOR INSERT
  WITH CHECK (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

CREATE POLICY "notes_update_own"
  ON transaction_notes FOR UPDATE
  USING (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

CREATE POLICY "notes_delete_own"
  ON transaction_notes FOR DELETE
  USING (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

-- -------- transactions_cache --------
-- Read access for the owning wallet, write only via service role
CREATE POLICY "tx_cache_select"
  ON transactions_cache FOR SELECT
  USING (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');

-- Service role bypass is implicit; no INSERT/UPDATE policy for users

-- -------- fiat_rates_cache --------
-- Publicly readable, no writes for users
CREATE POLICY "fiat_rates_select_all"
  ON fiat_rates_cache FOR SELECT
  USING (true);

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Auto-update updated_at on transaction_notes
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER notes_updated_at
  BEFORE UPDATE ON transaction_notes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
