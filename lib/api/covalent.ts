import type { CovalentResponse, CovalentTransaction } from '@/types';

const BASE_URL = 'https://api.covalenthq.com/v1';
const API_KEY = process.env.COVALENT_API_KEY!;

interface FetchTransactionsOptions {
  address: string;
  chainSlug: string;
  pageSize?: number;
  pageNumber?: number;
}

/**
 * Fetch wallet transaction history from Covalent GoldRush API.
 * Returns raw Covalent transaction objects.
 */
export async function fetchCovalentTransactions({
  address,
  chainSlug,
  pageSize = 50,
  pageNumber = 0,
}: FetchTransactionsOptions): Promise<CovalentTransaction[]> {
  const url = new URL(
    `${BASE_URL}/${chainSlug}/address/${address}/transactions_v3/`
  );
  url.searchParams.set('key', API_KEY);
  url.searchParams.set('page-size', String(pageSize));
  url.searchParams.set('page-number', String(pageNumber));
  url.searchParams.set('with-logs', 'true');
  url.searchParams.set('with-decoded', 'true');

  const res = await fetch(url.toString(), {
    headers: { 'Content-Type': 'application/json' },
    next: { revalidate: 300 }, // 5 min cache at Next.js level
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Covalent error ${res.status}: ${text}`);
  }

  const json: CovalentResponse = await res.json();

  if (json.error) {
    throw new Error(`Covalent API error: ${json.error_message}`);
  }

  return json.data?.items ?? [];
}

/**
 * Fetch transactions for a wallet across multiple chains sequentially.
 */
export async function fetchAllChainTransactions(
  address: string,
  chainSlugs: string[]
): Promise<{ chainSlug: string; transactions: CovalentTransaction[] }[]> {
  const results = await Promise.allSettled(
    chainSlugs.map(async (chainSlug) => ({
      chainSlug,
      transactions: await fetchCovalentTransactions({ address, chainSlug }),
    }))
  );

  return results
    .filter(
      (r): r is PromiseFulfilledResult<{ chainSlug: string; transactions: CovalentTransaction[] }> =>
        r.status === 'fulfilled'
    )
    .map((r) => r.value);
}

/**
 * Extract key fields from a raw Covalent transaction for storage.
 */
export function normalizeCovalentTx(
  tx: CovalentTransaction,
  chainId: number,
  walletAddress: string
) {
  const gasPrice = tx.gas_price ?? 0;
  const gasUsed = tx.gas_spent ?? 0;

  return {
    tx_hash: tx.tx_hash,
    wallet_address: walletAddress.toLowerCase(),
    chain_id: chainId,
    block_timestamp: tx.block_signed_at,
    from_address: tx.from_address?.toLowerCase() ?? '',
    to_address: tx.to_address?.toLowerCase() ?? null,
    value_wei: tx.value ?? '0',
    gas_used: String(gasUsed),
    gas_price: String(gasPrice),
    token_symbol: 'ETH', // override per-chain in service layer
    token_decimal: 18,
    method_id: tx.decoded?.name ?? null,
    raw_data: tx as unknown as Record<string, unknown>,
  };
}
