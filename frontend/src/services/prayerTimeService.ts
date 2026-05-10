import { apiClient } from './apiClient';
import { getCached, setCached, TTL } from '../lib/cache';
import type { TodayResponse, MonthResponse } from '../types/index';

export async function fetchTodayTimes(zone: string): Promise<TodayResponse> {
  const cacheKey = `today_${zone}`;
  const cached = getCached<TodayResponse>(cacheKey);
  if (cached) return cached;

  const { data } = await apiClient.get<TodayResponse>('/api/prayer-times/today', {
    params: { zone },
  });
  setCached(cacheKey, data, TTL.TODAY);
  return data;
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
