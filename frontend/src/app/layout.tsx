import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Bozor — Marketplace',
  description: 'Mahsulotlarni toping va ishonch bilan xarid qiling.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="uz"><body>{children}</body></html>;
}
