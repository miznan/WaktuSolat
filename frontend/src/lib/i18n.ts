export type Locale = 'en' | 'ms';

export interface T {
  nav: Record<'prayer' | 'qibla' | 'calendar' | 'settings', string>;
  prayer: Record<'imsak' | 'fajr' | 'syuruk' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', string>;
  labels: Record<'nextPrayer' | 'yesterday' | 'today' | 'tomorrow' | 'dayArc' | 'hijriDate' | 'upcoming' | 'fajrCol' | 'maghribCol' | 'day' | 'loading' | 'selectZone' | 'theme' | 'autoLocation' | 'cached', string>;
  events: Record<string, string>;
  daysUntil: (n: number) => string;
  settings: Record<'appearance' | 'light' | 'dark' | 'system' | 'location' | 'language' | 'detectLocation' | 'resetZone' | 'clearCache' | 'cache' | 'english' | 'malay' | 'cacheOffline' | 'lastSynced' | 'neverSynced', string>;
}

export const translations: Record<Locale, T> = {
  en: {
    nav: {
      prayer: 'Prayer', qibla: 'Qibla', calendar: 'Calendar', settings: 'Settings',
    },
    prayer: {
      imsak: 'Imsak', fajr: 'Fajr', syuruk: 'Syuruk',
      dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
    },
    labels: {
      nextPrayer: 'Next Prayer',
      yesterday: 'Yesterday', today: 'Today', tomorrow: 'Tomorrow',
      dayArc: 'Day Arc', hijriDate: 'Hijri Date', upcoming: 'Upcoming',
      fajrCol: 'Fajr', maghribCol: 'Maghrib', day: 'Day',
      loading: 'Loading…', selectZone: 'Select Zone',
      theme: 'Theme', autoLocation: 'Auto Location', cached: 'Cached',
    },
    events: {
      Ramadan: 'Ramadan',
      'Lailatul Qadr': 'Lailatul Qadr',
      'Eid al-Fitr': 'Eid al-Fitr',
      'Eid al-Adha': 'Eid al-Adha',
      'Awal Muharram': 'Awal Muharram',
      'Maulidur Rasul': 'Maulidur Rasul',
    },
    daysUntil: (n: number) => n === 1 ? 'tomorrow' : `in ${n}d`,
    settings: {
      appearance: 'Appearance', light: 'Light', dark: 'Dark', system: 'System',
      location: 'Location', language: 'Language',
      detectLocation: 'Auto-detect', resetZone: 'Reset to default (WLY01)',
      clearCache: 'Clear Cache', cache: 'Cache',
      english: 'English', malay: 'Bahasa Melayu',
      cacheOffline: 'Cache for offline', lastSynced: 'Last synced', neverSynced: 'Never synced',
    },
  },
  ms: {
    nav: {
      prayer: 'Solat', qibla: 'Kiblat', calendar: 'Kalendar', settings: 'Tetapan',
    },
    prayer: {
      imsak: 'Imsak', fajr: 'Subuh', syuruk: 'Syuruk',
      dhuhr: 'Zohor', asr: 'Asar', maghrib: 'Maghrib', isha: 'Isyak',
    },
    labels: {
      nextPrayer: 'Solat Seterusnya',
      yesterday: 'Semalam', today: 'Hari Ini', tomorrow: 'Esok',
      dayArc: 'Lengkung Hari', hijriDate: 'Tarikh Hijri', upcoming: 'Akan Datang',
      fajrCol: 'Subuh', maghribCol: 'Maghrib', day: 'Hari',
      loading: 'Memuatkan…', selectZone: 'Pilih Zon',
      theme: 'Tema', autoLocation: 'Lokasi Auto', cached: 'Tersimpan',
    },
    events: {
      Ramadan: 'Ramadan',
      'Lailatul Qadr': 'Lailatul Qadr',
      'Eid al-Fitr': 'Hari Raya Aidilfitri',
      'Eid al-Adha': 'Hari Raya Aidiladha',
      'Awal Muharram': 'Awal Muharram',
      'Maulidur Rasul': 'Maulidur Rasul',
    },
    daysUntil: (n: number) => n === 1 ? 'esok' : `dalam ${n}h`,
    settings: {
      appearance: 'Penampilan', light: 'Cerah', dark: 'Gelap', system: 'Sistem',
      location: 'Lokasi', language: 'Bahasa',
      detectLocation: 'Kesan Automatik', resetZone: 'Tetapkan semula (WLY01)',
      clearCache: 'Kosongkan Cache', cache: 'Cache',
      english: 'English', malay: 'Bahasa Melayu',
      cacheOffline: 'Cache untuk offline', lastSynced: 'Disegerak terakhir', neverSynced: 'Belum disegerak',
    },
  },
};
