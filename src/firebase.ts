import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Credentials retrieved from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyACavDsDyumEdDsE5ToX0rN1ymn9w28sNc",
  authDomain: "vibrant-yarrow-bcvp7.firebaseapp.com",
  projectId: "vibrant-yarrow-bcvp7",
  storageBucket: "vibrant-yarrow-bcvp7.firebasestorage.app",
  messagingSenderId: "684293934698",
  appId: "1:684293934698:web:10d8b05d6b286eeb004413"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, "ai-studio-8553eba6-a841-4bf1-b29e-9e10bce6d633");
