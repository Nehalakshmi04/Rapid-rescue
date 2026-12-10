// Live location of the volunteer on a mission.
// Socket.IO is always used (the server saves the position for matching and history).
// When Firebase is configured, the position is also written to Firebase Realtime
// Database at liveLocations/{requestId}, and requesters subscribe there instead.
import { FIREBASE_CONFIG, REALTIME_MODE, useFirebase } from './config';
import { getSocket } from './socket';

export interface LivePosition { latitude: number; longitude: number; heading?: number | null; speed?: number | null; at?: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- firebase is loaded lazily
let dbPromise: Promise<any> | null = null;

async function getDb() {
  if (!useFirebase) return null;
  if (!dbPromise) {
    dbPromise = (async () => {
      const { initializeApp } = await import('firebase/app');
      const { getDatabase } = await import('firebase/database');
      return getDatabase(initializeApp(FIREBASE_CONFIG));
    })().catch(err => {
      console.warn('Firebase unavailable, falling back to Socket.IO', err);
      return null;
    });
  }
  return dbPromise;
}

export async function publishLocation(pos: LivePosition, requestId?: string | null) {
  getSocket()?.emit('volunteer:location', pos);
  if (requestId) {
    const db = await getDb();
    if (db) {
      const { ref, set } = await import('firebase/database');
      set(ref(db, `liveLocations/${requestId}`), { ...pos, at: new Date().toISOString() }).catch(() => {});
    }
  }
}

// Returns an unsubscribe function.
export function subscribeLocation(requestId: string, cb: (pos: LivePosition) => void) {
  let unsubFirebase: (() => void) | null = null;
  let cancelled = false;

  const socket = getSocket();
  const onSocket = (p: LivePosition & { requestId?: string }) => { if (!p.requestId || p.requestId === requestId) cb(p); };
  socket?.on('volunteer:location', onSocket);

  getDb().then(async db => {
    if (!db || cancelled) return;
    const { ref, onValue } = await import('firebase/database');
    unsubFirebase = onValue(ref(db, `liveLocations/${requestId}`), snap => {
      const v = snap.val();
      if (v) cb(v);
    });
  });

  return () => {
    cancelled = true;
    socket?.off('volunteer:location', onSocket);
    unsubFirebase?.();
  };
}

export const liveProvider = useFirebase ? 'Firebase Realtime Database' : REALTIME_MODE === 'polling' ? 'live updates' : 'Socket.IO';
