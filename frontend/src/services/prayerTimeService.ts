import { apiClient } from './apiClient';
import { getCached, setCached, TTL } from '../lib/cache';
import type { TodayResponse, MonthResponse } from '../types/index';

const JAKIM_URL = 'https://www.e-solat.gov.my/webuser/landing/do/getJsonSchedule';

async function fetchTodayFromJakim(zone: string): Promise<TodayResponse> {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const day = today.getDate();

  const res = await fetch(JAKIM_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ zone, year, month }),
  });

  if (!res.ok) throw new Error(`JAKIM HTTP ${res.status}`);
  const data = await res.json();

  if (data.status !== 'success' || !Array.isArray(data.prayerTime)) {
    throw new Error('JAKIM: unexpected response');
  }

  const entry = data.prayerTime.find((e: Record<string, string>) => {
    const d = parseInt(e.date ?? e.time ?? '0', 10);
    return d === day;
  });

  if (!entry) throw new Error(`JAKIM: no entry for day ${day}`);

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    zone,
    date: `${year}-${pad(month)}-${pad(day)}`,
    imsak: entry.imsak ?? null,
    fajr: entry.subuh ?? null,
    syuruk: entry.syuruk ?? null,
    dhuhr: entry.zohor ?? null,
    asr: entry.asar ?? null,
    maghrib: entry.maghrib ?? null,
    isha: entry.isyak ?? null,
    source: 'jakim',
  };
}

export async function fetchTodayTimes(zone: string): Promise<TodayResponse> {
  const cacheKey = `today_${zone}`;
  const cached = getCached<TodayResponse>(cacheKey);
  if (cached) return cached;

  try {
    const { data } = await apiClient.get<TodayResponse>('/api/prayer-times/today', {
      params: { zone },
    });
    setCached(cacheKey, data, TTL.TODAY);
    return data;
  } catch {
    // Backend unreachable — call JAKIM directly
    const data = await fetchTodayFromJakim(zone);
    setCached(cacheKey, data, TTL.TODAY);
    return data;
  }
}

export async function fetchMonthTimes(zone: string, year: number, month: number): Promise<MonthResponse> {
  const cacheKey = `month_${zone}_${year}_${month}`;
  const cached = getCached<MonthResponse>(cacheKey);
  if (cached) return cached;

  const { data } = await apiClient.get<MonthResponse>('/api/prayer-times', {
    params: { zone, year, month },
  });
  setCached(cacheKey, data, TTL.MONTH);
  return data;
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    await apiClient.get('/api/health');
    return true;
  } catch {
    return false;
  }
}
