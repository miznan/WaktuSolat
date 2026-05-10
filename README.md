# WaktuSolat - Malaysian Prayer Times App

Full-stack app providing accurate Islamic prayer times from JAKIM (Malaysian Islamic Development Department). Backend caches all 54 JAKIM zones in SQLite, frontend served as static site via nginx.

## Architecture

```
Frontend (Next.js static export → nginx)
  → GET /api/prayer-times/today?zone=SGR01
      → SQLite cache (prayer_calendar table)
      → JAKIM e-Solat API on cache miss
```

| Layer | Tech | Purpose |
|-------|------|---------|
| Frontend | Next.js 16 + Tailwind v4 | Static PWA, dark luxury UI |
| Backend | Express + TypeScript (ESM) | API proxy, SQLite cache, cron |
| Database | SQLite (better-sqlite3) | Prayer calendar + seed logs |
| Deployment | Docker + nginx | TrueNAS SCALE / any Docker host |
| CI/CD | GitHub Actions + Tailscale | Auto-deploy on push to main |
| Monitoring | Portainer CE | Container logs, status, management |

## Project Structure

```
├── backend/                    # Express API server (TypeScript, ESM)
│   └── src/
│       ├── index.ts           # App entry, route mounting, boot seed
│       ├── routes/
│       │   ├── prayerTimes.ts # /today, /, /refresh endpoints
│       │   ├── location.ts    # /resolve-zone (coordinates → zone)
│       │   └── admin.ts       # /seed-calendar (manual trigger)
│       └── services/
│           ├── jakimClient.ts # JAKIM e-Solat HTTP client
│           ├── calendarService.ts # Seed logic, cron, on-demand fetch
│           ├── alertService.ts # Webhook notifications for cron
│           ├── jakimService.ts # Zone coordinate mapping
│           └── db.ts          # SQLite schema + prepared statements
│
├── frontend/                   # Next.js 16 static export
│   └── src/
│       ├── app/               # App Router pages
│       ├── components/        # UI components
│       ├── hooks/             # useLocation, usePrayerTimes
│       ├── services/          # API client, prayer time service
│       ├── lib/               # Cache, theme, utilities
│       └── types/             # TypeScript interfaces
│
├── docker-compose.yml          # Backend + Frontend + Portainer
├── .github/workflows/deploy.yml # CI/CD pipeline
├── scripts/deploy.sh           # Manual deploy script
├── docs/DEPLOYMENT.md          # TrueNAS setup guide
└── plans/                      # Implementation plans
```

## Quick Start

### Prerequisites

- Node.js 20+
- npm 9+

### Local Development

```bash
# Backend
cd backend
cp .env.example .env
npm install
npm run dev          # http://localhost:3000

# Frontend (separate terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev          # http://localhost:3001
```

### Docker (Production)

```bash
cp .env.docker.example .env
# Edit .env with your LAN IP

docker compose up -d --build
# Frontend: http://localhost
# Backend:  http://localhost:3000
# Portainer: https://localhost:9443
```

## API Endpoints

| Method | Path | Params | Response |
|--------|------|--------|----------|
| GET | `/api/health` | — | `{ status, timestamp, lastSeed }` |
| GET | `/api/prayer-times/today` | `?zone=SGR01` | Today's times for zone |
| GET | `/api/prayer-times` | `?zone=SGR01&year=2026&month=5` | Full month data |
| POST | `/api/prayer-times/refresh` | `{ zone, year, month }` | Force re-fetch from JAKIM |
| POST | `/api/location/resolve-zone` | `{ lat, lng }` | Zone code from coordinates |
| POST | `/api/admin/seed-calendar` | `{ year, month }` | Seed all zones for month |

### Example

```bash
curl "http://localhost:3000/api/prayer-times/today?zone=WLY01"
```

```json
{
  "zone": "WLY01",
  "date": "2026-05-10",
  "imsak": "05:49",
  "fajr": "05:59",
  "syuruk": "07:07",
  "dhuhr": "13:13",
  "asr": "16:32",
  "maghrib": "19:17",
  "isha": "20:28",
  "source": "cache"
}
```

## JAKIM e-Solat Integration

**API:** `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat`

- Supports `today`, `week`, `month`, `year` periods
- 54 zones covering all Malaysian states
- Backend seeds current month on boot, cron fetches next month on 25th
- On-demand fetch for cache misses (no user-facing failure)
- Rate limited: 500ms between zone requests

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `PORT` | No | `3000` | Server port |
| `DB_PATH` | No | `./data/waktusolat.db` | SQLite path |
| `ALLOWED_ORIGINS` | No | `*` | CORS origins |
| `ALERT_WEBHOOK_URL` | No | — | Cron alert webhook (Discord/Ntfy/Telegram) |

### Frontend (`frontend/.env.local`)

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:3000` | Backend URL |

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full TrueNAS SCALE setup guide covering:
- Docker + Portainer installation
- ZFS datasets for SQLite persistence
- GitHub Actions CI/CD via Tailscale
- Monitoring and troubleshooting

## Cron & Alerts

Monthly cron runs on 25th — seeds next month for all 54 zones. After completion:
- Results logged to `seed_log` table
- Webhook notification sent (if `ALERT_WEBHOOK_URL` configured)
- Failed zones auto-retry once after 5 min
- Health endpoint shows last seed status

Supported alert channels:
- Discord webhook
- Ntfy topic
- Telegram bot
- Any generic webhook (POST JSON)

## Zone Codes

54 JAKIM zones, format: `[STATE][NUMBER]` (e.g., `WLY01`, `SGR03`, `SBH07`)

| State | Zones | Region |
|-------|-------|--------|
| WLY | 01-02 | Wilayah Persekutuan (KL, Putrajaya, Labuan) |
| SGR | 01-03 | Selangor |
| JHR | 01-05 | Johor |
| PHG | 01-07 | Pahang |
| PRK | 01-07 | Perak |
| KDH | 01-07 | Kedah |
| SBH | 01-07 | Sabah |
| SWK | 01-09 | Sarawak |
| KTN | 01-02 | Kelantan |
| TRG | 01-04 | Terengganu |
| NGS | 01-03 | Negeri Sembilan |
| MLK | 01 | Melaka |
| PNG | 01 | Pulau Pinang |
| PRL | 01 | Perlis |

## References

- JAKIM e-Solat: https://www.e-solat.gov.my
- API endpoint: `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat`
- Next.js: https://nextjs.org
- Capacitor: https://capacitorjs.com
