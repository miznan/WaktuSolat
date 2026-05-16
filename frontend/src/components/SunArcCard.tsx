'use client';
import type { DayPrayerTimes } from '../types/index';
import { useT } from '../lib/locale';

interface Props {
  times: DayPrayerTimes;
  now: Date;
}

function toMinutes(t: string | null): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function arcPoint(angleRad: number, r = 80): { x: number; y: number } {
  return {
    x: 100 + r * Math.cos(Math.PI - angleRad),
    y: 100 - r * Math.sin(Math.PI - angleRad),
  };
}

const PRAYER_LABELS: Partial<Record<keyof DayPrayerTimes, string>> = {
  fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib',
};

export function SunArcCard({ times, now }: Props) {
  const { t } = useT();
  const syurukMin = toMinutes(times.syuruk);
  const maghribMin = toMinutes(times.maghrib);

  if (!syurukMin || !maghribMin || maghribMin <= syurukMin) return null;

  const start = syurukMin;
  const end = maghribMin;
  const span = end - start;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  function angleFor(min: number): number {
    return ((min - start) / span) * Math.PI;
  }

  const nowAngle = Math.max(0, Math.min(Math.PI, angleFor(nowMin)));
  const nowPt = arcPoint(nowAngle);

  const arcStart = arcPoint(0);
  const arcEnd   = arcPoint(Math.PI);

  return (
    <div className="rounded border border-border bg-bg2 p-4">
      <p className="mb-3 text-[10px] uppercase tracking-widest text-muted">{t.labels.dayArc}</p>

      <svg viewBox="0 0 200 110" className="w-full" aria-hidden="true">
        {/* Background arc */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A 80 80 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="2"
        />
        {/* Elapsed arc */}
        {nowMin > syurukMin && nowMin < maghribMin && (
          <path
            d={`M ${arcStart.x} ${arcStart.y} A 80 80 0 0 1 ${nowPt.x} ${nowPt.y}`}
            fill="none"
            stroke="var(--color-gold)"
            strokeWidth="2"
            opacity="0.5"
          />
        )}

        {/* Prayer markers */}
        {(Object.keys(PRAYER_LABELS) as Array<keyof DayPrayerTimes>).map(key => {
          const min = toMinutes(times[key] as string | null);
          if (!min || min < syurukMin || min > maghribMin) return null;
          const pt = arcPoint(angleFor(min));
          const isNext = key === 'maghrib';
          return (
            <circle
              key={key}
              cx={pt.x}
              cy={pt.y}
              r={isNext ? 3 : 2.5}
              fill={isNext ? 'var(--color-gold)' : 'var(--color-muted)'}
              opacity={isNext ? 1 : 0.7}
            />
          );
        })}

        {/* Now dot */}
        {nowMin >= syurukMin && nowMin <= maghribMin && (
          <circle
            cx={nowPt.x}
            cy={nowPt.y}
            r="5"
            fill="var(--color-gold)"
          />
        )}

        {/* Sunrise / Sunset labels */}
        <text x="18" y="108" fontSize="8" fill="var(--color-muted)" textAnchor="middle">
          {times.syuruk ?? '--'}
        </text>
        <text x="182" y="108" fontSize="8" fill="var(--color-muted)" textAnchor="middle">
          {times.maghrib ?? '--'}
        </text>
        <text x="100" y="108" fontSize="8" fill="var(--color-muted)" textAnchor="middle">
          {times.dhuhr ?? '--'}
        </text>
      </svg>
    </div>
  );
}
