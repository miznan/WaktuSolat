export interface DayPrayerTimes {
  date: string;
  imsak: string | null;
  fajr: string | null;
  syuruk: string | null;
  dhuhr: string | null;
  asr: string | null;
  maghrib: string | null;
  isha: string | null;
}

export interface TodayResponse extends DayPrayerTimes {
  zone: string;
  source: 'jakim' | 'cache';
}

export interface MonthResponse {
  zone: string;
  year: number;
  month: number;
  days: DayPrayerTimes[];
}

export interface ZoneResolution {
  zone: string;
  state: string;
  location: string;
}

export interface LocationCoords {
  lat: number;
  lng: number;
}

export type PrayerName = 'imsak' | 'fajr' | 'syuruk' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
