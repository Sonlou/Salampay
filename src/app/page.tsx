'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Wallet,
  ArrowRightLeft,
  Store,
  Globe2,
  Search,
  Shield,
  AlertCircle,
  X,
} from 'lucide-react';
import { useNetwork } from '@/components/SolanaProviders';
import { WalletModule } from '@/components/WalletModule';
import { TransferModule } from '@/components/TransferModule';
import { BusinessModule } from '@/components/BusinessModule';
import { RemittanceModule } from '@/components/RemittanceModule';
import { ExplorerModule } from '@/components/ExplorerModule';

// Dynamically import WalletMultiButton to avoid SSR hydration mismatch
const WalletMultiButton = dynamic(
  async () =>
    (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
  { ssr: false }
);

type TabId = 'wallet' | 'transfer' | 'business' | 'remittance' | 'explorer';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'wallet', label: 'Salam Wallet', icon: Wallet },
  { id: 'transfer', label: 'Salam Transfer', icon: ArrowRightLeft },
  { id: 'business', label: 'Salam Business', icon: Store },
  { id: 'remittance', label: 'Salam Remittance', icon: Globe2 },
  { id: 'explorer', label: 'Salam Explorer', icon: Search },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>('wallet');
  const { network, setNetwork, walletError, clearWalletError } = useNetwork();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 font-bold text-slate-950">
              S
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-white">
                  SalamPay
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                    network === 'mainnet-beta'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  }`}
                >
                  {network === 'mainnet-beta'
                    ? 'Solana Mainnet'
                    : 'Solana Devnet'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Cross-Border USDC Infrastructure for Africa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Network Switcher */}
            <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900 p-0.5 text-xs">
              <button
                onClick={() => setNetwork('devnet')}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  network === 'devnet'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Devnet
              </button>
              <button
                onClick={() => setNetwork('mainnet-beta')}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  network === 'mainnet-beta'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Mainnet
              </button>
            </div>
            <WalletMultiButton />
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        {walletError && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{walletError}</span>
            </div>
            <button
              onClick={clearWalletError}
              className="text-rose-300 hover:text-white"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {activeTab === 'wallet' && <WalletModule />}
        {activeTab === 'transfer' && <TransferModule />}
        {activeTab === 'business' && <BusinessModule />}
        {activeTab === 'remittance' && <RemittanceModule />}
        {activeTab === 'explorer' && <ExplorerModule />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
          <span className="inline-flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 text-emerald-500" />
            Non-custodial Solana Devnet prototype. All on-chain balances &amp;
            confirmations are queried live from Solana RPC.
          </span>
          <span>Local mobile-money payouts are labeled demonstrations.</span>
        </div>
      </footer>
    </div>
  );
}
