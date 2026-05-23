const HIJRI_MONTHS = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
  'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', "Sha'ban",
  'Ramadan', 'Shawwal', "Dhul Qa'dah", 'Dhul Hijjah',
];

export function formatHijri(date: Date): string {
  const { day, month, year } = getHijriParts(date);
  const monthName = HIJRI_MONTHS[month - 1] ?? '';
  return `${day} ${monthName} ${year}H`;
}

export function formatGregorian(date: Date): string {
  return new Intl.DateTimeFormat('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getHijriParts(date: Date): { day: number; month: number; year: number } {
  const fmt = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  const parts = fmt.formatToParts(date);
  return {
    day:   parseInt(parts.find(p => p.type === 'day')?.value  ?? '1', 10),
    month: parseInt(parts.find(p => p.type === 'month')?.value ?? '1', 10),
    year:  parseInt(parts.find(p => p.type === 'year')?.value  ?? '1', 10),
  };
}

export interface IslamicEvent { name: string; month: number; day: number; }

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  { name: 'Ramadan',        month: 9,  day: 1  },
  { name: 'Lailatul Qadr',  month: 9,  day: 27 },
  { name: 'Eid al-Fitr',    month: 10, day: 1  },
  { name: 'Eid al-Adha',    month: 12, day: 10 },
  { name: 'Awal Muharram',  month: 1,  day: 1  },
  { name: 'Maulidur Rasul', month: 3,  day: 12 },
];

export function daysUntilEvent(now: Date, event: IslamicEvent): number {
  const probe = new Date(now);
  probe.setHours(12, 0, 0, 0);
  for (let i = 1; i <= 365; i++) {
    probe.setDate(probe.getDate() + 1);
    const { month, day } = getHijriParts(probe);
    if (month === event.month && day === event.day) return i;
  }
  return 366;
}
