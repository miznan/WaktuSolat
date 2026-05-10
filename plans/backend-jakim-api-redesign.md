# Backend JAKIM e-Solat API Redesign

## Problem

The backend uses a dead JAKIM API URL (`/webuser/landing/do/getJsonSchedule`) that returns 404 for ALL zones. The entire app is broken — DB is empty, no prayer times served.

## Root Cause

- `backend/src/services/jakimService.ts` line 24: wrong URL
- `frontend/src/services/prayerTimeService.ts`: dead JAKIM URL as browser-side fallback (also broken due to CORS)

## Correct JAKIM e-Solat API

**Base URL:** `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat`

### Endpoints

| Period | Method | Params | Returns |
|--------|--------|--------|---------|
| `today` | GET | `zone=WLY01&period=today` | 1 day |
| `week` | GET | `zone=WLY01&period=week` | 7 days |
| `month` | GET | `zone=WLY01&period=month` | current month |
| `year` | GET | `zone=WLY01&period=year` | 12 months |
| `duration` | POST | `zone`, `datestart` (DD-MM-YYYY), `dateend` (DD-MM-YYYY), content-type: `x-www-form-urlencoded` | custom range |

### Response Shape

```json
{
  "prayerTime": [
    {
      "hijri": "1447-11-14",
      "date": "10-May-2026",
      "day": "Sunday",
      "imsak": "05:49:00",
      "fajr": "05:59:00",
      "syuruk": "07:07:00",
      "dhuhr": "13:13:00",
      "asr": "16:32:00",
      "maghrib": "19:17:00",
      "isha": "20:28:00"
    }
  ],
  "status": "OK!",
  "serverTime": "2026-05-10 13:00:00",
  "periodType": "month",
  "lang": "en",
  "zone": "WLY01"
}
```

### Key Differences from Old API

| Field | Old (dead) API | New (working) API |
|-------|---------------|-------------------|
| Status check | `status === 'success'` | `status === 'OK!'` |
| Fajr | `subuh` | `fajr` |
| Dhuhr | `zohor` | `dhuhr` |
| Asr | `asar` | `asr` |
| Isha | `isyak` | `isha` |
| Time format | `"05:49"` | `"05:49:00"` (has seconds) |
| Date format | numeric day | `"10-May-2026"` (DD-MMM-YYYY) |
| HTTP method | POST with JSON body | GET with query params (except `duration`) |

---

## System Design

```
┌─────────────────────────────────────────────┐
│                  Frontend                    │
│  localStorage cache (TTL: 6h/24h/7d)       │
│  → GET /api/prayer-times/today?zone=X       │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│              Express Backend                 │
│                                              │
│  routes/prayerTimes.ts                      │
│    /today   → SQLite lookup → on-demand     │
│    /        → SQLite lookup (month)         │
│    /refresh → force re-fetch + store        │
│                                              │
│  services/jakimClient.ts  (NEW)             │
│    • fetchToday(zone)     → GET period=today│
│    • fetchMonth(zone)     → GET period=month│
│    • fetchYear(zone)      → GET period=year │
│    • fetchRange(zone, start, end) → POST    │
│    • parseDate(jakimDate) → { year, month,  │
│                               day }         │
│    • stripSeconds(time)   → "HH:MM"        │
│                                              │
│  services/calendarService.ts                │
│    • seedZone(zone, year, month)            │
│    • seedAllZonesIfEmpty() — boot seed      │
│    • scheduleMonthlyRefresh() — cron        │
│    • fetchAndCacheToday(zone) — on-demand   │
│    • getSeedReport() — cron result status   │
│                                              │
│  services/db.ts (unchanged schema)          │
│    prayer_calendar table                     │
│    seed_log table (NEW — cron tracking)     │
│                                              │
│  services/alertService.ts (NEW)             │
│    • sendCronAlert(report) — push notify    │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│         JAKIM e-Solat API                    │
│  GET ...?r=esolatApi/takwimsolat            │
│      &zone=WLY01&period=month               │
└─────────────────────────────────────────────┘
```

### Data Flow: Seeding (Boot + Monthly Cron)

```
1. Loop ALL_ZONES (54 zones) sequentially
2. For each zone:
   a. GET /takwimsolat?zone=X&period=month
   b. Parse response: validate status === "OK!"
   c. Parse each prayerTime entry:
      - Extract day from date field ("10-May-2026" → day=10)
      - Strip seconds from times ("05:49:00" → "05:49")
   d. INSERT OR REPLACE into prayer_calendar
   e. Record success/failure in seed_log
   f. Wait 500ms before next zone (rate limit)
3. After all zones done:
   a. Build report: { total, success, failed, failedZones[] }
   b. If any failed: retry once after 5 min delay
   c. Send push alert with report
   d. Log to seed_log table
```

### Data Flow: User Request

```
GET /api/prayer-times/today?zone=SGR01
  1. Query SQLite: zone=SGR01, year=2026, month=5, day=10
  2. Row found → return immediately (source: "cache")
  3. Row NOT found → on-demand:
     a. GET /takwimsolat?zone=SGR01&period=today
     b. Parse + store in DB
     c. Return to user (source: "api")
  4. JAKIM also fails → return 503 with clear error
```

### API Contract (Unchanged)

Frontend-facing routes stay identical — no frontend changes needed for API layer:

```
GET  /api/health                              → { status, timestamp, lastSeed? }
GET  /api/prayer-times/today?zone=SGR01       → { zone, date, imsak, fajr, syuruk, dhuhr, asr, maghrib, isha, source }
GET  /api/prayer-times?zone=SGR01&year=&month= → { zone, year, month, days[] }
POST /api/prayer-times/refresh { zone, year, month } → { ok }
POST /api/location/resolve-zone { lat, lng }  → { zone, state, location }
POST /api/admin/seed-calendar { year, month } → { ok, seeded }
```

**Enhanced `/api/health` response** (backward compatible — adds optional field):

```json
{
  "status": "OK",
  "timestamp": "2026-05-10T13:00:00.000Z",
  "lastSeed": {
    "timestamp": "2026-05-10T00:05:00.000Z",
    "zonesTotal": 54,
    "zonesSuccess": 54,
    "zonesFailed": 0,
    "failedZones": []
  }
}
```

---

## Implementation Phases

Each phase is one git commit. Phases are ordered by dependency — no phase depends on a later one.

---

### Phase 1: Create `jakimClient.ts` — New JAKIM HTTP Client

**Commit message:** `feat(backend): add jakimClient with correct e-Solat API endpoint`

**File:** `backend/src/services/jakimClient.ts` (NEW file)

**What to implement:**

1. Define constants:
   ```typescript
   const JAKIM_BASE_URL = 'https://www.e-solat.gov.my/index.php';
   const JAKIM_ROUTE = 'esolatApi/takwimsolat';
   const REQUEST_TIMEOUT = 15000;
   ```

2. Define types:
   ```typescript
   interface JakimRawEntry {
     hijri: string;
     date: string;       // "10-May-2026"
     day: string;         // "Sunday"
     imsak: string;       // "05:49:00"
     fajr: string;
     syuruk: string;
     dhuhr: string;
     asr: string;
     maghrib: string;
     isha: string;
   }

   interface JakimApiResponse {
     prayerTime: JakimRawEntry[];
     status: string;      // "OK!"
     serverTime: string;
     periodType: string;
     lang: string;
     zone: string;
   }

   // Normalized entry for our DB
   export interface NormalizedPrayerEntry {
     year: number;
     month: number;
     day: number;
     imsak: string;
     fajr: string;
     syuruk: string;
     dhuhr: string;
     asr: string;
     maghrib: string;
     isha: string;
     hijri: string;
     fetched_at: string;
   }
   ```

3. Implement helper functions:
   ```typescript
   // "05:49:00" → "05:49"
   function stripSeconds(time: string): string {
     const parts = time.split(':');
     return `${parts[0]}:${parts[1]}`;
   }

   // "10-May-2026" → { year: 2026, month: 5, day: 10 }
   const MONTHS: Record<string, number> = {
     Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
     Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12
   };

   function parseJakimDate(dateStr: string): { year: number; month: number; day: number } {
     const [dayStr, monthStr, yearStr] = dateStr.split('-');
     return {
       year: parseInt(yearStr, 10),
       month: MONTHS[monthStr],
       day: parseInt(dayStr, 10)
     };
   }
   ```

4. Implement normalize function:
   ```typescript
   function normalizeEntry(raw: JakimRawEntry): NormalizedPrayerEntry {
     const { year, month, day } = parseJakimDate(raw.date);
     return {
       year, month, day,
       imsak: stripSeconds(raw.imsak),
       fajr: stripSeconds(raw.fajr),
       syuruk: stripSeconds(raw.syuruk),
       dhuhr: stripSeconds(raw.dhuhr),
       asr: stripSeconds(raw.asr),
       maghrib: stripSeconds(raw.maghrib),
       isha: stripSeconds(raw.isha),
       hijri: raw.hijri,
       fetched_at: new Date().toISOString(),
     };
   }
   ```

