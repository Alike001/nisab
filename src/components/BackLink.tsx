"use client";
import { useRouter } from "next/navigation";

/** Goes back to where you came from inside Nisab; falls back to `href` when opened from outside. */
export default function BackLink({ href = "/app", children, className }: { href?: string; children: React.ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        const internal = typeof document !== "undefined" && document.referrer.startsWith(location.origin);
        if (internal && history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
    >
      {children}
    </a>
  );
}
