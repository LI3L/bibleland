import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "eretz-hatanach-prod-12345",
  appId: "1:665204750647:web:61a913860d91bdb8e282b2",
  storageBucket: "eretz-hatanach-prod-12345.firebasestorage.app",
  apiKey: "AIzaSyAyFn2hvWjVTE9xFl5PXszX2QznxE_7_Bk",
  authDomain: "eretz-hatanach-prod-12345.firebaseapp.com",
  messagingSenderId: "665204750647"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Use modern persistence API (replaces deprecated enableIndexedDbPersistence)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});

export default app;
