import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
const PRAYER_TIMES_CACHE_KEY = 'waktusolat_prayer_times';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000
});

export const fetchPrayerTimes = async (lat, lng, location) => {
  try {
    // Check cache first
    const cachedData = await getCachedPrayerTimes(location);
    if (cachedData) {
      return cachedData;
    }

    // Fetch from API
    const response = await apiClient.get('/api/prayer-times', {
      params: {
        lat,
        lng,
        location
      }
    });

    if (response.data) {
      await cachePrayerTimes(location, response.data);
    }

    return response.data;
  } catch (error) {
    console.error('Error fetching prayer times:', error);
    // Return cached data on error
    return getCachedPrayerTimes(location);
  }
};

export const refreshPrayerTimes = async (location, lat, lng) => {
  try {
    const response = await apiClient.post('/api/prayer-times/refresh', {
      location,
      lat,
      lng
    });

    if (response.data.data) {
      await cachePrayerTimes(location, response.data.data);
    }

    return response.data;
  } catch (error) {
    console.error('Error refreshing prayer times:', error);
    throw error;
  }
};

export const getCachedPrayerTimes = async (location) => {
  try {
    const cached = await AsyncStorage.getItem(`${PRAYER_TIMES_CACHE_KEY}_${location}`);
    if (cached) {
      const data = JSON.parse(cached);
      const cacheAge = Date.now() - data.cachedAt;

      // Return cached data if still fresh
      if (cacheAge < CACHE_DURATION) {
        return data;
      }
    }
  } catch (error) {
    console.error('Error reading cache:', error);
  }
  return null;
};

export const cachePrayerTimes = async (location, data) => {
  try {
    await AsyncStorage.setItem(
      `${PRAYER_TIMES_CACHE_KEY}_${location}`,
      JSON.stringify({
        ...data,
        cachedAt: Date.now()
      })
    );
  } catch (error) {
    console.error('Error caching prayer times:', error);
  }
};

export const checkApiHealth = async () => {
  try {
    const response = await apiClient.get('/api/health');
    return response.status === 200;
  } catch (error) {
    return false;
  }
};
