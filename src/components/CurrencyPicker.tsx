"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Currency } from "@/lib/zakat";

const POPULAR = ["usd", "ngn", "eur", "gbp", "sar", "aed", "pkr", "inr", "idr", "myr", "try", "egp", "bdt", "kes"];

/** Our own picker: popular currencies first and a search box. A native select on some desktops picks the row the click lands on. */
export default function CurrencyPicker({ value, currencies, onChange }: { value: string; currencies: Currency[]; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const current = currencies.find((c) => c.code === value) ?? { code: value, name: value.toUpperCase(), usdPer: 1 };

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const match = (c: Currency) => !s || c.code.includes(s) || c.name.toLowerCase().includes(s);
    const top = POPULAR.map((code) => currencies.find((c) => c.code === code)).filter((c): c is Currency => !!c && match(c));
    const rest = currencies.filter((c) => !POPULAR.includes(c.code) && match(c));
    return { top, rest };
  }, [q, currencies]);

  const pick = (code: string) => { onChange(code); setOpen(false); setQ(""); };
  const row = (c: Currency) => (
    <li key={c.code}>
      <button type="button" role="option" aria-selected={c.code === value} onClick={() => pick(c.code)}
        className={`flex w-full gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-ink/5 ${c.code === value ? "bg-ink/5 font-medium" : ""}`}>
        <span className="num w-10 shrink-0">{c.code.toUpperCase()}</span><span className="truncate text-ink-2">{c.name}</span>
      </button>
    </li>
  );

  return (
    <div ref={ref} className="relative min-w-0">
      <button type="button" aria-label="Currency" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex max-w-[230px] items-center gap-2 rounded-full border border-ink/25 bg-white/60 py-1.5 pl-3.5 pr-3 text-sm text-ink hover:border-ink">
        <span className="truncate">{current.code.toUpperCase()} · {current.name}</span>
        <span aria-hidden className="text-[10px] opacity-70">▼</span>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-72 max-w-[85vw] rounded-2xl border border-ink bg-paper p-2 shadow-[4px_4px_0_var(--ink)]">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, e.g. naira or NGN" aria-label="Search currencies"
            onKeyDown={(e) => { if (e.key === "Enter") { const first = list.top[0] ?? list.rest[0]; if (first) pick(first.code); } }}
            className="mb-2 w-full rounded-xl border border-ink/25 bg-white/70 px-3 py-2 text-sm outline-none focus:border-ink" />
          <ul role="listbox" className="max-h-64 overflow-y-auto">
            {list.top.length > 0 && <li className="px-3 pb-1 pt-1 text-[11px] uppercase tracking-wider text-ink-2">Popular</li>}
            {list.top.map(row)}
            {list.rest.length > 0 && <li className="px-3 pb-1 pt-2 text-[11px] uppercase tracking-wider text-ink-2">All currencies</li>}
            {list.rest.map(row)}
            {!list.top.length && !list.rest.length && <li className="px-3 py-2 text-sm text-ink-2">No currency matches.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
