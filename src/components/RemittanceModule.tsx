'use client';

import React from 'react';
import { Globe2, Building2, AlertTriangle } from 'lucide-react';
import { TARGET_CORRIDORS, PAYOUT_PARTNERS } from '@/lib/corridors';

export function RemittanceModule() {
  return (
    <div className="space-y-6">
      {/* Explicit Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <span className="font-semibold">
            Architecture &amp; Demonstration Notice:
          </span>{' '}
          SalamPay settles USDC on Solana Devnet. Local mobile-money and
          cash-pickup operators listed below (Telebirr, Hormuud EVC Plus,
          Dahabshiil, Western Union, MoneyGram) do not currently provide public
          blockchain settlement APIs. Their presence here demonstrates
          SalamPay&apos;s planned licensed partner integration architecture.
        </div>
      </div>

      {/* Target Corridors */}
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
          <Globe2 className="h-5 w-5 text-emerald-400" />
          Supported Target Corridors (Horn of Africa &amp; Nile Basin)
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TARGET_CORRIDORS.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-white">
                  {c.flag} {c.country}
                </span>
                <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                  {c.currency}
                </span>
              </div>
              <div className="text-xs text-slate-400">
                <span className="font-medium text-slate-300">Mobile Money:</span>{' '}
                {c.mobileMoneyRails.join(', ')}
              </div>
              <div className="text-xs text-slate-400">
                <span className="font-medium text-slate-300">
                  Legacy Operators:
                </span>{' '}
                {c.remittanceOperators.join(', ')}
              </div>
              <div className="text-xs text-emerald-400">
                Solana Settlement: {c.solanaSettlementFee}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500 border-t border-slate-800 pt-2">
                {c.regulatoryNote}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Partner Directory */}
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
          <Building2 className="h-5 w-5 text-emerald-400" />
          Potential Local Payout Partner Directory
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {PAYOUT_PARTNERS.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{p.name}</span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                  {p.type}
                </span>
              </div>
              <p className="text-xs text-slate-400">{p.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px]">
                <span className="text-slate-500">
                  Markets: {p.countries.join(', ')}
                </span>
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-300">
                  {p.apiStatus}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
