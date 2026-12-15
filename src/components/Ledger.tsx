"use client";
import { formatMoney, type Currency, type Valuation } from "@/lib/zakat";
import type { ScanReport, TokenLine } from "@/lib/scan";

const STATUS: Record<TokenLine["status"], { label: string; cls: string }> = {
  stable: { label: "Stable", cls: "text-green" },
  liquid: { label: "Sellable", cls: "text-green" },
  thin: { label: "Thin", cls: "text-gold" },
  dead: { label: "No buyers", cls: "text-rust" },
  unpriced: { label: "No market", cls: "text-ink-2" },
};

export default function Ledger({ report, cur, valuation, excluded, setExcluded }: {
  report: ScanReport; cur: Currency; valuation: Valuation; excluded: Set<string>; setExcluded: (s: Set<string>) => void;
}) {
  const fmt = (usd: number) => formatMoney(usd, cur);
  const priced = report.lines.filter((l) => l.status !== "unpriced");
  const unpriced = report.lines.filter((l) => l.status === "unpriced");
  const main = priced.filter((l) => l.marketUsd >= 1);
  const dust = priced.filter((l) => l.marketUsd < 1);
  const toggle = (mint: string) => {
    const s = new Set(excluded);
    if (s.has(mint)) s.delete(mint); else s.add(mint);
    setExcluded(s);
  };
  return (
    <div id="ledger" className="rise mt-8 scroll-mt-6 overflow-hidden rounded-3xl border border-rule bg-white/30">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-rule px-6 py-4">
        <div>
          <p className="font-serif text-2xl">The ledger</p>
          <p className="text-sm text-ink-2">{report.totals.tokenCount} {report.totals.tokenCount === 1 ? "holding" : "holdings"} found · {priced.length} priced by CoinGecko · untick anything that isn&apos;t yours to count (e.g. held for someone else)</p>
        </div>
        <p className="text-xs text-ink-2">Counting: <b className="text-ink">{valuation === "honest" ? "what you could sell for" : "screen price"}</b></p>
      </div>
      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[760px] print:min-w-0 text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-ink-2">
              <th className="px-6 py-3">Count</th><th className="py-3">Token</th><th className="py-3 text-right">Screen value</th>
              <th className="py-3 text-right">Could sell for</th><th className="py-3 pl-6">Status</th><th className="py-3 pr-6">Why</th>
            </tr>
          </thead>
          <tbody>
            {main.map((l) => row(l))}
            {dust.length > 0 && (
              <tr className="border-t border-rule/60">
                <td colSpan={6} className="px-6 py-3 text-xs text-ink-2">
                  <details>
                    <summary className="cursor-pointer">{dust.length} small {dust.length === 1 ? "balance" : "balances"} under {fmt(1)}, worth {fmt(dust.reduce((a, l) => a + l.honestUsd, 0))} together. Counted.</summary>
                    <p className="num mt-2 break-all leading-relaxed">{dust.map((l) => l.symbol).join(" · ")}</p>
                  </details>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {unpriced.length > 0 && (
        <details className="border-t border-rule px-6 py-3 text-xs text-ink-2">
          <summary className="cursor-pointer">{unpriced.length} {unpriced.length === 1 ? "token" : "tokens"} with no market (airdropped spam and dust). Not counted.</summary>
          <p className="num mt-2 break-all leading-relaxed">{unpriced.map((l) => l.symbol).join(" · ")}</p>
        </details>
      )}
    </div>
  );

  function row(l: TokenLine) {
              const off = excluded.has(l.mint);
              const s = STATUS[l.status];
              return (
                <tr key={l.mint} className={`ledger-row border-t border-rule/60 align-top ${off ? "opacity-40" : ""}`}>
                  <td className="px-6 py-3"><input type="checkbox" checked={!off} onChange={() => toggle(l.mint)} className="h-4 w-4 accent-[var(--green)]" /></td>
                  <td className="py-3">
                    <a href={`https://www.geckoterminal.com/solana/tokens/${l.mint === "stake" ? "So11111111111111111111111111111111111111112" : l.mint}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline">
                      {l.image ? <img src={l.image} alt="" className="h-7 w-7 rounded-full border border-rule bg-white" /> : <span className="grid h-7 w-7 place-items-center rounded-full border border-rule bg-paper-2 text-[10px]">{l.symbol.slice(0, 2)}</span>}
                      <span>
                        <b>{l.symbol}</b>
                        <span className="num block text-xs text-ink-2">{l.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                      </span>
                    </a>
                  </td>
                  <td className="num py-3 text-right">{fmt(l.marketUsd)}</td>
                  <td className={`num py-3 text-right font-semibold ${l.honestUsd < l.marketUsd * 0.9 ? "text-rust" : ""}`}>{fmt(l.honestUsd)}</td>
                  <td className="py-3 pl-6"><span className={`chip ${s.cls}`}>{s.label}</span></td>
                  <td className="max-w-[340px] py-3 pr-6 text-xs leading-relaxed text-ink-2">
                    {l.note}
                    {l.impactPct !== null && l.impactPct > 0.5 && l.impactPct < 99 && <span className="num"> Price impact {l.impactPct.toFixed(1)}%.</span>}
                    {l.review && (
                      <span className="mt-1 block text-gold">CoinGecko lists it under {l.review}. Some scholars treat such tokens differently: check before counting.</span>
                    )}
                  </td>
                </tr>
              );
  }
}
