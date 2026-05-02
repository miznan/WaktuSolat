# Plan: Frontend Rewrite — Next.js + Tailwind + Capacitor

**Objective:** Replace broken React Native/Expo frontend with Next.js web app. Wrap as Android via Capacitor. Backend already containerizable via Docker.
**Date revised:** 2026-05-01
**Status:** IN PROGRESS — Step 0 partial, Step 1 partial. Steps 2–8 pending.

---

## How to use this plan (Haiku model instructions)

Each step is **atomic**: one or two files, exact commands, explicit verify. Do not skip steps. Do not improvise architecture. Do not add extra features.

**Per step:**
1. Read every file listed in `Read first`.
2. Run `Pre-check` command. If it shows step already done → mark `[x]` in this file → skip to next step.
3. Execute `Tasks` in order. Use exact code shown. Use exact filenames.
4. Run `Verify` command. If output matches expected → mark step `[x]` done.
5. If verify fails → STOP. Report error verbatim. Do not continue.

**Conventions:**
- All paths relative to repo root `D:\alldata\Github\WaktuSolat`.
- LAN IP placeholder `192.168.0.15` → user must replace with real PC LAN IP.
- All TS files use ESM imports with `.js` extension (project is `"type": "module"`).
- No `console.log` in frontend production code.
- No `any` types.

---

## Tech stack (locked)

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | Next.js 16 (App Router) | Already scaffolded |
| Styling | Tailwind CSS v4 | Already installed. Config via `@theme` in CSS — no `tailwind.config.ts` |
| React | 19 | Already scaffolded |
| HTTP | axios | To install |
| Icons | lucide-react | To install |
| Class merge | clsx + tailwind-merge | To install |
| Location | @capacitor/geolocation | To install |
| Android wrap | Capacitor v6 | Step 7 |
| Backend DB | better-sqlite3 | Already installed |
| Cron | node-cron | Already installed |

---

## Current State (verify before starting)

Run these checks before Step 0:

```bash
ls backend/src/services        # expect: db.ts calendarService.ts jakimService.ts firebase.ts
ls frontend-web/src/app        # expect: layout.tsx page.tsx globals.css favicon.ico
cat frontend-web/package.json  # confirm next 16, tailwindcss 4
ls data 2>/dev/null            # may or may not exist
```

---

## Step 0 — Backend Docker + final wiring

**Goal:** Containerize backend. Confirm SQLite seeding works in Docker.

**Read first:**
- `backend/src/index.ts`
- `backend/src/services/calendarService.ts`
- `backend/src/services/db.ts`
- `backend/.env.example` (if exists)

**Pre-check:** `ls backend/Dockerfile docker-compose.yml 2>/dev/null` — if both exist, skip task creation, jump to Verify.

### Task 0.1 — Add `data/.gitkeep`
```bash
mkdir -p data && touch data/.gitkeep
```
Append to `.gitignore` (root):
```
data/*.db
data/*.db-journal
android/
out/
.env.local
.env.production
```

### Task 0.2 — Create `backend/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci
COPY src ./src
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

### Task 0.3 — Create `docker-compose.yml` (repo root)
```yaml
services:
  backend:
    build: ./backend
    container_name: waktusolat-backend
    ports:
      - "3000:3000"
    environment:
      - PORT=3000
      - ALLOWED_ORIGINS=http://localhost:3001,http://localhost,http://192.168.0.15,http://192.168.0.15:80,capacitor://localhost
      - DB_PATH=/app/data/waktusolat.db
    volumes:
      - ./data:/app/data
    restart: unless-stopped

  frontend:
    build:
      context: ./frontend-web
      dockerfile: Dockerfile
    container_name: waktusolat-frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped
```

> Frontend build will fail until Step 1 adds `frontend-web/Dockerfile`. That's expected — only build backend service for now.

### Task 0.4 — Update `backend/.env.example`
Add lines (preserve existing):
```
DB_PATH=./data/waktusolat.db
ALLOWED_ORIGINS=http://localhost:3001,http://localhost
```

