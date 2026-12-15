import { Suspense } from "react";
import Providers from "@/components/Providers";
import NisabApp from "@/components/NisabApp";

async function App({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return (
    <Providers>
      <NisabApp initialAddress={one(sp.wallet)} payTo={one(sp.to)} payToName={one(sp.name)} />
    </Providers>
  );
}

export default function Page(props: PageProps<"/">) {
  return (
    <Suspense fallback={<div className="p-10 font-serif text-3xl">Nisab</div>}>
      <App searchParams={props.searchParams} />
    </Suspense>
  );
}
