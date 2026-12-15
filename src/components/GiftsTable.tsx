"use client";
import { useMemo, useState } from "react";
import { hijri } from "@/lib/zakat";

export type GiftRow = { sig: string; time: number | null; usd: number | null; amount: number | null; asset: string | null; from: string | null; memo: string | null };

const short = (s: string | null) => (s ? `${s.slice(0, 4)}…${s.slice(-4)}` : "?");
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d: Date) => d.toISOString().slice(0, 10);

/** Search and filter the gifts a charity received: by date, donor wallet or memo; sort; export as CSV. */
export default function GiftsTable({ gifts, net, name }: { gifts: GiftRow[]; net: string; name: string }) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<"new" | "old" | "big">("new");

  const rows = useMemo(() => {
    const start = from ? new Date(from + "T00:00:00Z").getTime() / 1000 : -Infinity;
    const end = to ? new Date(to + "T23:59:59Z").getTime() / 1000 : Infinity;
    const needle = q.trim().toLowerCase();
    return gifts
      .filter((g) => (g.time ?? 0) >= start && (g.time ?? 0) <= end)
      .filter((g) => !needle || [g.from, g.sig, g.memo].some((v) => v?.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === "big" ? (b.usd ?? 0) - (a.usd ?? 0) : sort === "old" ? (a.time ?? 0) - (b.time ?? 0) : (b.time ?? 0) - (a.time ?? 0)));
  }, [gifts, q, from, to, sort]);
  const total = rows.reduce((s, g) => s + (g.usd ?? 0), 0);

  const quick = (days: number | "year" | null) => {
    if (days === null) { setFrom(""); setTo(""); return; }
    const now = new Date();
    setTo(day(now));
    setFrom(days === "year" ? `${now.getUTCFullYear()}-01-01` : day(new Date(now.getTime() - days * 86400000)));
  };

  const csv = () => {
    const head = "date_utc,hijri,amount_usd,amount,asset,from,signature,memo,receipt";
    const lines = rows.map((g) => {
      const d = g.time ? new Date(g.time * 1000) : null;
      const cell = (v: string | number | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      return [d?.toISOString() ?? "", d ? hijri(d) : "", g.usd ?? "", g.amount ?? "", g.asset ?? "", g.from ?? "", g.sig, g.memo ?? "", `${location.origin}/r/${g.sig}?net=${net}`].map(cell).join(",");
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[head, ...lines].join("\n")], { type: "text/csv" }));
    a.download = `zakat-received-${(name || "wallet").replace(/\W+/g, "-").toLowerCase()}-${net}.csv`;
    a.click();
  };

  const input = "rounded-xl border border-ink/30 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink";
  return (
    <div className="mt-6">
      <div className="grid gap-3 rounded-2xl border border-rule bg-white/50 p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
        <label className="text-xs text-ink-2">Search donor wallet, signature or memo
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. 8e1f or Ramadan" spellCheck={false} className={`${input} num mt-1 w-full`} />
        </label>
        <label className="text-xs text-ink-2">From
          <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={`${input} mt-1 w-full`} />
        </label>
        <label className="text-xs text-ink-2">To
          <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={`${input} mt-1 w-full`} />
        </label>
        <label className="text-xs text-ink-2">Sort
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={`select-pill ${input} mt-1 w-full cursor-pointer pr-8`}>
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
            <option value="big">Largest first</option>
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2 text-xs sm:col-span-4">
          {([["Today", 0], ["Last 7 days", 7], ["Last 30 days", 30], ["This year", "year"], ["All", null]] as const).map(([l, d]) => (
            <button key={l} onClick={() => quick(d)} className="rounded-full border border-ink/25 px-3 py-1 hover:border-ink">{l}</button>
          ))}
          <span className="ml-auto text-ink-2">
            <b className="num text-ink">{rows.length}</b> of {gifts.length} gifts · <b className="num text-ink">{usd(total)}</b>
          </span>
          <button onClick={csv} disabled={!rows.length} className="ink-btn rounded-full px-4 py-1.5 disabled:opacity-40">Download CSV</button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-rule bg-white/50 p-6 text-center text-sm text-ink-2">No gifts match. <button onClick={() => { setQ(""); quick(null); }} className="underline">Clear the filters</button></p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-ink bg-[#fbf8f1]">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-ink-2">
              <tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">From</th><th className="px-5 py-3"></th></tr>
            </thead>
            <tbody>
              {rows.map((g) => {
                const when = g.time ? new Date(g.time * 1000) : null;
                return (
                  <tr key={g.sig} className="border-t border-rule/70 align-top">
                    <td className="px-5 py-3">{when ? when.toUTCString().slice(5, 22) : "?"}<span className="block text-xs text-ink-2">{when ? hijri(when) : ""}</span></td>
                    <td className="num px-5 py-3 font-medium">{g.usd != null ? usd(g.usd) : "?"}<span className="block text-xs font-normal text-ink-2">{g.amount?.toLocaleString("en-US", { maximumFractionDigits: 4 })} {g.asset}</span></td>
                    <td className="num px-5 py-3" title={g.from ?? ""}>{short(g.from)}</td>
                    <td className="px-5 py-3 text-right"><a href={`/r/${g.sig}?net=${net}`} className="underline decoration-gold underline-offset-4">Receipt</a></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
