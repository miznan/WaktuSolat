import { Router, Request, Response } from 'express';
import { getTodayData, fetchAndCacheToday, getMonthData, seedZone } from '../services/calendarService.js';
import { ALL_ZONES } from '../services/calendarService.js';

const isValidZone = (zone: string): boolean => ALL_ZONES.includes(zone);

const router = Router();

/**
 * GET /api/prayer-times/today?zone=SGR01
 */
router.get('/today', async (req: Request, res: Response): Promise<void> => {
  try {
    const zone = req.query.zone as string;
    if (!zone) {
      res.status(400).json({ error: 'Zone parameter required' });
      return;
    }
    if (!isValidZone(zone)) {
      res.status(400).json({ error: `Invalid zone code: ${zone}. See /api/health for valid zones.` });
      return;
    }

    const cached = getTodayData(zone);
    if (cached) {
      res.json(cached);
      return;
    }

    const fresh = await fetchAndCacheToday(zone);
    if (fresh) {
      res.json(fresh);
      return;
    }

    res.status(503).json({ error: 'Prayer times unavailable. JAKIM API may be down.' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[ROUTE] /today error:', msg);
    res.status(500).json({ error: msg });
  }
});

/**
 * GET /api/prayer-times?zone=SGR01&year=2026&month=5
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const zone = req.query.zone as string;
    const year = parseInt(req.query.year as string) || new Date().getFullYear();
    const month = parseInt(req.query.month as string) || (new Date().getMonth() + 1);

    if (!zone) {
      res.status(400).json({ error: 'Zone parameter required' });
      return;
    }
    if (!isValidZone(zone)) {
      res.status(400).json({ error: `Invalid zone code: ${zone}. See /api/health for valid zones.` });
      return;
    }

    let data = getMonthData(zone, year, month);

    if (!data) {
      await seedZone(zone, year, month);
      data = getMonthData(zone, year, month);
    }

    if (!data) {
      res.status(503).json({ error: 'Prayer times unavailable for this month' });
      return;
    }

    res.json({ zone, year, month, days: data });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[ROUTE] / error:', msg);
    res.status(500).json({ error: msg });
  }
});

/**
 * POST /api/prayer-times/refresh
 * Body: { zone, year?, month? }
 */
router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  try {
    const { zone, year, month } = req.body;
    if (!zone) {
      res.status(400).json({ error: 'Zone required' });
      return;
    }
    if (!isValidZone(zone)) {
      res.status(400).json({ error: `Invalid zone code: ${zone}. See /api/health for valid zones.` });
      return;
    }
    const y = year || new Date().getFullYear();
    const m = month || (new Date().getMonth() + 1);

    const ok = await seedZone(zone, y, m);
    res.json({ ok, zone, year: y, month: m });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: msg });
  }
});

export default router;
