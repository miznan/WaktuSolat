'use client';
import { useState, useEffect } from 'react';
import { ThemeToggle } from './ThemeToggle';
import { ZonePicker } from './ZonePicker';
import { useLocation } from '../lib/location';
import { useT } from '../lib/locale';

interface Props {
  date: Date;
  isStale?: boolean;
}

export function LocationHeader({ date, isStale }: Props) {
  const { zone, autoLocation, detecting, setZone } = useLocation();
  const { t } = useT();
  const [time, setTime] = useState('--:--');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  const dateStr = new Intl.DateTimeFormat('en-MY', {
    weekday: 'short', day: 'numeric', month: 'short',
  }).format(date);

  return (
    <header className="relative z-[1] px-5 pt-[52px] pb-4">
      <div className="flex items-start justify-between">
        {/* Left: location name + zone picker */}
        <div>
          <div className="text-[22px] font-bold leading-tight tracking-[-0.5px] text-text">
            {zone.location}
          </div>
          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            {autoLocation ? (
              <span className="text-[11px] text-muted">
                {detecting ? 'Detecting…' : `GPS · ${zone.zone}`}
              </span>
            ) : (
              <ZonePicker zone={zone} onChange={setZone} />
            )}
            {isStale && (
              <span className="rounded-full bg-border px-2 py-0.5 text-[9px] uppercase tracking-widest text-muted">
                {t.labels.cached}
              </span>
            )}
          </div>
        </div>

        {/* Right: clock + date + theme (mobile only) */}
        <div className="flex flex-col items-end">
          <div className="text-[18px] font-medium tracking-[1px] text-text tabular-nums">{time}</div>
          <div className="text-[13px] font-light text-muted">{dateStr}</div>
          <div className="mt-2 lg:hidden">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
