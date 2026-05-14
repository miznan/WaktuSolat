'use client';
import { useState, useEffect } from 'react';
import { ThemeToggle } from './ThemeToggle';
import { ZonePicker } from './ZonePicker';
import type { ZoneResolution } from '../types/index';

interface Props {
  zone: ZoneResolution;
  date: Date;
  onZoneChange: (z: ZoneResolution) => void;
}

export function LocationHeader({ zone, date, onZoneChange }: Props) {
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
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);

  return (
    <header className="relative z-[1] px-5 pt-[52px] pb-4">
      <div className="flex items-start justify-between">
        {/* Left: location name */}
        <div>
          <div className="text-[22px] font-bold leading-tight tracking-[-0.5px] text-text">
            {zone.location}
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <ZonePicker zone={zone} onChange={onZoneChange} />
          </div>
        </div>

        {/* Right: clock + theme toggle */}
        <div className="flex flex-col items-end">
          <div className="text-[18px] font-medium tracking-[1px] text-text tabular-nums">{time}</div>
          <div className="text-[13px] font-light text-muted">{dateStr}</div>
          <div className="mt-2">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
