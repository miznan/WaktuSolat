import axios from 'axios';

const JAKIM_BASE_URL = 'https://www.e-solat.gov.my/index.php';
const JAKIM_ROUTE = 'esolatApi/takwimsolat';
const REQUEST_TIMEOUT = 15000;

const MONTHS: Record<string, number> = {
  // English
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
  Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
  // Malay (JAKIM API uses these)
  Mac: 3, Mei: 5, Julai: 7, Ogos: 8, Ogo: 8, Okt: 10, Dis: 12,
};

interface JakimRawEntry {
  hijri: string;
  date: string;    // "10-Mei-2026" (Malay month names from API)
  day: string;     // "Sunday"
  imsak: string;   // "05:49:00"
  fajr: string;
  syuruk: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

interface JakimApiResponse {
  prayerTime: JakimRawEntry[];
  status: string;   // "OK!"
  serverTime: string;
  periodType: string;
  lang: string;
  zone: string;
}

export interface NormalizedPrayerEntry {
  year: number;
  month: number;
  day: number;
  imsak: string;
  fajr: string;
  syuruk: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  hijri: string;
  fetched_at: string;
}

function stripSeconds(time: string): string {
  const parts = time.split(':');
  return `${parts[0]}:${parts[1]}`;
}

function parseJakimDate(dateStr: string): { year: number; month: number; day: number } {
  const [dayStr, monthStr, yearStr] = dateStr.split('-');
  return {
    year: parseInt(yearStr, 10),
    month: MONTHS[monthStr],
    day: parseInt(dayStr, 10),
  };
}

function normalizeEntry(raw: JakimRawEntry): NormalizedPrayerEntry {
  const { year, month, day } = parseJakimDate(raw.date);
  return {
    year, month, day,
    imsak: stripSeconds(raw.imsak),
    fajr: stripSeconds(raw.fajr),
    syuruk: stripSeconds(raw.syuruk),
    dhuhr: stripSeconds(raw.dhuhr),
    asr: stripSeconds(raw.asr),
    maghrib: stripSeconds(raw.maghrib),
    isha: stripSeconds(raw.isha),
    hijri: raw.hijri,
    fetched_at: new Date().toISOString(),
  };
}

function validateResponse(data: unknown, zone: string, period: string): JakimApiResponse {
  const resp = data as JakimApiResponse;
  if (resp.status !== 'OK!') {
    throw new Error(`JAKIM returned status "${resp.status}" for zone=${zone} period=${period}`);
  }
  if (!Array.isArray(resp.prayerTime)) {
    throw new Error(`JAKIM prayerTime is not an array for zone=${zone} period=${period}`);
  }
  return resp;
}

export async function fetchMonth(zone: string): Promise<NormalizedPrayerEntry[]> {
  console.log(`[JAKIM] Fetching month for zone ${zone}`);
  const response = await axios.get<JakimApiResponse>(JAKIM_BASE_URL, {
    params: { r: JAKIM_ROUTE, zone, period: 'month' },
    timeout: REQUEST_TIMEOUT,
  });
  const resp = validateResponse(response.data, zone, 'month');
  return resp.prayerTime.map(normalizeEntry);
}

export async function fetchToday(zone: string): Promise<NormalizedPrayerEntry | null> {
  console.log(`[JAKIM] Fetching today for zone ${zone}`);
  const response = await axios.get<JakimApiResponse>(JAKIM_BASE_URL, {
    params: { r: JAKIM_ROUTE, zone, period: 'today' },
    timeout: REQUEST_TIMEOUT,
  });
  const resp = validateResponse(response.data, zone, 'today');
  if (resp.prayerTime.length === 0) return null;
  return normalizeEntry(resp.prayerTime[0]);
}

export async function fetchYear(zone: string): Promise<NormalizedPrayerEntry[]> {
  console.log(`[JAKIM] Fetching year for zone ${zone}`);
  const response = await axios.get<JakimApiResponse>(JAKIM_BASE_URL, {
    params: { r: JAKIM_ROUTE, zone, period: 'year' },
    timeout: REQUEST_TIMEOUT,
  });
  const resp = validateResponse(response.data, zone, 'year');
  return resp.prayerTime.map(normalizeEntry);
}

export async function fetchRange(
  zone: string,
  dateStart: string,  // DD-MM-YYYY
  dateEnd: string     // DD-MM-YYYY
): Promise<NormalizedPrayerEntry[]> {
  console.log(`[JAKIM] Fetching range for zone ${zone}: ${dateStart} → ${dateEnd}`);
  const body = new URLSearchParams({ zone, datestart: dateStart, dateend: dateEnd });
  const response = await axios.post<JakimApiResponse>(
    `${JAKIM_BASE_URL}?r=${JAKIM_ROUTE}`,
    body.toString(),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: REQUEST_TIMEOUT,
    }
  );
  const resp = validateResponse(response.data, zone, 'duration');
  return resp.prayerTime.map(normalizeEntry);
}
