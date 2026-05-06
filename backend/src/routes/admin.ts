import { Router, Request, Response } from 'express';
import { seedAllZones } from '../services/calendarService.js';

const router = Router();

interface SeedBody {
  year: number;
  month: number;
}

router.post('/seed', async (req: Request<{}, {}, SeedBody>, res: Response): Promise<void> => {
  try {
    const { year, month } = req.body;

    if (!year || !month) {
      res.status(400).json({ error: 'Year and month required' });
      return;
    }

    if (month < 1 || month > 12) {
      res.status(400).json({ error: 'Month must be 1-12' });
      return;
    }

    await seedAllZones(year, month);
    res.json({ success: true, message: `Seeded all zones for ${year}-${String(month).padStart(2, '0')}` });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Seed error:', errorMessage);
    res.status(500).json({ error: errorMessage });
  }
});

export default router;
