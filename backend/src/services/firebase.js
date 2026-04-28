import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

let db;
let initialized = false;

export const initializeFirebase = () => {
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
    console.error('Firebase initialization error:', error.message);
    console.warn('Using mock Firestore for development...');
    db = createMockFirestore();
    initialized = true;
  }

  return db;
};

// Mock Firestore for development
const mockStore = {};

function createMockFirestore() {
  return {
    collection: (name) => ({
      doc: (id) => ({
        get: async () => ({
          exists: mockStore[`${name}/${id}`] ? true : false,
          data: () => mockStore[`${name}/${id}`] || null
        }),
        set: async (data, options) => {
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

export const getFirestore = () => {
  if (!initialized) {
    throw new Error('Firebase not initialized. Call initializeFirebase() first.');
  }
  return db;
};

export const addPrayerTimes = async (location, times) => {
  try {
    const docRef = db.collection('prayer-times').doc(location);
    
    // Handle both real Firebase and mock Firestore
    const dataToStore = {
      ...times,
      location
    };
    
    // Only use admin.firestore.FieldValue if using real Firebase
    if (admin.firestore && admin.firestore.FieldValue) {
      dataToStore.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    } else {
      dataToStore.updatedAt = new Date().toISOString();
    }
    
    await docRef.set(dataToStore, { merge: true });
    return { success: true, location };
  } catch (error) {
    console.error('Error adding prayer times:', error);
    throw error;
  }
};

export const getPrayerTimes = async (location) => {
  try {
    const doc = await db.collection('prayer-times').doc(location).get();
    return doc.exists ? doc.data() : null;
  } catch (error) {
    console.error('Error fetching prayer times:', error);
    throw error;
  }
};
