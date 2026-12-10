// Runtime configuration from Vite env variables (frontend/.env).
// Leave the Google / Firebase values empty to use the free fallbacks:
// OpenStreetMap + OSRM for maps/routes, Socket.IO for live location.
const env = import.meta.env;

export const API_URL: string = (env.VITE_API_URL as string) || '';
export const SOCKET_URL: string = (env.VITE_SOCKET_URL as string) || API_URL || window.location.origin;

// 'polling' on serverless hosts that cannot keep Socket.IO connections open (Vercel).
export const REALTIME_MODE: 'socket' | 'polling' = env.VITE_REALTIME === 'polling' ? 'polling' : 'socket';

export const GOOGLE_MAPS_API_KEY: string = (env.VITE_GOOGLE_MAPS_API_KEY as string) || '';
export const GOOGLE_MAPS_MAP_ID: string = (env.VITE_GOOGLE_MAPS_MAP_ID as string) || 'DEMO_MAP_ID';

export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY as string,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL as string,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string,
  appId: env.VITE_FIREBASE_APP_ID as string,
};

export const useGoogleMaps = Boolean(GOOGLE_MAPS_API_KEY);
export const useFirebase = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL);

// Default map centre when no location is known yet (Bengaluru).
export const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };
