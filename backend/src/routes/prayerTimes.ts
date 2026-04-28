import { Router, Request, Response } from 'express';
import { getPrayerTimes, addPrayerTimes } from '../services/firebase.js';
import { fetchJakimPrayerTimes, getZoneFromCoordinates } from '../services/jakimService.js';

const router = Router();

interface PrayerTimesQuery {
  lat?: string;
  lng?: string;
  location?: string;
}

interface RefreshPrayerTimesBody {
  location: string;
  lat: number;
  lng: number;
}

/**
 * GET /api/prayer-times?lat=3.1357&lng=101.6880&location=KL
 * Fetch prayer times for a location
 */
router.get('/', async (req: Request<{}, {}, {}, PrayerTimesQuery>, res: Response): Promise<void> => {
  try {
    console.log('🔍 Prayer times GET request:', req.query);
    const { lat, lng, location } = req.query;

    if (!location) {
      res.status(400).json({ error: 'Location parameter required' });
      return;
    }

    // Try to get from cache first
    let prayerTimes = await getPrayerTimes(location);

    if (!prayerTimes) {
      // If not in cache, fetch from JAKIM and cache it
      const zone = getZoneFromCoordinates(parseFloat(lat || '0'), parseFloat(lng || '0'));
      console.log(`🔍 Fetching JAKIM data for zone: ${zone}, location: ${location}`);
      const jakimData = await fetchJakimPrayerTimes(zone);
      prayerTimes = {
        ...jakimData,
        location,
        fetchedAt: new Date().toISOString()
      };
      await addPrayerTimes(location, prayerTimes);
    }

    res.json(prayerTimes);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Prayer times error:', errorMessage);
    res.status(500).json({ error: errorMessage });
  }
});

/**
 * POST /api/prayer-times/refresh
 * Manually refresh prayer times from JAKIM
 */
router.post('/refresh', async (req: Request<{}, {}, RefreshPrayerTimesBody>, res: Response): Promise<void> => {
  try {
    const { location, lat, lng } = req.body;

    if (!location) {
      res.status(400).json({ error: 'Location required' });
      return;
    }

    const zone = getZoneFromCoordinates(parseFloat(String(lat)), parseFloat(String(lng)));
    const jakimData = await fetchJakimPrayerTimes(zone);
    
    await addPrayerTimes(location, {
      ...jakimData,
      fetchedAt: new Date().toISOString()
    });

    res.json({ 
      success: true, 
      message: 'Prayer times updated',
      data: jakimData 
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: errorMessage });
  }
});

export default router;