### Task 0.5 — Confirm startup seeding in `index.ts`
Open `backend/src/index.ts`. After `void db;` line, ensure call to `seedAllZonesIfEmpty()` exists. If not, add:
```typescript
import { seedAllZonesIfEmpty, scheduleMonthlyRefresh } from './services/calendarService.js';
// ...after db init:
await seedAllZonesIfEmpty();
scheduleMonthlyRefresh();
```
If `seedAllZonesIfEmpty` not exported by `calendarService.ts`, add it:
```typescript
export async function seedAllZonesIfEmpty(): Promise<void> {
  const row = db.prepare('SELECT COUNT(*) as n FROM prayer_calendar').get() as { n: number };
  if (row.n === 0) {
    const now = new Date();
    await seedAllZones(now.getFullYear(), now.getMonth() + 1);
  }
}
```

**Verify:**
```bash
cd backend && npm run build           # expect: success, dist/ created
cd .. && docker compose build backend # expect: success
docker compose up -d backend
sleep 5
curl http://localhost:3000/api/health # expect: {"status":"OK",...}
curl "http://localhost:3000/api/prayer-times/today?zone=SGR01" # expect: prayer time JSON
docker compose logs backend | grep -i seed # expect: seeding logs
```

If ✅ → mark `[x] Step 0`.

---

## Step 1 — Finish Next.js scaffold

**Goal:** Add deps, config, env, Dockerfile to existing `frontend-web/`.

**Read first:**
- `frontend-web/package.json`
- `frontend-web/next.config.ts`
- `frontend-web/src/app/globals.css`

**Pre-check:**
```bash
cd frontend-web && npm ls axios lucide-react @capacitor/core 2>/dev/null
```
If all three present → skip Task 1.1.

### Task 1.1 — Install deps
```bash
cd frontend-web
npm install axios lucide-react clsx tailwind-merge
npm install @capacitor/core @capacitor/geolocation
```

### Task 1.2 — Update `frontend-web/package.json` scripts
Change `dev` script:
```json
"dev": "next dev -p 3001"
```

### Task 1.3 — Update `frontend-web/next.config.ts`
Replace contents:
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
```

### Task 1.4 — Create `frontend-web/.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### Task 1.5 — Create `frontend-web/.env.production`
```
NEXT_PUBLIC_API_URL=http://192.168.0.15:3000
```

### Task 1.6 — Configure Tailwind v4 theme in `frontend-web/src/app/globals.css`
Replace whole file with:
```css
@import "tailwindcss";

@theme {
  --color-prayer-imsak: #6B5B95;
  --color-prayer-fajr: #FF6B6B;
  --color-prayer-syuruk: #F4A261;
  --color-prayer-dhuhr: #FFD93D;
  --color-prayer-asr: #6BCB77;
  --color-prayer-maghrib: #FF9F1C;
  --color-prayer-isha: #264653;

  --color-prayer-imsak-dark: #C8B6FF;
  --color-prayer-fajr-dark: #FF9797;
  --color-prayer-syuruk-dark: #FFB87A;
  --color-prayer-dhuhr-dark: #FFDD57;
  --color-prayer-asr-dark: #81C995;
  --color-prayer-maghrib-dark: #FFB84D;
  --color-prayer-isha-dark: #90E0EF;

  --animate-slide-in: slide-in 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

@custom-variant dark (&:where(.dark, .dark *));

@keyframes slide-in {
  from { opacity: 0; transform: translateX(-16px); }
  to   { opacity: 1; transform: translateX(0); }
}

html, body { height: 100%; }
body { @apply bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-50; }
```

### Task 1.7 — Create `frontend-web/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/out /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

