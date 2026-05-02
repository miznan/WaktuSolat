# API Documentation

## Base URL

```
http://localhost:3000/api
```

## Endpoints

### Prayer Times

#### GET `/prayer-times`

Fetch prayer times for a location. Returns cached data if available, otherwise fetches from JAKIM.

**Query Parameters:**
- `lat` (required): Latitude
- `lng` (required): Longitude
- `location` (required): Location name (for caching)

**Example:**

```bash
curl "http://localhost:3000/api/prayer-times?lat=3.1357&lng=101.6880&location=KL"
```

**Response:**

```json
{
  "imsak": "05:45",
  "fajr": "06:00",
  "dhuhr": "13:00",
  "asr": "16:15",
  "maghrib": "19:30",
  "isha": "20:45",
  "updatedAt": "2024-01-14T10:30:00Z",
  "location": "KL"
}
```

#### POST `/prayer-times/refresh`

Manually refresh prayer times from JAKIM and update Firestore cache.

**Request Body:**

```json
{
  "location": "KL",
  "lat": 3.1357,
  "lng": 101.6880
}
```

**Response:**

```json
{
  "success": true,
  "message": "Prayer times updated",
  "data": {
    "imsak": "05:45",
    "fajr": "06:00",
    ...
  }
}
```

### Location

#### POST `/location/reverse-geocode`

Convert coordinates to human-readable location name.

**Request Body:**

```json
{
  "lat": 3.1357,
  "lng": 101.6880
}
```

**Response:**

```json
{
  "coordinates": { "lat": 3.1357, "lng": 101.6880 },
  "location": "3.1357, 101.6880",
  "zone": "WP"
}
```

### Health Check

#### GET `/health`

Check if API server is running.

**Example:**

```bash
curl http://localhost:3000/api/health
```

**Response:**

```json
{
  "status": "OK",
  "timestamp": "2024-01-14T10:30:00Z"
}
```

## Error Handling

All endpoints return error responses in this format:

```json
{
  "error": "Error message describing what went wrong"
}
```

**Common Status Codes:**
- `200` - Success
- `400` - Bad request (missing required parameters)
- `500` - Server error

## Rate Limiting

Currently no rate limiting. In production, add rate limiting to:
- Prevent JAKIM API abuse
- Reduce Firebase quota usage

## Caching Behavior

| Endpoint | Cache Duration | Cache Location |
|----------|-----------------|-----------------|
| `/prayer-times` | 24 hours | Firestore + Frontend AsyncStorage |
| `/prayer-times/refresh` | 24 hours | Firestore + Frontend AsyncStorage |
| `/location/reverse-geocode` | 24 hours | Frontend AsyncStorage |

## JAKIM API Notes

- Direct JAKIM API calls are wrapped in error handling
- If JAKIM is unavailable, Firestore cache is served
- JAKIM response format is not officially documented
- Zone codes are mapped from coordinates (currently KL-only)

## Frontend Integration

See [prayerTimeService.js](../frontend/src/services/prayerTimeService.js) for client-side usage:

```javascript
import { fetchPrayerTimes } from '../services/prayerTimeService';

const times = await fetchPrayerTimes(3.1357, 101.6880, 'KL');
```

## Testing Endpoints

Use Thunder Client, Postman, or curl:

```bash
# Get prayer times
curl -X GET "http://localhost:3000/api/prayer-times?lat=3.1357&lng=101.6880&location=KL"

# Refresh prayer times
curl -X POST http://localhost:3000/api/prayer-times/refresh \
  -H "Content-Type: application/json" \
  -d '{"location":"KL","lat":3.1357,"lng":101.6880}'

# Reverse geocode
curl -X POST http://localhost:3000/api/location/reverse-geocode \
  -H "Content-Type: application/json" \
  -d '{"lat":3.1357,"lng":101.6880}'

# Health check
curl http://localhost:3000/api/health
```
