"use client";
import SiteHeader from "@/components/SiteHeader";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { PublicKey } from "@solana/web3.js";
import Attribution from "@/components/Attribution";
import { copyText } from "@/lib/copy";

function valid(s: string) {
  try {
    new PublicKey(s.trim());
    return true;
  } catch {
    return false;
  }
}

export default function Give() {
  const [name, setName] = useState("");
  const [wallet, setWallet] = useState("");
  const [copied, setCopied] = useState("");
  const [test, setTest] = useState(false);
  const [qr, setQr] = useState("");
  const ok = name.trim().length > 1 && valid(wallet);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  // Remember the charity on this device, so closing the tab doesn't mean typing it all again.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("nisab-give") || "null");
      if (saved) { setName(saved.name ?? ""); setWallet(saved.wallet ?? ""); setTest(!!saved.test); }
    } catch { /* private mode */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem("nisab-give", JSON.stringify({ name, wallet, test })); } catch { /* private mode */ }
  }, [loaded, name, wallet, test]);
  const [find, setFind] = useState("");
  const q = `to=${wallet.trim()}&name=${encodeURIComponent(name.trim())}${test ? "&net=devnet" : ""}`;
  const payLink = `${origin}/app?${q}`;
  const actionUrl = `${origin}/api/actions/give?${q}`;
  const blink = `${origin}/blink?action=${encodeURIComponent(`solana-action:${actionUrl}`)}`;
  const received = `${origin}/received/${wallet.trim()}?net=${test ? "devnet" : "mainnet"}&name=${encodeURIComponent(name.trim())}`;

  useEffect(() => {
    if (!ok) return setQr("");
    QRCode.toDataURL(blink, { margin: 1, width: 480, color: { dark: "#1d1a15", light: "#fbf8f1" } }).then(setQr).catch(() => setQr(""));
  }, [ok, blink]);

  const copy = (k: string, v: string) => {
    copyText(v);
    setCopied(k);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 md:grid-cols-2 [&>*]:min-w-0">
        <div>
          <p className="text-xs uppercase tracking-[.2em] text-gold">For mosques, charities and zakat funds</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Collect zakat on Solana with one link.</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-2">
            Most givers don&apos;t know what they owe on their crypto, so they don&apos;t give it. Your link fixes that. Donors tap{" "}
            <b className="text-ink">Pay my exact zakat</b>: Nisab weighs their wallet with live CoinGecko prices and sends exactly 2.5% straight to your wallet in USDC.
            No sign-up, no fees, no one in between.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-ink-2">
            <li>✓ Works as a link, a QR on the mosque wall, or a Blink any Solana Action client can show</li>
            <li>✓ Every gift carries an on-chain memo marking it as zakat</li>
            <li>✓ Funds land directly in your wallet: Nisab never holds money</li>
          </ul>
          <a href="/blink" className="ghost-btn mt-6 inline-block rounded-full px-5 py-2.5 text-sm">See a working test Blink →</a>
          <form
            onSubmit={(e) => { e.preventDefault(); if (valid(find)) window.location.href = `/received/${find.trim()}?net=${test ? "devnet" : "mainnet"}`; }}
            className="mt-8 rounded-2xl border border-rule bg-paper-2 p-4"
          >
            <p className="text-sm font-medium">Already set up? See the zakat your wallet received</p>
            <p className="mt-1 text-xs text-ink-2">Paste the receiving wallet. No login: gifts are read live from Solana.</p>
            <div className="mt-3 flex gap-2">
              <input value={find} onChange={(e) => setFind(e.target.value)} aria-label="Receiving wallet" placeholder="Receiving wallet address" spellCheck={false}
                className="num min-w-0 flex-1 rounded-xl border border-ink/30 bg-white/60 px-3 py-2 text-xs outline-none focus:border-ink" />
              <button disabled={!valid(find)} className="ink-btn rounded-xl px-4 text-xs disabled:opacity-40">Open</button>
            </div>
          </form>
        </div>
        <div className="rounded-3xl border border-ink bg-white/50 p-5 shadow-[6px_6px_0_var(--ink)] sm:p-7">
          <label className="block text-sm">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-ink-2">Organisation name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lagos Central Mosque Zakat Fund"
              className="w-full rounded-xl border border-ink/30 bg-white/60 px-3 py-2.5 outline-none focus:border-ink" />
          </label>
          <label className="mt-4 block text-sm">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-ink-2">Solana wallet that receives zakat</span>
            <input value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="Your Solana address" spellCheck={false}
              className="num w-full rounded-xl border border-ink/30 bg-white/60 px-3 py-2.5 outline-none focus:border-ink" />
            {wallet && !valid(wallet) && <span className="mt-1 block text-xs text-rust">That isn&apos;t a valid Solana address.</span>}
          </label>
          <div role="radiogroup" aria-label="Link type" className="mt-4 flex rounded-full border border-ink/25 bg-white/50 p-0.5 text-xs">
            {[[false, "Real · USDC on mainnet"], [true, "Test · devnet SOL"]].map(([v, l]) => (
              <button key={String(v)} role="radio" aria-checked={test === v} onClick={() => setTest(v as boolean)}
                className={`flex-1 rounded-full px-3 py-1.5 transition ${test === v ? (v ? "bg-gold text-ink" : "bg-ink text-paper") : "text-ink-2"}`}>{l as string}</button>
            ))}
          </div>
          {!ok && <p className="mt-3 text-xs text-ink-2">Fill in both fields and your links appear below.</p>}
          {ok && (
            <p className="mt-3 text-xs text-ink-2">
              Saved on this device: come back to <b className="text-ink">/give</b> any time and your links are here.{" "}
              <button onClick={() => { setName(""); setWallet(""); setTest(false); }} className="underline">Clear</button>
            </p>
          )}
          <div className={`mt-6 space-y-4 transition ${ok ? "" : "pointer-events-none opacity-40"}`}>
            {[
              ["Donation page", payLink, "Opens Nisab with your wallet pre-filled as the recipient."],
              ["Blink (one-link payment)", blink, "Share it anywhere. Donors tap a button and sign once; \"Pay my exact zakat\" weighs their wallet first."],
              ["Zakat received (your page)", received, "Every gift paid through Nisab, read live from Solana: who, how much, when. No need to open your wallet."],
              ["Action URL (for developers)", actionUrl, "Raw Solana Action endpoint, for any Blink client or wallet."],
            ].map(([label, url, hint]) => (
              <div key={label}>
                <p className="text-xs uppercase tracking-wider text-ink-2">{label}</p>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={ok ? url : ""} className="num min-w-0 flex-1 rounded-xl border border-rule bg-paper-2 px-3 py-2 text-xs" />
                  <button onClick={() => copy(label, url)} className="ink-btn rounded-xl px-4 text-xs">{copied === label ? "Copied" : "Copy"}</button>
                  <a href={url} target="_blank" rel="noreferrer" className="ghost-btn grid place-items-center rounded-xl px-3 text-xs">Open</a>
                </div>
                <p className="mt-1 text-xs text-ink-2">{hint}</p>
              </div>
            ))}
            {qr && (
              <div className="flex items-center gap-4 rounded-2xl border border-rule bg-paper-2 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="QR code for your Blink" className="h-28 w-28 rounded-lg" />
                <div className="text-xs text-ink-2">
                  <p className="font-medium text-ink">QR code for the mosque wall</p>
                  <p className="mt-1">Scans open your Blink on any phone.</p>
                  <a download={`nisab-${name.trim().replace(/\W+/g, "-").toLowerCase() || "zakat"}-qr.png`} href={qr} className="ink-btn mt-2 inline-block rounded-full px-4 py-1.5">Download PNG</a>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      <Attribution />
    </div>
  );
}