5. Implement fetch functions using axios:
   ```typescript
   export async function fetchMonth(zone: string): Promise<NormalizedPrayerEntry[]>
   // GET JAKIM_BASE_URL with params: { r: JAKIM_ROUTE, zone, period: 'month' }
   // Validate: response.data.status === "OK!" and prayerTime is array
   // Map each entry through normalizeEntry()
   // Return normalized entries array

   export async function fetchToday(zone: string): Promise<NormalizedPrayerEntry | null>
   // GET JAKIM_BASE_URL with params: { r: JAKIM_ROUTE, zone, period: 'today' }
   // Validate same as above
   // Return first normalized entry or null if empty

   export async function fetchYear(zone: string): Promise<NormalizedPrayerEntry[]>
   // GET JAKIM_BASE_URL with params: { r: JAKIM_ROUTE, zone, period: 'year' }
   // Return all normalized entries

   export async function fetchRange(
     zone: string,
     dateStart: string,  // DD-MM-YYYY format
     dateEnd: string     // DD-MM-YYYY format
   ): Promise<NormalizedPrayerEntry[]>
   // POST JAKIM_BASE_URL with params: { r: JAKIM_ROUTE }
   // Body: URLSearchParams with zone, datestart, dateend
   // Content-Type: application/x-www-form-urlencoded
   // Return normalized entries
   ```

6. Each fetch function must:
   - Use axios with `timeout: REQUEST_TIMEOUT`
   - Check `response.data.status === 'OK!'`
   - Throw descriptive error if status is not OK or prayerTime is not an array
   - Normalize all entries before returning
   - Log `[JAKIM] Fetching ${period} for zone ${zone}` on attempt

**Do NOT:**
- Import or reference `jakimService.ts`
- Add any mock/fallback data
- Add zone lists or coordinate mapping (stays in jakimService.ts)

**Verify:** `npx tsc --noEmit` passes after adding this file.

---

### Phase 2: Add `seed_log` Table + Prepared Statements to `db.ts`

**Commit message:** `feat(backend): add seed_log table for cron tracking`

**File:** `backend/src/services/db.ts` (EDIT existing file)

**What to add after the existing `CREATE TABLE IF NOT EXISTS prayer_calendar` and `CREATE INDEX` statements:**

1. Add new table:
   ```sql
   CREATE TABLE IF NOT EXISTS seed_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     started_at TEXT NOT NULL,
     completed_at TEXT,
     zones_total INTEGER NOT NULL,
     zones_success INTEGER NOT NULL DEFAULT 0,
     zones_failed INTEGER NOT NULL DEFAULT 0,
     failed_zones TEXT,
     trigger TEXT NOT NULL DEFAULT 'manual',
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   ```
   - `failed_zones` stores JSON array string: `'["KDH03","SBH02"]'`
   - `trigger` is one of: `'boot'`, `'cron'`, `'manual'`, `'retry'`

2. Export prepared statements:
   ```typescript
   export const insertSeedLog = db.prepare(`
     INSERT INTO seed_log (started_at, zones_total, trigger)
     VALUES (?, ?, ?)
   `);

   export const updateSeedLog = db.prepare(`
     UPDATE seed_log
     SET completed_at = ?, zones_success = ?, zones_failed = ?, failed_zones = ?
     WHERE id = ?
   `);

   export const getLatestSeedLog = db.prepare(`
     SELECT * FROM seed_log ORDER BY id DESC LIMIT 1
   `);
   ```

**Do NOT:**
- Change the existing `prayer_calendar` table or its index
- Change the `DB_PATH` logic
- Change the `db` export

**Verify:** `npx tsc --noEmit` passes. Backend starts without error. New table exists in SQLite.

---

### Phase 3: Update `calendarService.ts` — Use `jakimClient` + Seed Tracking

**Commit message:** `feat(backend): migrate calendarService to jakimClient with seed tracking`

**File:** `backend/src/services/calendarService.ts` (EDIT existing file)

**What to change:**

1. **Replace imports** at top of file:
   ```typescript
   // REMOVE this line:
   import { fetchJakimMonthlyCalendar, DailyPrayerEntry } from './jakimService.js';

   // ADD these lines:
   import { fetchMonth, fetchToday, NormalizedPrayerEntry } from './jakimClient.js';
   import { db, insertSeedLog, updateSeedLog, getLatestSeedLog } from './db.js';
   ```

   Also remove the existing `import { db } from './db.js';` since it's now included in the combined import above.

