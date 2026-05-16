'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Compass, Calendar, Settings } from 'lucide-react';
import { cn } from '../lib/cn';
import { ThemeToggle } from './ThemeToggle';
import { useT } from '../lib/locale';

export function SideNav() {
  const pathname = usePathname();
  const { t } = useT();

  const TABS = [
    { href: '/',          label: t.nav.prayer,   Icon: Sun      },
    { href: '/qibla',     label: t.nav.qibla,    Icon: Compass  },
    { href: '/calendar',  label: t.nav.calendar, Icon: Calendar },
    { href: '/settings',  label: t.nav.settings, Icon: Settings },
  ];

  return (
    <nav className="hidden lg:flex lg:flex-col lg:w-56 lg:flex-none lg:border-r lg:border-border"
         style={{ backgroundColor: 'var(--color-bg)' }}>
      {/* Logo */}
      <div className="px-5 py-4 border-b border-border">
        <span className="text-[13px] font-semibold tracking-widest text-gold uppercase">
          WaktuSolat
        </span>
      </div>

      {/* Nav links */}
      <ul className="flex flex-col gap-0.5 p-2 flex-1">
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

      {/* Theme toggle at bottom */}
      <div className="border-t border-border p-3 flex items-center gap-2">
        <ThemeToggle />
        <span className="text-[10px] uppercase tracking-widest text-muted">Theme</span>
      </div>
    </nav>
  );
}
