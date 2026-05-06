import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prayerTimesRouter from './routes/prayerTimes.js';
import locationRouter from './routes/location.js';
import adminRouter from './routes/admin.js';
import { initializeFirebase } from './services/firebase.js';
import { db } from './services/db.js';
import { seedAllZonesIfEmpty, scheduleMonthlyRefresh } from './services/calendarService.js';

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

// Initialize Firebase
initializeFirebase();

void db;
(async () => {
  await seedAllZonesIfEmpty();
  scheduleMonthlyRefresh();
})().catch(err => console.error('Startup failed:', err));

// Routes
console.log('📍 Mounting routes...');
app.use('/api/prayer-times', prayerTimesRouter);
app.use('/api/location', locationRouter);
app.use('/api/admin', adminRouter);

// Health check
app.get('/api/health', (_req: Request, res: Response): void => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

console.log('✅ Routes mounted successfully');

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  console.error(err);
  res.status(500).json({ 
    error: err.message || 'Internal server error' 
  });
});

app.listen(PORT, (): void => {
  console.log(`Prayer Times API running on port ${PORT}`);
});
