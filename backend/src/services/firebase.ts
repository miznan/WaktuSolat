import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

interface PrayerTimesData {
  imsak?: string;
  fajr?: string;
  dhuhr?: string;
  asr?: string;
  maghrib?: string;
  isha?: string;
  updatedAt?: string;
  location?: string;
  [key: string]: any;
}

type FirestoreInstance = admin.firestore.Firestore | MockFirestore;

let db: FirestoreInstance;
let initialized = false;

export const initializeFirebase = (): FirestoreInstance => {
  if (initialized) return db;

  try {
    // Check if we have valid Firebase credentials
    if (!process.env.FIREBASE_PROJECT_ID || 
        !process.env.FIREBASE_PRIVATE_KEY || 
        !process.env.FIREBASE_CLIENT_EMAIL) {
      console.warn('⚠️  Firebase credentials not configured. Using mock Firestore.');
      console.warn('📖 To set up Firebase, see docs/SETUP.md');
      
      // Return mock db object for development
      db = createMockFirestore();
      initialized = true;
      return db;
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL
      })
    });

    db = admin.firestore();
    initialized = true;
    console.log('✅ Firebase initialized successfully');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Firebase initialization error:', errorMessage);
    console.warn('Using mock Firestore for development...');
    db = createMockFirestore();
    initialized = true;
  }

  return db;
};

// Mock Firestore implementation for development
interface MockDocSnapshot {
  exists: boolean;
  data(): PrayerTimesData | null;
}

interface MockDocRef {
  get(): Promise<MockDocSnapshot>;
  set(data: PrayerTimesData, options?: { merge: boolean }): Promise<{ success: boolean }>;
}

interface MockCollectionRef {
  doc(id: string): MockDocRef;
}

interface MockFirestore {
  collection(name: string): MockCollectionRef;
}

const mockStore: Record<string, PrayerTimesData> = {};

function createMockFirestore(): MockFirestore {
  return {
    collection: (name: string) => ({
      doc: (id: string) => ({
        get: async (): Promise<MockDocSnapshot> => ({
          exists: !!mockStore[`${name}/${id}`],
          data: () => mockStore[`${name}/${id}`] || null
        }),
        set: async (data: PrayerTimesData, _options?: { merge: boolean }): Promise<{ success: boolean }> => {
          mockStore[`${name}/${id}`] = {
            ...data,
            updatedAt: new Date().toISOString()
          };
          console.log(`📝 [Mock] Stored: ${name}/${id}`);
          return { success: true };
        }
      })
    })
  };
}

export const getFirestore = (): FirestoreInstance => {
  if (!initialized) {
    throw new Error('Firebase not initialized. Call initializeFirebase() first.');
  }
  return db;
};

export const addPrayerTimes = async (location: string, times: PrayerTimesData): Promise<{ success: boolean; location: string }> => {
  try {
    const docRef = db.collection('prayer-times').doc(location);
    await docRef.set({
      ...times,
      updatedAt: new Date().toISOString(),
      location
    }, { merge: true });
    return { success: true, location };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Error adding prayer times:', errorMessage);
    throw error;
  }
};

export const getPrayerTimes = async (location: string): Promise<PrayerTimesData | null> => {
  try {
    const doc = await db.collection('prayer-times').doc(location).get();
    return doc.exists ? (doc.data() ?? null) : null;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Error fetching prayer times:', errorMessage);
    throw error;
  }
};
