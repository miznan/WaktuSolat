# Deployment Guide

## Overview

WaktuSolat has two main components to deploy:

1. **Backend API** (Node.js/Express) - Serves prayer times data
2. **Frontend App** (React Native/Android APK) - Mobile application

## Backend Deployment

### Option 1: Firebase Cloud Functions (Recommended)

**Advantages**: Free tier, scales automatically, integrates with Firestore

1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```

2. Initialize Firebase in backend:
   ```bash
   firebase init functions
   ```

3. Deploy:
   ```bash
   firebase deploy --only functions
   ```

### Option 2: Heroku

**Advantages**: Simple deployment, good for prototyping

1. Create `Procfile`:
   ```
   web: node src/index.js
   ```

2. Push to Heroku:
   ```bash
   heroku create waktusolat-api
   heroku config:set FIREBASE_PROJECT_ID=...
   heroku config:set FIREBASE_PRIVATE_KEY=...
   git push heroku main
   ```

### Option 3: AWS Lambda

Use serverless framework:

```bash
npm install -g serverless
serverless deploy
```

### Option 4: Docker + Cloud Run

1. Create `Dockerfile`:
   ```dockerfile
   FROM node:18
   WORKDIR /app
   COPY package*.json ./
   RUN npm install
   COPY . .
   EXPOSE 3000
   CMD ["node", "src/index.js"]
   ```

2. Deploy to Google Cloud Run:
   ```bash
   gcloud builds submit --tag gcr.io/PROJECT_ID/waktusolat
   gcloud run deploy waktusolat --image gcr.io/PROJECT_ID/waktusolat
   ```

## Frontend Deployment

### Build Android APK

```bash
npm run build:android
```

Or with Expo:

```bash
eas build --platform android
```

The APK can then be:
- Uploaded to Google Play Store
- Distributed directly to testers

### Build for iOS

```bash
eas build --platform ios
```

Upload to App Store using Xcode.

## Environment Variables

### Backend

Set these on your hosting platform:

```
FIREBASE_PROJECT_ID=your-id
FIREBASE_PRIVATE_KEY=your-key
FIREBASE_CLIENT_EMAIL=your-email
NODE_ENV=production
ALLOWED_ORIGINS=https://yourdomain.com
API_BASE_URL=https://api.yourdomain.com
```

### Frontend

Update `.env` before building:

```
EXPO_PUBLIC_API_URL=https://api.yourdomain.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-id
EXPO_PUBLIC_FIREBASE_API_KEY=your-key
```

## Database

### Firestore Setup

1. Enable Firestore in Firebase Console
2. Set security rules (allow read, require auth for write):

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /prayer-times/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

3. Optionally enable automatic backups

## Domain & SSL

1. Register domain (Google Domains, Namecheap, etc.)
2. Point DNS to your hosting provider
3. Enable SSL certificate (free with Firebase/Cloud Run)

## Monitoring & Logging

### Firebase

- View logs: Firebase Console → Functions → Logs
- Set alerts: Firebase Console → Alerts

### Cloud Run / Heroku

- Check logs for errors
- Set up uptime monitoring

## Scheduled Data Refresh

To periodically refresh JAKIM data:

### Option 1: Cloud Tasks

```javascript
// In backend
const tasks = require('@google-cloud/tasks');
const client = new tasks.CloudTasksClient();

async function schedulePrayerTimeRefresh() {
  const project = process.env.FIREBASE_PROJECT_ID;
  const queue = 'prayer-times-queue';
  const location = 'asia-southeast1';
  
  const parent = client.queuePath(project, location, queue);
  
  const task = {
    httpRequest: {
      httpMethod: 'POST',
      url: `https://region-project.cloudfunctions.net/refreshPrayerTimes`,
    },
  };
  
  await client.createTask({ parent, task });
}
```

### Option 2: node-cron

Add to backend if deployed as always-on server:

```javascript
import cron from 'node-cron';

// Refresh every day at 2 AM
cron.schedule('0 2 * * *', async () => {
  console.log('Refreshing prayer times from JAKIM...');
  // Call refreshPrayerTimes for all zones
});
```

## Cost Estimation

| Service | Free Tier | Cost |
|---------|-----------|------|
| Firestore | 50K reads/day | ~$0.06/100K reads |
| Cloud Functions | 2M invocations/month | ~$0.40/1M calls |
| Cloud Run | 2M requests/month | ~$0.20/1M requests |
| Heroku | None (deprecated) | $7-25/month |

For typical prayer times app (1000 DAU, 3 requests/day):
- ~3000 reads/day = **Free tier**
- Serverless = **<$1/month**

## Rollback & Versioning

### Backend

```bash
# Heroku: Rollback to previous version
heroku releases:rollback

# Cloud Run: Revert to previous revision
gcloud run services update-traffic waktusolat --to-revisions=PREVIOUS=100
```

### Frontend

Use version control:
- Tag releases: `git tag v1.0.0`
- Keep APK builds on CI/CD (GitHub Actions, etc.)

## Checklist

- [ ] Set all environment variables on hosting platform
- [ ] Test API endpoints from production domain
- [ ] Enable HTTPS/SSL
- [ ] Set up monitoring & alerts
- [ ] Configure database backups
- [ ] Document runbook for incident response
- [ ] Test rollback procedures
- [ ] Set up CI/CD pipeline (GitHub Actions)
- [ ] Configure rate limiting if needed
- [ ] Monitor Firestore costs

## References

- [Firebase Deployment](https://firebase.google.com/docs/hosting)
- [Heroku Node.js](https://devcenter.heroku.com/articles/nodejs)
- [AWS Lambda](https://docs.aws.amazon.com/lambda/)
- [Google Cloud Run](https://cloud.google.com/run/docs)
