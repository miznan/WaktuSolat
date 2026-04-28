import { fetchJakimPrayerTimes, getZoneFromCoordinates, formatPrayerTimes } from './jakimService.js';

// Mock axios
jest.mock('axios', () => ({
  post: jest.fn()
}));

import axios from 'axios';

describe('JakimService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchJakimPrayerTimes', () => {
    it('should fetch and return prayer times successfully', async () => {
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

      const result = await fetchJakimPrayerTimes('WP');

      expect(axios.post).toHaveBeenCalledWith(
        'https://www.e-solat.gov.my/webuser/landing/do/getJsonSchedule',
        {
          zone: 'WP',
          year: expect.any(Number),
          month: expect.any(Number)
        },
        { timeout: 8000 }
      );
      expect(result).toEqual(mockResponse.data.hijri);
    });

    it('should throw error when JAKIM API returns failure status', async () => {
      const mockResponse = {
        data: {
          status: 'error',
          message: 'Invalid zone'
        }
      };

      (axios.post as jest.Mock).mockResolvedValue(mockResponse);

      await expect(fetchJakimPrayerTimes('INVALID')).rejects.toThrow('JAKIM API error: Invalid zone');
    });

    it('should throw error when JAKIM API is unreachable', async () => {
      (axios.post as jest.Mock).mockRejectedValue(new Error('Network Error'));

      await expect(fetchJakimPrayerTimes('WP')).rejects.toThrow('Network Error');
    });

    it('should throw error when response has no hijri data', async () => {
      const mockResponse = {
        data: {
          status: 'success',
          hijri: null
        }
      };

      (axios.post as jest.Mock).mockResolvedValue(mockResponse);

      await expect(fetchJakimPrayerTimes('WP')).rejects.toThrow('JAKIM API error: Unexpected response format');
    });
  });

  describe('getZoneFromCoordinates', () => {
    it('should return WP for Kuala Lumpur coordinates', () => {
      const zone = getZoneFromCoordinates(3.1357, 101.6880);
      expect(zone).toBe('WP');
    });

    it('should return WP for Putrajaya coordinates', () => {
      const zone = getZoneFromCoordinates(2.9289, 101.6967);
      expect(zone).toBe('WP');
    });

    it('should return SGR for Selangor coordinates', () => {
      const zone = getZoneFromCoordinates(3.0738, 101.5183);
      expect(zone).toBe('SGR');
    });

    it('should return KDH for Kedah coordinates', () => {
      const zone = getZoneFromCoordinates(6.1254, 100.3623);
      expect(zone).toBe('KDH');
    });

    it('should return KTN for Kelantan coordinates', () => {
      const zone = getZoneFromCoordinates(6.1254, 102.2381);
      expect(zone).toBe('KTN');
    });

    it('should return TRG for Terengganu coordinates', () => {
      const zone = getZoneFromCoordinates(5.3117, 103.1324);
      expect(zone).toBe('TRG');
    });

    it('should return WP as default fallback for unknown coordinates', () => {
      const zone = getZoneFromCoordinates(0.0, 0.0);
      expect(zone).toBe('WP');
    });
  });

  describe('formatPrayerTimes', () => {
    it('should format JAKIM response correctly', () => {
      const jakimData = {
        subuh: '06:00',
        zohor: '13:00',
        asar: '16:15',
        maghrib: '19:30',
        isyak: '20:45',
        imsak: '05:45'
      };

      const result = formatPrayerTimes(jakimData);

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
      const jakimData = {};

      const result = formatPrayerTimes(jakimData);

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
