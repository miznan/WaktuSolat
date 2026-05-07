# CLAUDE.md

Guidance for Claude Code (claude.ai/code) working in this repo.

## Active Plan

**Current:** `plans/ui-redesign-manual-geolocation.md` — UI rewrite to match `plans/UI sample/design-sample.html` (dark luxury mono + gold) + manual geolocation button (default WLY01, no auto-prompt). 11 phases, theme-first then geolocation. Read plan for full phase breakdown.

**Previous:** `plans/frontend-rewrite-nextjs-capacitor.md` — Next.js 16 + Tailwind v4 + Capacitor scaffold (Steps 0–8 ✅). Backend migrated from Firebase → SQLite (better-sqlite3). Old Expo `frontend/` deleted. Android SDK required for Step 7 verification (`npx cap open android`).

## Commands

### Backend (Node.js/Express, TypeScript, ESM)
```bash
cd backend
npm run dev        # tsx watch (hot reload)
npm run dev:simple # tsx single run
npm run build      # tsc compile to dist/
npm start          # run compiled dist/index.js
npm test           # jest
```

### Frontend (Next.js / Capacitor)
```bash
cd frontend
npm run dev          # next dev (port 3001)
npm run build        # static export to out/
npx cap sync android # sync to Android project
npx cap open android # open in Android Studio
```

### Docker (planned, Step 0/1)
```bash
docker compose up -d --build
```

## Environment Setup

**Backend** — copy `backend/.env.example` → `backend/.env`:
- `DB_PATH` — SQLite file path (default `./data/waktusolat.db`)
- `ALLOWED_ORIGINS` — comma-separated CORS origins
- `PORT` — default 3000

**Frontend (`frontend/`)** — `.env.local` / `.env.production`:
- `NEXT_PUBLIC_API_URL` — backend URL (`http://localhost:3000` dev, LAN IP in prod)

## Architecture

### Overview
Monorepo. Backend Express+TS proxies JAKIM e-Solat API, caches in SQLite (`prayer_calendar` table), seeds all zones on boot, monthly cron refresh. Frontend Next.js static-exported, wrapped to Android via Capacitor v6. Zone code is sole cache key — never lat/lng.

### Request Flow
```
Frontend (Next.js / Capacitor)
  → localStorage cache (TTL: today 6h, month 24h, zone 7d)
  → GET /api/prayer-times/today?zone=SGR01
      → SQLite cache (prayer_calendar)
      → JAKIM e-Solat API on miss
```

### Backend (`backend/src/`)
- `index.ts` — Express app, CORS, route mounting, calls `seedAllZonesIfEmpty()` + `scheduleMonthlyRefresh()` on boot
- `routes/prayerTimes.ts` — `/today`, `/`, `/refresh`
- `routes/location.ts` — `/resolve-zone` (stub returning WLY01 until real geo lookup lands)
- `services/jakimService.ts` — JAKIM API client + zone mapping
- `services/calendarService.ts` — SQLite seed + monthly refresh cron
- `services/db.ts` — better-sqlite3 init, schema, prepared statements
- `services/firebase.ts` — **DEPRECATED**, do not extend; SQLite is source of truth

### Frontend (`frontend/src/`)
- `app/layout.tsx`, `app/page.tsx`, `app/globals.css` — Next.js App Router with theme script, Tailwind v4 @theme config
- `lib/cache.ts` — localStorage cache helper with TTL constants (6h today, 24h month, 7d zone)
- `lib/cn.ts` — `clsx` + `tailwind-merge` for class merging
- `lib/theme.ts` — dark mode toggle with localStorage persistence
- `types/index.ts` — `DayPrayerTimes`, `TodayResponse`, `MonthResponse`, `ZoneResolution`, `LocationCoords`, `PrayerName`
- `services/apiClient.ts`, `prayerTimeService.ts`, `locationService.ts` — Capacitor + axios integration
- `components/PrayerCard.tsx`, `LocationHeader.tsx`, `LoadingSpinner.tsx`, `ErrorBanner.tsx`, `BottomNav.tsx`
- `hooks/useLocation.ts`, `usePrayerTimes.ts` — custom hooks for geolocation + prayer times
- `app/settings/page.tsx` — dark mode toggle + cache clear button
- `capacitor.config.ts` — Capacitor config for Android wrap
- `android/` — generated Capacitor Android platform (geolocation plugin + manifest permissions)

