"use client";
import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import Attribution from "@/components/Attribution";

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
  const ok = name.trim().length > 1 && valid(wallet);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const q = `to=${wallet.trim()}&name=${encodeURIComponent(name.trim())}`;
  const payLink = `${origin}/?${q}`;
  const actionUrl = `${origin}/api/actions/give?${q}`;
  const blink = `https://dial.to/?action=${encodeURIComponent(`solana-action:${actionUrl}`)}`;

  const copy = (k: string, v: string) => {
    navigator.clipboard.writeText(v);
    setCopied(k);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <a href="/" className="font-serif text-3xl font-semibold tracking-tight">Nisab</a>
        <a href="/" className="text-sm hover:underline">Weigh a wallet →</a>
      </header>
      <main className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-[.2em] text-gold">For mosques, charities and zakat funds</p>
          <h1 className="mt-3 font-serif text-5xl leading-tight tracking-tight">Collect zakat on Solana with one link.</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-2">
            Most givers don&apos;t know what they owe on their crypto, so they don&apos;t give it. Your link fixes that. Donors tap{" "}
            <b className="text-ink">Pay my exact zakat</b>: Nisab weighs their wallet with live CoinGecko prices and sends exactly 2.5% straight to your wallet in USDC.
            No sign-up, no fees, no one in between.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-ink-2">
            <li>✓ Works as a link, a QR on the mosque wall, or a Blink that pays right inside X</li>
            <li>✓ Every gift carries an on-chain memo marking it as zakat</li>
            <li>✓ Funds land directly in your wallet: Nisab never holds money</li>
          </ul>
        </div>
        <div className="rounded-3xl border border-ink bg-white/50 p-7 shadow-[6px_6px_0_var(--ink)]">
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
          <div className={`mt-6 space-y-4 transition ${ok ? "" : "pointer-events-none opacity-40"}`}>
            {[
              ["Donation page", payLink, "Opens Nisab with your wallet pre-filled as the recipient."],
              ["Blink (pays inside X and wallets)", blink, "Post it on X: donors see buttons and pay without leaving the feed."],
              ["Action URL (for developers)", actionUrl, "Raw Solana Action endpoint."],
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
          </div>
        </div>
      </main>
      <Attribution />
    </div>
  );
}
