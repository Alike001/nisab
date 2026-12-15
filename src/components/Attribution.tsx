export default function Attribution({ source }: { source?: string }) {
  return (
    <footer className="mx-auto mt-auto w-full max-w-6xl border-t border-rule px-5 py-8 text-xs text-ink-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p>
          Price, liquidity, gold, silver and currency data by{" "}
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="font-medium text-ink underline decoration-[#8dc63f] decoration-2 underline-offset-4">
            CoinGecko
          </a>
          {source ? ` · ${source}` : ""}. Exit quotes routed by Jupiter. Wallets read from Solana mainnet.
        </p>
        <p className="flex gap-4">
          <a href="/give" className="hover:underline">For charities</a>
          <a href="https://github.com/Alike001/nisab" target="_blank" rel="noreferrer" className="hover:underline">Source</a>
        </p>
      </div>
    </footer>
  );
}