### API Contract (locked)
```
GET  /api/health                                              → { status, timestamp }
POST /api/location/resolve-zone   { lat, lng }                → { zone, state, location }
GET  /api/prayer-times/today      ?zone=SGR01                 → { zone, date, imsak…, source }
GET  /api/prayer-times            ?zone=SGR01&year=&month=    → { zone, year, month, days[] }
POST /api/prayer-times/refresh    { zone, year, month }       → { ok }
POST /api/admin/seed-calendar     { year, month }             → { ok, seeded }
```

## Coding Rules (frontend rewrite)
- ESM imports with `.js` extension (project is `"type": "module"`)
- No `any` types
- No `console.log` in production frontend code
- Tailwind v4 — config via `@theme` in `globals.css`, no `tailwind.config.ts`
- Zone code is sole cache key — never lat/lng

## File Ownership (avoid conflicts)

To prevent overwrites when multiple agents/teammates work in parallel, each owner has exclusive **write** access to their globs. Read across is fine; **writes outside your zone require explicit handoff**.

> Note: this repo's actual layout is `backend/src/` and `frontend-web/src/`, not `/src/api/` or `/src/frontend/`. The ownership map below adapts the requested taxonomy to the real paths.

| Agent / Owner | Owns (write) | Notes |
|---|---|---|
| **Frontend agent** | `frontend-web/src/**`, `frontend-web/public/**`, `frontend-web/*.config.*`, `frontend-web/*.css`, `frontend/**` (legacy until deletion) | UI, hooks, components, pages, Tailwind theme, Capacitor wrap |
| **Backend agent** | `backend/src/index.ts`, `backend/src/routes/**`, `backend/src/services/jakimService.ts`, `backend/src/services/calendarService.ts` (logic only), `backend/tsconfig.json` | Express routes, JAKIM client, cron, controllers |
| **Database agent** | `backend/src/services/db.ts`, `backend/src/services/calendarService.ts` (schema/seed only), `data/**`, future `migrations/**` / `prisma/**` | Schema, seeds, prepared statements, SQLite file |
| **Tester agent** | `backend/src/**/*.test.ts`, `frontend-web/src/**/*.test.{ts,tsx}`, future `tests/**`, `e2e/**`, `__mocks__/**`, `jest.config.*`, `playwright.config.*` | Unit, integration, E2E only |
| **DevOps agent** | `Dockerfile`, `backend/Dockerfile`, `frontend-web/Dockerfile`, `frontend-web/nginx.conf`, `docker-compose.yml`, `.github/workflows/**`, `.dockerignore`, `.gitignore` | Containers, CI/CD |
| **Docs agent** | `README.md`, `docs/**`, `plans/**`, `CLAUDE.md` (this file), root `*.md` | All markdown |
| **Shared (lock required)** | `package.json`, `package-lock.json`, `backend/package.json`, `frontend-web/package.json`, `.env.example` files | Coordinate before edit; one writer at a time |

### Conflict rules
1. **Single writer per file.** If a file sits in another owner's zone and you need a change, request handoff in chat before editing.
2. **Schema changes are backend-blocking.** Database agent ships `db.ts` migration first → backend agent updates routes/services → frontend agent updates types last.
3. **Type contracts** in `frontend-web/src/types/index.ts` mirror backend response shapes. Backend agent owns shape changes, frontend agent owns the mirror update.
4. **Cross-cutting refactors** (rename, move): pause, post intent, get ack from affected owners.
5. **Lockfiles** (`package-lock.json`): only the agent installing the dep edits; commit separately from feature work.
6. **Generated files** (`dist/`, `out/`, `.next/`, `node_modules/`, `*.tsbuildinfo`): never hand-edit, never commit.
7. **Default on ambiguity:** if a file matches no glob, ask before writing — prefer the closest matching owner.

## Known Incomplete Areas
- `getZoneFromCoordinates` returns hardcoded `'WP'`/`WLY01` — real geospatial lookup pending
- `routes/location.ts` `/resolve-zone` is a stub
- `frontend-web/` missing services, components, hooks, settings page, Capacitor config (Steps 3–7)
- No Dockerfiles or `docker-compose.yml` yet (Step 0.2 / 1.7)
- Backend has stale `.js` files alongside `.ts` — delete in Step 8.5
- Old Expo `frontend/` still in tree — delete in Step 8.2
- No tests despite jest configured (target ≥80% coverage per global rules)
