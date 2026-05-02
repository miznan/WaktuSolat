# Getting Started with WaktuSolat

This guide walks you through setting up the WaktuSolat prayer times application locally.

## Prerequisites

- **Node.js 18+** - Download from [nodejs.org](https://nodejs.org)
- **npm 9+** (comes with Node.js)
- **Expo CLI** - Install globally: `npm install -g expo-cli`
- **Firebase Project** - Create at [firebase.google.com](https://firebase.google.com)
- **Android/iOS Emulator or Physical Device** (for testing mobile app)

## Step 1: Clone and Install

```bash
git clone <repository-url>
cd WaktuSolat
npm install
```

This installs dependencies for both frontend and backend (monorepo setup).

## Step 2: Firebase Setup

### Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Create Project"
3. Enable Firestore Database
4. Enable Authentication (optional for Phase 2)

### Get Backend Credentials

1. Project Settings → Service Accounts
2. Generate new private key (JSON)
3. Copy the JSON content

### Create `.env` file (Backend)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=copy-from-json-key-file
FIREBASE_CLIENT_EMAIL=copy-from-json-key-file
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8081
```

**Important**: When copying `FIREBASE_PRIVATE_KEY`, preserve the newline characters (keep `\n` as is).

### Get Frontend Credentials

1. Project Settings → General → Your Apps → Web
2. Copy the Firebase configuration object

Create `frontend/.env`:

```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-auth-domain
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-storage-bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
EXPO_PUBLIC_FIREBASE_APP_ID=your-app-id
```

## Step 3: Start Development

### Option A: Full Stack (Recommended)

```bash
npm run dev
```

This starts both backend and frontend concurrently:
- Backend API: `http://localhost:3000`
- Frontend: Expo DevTools (follow terminal instructions)

### Option B: Backend Only

```bash
npm run backend:dev
```

API runs on `http://localhost:3000`. Test with:

```bash
curl "http://localhost:3000/api/health"
```

### Option C: Frontend Only

```bash
npm run frontend:start
```

Choose your platform:
- `i` - iOS Simulator
- `a` - Android Emulator
- `w` - Web Browser
- `e` - Expo Go App (install from App Store/Play Store)

## Step 4: Test the App

### In Expo Go (Easiest)

1. Install **Expo Go** app on your phone
2. Scan the QR code from `npm run frontend:start`
3. App loads on your device
4. Grant location permission when prompted
5. See prayer times for your location

### In Emulator

- **Android**: `npm run android` (requires Android Studio)
- **iOS**: `npm run ios` (macOS only)

## Step 5: Build Android APK

```bash
npm run build:android
```

Note: Requires Expo account and EAS CLI setup. Follow on-screen prompts.

## Troubleshooting

### "API server not accessible"

```bash
# Check if backend is running
curl http://localhost:3000/api/health
# Should return: {"status":"OK","timestamp":"..."}
```

**Fix**: Ensure backend is running (`npm run backend:dev`)

### "FIREBASE_PRIVATE_KEY is invalid"

Check `backend/.env`:
- Copy entire key including `-----BEGIN/END-----`
- Keep `\n` in the private key (don't replace with actual newlines)

### App shows "Location permission denied"

- Grant location permission in device settings
- Restart app
- For emulator: Set GPS coordinates in Android Studio

### Build fails with "Module not found"

```bash
npm install
cd frontend && npm install
cd ../backend && npm install
```

## File Structure Reference

```
├── frontend/          React Native Expo app
│  ├── src/screens/    UI screens (PrayerTimesScreen, SettingsScreen)
│  ├── src/services/   API & location services
│  └── App.js          Navigation setup
├── backend/           Express API server
│  ├── src/routes/     API endpoints
│  ├── src/services/   Firebase & JAKIM services
│  └── index.js        Server entry point
└── docs/              Documentation
```

## Next: Development Guide

See [README.md](../README.md) for:
- Architecture overview
- API documentation
- Caching strategies
- Adding features

## Support

- **Firebase Issues**: Check [Firebase Documentation](https://firebase.google.com/docs)
- **Expo Issues**: Check [Expo Documentation](https://docs.expo.dev)
- **JAKIM Data**: Visit [e-solat.gov.my](https://www.e-solat.gov.my)
