// Anonymous sign-in. The uid is the player id and survives page reloads in the same browser.
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { auth } from './firebase';

let bekleyen: Promise<string> | null = null;

export function girisYap(): Promise<string> {
  bekleyen ??= new Promise<string>((coz, reddet) => {
    const birak = onAuthStateChanged(auth, (u) => {
      if (u) { birak(); coz(u.uid); }
    });
    signInAnonymously(auth).catch((h) => { birak(); bekleyen = null; reddet(h); });
  });
  return bekleyen;
}

export const benimUid = (): string | null => auth.currentUser?.uid ?? null;
