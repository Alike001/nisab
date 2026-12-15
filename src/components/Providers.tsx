"use client";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import "@solana/wallet-adapter-react-ui/styles.css";

import { RPC } from "@/lib/pay";
import { NetworkProvider } from "./Network";

const endpoint = RPC.mainnet;

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ConnectionProvider endpoint={endpoint}>
      {/* wallets=[]: Phantom, Solflare, Backpack… are picked up through Wallet Standard */}
      <WalletProvider wallets={[]} autoConnect>
        <WalletModalProvider>
          <NetworkProvider>{children}</NetworkProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
