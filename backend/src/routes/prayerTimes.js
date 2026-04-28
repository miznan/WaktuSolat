import express from 'express';
import { getPrayerTimes, addPrayerTimes } from '../services/firebase.js';
import { fetchJakimPrayerTimes, getZoneFromCoordinates } from '../services/jakimService.js';

const router = express.Router();

/**
 * GET /api/prayer-times?lat=3.1357&lng=101.6880&location=KL
 * Fetch prayer times for a location
 */
router.get('/', async (req, res) => {
  try {
    const { lat, lng, location } = req.query;

    if (!location) {
      return res.status(400).json({ error: 'Location parameter required' });
    }

    // Try to get from cache first
    let prayerTimes = await getPrayerTimes(location);

    if (!prayerTimes) {
      // If not in cache, fetch from JAKIM and cache it
      const zone = getZoneFromCoordinates(parseFloat(lat), parseFloat(lng));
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
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/prayer-times/refresh
 * Manually refresh prayer times from JAKIM
 */
router.post('/refresh', async (req, res) => {
  try {
    const { location, lat, lng } = req.body;

    if (!location) {
      return res.status(400).json({ error: 'Location required' });
    }

    const zone = getZoneFromCoordinates(parseFloat(lat), parseFloat(lng));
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
    res.status(500).json({ error: error.message });
  }
});

export default router;
