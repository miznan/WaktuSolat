import type { Metadata } from 'next';
import {
  JetBrains_Mono,
  Inter,
  IBM_Plex_Sans,
  Geist,
  Space_Grotesk,
  Cormorant_Garamond,
} from 'next/font/google';
import { Shell } from '../components/Shell';
import { BottomNav } from '../components/BottomNav';
import { TopNav } from '../components/TopNav';
import './globals.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-ibm-plex',
  display: 'swap',
});

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'WaktuSolat',
  description: 'Malaysian prayer times',
};

const noFlashScript = `
(function(){
  try {
    var saved = localStorage.getItem('waktusolat_theme');
    if (saved === 'dark') { document.documentElement.classList.add('dark'); return; }
    if (saved === 'light') return;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark');
    }
  } catch(e){}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fontVars = [
    jetbrainsMono.variable,
    inter.variable,
    ibmPlexSans.variable,
    geist.variable,
    spaceGrotesk.variable,
    cormorant.variable,
  ].join(' ');

  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body>
        <TopNav />
        <Shell>{children}</Shell>
        <BottomNav />
      </body>
    </html>
  );
}
