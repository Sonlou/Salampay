import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=solana,ethereum,tether,usd-coin&vs_currencies=usd',
      { next: { revalidate: 30 } }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `Price API returned ${res.status}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const prices = {
      SOL: typeof data?.solana?.usd === 'number' ? data.solana.usd : null,
      ETH: typeof data?.ethereum?.usd === 'number' ? data.ethereum.usd : null,
      USDT: typeof data?.tether?.usd === 'number' ? data.tether.usd : null,
      USDC: typeof data?.['usd-coin']?.usd === 'number' ? data['usd-coin'].usd : null,
    };

    return NextResponse.json({
      prices,
      updatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to fetch live prices',
      },
      { status: 502 }
    );
  }
}
