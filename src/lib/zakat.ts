/** Pure zakat maths. Shared by server and browser. All money inputs are USD. */
export const TROY_OZ_G = 31.1034768;
export const NISAB_GRAMS = { gold: 85, silver: 595 } as const;
export const ZAKAT_RATE = 0.025;
export type Standard = keyof typeof NISAB_GRAMS;
export type Valuation = "honest" | "market";

export type Currency = { code: string; name: string; usdPer: number /* USD per 1 unit */ };
export type Metals = { goldUsdPerOz: number; silverUsdPerOz: number };

export function nisabUsd(metals: Metals, standard: Standard) {
  const perOz = standard === "gold" ? metals.goldUsdPerOz : metals.silverUsdPerOz;
  return (NISAB_GRAMS[standard] / TROY_OZ_G) * perOz;
}

export type ZakatInput = {
  walletUsd: number; // zakatable wallet value (already chosen honest/market)
  otherAssetsUsd: number; // cash, bank, gold the user adds by hand
  debtsUsd: number; // debts due now
  nisab: number;
};

export function computeZakat({ walletUsd, otherAssetsUsd, debtsUsd, nisab }: ZakatInput) {
  const net = Math.max(0, walletUsd + otherAssetsUsd - debtsUsd);
  const above = net >= nisab && nisab > 0;
  return { net, above, due: above ? net * ZAKAT_RATE : 0, ratio: nisab > 0 ? net / nisab : 0 };
}

export function formatMoney(usd: number, cur: Currency, opts: { compact?: boolean } = {}) {
  const v = usd / cur.usdPer;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: cur.code.toUpperCase(),
      maximumFractionDigits: v >= 100 ? 0 : 2,
      notation: opts.compact && v >= 1e6 ? "compact" : "standard",
    }).format(v);
  } catch {
    return `${v.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${cur.code.toUpperCase()}`;
  }
}

export function hijri(date = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(date);
  } catch {
    return "";
  }
}
export function hijriYear(date = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { year: "numeric" }).format(date).replace(/\D/g, "");
  } catch {
    return "";
  }
}
/** One lunar (hawl) year ≈ 354 days. */
export function nextHawl(from = new Date()) {
  return new Date(from.getTime() + 354 * 86400_000);
}
