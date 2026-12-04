import type React from 'react';
import { useEffect, useMemo, useRef } from 'react';
import { AdvancedMarker, APIProvider, Map, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { DEFAULT_CENTER, GOOGLE_MAPS_API_KEY, GOOGLE_MAPS_MAP_ID } from '@/lib/config';
import type { LatLng } from '@/lib/types';
import { MARKER_STYLE, MapViewProps } from './types';
import { movedEnough, straightRoute } from './routing';

function Directions({ route, onRouteInfo }: Pick<MapViewProps, 'route' | 'onRouteInfo'>) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const renderer = useRef<google.maps.DirectionsRenderer | null>(null);
  const lastFrom = useRef<LatLng | null>(null);
  const lastTo = useRef('');

  useEffect(() => {
    if (!routesLib || !map) return;
    renderer.current = new routesLib.DirectionsRenderer({ map, suppressMarkers: true, preserveViewport: true,
      polylineOptions: { strokeColor: '#2563eb', strokeWeight: 5, strokeOpacity: 0.85 } });
    return () => renderer.current?.setMap(null);
  }, [routesLib, map]);

  useEffect(() => {
    if (!routesLib || !renderer.current) return;
    if (!route) { renderer.current.setDirections({ routes: [] } as unknown as google.maps.DirectionsResult); onRouteInfo?.(null); lastFrom.current = null; return; }
    const toKey = `${route.to.lat},${route.to.lng}`;
    if (!movedEnough(lastFrom.current, route.from) && lastTo.current === toKey) return;
    lastFrom.current = route.from;
    lastTo.current = toKey;
    new routesLib.DirectionsService().route(
      { origin: route.from, destination: route.to, travelMode: google.maps.TravelMode.DRIVING },
      (res, status) => {
        if (status === 'OK' && res) {
          renderer.current?.setDirections(res);
          const leg = res.routes[0].legs[0];
          onRouteInfo?.({ distance: leg.distance?.value || 0, duration: leg.duration?.value || 0, source: 'google' });
        } else {
          onRouteInfo?.(straightRoute(route.from, route.to).info);
        }
      }
    );
  }, [routesLib, route?.from.lat, route?.from.lng, route?.to.lat, route?.to.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function Fit({ points, fit, center }: { points: LatLng[]; fit?: boolean; center?: LatLng | null }) {
  const map = useMap();
  const done = useRef('');
  const key = points.map(p => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join('|');
  useEffect(() => {
    if (!map) return;
    if (fit && points.length > 1) {
      if (done.current === key) return;
      done.current = key;
      const b = new google.maps.LatLngBounds();
      points.forEach(p => b.extend(p));
      map.fitBounds(b, 64);
    } else if (center) {
      map.panTo(center);
    }
  }, [map, key, center?.lat, center?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function GoogleMapView({ markers, center, zoom = 14, route, onRouteInfo, onPick, fitToMarkers, className }: MapViewProps) {
  const start = center || markers[0]?.position || DEFAULT_CENTER;
  const points = useMemo(() => markers.map(m => m.position), [markers]);
  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
      <div className={className}>
        <Map
          defaultCenter={start}
          defaultZoom={zoom}
          mapId={GOOGLE_MAPS_MAP_ID}
          gestureHandling="greedy"
          disableDefaultUI={false}
          style={{ width: '100%', height: '100%' }}
          onClick={e => { const ll = e.detail.latLng; if (ll && onPick) onPick({ lat: ll.lat, lng: ll.lng }); }}
        >
          {markers.map(m => {
            const s = MARKER_STYLE[m.kind];
            return (
              <AdvancedMarker key={m.id} position={m.position} title={m.label} onClick={m.onClick}>
                <div className={`rr-marker ${m.kind === 'emergency' || m.kind === 'volunteer' || m.kind === 'me' ? 'rr-pulse' : ''}`}
                  style={{ '--rr-bg': s.bg, '--rr-ring': s.ring } as React.CSSProperties}>
                  <span>{s.emoji}</span>
                </div>
              </AdvancedMarker>
            );
          })}
          <Directions route={route} onRouteInfo={onRouteInfo} />
          <Fit points={points} fit={fitToMarkers} center={fitToMarkers ? null : center} />
        </Map>
      </div>
    </APIProvider>
  );
}
