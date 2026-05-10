# Backend JAKIM API Redesign — Progress Tracker

**Plan:** `plans/backend-jakim-api-redesign.md`
**Branch:** `release/v2.0.0`
**Worktree:** `.claude/worktrees/happy-dubinsky-4913ce`

## Phases (DONE)

- [x] **Phase 1** — Create `backend/src/services/jakimClient.ts` (correct JAKIM URL, response parser)
  - Commit: `72f45c0` — `feat(backend): add jakimClient with correct e-Solat API endpoint`
- [x] **Phase 2** — Add `seed_log` table + prepared statements to `backend/src/services/db.ts`
  - Commit: `b1fd4f3` — `feat(backend): add seed_log table for cron tracking`
- [x] **Phase 3** — Migrate `backend/src/services/calendarService.ts` to jakimClient + seed tracking
  - Commit: `f6e932f` — `feat(backend): migrate calendarService to jakimClient with seed tracking`
- [x] **Phase 4** — Rewrite `backend/src/routes/prayerTimes.ts` (remove Firebase, add on-demand fetch)
  - Commit: `597c84b` — `refactor(backend): remove Firebase from prayer routes, add on-demand cache fetch`
- [x] **Phase 5** — Update `backend/src/index.ts` (remove Firebase init, enhance health endpoint)
  - Commit: `e161a7d` — `refactor(backend): remove Firebase init, enhance health endpoint with seed status`
- [x] **Phase 6** — Create `backend/src/services/alertService.ts` + wire into calendarService
  - Commit: `cfe9b3d` — `feat(backend): add alertService for cron seed notifications`
- [x] **Phase 7** — Clean up dead code (strip jakimService, delete firebase.ts)
  - Commit: `198f7f0` — `refactor(backend): remove dead jakimService functions and Firebase service`
- [x] **Phase 8** — Remove dead JAKIM URL from frontend
  - Commit: `0ab771c` — `fix(frontend): remove dead JAKIM URL fallback from prayerTimeService`

---

## Phase 9 — Cleanup Deployment Config (NEXT)

TrueNAS Docker deployment plan **still applicable**. Backend Dockerfile + docker-compose.yml + nginx config all compatible with new code. Only 2 small gaps:

- [ ] **9.1** Remove `firebase-admin` from `backend/package.json` deps (no longer used after Phase 7)
  ```bash
  cd backend && npm uninstall firebase-admin
  ```
- [ ] **9.2** Add `ALERT_WEBHOOK_URL` to `docker-compose.yml` backend env section
  ```yaml
  environment:
    - NODE_ENV=production
    - PORT=3000
    - DB_PATH=/app/data/waktusolat.db
    - ALLOWED_ORIGINS=${ALLOWED_ORIGINS:-http://localhost}
    - ALERT_WEBHOOK_URL=${ALERT_WEBHOOK_URL:-}
  ```
- [ ] **9.3** Commit: `chore(deploy): remove firebase-admin dep, add ALERT_WEBHOOK_URL to compose`

---

## Phase 10 — Local Verification

- [ ] **10.1** Type check both backend + frontend
  ```bash
  cd backend && npx tsc --noEmit
  cd frontend && npx tsc --noEmit
  ```
- [ ] **10.2** Boot backend, watch logs for boot seed completion (~30s for 54 zones × 500ms)
  ```bash
  cd backend && npm run dev
  ```
  Expected log lines:
  - `[SEED] DB empty, starting boot seed...`
  - `[JAKIM] Fetching month for zone WLY01` (×54 zones)
  - `[SEED] WLY01 2026-5: N days OK`
  - `[SEED] Complete: 54/54 OK, trigger=boot`
  - `[ALERT] No ALERT_WEBHOOK_URL configured, skipping`
- [ ] **10.3** Health check — confirm `lastSeed.zonesSuccess === 54`
  ```bash
  curl http://localhost:3000/api/health
  ```
- [ ] **10.4** Today endpoint — cache hit
  ```bash
  curl "http://localhost:3000/api/prayer-times/today?zone=WLY01"
  ```
  Expected: `{ zone: "WLY01", date: "2026-05-10", imsak: "05:49", ..., source: "cache" }`
