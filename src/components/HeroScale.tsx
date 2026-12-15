"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Scale from "./Scale";
import { formatMoney, hijri, nisabUsd, type Metals } from "@/lib/zakat";

const USD = { code: "usd", name: "US Dollar", usdPer: 1 };

/** The landing's scale: your wallet (unknown yet) against today's live nisab, gently weighing. */
export default function HeroScale() {
  const [m, setM] = useState<Metals | null>(null);
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(hijri());
    fetch("/api/rates").then((r) => r.json()).then((d) => d.metals && setM(d.metals)).catch(() => {});
  }, []);
  const nisab = m ? nisabUsd(m, "gold") : 0;
  return (
    <div className="flex flex-col items-center">
      <Scale left={1} right={1} rocking leftLabel="?" rightLabel={m ? formatMoney(nisab, USD) : "…"} />
      <p className="mt-2 text-center text-sm text-ink-2">
        Nisab today: 85 g of gold = <b className="num text-ink">{m ? formatMoney(nisab, USD) : "…"}</b>
        <br />
        <span className="text-xs">live gold price from CoinGecko{today ? ` · ${today}` : ""}</span>
      </p>
      <Link href="/app" className="mt-3 text-sm font-medium underline decoration-gold underline-offset-4">Is your wallet heavier? Weigh it →</Link>
    </div>
  );
}
