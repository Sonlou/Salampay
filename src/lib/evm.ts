export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    trustwallet?: Eip1193Provider & { ethereum?: Eip1193Provider };
    ethereum?: Eip1193Provider;
  }
}

// Ethereum Mainnet USDT (ERC-20, 6 decimals)
export const ETH_MAINNET_USDT_CONTRACT =
  '0xdAC17F958D2ee523a2206206994597C13D831ec7';

export const EVM_CHAIN_NAMES: Record<string, string> = {
  '0x1': 'Ethereum Mainnet',
  '0xaa36a7': 'Ethereum Sepolia',
  '0x89': 'Polygon Mainnet',
  '0x38': 'BNB Smart Chain',
  '0xa4b1': 'Arbitrum One',
  '0xa': 'Optimism',
  '0x2105': 'Base',
};

export function getTrustEvmProvider(): {
  provider: Eip1193Provider | null;
  providerName: string;
} {
  if (typeof window === 'undefined') {
    return { provider: null, providerName: 'None' };
  }
  if (window.trustwallet?.ethereum) {
    return { provider: window.trustwallet.ethereum, providerName: 'Trust Wallet' };
  }
  if (window.trustwallet && typeof window.trustwallet.request === 'function') {
    return { provider: window.trustwallet, providerName: 'Trust Wallet' };
  }
  if (window.ethereum) {
    return { provider: window.ethereum, providerName: 'Injected EVM Wallet' };
  }
  return { provider: null, providerName: 'None' };
}

export async function connectEvmWallet(): Promise<{
  address: string;
  chainId: string;
  providerName: string;
}> {
  const { provider, providerName } = getTrustEvmProvider();
  if (!provider) {
    throw new Error(
      'No EVM wallet extension detected. Please install or unlock Trust Wallet.'
    );
  }
  const accounts = (await provider.request({
    method: 'eth_requestAccounts',
  })) as string[];
  if (!accounts || accounts.length === 0) {
    throw new Error('No EVM accounts returned by wallet.');
  }
  const chainId = (await provider.request({
    method: 'eth_chainId',
  })) as string;

  return { address: accounts[0], chainId, providerName };
}

export async function fetchEvmBalances(
  provider: Eip1193Provider,
  address: string,
  chainId: string
): Promise<{
  ethBalance: number | null;
  usdtBalance: number | null;
  error: string | null;
}> {
  try {
    // Native ETH (or native gas token on current EVM chain)
    const rawWei = (await provider.request({
      method: 'eth_getBalance',
      params: [address, 'latest'],
    })) as string;
    const ethBalance = Number(BigInt(rawWei)) / 1e18;

    // ERC-20 USDT balanceOf(address) on Ethereum Mainnet (0x1)
    let usdtBalance: number | null = null;
    if (chainId === '0x1') {
      const paddedAddr = address.toLowerCase().replace('0x', '').padStart(64, '0');
      const data = `0x70a08231${paddedAddr}`;
      const rawUsdt = (await provider.request({
        method: 'eth_call',
        params: [{ to: ETH_MAINNET_USDT_CONTRACT, data }, 'latest'],
      })) as string;
      usdtBalance = Number(BigInt(rawUsdt === '0x' ? '0x0' : rawUsdt)) / 1e6;
    }

    return { ethBalance, usdtBalance, error: null };
  } catch (err: unknown) {
    return {
      ethBalance: null,
      usdtBalance: null,
      error:
        err instanceof Error ? err.message : 'Failed to fetch EVM balances.',
    };
  }
}
