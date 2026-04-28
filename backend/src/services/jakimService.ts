// Using axios for real HTTP requests to JAKIM API
import axios from 'axios';

export interface DailyPrayerTimes {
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

// JAKIM API endpoint (reverse-engineered URL)
const JAKIM_BASE_URL = 'https://www.e-solat.gov.my/webuser/landing/do/getJsonSchedule';

/**
 * Fetch prayer times from JAKIM for a specific zone and month
 * @param zone - JAKIM zone code (e.g., 'WLY01', 'SGR01')
 * @param year - Year (e.g., 2026)
 * @param month - Month (1-12)
 * @returns Array of daily prayer times for the month
 */
export const fetchJakimPrayerTimes = async (
  zone: string,
  year: number = new Date().getFullYear(),
  month: number = new Date().getMonth() + 1
): Promise<DailyPrayerTimes[]> => {
  try {
    console.log(`📡 Fetching JAKIM data for zone: ${zone} (${year}-${month})`);
    
    const response = await axios.post(
      JAKIM_BASE_URL,
      { zone, year, month },
      { timeout: 8000 }
    );

    // JAKIM returns { status, hijri: [array of daily times], ... }
    if (response.data?.status === 'success' && Array.isArray(response.data.hijri)) {
      const days = response.data.hijri;
      return days.map((day: any) => ({
        day: parseInt(day.tanggal, 10) || 1,
        imsak: day.imsak || null,
        fajr: day.subuh || null,
        syuruk: day.syuruk || null,
        dhuhr: day.zohor || null,
        asr: day.asar || null,
        maghrib: day.maghrib || null,
        isha: day.isyak || null,
        fetched_at: new Date().toISOString()
      }));
    }

    throw new Error(
      `JAKIM API error: ${response.data?.message || 'Unexpected response format'}`
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('JAKIM fetch error:', errorMessage);
    console.warn(`⚠️  Using mock prayer times for zone: ${zone}`);
    
    // Return mock data for all days in the month
    const daysInMonth = new Date(year, month, 0).getDate();
    const mockDays: DailyPrayerTimes[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      mockDays.push({
        day: d,
        imsak: '05:45',
        fajr: '06:00',
        syuruk: '07:15',
        dhuhr: '13:15',
        asr: '16:30',
        maghrib: '19:30',
        isha: '20:45',
        fetched_at: new Date().toISOString()
      });
    }
    return mockDays;
  }
};

// [minLat, maxLat, minLng, maxLng, zoneCode] — specific zones ordered first
const ZONE_BOUNDS: [number, number, number, number, string][] = [
  [2.90, 3.30, 101.55, 101.80, 'WLY01'], // W.P. KL & Putrajaya
  [5.18, 5.45, 115.10, 115.35, 'WLY02'], // W.P. Labuan
  [6.10, 6.72, 99.95,  100.55, 'PRL01'], // Perlis
  [5.50, 6.72, 100.00, 101.10, 'KDH01'], // Kedah
  [5.00, 5.62, 100.10, 100.55, 'PNG01'], // Pulau Pinang
  [3.68, 5.80, 100.20, 101.65, 'PRK02'], // Perak
  [2.68, 3.90, 100.95, 101.95, 'SGR01'], // Selangor
  [2.38, 3.20, 101.65, 102.55, 'NGS01'], // Negeri Sembilan
  [1.98, 2.52, 101.85, 102.58, 'MLK01'], // Melaka
  [1.18, 2.72, 102.35, 104.45, 'JHR02'], // Johor
  [2.55, 4.65, 101.45, 103.65, 'PHG02'], // Pahang
  [3.78, 5.92, 102.45, 103.55, 'TRG01'], // Terengganu
  [4.55, 6.30, 101.45, 102.55, 'KTN01'], // Kelantan
  [3.95, 7.40, 114.95, 119.55, 'SBH05'], // Sabah
  [0.78, 5.05, 109.45, 115.95, 'SWK08'], // Sarawak
];

export const getZoneFromCoordinates = (latitude: number, longitude: number): string => {
  if (isNaN(latitude) || isNaN(longitude)) return 'WLY01';

  for (const [minLat, maxLat, minLng, maxLng, zone] of ZONE_BOUNDS) {
    if (latitude >= minLat && latitude <= maxLat && longitude >= minLng && longitude <= maxLng) {
      return zone;
    }
  }

  return 'WLY01';
};

/**
 * Parse prayer times from JAKIM response
 * @param jakimData - Raw data from JAKIM
 * @returns Formatted prayer times
 */
export const formatPrayerTimes = (jakimData: any): { imsak: string | null; fajr: string | null; dhuhr: string | null; asr: string | null; maghrib: string | null; isha: string | null } => {
  return {
    imsak: jakimData.imsak || null,
    fajr: jakimData.subuh || null,
    dhuhr: jakimData.zohor || null,
    asr: jakimData.asar || null,
    maghrib: jakimData.maghrib || null,
    isha: jakimData.isyak || null
  };
};