2. **Add `SeedReport` interface** (export it, other files will use it):
   ```typescript
   export interface SeedReport {
     startedAt: string;
     completedAt: string;
     zonesTotal: number;
     zonesSuccess: number;
     zonesFailed: number;
     failedZones: string[];
     trigger: string;
   }
   ```

3. **Update `TodayEntry` interface** — change source to union type:
   ```typescript
   export interface TodayEntry {
     zone: string;
     date: string;
     imsak: string | null;
     fajr: string | null;
     syuruk: string | null;
     dhuhr: string | null;
     asr: string | null;
     maghrib: string | null;
     isha: string | null;
     source: 'cache' | 'api';
   }
   ```

4. **Rewrite `seedZone`** — use `fetchMonth`, return boolean:
   ```typescript
   export const seedZone = async (zone: string, year: number, month: number): Promise<boolean> => {
     try {
       const entries = await fetchMonth(zone);
       const filtered = entries.filter(e => e.year === year && e.month === month);
       if (filtered.length === 0) {
         console.warn(`[SEED] No data for ${zone} ${year}-${month}`);
         return false;
       }
       const stmt = db.prepare(`
         INSERT OR REPLACE INTO prayer_calendar
         (zone, year, month, day, imsak, fajr, syuruk, dhuhr, asr, maghrib, isha, fetched_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       `);
       const insertMany = db.transaction((rows: NormalizedPrayerEntry[]) => {
         for (const row of rows) {
           stmt.run(zone, row.year, row.month, row.day,
             row.imsak, row.fajr, row.syuruk, row.dhuhr,
             row.asr, row.maghrib, row.isha, row.fetched_at);
         }
       });
       insertMany(filtered);
       console.log(`[SEED] ${zone} ${year}-${month}: ${filtered.length} days OK`);
       return true;
     } catch (error) {
       const msg = error instanceof Error ? error.message : String(error);
       console.error(`[SEED] Failed ${zone} (${year}-${month}): ${msg}`);
       return false;
     }
   };
   ```

5. **Rewrite `seedAllZones`** — add rate limiting + tracking:
   ```typescript
   export const seedAllZones = async (
     year: number,
     month: number,
     trigger: string = 'manual'
   ): Promise<SeedReport> => {
     const startedAt = new Date().toISOString();
     const logResult = insertSeedLog.run(startedAt, ALL_ZONES.length, trigger);
     const logId = logResult.lastInsertRowid;

     const failedZones: string[] = [];
     let successCount = 0;

     for (const zone of ALL_ZONES) {
       const ok = await seedZone(zone, year, month);
       if (ok) {
         successCount++;
       } else {
         failedZones.push(zone);
       }
       // Rate limit: 500ms between zones
       await new Promise(resolve => setTimeout(resolve, 500));
     }

     const completedAt = new Date().toISOString();
     updateSeedLog.run(
       completedAt, successCount, failedZones.length,
       JSON.stringify(failedZones), logId
     );

     const report: SeedReport = {
       startedAt,
       completedAt,
       zonesTotal: ALL_ZONES.length,
       zonesSuccess: successCount,
       zonesFailed: failedZones.length,
       failedZones,
       trigger,
     };

     console.log(`[SEED] Complete: ${successCount}/${ALL_ZONES.length} OK, trigger=${trigger}`);
     return report;
   };
   ```

6. **Update `seedAllZonesIfEmpty`** — pass trigger, return report:
   ```typescript
   export async function seedAllZonesIfEmpty(): Promise<SeedReport | null> {
     const row = db.prepare('SELECT COUNT(*) as n FROM prayer_calendar').get() as { n: number };
     if (row.n === 0) {
       console.log('[SEED] DB empty, starting boot seed...');
       const now = new Date();
       return seedAllZones(now.getFullYear(), now.getMonth() + 1, 'boot');
     }
     console.log(`[SEED] DB has ${row.n} rows, skipping boot seed`);
     return null;
   }
   ```

7. **Add `fetchAndCacheToday`** — on-demand fetch for cache misses:
   ```typescript
   export const fetchAndCacheToday = async (zone: string): Promise<TodayEntry | null> => {
     try {
       const entry = await fetchToday(zone);
       if (!entry) return null;

       db.prepare(`
         INSERT OR REPLACE INTO prayer_calendar
         (zone, year, month, day, imsak, fajr, syuruk, dhuhr, asr, maghrib, isha, fetched_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       `).run(zone, entry.year, entry.month, entry.day,
         entry.imsak, entry.fajr, entry.syuruk, entry.dhuhr,
         entry.asr, entry.maghrib, entry.isha, entry.fetched_at);

       const date = `${entry.year}-${String(entry.month).padStart(2, '0')}-${String(entry.day).padStart(2, '0')}`;
       return {
         zone, date,
         imsak: entry.imsak, fajr: entry.fajr, syuruk: entry.syuruk,
         dhuhr: entry.dhuhr, asr: entry.asr, maghrib: entry.maghrib,
         isha: entry.isha, source: 'api',
       };
     } catch (error) {
       const msg = error instanceof Error ? error.message : String(error);
       console.error(`[ON-DEMAND] Failed for ${zone}: ${msg}`);
       return null;
     }
   };
   ```

8. **Add `getLatestSeedReport`** — for health endpoint:
   ```typescript
   export const getLatestSeedReport = (): SeedReport | null => {
     const row = getLatestSeedLog.get() as any;
     if (!row) return null;
     return {
       startedAt: row.started_at,
       completedAt: row.completed_at,
       zonesTotal: row.zones_total,
       zonesSuccess: row.zones_success,
       zonesFailed: row.zones_failed,
       failedZones: row.failed_zones ? JSON.parse(row.failed_zones) : [],
       trigger: row.trigger,
     };
   };
   ```

9. **Update `scheduleMonthlyRefresh`** — add retry logic:
   ```typescript
   export const scheduleMonthlyRefresh = (): void => {
     cron.schedule('0 0 25 * *', async () => {
       const now = new Date();
       const nextMonth = now.getMonth() + 2;
       const nextYear = nextMonth > 12 ? now.getFullYear() + 1 : now.getFullYear();
       const normalizedMonth = nextMonth > 12 ? 1 : nextMonth;

       console.log(`[CRON] Starting monthly seed for ${nextYear}-${normalizedMonth}`);
       const report = await seedAllZones(nextYear, normalizedMonth, 'cron');

       // Retry failed zones once after 5 min
       if (report.failedZones.length > 0) {
         console.log(`[CRON] Retrying ${report.failedZones.length} failed zones in 5 min...`);
         await new Promise(resolve => setTimeout(resolve, 5 * 60 * 1000));
         for (const zone of report.failedZones) {
           await seedZone(zone, nextYear, normalizedMonth);
           await new Promise(resolve => setTimeout(resolve, 500));
         }
       }

       // Alert hook point — will be wired in Phase 6
       console.log(`[CRON] Monthly seed complete`);
     });
   };
   ```

**Do NOT change these existing functions** (they work correctly as-is):
- `ALL_ZONES` array
- `getMonthData`
- `getTodayData`
- `getMostRecentCachedMonth`
- `isZoneSeeded`
- `PrayerCalendarRow` interface
- `MonthDayEntry` interface

**Verify:** `npx tsc --noEmit` passes.

---

### Phase 4: Update `prayerTimes.ts` Routes — Remove Firebase, Add On-Demand Fetch

**Commit message:** `refactor(backend): remove Firebase from prayer routes, add on-demand cache fetch`

**File:** `backend/src/routes/prayerTimes.ts` (EDIT existing file)

**What to change:**

1. **Replace all imports** at top of file:
   ```typescript
   import { Router, Request, Response } from 'express';
   import { getTodayData, fetchAndCacheToday, getMonthData, seedZone } from '../services/calendarService.js';
   ```
   Remove these old imports:
   - `import { db } from '../services/db.js';`
   - `import { getPrayerTimes, addPrayerTimes } from '../services/firebase.js';`
   - `import { fetchJakimPrayerTimes, getZoneFromCoordinates } from '../services/jakimService.js';`

2. **Remove** the `PrayerTimesQuery` and `RefreshPrayerTimesBody` interfaces.

3. **Rewrite GET `/today`** — use calendarService + on-demand fallback:
   ```typescript
   router.get('/today', async (req: Request, res: Response): Promise<void> => {
     try {
       const zone = req.query.zone as string;
       if (!zone) {
         res.status(400).json({ error: 'Zone parameter required' });
         return;
       }

       // Try cache first
       const cached = getTodayData(zone);
       if (cached) {
         res.json(cached);
         return;
       }

       // Cache miss — fetch from JAKIM on-demand
       const fresh = await fetchAndCacheToday(zone);
       if (fresh) {
         res.json(fresh);
         return;
       }

       res.status(503).json({
         error: 'Prayer times unavailable. JAKIM API may be down.',
       });
     } catch (error) {
       const msg = error instanceof Error ? error.message : String(error);
       console.error('[ROUTE] /today error:', msg);
       res.status(500).json({ error: msg });
     }
   });
   ```

4. **Rewrite GET `/`** (month endpoint) — remove Firebase, add on-demand seed:
   ```typescript
   router.get('/', async (req: Request, res: Response): Promise<void> => {
     try {
       const zone = req.query.zone as string;
       const year = parseInt(req.query.year as string) || new Date().getFullYear();
       const month = parseInt(req.query.month as string) || (new Date().getMonth() + 1);

       if (!zone) {
         res.status(400).json({ error: 'Zone parameter required' });
         return;
       }

       let data = getMonthData(zone, year, month);

       // If no cached data, try seeding this zone+month on demand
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
   ```

5. **Rewrite POST `/refresh`** — use calendarService.seedZone:
   ```typescript
   router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
     try {
       const { zone, year, month } = req.body;
       if (!zone) {
         res.status(400).json({ error: 'Zone required' });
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
   ```

**Do NOT:**
- Change route paths (`/today`, `/`, `/refresh`)
- Change response shape of `/today`
- Add new routes

**Verify:** `npx tsc --noEmit` passes.

---

### Phase 5: Update `index.ts` + Enhanced Health Endpoint

**Commit message:** `refactor(backend): remove Firebase init, enhance health endpoint with seed status`

**File:** `backend/src/index.ts` (EDIT existing file)

**What to change:**

1. **Remove Firebase import and call:**
   ```typescript
   // DELETE this import:
   import { initializeFirebase } from './services/firebase.js';
   // DELETE this call:
   initializeFirebase();
   ```

2. **Update calendarService import** to include `getLatestSeedReport`:
   ```typescript
   import { seedAllZonesIfEmpty, scheduleMonthlyRefresh, getLatestSeedReport } from './services/calendarService.js';
   ```

3. **Update health endpoint** to include last seed status:
   ```typescript
   app.get('/api/health', (_req: Request, res: Response): void => {
     const lastSeed = getLatestSeedReport();
     res.json({
       status: 'OK',
       timestamp: new Date().toISOString(),
       lastSeed: lastSeed ?? undefined,
     });
   });
   ```

4. **Remove** `void db;` line (line 32 — db is used via calendarService import chain).

5. **Keep everything else unchanged:** middleware, CORS, route mounting, error handler, listen.

**Verify:** `npx tsc --noEmit` passes. `npm run dev` starts. `curl http://localhost:3000/api/health` returns OK.

---

### Phase 6: Add Alert Service for Cron Notifications

**Commit message:** `feat(backend): add alertService for cron seed notifications`

**New file:** `backend/src/services/alertService.ts`

**What to implement:**

```typescript
import axios from 'axios';
import { SeedReport } from './calendarService.js';

const ALERT_WEBHOOK_URL = process.env.ALERT_WEBHOOK_URL;

export async function sendSeedAlert(report: SeedReport): Promise<void> {
  if (!ALERT_WEBHOOK_URL) {
    console.log('[ALERT] No ALERT_WEBHOOK_URL configured, skipping');
    return;
  }

  const status = report.zonesFailed === 0 ? 'SUCCESS' : 'PARTIAL FAILURE';
  const message = [
    `[WaktuSolat] Cron Seed ${status}`,
    `Trigger: ${report.trigger}`,
    `Zones: ${report.zonesSuccess}/${report.zonesTotal} OK`,
    report.zonesFailed > 0 ? `Failed: ${report.failedZones.join(', ')}` : '',
    `Started: ${report.startedAt}`,
    `Completed: ${report.completedAt}`,
  ].filter(Boolean).join('\n');

  try {
    if (ALERT_WEBHOOK_URL.includes('discord.com')) {
      await axios.post(ALERT_WEBHOOK_URL, { content: message }, { timeout: 10000 });
    } else if (ALERT_WEBHOOK_URL.includes('ntfy.sh')) {
      await axios.post(ALERT_WEBHOOK_URL, message, {
        headers: { Title: `WaktuSolat Seed ${status}` },
        timeout: 10000,
      });
    } else if (ALERT_WEBHOOK_URL.includes('api.telegram.org')) {
      await axios.post(ALERT_WEBHOOK_URL, { text: message }, { timeout: 10000 });
    } else {
      await axios.post(ALERT_WEBHOOK_URL, {
        text: message,
        title: `WaktuSolat Seed ${status}`,
      }, { timeout: 10000 });
    }
    console.log(`[ALERT] Sent: ${status}`);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[ALERT] Failed to send: ${msg}`);
  }
}
```

**Then edit `backend/src/services/calendarService.ts`** to wire in alerts:

1. Add import at top:
   ```typescript
   import { sendSeedAlert } from './alertService.js';
   ```

2. Update `seedAllZonesIfEmpty` — send alert after boot seed:
   ```typescript
   export async function seedAllZonesIfEmpty(): Promise<SeedReport | null> {
     const row = db.prepare('SELECT COUNT(*) as n FROM prayer_calendar').get() as { n: number };
     if (row.n === 0) {
       console.log('[SEED] DB empty, starting boot seed...');
       const now = new Date();
       const report = await seedAllZones(now.getFullYear(), now.getMonth() + 1, 'boot');
       await sendSeedAlert(report);
       return report;
     }
     console.log(`[SEED] DB has ${row.n} rows, skipping boot seed`);
     return null;
   }
   ```

3. Update `scheduleMonthlyRefresh` — send alert after cron completes:
   Add after the retry block (replace the `console.log('[CRON] Monthly seed complete')` line):
   ```typescript
   const finalReport = getLatestSeedReport();
   if (finalReport) {
     await sendSeedAlert(finalReport);
   }
   ```

4. **Add env var to both example files:**

   **`backend/.env.example`** — add line:
   ```env
   # Optional: webhook URL for cron seed alerts (Discord/Ntfy/Telegram/generic)
   ALERT_WEBHOOK_URL=
   ```

   **`.env.docker.example`** (root) — add line:
   ```env
   # Optional: webhook URL for cron seed alerts
   # Discord: https://discord.com/api/webhooks/YOUR_WEBHOOK
   # Ntfy: https://ntfy.sh/your-topic
   # Telegram: https://api.telegram.org/bot<token>/sendMessage?chat_id=<id>
   ALERT_WEBHOOK_URL=
   ```

**Do NOT:**
- Make alerts blocking — if webhook fails, just log and continue
- Require ALERT_WEBHOOK_URL — it's optional

**Verify:** `npx tsc --noEmit` passes. Backend starts without ALERT_WEBHOOK_URL set (no crash, log shows skip message).

---

### Phase 7: Clean Up Old Files

**Commit message:** `refactor(backend): remove dead jakimService functions and Firebase service`

**Files to change:**

1. **`backend/src/services/jakimService.ts`** — REWRITE to keep ONLY zone mapping:
   ```typescript
   // [minLat, maxLat, minLng, maxLng, zoneCode]
   const ZONE_BOUNDS: [number, number, number, number, string][] = [
     [2.90, 3.30, 101.55, 101.80, 'WLY01'],
     [5.18, 5.45, 115.10, 115.35, 'WLY02'],
     [6.10, 6.72, 99.95,  100.55, 'PRL01'],
     [5.50, 6.72, 100.00, 101.10, 'KDH01'],
     [5.00, 5.62, 100.10, 100.55, 'PNG01'],
     [3.68, 5.80, 100.20, 101.65, 'PRK02'],
     [2.68, 3.90, 100.95, 101.95, 'SGR01'],
     [2.38, 3.20, 101.65, 102.55, 'NGS01'],
     [1.98, 2.52, 101.85, 102.58, 'MLK01'],
     [1.18, 2.72, 102.35, 104.45, 'JHR02'],
     [2.55, 4.65, 101.45, 103.65, 'PHG02'],
     [3.78, 5.92, 102.45, 103.55, 'TRG01'],
     [4.55, 6.30, 101.45, 102.55, 'KTN01'],
     [3.95, 7.40, 114.95, 119.55, 'SBH05'],
     [0.78, 5.05, 109.45, 115.95, 'SWK08'],
   ];

   export const getZoneFromCoordinates = (latitude: number, longitude: number): string => {
     if (isNaN(latitude) || isNaN(longitude)) return 'WLY01';

     for (const [minLat, maxLat, minLng, maxLng, zone] of ZONE_BOUNDS) {
       if (latitude >= minLat && latitude <= maxLat && longitude >= minLng && longitude <= maxLng) {
         return zone;
       }
     }

     return 'WLY01';
   };
   ```

   **Remove everything else:**
   - `axios` import
   - `JAKIM_BASE_URL` constant
   - `MOCK_PRAYER_TIMES` constant
   - `JakimPrayerTimesResponse` interface
   - `FormattedPrayerTimes` interface
   - `DailyPrayerEntry` interface and export
   - `fetchJakimPrayerTimes` function
   - `formatPrayerTimes` function
   - `fetchJakimMonthlyCalendar` function

2. **`backend/src/services/firebase.ts`** — DELETE this entire file.

3. **Verify no dangling imports** — search all files in `backend/src/` for:
   - `firebase` — should appear nowhere
   - `fetchJakimPrayerTimes` — should appear nowhere
   - `fetchJakimMonthlyCalendar` — should appear nowhere
   - `formatPrayerTimes` — should appear nowhere
   - `DailyPrayerEntry` from jakimService — should appear nowhere
   - `JakimPrayerTimesResponse` — should appear nowhere

   If any remain, remove those imports.

**Verify:** `npx tsc --noEmit` passes. No import errors. `npm run dev` starts and health check returns OK.

---

### Phase 8: Remove Frontend JAKIM Fallback

**Commit message:** `fix(frontend): remove dead JAKIM URL fallback from prayerTimeService`

**File:** `frontend/src/services/prayerTimeService.ts` (EDIT existing file)

**What to change:**

1. Find the dead JAKIM URL constant and **delete it**:
   ```typescript
   // DELETE any line like:
   const JAKIM_URL = 'https://www.e-solat.gov.my/webuser/landing/do/getJsonSchedule';
   ```

2. Find any fallback logic that directly calls JAKIM API from the browser and **remove it**. The frontend should ONLY call the backend API. Pattern to look for:
   ```typescript
   // DELETE blocks like:
   try {
     // try backend first
     const response = await axios.get(backendUrl);
   } catch {
     // fallback to JAKIM directly  <-- DELETE THIS ENTIRE CATCH BLOCK
     const response = await axios.get(JAKIM_URL);
   }
   ```
   Replace with just the backend call — if it fails, throw/propagate the error.

3. Keep all backend API calls unchanged (`/api/prayer-times/today`, `/api/prayer-times`, etc.).

**Verify:** `npx tsc --noEmit` passes in frontend directory. No references to `e-solat.gov.my` remain in frontend code.

---

## Environment Variables Summary

After all phases, the backend uses:

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `PORT` | No | `3000` | Express server port |
| `DB_PATH` | No | `./data/waktusolat.db` | SQLite file path |
| `ALLOWED_ORIGINS` | No | `*` | CORS origins (comma-separated) |
| `ALERT_WEBHOOK_URL` | No | (none, alerts skipped) | Webhook URL for seed alerts |

For Docker, also add `ALERT_WEBHOOK_URL` to:
- `docker-compose.yml` backend environment section
- GitHub Secrets (if using CI/CD alerts)

---

## Testing Checklist (Run After Each Phase)

```bash
# Type check
cd backend && npx tsc --noEmit

