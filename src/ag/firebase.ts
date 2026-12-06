// Firebase app, auth and database handles. VITE_USE_EMULATOR=1 points them at the local emulators.
import { initializeApp } from 'firebase/app';
import { browserSessionPersistence, connectAuthEmulator, getAuth, setPersistence } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';
import { firebaseConfig } from './firebaseConfig';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

export const EMULATOR = import.meta.env.VITE_USE_EMULATOR === '1' || import.meta.env.MODE === 'emulator';
if (EMULATOR) {
  const host = location.hostname;
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectDatabaseEmulator(db, host, 9000);
  // Local testing: every tab is a separate player.
  setPersistence(auth, browserSessionPersistence).catch(() => {});
}
