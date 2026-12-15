import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz", "SOFT"] });

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Nisab: what your Solana wallet really owes",
  description:
    "Zakat for crypto, done honestly. Nisab reads your Solana wallet, prices every token with CoinGecko, counts only what you could actually sell, and lets you pay in one tap.",
  openGraph: { title: "Nisab: what your Solana wallet really owes", description: "Zakat for crypto, valued honestly. Powered by CoinGecko + Solana." },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Nisab", statusBarStyle: "default" },
  icons: { apple: "/icon-192.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="paper-grain min-h-full flex flex-col">{children}</body>
    </html>
  );
}