# Start backend
npm run dev

# Health check
curl http://localhost:3000/api/health
# Expected: { "status": "OK", "timestamp": "...", "lastSeed": { ... } }

# Today endpoint (after seed completes — may take ~30s on boot)
curl "http://localhost:3000/api/prayer-times/today?zone=WLY01"
# Expected: { "zone": "WLY01", "date": "2026-05-10", "imsak": "05:49", ... }

# Month endpoint
curl "http://localhost:3000/api/prayer-times?zone=WLY01&year=2026&month=5"
# Expected: { "zone": "WLY01", "year": 2026, "month": 5, "days": [...] }

# Seed log in health
curl http://localhost:3000/api/health
# Check lastSeed.zonesSuccess > 0
```

---

## Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| JAKIM rate limits unknown | 500ms delay between zone seeds |
| JAKIM returns 429 | Catch error, mark zone as failed, retry later |
| JAKIM response format changes | Strict validation on response — log + skip bad entries |
| JAKIM downtime | SQLite cache = app works after initial seed |
| Boot seed slow (54 zones x 500ms = ~27s) | Acceptable. Health check responds immediately, seed runs async |
| Time zone issues | JAKIM returns Malaysia time (MYT/UTC+8). Store as-is |
| Alert webhook fails | Non-blocking — log error, continue normally |
