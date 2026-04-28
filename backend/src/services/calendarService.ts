import { db } from './db.js';
import { fetchJakimPrayerTimes } from './jakimService.js';
import cron from 'node-cron';

// All 50+ Malaysian JAKIM zones
export const ALL_ZONES = [
  'WLY01', 'WLY02',
  'PRL01',
  'KDH01', 'KDH02', 'KDH03', 'KDH04', 'KDH05', 'KDH06', 'KDH07',
  'PNG01',
  'PRK01', 'PRK02', 'PRK03', 'PRK04', 'PRK05', 'PRK06', 'PRK07',
  'SGR01', 'SGR02', 'SGR03',
  'PHG01', 'PHG02', 'PHG03', 'PHG04', 'PHG05', 'PHG06', 'PHG07',
  'KTN01', 'KTN02',
  'TRG01', 'TRG02', 'TRG03', 'TRG04',
  'NGS01', 'NGS02', 'NGS03',
  'MLK01',
  'JHR01', 'JHR02', 'JHR03', 'JHR04', 'JHR05',
  'SBH01', 'SBH02', 'SBH03', 'SBH04', 'SBH05', 'SBH06', 'SBH07',
  'SWK01', 'SWK02', 'SWK03', 'SWK04', 'SWK05', 'SWK06', 'SWK07', 'SWK08', 'SWK09',
];

/**
 * Seed a single zone's monthly data from JAKIM
 */
export const seedZone = async (zone: string, year: number, month: number): Promise<void> => {
  try {
    const jakimData = await fetchJakimPrayerTimes(zone, year, month);
    if (!jakimData || !Array.isArray(jakimData)) {
      console.warn(`⚠️  No data returned for zone ${zone} (${year}-${month})`);
      return;
    }

    const stmt = db.prepare(`
      INSERT OR REPLACE INTO prayer_calendar 
      (zone, year, month, day, imsak, fajr, syuruk, dhuhr, asr, maghrib, isha, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((rows: any[]) => {
      for (const row of rows) {
        stmt.run(
          zone,
          year,
          month,
          row.day,
          row.imsak,
          row.fajr,
          row.syuruk,
          row.dhuhr,
          row.asr,
          row.maghrib,
          row.isha,
          row.fetched_at
        );
      }
    });

    insertMany(jakimData);
    console.log(`✅ Seeded ${zone} (${year}-${month}): ${jakimData.length} days`);
  } catch (error) {
    console.error(`❌ Failed to seed ${zone} (${year}-${month}):`, (error as Error).message);
  }
};

/**
 * Seed all zones for a given month
 */
export const seedAllZones = async (year: number, month: number): Promise<void> => {
  console.log(`🌱 Seeding all zones for ${year}-${month}...`);
  const start = Date.now();
  
  for (const zone of ALL_ZONES) {
    await seedZone(zone, year, month);
  }
  
  const duration = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`✅ All zones seeded in ${duration}s`);
};

/**
 * Get full month data for a zone
 */
export const getMonthData = (zone: string, year: number, month: number) => {
  const rows = db.prepare(`
    SELECT * FROM prayer_calendar 
    WHERE zone = ? AND year = ? AND month = ? 
    ORDER BY day
  `).all(zone, year, month) as any[];

  if (rows.length === 0) {
    return null;
  }

  return rows.map(row => ({
    date: `${year}-${String(month).padStart(2, '0')}-${String(row.day).padStart(2, '0')}`,
    day: row.day,
    imsak: row.imsak,
    fajr: row.fajr,
    syuruk: row.syuruk,
    dhuhr: row.dhuhr,
    asr: row.asr,
    maghrib: row.maghrib,
    isha: row.isha,
  }));
};

/**
 * Get today's prayer times for a zone
 */
export const getTodayData = (zone: string) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();

  const row = db.prepare(`
    SELECT * FROM prayer_calendar 
    WHERE zone = ? AND year = ? AND month = ? AND day = ?
  `).get(zone, year, month, day) as any;

  if (!row) {
    return null;
  }

  return {
    zone,
    date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    imsak: row.imsak,
    fajr: row.fajr,
    syuruk: row.syuruk,
    dhuhr: row.dhuhr,
    asr: row.asr,
    maghrib: row.maghrib,
    isha: row.isha,
    source: 'cache' as const,
  };
};

/**
 * Get most recent cached month for a zone (fallback when JAKIM is down)
 */
export const getMostRecentCachedMonth = (zone: string) => {
  const row = db.prepare(`
    SELECT year, month FROM prayer_calendar 
    WHERE zone = ? 
    GROUP BY year, month 
    ORDER BY year DESC, month DESC 
    LIMIT 1
  `).get(zone) as { year: number; month: number } | undefined;

  if (!row) {
    return null;
  }

  return getMonthData(zone, row.year, row.month);
};

/**
 * Schedule monthly refresh on the 25th of each month at midnight
 */
export const scheduleMonthlyRefresh = () => {
  // Cron: 0 0 25 * * = midnight on the 25th of every month
  cron.schedule('0 0 25 * *', async () => {
    const now = new Date();
    const nextMonth = now.getMonth() + 2; // +2 because getMonth() is 0-indexed
    const nextYear = nextMonth > 12 ? now.getFullYear() + 1 : now.getFullYear();
    const normalizedMonth = nextMonth > 12 ? 1 : nextMonth;

    console.log(`🔄 Auto-seeding zones for ${nextYear}-${normalizedMonth}...`);
    await seedAllZones(nextYear, normalizedMonth);
  });

  console.log('📅 Monthly refresh scheduled (25th of each month)');
};

/**
 * Check if a zone/month is already seeded
 */
export const isZoneSeeded = (zone: string, year: number, month: number): boolean => {
  const count = db.prepare(`
    SELECT COUNT(*) as count FROM prayer_calendar 
    WHERE zone = ? AND year = ? AND month = ?
  `).get(zone, year, month) as { count: number };

  return count.count > 0;
};
