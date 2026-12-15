import "server-only";

export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/**
 * What would a full sale of `raw` units of `mint` into USDC actually return right now?
 * Uses Jupiter's public quote API (routes across Solana DEXes). Returns null if no route.
 */
export async function exitQuoteUsd(mint: string, raw: string): Promise<{ usd: number; impactPct: number; route: string } | null> {
  if (mint === USDC) return null;
  const url = `https://lite-api.jup.ag/swap/v1/quote?inputMint=${mint}&outputMint=${USDC}&amount=${raw}&slippageBps=300&restrictIntermediateTokens=true`;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(t);
    if (!res.ok) return null;
    const q = (await res.json()) as { outAmount?: string; priceImpactPct?: string; routePlan?: { swapInfo?: { label?: string } }[] };
    if (!q.outAmount) return null;
    return {
      usd: Number(q.outAmount) / 1e6,
      impactPct: Math.abs(Number(q.priceImpactPct ?? 0)) * 100,
      route: (q.routePlan ?? []).map((r) => r.swapInfo?.label).filter(Boolean).join(" → "),
    };
  } catch {
    return null;
  }
}
