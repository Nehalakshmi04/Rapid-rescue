import type { LatLng } from '@/lib/types';

export type MarkerKind = 'emergency' | 'volunteer' | 'volunteerIdle' | 'me' | 'pick';

export interface MapMarker {
  id: string;
  position: LatLng;
  kind: MarkerKind;
  label?: string;
  onClick?: () => void;
}

export interface RouteInfo {
  distance: number; // metres
  duration: number; // seconds
  source: 'google' | 'osrm' | 'straight';
}

export interface MapViewProps {
  markers: MapMarker[];
  center?: LatLng | null;
  zoom?: number;
  // Draw a driving route between two points and report distance/ETA.
  route?: { from: LatLng; to: LatLng } | null;
  onRouteInfo?: (info: RouteInfo | null) => void;
  // Tap/click on the map to pick a location.
  onPick?: (p: LatLng) => void;
  fitToMarkers?: boolean;
  className?: string;
}

export const MARKER_STYLE: Record<MarkerKind, { bg: string; ring: string; emoji: string }> = {
  emergency: { bg: '#dc2626', ring: 'rgba(220,38,38,0.35)', emoji: '🆘' },
  volunteer: { bg: '#2563eb', ring: 'rgba(37,99,235,0.35)', emoji: '🦺' },
  volunteerIdle: { bg: '#64748b', ring: 'rgba(100,116,139,0.25)', emoji: '🦺' },
  me: { bg: '#0ea5e9', ring: 'rgba(14,165,233,0.35)', emoji: '📍' },
  pick: { bg: '#dc2626', ring: 'rgba(220,38,38,0.35)', emoji: '📍' },
};
