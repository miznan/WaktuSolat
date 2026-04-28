import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prayerTimesRouter from './routes/prayerTimes.js';
import locationRouter from './routes/location.js';
import { scheduleMonthlyRefresh, seedAllZones } from './services/calendarService.js';
import { db } from './services/db.js';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));
app.use(express.json());

// Request logging middleware
app.use((req, _res, next) => {
  console.log(`📨 ${req.method} ${req.path}`);
  next();
});

// Initialize SQLite (db module auto-creates tables on import)
console.log('✅ Database initialized');

// Routes
console.log('📍 Mounting routes...');
app.use('/api/prayer-times', prayerTimesRouter);
app.use('/api/location', locationRouter);

// Health check
app.get('/api/health', (_req: Request, res: Response): void => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    database: 'SQLite'
  });
});

console.log('✅ Routes mounted successfully');

// Seed initial data on startup if database is empty
const initializeData = async () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  
  // Check if we have any data
  const count = db.prepare('SELECT COUNT(*) as count FROM prayer_calendar').get() as { count: number };
  
  if (count.count === 0) {
    console.log('🌱 Empty database - seeding all zones for current month...');
    await seedAllZones(year, month);
  } else {
    console.log(`✅ Database has ${count.count} records`);
  }
  
  // Schedule monthly refresh
  scheduleMonthlyRefresh();
};

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  console.error(err);
  res.status(500).json({ 
    error: err.message || 'Internal server error' 
  });
});

app.listen(PORT, async (): Promise<void> => {
  console.log(`🕌 Prayer Times API running on port ${PORT}`);
  await initializeData();
});
