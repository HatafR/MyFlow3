import type { CoinGeckoPriceResponse, CoinGeckoHistoricalResponse } from '@/types';
import { format, parseISO } from 'date-fns';

const BASE_URL = 'https://api.coingecko.com/api/v3';
const API_KEY = process.env.COINGECKO_API_KEY;

function buildHeaders() {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (API_KEY) h['x-cg-demo-api-key'] = API_KEY;
  return h;
}

/**
 * Get current prices for given CoinGecko coin IDs in IDR + USD.
 */
export async function getCurrentPrices(
  coinIds: string[]
): Promise<CoinGeckoPriceResponse> {
  const url = new URL(`${BASE_URL}/simple/price`);
  url.searchParams.set('ids', coinIds.join(','));
  url.searchParams.set('vs_currencies', 'idr,usd');

  const res = await fetch(url.toString(), {
    headers: buildHeaders(),
    next: { revalidate: 60 }, // 1-min cache
  });

  if (!res.ok) throw new Error(`CoinGecko price fetch failed: ${res.status}`);
  return res.json();
}

/**
 * Get historical daily prices for a coin in IDR.
 * Useful for converting historical transactions to fiat.
 */
export async function getHistoricalPrices(
  coinId: string,
  days: number = 90
): Promise<Array<{ date: string; price_idr: number; price_usd: number }>> {
  const url = new URL(`${BASE_URL}/coins/${coinId}/market_chart`);
  url.searchParams.set('vs_currency', 'idr');
  url.searchParams.set('days', String(days));
  url.searchParams.set('interval', 'daily');

  const res = await fetch(url.toString(), {
    headers: buildHeaders(),
    next: { revalidate: 3600 }, // 1-hour cache
  });

  if (!res.ok) {
    throw new Error(`CoinGecko historical fetch failed: ${res.status}`);
  }

  const data: CoinGeckoHistoricalResponse = await res.json();

  // Also fetch USD for dual storage
  const urlUsd = new URL(`${BASE_URL}/coins/${coinId}/market_chart`);
  urlUsd.searchParams.set('vs_currency', 'usd');
  urlUsd.searchParams.set('days', String(days));
  urlUsd.searchParams.set('interval', 'daily');
  const resUsd = await fetch(urlUsd.toString(), {
    headers: buildHeaders(),
    next: { revalidate: 3600 },
  });
  const dataUsd: CoinGeckoHistoricalResponse = resUsd.ok ? await resUsd.json() : { prices: [] };
  const usdMap = new Map(dataUsd.prices.map(([ts, p]) => [format(new Date(ts), 'yyyy-MM-dd'), p]));

  return data.prices.map(([timestamp, price_idr]) => {
    const date = format(new Date(timestamp), 'yyyy-MM-dd');
    return {
      date,
      price_idr,
      price_usd: usdMap.get(date) ?? 0,
    };
  });
}

/**
 * Get price on a specific date (uses CoinGecko /history endpoint).
 */
export async function getPriceOnDate(
  coinId: string,
  date: Date
): Promise<{ price_idr: number; price_usd: number } | null> {
  const formatted = format(date, 'dd-MM-yyyy');
  const url = `${BASE_URL}/coins/${coinId}/history?date=${formatted}&localization=false`;

  const res = await fetch(url, {
    headers: buildHeaders(),
    next: { revalidate: 86400 }, // 24h — historical won't change
  });

  if (!res.ok) return null;

  const data = await res.json();
  const idr = data.market_data?.current_price?.idr ?? null;
  const usd = data.market_data?.current_price?.usd ?? null;
  if (!idr) return null;

  return { price_idr: idr, price_usd: usd };
}