### Task 1.8 — Create `frontend-web/nginx.conf`
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;
    location / {
        try_files $uri $uri.html $uri/ /index.html;
    }
}
```

**Verify:**
```bash
cd frontend-web && npm run dev  # expect: ready on http://localhost:3001
# Open browser → see Next.js default page → no console errors → kill server
npm run build                    # expect: success, out/ generated
ls out/index.html                # expect: file exists
```

If ✅ → mark `[x] Step 1`.

---

## Step 2 — Types + cache util

**Goal:** Shared TS types + localStorage cache helper.

**Read first:** `backend/src/services/calendarService.ts` (to mirror response shape).

### Task 2.1 — Create `frontend-web/src/types/index.ts`
```typescript
export interface DayPrayerTimes {
  date: string;
  imsak: string | null;
  fajr: string | null;
  syuruk: string | null;
  dhuhr: string | null;
  asr: string | null;
  maghrib: string | null;
  isha: string | null;
}

export interface TodayResponse extends DayPrayerTimes {
  zone: string;
  source: 'jakim' | 'cache';
}

export interface MonthResponse {
  zone: string;
  year: number;
  month: number;
  days: DayPrayerTimes[];
}

export interface ZoneResolution {
  zone: string;
  state: string;
  location: string;
}

export interface LocationCoords {
  lat: number;
  lng: number;
}

export type PrayerName = 'imsak' | 'fajr' | 'syuruk' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
```

### Task 2.2 — Create `frontend-web/src/lib/cache.ts`
```typescript
const PREFIX = 'waktusolat_';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export function getCached<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (Date.now() > entry.expiresAt) {
      localStorage.removeItem(PREFIX + key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

export function setCached<T>(key: string, data: T, ttlMs: number): void {
  if (typeof window === 'undefined') return;
  const entry: CacheEntry<T> = { data, expiresAt: Date.now() + ttlMs };
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // quota exceeded — silently skip
  }
}

export function clearCache(): void {
  if (typeof window === 'undefined') return;
  const keys = Object.keys(localStorage).filter(k => k.startsWith(PREFIX));
  keys.forEach(k => localStorage.removeItem(k));
}

export const TTL = {
  TODAY: 6 * 60 * 60 * 1000,        // 6 hours
  MONTH: 24 * 60 * 60 * 1000,       // 24 hours
  ZONE: 7 * 24 * 60 * 60 * 1000,    // 7 days
};
```

### Task 2.3 — Create `frontend-web/src/lib/cn.ts`
```typescript
import clsx, { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
```

**Verify:**
```bash
cd frontend-web && npx tsc --noEmit  # expect: no errors
```

If ✅ → mark `[x] Step 2`.

---

## Step 3 — Services

**Goal:** API client + location service. Replace AsyncStorage/expo-location.

**Read first:** `backend/src/routes/prayerTimes.ts`, `backend/src/routes/location.ts` (confirm exact endpoints + payload shape).

### Task 3.1 — Create `frontend-web/src/services/apiClient.ts`
```typescript
import axios from 'axios';

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});
```

### Task 3.2 — Create `frontend-web/src/services/prayerTimeService.ts`
```typescript
import { apiClient } from './apiClient';
import { getCached, setCached, TTL } from '../lib/cache';
import type { TodayResponse, MonthResponse } from '../types';

export async function fetchTodayTimes(zone: string): Promise<TodayResponse> {
  const cacheKey = `today_${zone}`;
  const cached = getCached<TodayResponse>(cacheKey);
  if (cached) return cached;

  const { data } = await apiClient.get<TodayResponse>('/api/prayer-times/today', {
    params: { zone },
  });
  setCached(cacheKey, data, TTL.TODAY);
  return data;
}

export async function fetchMonthTimes(zone: string, year: number, month: number): Promise<MonthResponse> {
  const cacheKey = `month_${zone}_${year}_${month}`;
  const cached = getCached<MonthResponse>(cacheKey);
  if (cached) return cached;

  const { data } = await apiClient.get<MonthResponse>('/api/prayer-times', {
    params: { zone, year, month },
  });
  setCached(cacheKey, data, TTL.MONTH);
  return data;
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    await apiClient.get('/api/health');
    return true;
  } catch {
    return false;
  }
}
```

### Task 3.3 — Create `frontend-web/src/services/locationService.ts`
```typescript
import { Geolocation } from '@capacitor/geolocation';
import { apiClient } from './apiClient';
import { getCached, setCached, TTL } from '../lib/cache';
import type { LocationCoords, ZoneResolution } from '../types';

