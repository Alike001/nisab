"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { TEST_WALLET_NAME } from "@/lib/test-wallet";
import MobileWalletHint from "./MobileWalletHint";
import Scale from "./Scale";
import Ledger from "./Ledger";
import PayPanel from "./PayPanel";
import Attribution from "./Attribution";
import Tour from "./Tour";
import SiteHeader from "./SiteHeader";
import { NetSwitch, useNetwork } from "./Network";
import WalletMenu from "./WalletMenu";
import { useCountUp } from "./useCountUp";
import { computeZakat, formatMoney, hijri, hijriYear, nisabUsd, NISAB_GRAMS, type Currency, type Metals, type Standard, type Valuation } from "@/lib/zakat";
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

/** Several wallets as one person's wealth: the same token in two wallets becomes one ledger line. */
function mergeReports(main: ScanReport | null, more: ScanReport[]): (ScanReport & { wallets?: string[] }) | null {
  if (!main || main.example || !more.length) return main;
  const all = [main, ...more];
  const byMint = new Map<string, ScanReport["lines"][number]>();
  for (const r of all)
    for (const l of r.lines) {
      const p = byMint.get(l.mint);
      if (!p) byMint.set(l.mint, { ...l });
      else Object.assign(p, { amount: p.amount + l.amount, marketUsd: p.marketUsd + l.marketUsd, honestUsd: p.honestUsd + l.honestUsd });
    }
  const lines = [...byMint.values()].sort((a, b) => b.marketUsd - a.marketUsd || b.amount - a.amount);
  return {
    ...main,
    wallets: all.map((r) => r.address),
    lines,
    totals: {
      marketUsd: lines.reduce((s, l) => s + l.marketUsd, 0),
      honestUsd: lines.reduce((s, l) => s + l.honestUsd, 0),
      unpricedCount: lines.filter((l) => l.status === "unpriced").length,
      tokenCount: lines.length,
    },
  };
}

