import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { Shell } from '../components/Shell';
import { BottomNav } from '../components/BottomNav';
import { SideNav } from '../components/SideNav';
import { OfflinePrefetch } from '../components/OfflinePrefetch';
import { LocaleProvider } from '../lib/locale';
import { LocationProvider } from '../lib/location';
import './globals.css';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'WaktuSolat',
  description: 'Malaysian prayer times — accurate JAKIM data',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'WaktuSolat',
  },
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
  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body className="flex h-screen overflow-hidden">
        <LocaleProvider>
          <LocationProvider>
            <OfflinePrefetch />
            <SideNav />
            <div className="flex flex-1 flex-col overflow-hidden">
              <Shell>{children}</Shell>
              <BottomNav />
            </div>
          </LocationProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
