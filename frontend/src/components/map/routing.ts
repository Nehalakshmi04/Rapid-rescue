import { haversine } from '@/lib/format';
import type { LatLng } from '@/lib/types';
import type { RouteInfo } from './types';

// Free routing via the public OSRM demo server (fine for development and demos;
// host your own OSRM or add a Google Maps key for production traffic).
export async function osrmRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<{ path: LatLng[]; info: RouteInfo }> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    const data = await res.json();
    const r = data.routes?.[0];
    if (!r) throw new Error('no route');
    return {
      path: r.geometry.coordinates.map(([lng, lat]: [number, number]) => ({ lat, lng })),
      info: { distance: r.distance, duration: r.duration, source: 'osrm' },
    };
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    return straightRoute(from, to);
  }
}

// Fallback: straight line, ETA at an average city speed of 25 km/h.
export function straightRoute(from: LatLng, to: LatLng) {
  const distance = haversine(from, to);
  return { path: [from, to], info: { distance, duration: distance / (25 / 3.6), source: 'straight' as const } };
}

// Re-route only when the start moved more than ~40 m, to save requests.
export function movedEnough(a: LatLng | null, b: LatLng) {
  return !a || haversine(a, b) > 40;
}
