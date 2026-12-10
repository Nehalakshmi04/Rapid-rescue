import { lazy, Suspense } from 'react';
import { useGoogleMaps } from '@/lib/config';
import type { MapViewProps } from './types';

// Google Maps when VITE_GOOGLE_MAPS_API_KEY is set, otherwise OpenStreetMap (Leaflet).
const Impl = lazy(() => (useGoogleMaps ? import('./GoogleMapView') : import('./LeafletMap')));

export default function MapView(props: MapViewProps) {
  const cls = props.className || 'h-80 w-full rounded-xl';
  return (
    <div className={`relative overflow-hidden ${cls}`}>
      <Suspense fallback={<div className="absolute inset-0 animate-pulse bg-slate-100" />}>
        <Impl {...props} className="h-full w-full" />
      </Suspense>
      <span className="pointer-events-none absolute bottom-1 left-1 z-[400] rounded bg-white/80 px-1.5 py-0.5 text-[10px] text-slate-500">
        {useGoogleMaps ? 'Google Maps' : 'OpenStreetMap'}
      </span>
    </div>
  );
}

export type { MapMarker, RouteInfo } from './types';
