'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Compass, Calendar, User } from 'lucide-react';
import { cn } from '../lib/cn';

const TABS = [
  { href: '/', label: 'Prayer', Icon: Sun },
  { href: '/qibla', label: 'Qibla', Icon: Compass },
  { href: '/calendar', label: 'Calendar', Icon: Calendar },
  { href: '/settings', label: 'Settings', Icon: User },
];

export function TopNav() {
  const pathname = usePathname();
  return (
    <nav className="relative z-10 hidden border-b border-border bg-bg/95 px-8 backdrop-blur-sm lg:flex lg:items-center lg:justify-between">
      <div className="py-3 text-[13px] font-semibold tracking-widest text-gold uppercase">
        WaktuSolat
      </div>
      <ul className="flex gap-1">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  'flex items-center gap-2 rounded px-3 py-2 text-[12px] uppercase tracking-wider transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold',
                  active ? 'text-gold' : 'text-muted hover:text-text'
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
