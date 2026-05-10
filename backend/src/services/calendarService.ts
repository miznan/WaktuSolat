import { db, insertSeedLog, updateSeedLog, getLatestSeedLog } from './db.js';
import { fetchMonth, fetchToday, NormalizedPrayerEntry } from './jakimClient.js';
import { sendSeedAlert } from './alertService.js';
import cron from 'node-cron';

export const ALL_ZONES: string[] = [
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

interface PrayerCalendarRow {
  zone: string;
  year: number;
  month: number;
  day: number;
  imsak: string | null;
  fajr: string | null;
  syuruk: string | null;
  dhuhr: string | null;
  asr: string | null;
  maghrib: string | null;
  isha: string | null;
  fetched_at: string;
}

export interface MonthDayEntry {
  date: string;
  day: number;
  imsak: string | null;
  fajr: string | null;
  syuruk: string | null;
  dhuhr: string | null;
  asr: string | null;
  maghrib: string | null;
  isha: string | null;
}

export interface TodayEntry {
  zone: string;
  date: string;
  imsak: string | null;
  fajr: string | null;
  syuruk: string | null;
  dhuhr: string | null;
  asr: string | null;
  maghrib: string | null;
  isha: string | null;
  source: 'cache' | 'api';
}

export interface SeedReport {
  startedAt: string;
  completedAt: string;
  zonesTotal: number;
  zonesSuccess: number;
  zonesFailed: number;
  failedZones: string[];
  trigger: string;
}

export const seedZone = async (zone: string, year: number, month: number): Promise<boolean> => {
  try {
    const entries = await fetchMonth(zone);
    const filtered = entries.filter(e => e.year === year && e.month === month);
    if (filtered.length === 0) {
      console.warn(`[SEED] No data for ${zone} ${year}-${month}`);
      return false;
    }
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO prayer_calendar
      (zone, year, month, day, imsak, fajr, syuruk, dhuhr, asr, maghrib, isha, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertMany = db.transaction((rows: NormalizedPrayerEntry[]) => {
      for (const row of rows) {
        stmt.run(zone, row.year, row.month, row.day,
          row.imsak, row.fajr, row.syuruk, row.dhuhr,
          row.asr, row.maghrib, row.isha, row.fetched_at);
      }
    });
    insertMany(filtered);
    console.log(`[SEED] ${zone} ${year}-${month}: ${filtered.length} days OK`);
    return true;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[SEED] Failed ${zone} (${year}-${month}): ${msg}`);
    return false;
  }
};

export const seedAllZones = async (
  year: number,
  month: number,
  trigger: string = 'manual'
): Promise<SeedReport> => {
  const startedAt = new Date().toISOString();
  const logResult = insertSeedLog.run(startedAt, ALL_ZONES.length, trigger);
  const logId = logResult.lastInsertRowid;

  const failedZones: string[] = [];
  let successCount = 0;

  for (const zone of ALL_ZONES) {
    const ok = await seedZone(zone, year, month);
    if (ok) {
      successCount++;
    } else {
      failedZones.push(zone);
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  const completedAt = new Date().toISOString();
  updateSeedLog.run(completedAt, successCount, failedZones.length, JSON.stringify(failedZones), logId);

  const report: SeedReport = {
    startedAt,
    completedAt,
    zonesTotal: ALL_ZONES.length,
    zonesSuccess: successCount,
    zonesFailed: failedZones.length,
    failedZones,
    trigger,
  };

  console.log(`[SEED] Complete: ${successCount}/${ALL_ZONES.length} OK, trigger=${trigger}`);
  return report;
};

export const getMonthData = (zone: string, year: number, month: number): MonthDayEntry[] | null => {
  const rows = db.prepare(`
    SELECT * FROM prayer_calendar
    WHERE zone = ? AND year = ? AND month = ?
    ORDER BY day
  `).all(zone, year, month) as PrayerCalendarRow[];

  if (rows.length === 0) return null;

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

export const getTodayData = (zone: string): TodayEntry | null => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();

  const row = db.prepare(`
    SELECT * FROM prayer_calendar
    WHERE zone = ? AND year = ? AND month = ? AND day = ?
  `).get(zone, year, month, day) as PrayerCalendarRow | undefined;

  if (!row) return null;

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
    source: 'cache',
  };
};

export const getMostRecentCachedMonth = (zone: string): MonthDayEntry[] | null => {
  const row = db.prepare(`
    SELECT year, month FROM prayer_calendar
    WHERE zone = ?
    GROUP BY year, month
    ORDER BY year DESC, month DESC
    LIMIT 1
  `).get(zone) as { year: number; month: number } | undefined;

  if (!row) return null;
  return getMonthData(zone, row.year, row.month);
};

export const fetchAndCacheToday = async (zone: string): Promise<TodayEntry | null> => {
  try {
    const entry = await fetchToday(zone);
    if (!entry) return null;

    db.prepare(`
      INSERT OR REPLACE INTO prayer_calendar
      (zone, year, month, day, imsak, fajr, syuruk, dhuhr, asr, maghrib, isha, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(zone, entry.year, entry.month, entry.day,
      entry.imsak, entry.fajr, entry.syuruk, entry.dhuhr,
      entry.asr, entry.maghrib, entry.isha, entry.fetched_at);

    const date = `${entry.year}-${String(entry.month).padStart(2, '0')}-${String(entry.day).padStart(2, '0')}`;
    return {
      zone, date,
      imsak: entry.imsak, fajr: entry.fajr, syuruk: entry.syuruk,
      dhuhr: entry.dhuhr, asr: entry.asr, maghrib: entry.maghrib,
      isha: entry.isha, source: 'api',
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[ON-DEMAND] Failed for ${zone}: ${msg}`);
    return null;
  }
};

export const getLatestSeedReport = (): SeedReport | null => {
  const row = getLatestSeedLog.get() as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    startedAt: row.started_at as string,
    completedAt: row.completed_at as string,
    zonesTotal: row.zones_total as number,
    zonesSuccess: row.zones_success as number,
    zonesFailed: row.zones_failed as number,
    failedZones: row.failed_zones ? JSON.parse(row.failed_zones as string) : [],
    trigger: row.trigger as string,
  };
};

export async function seedAllZonesIfEmpty(): Promise<SeedReport | null> {
  const row = db.prepare('SELECT COUNT(*) as n FROM prayer_calendar').get() as { n: number };
  if (row.n === 0) {
    console.log('[SEED] DB empty, starting boot seed...');
    const now = new Date();
    const report = await seedAllZones(now.getFullYear(), now.getMonth() + 1, 'boot');
    await sendSeedAlert(report);
    return report;
  }
  console.log(`[SEED] DB has ${row.n} rows, skipping boot seed`);
  return null;
}

export const scheduleMonthlyRefresh = (): void => {
  cron.schedule('0 0 25 * *', async () => {
    const now = new Date();
    const nextMonth = now.getMonth() + 2;
    const nextYear = nextMonth > 12 ? now.getFullYear() + 1 : now.getFullYear();
    const normalizedMonth = nextMonth > 12 ? 1 : nextMonth;

    console.log(`[CRON] Starting monthly seed for ${nextYear}-${normalizedMonth}`);
    const report = await seedAllZones(nextYear, normalizedMonth, 'cron');

    if (report.failedZones.length > 0) {
      console.log(`[CRON] Retrying ${report.failedZones.length} failed zones in 5 min...`);
      await new Promise(resolve => setTimeout(resolve, 5 * 60 * 1000));
      for (const zone of report.failedZones) {
        await seedZone(zone, nextYear, normalizedMonth);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    const finalReport = getLatestSeedReport();
    if (finalReport) {
      await sendSeedAlert(finalReport);
    }
    console.log('[CRON] Monthly seed complete');
  });
};

export const isZoneSeeded = (zone: string, year: number, month: number): boolean => {
  const result = db.prepare(`
    SELECT COUNT(*) as count FROM prayer_calendar
    WHERE zone = ? AND year = ? AND month = ?
  `).get(zone, year, month) as { count: number };
  return result.count > 0;
};
