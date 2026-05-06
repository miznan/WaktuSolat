'use client';
import { Sunrise, Sun, Sunset, Moon, Coffee, CloudSun } from 'lucide-react';
import { cn } from '../lib/cn';
import type { PrayerName } from '../types/index';

interface Props {
  name: PrayerName;
  time: string | null;
  active?: boolean;
  index?: number;
}

const META: Record<PrayerName, { label: string; Icon: typeof Sun; accent: string }> = {
  imsak:   { label: 'Imsak',   Icon: Coffee,    accent: 'bg-prayer-imsak'   },
  fajr:    { label: 'Subuh',   Icon: Sunrise,   accent: 'bg-prayer-fajr'    },
  syuruk:  { label: 'Syuruk',  Icon: CloudSun,  accent: 'bg-prayer-syuruk'  },
  dhuhr:   { label: 'Zohor',   Icon: Sun,       accent: 'bg-prayer-dhuhr'   },
  asr:     { label: 'Asar',    Icon: Sun,       accent: 'bg-prayer-asr'     },
  maghrib: { label: 'Maghrib', Icon: Sunset,    accent: 'bg-prayer-maghrib' },
  isha:    { label: 'Isyak',   Icon: Moon,      accent: 'bg-prayer-isha'    },
};

export function PrayerCard({ name, time, active, index = 0 }: Props) {
  const { label, Icon, accent } = META[name];
  return (
    <div
      className={cn(
        'flex items-center gap-4 rounded-2xl border border-neutral-200 dark:border-neutral-800',
        'bg-white dark:bg-neutral-900 p-4 shadow-sm',
        'animate-slide-in',
        active && 'ring-2 ring-blue-500'
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <span className={cn('h-10 w-1.5 rounded-full', accent)} />
      <Icon className="h-6 w-6 text-neutral-500" />
      <div className="flex-1 font-medium">{label}</div>
      <div className="font-mono text-lg tabular-nums">{time ?? '--:--'}</div>
    </div>
  );
}
