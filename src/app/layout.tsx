import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { SolanaProviders } from '@/components/SolanaProviders';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SalamPay | Solana-Powered Cross-Border Financial Infrastructure',
  description:
    'Non-custodial USDC cross-border settlement, Solana Pay merchant rails, and remittance infrastructure for underserved African markets.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-950 text-slate-100 antialiased`}>
        <SolanaProviders>{children}</SolanaProviders>
      </body>
    </html>
  );
}