export async function getCurrentLocation(): Promise<LocationCoords> {
  const pos = await Geolocation.getCurrentPosition({
    enableHighAccuracy: false,
    timeout: 10000,
  });
  return { lat: pos.coords.latitude, lng: pos.coords.longitude };
}

export async function resolveZone(coords: LocationCoords): Promise<ZoneResolution> {
  const cacheKey = `zone_${coords.lat.toFixed(2)}_${coords.lng.toFixed(2)}`;
  const cached = getCached<ZoneResolution>(cacheKey);
  if (cached) return cached;

  const { data } = await apiClient.post<ZoneResolution>('/api/location/resolve-zone', coords);
  setCached(cacheKey, data, TTL.ZONE);
  return data;
}
```

> If `/api/location/resolve-zone` not implemented in backend yet, add stub in `backend/src/routes/location.ts` returning `{ zone: 'WLY01', state: 'WP', location: 'Kuala Lumpur' }` for now. Real geo lookup is out of scope.

**Verify:**
```bash
cd frontend-web && npx tsc --noEmit  # expect: no errors
```

If ✅ → mark `[x] Step 3`.

---

## Step 4 — Components

**Goal:** UI building blocks. Tailwind v4. Lucide icons.

### Task 4.1 — `frontend-web/src/components/PrayerCard.tsx`
```tsx
'use client';
import { Sunrise, Sun, Sunset, Moon, Coffee, CloudSun } from 'lucide-react';
import { cn } from '../lib/cn';
import type { PrayerName } from '../types';

interface Props {
  name: PrayerName;
  time: string | null;
  active?: boolean;
  index?: number;
}

const META: Record<PrayerName, { label: string; Icon: typeof Sun; accent: string }> = {
  imsak:   { label: 'Imsak',   Icon: Coffee,    accent: 'bg-prayer-imsak'   },
  fajr:    { label: 'Subuh',   Icon: Sunrise,   accent: 'bg-prayer-fajr'    },
  syuruk:  { label: 'Syuruk',  Icon: CloudSun,  accent: 'bg-prayer-syuruk'  },
  dhuhr:   { label: 'Zohor',   Icon: Sun,       accent: 'bg-prayer-dhuhr'   },
  asr:     { label: 'Asar',    Icon: Sun,       accent: 'bg-prayer-asr'     },
  maghrib: { label: 'Maghrib', Icon: Sunset,    accent: 'bg-prayer-maghrib' },
  isha:    { label: 'Isyak',   Icon: Moon,      accent: 'bg-prayer-isha'    },
};

export function PrayerCard({ name, time, active, index = 0 }: Props) {
  const { label, Icon, accent } = META[name];
  return (
    <div
      className={cn(
        'flex items-center gap-4 rounded-2xl border border-neutral-200 dark:border-neutral-800',
        'bg-white dark:bg-neutral-900 p-4 shadow-sm',
        'animate-slide-in',
        active && 'ring-2 ring-blue-500'
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <span className={cn('h-10 w-1.5 rounded-full', accent)} />
      <Icon className="h-6 w-6 text-neutral-500" />
      <div className="flex-1 font-medium">{label}</div>
      <div className="font-mono text-lg tabular-nums">{time ?? '--:--'}</div>
    </div>
  );
}
```

### Task 4.2 — `frontend-web/src/components/LocationHeader.tsx`
```tsx
'use client';
import { MapPin } from 'lucide-react';

interface Props {
  location: string;
  date: Date;
}

export function LocationHeader({ location, date }: Props) {
  const dateStr = new Intl.DateTimeFormat('en-MY', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(date);
  return (
    <header className="rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-700 p-6 text-white shadow-lg">
      <div className="flex items-center gap-2 text-sm opacity-90">
        <MapPin className="h-4 w-4" />
        <span>{location}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold">{dateStr}</div>
    </header>
  );
}
```

### Task 4.3 — `frontend-web/src/components/LoadingSpinner.tsx`
```tsx
export function LoadingSpinner() {
  return (
    <div className="flex h-40 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-blue-600" />
    </div>
  );
}
```

### Task 4.4 — `frontend-web/src/components/ErrorBanner.tsx`
```tsx
'use client';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: Props) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
      <AlertTriangle className="mt-0.5 h-5 w-5 text-red-600 dark:text-red-400" />
      <div className="flex-1">
        <p className="text-sm text-red-800 dark:text-red-200">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-red-700 hover:underline dark:text-red-300"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        )}
      </div>
    </div>
  );
}
```

**Verify:**
```bash
cd frontend-web && npx tsc --noEmit  # expect: no errors
```

If ✅ → mark `[x] Step 4`.

---

## Step 5 — Hooks + pages

**Goal:** Wire data flow. Home page + settings page.

### Task 5.1 — `frontend-web/src/hooks/useLocation.ts`
```typescript
'use client';
import { useEffect, useState } from 'react';
import { getCurrentLocation, resolveZone } from '../services/locationService';
import type { ZoneResolution } from '../types';

