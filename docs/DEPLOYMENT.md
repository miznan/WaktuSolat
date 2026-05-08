# WaktuSolat - TrueNAS SCALE Deployment Guide

Step-by-step guide to deploy WaktuSolat on TrueNAS SCALE 25.04+ with Docker, Portainer monitoring, and GitHub Actions CI/CD via Tailscale.

---

## What You'll Have When Done

| Service | Port | URL |
|---------|------|-----|
| Frontend (prayer times app) | 80 | `http://<truenas-ip>` |
| Backend API | 3000 | `http://<truenas-ip>:3000` |
| Portainer (Docker monitoring UI) | 9443 | `https://<truenas-ip>:9443` |

---

## Prerequisites

- TrueNAS SCALE 25.04+ (Community Edition)
- Tailscale installed on TrueNAS
- GitHub account with this repo
- SSH access to TrueNAS

---

## Part 1: TrueNAS Apps to Install

### 1.1 Install Docker (if not already available)

TrueNAS SCALE 25.04 ships with Docker support via the Apps system.

1. Go to **Apps** in TrueNAS web UI
2. If prompted, choose a pool for app data (pick your main pool)
3. Docker should be available automatically

Verify via SSH:

```bash
ssh admin@<truenas-ip>
docker --version
docker compose version
```

If `docker` command not found, enable Docker:
- Go to **Apps > Settings > Choose Pool for Apps**
- Select your pool and save
- Wait for initialization

### 1.2 Install Portainer (Docker Monitoring UI)

Portainer is included in the `docker-compose.yml` and starts automatically. No separate TrueNAS app install needed.

After deployment, access at `https://<truenas-ip>:9443`.

**What Portainer gives you:**
- Live container logs (click container > Logs)
- Container status, CPU/memory usage
- Start/stop/restart any container
- View Docker networks and volumes
- Stack management (your docker-compose as a "stack")

### 1.3 Tailscale (already installed)

Since you already have Tailscale on TrueNAS, note your TrueNAS Tailscale IP:

```bash
tailscale ip -4
# Example output: 100.64.0.5
```

Save this IP - you'll need it for GitHub secrets.

---

## Part 2: Create ZFS Datasets

ZFS datasets give you snapshots, compression, and data integrity for the SQLite database.

SSH into TrueNAS:

```bash
ssh admin@<truenas-ip>
```

Create datasets:

```bash
# Create app directory structure
sudo zfs create pool/apps 2>/dev/null || true
sudo zfs create pool/apps/waktusolat 2>/dev/null || true
sudo zfs create pool/apps/waktusolat/data

# Enable compression (SQLite compresses well)
sudo zfs set compression=lz4 pool/apps/waktusolat/data

# Verify
zfs list | grep waktusolat
```

> **Note:** Replace `pool` with your actual pool name. Check with `zpool list`.

Set permissions:

```bash
sudo chmod 755 /mnt/pool/apps/waktusolat/data
```

---

## Part 3: Clone Repo & Configure

### 3.1 Clone the repository

```bash
cd /mnt/pool/apps
git clone https://github.com/miznan/WaktuSolat.git waktusolat
cd waktusolat
```

### 3.2 Create environment file

```bash
cp .env.docker.example .env
```

Edit `.env` with your values:

```bash
nano .env
```

Fill in:

```env
# Your TrueNAS LAN IP (NOT Tailscale IP - this is for devices on your WiFi)
NEXT_PUBLIC_API_URL=http://192.168.0.19:3000

# CORS origins - add all IPs/hostnames that will access the app
ALLOWED_ORIGINS=http://192.168.0.19,http://truenas.local,http://localhost

# Path to ZFS dataset for SQLite persistence
DB_VOLUME_PATH=/mnt/pool/apps/waktusolat/data
```

> **How to find your TrueNAS LAN IP:**
> ```bash
> hostname -I | awk '{print $1}'
> ```

---

## Part 4: First Deploy (Local Build)

For the first time, build images locally on TrueNAS:

```bash
cd /mnt/pool/apps/waktusolat

# Build and start all services
docker compose up -d --build
```

This will take 5-10 minutes on first run because:
1. Docker downloads base images (node:20-slim, nginx:alpine, portainer)
2. Builds backend and frontend images
3. Backend seeds 50+ JAKIM prayer zones on first boot

### Watch the progress

```bash
# Watch all logs
docker compose logs -f

# Watch only backend (seeding progress)
docker compose logs -f backend
```

### Verify everything works

