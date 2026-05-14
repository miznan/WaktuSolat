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

export const ZONE_META: Record<string, { state: string; name: string }> = {
  WLY01: { state: 'Wilayah Persekutuan', name: 'Kuala Lumpur & Putrajaya' },
  WLY02: { state: 'Wilayah Persekutuan', name: 'Labuan' },
  PRL01: { state: 'Perlis', name: 'Perlis' },
  KDH01: { state: 'Kedah', name: 'Kedah' },
  PNG01: { state: 'Pulau Pinang', name: 'Pulau Pinang' },
  PRK02: { state: 'Perak', name: 'Perak' },
  SGR01: { state: 'Selangor', name: 'Selangor' },
  NGS01: { state: 'Negeri Sembilan', name: 'Negeri Sembilan' },
  MLK01: { state: 'Melaka', name: 'Melaka' },
  JHR02: { state: 'Johor', name: 'Johor' },
  PHG02: { state: 'Pahang', name: 'Pahang' },
  TRG01: { state: 'Terengganu', name: 'Terengganu' },
  KTN01: { state: 'Kelantan', name: 'Kelantan' },
  SBH05: { state: 'Sabah', name: 'Sabah' },
  SWK08: { state: 'Sarawak', name: 'Sarawak' },
};

export const getZoneFromCoordinates = (latitude: number, longitude: number): string => {
  if (isNaN(latitude) || isNaN(longitude)) return 'WLY01';

  for (const [minLat, maxLat, minLng, maxLng, zone] of ZONE_BOUNDS) {
    if (latitude >= minLat && latitude <= maxLat && longitude >= minLng && longitude <= maxLng) {
      return zone;
    }
  }

  return 'WLY01';
};
