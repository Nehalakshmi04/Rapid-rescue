import { useCallback, useEffect, useRef, useState } from 'react';
import type { LatLng } from './types';

export type GeoState = 'idle' | 'locating' | 'ok' | 'denied' | 'unavailable';

const GEO_OPTS: PositionOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 };

export function geoErrorMessage(state: GeoState) {
  if (state === 'denied') return 'Location permission is blocked. Allow it in your browser settings, or tap the map to set your position.';
  if (state === 'unavailable') return 'We could not get your GPS position. Tap the map to set it manually.';
  return '';
}

// One-shot position with a retry function.
export function useCurrentPosition(auto = true) {
  const [position, setPosition] = useState<LatLng | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [state, setState] = useState<GeoState>('idle');

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) { setState('unavailable'); return; }
    setState('locating');
    navigator.geolocation.getCurrentPosition(
      p => { setPosition({ lat: p.coords.latitude, lng: p.coords.longitude }); setAccuracy(p.coords.accuracy); setState('ok'); },
      err => setState(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      GEO_OPTS
    );
  }, []);

  useEffect(() => { if (auto) locate(); }, [auto, locate]);
  return { position, setPosition, accuracy, state, locate };
}

export function getPositionOnce(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('Geolocation is not supported on this device.'));
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      err => reject(new Error(err.code === err.PERMISSION_DENIED
        ? 'Location permission is blocked. Allow it in your browser to go online.'
        : 'Could not get your location. Try again outside or near a window.')),
      GEO_OPTS
    );
  });
}

// Continuous tracking while `active` is true. Calls onUpdate at most every `minIntervalMs`.
export function useWatchPosition(active: boolean, onUpdate: (p: GeolocationPosition) => void, minIntervalMs = 4000) {
  const last = useRef(0);
  const cb = useRef(onUpdate);
  cb.current = onUpdate;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active || !('geolocation' in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      p => {
        setError(null);
        const now = Date.now();
        if (now - last.current < minIntervalMs) return;
        last.current = now;
        cb.current(p);
      },
      err => setError(err.code === err.PERMISSION_DENIED ? 'Location permission blocked' : 'GPS signal lost'),
      GEO_OPTS
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [active, minIntervalMs]);

  return error;
}
