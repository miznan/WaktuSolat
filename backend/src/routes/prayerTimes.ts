import express from 'express';
import { getMonthData, getTodayData, seedZone } from '../services/calendarService.js';

const router = express.Router();

/**
 * GET /api/prayer-times?zone=SGR01&year=2026&month=4
 * Fetch full month prayer times for a zone
 */
router.get('/', async (req, res) => {
  const { zone, year, month } = req.query;

  if (!zone) {
    res.status(400).json({ error: 'zone parameter required' });
    return;
  }

  try {
    const yearNum = year ? parseInt(year as string, 10) : new Date().getFullYear();
    const monthNum = month ? parseInt(month as string, 10) : new Date().getMonth() + 1;

    // Try SQLite cache first
    let data = getMonthData(zone as string, yearNum, monthNum);

    if (!data) {
      // Not in cache - fetch from JAKIM and seed
      console.log(`📥 Cache miss for ${zone} (${yearNum}-${monthNum}), fetching from JAKIM...`);
      await seedZone(zone as string, yearNum, monthNum);
      data = getMonthData(zone as string, yearNum, monthNum);
    }

    if (!data) {
      res.status(500).json({ error: 'Failed to fetch prayer times' });
      return;
    }

    res.json({
      zone,
      year: yearNum,
      month: monthNum,
      days: data
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * GET /api/prayer-times/today?zone=SGR01
 * Fetch today's prayer times for a zone
 */
router.get('/today', async (req, res) => {
  const { zone } = req.query;

  if (!zone) {
    res.status(400).json({ error: 'zone parameter required' });
    return;
  }

  try {
    let data = getTodayData(zone as string);

    if (!data) {
      // Not in cache - fetch from JAKIM
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      
      console.log(`📥 Cache miss for today (${zone}), fetching from JAKIM...`);
      await seedZone(zone as string, year, month);
      data = getTodayData(zone as string);
    }

    if (!data) {
      res.status(500).json({ error: 'Failed to fetch today\'s prayer times' });
      return;
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * POST /api/prayer-times/refresh
 * Force refresh a zone's monthly data from JAKIM
 */
router.post('/refresh', async (req, res) => {
  const { zone, year, month } = req.body;

  if (!zone) {
    res.status(400).json({ error: 'zone required' });
    return;
  }

  try {
    const yearNum = year || new Date().getFullYear();
    const monthNum = month || new Date().getMonth() + 1;

    await seedZone(zone as string, yearNum, monthNum);
    const data = getMonthData(zone as string, yearNum, monthNum);

    res.json({
      success: true,
      message: 'Prayer times refreshed',
      data
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

/**
 * GET /api/prayer-times/zones
 * List all available zones
 */
router.get('/zones', (_req, res) => {
  res.json({
    zones: [
      'WLY01', 'WLY02',
      'PRL01',
      'KDH01', 'KDH02', 'KDH03', 'KDH04', 'KDH05', 'KDH06', 'KDH07',
      'PNG01',
      'PRK01', 'PRK02', 'PRK03', 'PRK04', 'PRK05', 'PRK06', 'PRK07',
      'SGR01', 'SGR02', 'SGR03',
      'PHG01', 'PHG02', 'PHG03', 'PHG04', 'PHG05', 'PHG06', 'PHG07',
      'KTN01', 'KTN02',
      'TRG01', 'TRG02', 'TRG03', 'TRG04',
      'NGS01', 'NGS02', 'NGS03',
      'MLK01',
      'JHR01', 'JHR02', 'JHR03', 'JHR04', 'JHR05',
      'SBH01', 'SBH02', 'SBH03', 'SBH04', 'SBH05', 'SBH06', 'SBH07',
      'SWK01', 'SWK02', 'SWK03', 'SWK04', 'SWK05', 'SWK06', 'SWK07', 'SWK08', 'SWK09',
    ]
  });
});

export default router;
