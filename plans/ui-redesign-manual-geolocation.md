# Plan: UI Redesign + Manual Geolocation

**Status:** Ready for implementation
**Target model:** Haiku (Sonnet/Opus for tricky phases)
**Reference design:** `plans/UI sample/design-sample.html`
**Owner:** Frontend agent

---

## Goals

1. **Match agreed design sample** — dark luxury monospace + gold accents, geometric ornament, day tabs, Hijri date, hero next-prayer card with countdown, scanline overlay, 4-tab nav.
2. **Default-zone screen** — app load shows WLY01 (Kuala Lumpur) prayer times immediately. No auto geolocation prompt.
3. **Manual geolocation refresh** — explicit button in header. Click triggers Capacitor `Geolocation.getCurrentPosition` → POST `/api/location/resolve-zone` → load zone prayer times.
4. **Fetch order preserved** — localStorage cache → backend (`/api/prayer-times/today`) → JAKIM direct fallback. Backend already does SQLite-first, JAKIM-on-miss.

---

## Execution Order

**Option A first, Option B second.** Theme/shell/UI primitives land first so visual polish is observable from Phase 1. Manual geolocation refactor lands at Phase 9 (mid-pipeline) so behavior change is layered onto the new UI rather than retrofitted.

Phase order (do strictly top-to-bottom, do not parallelize):

```
1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11
```

After each phase: run `npm run dev` in `frontend/`, verify renders without console errors, commit.

---

## Design Tokens

Source: `plans/UI sample/design-sample.html` `:root`. Dark theme only — no light mode.

| Token | Value | Tailwind v4 utility (after `@theme` config) |
|---|---|---|
| `--color-bg` | `#080808` | `bg-bg` |
| `--color-bg2` | `#111111` | `bg-bg2` |
| `--color-bg3` | `#1a1a1a` | `bg-bg3` |
| `--color-border` | `#222222` | `border-border` |
| `--color-text` | `#e8e8e8` | `text-text` |
| `--color-muted` | `#555555` | `text-muted` |
| `--color-faint` | `#2a2a2a` | `bg-faint` |
| `--color-gold` | `#d4a853` | `text-gold` `bg-gold` `border-gold` |
| `--color-gold-dim` | `#8a6a2a` | `text-gold-dim` `border-gold-dim` |
| `--color-green` | `#4ade80` | `text-green` |

Fonts (load via `next/font/google` in `layout.tsx`):
- **JetBrains Mono** (default) — weights 300, 400, 500, 700
- **Inter** — weights 300, 400, 500

Body default: `font-mono`, 14px, color `--color-text`, bg `--color-bg`.

---

## Architecture Constraints

- **ESM imports** with `.js` extension (`"type": "module"`)
- **No `any`** types — use `unknown` + narrowing for external data
- **No `console.log`** in production code
- **No mutation** — spread for updates
- **Tailwind v4** — config via `@theme` in `globals.css`, no `tailwind.config.ts`
- **Zone code is sole cache key** — never lat/lng

API contract (locked, do not change):

```
GET  /api/health
POST /api/location/resolve-zone   { lat, lng } → { zone, state, location }
GET  /api/prayer-times/today      ?zone=SGR01  → TodayResponse
GET  /api/prayer-times            ?zone=SGR01&year=&month= → MonthResponse
```

---

## Phases

### Phase 1 — Theme tokens + fonts + globals

**Files:**
- `frontend/src/app/globals.css` (rewrite)
- `frontend/src/app/layout.tsx` (rewrite)

**Tasks:**

1.1. Replace `globals.css` `@theme` block:

