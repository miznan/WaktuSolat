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

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[1] flex border-t border-border bg-bg/95 backdrop-blur-sm lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0)' }}
    >
      <ul className="mx-auto flex w-full max-w-md flex-1">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={cn(
                  'flex flex-col items-center gap-1 py-3 text-[10px] uppercase tracking-wider transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold',
                  active ? 'text-gold' : 'text-muted'
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
