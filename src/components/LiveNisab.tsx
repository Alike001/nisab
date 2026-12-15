"use client";
import { useEffect, useState } from "react";
import { formatMoney, hijri, nisabUsd } from "@/lib/zakat";
import type { Metals } from "@/lib/zakat";

/** Today's nisab, live from CoinGecko's gold and silver prices. */
export default function LiveNisab() {
  const [m, setM] = useState<Metals | null>(null);
  const [today, setToday] = useState("…");
  useEffect(() => {
    setToday(hijri());
    fetch("/api/rates").then((r) => r.json()).then((d) => d.metals && setM(d.metals)).catch(() => {});
  }, []);
  const usd = { code: "usd", name: "US Dollar", usdPer: 1 };
  const cell = "flex flex-col gap-0.5 px-5 py-3";
  return (
    <div className="border-y border-rule bg-white/30">
    <div className="mx-auto grid max-w-6xl grid-cols-2 divide-rule text-sm md:grid-cols-4 md:divide-x">
      <div className={cell}>
        <span className="text-[11px] uppercase tracking-wider text-ink-2">Nisab · 85 g gold</span>
        <b className="num text-lg">{m ? formatMoney(nisabUsd(m, "gold"), usd) : "…"}</b>
      </div>
      <div className={cell}>
        <span className="text-[11px] uppercase tracking-wider text-ink-2">Nisab · 595 g silver</span>
        <b className="num text-lg">{m ? formatMoney(nisabUsd(m, "silver"), usd) : "…"}</b>
      </div>
      <div className={cell}>
        <span className="text-[11px] uppercase tracking-wider text-ink-2">Today</span>
        <b className="text-lg font-medium">{today}</b>
      </div>
      <div className={cell}>
        <span className="text-[11px] uppercase tracking-wider text-ink-2">Source</span>
        <b className="text-lg font-medium">CoinGecko, live</b>
      </div>
    </div>
    </div>
  );
}
