# CLAUDE.md

Guidance for Claude Code (claude.ai/code) working in this repo.

## Current State (as of May 2026)

All frontend phases ✅ complete and deployed (main branch, PRs #15–19 merged):
- Light/dark theme with system-preference detection + toggle
- Day tabs (yesterday → +3 days), correct row past/active/future status
- Zone picker — chip + modal (React portal, fixed dark-mode bg), 54 JAKIM zones, localStorage-persisted
- Geist Sans body font
- **Desktop dashboard layout** — left sidebar (nav + Day Arc + Hijri info, w-96) + center prayer view + right calendar
- Left sidebar: SunArcCard + HijriInfoCard (Arabic month names, Hijri dates on events), Auto Location toggle
- Right sidebar: 5-column calendar (Fajr/Dhuhr/Asr/Maghrib/Isha), past rows faded, future rows bold
- **EN / Bahasa Melayu localisation** — all labels, prayer names, events via `lib/i18n.ts` + `LocaleProvider`
- **Auto Location toggle** — shared React Context (`lib/location.tsx`); GPS fires only on explicit toggle; `isSecureContext` guard with clear HTTPS message for browser HTTP use
- No-scroll dashboard: `h-screen overflow-hidden` body, columns scroll independently
- Backend location route wired to `getZoneFromCoordinates`

**Remaining:** APK compile on local machine (Android SDK + JDK 17 required).

## Commands

### Backend (Node.js/Express, TypeScript, ESM)
```bash
cd backend
npm run dev        # tsx watch (hot reload)
npm run build      # tsc compile to dist/
npm start          # run compiled dist/index.js
npm test           # vitest (once wired up)
```

### Frontend (Next.js 16 / Capacitor)
```bash
cd frontend
npm run dev          # next dev (port 3001)
npm run build        # static export → out/
npx cap sync android # sync to Android project
npx cap open android # open in Android Studio (needs local Android SDK)
```

### Docker
```bash
docker compose up -d --build
```

## Environment Setup

**Backend** — copy `backend/.env.example` → `backend/.env`:
- `DB_PATH` — SQLite file path (default `./data/waktusolat.db`)
- `ALLOWED_ORIGINS` — comma-separated CORS origins; include `capacitor://localhost` for APK
- `PORT` — default 3000
- `ALERT_WEBHOOK_URL` — optional webhook for cron seed alerts

**Frontend** — `.env.local` (dev) / `.env.production`:
- `NEXT_PUBLIC_API_URL` — backend URL (`http://localhost:3000` dev, LAN IP for APK build)

## Architecture

### Overview
Monorepo. Backend Express+TS proxies JAKIM e-Solat API, caches in SQLite
(`prayer_calendar` table), seeds all 54 zones on boot, monthly cron refresh.
Frontend Next.js static-exported, wrapped to Android via Capacitor v8.
Zone code is the sole cache key — never lat/lng.

### Request Flow
```
Frontend (Next.js / Capacitor)
  → localStorage cache (TTL: today 6h, month 24h, zone 7d)
  → GET /api/prayer-times/today?zone=SGR01          (dayOffset=0)
  → GET /api/prayer-times?zone=SGR01&year=&month=   (dayOffset≠0, month cached)
      → SQLite cache (prayer_calendar)
      → JAKIM e-Solat API on miss
```

### Backend (`backend/src/`)
| File | Purpose |
|---|---|
| `index.ts` | Express app, CORS, route mounting, boot seed + monthly cron |
| `routes/prayerTimes.ts` | `/today`, `/`, `/refresh` |
| `routes/location.ts` | `/resolve-zone` — real bounding-box lookup via `getZoneFromCoordinates` |
| `services/jakimClient.ts` | JAKIM e-Solat API client, response parser, ZONE_META |
| `services/jakimService.ts` | `getZoneFromCoordinates` (15-zone bounding boxes) + `ZONE_META` export |
| `services/calendarService.ts` | SQLite seed, monthly cron, `ALL_ZONES` (54 zones) |
| `services/db.ts` | better-sqlite3 init, schema, prepared statements, `seed_log` table |
| `services/alertService.ts` | Webhook alerts on cron seed completion |

### Frontend (`frontend/src/`)
| Path | Purpose |
|---|---|
| `app/layout.tsx` | Geist font, no-flash theme script, TopNav + Shell + BottomNav |
| `app/page.tsx` | Home — two-column desktop grid; left: prayer view, right: month sidebar |
| `app/globals.css` | Tailwind v4 `@theme` tokens; `:root` = light, `html.dark` = dark overrides |
| `app/settings/page.tsx` | Appearance (light/dark), Location (zone reset + GPS detect), Cache clear |
| `components/Shell.tsx` | Responsive container (`max-w-md` → `max-w-6xl`) |
| `components/LocationHeader.tsx` | Location name + ZonePicker chip + ThemeToggle |
| `components/ZonePicker.tsx` | Chip trigger → modal with 14 states × zones, saves to localStorage |
| `components/TopNav.tsx` | Horizontal nav — desktop only (`lg:flex`) |
| `components/BottomNav.tsx` | Fixed bottom nav — mobile/tablet only (`lg:hidden`) |
| `components/DayTabs.tsx` | Yesterday → +3 days offset selector |
| `components/NextPrayerHero.tsx` | Live countdown card — today only (hidden when dayOffset≠0) |
| `components/PrayerList.tsx` | 7-row prayer list; row status driven by `dayOffset` |
| `components/ThemeToggle.tsx` | Sun/moon icon button; calls `useTheme().toggle()` |
| `components/DateStrip.tsx` | Gregorian + Hijri date for selected day |
| `hooks/usePrayerTimes.ts` | Fetches today (`fetchTodayTimes`) or month slice (`fetchMonthTimes`) by `dayOffset` |
| `hooks/usePrayerMonth.ts` | Fetches current month for desktop sidebar calendar |
| `hooks/useLocation.ts` | localStorage-first zone; `setZone()`, `resetZone()`, `detectLocation()` (GPS optional) |
| `lib/theme.ts` | `getTheme()`, `setTheme()`, `useTheme()` hook |
| `lib/zones.ts` | `ZONES_BY_STATE` — all 54 JAKIM zones grouped by 14 Malaysian states |
| `lib/cache.ts` | localStorage cache helper, TTL constants |
| `lib/nextPrayer.ts` | `computeNextPrayer()`, `formatCountdown()`, `progressPercent()` |
| `lib/hijri.ts` | Hijri + Gregorian date formatters |
| `services/prayerTimeService.ts` | `fetchTodayTimes`, `fetchMonthTimes`, `checkApiHealth` |
| `services/locationService.ts` | `getCurrentLocation()` (Capacitor GPS), `resolveZone()` (backend call) |
| `capacitor.config.ts` | appId `com.waktusolat.app`, webDir `out`, androidScheme `https` |

### API Contract (locked)
```
GET  /api/health                                              → { status, timestamp, lastSeed }
POST /api/location/resolve-zone   { lat, lng }                → { zone, state, location }
GET  /api/prayer-times/today      ?zone=SGR01                 → { zone, date, imsak…, source }
GET  /api/prayer-times            ?zone=SGR01&year=&month=    → { zone, year, month, days[] }
POST /api/prayer-times/refresh    { zone, year, month }       → { ok }
```

## Testing Architecture

**Not yet wired up** — to be added. Stack decision:

### Unit + Component tests → **Vitest + React Testing Library**
Install: `cd frontend && npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event`

High-value targets (pure functions, no network):
- `lib/nextPrayer.ts` — `computeNextPrayer`, `formatCountdown`, `progressPercent`
- `lib/zones.ts` — `findZoneEntry`, all 54 zones present, no duplicate zone codes
- `backend/src/services/jakimService.ts` — `getZoneFromCoordinates` bounding boxes

Component targets:
- `PrayerList` with `dayOffset` -1/0/+1 → correct past/active/future row status
- `ZonePicker` — open modal, pick state, pick zone, confirm callback fires with correct ZoneResolution

### E2E / Regression → **Playwright**
Install: `cd frontend && npm i -D @playwright/test && npx playwright install chromium`

Golden path tests:
- Load `/` → 7 prayer rows render → zone chip shows WLY01
- Click Tomorrow tab → all rows `future` status, DateStrip shows tomorrow
- Click zone chip → modal opens → pick Selangor → SGR01 → times reload → localStorage updated
- Click theme toggle → `html.dark` added/removed → persists on page reload

Config file: `frontend/playwright.config.ts`, tests in `frontend/e2e/`.
Run: `npx playwright test`

### What to skip
- Snapshot tests (break on every style change)
- Mocking the backend API (integration against real SQLite is more useful)

## Deployment Workflow

When any meaningful code change is committed and pushed:
1. Check whether the previous PR for that branch has already been merged (`mcp__github__pull_request_read` with `method: get`).
2. If merged → create a **new PR** for the remaining commits.
3. If still open → the existing PR already includes the new commits (GitHub tracks the branch, not a snapshot).
4. Always ask the user before creating the PR: "Ready to merge to main? I can create a PR now."

Never push directly to `main`. Always go through a PR.

## Coding Rules
- ESM imports with `.js` extension in backend (`"type": "module"`)
- No `any` types
- No `console.log` in production frontend code
- Tailwind v4 — config via `@theme` in `globals.css`, no `tailwind.config.ts`
- Zone code is sole cache key — never lat/lng
- Light mode is default (`:root`); dark overrides in `html.dark`
- `usePrayerTimes(zone, dayOffset)` — always pass dayOffset, even if 0

## APK Build (Phase 5)

**Environment:**
- NAS LAN IP: `192.168.0.16`
- Backend port: `3000`, Frontend (web) port: `8080`
- JDK 17 ✅ installed on local machine
- Android SDK ✅ installed on local machine (`ANDROID_HOME` must be exported)

**env files:**
- `frontend/.env.production` → `NEXT_PUBLIC_API_URL=http://192.168.0.16:3000`
- `backend/.env` (production) → `ALLOWED_ORIGINS=http://192.168.0.16:8080,capacitor://localhost`
- Docker `.env` at repo root → `NEXT_PUBLIC_API_URL`, `ALLOWED_ORIGINS`, `DB_VOLUME_PATH`

**Steps (run on local machine with Android SDK):**
```bash
cd frontend
npx cap add android                         # one-time: generates android/
npm run build:android                       # next build && cap sync android
# network_security_config.xml already created at:
#   frontend/android/app/src/main/res/xml/network_security_config.xml
# add frontend/assets/icon.png (1024×1024) then:
npx @capacitor/assets generate
cd android && ./gradlew assembleDebug
# APK → android/app/build/outputs/apk/debug/app-debug.apk
```
Debug-signed APK is sufficient for personal sideloading (enable "Install unknown apps" once).

**Web deployment (TrueNAS Docker):**
nginx does NOT proxy `/api` — browser calls backend directly. Must set:
```
NEXT_PUBLIC_API_URL=http://192.168.0.16:3000
ALLOWED_ORIGINS=http://192.168.0.16:8080,capacitor://localhost
```
in the `.env` file on TrueNAS before `docker compose up`.

## Known Incomplete Areas
- APK not yet compiled — `frontend/android/` is committed; run `./gradlew assembleDebug` locally with Android SDK
- No tests wired up (Vitest + Playwright stack chosen, not installed)
- GPS auto-detect (`detectLocation`) works but requires Capacitor Geolocation plugin on native; browser fallback untested
