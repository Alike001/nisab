import { Suspense } from "react";
import type { Metadata } from "next";
import Providers from "@/components/Providers";
import NisabApp from "@/components/NisabApp";

export const metadata: Metadata = { title: "Weigh a wallet · Nisab" };

async function App({ searchParams }: { searchParams: PageProps<"/app">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return (
    <Providers>
      <NisabApp initialAddress={one(sp.wallet)} payTo={one(sp.to)} payToName={one(sp.name)} initialNet={one(sp.net) === "devnet" ? "devnet" : undefined} />
    </Providers>
  );
}

export default function Page(props: PageProps<"/app">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-10 font-serif text-3xl">Nisab</div>}>
      <App searchParams={props.searchParams} />
    </Suspense>
  );
}
