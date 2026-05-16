'use client';
import type { DayPrayerTimes, PrayerName } from '../types/index';
import { PrayerRow } from './PrayerRow';
import { computeNextPrayer } from '../lib/nextPrayer';
import { useT } from '../lib/locale';

const ORDER: PrayerName[] = ['imsak', 'fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];
const ARABIC: Record<PrayerName, string> = {
  imsak:   'إمساك',
  fajr:    'الفجر',
  syuruk:  'الشروق',
  dhuhr:   'الظهر',
  asr:     'العصر',
  maghrib: 'المغرب',
  isha:    'العشاء',
};

export function PrayerList({ times, now, dayOffset = 0 }: { times: DayPrayerTimes | null; now: Date; dayOffset?: number }) {
  const { t } = useT();
  if (!times) return null;
  const next = dayOffset === 0 ? computeNextPrayer(times, now) : null;
  return (
    <div className="relative z-[1] mx-5 mt-4 overflow-hidden rounded border border-border">
      {ORDER.map((name, i) => {
        let status: 'past' | 'active' | 'future' = 'future';
        if (dayOffset < 0) {
          status = 'past';
        } else if (dayOffset > 0) {
          status = 'future';
        } else if (next?.name === name) {
          status = 'active';
        } else if (times[name] && (next ? ORDER.indexOf(next.name) > i : true)) {
          status = 'past';
        }
        return (
          <PrayerRow
            key={name}
            name={name}
            englishLabel={t.prayer[name as keyof typeof t.prayer] ?? name}
            arabic={ARABIC[name]}
            time={times[name] ?? null}
            status={status}
            isLast={i === ORDER.length - 1}
          />
        );
      })}
    </div>
  );
}
