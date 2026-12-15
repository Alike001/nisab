import "server-only";
import { walletHoldings, stakedSol, WSOL, type Holding } from "./solana-read";
import { solanaTokens, coinCategories, exchangeRates, cg, DATA_SOURCE, type OnchainToken } from "./coingecko";
import { exitQuoteUsd, USDC } from "./jupiter";
import type { Currency, Metals } from "./zakat";

const STABLES = new Set([
  USDC,
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", // PYUSD
  "USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA", // USDS
]);

const REVIEW = [
  { re: /gambl|casino|betting/i, why: "gambling" },
  { re: /lending|borrowing/i, why: "interest-based lending" },
  { re: /prediction market/i, why: "prediction markets" },
];

export type TokenLine = {
  mint: string;
  symbol: string;
  name: string;
  image: string | null;
  amount: number;
  priceUsd: number | null;
  marketUsd: number; // price × amount (what wallets show you)
  honestUsd: number; // what a full sale would return now
  honestSource: "jupiter" | "liquidity" | "stable" | "none";
  liquidityUsd: number | null;
  impactPct: number | null;
  lastTradeDaysAgo: number | null;
  status: "stable" | "liquid" | "thin" | "dead" | "unpriced";
  note: string;
  categories: string[];
  review: string | null;
  coingeckoId: string | null;
};

export type ScanReport = {
  address: string;
  example?: boolean;
  network?: "mainnet" | "devnet";
  scannedAt: string;
  source: string;
  lines: TokenLine[];
  totals: { marketUsd: number; honestUsd: number; unpricedCount: number; tokenCount: number };
};

const DAY = 86400;

