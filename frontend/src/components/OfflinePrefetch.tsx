'use client';
import { useEffect } from 'react';
import { useLocation } from '../lib/location';
import { prefetchMonths } from '../lib/prefetch';

export function OfflinePrefetch() {
  const { zone } = useLocation();
  useEffect(() => {
    void prefetchMonths(zone.zone);
  }, [zone.zone]);
  return null;
}
