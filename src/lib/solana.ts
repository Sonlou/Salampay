import {
  Connection,
  PublicKey,
  Transaction,
  LAMPORTS_PER_SOL,
  clusterApiUrl,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferCheckedInstruction,
  getAccount,
  TokenAccountNotFoundError,
} from '@solana/spl-token';

export type SolanaNetworkType = 'devnet' | 'mainnet-beta';

export function getRpcEndpoint(network: SolanaNetworkType): string {
  if (network === 'mainnet-beta') {
    return (
      process.env.NEXT_PUBLIC_SOLANA_MAINNET_RPC_URL ||
      clusterApiUrl('mainnet-beta')
    );
  }
  return (
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl('devnet')
  );
}

// Circle's official USDC SPL Token Mints
export const DEVNET_USDC_MINT = new PublicKey(
  '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'
);
export const MAINNET_USDC_MINT = new PublicKey(
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
);
export const MAINNET_USDT_MINT = new PublicKey(
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'
);
export const USDC_DECIMALS = 6;

export function getUsdcMint(network: SolanaNetworkType): PublicKey {
  return network === 'mainnet-beta' ? MAINNET_USDC_MINT : DEVNET_USDC_MINT;
}

export function getExplorerTxUrl(
  signature: string,
  network: SolanaNetworkType
): string {
  return network === 'mainnet-beta'
    ? `https://explorer.solana.com/tx/${signature}`
    : `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export async function getSolBalance(
  connection: Connection,
  publicKey: PublicKey
): Promise<number> {
  const lamports = await connection.getBalance(publicKey, 'confirmed');
  return Number(lamports) / LAMPORTS_PER_SOL;
}

export async function getUsdcBalance(
  connection: Connection,
  publicKey: PublicKey,
  network: SolanaNetworkType = 'devnet'
): Promise<number> {
  try {
    const mint = getUsdcMint(network);
    const ata = await getAssociatedTokenAddress(mint, publicKey);
    const account = await getAccount(connection, ata, 'confirmed');
    return Number(account.amount) / Math.pow(10, USDC_DECIMALS);
  } catch (err) {
    if (err instanceof TokenAccountNotFoundError) {
      return 0;
    }
    return 0;
  }
}

export async function getSolanaUsdtBalance(
  connection: Connection,
  publicKey: PublicKey,
  network: SolanaNetworkType = 'devnet'
): Promise<number | null> {
  if (network !== 'mainnet-beta') {
    return null;
  }
  try {
    const ata = await getAssociatedTokenAddress(MAINNET_USDT_MINT, publicKey);
    const account = await getAccount(connection, ata, 'confirmed');
    return Number(account.amount) / Math.pow(10, 6);
  } catch {
    return 0;
  }
}

export async function buildUsdcTransferTransaction(
  connection: Connection,
  sender: PublicKey,
  recipient: PublicKey,
  amountUsdc: number,
  network: SolanaNetworkType = 'devnet'
): Promise<Transaction> {
  const mint = getUsdcMint(network);
  const senderAta = await getAssociatedTokenAddress(mint, sender);
  const recipientAta = await getAssociatedTokenAddress(mint, recipient);

  const transaction = new Transaction();

  // Check if recipient's Associated Token Account exists; if not, create it
  try {
    await getAccount(connection, recipientAta, 'confirmed');
  } catch {
    transaction.add(
      createAssociatedTokenAccountInstruction(
        sender, // payer
        recipientAta,
        recipient,
        mint
      )
    );
  }

  const baseUnits = Math.round(amountUsdc * Math.pow(10, USDC_DECIMALS));
  transaction.add(
    createTransferCheckedInstruction(
      senderAta,
      mint,
      recipientAta,
      sender,
      baseUnits,
      USDC_DECIMALS
    )
  );

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash('confirmed');
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = sender;

  return transaction;
}

export interface OnChainTxSummary {
  signature: string;
  slot: number;
  blockTime: number | null;
  err: unknown;
  confirmationStatus: string | undefined;
}

export async function getRecentTransactions(
  connection: Connection,
  publicKey: PublicKey,
  limit = 10
): Promise<OnChainTxSummary[]> {
  const signatures = await connection.getSignaturesForAddress(publicKey, {
    limit,
  });
  return signatures.map((s) => ({
    signature: s.signature,
    slot: Number(s.slot),
    blockTime: s.blockTime ? Number(s.blockTime) : null,
    err: s.err,
    confirmationStatus: s.confirmationStatus ?? undefined,
  }));
}

export async function verifySolanaPayReference(
  connection: Connection,
  reference: PublicKey
): Promise<string | null> {
  const signatures = await connection.getSignaturesForAddress(reference, {
    limit: 1,
  });
  if (signatures.length > 0 && !signatures[0].err) {
    return signatures[0].signature;
  }
  return null;
}

export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

export function encodeSolanaPayUrl(params: {
  recipient: PublicKey;
  amount: number;
  splToken: PublicKey;
  reference: PublicKey;
  label?: string;
  message?: string;
}): string {
  const url = new URL(`solana:${params.recipient.toBase58()}`);
  url.searchParams.set('amount', params.amount.toString());
  url.searchParams.set('spl-token', params.splToken.toBase58());
  url.searchParams.set('reference', params.reference.toBase58());
  if (params.label) url.searchParams.set('label', params.label);
  if (params.message) url.searchParams.set('message', params.message);
  return url.toString();
}