function liquidityEstimate(valueUsd: number, reserveUsd: number) {
  // constant-product approximation: selling V into a pool whose token side is worth L returns V·L/(L+V)
  const L = reserveUsd / 2;
  if (L <= 0) return 0;
  return (valueUsd * L) / (L + valueUsd);
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

export async function scanWallet(address: string, net: "mainnet" | "devnet" = "mainnet"): Promise<ScanReport> {
  if (net === "devnet") {
    // Test mode: devnet tokens have no market, so only the SOL balance is read, priced at the real SOL price.
    const sol = (await walletHoldings(address, "devnet")).filter((h) => h.mint === WSOL);
    return { ...(await scanHoldings(address, sol)), network: "devnet" };
  }
  const [all, stake] = await Promise.all([walletHoldings(address), stakedSol(address)]);
  const holdings = all.slice(0, 150);
  return scanHoldings(address, holdings, undefined, stake);
}

/* ---------- example wallet: made-up holdings, real live prices ---------- */
const EXAMPLE: { mint: string; usd: number }[] = [
  { mint: WSOL, usd: 4000 },
  { mint: USDC, usd: 2500 },
  { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", usd: 1200 }, // JUP
  { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", usd: 1800 }, // BONK
  { mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", usd: 900 }, // WIF
];

async function thinTrendingMint(): Promise<string | null> {
  try {
    const r = await cg<{ data: { attributes: { reserve_in_usd: string }; relationships: { base_token: { data: { id: string } } } }[] }>(
      "/onchain/networks/solana/trending_pools?page=1",
      10 * 60_000,
    );
    const skip = new Set([WSOL, USDC]);
    const pick = (r.data ?? [])
      .map((p) => ({ reserve: Number(p.attributes.reserve_in_usd), mint: p.relationships.base_token.data.id.replace(/^solana_/, "") }))
      .filter((p) => p.reserve > 3000 && p.reserve < 40000 && !skip.has(p.mint))
      .sort((a, b) => a.reserve - b.reserve)[0];
    return pick?.mint ?? null;
  } catch {
    return null;
  }
}

export async function scanExample(): Promise<ScanReport> {
  const thin = await thinTrendingMint();
  const plan = thin ? [...EXAMPLE, { mint: thin, usd: 3000 }] : EXAMPLE;
  const meta = await solanaTokens(plan.map((p) => p.mint));
  const holdings: Holding[] = [];
  for (const p of plan) {
    const t = meta.get(p.mint);
    const price = p.mint === USDC ? 1 : Number(t?.price_usd ?? 0);
    if (!price || !t) continue;
    const amount = p.usd / price;
    holdings.push({ mint: p.mint, amount, decimals: t.decimals, raw: BigInt(Math.floor(amount * 10 ** t.decimals)).toString(), program: "spl" });
  }
  const report = await scanHoldings("example", holdings, meta);
  report.example = true;
  return report;
}

export const STAKE_LINE = "stake";

async function scanHoldings(
  address: string,
  holdings: Holding[],
  known?: Map<string, OnchainToken>,
  stake: { sol: number; accounts: number } = { sol: 0, accounts: 0 },
): Promise<ScanReport> {
  const mints = holdings.map((h) => h.mint);
  if (stake.sol > 0 && !mints.includes(WSOL)) mints.push(WSOL);
  const meta = known ?? (await solanaTokens(mints));
  const now = Date.now() / 1000;

  const lines: TokenLine[] = holdings.map((h) => {
    const t = meta.get(h.mint);
    const price = t?.price_usd ? Number(t.price_usd) : null;
    const reserve = t?.total_reserve_in_usd ? Number(t.total_reserve_in_usd) : null;
    const last = t?.last_trade_timestamp ? Number(t.last_trade_timestamp) : null;
    const marketUsd = price ? price * h.amount : 0;
    const line: TokenLine = {
      mint: h.mint,
      symbol: h.mint === WSOL ? "SOL" : t?.symbol ?? h.mint.slice(0, 4) + "…",
      name: h.mint === WSOL ? "Solana" : t?.name ?? "Unknown token",
      image: t?.image_url && !t.image_url.includes("missing") ? t.image_url : null,
      amount: h.amount,
      priceUsd: price,
      marketUsd,
      honestUsd: 0,
      honestSource: "none",
      liquidityUsd: reserve,
      impactPct: null,
      lastTradeDaysAgo: last ? Math.floor((now - last) / DAY) : null,
      status: "unpriced",
      note: "",
      categories: [],
      review: null,
      coingeckoId: t?.coingecko_coin_id ?? null,
    };
    if (STABLES.has(h.mint)) {
      Object.assign(line, { status: "stable", honestUsd: h.amount, marketUsd: h.amount, honestSource: "stable", note: "Stablecoin, counted at face value." });
    } else if (!price) {
      line.note = "CoinGecko has no market for this token, so it can't be sold and isn't counted.";
    } else if (line.lastTradeDaysAgo !== null && line.lastTradeDaysAgo > 30) {
      Object.assign(line, { status: "dead", note: `No trades for ${line.lastTradeDaysAgo} days. A price on screen isn't money you can get.` });
    } else {
      line.status = "liquid";
      line.honestUsd = reserve ? liquidityEstimate(marketUsd, reserve) : marketUsd;
      line.honestSource = reserve ? "liquidity" : "none";
    }
    return line;
  });

  // Live exit check on the lines that matter (≥ $1), via Jupiter routes across Solana DEXes.
  const toQuote = lines
    .filter((l) => l.status === "liquid" && l.marketUsd >= 1)
    .sort((a, b) => b.marketUsd - a.marketUsd)
    .slice(0, 25);
  await pool(toQuote, 5, async (l) => {
    const h = holdings.find((x) => x.mint === l.mint)!;
    const q = await exitQuoteUsd(l.mint, h.raw);
    if (q) {
      l.honestUsd = Math.min(q.usd, l.marketUsd * 1.02);
      l.honestSource = "jupiter";
      l.impactPct = q.impactPct;
    } else if (l.marketUsd >= 1) {
      l.honestUsd = 0;
      l.honestSource = "none";
      l.status = "dead";
      l.note = "No one is buying this right now: no route can sell it, so it counts as zero.";
    }
  });
  for (const l of lines) {
    if (l.status !== "liquid" || l.marketUsd <= 0) continue;
    const haircut = 1 - l.honestUsd / l.marketUsd;
    if (haircut > 0.1) {
      l.status = "thin";
      l.note ||= `Selling it all would move the price: you'd get ${Math.round((1 - haircut) * 100)}% of the screen value.`;
    } else l.note ||= "Deep enough to sell at about the screen price.";
  }

  // Native staked SOL: still the owner's wealth. Unstaking takes about one epoch (2–3 days), then it sells like SOL.
  const solPrice = Number(meta.get(WSOL)?.price_usd ?? 0);
  if (stake.sol > 0 && solPrice) {
    const solLine = lines.find((l) => l.mint === WSOL);
    const usd = stake.sol * solPrice;
    const ratio = solLine && solLine.marketUsd > 0 ? Math.min(1, solLine.honestUsd / solLine.marketUsd) : 1;
    lines.push({
      mint: STAKE_LINE, symbol: "Staked SOL", name: `Native stake · ${stake.accounts} account${stake.accounts === 1 ? "" : "s"}`,
      image: solLine?.image ?? meta.get(WSOL)?.image_url ?? null, amount: stake.sol, priceUsd: solPrice, marketUsd: usd,
      honestUsd: usd * ratio, honestSource: solLine?.honestSource === "jupiter" ? "jupiter" : "liquidity", liquidityUsd: null, impactPct: null,
      lastTradeDaysAgo: 0, status: "liquid", note: "Staked SOL is still yours: unstake (about 2 days) and it sells like SOL. Counted at the SOL price.",
      categories: [], review: null, coingeckoId: "solana",
    });
  }

  // Category check on the biggest non-stable positions.
  const withIds = lines
    .filter((l) => l.coingeckoId && l.status !== "stable" && l.marketUsd >= 1)
    .sort((a, b) => b.marketUsd - a.marketUsd)
    .slice(0, 8);
  await pool(withIds, 4, async (l) => {
    l.categories = await coinCategories(l.coingeckoId!);
    const hit = REVIEW.find((r) => l.categories.some((c) => r.re.test(c)));
    if (hit) l.review = hit.why;
  });

  lines.sort((a, b) => b.marketUsd - a.marketUsd || b.amount - a.amount);
  return {
    address,
    scannedAt: new Date().toISOString(),
    source: DATA_SOURCE,
    lines,
    totals: {
      marketUsd: lines.reduce((s, l) => s + l.marketUsd, 0),
      honestUsd: lines.reduce((s, l) => s + l.honestUsd, 0),
      unpricedCount: lines.filter((l) => l.status === "unpriced").length,
      tokenCount: lines.length,
    },
  };
}

/* ---------- currencies + metal prices for nisab ---------- */
export async function currencyTable(): Promise<{ currencies: Currency[]; metals: Metals; source: string; at: string }> {
  const rates = await exchangeRates();
  const usd = rates.usd.value; // USD per BTC
  const currencies: Currency[] = Object.entries(rates)
    .filter(([, r]) => r.type === "fiat")
    .map(([code, r]) => ({ code, name: r.name, usdPer: usd / r.value }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    currencies,
    metals: { goldUsdPerOz: usd / rates.xau.value, silverUsdPerOz: usd / rates.xag.value },
    source: DATA_SOURCE,
    at: new Date().toISOString(),
  };
}
