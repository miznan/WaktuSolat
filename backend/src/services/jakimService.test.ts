import { getZoneFromCoordinates } from './jakimService.js';

describe('JakimService', () => {
  describe('getZoneFromCoordinates', () => {
    it('should return WLY01 for Kuala Lumpur coordinates', () => {
      expect(getZoneFromCoordinates(3.1357, 101.6880)).toBe('WLY01');
    });

    it('should return WLY01 for Putrajaya coordinates', () => {
      expect(getZoneFromCoordinates(2.9289, 101.6967)).toBe('WLY01');
    });

    it('should return SGR01 for Selangor coordinates', () => {
      expect(getZoneFromCoordinates(3.0738, 101.5183)).toBe('SGR01');
    });

    it('should return KDH01 for Kedah coordinates', () => {
      expect(getZoneFromCoordinates(6.1254, 100.3623)).toBe('KDH01');
    });

    it('should return KTN01 for Kelantan coordinates', () => {
      expect(getZoneFromCoordinates(6.1254, 102.2381)).toBe('KTN01');
    });

    it('should return TRG01 for Terengganu coordinates', () => {
      expect(getZoneFromCoordinates(5.3117, 103.1324)).toBe('TRG01');
    });

    it('should return WLY01 as default fallback for unknown coordinates', () => {
      expect(getZoneFromCoordinates(0.0, 0.0)).toBe('WLY01');
    });

    it('should return WLY01 for NaN coordinates', () => {
      expect(getZoneFromCoordinates(NaN, NaN)).toBe('WLY01');
    });
  });
});
