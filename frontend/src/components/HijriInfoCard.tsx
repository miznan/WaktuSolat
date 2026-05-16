'use client';
import { ISLAMIC_EVENTS, daysUntilEvent, getHijriParts } from '../lib/hijri';
import { useT } from '../lib/locale';

const HIJRI_MONTH_NAMES = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Akhir",
  'Jumada al-Awwal', 'Jumada al-Akhir', 'Rajab', "Sha'ban",
  'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah',
];

interface Props { date: Date }

export function HijriInfoCard({ date }: Props) {
  const { t } = useT();
  const { day, month, year } = getHijriParts(date);
  const monthName = HIJRI_MONTH_NAMES[month - 1] ?? '';

  const upcoming = ISLAMIC_EVENTS
    .map(ev => ({ ...ev, days: daysUntilEvent(date, ev) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 3);

  return (
    <div className="rounded border border-border bg-bg2 p-4">
      <p className="mb-3 text-[10px] uppercase tracking-widest text-muted">{t.labels.hijriDate}</p>

      <div className="mb-4">
        <p className="text-3xl font-semibold tabular-nums text-gold">{day}</p>
        <p className="text-sm text-muted">{monthName}</p>
        <p className="text-xs text-muted">{year}H</p>
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        <p className="text-[9px] uppercase tracking-widest text-muted">{t.labels.upcoming}</p>
        {upcoming.map(ev => (
          <div key={ev.name} className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] text-text">{t.events[ev.name] ?? ev.name}</span>
            <span className="shrink-0 text-[10px] tabular-nums text-muted">
              {t.daysUntil(ev.days)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
