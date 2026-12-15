"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import Scale from "./Scale";
import Ledger from "./Ledger";
import PayPanel from "./PayPanel";
import Attribution from "./Attribution";
import Tour from "./Tour";
import SiteHeader from "./SiteHeader";
import { NetSwitch, useNetwork } from "./Network";
import { computeZakat, formatMoney, hijri, nisabUsd, NISAB_GRAMS, type Currency, type Metals, type Standard, type Valuation } from "@/lib/zakat";
import type { ScanReport } from "@/lib/scan";
import type { Net } from "@/lib/pay";

/** Devnet-only test recipient. Nobody holds its key: test payments simply land there. */
const TEST_FUND = "9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ";

type Rates = { currencies: Currency[]; metals: Metals; source: string; at: string };

const LOCALE_CURRENCY: Record<string, string> = {
  NG: "ngn", GB: "gbp", MY: "myr", ID: "idr", PK: "pkr", IN: "inr", AE: "aed", SA: "sar", EG: "egp", TR: "try",
  BD: "bdt", ZA: "zar", KE: "kes", CA: "cad", AU: "aud", EU: "eur", DE: "eur", FR: "eur", NL: "eur", PH: "php", SG: "sgd",
};

function guessCurrency() {
  if (typeof navigator === "undefined") return "usd";
  const region = (navigator.language.split("-")[1] || "").toUpperCase();
  return LOCALE_CURRENCY[region] ?? "usd";
}

