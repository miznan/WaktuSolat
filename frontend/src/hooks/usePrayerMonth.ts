'use client';
import { useEffect, useState } from 'react';
import { fetchMonthTimes } from '../services/prayerTimeService';
import type { DayPrayerTimes } from '../types/index';

export function usePrayerMonth(zone: string | null) {
  const [days, setDays] = useState<DayPrayerTimes[]>([]);

  useEffect(() => {
    if (!zone) return;
    const now = new Date();
    fetchMonthTimes(zone, now.getFullYear(), now.getMonth() + 1)
      .then(result => setDays(result.data.days))
      .catch(() => setDays([]));
  }, [zone]);

  return { days };
}
