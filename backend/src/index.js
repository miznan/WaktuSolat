import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prayerTimesRouter from './routes/prayerTimes.js';
import locationRouter from './routes/location.js';
import { initializeFirebase } from './services/firebase.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));
app.use(express.json());

// Initialize Firebase
initializeFirebase();

// Routes
console.log('📍 Mounting routes...');
app.use('/api/prayer-times', prayerTimesRouter);
app.use('/api/location', locationRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

console.log('✅ Routes mounted successfully');

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ 
    error: err.message || 'Internal server error' 
  });
});

app.listen(PORT, () => {
  console.log(`Prayer Times API running on port ${PORT}`);
});