export default function NisabApp({ initialAddress, payTo, payToName, initialNet }: { initialAddress?: string; payTo?: string; payToName?: string; initialNet?: "devnet" }) {
  const { publicKey, select, wallet } = useWallet();
  const { setVisible } = useWalletModal();
  const [rates, setRates] = useState<Rates | null>(null);
  const [currencyCode, setCurrencyCode] = useState("usd");
  const [standard, setStandard] = useState<Standard>("gold");
  const [valuation, setValuation] = useState<Valuation>("honest");
  const [addressInput, setAddressInput] = useState(initialAddress && initialAddress !== "example" ? initialAddress : "");
  const [mainReport, setReport] = useState<ScanReport | null>(null);
  const [extras, setExtras] = useState<{ addr: string; report: ScanReport | null; error?: string }[]>([]);
  const [extraInput, setExtraInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [otherLocal, setOtherLocal] = useState("");
  const [debtsLocal, setDebtsLocal] = useState("");
  const [tour, setTour] = useState(false);
  const { net, setNet } = useNetwork();
  // A charity's test link (?net=devnet) opens the app in Test mode.
  useEffect(() => { if (initialNet) setNet(initialNet); }, [initialNet]); // eslint-disable-line react-hooks/exhaustive-deps

  /* What is on the scale. src says who asked for it; scroll only when a person clicked. */
  type Target = { addr: string; src: "url" | "wallet" | "typed" | "example"; scroll: boolean };
  const [target, setTarget] = useState<Target | null>(
    // The example opens with its guide; a wallet from the URL just loads, without jumping down the page.
    initialAddress ? { addr: initialAddress, src: initialAddress === "example" ? "example" : "url", scroll: initialAddress === "example" } : null,
  );
  const wantWallet = useRef(false); // the person pressed Connect: their wallet should take over the scale
  const doneFor = useRef<Target | null>(null); // the target whose scroll/guide has already happened
  const reqId = useRef(0);

  useEffect(() => {
    setCurrencyCode(guessCurrency());
    fetch("/api/rates")
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setRates(d)))
      .catch(() => setError("Couldn't load live gold and currency prices."));
  }, []);

  const scan = useCallback(async (addr: string, network: string, scroll: boolean): Promise<boolean> => {
    const id = ++reqId.current;
    setBusy(true);
    setError(null);
    setExcluded(new Set());
    try {
      const r = await fetch(`/api/scan?address=${encodeURIComponent(addr)}${addr === "example" ? "" : `&net=${network}`}`);
      const d = await r.json();
      if (id !== reqId.current) return false; // a newer scan started; drop this one
      if (!r.ok) throw new Error(d.error || "Scan failed");
      setReport(d);
      if (d.example && scroll) setTour(true);
      const url = new URL(window.location.href);
      url.searchParams.set("wallet", addr);
      window.history.replaceState(null, "", url);
      if (scroll) setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
      return true;
    } catch (e) {
      if (id === reqId.current) setError(e instanceof Error ? e.message : "Scan failed");
      return false;
    } finally {
      if (id === reqId.current) setBusy(false);
    }
  }, []);

  // Scan whenever the target or the network changes. A network change rescans the same wallet, without scrolling.
  useEffect(() => {
    if (!target) {
      setReport(null);
      const url = new URL(window.location.href);
      if (url.searchParams.has("wallet")) { url.searchParams.delete("wallet"); window.history.replaceState(null, "", url); }
      return;
    }
    const t = target;
    scan(t.addr, net, t.scroll && doneFor.current !== t).then((done) => { if (done) doneFor.current = t; });
  }, [target, net, scan]);

  // A connected wallet goes on the scale when nothing else is there, or when the person just pressed Connect.
  useEffect(() => {
    if (publicKey) {
      const addr = publicKey.toBase58();
      const asked = wantWallet.current;
      wantWallet.current = false;
      setTarget((t) => (asked || !t || t.src === "wallet" ? { addr, src: "wallet", scroll: asked } : t));
      setAddressInput((v) => (asked || !v ? addr : v));
    } else {
      setTarget((t) => (t?.src === "wallet" ? null : t));
    }
  }, [publicKey]);

  const weighMine = (n?: Net) => {
    if (n) setNet(n);
    if (publicKey) {
      setAddressInput(publicKey.toBase58());
      setTarget({ addr: publicKey.toBase58(), src: "wallet", scroll: true });
    } else {
      wantWallet.current = true;
      setVisible(true);
    }
  };
  const startTestWallet = () => {
    setNet("devnet");
    if (publicKey && wallet?.adapter.name === TEST_WALLET_NAME) return weighMine("devnet");
    wantWallet.current = true;
    select(TEST_WALLET_NAME);
  };
  // Once the faucet tops up the test wallet, weigh it again so the new balance shows.
  useEffect(() => {
    const onFunded = (e: Event) => {
      const addr = (e as CustomEvent<string>).detail;
      setTarget((t) => (t && t.addr === addr ? { ...t, scroll: false } : t));
    };
    window.addEventListener("nisab-test-funded", onFunded);
    return () => window.removeEventListener("nisab-test-funded", onFunded);
  }, []);
  const tryExample = () => { setAddressInput(""); setTarget({ addr: "example", src: "example", scroll: true }); };

  /* Other wallets the same person owns: zakat is on total wealth, so they are weighed together. */
  const mainAddr = target?.addr;
  useEffect(() => setExtras([]), [mainAddr]);
  const fetchExtra = useCallback(async (addr: string, network: string) => {
    try {
      const r = await fetch(`/api/scan?address=${encodeURIComponent(addr)}&net=${network}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Scan failed");
      setExtras((xs) => xs.map((x) => (x.addr === addr ? { addr, report: d } : x)));
    } catch (e) {
      setExtras((xs) => xs.map((x) => (x.addr === addr ? { addr, report: null, error: e instanceof Error ? e.message : "Scan failed" } : x)));
    }
  }, []);
  const extrasRef = useRef(extras);
  extrasRef.current = extras;
  useEffect(() => {
    extrasRef.current.forEach((x) => fetchExtra(x.addr, net));
  }, [net, fetchExtra]);
  const addExtra = () => {
    const a = extraInput.trim();
    if (!a) return;
    if (a === mainAddr || extras.some((x) => x.addr === a)) return setExtraInput("");
    setExtras((xs) => [...xs, { addr: a, report: null }]);
    setExtraInput("");
    fetchExtra(a, net);
  };
  const report = useMemo(() => mergeReports(mainReport, extras.map((x) => x.report).filter((r): r is ScanReport => !!r)), [mainReport, extras]);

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
  const dueShown = useCountUp(z.due);
  const solUsd = report?.lines.find((l) => l.symbol === "SOL")?.priceUsd ?? 0;

  return (
    <div className="relative z-10 overflow-x-clip">
      <SiteHeader
        right={
          <>
            <NetSwitch compact />
            <WalletMenu onWeigh={() => weighMine()} onConnectIntent={() => { wantWallet.current = true; }} />
          </>
        }
      />

      {/* ---------- hero ---------- */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-6 print:hidden md:grid-cols-[1.15fr_1fr] md:pt-12">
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
            <button onClick={tryExample} disabled={busy} className="ink-btn shrink-0 rounded-full px-5 py-2.5 text-sm font-medium">
              {busy && !addressInput ? "Loading…" : "Try an example →"}
            </button>
          </div>
          <form
            className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              const a = addressInput.trim();
              if (a) setTarget({ addr: a, src: publicKey && a === publicKey.toBase58() ? "wallet" : "typed", scroll: true });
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
            <button onClick={() => weighMine()} className="underline decoration-gold underline-offset-4 hover:text-ink">connect your wallet</button>
            <span>or</span>
            <button onClick={startTestWallet} className="underline decoration-gold underline-offset-4 hover:text-ink" title="A free devnet wallet in this browser, topped up with test SOL">use a free test wallet</button>
            <label className="flex min-w-0 items-center gap-2">
              <span className="shrink-0">currency</span>
              <select aria-label="Currency" value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} className="select-pill min-w-0 max-w-[230px] cursor-pointer rounded-full border border-ink/25 bg-white/60 py-1.5 pl-3.5 text-sm text-ink outline-none hover:border-ink focus:border-ink">
                {(rates?.currencies ?? [{ code: "usd", name: "US Dollar", usdPer: 1 }]).map((c) => (
                  <option key={c.code} value={c.code}>{c.code.toUpperCase()} · {c.name}</option>
                ))}
              </select>
            </label>
          </div>
          <MobileWalletHint className="mt-4 max-w-xl" />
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
          {/* Only on paper: the statement header */}
          <div className="mb-6 hidden border-b border-ink pb-4 print:block">
            <p className="font-serif text-3xl">Nisab · Zakat statement</p>
            <p className="mt-1 text-sm">{new Date(report.scannedAt).toUTCString().slice(0, 22)} UTC · {hijri(new Date(report.scannedAt))}{report.network === "devnet" ? " · test (devnet)" : ""}</p>
            <p className="num mt-2 break-all text-xs">Wallets: {report.example ? "example wallet" : (report.wallets ?? [report.address]).join(", ")}</p>
            <p className="mt-2 text-sm">
              Nisab ({standard}, {standard === "gold" ? "85 g" : "595 g"}): {fmt(nisab)} · Tokens valued at {valuation === "honest" ? "what they could sell for" : "screen price"} · Net wealth {fmt(z.net)} · <b>Zakat due {fmt(z.due)}</b>
            </p>
            <p className="mt-1 text-xs">Prices: {report.source}. Nisab is a calculator, not a fatwa.</p>
          </div>
          {report.example && (
            <div className="mb-5 flex flex-wrap print:hidden items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-3 text-sm">
              <p><b>Example wallet.</b> The holdings are made up; every price, liquidity figure and exit quote is live from CoinGecko and Solana right now. The Real / Test switch applies when you weigh your own wallet.</p>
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
          <div className="rise grid gap-6 md:grid-cols-[1.3fr_1fr] print:block">
            <div id="verdict" className="flex flex-col rounded-3xl border border-ink bg-white/50 p-6 shadow-[6px_6px_0_var(--ink)] md:p-7">
              <p className="text-xs uppercase tracking-[.2em] text-ink-2">
                {report.example ? "Example wallet" : report.wallets && report.wallets.length > 1 ? `${report.wallets.length} wallets together` : `${report.address.slice(0, 4)}…${report.address.slice(-4)}`} · weighed {new Date(report.scannedAt).toLocaleTimeString()}
              </p>
              {z.above ? (
                <>
                  <p className="mt-4 font-serif text-2xl">Your zakat this year</p>
                  <p className="num mt-1 text-5xl font-semibold tracking-tight text-green md:text-6xl"><span className="print:hidden">{fmt(dueShown)}</span><span className="hidden print:inline">{fmt(z.due)}</span></p>
                  <p className="mt-3 text-ink-2">
                    2.5% of <b className="num text-ink">{fmt(z.net)}</b>, which is {z.ratio.toFixed(1)}× the nisab.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-4 font-serif text-2xl">No zakat due on this wallet</p>
                  <p className="num mt-1 text-5xl font-semibold tracking-tight md:text-6xl">{fmt(0)}</p>
                  <p className="mt-3 text-ink-2">
                    You hold <b className="num text-ink">{fmt(z.net)}</b>, which is <b className="num text-ink">{fmt(Math.max(0, nisab - z.net))}</b> below the {standard} nisab.
                  </p>
                  <div className="mt-5">
                    <div className="flex justify-between text-xs text-ink-2">
                      <span>{Math.min(100, z.ratio * 100).toFixed(z.ratio < 0.1 ? 1 : 0)}% of the way to the nisab</span>
                      <span className="num">{fmt(nisab)}</span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink/10">
                      <div className="h-full rounded-full bg-gold transition-[width] duration-700" style={{ width: `${Math.max(1.5, Math.min(100, z.ratio * 100))}%` }} />
                    </div>
                  </div>
                  <ul className="mt-5 space-y-2 text-sm text-ink-2">
                    {standard === "gold" && rates && (() => {
                      const s = nisabUsd(rates.metals, "silver");
                      const zs = computeZakat({ walletUsd, otherAssetsUsd: otherUsd, debtsUsd, nisab: s });
                      return (
                        <li>
                          On the <button onClick={() => setStandard("silver")} className="underline decoration-gold underline-offset-4">silver standard</button> ({fmt(s)}),{" "}
                          {zs.above ? <>zakat would be <b className="num text-ink">{fmt(zs.due)}</b>.</> : "you would still be below the nisab."}
                        </li>
                      );
                    })()}
                    <li>Zakat is on your total wealth: add cash, bank savings or gold you hold elsewhere in <b className="text-ink">Adjust</b>.</li>
                    <li>You can still give sadaqah (voluntary charity) below: any amount, same receipt.</li>
                  </ul>
                </>
              )}
              <button onClick={() => window.print()} className="mt-4 self-start text-sm underline decoration-gold underline-offset-4 hover:text-ink print:hidden">
                Save as a statement (PDF)
              </button>
              <div className="flex-1" />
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
            <div className="rounded-3xl border border-rule bg-white/30 p-6 text-sm print:hidden">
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
                {!report.example && (
                  <div>
                    <span className="mb-1.5 block text-xs uppercase tracking-wider text-ink-2">Other wallets you own</span>
                    <form className="flex gap-2 print:hidden" onSubmit={(e) => { e.preventDefault(); addExtra(); }}>
                      <input value={extraInput} onChange={(e) => setExtraInput(e.target.value)} placeholder="Add another Solana address" spellCheck={false}
                        className="num min-w-0 flex-1 rounded-xl border border-ink/30 bg-white/60 px-3 py-2 text-xs outline-none focus:border-ink" />
                      <button disabled={!extraInput.trim()} className="ink-btn rounded-xl px-3 text-xs">Add</button>
                    </form>
                    {extras.length > 0 && (
                      <ul className="mt-2 space-y-1.5">
                        {extras.map((x) => (
                          <li key={x.addr} className="flex items-center gap-2 rounded-lg bg-paper-2 px-3 py-1.5 text-xs">
                            <span className="num flex-1">{x.addr.slice(0, 4)}…{x.addr.slice(-4)}</span>
                            <span className={x.error ? "text-rust" : "text-ink-2"}>{x.error ? "couldn't read" : x.report ? fmt(x.report.totals.honestUsd) : "weighing…"}</span>
                            <button aria-label="Remove wallet" onClick={() => setExtras((xs) => xs.filter((y) => y.addr !== x.addr))} className="text-ink-2 hover:text-rust">×</button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <span className="mt-1 block text-xs text-ink-2">Zakat is on all your wealth, so wallets are weighed together against one nisab.</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Ledger report={report} cur={cur} valuation={valuation} excluded={excluded} setExcluded={setExcluded} />

          <PayPanel
            dueUsd={z.due}
            cur={cur}
            solUsd={solUsd}
            defaultTo={payTo ?? (report.example || report.network === "devnet" ? TEST_FUND : undefined)}
            defaultToName={payToName ?? (report.example || report.network === "devnet" ? "Nisab test fund (devnet)" : undefined)}
            hijriYear={hijriYear()}
            example={!!report.example}
            onConnect={weighMine}
            onTestWallet={startTestWallet}
            usdcHeld={
              mainReport && !mainReport.example && mainReport.network !== "devnet" && publicKey?.toBase58() === mainReport.address
                ? mainReport.lines.filter((l) => l.mint === "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v").reduce((a, l) => a + l.amount, 0)
                : undefined
            }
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
