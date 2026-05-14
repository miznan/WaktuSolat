# WaktuSolat — Frontend

Next.js 16 static-export app wrapped to Android via Capacitor v8.

---

## Development

```bash
npm run dev        # starts on http://localhost:3001
```

---

## Building the Android APK

### Prerequisites (install once on your machine)

| Tool | Where to get |
|---|---|
| Node.js 18+ | https://nodejs.org |
| JDK 17 | https://adoptium.net |
| Android SDK | Android Studio → SDK Manager, or `cmdline-tools` standalone |
| `ANDROID_HOME` env var | Must point to your Android SDK folder |

Android SDK packages needed (install via `sdkmanager`):
- `platform-tools`
- `platforms;android-34`
- `build-tools;34.0.0`

---

### Step 1 — Create `.env.production`

Create the file `frontend/.env.production` (gitignored, create manually):

```
NEXT_PUBLIC_API_URL=http://192.168.0.16:3000
```

> This bakes the backend LAN IP into the static bundle. The APK uses this to call your home NAS backend.

---

### Step 2 — Build the Next.js static export

```bash
# from the frontend/ folder
npm install
npm run build
```

This produces the `out/` folder (the static site).

---

### Step 3 — Sync to the Android project

```bash
npx cap sync android
```

This copies `out/` into the Android WebView assets.

---

### Step 4 — Compile the APK

**Windows:**
```bat
cd android
gradlew.bat assembleDebug
```

**macOS / Linux:**
```bash
cd android
./gradlew assembleDebug
```

The APK will be at:
```
frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

---

### Step 5 — Install on your phone

1. Copy the APK to your phone (USB, email, cloud share — any method)
2. On the phone, go to **Settings → Install unknown apps** and allow your file manager
3. Open the APK file → Install
4. Open WaktuSolat — make sure your phone is on the same WiFi as the NAS

> A "unknown developer" warning is normal for a debug-signed APK. This is fine for personal use.

---

### Rebuilding after code changes

Every time you change frontend code and want a fresh APK:

```bash
npm run build
npx cap sync android
cd android && gradlew.bat assembleDebug   # or ./gradlew on Mac/Linux
```

---

## Backend setup (NAS)

The app calls the backend directly from the phone — nginx does **not** proxy `/api`.

In your NAS `backend/.env`, set:
```
ALLOWED_ORIGINS=http://192.168.0.16:8080,capacitor://localhost
```

Then restart the backend container:
```bash
docker compose up -d --build
```

---

## Web (browser) access

Visit `http://192.168.0.16:8080` on any device on your home network. No install needed.
