import Link from "next/link";

const LINKS = [
  { href: "/#problem", label: "The problem" },
  { href: "/#features", label: "What you get" },
  { href: "/docs", label: "Docs" },
  { href: "/give", label: "For charities" },
];

/** Shared header. `right` replaces the default "Open the app" button (the app puts its network switch and wallet button there). */
export default function SiteHeader({ right }: { right?: React.ReactNode }) {
  return (
    <>
    <header className="sticky top-0 z-40 border-b border-rule/70 bg-paper/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
        <Link href="/" className="flex shrink-0 items-baseline gap-2">
          <span className="font-serif text-2xl font-semibold tracking-tight">Nisab</span>
          <span className="hidden font-serif text-lg text-gold lg:inline" lang="ar">نصاب</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-ink-2 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-ink">{l.label}</Link>
          ))}
        </nav>
        <div className="flex min-w-0 items-center gap-2">
          {right ?? (
            <>
              <Link href="/app" className="ink-btn rounded-full px-4 py-2 text-sm font-medium">Open the app</Link>
            </>
          )}
        </div>
      </div>
    </header>
    {/* Phones: every link stays one tap away, in a strip that scrolls away with the page. */}
    <nav aria-label="Site" className="no-scrollbar flex gap-2 overflow-x-auto border-b border-rule/70 px-5 py-2 text-sm text-ink-2 md:hidden print:hidden">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="shrink-0 rounded-full border border-rule px-3 py-1 hover:text-ink">{l.label}</Link>
      ))}
    </nav>
    </>
  );
}
