import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = process.env.DB_PATH ?? path.join(__dirname, '..', '..', 'data', 'waktusolat.db');

export const db: Database.Database = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS prayer_calendar (
    zone      TEXT NOT NULL,
    year      INTEGER NOT NULL,
    month     INTEGER NOT NULL,
    day       INTEGER NOT NULL,
    imsak     TEXT,
    fajr      TEXT,
    syuruk    TEXT,
    dhuhr     TEXT,
    asr       TEXT,
    maghrib   TEXT,
    isha      TEXT,
    fetched_at TEXT NOT NULL,
    PRIMARY KEY (zone, year, month, day)
  );
  CREATE INDEX IF NOT EXISTS idx_zone_ym ON prayer_calendar (zone, year, month);
`);
