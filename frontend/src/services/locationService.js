import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCATION_STORAGE_KEY = 'waktusolat_location';

export const requestLocationPermission = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Location permission error:', error);
    return false;
  }
};

export const getCurrentLocation = async () => {
  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced
    });
    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy
    };
  } catch (error) {
    console.error('Error getting location:', error);
    return null;
  }
};

export const getLocationName = async (latitude, longitude) => {
  try {
    const cachedLocation = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
    if (cachedLocation) {
      return JSON.parse(cachedLocation);
    }

    const results = await Location.reverseGeocodeAsync({
      latitude,
      longitude
    });

    if (results.length > 0) {
      const address = results[0];
      const locationData = {
        name: `${address.city || address.district || 'Current Location'}`,
        latitude,
        longitude,
        timestamp: Date.now()
      };

      await AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(locationData));
      return locationData;
    }
  } catch (error) {
    console.error('Reverse geocoding error:', error);
  }

  return {
    name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
    latitude,
    longitude,
    timestamp: Date.now()
  };
};

export const cacheLocation = async (location) => {
  try {
    await AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
  } catch (error) {
    console.error('Error caching location:', error);
  }
};
