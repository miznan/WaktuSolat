import { fetchJakimPrayerTimes, getZoneFromCoordinates, formatPrayerTimes } from './jakimService.js';

// Mock axios
jest.mock('axios', () => ({
  post: jest.fn()
}));

import axios from 'axios';

const MOCK_PRAYER_TIMES_KEYS = ['imsak', 'subuh', 'zohor', 'asar', 'maghrib', 'isyak'];

describe('JakimService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchJakimPrayerTimes', () => {
    it('should fetch and return prayer times successfully', async () => {
      // Arrange
      const mockResponse = {
        data: {
          status: 'success',
          hijri: {
            subuh: '06:00',
            zohor: '13:00',
            asar: '16:15',
            maghrib: '19:30',
            isyak: '20:45',
            imsak: '05:45'
          }
        }
      };

      (axios.post as jest.Mock).mockResolvedValue(mockResponse);

      // Act
      const result = await fetchJakimPrayerTimes('WLY01');

      // Assert
      expect(axios.post).toHaveBeenCalledWith(
        'https://www.e-solat.gov.my/webuser/landing/do/getJsonSchedule',
        {
          zone: 'WLY01',
          year: expect.any(Number),
          month: expect.any(Number)
        },
        { timeout: 8000 }
      );
      expect(result).toEqual(mockResponse.data.hijri);
    });

    it('should return mock data when JAKIM API returns failure status', async () => {
      // Arrange
      const mockResponse = {
        data: {
          status: 'error',
          message: 'Invalid zone'
        }
      };

      (axios.post as jest.Mock).mockResolvedValue(mockResponse);

      // Act — fetchJakimPrayerTimes catches all errors and returns MOCK data, never throws
      const result = await fetchJakimPrayerTimes('INVALID');

      // Assert
      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
      MOCK_PRAYER_TIMES_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
      });
    });

    it('should return mock data when JAKIM API is unreachable', async () => {
      // Arrange
      (axios.post as jest.Mock).mockRejectedValue(new Error('Network Error'));

      // Act — network errors are caught; mock data is returned instead of throwing
      const result = await fetchJakimPrayerTimes('WLY01');

      // Assert
      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
      MOCK_PRAYER_TIMES_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
      });
    });

    it('should return mock data when response has no hijri data', async () => {
      // Arrange
      const mockResponse = {
        data: {
          status: 'success',
          hijri: null
        }
      };

      (axios.post as jest.Mock).mockResolvedValue(mockResponse);

      // Act — missing hijri triggers internal error path; mock data returned
      const result = await fetchJakimPrayerTimes('WLY01');

      // Assert
      expect(result).toBeDefined();
      MOCK_PRAYER_TIMES_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
      });
    });
  });

  describe('getZoneFromCoordinates', () => {
    it('should return WLY01 for Kuala Lumpur coordinates', () => {
      // Arrange / Act
      const zone = getZoneFromCoordinates(3.1357, 101.6880);

      // Assert
      expect(zone).toBe('WLY01');
    });

    it('should return WLY01 for Putrajaya coordinates', () => {
      const zone = getZoneFromCoordinates(2.9289, 101.6967);
      expect(zone).toBe('WLY01');
    });

    it('should return SGR01 for Selangor coordinates', () => {
      const zone = getZoneFromCoordinates(3.0738, 101.5183);
      expect(zone).toBe('SGR01');
    });

    it('should return KDH01 for Kedah coordinates', () => {
      const zone = getZoneFromCoordinates(6.1254, 100.3623);
      expect(zone).toBe('KDH01');
    });

    it('should return KTN01 for Kelantan coordinates', () => {
      const zone = getZoneFromCoordinates(6.1254, 102.2381);
      expect(zone).toBe('KTN01');
    });

    it('should return TRG01 for Terengganu coordinates', () => {
      const zone = getZoneFromCoordinates(5.3117, 103.1324);
      expect(zone).toBe('TRG01');
    });

    it('should return WLY01 as default fallback for unknown coordinates', () => {
      const zone = getZoneFromCoordinates(0.0, 0.0);
      expect(zone).toBe('WLY01');
    });

    it('should return WLY01 for NaN coordinates', () => {
      const zone = getZoneFromCoordinates(NaN, NaN);
      expect(zone).toBe('WLY01');
    });
  });

  describe('formatPrayerTimes', () => {
    it('should format JAKIM response correctly', () => {
      // Arrange
      const jakimData = {
        subuh: '06:00',
        zohor: '13:00',
        asar: '16:15',
        maghrib: '19:30',
        isyak: '20:45',
        imsak: '05:45'
      };

      // Act
      const result = formatPrayerTimes(jakimData);

      // Assert
      expect(result).toEqual({
        imsak: '05:45',
        fajr: '06:00',
        dhuhr: '13:00',
        asr: '16:15',
        maghrib: '19:30',
        isha: '20:45'
      });
    });

    it('should return null for missing prayer times', () => {
      // Arrange
      const jakimData = {};

      // Act
      const result = formatPrayerTimes(jakimData);

      // Assert
      expect(result).toEqual({
        imsak: null,
        fajr: null,
        dhuhr: null,
        asr: null,
        maghrib: null,
        isha: null
      });
    });
  });
});
