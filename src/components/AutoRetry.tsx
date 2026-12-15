"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** A payment that just landed can take a few seconds to be readable; look again a few times on its own. */
export default function AutoRetry({ every = 3000, times = 6 }: { every?: number; times?: number }) {
  const router = useRouter();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= times) return;
    const t = setTimeout(() => { setN(n + 1); router.refresh(); }, every);
    return () => clearTimeout(t);
  }, [n, every, times, router]);
  return n < times ? <p className="mt-3 text-xs text-ink-2">Checking again automatically…</p> : null;
}
