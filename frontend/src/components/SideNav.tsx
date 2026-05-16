'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Compass, Calendar, Settings, MapPin } from 'lucide-react';
import { cn } from '../lib/cn';
import { ThemeToggle } from './ThemeToggle';
import { SunArcCard } from './SunArcCard';
import { HijriInfoCard } from './HijriInfoCard';
import { useT } from '../lib/locale';
import { useLocation } from '../lib/location';
import { usePrayerTimes } from '../hooks/usePrayerTimes';

export function SideNav() {
  const pathname = usePathname();
  const { t } = useT();
  const { zone, autoLocation, detecting, setAutoLocation } = useLocation();
  const { times } = usePrayerTimes(zone.zone, 0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const TABS = [
    { href: '/',         label: t.nav.prayer,   Icon: Sun      },
    { href: '/qibla',    label: t.nav.qibla,    Icon: Compass  },
    { href: '/calendar', label: t.nav.calendar, Icon: Calendar },
    { href: '/settings', label: t.nav.settings, Icon: Settings },
  ];

  return (
    <nav
      className="hidden lg:flex lg:flex-col lg:w-64 lg:flex-none lg:border-r lg:border-border"
      style={{ backgroundColor: 'var(--color-bg)' }}
    >
      {/* Logo */}
      <div className="px-5 py-4 border-b border-border flex-none">
        <span className="text-[13px] font-semibold tracking-widest text-gold uppercase">
          WaktuSolat
        </span>
      </div>

      {/* Nav links */}
      <ul className="flex flex-col gap-0.5 p-2 flex-none">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  'flex items-center gap-3 rounded px-3 py-2.5 text-[12px] uppercase tracking-wider transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold',
                  active
                    ? 'bg-[rgba(160,122,42,0.08)] text-gold dark:bg-[rgba(212,168,83,0.08)]'
                    : 'text-muted hover:bg-[rgba(0,0,0,0.04)] hover:text-text dark:hover:bg-[rgba(255,255,255,0.04)]'
                )}
              >
                <Icon className="h-4 w-4 flex-none" strokeWidth={1.5} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Info cards — scrollable if needed */}
      <div className="flex-1 overflow-y-auto border-t border-border px-3 py-3 space-y-3">
        {times && <SunArcCard times={times} now={now} />}
        <HijriInfoCard date={now} />
      </div>

      {/* Bottom bar */}
      <div
        className="flex-none border-t border-border px-3 py-3 space-y-2"
        style={{ backgroundColor: 'var(--color-bg)' }}
      >
        {/* Theme */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="text-[10px] uppercase tracking-widest text-muted">{t.labels.theme}</span>
        </div>

        {/* Auto Location toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-muted flex-none" strokeWidth={1.5} />
            <span className="text-[10px] uppercase tracking-widest text-muted">
              {detecting ? '…' : t.labels.autoLocation}
            </span>
          </div>
          <button
            role="switch"
            aria-checked={autoLocation}
            disabled={detecting}
            onClick={() => setAutoLocation(!autoLocation)}
            className={`relative flex h-5 w-9 flex-none rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-50 ${
              autoLocation ? 'bg-gold' : 'bg-border'
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full shadow-sm transition-transform duration-200 ${
                autoLocation ? 'translate-x-[18px]' : 'translate-x-0.5'
              }`}
              style={{ backgroundColor: 'var(--color-bg)' }}
            />
          </button>
        </div>
      </div>
    </nav>
  );
}
