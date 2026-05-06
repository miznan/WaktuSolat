import { Geolocation } from '@capacitor/geolocation';
import { apiClient } from './apiClient';
import { getCached, setCached, TTL } from '../lib/cache';
import type { LocationCoords, ZoneResolution } from '../types/index';

export async function getCurrentLocation(): Promise<LocationCoords> {
  const pos = await Geolocation.getCurrentPosition({
    enableHighAccuracy: false,
    timeout: 10000,
  });
  return { lat: pos.coords.latitude, lng: pos.coords.longitude };
}

export async function resolveZone(coords: LocationCoords): Promise<ZoneResolution> {
  const cacheKey = `zone_${coords.lat.toFixed(2)}_${coords.lng.toFixed(2)}`;
  const cached = getCached<ZoneResolution>(cacheKey);
  if (cached) return cached;

  const { data } = await apiClient.post<ZoneResolution>('/api/location/resolve-zone', coords);
  setCached(cacheKey, data, TTL.ZONE);
  return data;
}
