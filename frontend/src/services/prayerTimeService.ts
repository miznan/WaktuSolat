import { apiClient } from './apiClient';
import { getCached, getStale, setCached, TTL } from '../lib/cache';
import type { TodayResponse, MonthResponse } from '../types/index';

export interface PrayerResult<T> {
  data: T;
  isStale: boolean;
}

export async function fetchTodayTimes(zone: string): Promise<PrayerResult<TodayResponse>> {
  const cacheKey = `today_${zone}`;
  // Read stale first — getCached removes expired entries, making getStale useless after
  const stale = getStale<TodayResponse>(cacheKey);
  const cached = getCached<TodayResponse>(cacheKey);
  if (cached) return { data: cached, isStale: false };

  try {
    const { data } = await apiClient.get<TodayResponse>('/api/prayer-times/today', {
      params: { zone },
    });
    setCached(cacheKey, data, TTL.TODAY);
    return { data, isStale: false };
  } catch {
    if (stale) return { data: stale, isStale: true };
    throw new Error('No prayer time data available. Check your network connection.');
  }
}

export async function fetchMonthTimes(
  zone: string,
  year: number,
  month: number,
  ttlMs = TTL.MONTH,
): Promise<PrayerResult<MonthResponse>> {
  const cacheKey = `month_${zone}_${year}_${month}`;
  // Read stale first — getCached removes expired entries, making getStale useless after
  const stale = getStale<MonthResponse>(cacheKey);
  const cached = getCached<MonthResponse>(cacheKey);
  if (cached) return { data: cached, isStale: false };

  try {
    const { data } = await apiClient.get<MonthResponse>('/api/prayer-times', {
      params: { zone, year, month },
    });
    setCached(cacheKey, data, ttlMs);
    return { data, isStale: false };
  } catch {
    if (stale) return { data: stale, isStale: true };
    throw new Error('No prayer time data available. Check your network connection.');
  }
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    await apiClient.get('/api/health');
    return true;
  } catch {
    return false;
  }
}
