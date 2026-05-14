import { Router, Request, Response } from 'express';
import { getZoneFromCoordinates, ZONE_META } from '../services/jakimService.js';

const router = Router();

interface ReverseGeocodeBody {
  lat: number;
  lng: number;
}

/**
 * POST /api/location/resolve-zone
 * Convert coordinates to zone code
 */
router.post('/resolve-zone', async (req: Request<{}, {}, ReverseGeocodeBody>, res: Response): Promise<void> => {
  try {
    const { lat, lng } = req.body;

    if (lat === undefined || lat === null || lng === undefined || lng === null) {
      res.status(400).json({ error: 'Latitude and longitude required' });
      return;
    }

    const latNum = Number(lat);
    const lngNum = Number(lng);

    if (isNaN(latNum) || isNaN(lngNum)) {
      res.status(400).json({ error: 'Latitude and longitude must be numbers' });
      return;
    }

    const zone = getZoneFromCoordinates(latNum, lngNum);
    const meta = ZONE_META[zone] ?? { state: 'Unknown', name: zone };

    res.json({
      zone,
      state: meta.state,
      location: meta.name,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: errorMessage });
  }
});

export default router;