```css
@import "tailwindcss";

@theme {
  --color-bg:        #080808;
  --color-bg2:       #111111;
  --color-bg3:       #1a1a1a;
  --color-border:    #222222;
  --color-text:      #e8e8e8;
  --color-muted:     #555555;
  --color-faint:     #2a2a2a;
  --color-gold:      #d4a853;
  --color-gold-dim:  #8a6a2a;
  --color-green:     #4ade80;

  --font-mono: 'JetBrains Mono', monospace;
  --font-sans: 'Inter', sans-serif;

  --animate-slide-in: slide-in 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slide-in {
  from { opacity: 0; transform: translateX(-16px); }
  to   { opacity: 1; transform: translateX(0); }
}

html, body { height: 100%; }
body {
  background: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
}

/* Scanline overlay */
body::after {
  content: '';
  position: fixed;
  top: 0; left: 50%; transform: translateX(-50%);
  width: 390px;
  height: 100vh;
  background: repeating-linear-gradient(
    0deg,
    transparent, transparent 2px,
    rgba(255,255,255,0.007) 2px, rgba(255,255,255,0.007) 4px
  );
  pointer-events: none;
  z-index: 999;
}
```

1.2. Rewrite `layout.tsx`:

```tsx
import type { Metadata } from 'next';
import { JetBrains_Mono, Inter } from 'next/font/google';
import { Shell } from '../components/Shell';
import { BottomNav } from '../components/BottomNav';
import './globals.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500', '700'],
  variable: '--font-mono-loaded',
});
const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-sans-loaded',
});

export const metadata: Metadata = {
  title: 'WaktuSolat',
  description: 'Malaysian prayer times',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jetbrainsMono.variable} ${inter.variable}`}>
      <body>
        <Shell>{children}</Shell>
        <BottomNav />
      </body>
    </html>
  );
}
```

1.3. Drop dark-mode toggle script (always dark now).

**Acceptance:** Page loads with black bg, light text, mono font. Scanline visible as faint stripes.

**Commit:** `feat(frontend): apply dark luxury theme tokens + fonts`

---

### Phase 2 — Shell + ornament

**Files:**
- `frontend/src/components/Shell.tsx` (new)
- `frontend/src/components/Ornament.tsx` (new)

**Tasks:**

2.1. Create `Ornament.tsx`:

```tsx
export function Ornament() {
  return (
    <div className="pointer-events-none absolute -top-[60px] -right-[60px] z-0 h-[280px] w-[280px] opacity-[0.04]">
      <svg viewBox="0 0 280 280" fill="none" className="h-full w-full">
        <circle cx="140" cy="140" r="130" stroke="white" strokeWidth="1" />
        <circle cx="140" cy="140" r="100" stroke="white" strokeWidth="0.5" />
        <circle cx="140" cy="140" r="70" stroke="white" strokeWidth="0.5" />
        <polygon
          points="140,20 155,95 220,60 175,115 250,130 175,145 220,200 155,155 140,230 125,155 60,200 105,145 30,130 105,115 60,60 125,95"
          stroke="white" strokeWidth="0.8" fill="none"
        />
        <polygon
          points="140,60 150,110 190,85 165,120 210,130 165,140 190,175 150,150 140,200 130,150 90,175 115,140 70,130 115,120 90,85 130,110"
          stroke="white" strokeWidth="0.4" fill="none"
        />
        <line x1="140" y1="10" x2="140" y2="270" stroke="white" strokeWidth="0.3" />
        <line x1="10" y1="140" x2="270" y2="140" stroke="white" strokeWidth="0.3" />
        <line x1="47" y1="47" x2="233" y2="233" stroke="white" strokeWidth="0.3" />
        <line x1="233" y1="47" x2="47" y2="233" stroke="white" strokeWidth="0.3" />
      </svg>
    </div>
  );
}
```

2.2. Create `Shell.tsx`:

```tsx
import { Ornament } from './Ornament';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-screen max-w-[390px] flex-col overflow-hidden bg-bg">
      <Ornament />
      <main className="relative z-[1] flex-1 pb-20">{children}</main>
    </div>
  );
}
```

**Acceptance:** Faint geometric star + concentric circles visible top-right corner.

**Commit:** `feat(frontend): add shell + geometric ornament`

---

### Phase 3 — `LocationHeader` rewrite + geolocation button

**File:** `frontend/src/components/LocationHeader.tsx` (rewrite)

**Props:**

```typescript
interface Props {
  location: string;        // "Sepang" or "Kuala Lumpur (default)"
  state: string;           // "Wilayah Persekutuan"
  zone: string;            // "WLY01"
  date: Date;
  onDetectLocation: () => void;
  detecting: boolean;
  isDefault: boolean;
}
```

**Implementation notes:**

- Live clock: `useState` + `useEffect` `setInterval(1000)` to update HH:MM.
- Short date format: `Intl.DateTimeFormat('en-MY', { weekday: 'short', day: 'numeric', month: 'short' })` → "Tue, 28 Apr".
- Layout: `padding: 52px 20px 16px;` (wraps below status bar on mobile).
- Top row: flexbox space-between.
  - Left: location name (22px bold) + sub line "{state} · <span class="text-gold">{zone}</span> · JAKIM".
  - Right: clock (18px text) over short-date label (13px muted).
- Geolocation button: small icon button below clock, lucide `MapPin` (idle) / `Loader2` (spin while detecting). Border `border-gold-dim`, text `text-gold`. Disabled while `detecting`. Label changes: "Use my location" when `isDefault`, "Refresh location" otherwise.
- A11y: `aria-label="Detect my location"`, focus ring `focus:ring-2 focus:ring-gold`.

**Acceptance:** Header shows "Kuala Lumpur (default) / Wilayah Persekutuan · WLY01 · JAKIM" + live ticking clock + visible geolocation button. Click triggers callback; spinner shows during detect.

**Commit:** `feat(frontend): redesign LocationHeader with geolocation button + live clock`

---

### Phase 4 — Day tabs

**File:** `frontend/src/components/DayTabs.tsx` (new)

**Props:**

```typescript
interface Props {
  selected: number;             // -1=yesterday, 0=today, 1=tomorrow, 2=+2, 3=+3
  onChange: (offset: number) => void;
}
```

**Tabs:** Yesterday / Today / Tomorrow / Wed N / Thu N (last two computed dynamically from today).

**Styling:**
- Container: `flex gap-1 px-5 pt-3 overflow-x-auto`, hidden scrollbar.
- Tab: `flex-shrink-0 px-3.5 py-1 rounded-sm text-[11px] font-medium border border-border text-muted transition-all`.
- Active: `border-gold text-gold bg-[rgba(212,168,83,0.06)]`.
- Hover (non-active): `border-[#333] text-[#888]`.

**First-pass scope:** Only "Today" tab functionally fetches data. Other tabs visually present, click updates state but data fetch logic deferred. Add `disabled` cursor or "(soon)" tooltip on non-today.

**Acceptance:** 5 tabs render, "Today" gold-highlighted, click switches active state visually.

**Commit:** `feat(frontend): add day tabs scaffold`

---

### Phase 5 — Date strip + Hijri util

**Files:**
- `frontend/src/lib/hijri.ts` (new)
- `frontend/src/components/DateStrip.tsx` (new)

**5.1. Hijri util:**

```typescript
export function formatHijri(date: Date): string {
  const fmt = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const parts = fmt.formatToParts(date);
  const day = parts.find(p => p.type === 'day')?.value ?? '';
  const month = parts.find(p => p.type === 'month')?.value ?? '';
  const year = parts.find(p => p.type === 'year')?.value ?? '';
  return `${day} ${month} ${year}H`;
}

export function formatGregorian(date: Date): string {
  return new Intl.DateTimeFormat('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
```

**5.2. `DateStrip.tsx`:**

```tsx
import { formatHijri, formatGregorian } from '../lib/hijri';

export function DateStrip({ date }: { date: Date }) {
  return (
    <div className="relative z-[1] mx-5 mt-3 flex items-center justify-between rounded border border-border bg-bg2 px-3.5 py-2.5">
      <div className="text-xs text-muted">
        <strong className="font-medium text-text">{formatGregorian(date)}</strong>
      </div>
      <div className="text-right text-[11px] text-muted">{formatHijri(date)}</div>
    </div>
  );
}
```

**Acceptance:** Strip shows "Tue, 28 April 2026" + "29 Syawwal 1447H" (or close ±1 day depending on locale).

**Risk:** `islamic-umalqura` Hijri may differ ±1 day from JAKIM. Document in code comment. Future phase: pull from JAKIM.

**Commit:** `feat(frontend): add date strip with Hijri date util`

---

### Phase 6 — Hero next-prayer card + countdown + util

**Files:**
- `frontend/src/lib/nextPrayer.ts` (new)
- `frontend/src/components/NextPrayerHero.tsx` (new)

**6.1. `nextPrayer.ts`:**

```typescript
import type { TodayResponse, PrayerName } from '../types/index.js';

const PRAYER_ORDER: PrayerName[] = ['imsak', 'fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];

interface NextPrayerInfo {
  name: PrayerName;
  arabic: string;
  romanized: string;
  time: string;        // "13:14"
  prevTime: string | null;  // for progress bar reference
}

const META: Record<PrayerName, { en: string; arabic: string; romanized: string }> = {
  imsak:   { en: 'Imsak',   arabic: 'إمساك',   romanized: 'Imsak' },
  fajr:    { en: 'Fajr',    arabic: 'الفجر',   romanized: 'Subuh' },
  syuruk:  { en: 'Syuruk',  arabic: 'الشروق',  romanized: 'Syuruk' },
  dhuhr:   { en: 'Dhuhr',   arabic: 'الظهر',   romanized: 'Zohor' },
  asr:     { en: 'Asr',     arabic: 'العصر',   romanized: 'Asar' },
  maghrib: { en: 'Maghrib', arabic: 'المغرب',  romanized: 'Maghrib' },
  isha:    { en: 'Isha',    arabic: 'العشاء',  romanized: 'Isyak' },
};

function timeToMinutes(t: string): number {
  // Accepts "HH:MM" or "HH:MM:SS"
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function computeNextPrayer(times: TodayResponse, now: Date): NextPrayerInfo | null {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let prevTime: string | null = null;
  for (const name of PRAYER_ORDER) {
    const t = times[name];
    if (!t) continue;
    if (timeToMinutes(t) > nowMin) {
      const meta = META[name];
      return { name, arabic: meta.arabic, romanized: meta.romanized, time: t, prevTime };
    }
    prevTime = t;
  }
  // Past isha — return last as fallback (real "next is tomorrow fajr" out of scope)
  return null;
}

export function formatCountdown(now: Date, target: string): string {
  const [h, m] = target.split(':').map(Number);
  const targetDate = new Date(now);
  targetDate.setHours(h, m, 0, 0);
  let diff = targetDate.getTime() - now.getTime();
  if (diff < 0) return '0s';
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function progressPercent(now: Date, prev: string | null, next: string): number {
  if (!prev) return 0;
  const [ph, pm] = prev.split(':').map(Number);
  const [nh, nm] = next.split(':').map(Number);
  const start = new Date(now); start.setHours(ph, pm, 0, 0);
  const end = new Date(now); end.setHours(nh, nm, 0, 0);
  const total = end.getTime() - start.getTime();
  const elapsed = now.getTime() - start.getTime();
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (elapsed / total) * 100));
}
```

**6.2. `NextPrayerHero.tsx`:**

- Use `useState` + `useEffect` `setInterval(1000)` to recompute countdown + progress every second.
- Top accent bar: pseudo-element via `before:` Tailwind utilities OR inline CSS gradient `linear-gradient(90deg, transparent, var(--color-gold), transparent)`.
- Layout per sample: label "NEXT PRAYER" (10px uppercase muted, letter-spaced) → body flex space-between → bottom progress bar.
- Hero prayer: 32px gold bold + 13px gold-dim Arabic+romanized.
- Hero time: 36px text + 11px countdown ("in <span class='text-green'>5h 23m</span>").
- Progress bar: 2px tall, `bg-faint` track, fill `bg-gradient-to-r from-gold-dim to-gold`.

**Acceptance:** Card renders with current next prayer, time + countdown ticks every second, progress bar fills smoothly.

**Commit:** `feat(frontend): add next-prayer hero card with countdown + progress`

---

### Phase 7 — Prayer list rewrite

**Files:**
- Delete: `frontend/src/components/PrayerCard.tsx`
- New: `frontend/src/components/PrayerRow.tsx`
- New: `frontend/src/components/PrayerList.tsx`

**7.1. `PrayerRow.tsx`:**

```tsx
import type { PrayerName } from '../types/index.js';
import { cn } from '../lib/cn';

interface Props {
  name: PrayerName;
  englishLabel: string;
  arabic: string;            // e.g. 'الفجر · Subuh'
  time: string | null;
  status: 'past' | 'active' | 'future';
  isLast?: boolean;
}

export function PrayerRow({ englishLabel, arabic, time, status, isLast }: Props) {
  return (
    <div
      className={cn(
        'relative flex items-center px-4 py-3.5 transition-colors',
        !isLast && 'border-b border-border',
        status === 'active' && 'bg-[rgba(212,168,83,0.05)]'
      )}
    >
      {status === 'active' && (
        <span className="absolute inset-y-0 left-0 w-0.5 bg-gold" />
      )}
      <span
        className={cn(
          'mr-3.5 h-1.5 w-1.5 flex-shrink-0 rounded-full',
          status === 'active' && 'bg-gold',
          status === 'past' && 'border border-muted bg-transparent',
          status === 'future' && 'bg-border'
        )}
      />
      <div className="flex-1">
        <span className={cn('text-sm font-medium', status === 'past' ? 'text-muted' : 'text-text')}>
          {englishLabel}
        </span>
        <span className="mt-0.5 block text-[10px] font-light text-muted">{arabic}</span>
      </div>
      <span
        className={cn(
          'tracking-wide text-[15px] font-medium tabular-nums',
          status === 'active' && 'text-gold',
          status === 'past' && 'text-muted',
          status === 'future' && 'text-text'
        )}
      >
        {time ?? '--:--'}
      </span>
      {status === 'active' && (
        <span className="ml-2 rounded-sm border border-gold-dim bg-[rgba(212,168,83,0.1)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-gold">
          Next
        </span>
      )}
    </div>
  );
}
```

**7.2. `PrayerList.tsx`:**

- Compute status per row using `computeNextPrayer` + current time.
- Past = time already elapsed today.
- Active = the next-up prayer.
- Future = upcoming after active.
- Wrap rows in bordered rounded container `mx-5 mt-4 rounded border border-border overflow-hidden`.

```tsx
import type { TodayResponse, PrayerName } from '../types/index.js';
import { PrayerRow } from './PrayerRow';
import { computeNextPrayer } from '../lib/nextPrayer';

const ORDER: PrayerName[] = ['imsak', 'fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];
const META: Record<PrayerName, { en: string; arabic: string }> = {
  imsak:   { en: 'Imsak',   arabic: 'إمساك' },
  fajr:    { en: 'Fajr',    arabic: 'الفجر · Subuh' },
  syuruk:  { en: 'Syuruk',  arabic: 'الشروق' },
  dhuhr:   { en: 'Dhuhr',   arabic: 'الظهر · Zohor' },
  asr:     { en: 'Asr',     arabic: 'العصر · Asar' },
  maghrib: { en: 'Maghrib', arabic: 'المغرب' },
  isha:    { en: 'Isha',    arabic: 'العشاء · Isyak' },
};

export function PrayerList({ times, now }: { times: TodayResponse | null; now: Date }) {
  if (!times) return null;
  const next = computeNextPrayer(times, now);
  return (
    <div className="relative z-[1] mx-5 mt-4 overflow-hidden rounded border border-border">
      {ORDER.map((name, i) => {
        let status: 'past' | 'active' | 'future' = 'future';
        if (next?.name === name) status = 'active';
        else if (
          times[name] &&
          (next ? ORDER.indexOf(next.name) > i : true)
        ) {
          status = 'past';
        }
        return (
          <PrayerRow
            key={name}
            name={name}
            englishLabel={META[name].en}
            arabic={META[name].arabic}
            time={times[name]}
            status={status}
            isLast={i === ORDER.length - 1}
          />
        );
      })}
    </div>
  );
}
```

**Acceptance:** All 7 rows render, current next-prayer highlighted gold with "Next" badge, past prayers muted with hollow dots, future prayers neutral.

**Commit:** `feat(frontend): rewrite prayer list with bordered rows + status states`

---

### Phase 8 — Bottom nav (4 tabs) + stub routes

**Files:**
- `frontend/src/components/BottomNav.tsx` (rewrite)
- `frontend/src/app/qibla/page.tsx` (new stub)
- `frontend/src/app/calendar/page.tsx` (new stub)

**8.1. `BottomNav.tsx`:**

```tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Compass, Calendar, User } from 'lucide-react';
import { cn } from '../lib/cn';

const TABS = [
  { href: '/',         label: 'Prayer',   Icon: Sun },
  { href: '/qibla',    label: 'Qibla',    Icon: Compass },
  { href: '/calendar', label: 'Calendar', Icon: Calendar },
  { href: '/settings', label: 'Settings', Icon: User },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[1] flex border-t border-border backdrop-blur-xl"
      style={{
        background: 'rgba(8,8,8,0.96)',
        paddingBottom: 'env(safe-area-inset-bottom, 0)',
      }}
    >
      <ul className="mx-auto flex max-w-[390px] flex-1">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={cn(
                  'flex flex-col items-center gap-1 py-3 text-[10px] uppercase tracking-wider transition-colors',
                  active ? 'text-gold' : 'text-muted'
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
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

**8.2. Stub pages:**

```tsx
// qibla/page.tsx
export default function QiblaPage() {
  return (
    <div className="px-5 py-12 text-center">
      <div className="text-sm uppercase tracking-widest text-muted">Qibla</div>
      <div className="mt-2 text-lg text-text">Coming soon</div>
    </div>
  );
}
```

Same shape for `calendar/page.tsx`.

**Acceptance:** Nav has 4 tabs. Active tab gold. Stub pages do not 404.

**Commit:** `feat(frontend): rewrite bottom nav with 4 tabs + stub routes`

---

### Phase 9 — `useLocation` manual-only refactor + `page.tsx` wiring

**Files:**
- `frontend/src/hooks/useLocation.ts` (rewrite)
- `frontend/src/app/page.tsx` (rewrite)

**9.1. `useLocation.ts`:**

```typescript
'use client';
import { useState } from 'react';
import { getCurrentLocation, resolveZone } from '../services/locationService';
import type { ZoneResolution } from '../types/index.js';

const DEFAULT_ZONE: ZoneResolution = {
  zone: 'WLY01',
  state: 'Wilayah Persekutuan',
  location: 'Kuala Lumpur (default)',
};

interface State {
  zone: ZoneResolution;
  loading: boolean;
  error: string | null;
  isDefault: boolean;
}

export function useLocation() {
  const [state, setState] = useState<State>({
    zone: DEFAULT_ZONE,
    loading: false,
    error: null,
    isDefault: true,
  });

  async function detectLocation(): Promise<void> {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const coords = await getCurrentLocation();
      const zone = await resolveZone(coords);
      setState({ zone, loading: false, error: null, isDefault: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Location detection failed';
      setState(s => ({ ...s, loading: false, error: msg }));
    }
  }

  function resetToDefault(): void {
    setState({ zone: DEFAULT_ZONE, loading: false, error: null, isDefault: true });
  }

  return { ...state, detectLocation, resetToDefault };
}
```

**Key change:** No `useEffect` running geolocation on mount. Default zone always present immediately.

**9.2. `page.tsx`:**

```tsx
'use client';
import { useEffect, useState } from 'react';
import { LocationHeader } from '../components/LocationHeader';
import { DayTabs } from '../components/DayTabs';
import { DateStrip } from '../components/DateStrip';
import { NextPrayerHero } from '../components/NextPrayerHero';
import { PrayerList } from '../components/PrayerList';
import { ErrorBanner } from '../components/ErrorBanner';
import { useLocation } from '../hooks/useLocation';
import { usePrayerTimes } from '../hooks/usePrayerTimes';

export default function HomePage() {
  const loc = useLocation();
  const pt = usePrayerTimes(loc.zone.zone);
  const [now, setNow] = useState(() => new Date());
  const [dayOffset, setDayOffset] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <LocationHeader
        location={loc.zone.location}
        state={loc.zone.state}
        zone={loc.zone.zone}
        date={now}
        onDetectLocation={loc.detectLocation}
        detecting={loc.loading}
        isDefault={loc.isDefault}
      />
      <DayTabs selected={dayOffset} onChange={setDayOffset} />
      <DateStrip date={now} />
      {pt.times && <NextPrayerHero times={pt.times} now={now} />}
      <PrayerList times={pt.times} now={now} />
      {loc.error && (
        <div className="mx-5 mt-4">
          <ErrorBanner message={loc.error} onRetry={loc.detectLocation} />
        </div>
      )}
      {pt.error && (
        <div className="mx-5 mt-4">
          <ErrorBanner message={pt.error} onRetry={pt.refresh} />
        </div>
      )}
    </>
  );
}
```

**Key behavior:**
- App load → renders WLY01 prayer times instantly (no spinner, no permission prompt).
- User clicks geolocation button → spinner on button → resolves zone → updates `loc.zone` → `usePrayerTimes` re-fires for new zone.
- Errors render inline as banners, never block screen.

**Acceptance:**
1. Fresh load: no permission prompt, WLY01 times visible.
2. Click geolocation button: prompt appears, on grant → switches to detected zone.
3. Deny permission: error banner shows, default zone remains usable.

**Commit:** `feat(frontend): manual-only geolocation with WLY01 default zone`

---

### Phase 10 — Settings page simplification

**File:** `frontend/src/app/settings/page.tsx` (rewrite)

- Remove dark mode toggle (always dark).
- Keep "Clear cache" button — calls `localStorage.clear()` (or scoped clear if cache helper exposes one).
- Match dark sample styling: `bg-bg2` cards, `border-border`, `text-text` headings, `text-muted` descriptions.

**Acceptance:** Settings page renders dark theme, clear cache button works, no theme toggle.

**Commit:** `feat(frontend): simplify settings page for dark-only theme`

---

### Phase 11 — Tests

**Setup:** `frontend/` has no jest/vitest yet. Use **Vitest + React Testing Library** (lighter, ESM-native, plays well with Next.js 16).

Install:
```
cd frontend
npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom @vitejs/plugin-react
```

Add `frontend/vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
});
```

Add `frontend/src/test/setup.ts`:
```typescript
import '@testing-library/jest-dom/vitest';
```

Add npm script: `"test": "vitest run"`, `"test:watch": "vitest"`.

**Test files:**

| File | Cases |
|---|---|
| `src/hooks/__tests__/useLocation.test.ts` | initial state = WLY01 + isDefault=true; `detectLocation` success → updates zone + isDefault=false; geo failure → error string set, zone stays default; `resetToDefault` resets state |
| `src/lib/__tests__/nextPrayer.test.ts` | `computeNextPrayer` returns dhuhr at 12:00 with fajr/syuruk past; `formatCountdown` formats 1h 5m / 5m 30s / 45s; `progressPercent` returns 0/50/100 at boundaries |
| `src/lib/__tests__/hijri.test.ts` | known Gregorian date → expected Hijri (allow ±1 day variance via includes-month-name assertion) |
| `src/components/__tests__/LocationHeader.test.tsx` | renders default badge when isDefault=true; click button calls onDetectLocation; spinner visible when detecting=true; button disabled while detecting |
| `src/components/__tests__/PrayerList.test.tsx` | active row has Next badge; past rows have muted styling; correct row count |

Mock `@capacitor/geolocation` in `useLocation.test.ts`:
```typescript
vi.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    getCurrentPosition: vi.fn().mockResolvedValue({
      coords: { latitude: 3.0738, longitude: 101.5183 },
    }),
  },
}));
```

Coverage target: **≥80%** per global rule.

**Acceptance:** `npm run test` passes. Coverage report ≥80%.

**Commit:** `test(frontend): add vitest + RTL coverage for hooks/components/utils`

---

## Files Touched Summary

**Modify:**
- `frontend/src/app/globals.css`
- `frontend/src/app/layout.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/settings/page.tsx`
- `frontend/src/components/LocationHeader.tsx`
- `frontend/src/components/BottomNav.tsx`
- `frontend/src/hooks/useLocation.ts`
- `frontend/package.json` (add vitest deps + scripts)

**Delete:**
- `frontend/src/components/PrayerCard.tsx` (replaced by PrayerRow)

**New:**
- `frontend/src/components/Shell.tsx`
- `frontend/src/components/Ornament.tsx`
- `frontend/src/components/DayTabs.tsx`
- `frontend/src/components/DateStrip.tsx`
- `frontend/src/components/NextPrayerHero.tsx`
- `frontend/src/components/PrayerRow.tsx`
- `frontend/src/components/PrayerList.tsx`
- `frontend/src/lib/hijri.ts`
- `frontend/src/lib/nextPrayer.ts`
- `frontend/src/app/qibla/page.tsx`
- `frontend/src/app/calendar/page.tsx`
- `frontend/src/test/setup.ts`
- `frontend/vitest.config.ts`
- Test files under `frontend/src/**/__tests__/`

---

## Risks

| Level | Risk | Mitigation |
|---|---|---|
| MED | Tailwind v4 may not auto-emit utilities like `bg-bg`, `text-gold` from `@theme` colors | Verify Phase 1 by inspecting compiled CSS. Fallback: arbitrary values `bg-[var(--color-bg)]` |
| MED | Hijri locale `islamic-umalqura` may differ ±1 day from JAKIM | Document in code. Future: pull from JAKIM API |
| MED | Geolocation permission denied → user stuck on default | Already handled — error banner + default zone usable |
| MED | Capacitor `Geolocation.getCurrentPosition` 10s timeout feels slow | Show button spinner + disable during call |
| LOW | Day tabs without backend support could mislead | First pass: only "Today" tab functional, others visually present but no-op |
| LOW | After-isha next-prayer fallback edge case | First pass returns null; future phase: roll to tomorrow's fajr |
| LOW | Geometric ornament impacts paint perf | SVG inline, opacity 0.04, GPU-friendly |
| LOW | Backend `/resolve-zone` still stub returns WLY01 always | Documented out of scope; manual button works against stub |

---

## Out of Scope (Future Phases)

- Real lat/lng → JAKIM zone geo lookup (`backend/src/routes/location.ts`)
- Day-tab data fetching (yesterday/tomorrow prayer times)
- Qibla compass screen
- Calendar full month view
- Notifications / azan playback
- Hijri date pulled from JAKIM (replace `islamic-umalqura` locale)
- After-isha next-prayer rollover to tomorrow's fajr

---

## Verification Checklist (run before final commit)

- [ ] `npm run dev` in `frontend/` — no console errors
- [ ] `npm run build` — static export succeeds
- [ ] `npm run test` — coverage ≥80%
- [ ] Visual diff vs `plans/UI sample/design-sample.html` — header, hero, list, nav match
- [ ] Fresh load shows WLY01 immediately, no permission prompt
- [ ] Geolocation button click triggers prompt, success switches zone
- [ ] Geolocation deny shows error banner, default zone still usable
- [ ] Live clock ticks every second
- [ ] Countdown decrements every second
- [ ] Progress bar fills smoothly between prayers
- [ ] Next prayer highlighted gold with badge
- [ ] Past prayers muted with hollow dots
- [ ] Hijri date renders alongside Gregorian
- [ ] All 4 nav tabs reachable, no 404
- [ ] Capacitor sync (`npx cap sync android`) succeeds
- [ ] No `any` types introduced
- [ ] No `console.log` in production code

---

## Handoff Notes for Implementer

1. **Strict phase order.** Each phase commits independently. Do not mix phases.
2. **Verify Tailwind v4 utility generation after Phase 1.** If `bg-bg`/`text-gold` don't work, swap to arbitrary `[var(--color-bg)]` syntax across all components.
3. **Capacitor sync** required after any frontend rebuild for Android: `cd frontend && npm run build && npx cap sync android`.
4. **Type contracts** in `frontend/src/types/index.ts` are owned by frontend agent — mirror backend response shapes. Do not change without backend coordination.
5. **Keep ESM `.js` import extensions** (project is `"type": "module"`).
6. **No backwards compatibility shims.** This is a complete UI rewrite — delete old components fully.
