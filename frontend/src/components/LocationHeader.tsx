'use client';
import { useState, useEffect } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

interface Props {
  location: string;
  state: string;
  zone: string;
  date: Date;
  onDetectLocation: () => void;
  detecting: boolean;
  isDefault: boolean;
}

export function LocationHeader({ location, state, zone, date, onDetectLocation, detecting, isDefault }: Props) {
  const [time, setTime] = useState('--:--');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      setTime(`${h}:${m}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const dateStr = new Intl.DateTimeFormat('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);

  return (
    <header className="relative z-[1] px-5 pt-[52px] pb-4">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-[22px] font-bold leading-tight tracking-[-0.5px]">{location}</div>
          <div className="text-[11px] text-muted tracking-[0.5px] mt-1">
            {state} · <span className="text-gold">{zone}</span> · JAKIM
          </div>
        </div>
        <div className="flex flex-col items-end">
          <div className="text-[18px] font-medium tracking-[1px] text-text">{time}</div>
          <div className="text-[13px] text-muted font-light">{dateStr}</div>
          <button
            onClick={onDetectLocation}
            disabled={detecting}
            aria-label="Detect my location"
            className="mt-2 p-1.5 border border-gold-dim text-gold hover:border-gold disabled:opacity-50 focus:ring-2 focus:ring-gold focus:outline-none"
          >
            {detecting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MapPin className="h-4 w-4" />
            )}
          </button>
          <div className="text-[10px] text-muted mt-1">{isDefault ? 'Use my location' : 'Refresh location'}</div>
        </div>
      </div>
    </header>
  );
}
