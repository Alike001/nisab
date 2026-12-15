import { Suspense } from "react";
import type { Metadata } from "next";
import Providers from "@/components/Providers";
import SiteHeader from "@/components/SiteHeader";
import BlinkCard from "@/components/BlinkCard";
import WalletMenu from "@/components/WalletMenu";
import Attribution from "@/components/Attribution";

export const metadata: Metadata = {
  title: "Pay zakat with a Blink · Nisab",
  description: "A one-link zakat payment on Solana: pay a fixed amount, or let Nisab weigh your wallet and ask for exactly 2.5%.",
};

const TEST_ACTION = "/api/actions/give?to=9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ&name=Nisab%20test%20fund&net=devnet";

async function Blink({ searchParams }: { searchParams: PageProps<"/blink">["searchParams"] }) {
  const sp = await searchParams;
  const action = (Array.isArray(sp.action) ? sp.action[0] : sp.action) || TEST_ACTION;
  return <BlinkCard action={action} />;
}

export default function Page(props: PageProps<"/blink">) {
  return (
    <Providers>
      <div className="relative z-10 flex min-h-screen flex-col">
        <SiteHeader right={<WalletMenu />} />
        <main className="mx-auto w-full max-w-4xl px-5 py-8 md:py-12">
          <p className="text-xs uppercase tracking-[.2em] text-gold">Blink · Solana Action</p>
          <h1 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">Pay zakat from one link.</h1>
          <p className="mt-3 max-w-2xl text-ink-2">
            A charity shares this link anywhere: X, WhatsApp, a QR on the mosque wall. Donors tap a button and sign once.
            &ldquo;Pay my exact zakat&rdquo; weighs their wallet first and asks for exactly 2.5%.
          </p>
          <div className="mt-8">
            <Suspense fallback={<p className="py-16 text-center font-serif text-2xl">Loading the Blink…</p>}>
              <Blink searchParams={props.searchParams} />
            </Suspense>
          </div>
        </main>
        <Attribution />
      </div>
    </Providers>
  );
}
