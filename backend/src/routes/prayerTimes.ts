import { Router, Request, Response } from 'express';
import { db } from '../services/db.js';
import { getPrayerTimes, addPrayerTimes } from '../services/firebase.js';
import { fetchJakimPrayerTimes, getZoneFromCoordinates } from '../services/jakimService.js';

const router = Router();

interface PrayerTimesQuery {
  lat?: string;
  lng?: string;
  location?: string;
  zone?: string;
}

interface RefreshPrayerTimesBody {
  location: string;
  lat: number;
  lng: number;
}

/**
 * GET /api/prayer-times/today?zone=SGR01
 * Fetch today's prayer times for a zone
 */
router.get('/today', async (req: Request<{}, {}, {}, PrayerTimesQuery>, res: Response): Promise<void> => {
  try {
    const { zone } = req.query;

    if (!zone) {
      res.status(400).json({ error: 'Zone parameter required' });
      return;
    }

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;
    const day = today.getDate();

    const stmt = db.prepare('SELECT * FROM prayer_calendar WHERE zone = ? AND year = ? AND month = ? AND day = ?');
    const row = stmt.get(zone, year, month, day) as any;

    if (!row) {
      res.status(404).json({ error: 'Prayer times not found for today' });
      return;
    }

    res.json({
      zone,
      date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      imsak: row.imsak,
      fajr: row.fajr,
      sunrise: row.syuruk,
      dhuhr: row.dhuhr,
      asr: row.asr,
      sunset: row.sunset,
      maghrib: row.maghrib,
      isha: row.isha
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Prayer times /today error:', errorMessage);
    res.status(500).json({ error: errorMessage });
  }
});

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
