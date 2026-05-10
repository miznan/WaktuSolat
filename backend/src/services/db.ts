import Database, { Statement } from 'better-sqlite3';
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
  CREATE TABLE IF NOT EXISTS seed_log (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at    TEXT NOT NULL,
    completed_at  TEXT,
    zones_total   INTEGER NOT NULL,
    zones_success INTEGER NOT NULL DEFAULT 0,
    zones_failed  INTEGER NOT NULL DEFAULT 0,
    failed_zones  TEXT,
    trigger       TEXT NOT NULL DEFAULT 'manual',
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export const insertSeedLog: Statement = db.prepare(`
  INSERT INTO seed_log (started_at, zones_total, trigger)
  VALUES (?, ?, ?)
`);

export const updateSeedLog: Statement = db.prepare(`
  UPDATE seed_log
  SET completed_at = ?, zones_success = ?, zones_failed = ?, failed_zones = ?
  WHERE id = ?
`);

export const getLatestSeedLog: Statement = db.prepare(`
  SELECT * FROM seed_log ORDER BY id DESC LIMIT 1
`);