export default function NisabApp({ initialAddress, payTo, payToName }: { initialAddress?: string; payTo?: string; payToName?: string }) {
  const { publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const [rates, setRates] = useState<Rates | null>(null);
  const [currencyCode, setCurrencyCode] = useState("usd");
  const [standard, setStandard] = useState<Standard>("gold");
  const [valuation, setValuation] = useState<Valuation>("honest");
  const [addressInput, setAddressInput] = useState(initialAddress && initialAddress !== "example" ? initialAddress : "");
  const [report, setReport] = useState<ScanReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [otherLocal, setOtherLocal] = useState("");
  const [debtsLocal, setDebtsLocal] = useState("");
  const [tour, setTour] = useState(false);
  const { net, setNet } = useNetwork();
  // While someone is looking at the example, an already-connected wallet must not replace it until they ask.
  const preferExample = useRef(initialAddress === "example");
  const connect = (n?: Net) => { preferExample.current = false; if (publicKey) scan(publicKey.toBase58(), n ?? net); else setVisible(true); };

  useEffect(() => {
    setCurrencyCode(guessCurrency());
    fetch("/api/rates")
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setRates(d)))
      .catch(() => setError("Couldn't load live gold and currency prices."));
  }, []);

  const scan = useCallback(async (addr: string, network: string) => {
    setBusy(true);
    setError(null);
    setExcluded(new Set());
    try {
      const r = await fetch(`/api/scan?address=${encodeURIComponent(addr)}${addr === "example" ? "" : `&net=${network}`}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Scan failed");
      setReport(d);
      if (d.example) setTour(true);
      const url = new URL(window.location.href);
      url.searchParams.set("wallet", addr);
      window.history.replaceState(null, "", url);
      setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed");
    } finally {
      setBusy(false);
    }
  }, []);

  // scan the connected wallet automatically, and rescan a real address when the network changes
  useEffect(() => {
    if (publicKey && !preferExample.current) {
      const a = publicKey.toBase58();
      setAddressInput(a);
      scan(a, net);
    }
  }, [publicKey, net, scan]);

  useEffect(() => {
    if (initialAddress && !publicKey) scan(initialAddress, net);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAddress, net, scan]);

  const cur: Currency = useMemo(
    () => rates?.currencies.find((c) => c.code === currencyCode) ?? { code: "usd", name: "US Dollar", usdPer: 1 },
    [rates, currencyCode],
  );
  const nisab = rates ? nisabUsd(rates.metals, standard) : 0;
  const walletUsd = useMemo(() => {
    if (!report) return 0;
    return report.lines.filter((l) => !excluded.has(l.mint)).reduce((s, l) => s + (valuation === "honest" ? l.honestUsd : l.marketUsd), 0);
  }, [report, excluded, valuation]);
  const otherUsd = (Number(otherLocal.replace(/,/g, "")) || 0) * cur.usdPer;
  const debtsUsd = (Number(debtsLocal.replace(/,/g, "")) || 0) * cur.usdPer;
  const z = computeZakat({ walletUsd, otherAssetsUsd: otherUsd, debtsUsd, nisab });
  const fmt = (usd: number) => formatMoney(usd, cur);
  const gap = report ? report.totals.marketUsd - report.totals.honestUsd : 0;
  const solUsd = report?.lines.find((l) => l.symbol === "SOL")?.priceUsd ?? 0;

  return (
    <div className="relative z-10 overflow-x-clip">
      <SiteHeader
        right={
          <>
            <NetSwitch compact />
            <button onClick={() => connect()} className="ink-btn shrink-0 rounded-full px-4 py-2 text-sm">
              {publicKey ? `${publicKey.toBase58().slice(0, 4)}…${publicKey.toBase58().slice(-4)}` : "Connect"}
            </button>
          </>
        }
      />

      {/* ---------- hero ---------- */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-6 md:grid-cols-[1.15fr_1fr] md:pt-12">
        <div className="rise min-w-0">
          <p className="mb-3 text-xs uppercase tracking-[.2em] text-gold">The scale · {hijri()}</p>
          <h1 className="font-serif text-[2.3rem] leading-[1.05] tracking-tight sm:text-5xl">
            Weigh a wallet against the <em className="text-green">nisab</em>.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2">
            Try the example first, no wallet needed. Then paste any Solana address, or connect yours. Nisab counts only what each token could really sell for.
          </p>
          <div className="mt-6 flex max-w-xl flex-col gap-2 rounded-2xl border border-gold/50 bg-gold/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">New here? Start with the example.</p>
              <p className="text-sm text-ink-2">No wallet, no sign-up. Live prices, a 3-step guide, and a full payment walk-through.</p>
            </div>
            <button onClick={() => { setAddressInput(""); preferExample.current = true; scan("example", net); }} disabled={busy} className="ink-btn shrink-0 rounded-full px-5 py-2.5 text-sm font-medium">
              {busy && !addressInput ? "Loading…" : "Try an example →"}
            </button>
          </div>
          <form
            className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (addressInput.trim()) { preferExample.current = false; scan(addressInput.trim(), net); }
            }}
          >
            <input
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Paste any Solana wallet address"
              className="num flex-1 rounded-full border border-ink/30 bg-white/60 px-5 py-3 text-sm outline-none focus:border-ink"
              spellCheck={false}
            />
            <button disabled={busy || !addressInput.trim()} className="ink-btn rounded-full px-6 py-3 text-sm font-medium">
              {busy ? "Weighing…" : "Weigh it"}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-2">
            <span>or</span>
            <button onClick={() => connect()} className="underline decoration-gold underline-offset-4 hover:text-ink">connect your wallet</button>
            <label className="flex min-w-0 items-center gap-2">
              <span className="shrink-0">currency</span>
              <select value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} className="min-w-0 max-w-[220px] rounded-md border border-ink/20 bg-white/60 px-2 py-1 text-ink">
                {(rates?.currencies ?? [{ code: "usd", name: "US Dollar", usdPer: 1 }]).map((c) => (
                  <option key={c.code} value={c.code}>{c.code.toUpperCase()} · {c.name}</option>
                ))}
              </select>
            </label>
          </div>
          {error && <p className="mt-4 rounded-lg border border-rust/40 bg-rust/5 px-4 py-3 text-sm text-rust">{error}</p>}
        </div>
        <div className="flex flex-col items-center">
          <Scale
            busy={busy}
            left={report ? z.net : 0}
            right={nisab}
            leftLabel={report ? formatMoney(z.net, cur, { compact: true }) : "?"}
            rightLabel={rates ? formatMoney(nisab, cur, { compact: true }) : "…"}
          />
          <p className="mt-2 text-center text-xs text-ink-2">
            Nisab today: {NISAB_GRAMS[standard]} g of {standard} = <b className="num text-ink">{rates ? fmt(nisab) : "…"}</b>
            <br />live {standard} price from CoinGecko · {hijri()}
          </p>
        </div>
      </section>

      {/* ---------- result ---------- */}
      {report && rates && (
        <section id="result" className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-16">
          {report.example && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-3 text-sm">
              <p><b>Example wallet.</b> The holdings are made up; every price, liquidity figure and exit quote is live from CoinGecko and Solana right now.</p>
              <button onClick={() => setTour(true)} className="underline underline-offset-4">Replay the guide</button>
            </div>
          )}
          {report.network === "devnet" && (
            <div className="mb-5 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-3 text-sm">
              <b>Test mode (devnet).</b> Reading this wallet&apos;s devnet SOL, priced at today&apos;s real SOL price. Devnet tokens have no market, so they are left out. Payments send devnet SOL: nothing real moves.
            </div>
          )}
          {!report.example && report.network !== "devnet" && report.totals.marketUsd < 0.01 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/20 bg-white/50 px-5 py-3 text-sm">
              <p><b>This wallet is empty on mainnet.</b> If it&apos;s a test wallet (Phantom &ldquo;Testnet Mode&rdquo;), switch Nisab to Test.</p>
              <button onClick={() => setNet("devnet")} className="ink-btn rounded-full px-4 py-1.5 text-xs">Switch to Test</button>
            </div>
          )}
          <div className="rise grid gap-6 md:grid-cols-[1.3fr_1fr]">
            <div id="verdict" className="rounded-3xl border border-ink bg-white/50 p-6 shadow-[6px_6px_0_var(--ink)] md:p-7">
              <p className="text-xs uppercase tracking-[.2em] text-ink-2">
                {report.example ? "Example wallet" : `${report.address.slice(0, 4)}…${report.address.slice(-4)}`} · weighed {new Date(report.scannedAt).toLocaleTimeString()}
              </p>
              {z.above ? (
                <>
                  <p className="mt-4 font-serif text-2xl">Your zakat this year</p>
                  <p className="num mt-1 text-5xl font-semibold tracking-tight text-green md:text-6xl">{fmt(z.due)}</p>
                  <p className="mt-3 text-ink-2">
                    2.5% of <b className="num text-ink">{fmt(z.net)}</b>, which is {z.ratio.toFixed(1)}× the nisab.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-4 font-serif text-2xl">No zakat due on this wallet</p>
                  <p className="num mt-1 text-5xl font-semibold tracking-tight md:text-6xl">{fmt(0)}</p>
                  <p className="mt-3 text-ink-2">
                    You hold <b className="num text-ink">{fmt(z.net)}</b>, which is <b className="num text-ink">{fmt(Math.max(0, nisab - z.net))}</b> below the nisab.
                    Add cash or savings you hold elsewhere below: zakat is on your total wealth.
                  </p>
                </>
              )}
              {gap > 1 && valuation === "honest" && (
                <div className="mt-6 rounded-2xl bg-paper-2 p-4 text-sm">
                  <p>
                    <b>Your wallet shows {fmt(report.totals.marketUsd)}.</b> If you sold everything right now you would get about{" "}
                    <b className="text-green">{fmt(report.totals.honestUsd)}</b>.
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-rust/20">
                    <div className="h-full rounded-full bg-green" style={{ width: `${Math.min(100, (report.totals.honestUsd / Math.max(report.totals.marketUsd, 1)) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-ink-2">
                    The gap of {fmt(gap)} is thin liquidity, dead pools and price impact. Nisab doesn&apos;t make you pay zakat on money you can&apos;t get.
                  </p>
                </div>
              )}
            </div>

            {/* settings */}
            <div className="rounded-3xl border border-rule bg-white/30 p-6 text-sm">
              <p className="font-serif text-xl">Adjust</p>
              <div className="mt-4 space-y-4">
                <Toggle label="Nisab standard" value={standard} onChange={(v) => setStandard(v as Standard)}
                  options={[{ v: "gold", l: "Gold · 85 g" }, { v: "silver", l: "Silver · 595 g" }]}
                  hint="Silver gives a lower threshold, so more people pay. Many scholars prefer it for cash wealth." />
                <Toggle label="Value tokens at" value={valuation} onChange={(v) => setValuation(v as Valuation)}
                  options={[{ v: "honest", l: "What I could sell for" }, { v: "market", l: "Screen price" }]}
                  hint="Honest value uses live liquidity: a $5k memecoin in a $3k pool isn't $5k of wealth." />
                <Field label={`Cash, bank, gold held elsewhere (${cur.code.toUpperCase()})`} value={otherLocal} onChange={setOtherLocal} />
                <Field label={`Debts due now (${cur.code.toUpperCase()})`} value={debtsLocal} onChange={setDebtsLocal} />
              </div>
            </div>
          </div>

          <Ledger report={report} cur={cur} valuation={valuation} excluded={excluded} setExcluded={setExcluded} />

          <PayPanel
            dueUsd={z.due}
            cur={cur}
            solUsd={solUsd}
            defaultTo={payTo ?? (report.example ? TEST_FUND : undefined)}
            defaultToName={payToName ?? (report.example ? "Nisab test fund (devnet)" : undefined)}
            hijriYear={hijri().split(" ").pop() ?? ""}
            example={!!report.example}
            onConnect={connect}
          />
        </section>
      )}

      {tour && report?.example && <Tour onClose={() => setTour(false)} />}
      {!report && (
        <section className="mx-auto w-full max-w-6xl px-5 pb-16">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["1 · Weigh", "Every token priced by CoinGecko, then checked against real liquidity."],
              ["2 · Adjust", "Gold or silver nisab, other savings, debts. Your currency."],
              ["3 · Pay", "One signature to a charity's wallet, with a receipt anyone can verify."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl border border-rule bg-white/30 p-5">
                <p className="font-serif text-lg">{t}</p>
                <p className="mt-1 text-sm text-ink-2">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-2">New to zakat or Solana? Read the <a href="/docs" className="underline decoration-gold underline-offset-4">short guide</a>.</p>
        </section>
      )}
      <Attribution source={rates?.source ?? report?.source} />
    </div>
  );
}

function Toggle({ label, value, options, onChange, hint }: { label: string; value: string; options: { v: string; l: string }[]; onChange: (v: string) => void; hint?: string }) {
  return (
    <div>
      <p className="mb-1.5 text-xs uppercase tracking-wider text-ink-2">{label}</p>
      <div className="flex rounded-full border border-ink/30 p-1">
        {options.map((o) => (
          <button key={o.v} onClick={() => onChange(o.v)} className={`flex-1 rounded-full px-3 py-1.5 transition ${value === o.v ? "bg-ink text-paper" : "hover:bg-ink/5"}`}>
            {o.l}
          </button>
        ))}
      </div>
      {hint && <p className="mt-1.5 text-xs text-ink-2">{hint}</p>}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-wider text-ink-2">{label}</span>
      <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} placeholder="0"
        className="num w-full rounded-xl border border-ink/30 bg-white/60 px-3 py-2 outline-none focus:border-ink" />
    </label>
  );
}
