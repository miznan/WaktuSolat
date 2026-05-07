import type { DayPrayerTimes, PrayerName } from '../types/index.js';
import { PrayerRow } from './PrayerRow.js';
import { computeNextPrayer } from '../lib/nextPrayer.js';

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

export function PrayerList({ times, now }: { times: DayPrayerTimes | null; now: Date }) {
  if (!times) return null;
  const next = computeNextPrayer(times, now);
  return (
    <div className="relative z-[1] mx-5 mt-4 overflow-hidden rounded border border-border">
      {ORDER.map((name, i) => {
        let status: 'past' | 'active' | 'future' = 'future';
        if (next?.name === name) status = 'active';
        else if (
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
