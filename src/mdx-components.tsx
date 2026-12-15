import type { MDXComponents } from "mdx/types";
import Link from "next/link";

const components: MDXComponents = {
  h1: (p) => <h1 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl" {...p} />,
  h2: (p) => <h2 className="mt-12 scroll-mt-24 border-t border-rule pt-8 font-serif text-2xl tracking-tight md:text-3xl" {...p} />,
  h3: (p) => <h3 className="mt-8 font-serif text-xl" {...p} />,
  p: (p) => <p className="mt-4 leading-relaxed text-ink-2" {...p} />,
  ul: (p) => <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-ink-2 marker:text-gold" {...p} />,
  ol: (p) => <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-ink-2 marker:text-gold" {...p} />,
  strong: (p) => <strong className="font-semibold text-ink" {...p} />,
  a: ({ href = "", ...p }) =>
    href.startsWith("/") || href.startsWith("#") ? (
      <Link href={href} className="text-ink underline decoration-gold underline-offset-4 hover:decoration-2" {...p} />
    ) : (
      <a href={href} target="_blank" rel="noreferrer" className="text-ink underline decoration-gold underline-offset-4 hover:decoration-2" {...p} />
    ),
  code: (p) => <code className="num rounded bg-paper-2 px-1.5 py-0.5 text-[0.85em] text-ink" {...p} />,
  pre: (p) => <pre className="num mt-4 overflow-x-auto rounded-xl bg-ink p-4 text-sm leading-relaxed text-paper [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-paper" {...p} />,
  blockquote: (p) => <blockquote className="mt-5 rounded-xl border-l-4 border-gold bg-gold/10 px-5 py-1 [&_p]:text-ink" {...p} />,
  table: (p) => <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[480px] text-sm" {...p} /></div>,
  th: (p) => <th className="border-b border-ink py-2 pr-4 text-left text-xs uppercase tracking-wider text-ink-2" {...p} />,
  td: (p) => <td className="border-b border-rule py-2 pr-4 align-top text-ink-2" {...p} />,
  hr: () => <hr className="my-10 border-rule" />,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