- [ ] **10.5** Month endpoint
  ```bash
  curl "http://localhost:3000/api/prayer-times?zone=WLY01&year=2026&month=5"
  ```
- [ ] **10.6** Refresh endpoint — force re-fetch
  ```bash
  curl -X POST http://localhost:3000/api/prayer-times/refresh \
    -H "Content-Type: application/json" \
    -d '{"zone":"WLY01"}'
  ```
- [ ] **10.7** On-demand fetch — clear DB row, hit `/today`, expect `source: "api"`
  ```bash
  sqlite3 backend/data/waktusolat.db "DELETE FROM prayer_calendar WHERE zone='WLY01' AND day=10"
  curl "http://localhost:3000/api/prayer-times/today?zone=WLY01"
  ```

---

## Phase 11 — Optional: Webhook Alerts

- [ ] **11.1** Pick channel — Discord, Ntfy (zero-config), or Telegram bot
- [ ] **11.2** Set `ALERT_WEBHOOK_URL` in `backend/.env`
  - Discord: `https://discord.com/api/webhooks/<id>/<token>`
  - Ntfy: `https://ntfy.sh/<your-topic>`
  - Telegram: `https://api.telegram.org/bot<token>/sendMessage?chat_id=<id>`
- [ ] **11.3** Restart backend — boot seed alert should fire
- [ ] **11.4** Verify message arrives in chosen channel

---

## Phase 12 — Docker Build Test (Local)

- [ ] **12.1** Copy env template
  ```bash
  cp .env.docker.example .env
  ```
  Edit `.env` — set `NEXT_PUBLIC_API_URL=http://localhost:3000`, `ALLOWED_ORIGINS=http://localhost`, `DB_VOLUME_PATH=./data`, optional `ALERT_WEBHOOK_URL=`
- [ ] **12.2** Build + run all services
  ```bash
  docker compose up -d --build
  ```
- [ ] **12.3** Wait for healthchecks (~120s for backend boot seed)
  ```bash
  docker compose ps
  ```
- [ ] **12.4** Test from container network
  ```bash
  curl http://localhost/api/health
  curl http://localhost
  ```
- [ ] **12.5** Tear down
  ```bash
  docker compose down
  ```

---

## Phase 13 — TrueNAS Deployment

Refer to `docs/DEPLOYMENT.md` — already current and applicable.

- [ ] **13.1** Confirm Tailscale OAuth secrets in GitHub repo Settings → Secrets:
  - `TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET`, `TRUENAS_HOST`, `TRUENAS_USER`, `TRUENAS_SSH_KEY`
- [ ] **13.2** Confirm ZFS dataset on TrueNAS: `/mnt/<pool>/apps/waktusolat/data`
- [ ] **13.3** Open PR to main
  ```bash
  gh pr create --base main --head release/v2.0.0 \
    --title "Backend JAKIM API redesign — v2.0.0" \
    --body "Replaces dead JAKIM URL with working e-Solat API. Removes Firebase. Adds seed_log + cron alerts. See plans/backend-jakim-api-redesign.md."
  ```
- [ ] **13.4** Merge PR — GitHub Actions deploy.yml triggers Tailscale-tunnel deploy
- [ ] **13.5** Verify on TrueNAS via Portainer (`https://truenas.local:9443`)
  - Backend container healthy
  - Frontend container healthy
  - Logs show successful boot seed
- [ ] **13.6** Smoke test public-facing app
  ```bash
  curl http://truenas.local/api/health
  curl "http://truenas.local/api/prayer-times/today?zone=WLY01"
  ```

---

## Key Context

- node_modules junctions (worktree → main): `backend/node_modules`, `frontend/node_modules`
- JAKIM URL: `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat`
- Status check: `status === "OK!"`
- Time strip: `"05:49:00"` → `"05:49"`
- Date parse: `"10-May-2026"` → `{ year: 2026, month: 5, day: 10 }`
- Cron schedule: `0 0 25 * *` (25th of each month, midnight)
- Boot seed time: ~30s (54 zones × 500ms rate limit)
- Healthcheck `start_period: 120s` accounts for boot seed
