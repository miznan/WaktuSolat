# Backend JAKIM API Redesign — Progress Tracker

**Plan:** `plans/backend-jakim-api-redesign.md`
**Branch:** `release/v2.0.0`
**Worktree:** `.claude/worktrees/happy-dubinsky-4913ce`

## Phases

- [x] **Phase 1** — Create `backend/src/services/jakimClient.ts` (correct JAKIM URL, response parser)
  - Commit: `feat(backend): add jakimClient with correct e-Solat API endpoint`
- [x] **Phase 2** — Add `seed_log` table + prepared statements to `backend/src/services/db.ts`
  - Commit: `feat(backend): add seed_log table for cron tracking`
- [x] **Phase 3** — Migrate `backend/src/services/calendarService.ts` to jakimClient + seed tracking
  - Replace `fetchJakimMonthlyCalendar` import with `fetchMonth`/`fetchToday` from jakimClient
  - Add `SeedReport` interface, update `TodayEntry` source union
  - Rewrite `seedZone` → returns `boolean`, uses `fetchMonth`
  - Rewrite `seedAllZones` → returns `SeedReport`, adds 500ms rate limit + seed_log tracking
  - Update `seedAllZonesIfEmpty` → passes trigger, returns `SeedReport | null`
  - Add `fetchAndCacheToday` (on-demand fetch for cache miss)
  - Add `getLatestSeedReport` (for health endpoint)
  - Update `scheduleMonthlyRefresh` → adds retry for failed zones
  - Commit: `feat(backend): migrate calendarService to jakimClient with seed tracking`
- [x] **Phase 4** — Rewrite `backend/src/routes/prayerTimes.ts` (remove Firebase, add on-demand fetch)
  - Remove all Firebase + old jakimService imports
  - Rewrite `/today` → cache hit via `getTodayData`, miss via `fetchAndCacheToday`, 503 if both fail
  - Rewrite `/` (month) → `getMonthData` then `seedZone` on-demand if null
  - Rewrite `/refresh` → `seedZone(zone, year, month)`, returns `{ ok, zone, year, month }`
  - Commit: `refactor(backend): remove Firebase from prayer routes, add on-demand cache fetch`
- [x] **Phase 5** — Update `backend/src/index.ts` (remove Firebase init, enhance health endpoint)
  - Remove `initializeFirebase()` import + call
  - Import `getLatestSeedReport` from calendarService
  - Health endpoint returns `lastSeed` from `getLatestSeedReport()`
  - Remove `void db;` line
  - Commit: `refactor(backend): remove Firebase init, enhance health endpoint with seed status`
- [x] **Phase 6** — Create `backend/src/services/alertService.ts` + wire into calendarService
  - New file: `sendSeedAlert(report)` — Discord/Ntfy/Telegram/generic webhook
  - Wire into `seedAllZonesIfEmpty` and `scheduleMonthlyRefresh`
  - Add `ALERT_WEBHOOK_URL=` to `backend/.env.example` and `.env.docker.example`
  - Commit: `feat(backend): add alertService for cron seed notifications`
- [x] **Phase 7** — Clean up dead code
  - Strip `backend/src/services/jakimService.ts` to ONLY `getZoneFromCoordinates` + `ZONE_BOUNDS`
  - Delete `backend/src/services/firebase.ts`
  - Commit: `refactor(backend): remove dead jakimService functions and Firebase service`
- [x] **Phase 8** — Remove dead JAKIM URL from frontend
  - Edit `frontend/src/services/prayerTimeService.ts`
  - Delete dead JAKIM URL constant + browser-side fallback catch block
  - Commit: `fix(frontend): remove dead JAKIM URL fallback from prayerTimeService`

## After All Phases

```bash
cd backend && npx tsc --noEmit
npm run dev
curl http://localhost:3000/api/health
curl "http://localhost:3000/api/prayer-times/today?zone=WLY01"
curl "http://localhost:3000/api/prayer-times?zone=WLY01&year=2026&month=5"
```

## Key Context

- node_modules junction: worktree `backend/node_modules` → main repo `backend/node_modules`
- JAKIM URL: `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat`
- Status check: `status === "OK!"` (not "success")
- Time strip: `"05:49:00"` → `"05:49"`
- Date parse: `"10-May-2026"` → `{ year: 2026, month: 5, day: 10 }`
