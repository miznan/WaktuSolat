<!-- Use this file to provide workspace-specific custom instructions to Copilot. -->

# WaktuSolat Copilot Instructions

## Architecture & Key Concepts

**Monorepo Structure**: Workspace has `frontend/` (React Native), `backend/` (Express.js), and shared `docs/`. Use npm workspaces for dependency management.

**Data Layer**: Firebase Firestore is the single source of truth for prayer times. Backend fetches from JAKIM API on-demand and caches in Firestore. Frontend caches locally (AsyncStorage) with 24-hour TTL for offline support.

**Location Flow**: Device requests geolocation → Backend maps coordinates to JAKIM prayer zone → Fetch/cache prayer times from Firestore → Display in React Native UI.

## Critical Files & Patterns

### Frontend (React Native)
- **Main screens**: [PrayerTimesScreen.js](frontend/src/screens/PrayerTimesScreen.js) (display + refresh), [SettingsScreen.js](frontend/src/screens/SettingsScreen.js) (user prefs)
- **Service layer**: [locationService.js](frontend/src/services/locationService.js) (geolocation, reverse geocoding), [prayerTimeService.js](frontend/src/services/prayerTimeService.js) (API calls, caching)
- **Caching pattern**: Check AsyncStorage first, fall back to API on cache miss, serve stale cache on API error (lines 17-48 in prayerTimeService.js)
- **Error handling**: Always show user-friendly errors in UI; log details to console

### Backend (Node.js/Express)
- **Entry point**: [index.js](backend/src/index.js) (server setup, Firebase init, CORS)
- **Prayer times route**: [routes/prayerTimes.js](backend/src/routes/prayerTimes.js) (GET for fetch+cache, POST for refresh)
- **JAKIM service**: [jakimService.js](backend/src/services/jakimService.js) (API fetch, zone mapping, format parsing)
- **Firebase wrapper**: [services/firebase.js](backend/src/services/firebase.js) (Firestore read/write operations)

### Important Implementation Notes
- **Zone mapping incomplete**: `getZoneFromCoordinates()` currently defaults to 'WP' (KL). Expand with proper state/district GeoJSON for production.
- **JAKIM API unreliable**: No official API docs; reverse-engineered from e-solat.gov.my. May need to switch to HTML parsing if endpoint changes.
- **Offline-first**: Both frontend and backend support stale-cache serving. Prayer times rarely change; 24-hour cache is safe.

## Development Workflow

**Start local development:**
```bash
npm install                    # Install both workspace dependencies
npm run dev                    # Backend + frontend concurrently
# Backend: http://localhost:3000
# Frontend: Expo DevTools (iOS/Android/Web options)
```

**Test API endpoint:**
```bash
curl "http://localhost:3000/api/prayer-times?lat=3.1357&lng=101.6880&location=KL"
```

**Build Android APK:** `npm run build:android`

## Code Standards

- **Async/await pattern**: Use async/await consistently, not .then() chains
- **Error boundaries**: Wrap API calls in try-catch; always provide fallback UI states (loading, error, empty)
- **Naming**: Use descriptive names (e.g., `fetchPrayerTimes`, not `getPtr`); follow camelCase for JS
- **Comments**: Document non-obvious logic, especially prayer time formatting and zone mapping
- **No hardcoded secrets**: All credentials in `.env` files (never commit)

## Debugging Tips

- **Frontend logs**: Use `console.log()` and check Expo terminal output or Flipper
- **Backend logs**: Check terminal output; add `console.error()` in catch blocks
- **Location issues**: Verify device has location permission; test with known coordinates
- **Cache issues**: Clear AsyncStorage via SettingsScreen "Clear Cache" button
- **API unreachable**: Verify backend running on port 3000; check CORS origin in .env

## When Adding Features

1. **Add new prayer zone**: Update `getZoneFromCoordinates()` in jakimService.js; test with real coordinates
2. **Change caching strategy**: Update `CACHE_DURATION` in prayerTimeService.js and test with old cache
3. **New API endpoint**: Add route in backend, implement service function, call from frontend with error handling
4. **New UI screen**: Create in frontend/src/screens/, add route to App.js navigation, implement service calls
5. **Database changes**: Update Firestore schema in firebase.js, test read/write in backend first

## Common Gotchas

- Firebase requires JSON private key in correct format (watch for `\n` escaping in .env)
- React Native Geolocation requires Android/iOS permissions in app.json + runtime request
- Expo location accuracy varies; use `Balanced` for reasonable speed/accuracy tradeoff
- JAKIM times are in 24-hour format; format for display in PrayerTimesScreen
- AsyncStorage has size limits (~5MB); don't cache large objects without cleanup

## Firebase Configuration

Firestore structure:
```
/prayer-times
  /[location-name]
    imsak: "05:45"
    fajr: "06:00"
    dhuhr: "13:00"
    asr: "16:15"
    maghrib: "19:30"
    isha: "20:45"
    updatedAt: timestamp
    location: "KL"
```

Set Firestore rules to allow mobile client reads (user authentication can be added later).

## Performance Considerations

- Cache locally to reduce API calls (most apps make <10 prayer time requests/day)
- Location reverse-geocoding only on first app open (then cache)
- Don't fetch prayer times on every screen navigation (cache hit)
- Consider pagination if adding historical/future dates to prayer times

## References for Developers

- **Geolocation edge cases**: Review locationService.js for permission handling patterns
- **JAKIM unreliability**: Check jakimService.js comments; may need HTML parser fallback
- **State management**: Currently using React hooks + AsyncStorage (no Redux); suitable for current complexity
- **Testing**: Add Jest tests in backend/, React Native Testing Library tests in frontend/ as needed
