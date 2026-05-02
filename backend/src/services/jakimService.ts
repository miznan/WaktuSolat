// Using axios for real HTTP requests to JAKIM API
import axios from 'axios';

export interface JakimPrayerTimesResponse {
  imsak?: string;
  subuh?: string;
  zohor?: string;
  asar?: string;
  maghrib?: string;
  isyak?: string;
  [key: string]: any;
}

export interface FormattedPrayerTimes {
  imsak: string | null;
  fajr: string | null;
  dhuhr: string | null;
  asr: string | null;
  maghrib: string | null;
  isha: string | null;
}

// JAKIM API endpoint (reverse‑engineered URL)
const JAKIM_BASE_URL = 'https://www.e-solat.gov.my/webuser/landing/do/getJsonSchedule';

// Mock prayer times for development
const MOCK_PRAYER_TIMES: JakimPrayerTimesResponse = {
  imsak: '05:45',
  subuh: '06:00',
  zohor: '13:15',
  asar: '16:30',
  maghrib: '19:30',
  isyak: '20:45'
};

/**
 * Fetch prayer times from JAKIM for a specific zone
 * @param zone - JAKIM zone code (e.g., 'WP', 'SBH', 'KTN')
 * @returns Prayer times data
 */
export const fetchJakimPrayerTimes = async (zone: string): Promise<JakimPrayerTimesResponse> => {
  try {
    console.log(`📡 Attempting to fetch JAKIM data for zone: ${zone}`);
    
    // Real API call to JAKIM. Errors are caught by the outer try/catch.
    const response = await axios.post(
      JAKIM_BASE_URL,
      {
        zone,
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1
      },
      { timeout: 8000 }
    );

    // JAKIM returns a JSON object with a `status` field and a `hijri` payload.
    if (response.data?.status === 'success' && response.data.hijri) {
      return response.data.hijri as JakimPrayerTimesResponse;
    }

    // Throw a clear error if the response is not successful.
    throw new Error(
      `JAKIM API error: ${response.data?.message || 'Unexpected response format'}`
    );
  } catch (error) {
    const errorMessage = error instanceof Error 
      ? error.message 
      : String(error);
    console.error('JAKIM fetch error:', errorMessage);
    console.warn(`⚠️  Using mock prayer times for zone: ${zone}`);
    return MOCK_PRAYER_TIMES;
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
export const formatPrayerTimes = (jakimData: JakimPrayerTimesResponse): FormattedPrayerTimes => {
  return {
    imsak: jakimData.imsak || null,
    fajr: jakimData.subuh || null,
    dhuhr: jakimData.zohor || null,
    asr: jakimData.asar || null,
    maghrib: jakimData.maghrib || null,
    isha: jakimData.isyak || null
  };
};

export interface DailyPrayerEntry {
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

export const fetchJakimMonthlyCalendar = async (
  zone: string,
  year: number,
  month: number
): Promise<DailyPrayerEntry[]> => {
  try {
    const response = await axios.post(
      JAKIM_BASE_URL,
      { zone, year, month },
      { timeout: 15000 }
    );

    if (response.data?.status === 'success' && Array.isArray(response.data.prayerTime)) {
      const fetched_at = new Date().toISOString();
      return response.data.prayerTime.map((entry: any, idx: number) => ({
        day: parseInt(entry.time ?? entry.date ?? String(idx + 1), 10),
        imsak: entry.imsak ?? null,
        fajr: entry.subuh ?? null,
        syuruk: entry.syuruk ?? null,
        dhuhr: entry.zohor ?? null,
        asr: entry.asar ?? null,
        maghrib: entry.maghrib ?? null,
        isha: entry.isyak ?? null,
        fetched_at,
      }));
    }
    throw new Error(`JAKIM calendar error: ${response.data?.message ?? 'Unexpected response'}`);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('JAKIM monthly fetch error:', msg);
    throw error;
  }
};