```bash
# Backend health check
curl http://localhost:3000/api/health
# Should return: {"status":"OK","timestamp":"..."}

# Frontend loads
curl -s http://localhost:80/ | head -5
# Should return HTML

# Check all containers are running
docker compose ps
```

### Verify SQLite persistence

```bash
ls -la /mnt/pool/apps/waktusolat/data/
# Should see: waktusolat.db
```

### Access the services

From any device on your network:
- **App:** `http://<truenas-lan-ip>`
- **API:** `http://<truenas-lan-ip>:3000/api/health`
- **Portainer:** `https://<truenas-lan-ip>:9443`

> **Portainer first-time setup:** Create an admin username and password when you first access it.

---

## Part 5: Set Up CI/CD (Auto-Deploy on Git Push)

This makes it so pushing to `main` on GitHub automatically deploys to TrueNAS.

### Flow

```
git push to main
  -> GitHub Actions builds Docker images
  -> Pushes to GitHub Container Registry (GHCR)
  -> Connects to TrueNAS via Tailscale
  -> SSH: pulls new images & restarts containers
```

### 5.1 Create Tailscale OAuth Client

GitHub Actions needs to join your Tailscale network to SSH into TrueNAS.

1. Go to [Tailscale Admin Console](https://login.tailscale.com/admin/settings/oauth)
2. Click **"Generate OAuth Client"**
3. Set these permissions:
   - **Devices: Write** (so the runner can register as a device)
4. Add tag: `tag:ci`
5. Save the **Client ID** and **Client Secret**

### 5.2 Update Tailscale ACLs

In Tailscale Admin Console > Access Controls, add:

```json
{
  "tagOwners": {
    "tag:ci": ["autogroup:admin"]
  },
  "acls": [
    {
      "action": "accept",
      "src": ["tag:ci"],
      "dst": ["<truenas-tailscale-ip>:22"]
    }
  ]
}
```

Replace `<truenas-tailscale-ip>` with your TrueNAS Tailscale IP (e.g., `100.64.0.5`).

### 5.3 Create SSH Key for Deployment

On your local machine:

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f deploy_key -N ""
```

Copy public key to TrueNAS:

```bash
ssh-copy-id -i deploy_key.pub admin@<truenas-ip>
```

Test SSH:

```bash
ssh -i deploy_key admin@<truenas-ip> "echo SSH works"
```

### 5.4 Add GitHub Secrets

Go to your GitHub repo > **Settings** > **Secrets and variables** > **Actions** > **New repository secret**

Add these secrets:

| Secret Name | Value | Where to Get It |
|-------------|-------|-----------------|
| `NEXT_PUBLIC_API_URL` | `http://192.168.0.19:3000` | Your TrueNAS LAN IP + port 3000 |
| `TS_OAUTH_CLIENT_ID` | `tskey-client-...` | Step 5.1 - Tailscale OAuth client ID |
| `TS_OAUTH_SECRET` | `tskey-client-...` | Step 5.1 - Tailscale OAuth secret |
| `TRUENAS_TAILSCALE_IP` | `100.64.0.5` | `tailscale ip -4` on TrueNAS |
| `TRUENAS_USER` | `admin` | Your TrueNAS SSH username |
| `TRUENAS_SSH_KEY` | Contents of `deploy_key` file | `cat deploy_key` (private key, NOT .pub) |

### 5.5 Authenticate GHCR on TrueNAS

TrueNAS needs to pull images from GitHub Container Registry.

Create a GitHub Personal Access Token (PAT):
1. Go to [GitHub Settings > Tokens](https://github.com/settings/tokens?type=beta)
2. Create token with `read:packages` scope
3. On TrueNAS:

```bash
echo "<YOUR_GITHUB_PAT>" | docker login ghcr.io -u miznan --password-stdin
```

> If the repo is **public**, you can skip this - public GHCR images don't need auth.

### 5.6 Test CI/CD

1. Push a commit to `main`:
   ```bash
   git add . && git commit -m "test: trigger CI/CD" && git push
   ```
2. Go to GitHub repo > **Actions** tab
3. Watch the "Build and Deploy" workflow
4. After ~5 min, check TrueNAS:
   ```bash
   docker compose ps
   docker compose logs --tail 20
   ```

---

## Part 6: Ongoing Operations

### View Logs

**Via Portainer (easiest):**
- Open `https://<truenas-ip>:9443`
- Click Containers > waktusolat-backend > Logs

**Via SSH:**

```bash
cd /mnt/pool/apps/waktusolat

# All logs
docker compose logs --tail 100

# Follow backend logs live
docker compose logs -f backend

# Follow frontend logs live
docker compose logs -f frontend
```

### Restart Services

**Via Portainer:** Click container > Restart button

**Via SSH:**

```bash
cd /mnt/pool/apps/waktusolat
docker compose restart          # restart all
docker compose restart backend  # restart one
```

### Manual Deploy (without CI/CD)

```bash
cd /mnt/pool/apps/waktusolat
git pull
docker compose up -d --build
```

Or use the deploy script (after CI has pushed images to GHCR):

```bash
bash scripts/deploy.sh
```

### Update to Specific Version (Rollback)

Each CI build tags images with the git commit SHA:

```bash
cd /mnt/pool/apps/waktusolat

# Find the commit SHA you want to rollback to
# (check GitHub commits page or: git log --oneline)

# Pull specific version
docker pull ghcr.io/miznan/waktusolat-backend:<commit-sha>
docker pull ghcr.io/miznan/waktusolat-frontend:<commit-sha>

# Update docker-compose to use that tag, then:
docker compose up -d --no-build
```

### Backup SQLite Database

ZFS snapshots are the best backup for SQLite:

```bash
# Manual snapshot
sudo zfs snapshot pool/apps/waktusolat/data@backup-$(date +%Y%m%d)

# List snapshots
zfs list -t snapshot | grep waktusolat

# Restore from snapshot (destructive - replaces current data)
sudo zfs rollback pool/apps/waktusolat/data@backup-20260509
```

Set up automatic daily snapshots in TrueNAS:
1. Go to **Data Protection** > **Periodic Snapshot Tasks**
2. Add task for `pool/apps/waktusolat/data`
3. Schedule: Daily, keep 7 snapshots

### Check Disk Usage

```bash
# Docker images
docker system df

# ZFS dataset
zfs list pool/apps/waktusolat/data

# Clean unused Docker data
docker system prune -f
```

---

## Troubleshooting

### Container won't start

```bash
docker compose logs backend    # check for errors
docker compose logs frontend
```

Common issues:
- **Port 80 already in use:** Another TrueNAS app using port 80. Change frontend port in `docker-compose.yml` to `8080:80`
- **Port 3000 already in use:** Change backend port mapping
- **SQLite locked:** Only one backend container can use the DB. Check no duplicate containers: `docker ps -a`

### Backend health check failing

Backend needs up to 2 minutes on first boot to seed all zones. Check logs:

```bash
docker compose logs -f backend
# Watch for "Prayer Times API running on port 3000"
```

### Frontend shows blank page or API errors

The `NEXT_PUBLIC_API_URL` is baked into the frontend at build time. If wrong:

1. Fix the value in `.env` or GitHub secret `NEXT_PUBLIC_API_URL`
2. Rebuild: `docker compose up -d --build frontend`

### Can't access from phone/other devices

- Verify TrueNAS LAN IP: `hostname -I`
- Verify containers are running: `docker compose ps`
- Check firewall: TrueNAS SCALE usually has no firewall by default
- Try from TrueNAS itself: `curl http://localhost:80/`

### CI/CD deploy fails

Check GitHub Actions logs. Common issues:
- **Tailscale connection failed:** Verify OAuth client ID/secret, check ACLs allow `tag:ci` to reach TrueNAS
- **SSH auth failed:** Verify `TRUENAS_SSH_KEY` is the private key (not .pub), SSH is enabled on TrueNAS
- **Docker pull fails:** Run `docker login ghcr.io` on TrueNAS, or make GHCR packages public

### Reset everything

```bash
cd /mnt/pool/apps/waktusolat
docker compose down -v          # stop and remove volumes
docker system prune -af         # clean all images
docker compose up -d --build    # fresh start
```

---

## Architecture Summary

```
Your Phone/Browser (LAN)
  |
  |-- http://192.168.0.19       -> nginx (port 80)  -> static HTML/JS/CSS
  |-- http://192.168.0.19:3000  -> Node.js (port 3000) -> Express API
  |-- https://192.168.0.19:9443 -> Portainer (monitoring)

GitHub push to main
  -> GitHub Actions (build images)
  -> GHCR (store images)
  -> Tailscale (network tunnel)
  -> TrueNAS SSH (pull & restart)

Data:
  /mnt/pool/apps/waktusolat/data/waktusolat.db  (ZFS, snapshotted)
```
