import type { Metadata } from 'next';
import { JetBrains_Mono, Inter } from 'next/font/google';
import { Shell } from '../components/Shell';
import { BottomNav } from '../components/BottomNav';
import './globals.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500', '700'],
  variable: '--font-mono-loaded',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-sans-loaded',
});

export const metadata: Metadata = {
  title: 'WaktuSolat',
  description: 'Malaysian prayer times',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jetbrainsMono.variable} ${inter.variable}`}>
      <body>
        <Shell>{children}</Shell>
        <BottomNav />
      </body>
    </html>
  );
}
