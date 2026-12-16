import {initializeApp, getApps, getApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  disableNetwork,
  doc,
  enableNetwork,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Local / Demo mode flag: Keeps Firestore offline until authenticated to avoid backend reachability console noise
export const IS_LOCAL_DEMO_MODE = true;
let networkEnabled = false;

if (typeof window !== 'undefined') {
  void disableNetwork(db).catch(() => {});
}

export async function ensureFirestoreNetwork(): Promise<void> {
  if (typeof window === 'undefined' || networkEnabled) return;
  try {
    await enableNetwork(db);
    networkEnabled = true;
    await getDocFromServer(doc(db, 'test', 'connection')).catch(() => {});
  } catch {
    // Gracefully stay in offline cache mode if unreachable
  }
}

export async function signInWithGoogle() {
  try {
    await ensureFirestoreNetwork();
    return await signInWithPopup(auth, googleProvider);
  } catch (error) {
    if (typeof window !== 'undefined' && !auth.currentUser) {
      networkEnabled = false;
      void disableNetwork(db).catch(() => {});
    }
    throw error;
  }
}

export async function logOutUser() {
  if (typeof window !== 'undefined') {
    networkEnabled = false;
    void disableNetwork(db).catch(() => {});
  }
  return signOut(auth);
}
