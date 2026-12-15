import { Suspense } from "react";
import type { Metadata } from "next";
import Providers from "@/components/Providers";
import NisabApp from "@/components/NisabApp";
import Intro from "@/components/Intro";

export const metadata: Metadata = { title: "Weigh a wallet · Nisab" };

async function App({ searchParams }: { searchParams: PageProps<"/app">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return (
    <Providers>
      <NisabApp initialAddress={one(sp.wallet)} payTo={one(sp.to)} payToName={one(sp.name)} initialNet={one(sp.net) === "devnet" ? "devnet" : one(sp.net) === "mainnet" ? "mainnet" : undefined} />
    </Providers>
  );
}

export default function Page(props: PageProps<"/app">) {
  return (
    <>
      {/* Outside the Suspense boundary: the intro is in the first HTML, so nothing flashes before it. */}
      <Intro />
      <Suspense fallback={<div className="min-h-[70vh]" />}>
        <App searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