interface State {
  zone: ZoneResolution | null;
  loading: boolean;
  error: string | null;
}

export function useLocation(): State & { reload: () => void } {
  const [state, setState] = useState<State>({ zone: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState(s => ({ ...s, loading: true, error: null }));
    (async () => {
      try {
        const coords = await getCurrentLocation();
        const zone = await resolveZone(coords);
        if (!cancelled) setState({ zone, loading: false, error: null });
      } catch (e) {
        if (!cancelled) setState({ zone: null, loading: false, error: (e as Error).message });
      }
    })();
    return () => { cancelled = true; };
  }, [tick]);

  return { ...state, reload: () => setTick(t => t + 1) };
}
```

### Task 5.2 — `frontend-web/src/hooks/usePrayerTimes.ts`
```typescript
'use client';
import { useEffect, useState } from 'react';
import { fetchTodayTimes } from '../services/prayerTimeService';
import type { TodayResponse } from '../types';

interface State {
  times: TodayResponse | null;
  loading: boolean;
  error: string | null;
}

export function usePrayerTimes(zone: string | null): State & { refresh: () => void } {
  const [state, setState] = useState<State>({ times: null, loading: false, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!zone) return;
    let cancelled = false;
    setState({ times: null, loading: true, error: null });
    fetchTodayTimes(zone)
      .then(times => { if (!cancelled) setState({ times, loading: false, error: null }); })
      .catch(e => { if (!cancelled) setState({ times: null, loading: false, error: (e as Error).message }); });
    return () => { cancelled = true; };
  }, [zone, tick]);

  return { ...state, refresh: () => setTick(t => t + 1) };
}
```

### Task 5.3 — `frontend-web/src/app/layout.tsx`
Replace contents:
```tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { BottomNav } from '../components/BottomNav';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'WaktuSolat',
  description: 'Malaysian prayer times',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <main className="mx-auto max-w-md px-4 pb-24 pt-6">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
```

### Task 5.4 — `frontend-web/src/components/BottomNav.tsx`
```tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Clock, Settings } from 'lucide-react';
import { cn } from '../lib/cn';

