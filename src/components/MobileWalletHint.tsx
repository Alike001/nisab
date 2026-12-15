"use client";
import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";

/**
 * Phone browsers have no wallet extension. This offers to reopen the same page inside
 * the Phantom or Solflare app, where the wallet is built in. Shown only on phones, before connecting.
 */
export default function MobileWalletHint({ className = "" }: { className?: string }) {
  const { publicKey } = useWallet();
  const [url, setUrl] = useState("");
  useEffect(() => {
    const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const inWallet = "phantom" in window || "solflare" in window || /Phantom|Solflare/i.test(navigator.userAgent);
    if (phone && !inWallet) setUrl(window.location.href);
  }, []);
  if (!url || publicKey) return null;
  const u = encodeURIComponent(url);
  const ref = encodeURIComponent(window.location.origin);
  return (
    <div className={`rounded-2xl border border-rule bg-white/60 p-4 text-sm ${className}`}>
      <p className="font-medium">On a phone?</p>
      <p className="mt-1 text-ink-2">Open this page inside your wallet app to connect in one tap.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={`https://phantom.app/ul/browse/${u}?ref=${ref}`} className="ink-btn rounded-full px-3 py-2 text-center text-xs">Open in Phantom</a>
        <a href={`https://solflare.com/ul/v1/browse/${u}?ref=${ref}`} className="ghost-btn rounded-full px-3 py-2 text-center text-xs">Open in Solflare</a>
      </div>
    </div>
  );
}
