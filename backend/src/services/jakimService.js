import axios from 'axios';

const JAKIM_BASE_URL = 'https://www.e-solat.gov.my/webuser/landing/do/getJsonSchedule';

/**
 * Fetch prayer times from JAKIM for a specific zone
 * @param {string} zone - JAKIM zone code (e.g., 'WP', 'SBH', 'KTN')
 * @returns {Promise<Object>} Prayer times data
 */
export const fetchJakimPrayerTimes = async (zone) => {
  try {
    const response = await axios.post(JAKIM_BASE_URL, {
      zone: zone,
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1
    });

    if (response.data.status === 'success') {
      return response.data.hijri;
    }
    throw new Error('Failed to fetch JAKIM data');
  } catch (error) {
    console.error('JAKIM fetch error:', error.message);
    throw error;
  }
};

// [minLat, maxLat, minLng, maxLng, zoneCode] — specific zones first
const ZONE_BOUNDS = [
  [2.90, 3.30, 101.55, 101.80, 'WLY01'], // W.P. KL & Putrajaya
  [5.18, 5.45, 115.10, 115.35, 'WLY02'], // W.P. Labuan
  [6.10, 6.72, 99.95, 100.55, 'PRL01'],  // Perlis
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

export const getZoneFromCoordinates = (latitude, longitude) => {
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
 * @param {Object} jakimData Raw data from JAKIM
 * @returns {Object} Formatted prayer times
 */
export const formatPrayerTimes = (jakimData) => {
  return {
    imsak: jakimData.imsak || null,
    fajr: jakimData.subuh || null,
    dhuhr: jakimData.zohor || null,
    asr: jakimData.asar || null,
    maghrib: jakimData.maghrib || null,
    isha: jakimData.isyak || null
  };
};
