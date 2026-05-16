'use client';
import { useState, useEffect } from 'react';
import type { DayPrayerTimes } from '../types/index';
import { computeNextPrayer, formatCountdown, progressPercent } from '../lib/nextPrayer';
import { useT } from '../lib/locale';

export function NextPrayerHero({ times, now }: { times: DayPrayerTimes | null; now: Date }) {
  const { t } = useT();
  const [countdown, setCountdown] = useState('--');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!times) return;
    const next = computeNextPrayer(times, now);
    if (!next) return;
    setCountdown(formatCountdown(now, next.time));
    setProgress(progressPercent(now, next.prevTime, next.time));
  }, [times, now]);

  if (!times) return null;
  const next = computeNextPrayer(times, now);
  if (!next) return null;

  const prayerLabel = t.prayer[next.name as keyof typeof t.prayer] ?? next.name;

  return (
    <div className="relative z-[1] mx-5 mt-4 overflow-hidden rounded border border-border bg-bg2 p-5">
      <div
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent"
        aria-hidden="true"
      />
      <div className="text-[10px] uppercase tracking-widest text-muted">{t.labels.nextPrayer}</div>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <div className="text-[32px] font-bold leading-tight tracking-[-1px] text-gold">{prayerLabel}</div>
          <div className="mt-1 text-[13px] text-gold-dim">{next.arabic} · {next.romanized}</div>
        </div>
        <div className="text-right">
          <div className="text-[36px] font-bold leading-tight tracking-[-1px] text-text">{next.time}</div>
          <div className="mt-1.5 text-[11px] text-muted">
            in <span className="text-green font-medium">{countdown}</span>
          </div>
        </div>
      </div>
      <div className="mt-4 h-0.5 overflow-hidden rounded-full bg-faint">
        <div
          className="h-full bg-gradient-to-r from-gold-dim to-gold transition-all duration-1000"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
