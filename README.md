# WaktuSolat - Prayer Times Android App

A full-stack Android application that provides accurate Islamic prayer times based on JAKIM (Malaysian Islamic Development Department) data with automatic location detection.

## Architecture Overview

**Three-tier architecture:**
- **Frontend**: React Native (cross-platform iOS/Android)
- **Backend**: Node.js/Express (prayer times API, data sync)
- **Database**: Firebase Firestore (centralized prayer times data, offline support)

### Data Flow

```
Device Location → Backend (reverse geocode to zone)
              ↓
         JAKIM API fetch
              ↓
         Firebase Firestore cache
              ↓
         React Native client (display)
```

## Project Structure

```
├── frontend/                          # React Native Expo app
│   ├── src/
│   │   ├── screens/
│   │   │   ├── PrayerTimesScreen.js  # Main prayer times display
│   │   │   └── SettingsScreen.js     # User preferences
│   │   └── services/
│   │       ├── locationService.js    # Geolocation & reverse geocoding
│   │       └── prayerTimeService.js  # API calls & local caching
│   ├── App.js                        # Navigation setup
│   └── app.json                      # Expo configuration
│
├── backend/                           # Express API server
│   ├── src/
│   │   ├── index.js                  # Server entry point
│   │   ├── routes/
│   │   │   ├── prayerTimes.js        # GET/POST prayer times endpoints
│   │   │   └── location.js           # Location service endpoints
│   │   └── services/
│   │       ├── firebase.js           # Firestore operations
│   │       └── jakimService.js       # JAKIM API integration
│   └── package.json
│
├── docs/                              # Documentation
├── .github/copilot-instructions.md   # This file
└── package.json                       # Monorepo workspace config
```

## Quick Start

### Prerequisites
- Node.js 18+
- Firebase project (Firestore + Authentication)
- Expo CLI: `npm install -g expo-cli`

### Installation

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Firebase:**
   - Create a Firebase project at [firebase.google.com](https://firebase.google.com)
   - Backend: Copy `.env.example` to `.env` and fill in Firebase credentials
   - Frontend: Copy `.env.example` to `.env` with Firebase web config

3. **Start development:**
   ```bash
   # Terminal 1: Backend API
   npm run backend:dev

   # Terminal 2: Frontend
   npm run frontend:start
   ```

4. **Build Android APK:**
   ```bash
   npm run build:android
   ```

## Key Design Patterns

### 1. **Caching Strategy**
- Prayer times cached locally (24-hour TTL)
- Location cached to reduce repeated geocoding
- Offline support: stale cache served on API failure
- File: [frontend/src/services/prayerTimeService.js](frontend/src/services/prayerTimeService.js#L17)

### 2. **Location Detection**
- Auto-request fine location permission on app start
- Reverse geocode to human-readable location name
- Map coordinates to JAKIM prayer zones (expandable)
- File: [frontend/src/services/locationService.js](frontend/src/services/locationService.js)

### 3. **JAKIM Integration**
- Fetch prayer times via JAKIM API (POST to e-solat.gov.my)
- Store in Firestore for centralized updates
- Backend can refresh on schedule (node-cron)
- File: [backend/src/services/jakimService.js](backend/src/services/jakimService.js)

### 4. **Error Handling**
- API failures gracefully fall back to cache
- Permission denials show actionable error messages
- Health check endpoint (`/api/health`) for startup validation
- Files: [backend/src/index.js](backend/src/index.js#L25), [frontend/src/screens/PrayerTimesScreen.js](frontend/src/screens/PrayerTimesScreen.js#L46)

## Development Workflows

### Running Locally

**Backend only (with mock data):**
```bash
cd backend && npm run dev
# Server runs on http://localhost:3000
```

**Frontend only (with remote API):**
```bash
cd frontend && npm start
# Choose Android/iOS/Web
```

**Full stack:**
```bash
npm run dev  # Runs both concurrently
```

### Testing Prayer Times Fetch

```bash
# Terminal: Query API directly
curl "http://localhost:3000/api/prayer-times?lat=3.1357&lng=101.6880&location=KL"

# Response includes: imsak, fajr, dhuhr, asr, maghrib, isha times
```

### Building for Production

1. **Update JAKIM zone mapping:**
   - Current: Simplified KL-only mapping in [jakimService.js](backend/src/services/jakimService.js#L32)
   - Needs expansion with actual state/district boundaries
   
2. **Build APK:**
   ```bash
   npm run build:android
   # Or with Expo:
   eas build --platform android
   ```

3. **Deploy backend:**
   - Firebase Cloud Functions, Heroku, or AWS Lambda
   - Environment variables for Firebase credentials
   - Enable CORS for mobile client origins

## Critical Implementation Notes

### JAKIM API Reliability
- e-solat.gov.my doesn't have official API documentation
- Current implementation uses POST to `/webuser/landing/do/getJsonSchedule`
- May need to update if JAKIM changes endpoint structure
- Alternative: Parse HTML response if API becomes unavailable

### Zone Code Mapping
The `getZoneFromCoordinates()` function is incomplete. Requires:
- State/district GeoJSON boundaries
- Proper geospatial queries (e.g., point-in-polygon)
- Mapping all 14 Malaysian zones to JAKIM codes (WP, SBH, SGR, KDH, KTN, TRG, PHG, PRK, KUL, AOR, JHR, MLK, SLG)

### Offline-First Architecture
- Prayer times in AsyncStorage = weeks of offline access
- Location name cached (24h)
- Backend only needed for updates/sync

### Firebase Costs
- Free tier covers typical usage (read/write limits)
- Set up Firestore security rules to allow read-only mobile client access
- Consider data retention policies for historical prayer times

## Environment Variables

### Backend (.env)
```
PORT=3000
NODE_ENV=development
FIREBASE_PROJECT_ID=...
FIREBASE_PRIVATE_KEY=... (newlines as \n)
FIREBASE_CLIENT_EMAIL=...
JAKIM_API_URL=https://www.e-solat.gov.my/
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8081
API_BASE_URL=http://localhost:3000
```

### Frontend (.env)
```
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
```

## Dependencies Overview

**Frontend (React Native):**
- `expo` - Development & build environment
- `expo-location` - Geolocation & reverse geocoding
- `firebase` - Firestore client
- `@react-navigation/*` - Tab/screen navigation
- `axios` - HTTP client
- `date-fns` - Date formatting

**Backend (Node.js):**
- `express` - Web framework
- `firebase-admin` - Firestore server SDK
- `axios` - HTTP client for JAKIM
- `node-cron` - Scheduled data sync
- `cors` - Cross-origin requests for mobile

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "API server not accessible" | Check backend running on port 3000 |
| Empty prayer times | JAKIM zone mapping incomplete for your location |
| Location permission denied | User rejected permission in OS settings |
| Firebase auth errors | Check `.env` credentials match Firebase console |
| APK build fails | Run `npm install` in both frontend & backend |

## Next Steps

- [ ] Implement remaining JAKIM zones (currently KL-only)
- [ ] Add prayer time notifications (background service)
- [ ] Multi-language support (EN/MS/AR)
- [ ] Add iCal export for calendar sync
- [ ] Implement user accounts for custom location lists
- [ ] Add prayer direction (Qibla) compass
- [ ] Push notifications via Firebase Cloud Messaging

## References

- JAKIM e-Solat: https://www.e-solat.gov.my
- Expo Documentation: https://docs.expo.dev
- Firebase Firestore: https://firebase.google.com/docs/firestore
- React Native: https://reactnative.dev
