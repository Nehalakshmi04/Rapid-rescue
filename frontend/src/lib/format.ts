import { formatDistanceToNowStrict } from 'date-fns';
import type { LatLng } from './types';

export function formatDistance(m?: number | null) {
  if (m == null || !Number.isFinite(m)) return '—';
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

export function formatDuration(s?: number | null) {
  if (s == null || !Number.isFinite(s)) return '—';
  if (s < 60) return '< 1 min';
  const mins = Math.round(s / 60);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
}

export function timeAgo(date?: string | Date) {
  if (!date) return '';
  return `${formatDistanceToNowStrict(new Date(date))} ago`;
}

export function clock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// Straight-line distance in metres (haversine).
export function haversine(a: LatLng, b: LatLng) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const toLatLng = (p?: { latitude?: number; longitude?: number } | null): LatLng | null =>
  p && p.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : null;

export function directionsUrl(to: LatLng, from?: LatLng | null) {
  const origin = from ? `&origin=${from.lat},${from.lng}` : '';
  return `https://www.google.com/maps/dir/?api=1${origin}&destination=${to.lat},${to.lng}&travelmode=driving`;
}