const TABS = [
  { href: '/', label: 'Prayer Times', Icon: Clock },
  { href: '/settings', label: 'Settings', Icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-white/80 backdrop-blur-xl dark:border-neutral-800 dark:bg-neutral-950/80">
      <ul className="mx-auto flex max-w-md">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={cn(
                  'flex flex-col items-center gap-1 py-3 text-xs',
                  active ? 'text-blue-600 dark:text-blue-400' : 'text-neutral-500'
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
```

### Task 5.5 — `frontend-web/src/app/page.tsx`
Replace contents:
```tsx
'use client';
import { LocationHeader } from '../components/LocationHeader';
import { PrayerCard } from '../components/PrayerCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorBanner } from '../components/ErrorBanner';
import { useLocation } from '../hooks/useLocation';
import { usePrayerTimes } from '../hooks/usePrayerTimes';
import type { PrayerName } from '../types';

const ORDER: PrayerName[] = ['imsak', 'fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];

export default function HomePage() {
  const loc = useLocation();
  const pt = usePrayerTimes(loc.zone?.zone ?? null);

  if (loc.loading) return <LoadingSpinner />;
  if (loc.error) return <ErrorBanner message={loc.error} onRetry={loc.reload} />;
  if (!loc.zone) return <ErrorBanner message="Zone not resolved" onRetry={loc.reload} />;

  return (
    <div className="space-y-4">
      <LocationHeader location={loc.zone.location} date={new Date()} />
      {pt.loading && <LoadingSpinner />}
      {pt.error && <ErrorBanner message={pt.error} onRetry={pt.refresh} />}
      {pt.times && (
        <div className="space-y-2">
          {ORDER.map((name, i) => (
            <PrayerCard key={name} name={name} time={pt.times![name]} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
```

### Task 5.6 — `frontend-web/src/app/settings/page.tsx`
Create:
```tsx
'use client';
import { useState } from 'react';
import { clearCache } from '../../lib/cache';

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);

  const handleClear = () => {
    clearCache();
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold">Cache</h2>
        <p className="mt-1 text-sm text-neutral-500">Clear all locally cached prayer times.</p>
        <button
          onClick={handleClear}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          {cleared ? 'Cleared' : 'Clear cache'}
        </button>
      </section>
    </div>
  );
}
```

**Verify:**
```bash
cd frontend-web && npm run dev  # expect: localhost:3001 loads, prayer times shown OR error banner if backend down
npm run build                    # expect: success
```

If ✅ → mark `[x] Step 5`.

---

## Step 6 — Dark mode toggle

**Goal:** Persist dark mode in localStorage. Toggle in settings.

### Task 6.1 — Add theme script to `frontend-web/src/app/layout.tsx`
Inside `<head>` (add `<head>` tag if absent), insert before `<body>`:
```tsx
<head>
  <script
    dangerouslySetInnerHTML={{
      __html: `
        (function() {
          try {
            var t = localStorage.getItem('waktusolat_theme');
            if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
              document.documentElement.classList.add('dark');
            }
          } catch(e) {}
        })();
      `,
    }}
  />
</head>
```

### Task 6.2 — Add `frontend-web/src/lib/theme.ts`
```typescript
export type Theme = 'light' | 'dark';

export function getTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function setTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try { localStorage.setItem('waktusolat_theme', theme); } catch {}
}
```

### Task 6.3 — Add toggle to settings page
In `frontend-web/src/app/settings/page.tsx`, add new section using `getTheme`/`setTheme`. Toggle dark class on `<html>`.

**Verify:**
- Open `/settings`, toggle dark → page goes dark, refresh → stays dark.
- Toggle light → refresh → stays light.

If ✅ → mark `[x] Step 6`.

---

## Step 7 — Capacitor Android wrap

**Goal:** Build Android app from `out/`. Run on device or emulator.

**Pre-req on machine:** Android Studio + JDK 17 installed. `ANDROID_HOME` env set.

### Task 7.1 — Install Capacitor CLI + Android platform
```bash
cd frontend-web
npm install -D @capacitor/cli
npm install @capacitor/android
```

### Task 7.2 — Init Capacitor
```bash
npx cap init WaktuSolat com.waktusolat.app --web-dir out
```
This creates `capacitor.config.ts`. Replace contents:
```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.waktusolat.app',
  appName: 'WaktuSolat',
  webDir: 'out',
  server: { androidScheme: 'https' },
};

export default config;
```

### Task 7.3 — Build static export
```bash
npm run build  # writes out/
```

### Task 7.4 — Add Android platform
```bash
npx cap add android
```

### Task 7.5 — Edit `frontend-web/android/app/src/main/AndroidManifest.xml`
Add inside `<manifest>` (above `<application>`):
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.INTERNET" />
```
On `<application>` tag, add attributes:
```
android:usesCleartextTraffic="true"
android:networkSecurityConfig="@xml/network_security_config"
```

### Task 7.6 — Create `frontend-web/android/app/src/main/res/xml/network_security_config.xml`
```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="true">192.168.0.15</domain>
    <domain includeSubdomains="true">10.0.2.2</domain>
    <domain includeSubdomains="true">localhost</domain>
  </domain-config>
</network-security-config>
```

### Task 7.7 — Sync + open
```bash
npm run build
npx cap sync android
npx cap open android  # opens Android Studio → Run
```

> Emulator uses `10.0.2.2:3000` to reach host backend. Physical device uses LAN IP `192.168.0.15:3000`. Set `NEXT_PUBLIC_API_URL` accordingly before `npm run build`.

**Verify:**
- App installs on emulator/device.
- Location permission prompt appears.
- Prayer times visible after grant.

If ✅ → mark `[x] Step 7`.

---

## Step 8 — Cleanup

**Goal:** Remove dead code, finalize repo.

### Task 8.1 — Confirm new frontend works end-to-end
```bash
docker compose up -d
curl http://localhost:3000/api/health
# Open http://localhost in browser → prayer times visible
```

### Task 8.2 — Delete old `frontend/`
```bash
rm -rf frontend
```

### Task 8.3 — Rename `frontend-web/` → `frontend/`
```bash
mv frontend-web frontend
```
Update `docker-compose.yml`: `context: ./frontend-web` → `context: ./frontend`.

### Task 8.4 — Update `CLAUDE.md`
Replace frontend section with:
```
### Frontend (Next.js / Capacitor)
cd frontend
npm run dev          # localhost:3001
npm run build        # static export to out/
npx cap sync android # sync to Android project
npx cap open android # open in Android Studio
```

### Task 8.5 — Delete leftover `.js` files in `backend/src/`
Only if `.ts` versions confirmed working:
```bash
rm backend/src/index.js
rm backend/src/routes/*.js
rm backend/src/services/firebase.js backend/src/services/jakimService.js
```

**Verify:**
```bash
docker compose down && docker compose up -d --build
curl http://localhost:3000/api/health  # OK
curl http://localhost                   # frontend HTML
```

If ✅ → mark `[x] Step 8`. **DONE.**

---

## API Contract (locked)

```
GET  /api/health                                              → { status: 'OK', timestamp }
POST /api/location/resolve-zone   { lat, lng }                → { zone, state, location }
GET  /api/prayer-times/today      ?zone=SGR01                 → { zone, date, imsak..., source }
GET  /api/prayer-times            ?zone=SGR01&year=&month=    → { zone, year, month, days[] }
POST /api/prayer-times/refresh    { zone, year, month }       → { ok }
POST /api/admin/seed-calendar     { year, month }             → { ok, seeded }
```

**Lat/lng never used as cache key. Zone code is sole key for prayer data.**

---

## Rollback

- Frontend rewrite: `rm -rf frontend-web` (Step 8 not yet run) restores untouched old `frontend/`.
- Backend: `docker compose down && git checkout backend/` reverts.
- SQLite data: `rm -rf data/*.db` forces re-seed on next backend start.

---

## Done Criteria

- [ ] `docker compose up` → backend + frontend healthy
- [ ] `data/waktusolat.db` persists across container restarts
- [ ] Phone on LAN reaches `http://<LAN_IP>` and sees prayer times
- [ ] Capacitor Android build installs and shows prayer times
- [ ] `npm run build` zero TS errors
- [ ] No `console.log` in `frontend/src` production code
- [ ] No `any` in `frontend/src`
- [ ] Dark mode persists across reload
- [ ] Old `frontend/` (Expo) deleted

---

## Step Status

- [~] Step 0 — Backend Docker (db.ts/calendarService.ts done; Dockerfile + compose missing)
- [~] Step 1 — Next.js scaffold (scaffold done; deps + config + Dockerfile missing)
- [ ] Step 2 — Types + cache
- [ ] Step 3 — Services
- [ ] Step 4 — Components
- [ ] Step 5 — Hooks + pages
- [ ] Step 6 — Dark mode
- [ ] Step 7 — Capacitor Android
- [ ] Step 8 — Cleanup
