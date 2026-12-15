import "server-only";

/**
 * Thin CoinGecko client. Every call goes through the server so the key never
 * reaches the browser. Responses are cached in memory to respect Demo limits.
 */
const PLAN = (process.env.COINGECKO_PLAN ?? "demo").toLowerCase();
const KEY = process.env.COINGECKO_API_KEY ?? "";
const BASE =
  PLAN === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const HEADER = PLAN === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key";
export const MULTI_LIMIT = PLAN === "pro" ? 50 : 30;

const cache = new Map<string, { at: number; data: unknown }>();

export class CoinGeckoError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function cg<T>(path: string, ttlMs = 60_000): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data as T;
  const res = await fetch(`${BASE}${path}`, {
    headers: KEY ? { [HEADER]: KEY, accept: "application/json" } : { accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    // serve stale data rather than fail the user
    if (hit) return hit.data as T;
    throw new CoinGeckoError(res.status, `CoinGecko ${res.status} on ${path.split("?")[0]}: ${body.slice(0, 160)}`);
  }
  const data = (await res.json()) as T;
  cache.set(path, { at: Date.now(), data });
  return data;
}

/* ---------- exchange rates (fiat + gold + silver, all relative to BTC) ---------- */
export type Rate = { name: string; unit: string; value: number; type: "fiat" | "crypto" | "commodity" };
export async function exchangeRates() {
  const r = await cg<{ rates: Record<string, Rate> }>("/exchange_rates", 5 * 60_000);
  return r.rates;
}

/* ---------- onchain tokens (Solana), up to 30/50 per request ---------- */
export type OnchainToken = {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  image_url: string | null;
  coingecko_coin_id: string | null;
  price_usd: string | null;
  total_reserve_in_usd: string | null;
  volume_usd?: { h24?: string | null };
  market_cap_usd: string | null;
  fdv_usd: string | null;
  last_trade_timestamp?: string | null;
  launchpad_details?: { graduation_percentage: number; completed: boolean } | null;
};

export async function solanaTokens(addresses: string[]): Promise<Map<string, OnchainToken>> {
  const out = new Map<string, OnchainToken>();
  for (let i = 0; i < addresses.length; i += MULTI_LIMIT) {
    const batch = addresses.slice(i, i + MULTI_LIMIT);
    const r = await cg<{ data: { attributes: OnchainToken }[] }>(
      `/onchain/networks/solana/tokens/multi/${batch.join(",")}`,
      60_000,
    );
    for (const t of r.data ?? []) out.set(t.attributes.address, t.attributes);
  }
  return out;
}

/* ---------- coin categories (used to flag tokens that need a second look) ---------- */
export async function coinCategories(id: string): Promise<string[]> {
  try {
    const r = await cg<{ categories?: string[] }>(
      `/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`,
      24 * 3600_000,
    );
    return (r.categories ?? []).filter(Boolean);
  } catch {
    return [];
  }
}

export const DATA_SOURCE = PLAN === "pro" ? "CoinGecko API (Analyst)" : "CoinGecko API (Demo)";
