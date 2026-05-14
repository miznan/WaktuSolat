import type { DayPrayerTimes, PrayerName } from '../types/index';
import { PrayerRow } from './PrayerRow';
import { computeNextPrayer } from '../lib/nextPrayer';

const ORDER: PrayerName[] = ['imsak', 'fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];
const META: Record<PrayerName, { en: string; arabic: string }> = {
  imsak:   { en: 'Imsak',   arabic: 'إمساك' },
  fajr:    { en: 'Fajr',    arabic: 'الفجر · Subuh' },
  syuruk:  { en: 'Syuruk',  arabic: 'الشروق' },
  dhuhr:   { en: 'Dhuhr',   arabic: 'الظهر · Zohor' },
  asr:     { en: 'Asr',     arabic: 'العصر · Asar' },
  maghrib: { en: 'Maghrib', arabic: 'المغرب' },
  isha:    { en: 'Isha',    arabic: 'العشاء · Isyak' },
};

export function PrayerList({ times, now, dayOffset = 0 }: { times: DayPrayerTimes | null; now: Date; dayOffset?: number }) {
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
        } else if (
          times[name] &&
          (next ? ORDER.indexOf(next.name) > i : true)
        ) {
          status = 'past';
        }
        return (
          <PrayerRow
            key={name}
            name={name}
            englishLabel={META[name].en}
            arabic={META[name].arabic}
            time={times[name] ?? null}
            status={status}
            isLast={i === ORDER.length - 1}
          />
        );
      })}
    </div>
  );
}
