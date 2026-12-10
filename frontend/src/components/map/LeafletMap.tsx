import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_CENTER } from '@/lib/config';
import type { LatLng } from '@/lib/types';
import { MARKER_STYLE, MapMarker, MapViewProps } from './types';
import { movedEnough, osrmRoute } from './routing';

const iconCache = new Map<string, L.DivIcon>();
function iconFor(kind: MapMarker['kind']) {
  if (iconCache.has(kind)) return iconCache.get(kind)!;
  const s = MARKER_STYLE[kind];
  const pulse = kind === 'emergency' || kind === 'volunteer' || kind === 'me';
  const icon = L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<div class="rr-marker${pulse ? ' rr-pulse' : ''}" style="--rr-bg:${s.bg};--rr-ring:${s.ring}"><span>${s.emoji}</span></div>`,
  });
  iconCache.set(kind, icon);
  return icon;
}

function ClickHandler({ onPick }: { onPick?: (p: LatLng) => void }) {
  useMapEvents({ click: e => onPick?.({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function Fitter({ points, center, fit }: { points: LatLng[]; center?: LatLng | null; fit?: boolean }) {
  const map = useMap();
  const key = fit ? points.map(p => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join('|') : '';
  const fitted = useRef('');
  useEffect(() => {
    if (fit && points.length > 1) {
      if (fitted.current === key) return;
      fitted.current = key;
      map.fitBounds(L.latLngBounds(points.map(p => [p.lat, p.lng])), { padding: [48, 48], maxZoom: 16 });
    } else if (center) {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [key, center?.lat, center?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function LeafletMap({ markers, center, zoom = 14, route, onRouteInfo, onPick, fitToMarkers, className }: MapViewProps) {
  const [path, setPath] = useState<LatLng[] | null>(null);
  const lastFrom = useRef<LatLng | null>(null);
  const lastTo = useRef<string>('');

  useEffect(() => {
    if (!route) { setPath(null); onRouteInfo?.(null); lastFrom.current = null; return; }
    const toKey = `${route.to.lat},${route.to.lng}`;
    if (!movedEnough(lastFrom.current, route.from) && lastTo.current === toKey) return;
    lastFrom.current = route.from;
    lastTo.current = toKey;
    const ctrl = new AbortController();
    osrmRoute(route.from, route.to, ctrl.signal)
      .then(r => { setPath(r.path); onRouteInfo?.(r.info); })
      .catch(() => {});
    return () => ctrl.abort();
  }, [route?.from.lat, route?.from.lng, route?.to.lat, route?.to.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = center || markers[0]?.position || DEFAULT_CENTER;
  const points = useMemo(() => markers.map(m => m.position), [markers]);

  return (
    <MapContainer center={[start.lat, start.lng]} zoom={zoom} className={className} scrollWheelZoom style={{ zIndex: 0 }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onPick} />
      <Fitter points={points} center={fitToMarkers ? null : center} fit={fitToMarkers} />
      {path && <Polyline positions={path.map(p => [p.lat, p.lng])} pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.8 }} />}
      {markers.map(m => (
        <Marker
          key={m.id}
          position={[m.position.lat, m.position.lng]}
          icon={iconFor(m.kind)}
          eventHandlers={m.onClick ? { click: m.onClick } : undefined}
        >
          {m.label && <Tooltip direction="top" offset={[0, -16]}>{m.label}</Tooltip>}
        </Marker>
      ))}
    </MapContainer>
  );
}
