# CLAUDE.md

Guidance for Claude Code (claude.ai/code) working in this repo.

## Commands

### Backend (Node.js/Express)
```bash
cd backend
npm run dev        # tsx watch (hot reload)
npm run dev:simple # tsx single run
npm run build      # tsc compile to dist/
npm start          # run compiled dist/index.js
npm test           # jest
```

### Frontend (React Native/Expo)
```bash
cd frontend
npm start          # Expo dev server
npm run android    # run on Android device/emulator
npm run build:android  # EAS cloud build
```

## Environment Setup

**Backend** — copy `backend/.env.example` → `backend/.env`:
- `FIREBASE_PROJECT_ID`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL` — missing = backend use in-memory mock Firestore (safe for dev)
- `ALLOWED_ORIGINS` — comma-separated CORS origins

**Frontend** — copy `frontend/.env.example` → `frontend/.env`:
- `EXPO_PUBLIC_API_URL` — backend URL (default `http://localhost:3000`)

## Architecture

### Overview
Monorepo, two apps. Backend proxies Malaysian gov prayer time API (JAKIM e-Solat), caches in Firestore. Frontend: Expo React Native + client-side AsyncStorage cache.

### Request Flow
```
Frontend (Expo RN)
  → AsyncStorage cache (24h TTL, keyed by location name)
  → GET /api/prayer-times?lat&lng&location
      → Firestore cache (keyed by location)
      → JAKIM e-Solat API (POST to e-solat.gov.my)
```

### Backend (`backend/src/`)
- `index.js` — Express app, CORS, Firebase init, route mounting
- `routes/prayerTimes.js` — GET fetch (cache-first) + POST `/refresh`
- `routes/location.js` — POST `/reverse-geocode` (placeholder)
- `services/jakimService.js` — JAKIM API client + zone/coordinate mapping
- `services/firebase.js` — Firebase Admin init + in-memory mock fallback

### Frontend (`frontend/src/`)
- `App.js` — NavigationContainer + bottom tabs (PrayerTimes, Settings)
- `screens/PrayerTimesScreen.js` — location permission → API health check → fetch → animated card list (MD3 palette, light/dark theme)
- `screens/SettingsScreen.js` — AsyncStorage-persisted toggles
- `services/prayerTimeService.js` — axios client + AsyncStorage cache (24h TTL)
- `services/locationService.js` — expo-location wrapper + Expo reverse geocode + cache

### Known Incomplete Areas
- `getZoneFromCoordinates` in `jakimService.js` always returns `'WP'` (KL) — geospatial zone lookup not implemented
- `routes/location.js` reverse-geocode returns raw coord string (placeholder)
- `SettingsScreen.js` Clear Cache button has no `onPress` handler
- Backend `package.json` `dev` script references `.ts` but source files are `.js`
- No tests despite jest configured in both workspaces