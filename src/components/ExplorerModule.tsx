'use client';

import React, { useState, useEffect } from 'react';
import { useConnection } from '@solana/wallet-adapter-react';
import { Search, Activity, ExternalLink, CheckCircle2, XCircle } from 'lucide-react';

export function ExplorerModule() {
  const { connection } = useConnection();

  const [slot, setSlot] = useState<number | null>(null);
  const [epoch, setEpoch] = useState<number | null>(null);
  const [solanaVersion, setSolanaVersion] = useState<string | null>(null);

  const [signatureInput, setSignatureInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [txResult, setTxResult] = useState<{
    found: boolean;
    slot?: number;
    blockTime?: number | null;
    feeLamports?: number;
    err?: unknown;
    errorMsg?: string;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      connection.getSlot('confirmed'),
      connection.getEpochInfo('confirmed'),
      connection.getVersion(),
    ])
      .then(([s, e, v]) => {
        setSlot(Number(s));
        setEpoch(Number(e.epoch));
        setSolanaVersion(v['solana-core']);
      })
      .catch(() => {});
  }, [connection]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const sig = signatureInput.trim();
    if (!sig) return;

    setSearching(true);
    setTxResult(null);
    try {
      const tx = await connection.getTransaction(sig, {
        commitment: 'confirmed',
        maxSupportedTransactionVersion: 0,
      });
      if (!tx) {
        setTxResult({
          found: false,
          errorMsg: 'Transaction not found on Solana Devnet.',
        });
      } else {
        setTxResult({
          found: true,
          slot: Number(tx.slot),
          blockTime: tx.blockTime ? Number(tx.blockTime) : null,
          feeLamports: tx.meta?.fee !== undefined ? Number(tx.meta.fee) : undefined,
          err: tx.meta?.err,
        });
      }
    } catch (err: unknown) {
      setTxResult({
        found: false,
        errorMsg:
          err instanceof Error ? err.message : 'Invalid signature format.',
      });
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Network Telemetry */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Activity className="h-4 w-4 text-emerald-400" />
            Devnet Current Slot
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white">
            {slot !== null ? slot.toLocaleString() : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Current Epoch</div>
          <div className="mt-2 font-mono text-2xl font-bold text-white">
            {epoch !== null ? epoch : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Solana Core Version</div>
          <div className="mt-2 font-mono text-2xl font-bold text-white">
            {solanaVersion || '—'}
          </div>
        </div>
      </div>

      {/* Signature Lookup */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <Search className="h-5 w-5 text-emerald-400" />
          Verify Solana Devnet Transaction
        </h2>
        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={signatureInput}
            onChange={(e) => setSignatureInput(e.target.value)}
            placeholder="Paste Solana Devnet transaction signature..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            required
          />
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {searching ? 'Checking RPC...' : 'Verify Signature'}
          </button>
        </form>

        {txResult && (
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs space-y-2">
            {txResult.found ? (
              <>
                <div className="flex items-center gap-2 font-semibold text-emerald-400">
                  {txResult.err ? (
                    <>
                      <XCircle className="h-4 w-4 text-rose-400" />
                      <span className="text-rose-400">
                        Transaction Failed On-Chain
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Confirmed On-Chain (Solana Devnet)</span>
                    </>
                  )}
                </div>
                <div className="text-slate-300">
                  Slot: <span className="font-mono">{txResult.slot}</span>
                </div>
                {txResult.feeLamports !== undefined && (
                  <div className="text-slate-300">
                    Network Fee:{' '}
                    <span className="font-mono">
                      {txResult.feeLamports} lamports
                    </span>
                  </div>
                )}
                <a
                  href={`https://explorer.solana.com/tx/${signatureInput.trim()}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                >
                  Open in Official Solana Explorer{' '}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </>
            ) : (
              <div className="text-rose-400">{txResult.errorMsg}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
