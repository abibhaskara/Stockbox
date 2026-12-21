import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

// Public identifiers, not secrets. Without a project id the local emulators are used.
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const options = projectId
  ? {
      projectId,
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      authDomain: `${projectId}.firebaseapp.com`,
    }
  : { projectId: 'demo-stockbox', apiKey: 'demo' };

let services: { auth: Auth; db: Firestore } | undefined;

/** Browser only. Firestore is read-only for clients; changes go through `/api`. */
export function firebase() {
  if (services) return services;
  const app = getApps()[0] ?? initializeApp(options);
  services = { auth: getAuth(app), db: getFirestore(app) };
  if (!projectId) {
    connectAuthEmulator(services.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(services.db, '127.0.0.1', 8080);
  }
  return services;
}
