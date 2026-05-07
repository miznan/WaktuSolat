import type { DayPrayerTimes, PrayerName } from '../types/index.js';

const PRAYER_ORDER: PrayerName[] = ['imsak', 'fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];

export interface NextPrayerInfo {
  name: PrayerName;
  arabic: string;
  romanized: string;
  time: string;
  prevTime: string | null;
}

const META: Record<PrayerName, { en: string; arabic: string; romanized: string }> = {
  imsak:   { en: 'Imsak',   arabic: 'إمساك',   romanized: 'Imsak' },
  fajr:    { en: 'Fajr',    arabic: 'الفجر',   romanized: 'Subuh' },
  syuruk:  { en: 'Syuruk',  arabic: 'الشروق',  romanized: 'Syuruk' },
  dhuhr:   { en: 'Dhuhr',   arabic: 'الظهر',   romanized: 'Zohor' },
  asr:     { en: 'Asr',     arabic: 'العصر',   romanized: 'Asar' },
  maghrib: { en: 'Maghrib', arabic: 'المغرب',  romanized: 'Maghrib' },
  isha:    { en: 'Isha',    arabic: 'العشاء',  romanized: 'Isyak' },
};

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function computeNextPrayer(times: DayPrayerTimes, now: Date): NextPrayerInfo | null {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let prevTime: string | null = null;
  for (const name of PRAYER_ORDER) {
    const t = times[name];
    if (!t) continue;
    if (timeToMinutes(t) > nowMin) {
      const meta = META[name];
      return { name, arabic: meta.arabic, romanized: meta.romanized, time: t, prevTime };
    }
    prevTime = t;
  }
  return null;
}

export function formatCountdown(now: Date, target: string): string {
  const [h, m] = target.split(':').map(Number);
  const targetDate = new Date(now);
  targetDate.setHours(h, m, 0, 0);
  let diff = targetDate.getTime() - now.getTime();
  if (diff < 0) return '0s';
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function progressPercent(now: Date, prev: string | null, next: string): number {
  if (!prev) return 0;
  const [ph, pm] = prev.split(':').map(Number);
  const [nh, nm] = next.split(':').map(Number);
  const start = new Date(now);
  start.setHours(ph, pm, 0, 0);
  const end = new Date(now);
  end.setHours(nh, nm, 0, 0);
  const total = end.getTime() - start.getTime();
  const elapsed = now.getTime() - start.getTime();
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (elapsed / total) * 100));
}
