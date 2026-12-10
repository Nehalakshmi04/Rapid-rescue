import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bike, CheckCircle2, Clock, Loader2, MessageSquare, Navigation, Phone, Radar, Star, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import MapView, { MapMarker, RouteInfo } from '@/components/map/MapView';
import StatusBadge, { SeverityBadge } from '@/components/StatusBadge';
import RequestTimeline from '@/components/RequestTimeline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { get, post } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { domainInfo, HELPLINES } from '@/lib/constants';
import { clock, formatDistance, formatDuration, toLatLng } from '@/lib/format';
import { getSocket } from '@/lib/socket';
import { liveProvider, subscribeLocation } from '@/lib/liveLocation';
import type { EmergencyRequest, LatLng } from '@/lib/types';

const STEPS = [
  { key: 'pending', label: 'Request sent' },
  { key: 'accepted', label: 'Volunteer on the way' },
  { key: 'inProgress', label: 'Help arrived' },
  { key: 'completed', label: 'Resolved' },
];
const stepIndex = (s: string) => (s === 'escalated' ? 1 : Math.max(0, STEPS.findIndex(x => x.key === s)));

export default function TrackRequest() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState<EmergencyRequest | null>(null);
  const [error, setError] = useState('');
  const [volPos, setVolPos] = useState<LatLng | null>(null);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await get<{ request: EmergencyRequest }>(`/api/requests/${id}`);
      setRequest(r.request);
      const vp = toLatLng(r.request.volunteerLocation) || toLatLng(r.request.assignedTo?.location);
      if (vp) setVolPos(vp);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Live updates for status and volunteer position.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const watch = () => socket.emit('request:watch', id);
    watch();
    socket.on('connect', watch);
    const onUpdate = (r: EmergencyRequest) => {
      if (r._id !== id) return;
      setRequest(prev => {
        if (prev && prev.status !== r.status) {
          if (r.status === 'accepted') toast.success(`${r.assignedTo?.name || 'A volunteer'} is on the way!`);
          if (r.status === 'inProgress') toast.success('Your volunteer has arrived.');
        }
        return r;
      });
      const vp = toLatLng(r.volunteerLocation);
      if (vp) setVolPos(vp);
    };
    socket.on('request:updated', onUpdate);
    const unsub = subscribeLocation(id, p => setVolPos({ lat: p.latitude, lng: p.longitude }));
    return () => {
      socket.off('connect', watch);
      socket.off('request:updated', onUpdate);
      socket.emit('request:unwatch', id);
      unsub();
    };
  }, [id, user?._id]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const target = request ? toLatLng(request.location)! : null;
  const showVolunteer = request && ['accepted', 'inProgress', 'escalated'].includes(request.status) && volPos;

  const markers = useMemo(() => {
    const m: MapMarker[] = [];
    if (target) m.push({ id: 'req', position: target, kind: 'emergency', label: 'You' });
    if (showVolunteer && volPos) m.push({ id: 'vol', position: volPos, kind: 'volunteer', label: request?.assignedTo?.name || 'Volunteer' });
    return m;
  }, [target?.lat, target?.lng, showVolunteer, volPos?.lat, volPos?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const routeProp = useMemo(
    () => (showVolunteer && volPos && target && request?.status === 'accepted' ? { from: volPos, to: target } : null),
    [showVolunteer, volPos?.lat, volPos?.lng, target?.lat, target?.lng, request?.status] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const act = async (path: string, body?: unknown, msg?: string) => {
    setBusy(path);
    try {
      const r = await post<{ request: EmergencyRequest; matched?: number }>(`/api/requests/${id}/${path}`, body);
      setRequest(r.request);
      if (msg) toast.success(typeof r.matched === 'number' ? `${msg} (${r.matched} volunteer${r.matched === 1 ? '' : 's'} alerted)` : msg);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50"><Header />
        <div className="container mx-auto max-w-lg px-4 py-16 text-center">
          <XCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />
          <p className="mb-4 text-lg">{error}</p>
          <Button asChild variant="outline"><Link to="/">Go home</Link></Button>
        </div>
      </div>
    );
  }
  if (!request) {
    return <div className="min-h-screen bg-slate-50"><Header /><div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-red-600" /></div></div>;
  }

  const d = domainInfo(request.domain);
  const elapsed = (now - new Date(request.createdAt).getTime()) / 1000;
  const isOpen = ['pending', 'accepted', 'inProgress', 'escalated'].includes(request.status);
  const isOwner = user?._id === request.user._id;
  const step = stepIndex(request.status);
  const v = request.assignedTo;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <Header />
      <div className="container mx-auto max-w-6xl px-4 py-6">
        <Link to={user?.userType === 'admin' ? '/admin' : '/helpseeker-dashboard'} className="mb-4 inline-flex items-center text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="mr-1 h-4 w-4" />Back
        </Link>

        {/* Status banner */}
        <Card className={`mb-6 overflow-hidden border-0 shadow-lg ${request.status === 'pending' ? 'bg-gradient-to-r from-amber-500 to-orange-500' : request.status === 'completed' ? 'bg-gradient-to-r from-green-600 to-emerald-600' : request.status === 'cancelled' ? 'bg-slate-600' : request.status === 'escalated' ? 'bg-gradient-to-r from-red-600 to-rose-600' : 'bg-gradient-to-r from-blue-600 to-indigo-600'} text-white`}>
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
                {request.status === 'pending' ? <Radar className="h-7 w-7 animate-pulse" /> : request.status === 'completed' ? <CheckCircle2 className="h-7 w-7" /> : <d.icon className="h-7 w-7" />}
              </div>
              <div>
                <p className="text-sm opacity-90">{d.label} · <span className="uppercase">{request.severity}</span></p>
                <h1 className="text-2xl font-bold">
                  {request.status === 'pending' && 'Finding a volunteer near you…'}
                  {request.status === 'accepted' && `${v?.name || 'Volunteer'} is on the way`}
                  {request.status === 'inProgress' && 'Help has arrived'}
                  {request.status === 'completed' && 'Request resolved'}
                  {request.status === 'cancelled' && 'Request cancelled'}
                  {request.status === 'escalated' && `Escalated to ${request.escalationInfo?.type || 'emergency services'}`}
                </h1>
                {request.status === 'pending' && (
                  <p className="text-sm opacity-90">{request.notifiedVolunteers?.length || 0} volunteer(s) alerted within {formatDistance(request.searchRadius)}</p>
                )}
              </div>
            </div>
            <div className="flex gap-6 text-center">
              {request.status === 'accepted' && route && (
                <>
                  <div><p className="text-3xl font-bold">{formatDuration(route.duration)}</p><p className="text-xs opacity-90">ETA</p></div>
                  <div><p className="text-3xl font-bold">{formatDistance(route.distance)}</p><p className="text-xs opacity-90">away</p></div>
                </>
              )}
              {isOpen && <div><p className="font-mono text-3xl font-bold">{clock(elapsed)}</p><p className="text-xs opacity-90">since request</p></div>}
            </div>
          </CardContent>
        </Card>

        {/* Progress */}
        {request.status !== 'cancelled' && (
          <div className="mb-6 grid grid-cols-4 gap-2">
            {STEPS.map((s, i) => (
              <div key={s.key} className="text-center">
                <div className={`mb-2 h-1.5 rounded-full ${i <= step ? 'bg-blue-600' : 'bg-slate-200'}`} />
                <p className={`text-xs sm:text-sm ${i <= step ? 'font-semibold text-slate-900' : 'text-slate-400'}`}>{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="overflow-hidden">
              <MapView markers={markers} center={target} zoom={15} route={routeProp} onRouteInfo={setRoute} fitToMarkers={markers.length > 1} className="h-[420px] w-full" />
              <div className="flex items-center justify-between px-4 py-2 text-xs text-slate-500">
                <span>Live location via {liveProvider}</span>
                {request.volunteerLocation?.updatedAt && showVolunteer && <span>Updated {new Date(request.volunteerLocation.updatedAt).toLocaleTimeString()}</span>}
              </div>
            </Card>

            {request.status === 'completed' && isOwner && !request.feedback?.rating && (
              <Card>
                <CardHeader><CardTitle>How was the help you received?</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}>
                        <Star className={`h-9 w-9 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                  <Textarea placeholder={`Say thanks to ${v?.name || 'your volunteer'} (optional)`} value={comment} onChange={e => setComment(e.target.value)} />
                  <Button disabled={!rating || !!busy} onClick={() => act('feedback', { rating, comment }, 'Thanks for your feedback!')}>Submit rating</Button>
                </CardContent>
              </Card>
            )}
            {request.feedback?.rating ? (
              <Card><CardContent className="flex items-center gap-2 p-4 text-sm text-slate-700">
                <Star className="h-5 w-5 fill-amber-400 text-amber-400" /> You rated this {request.feedback.rating}/5{request.feedback.comment ? `: “${request.feedback.comment}”` : ''}
              </CardContent></Card>
            ) : null}
          </div>

          <div className="space-y-6">
            {v ? (
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base">Your volunteer</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">{v.name[0]}</div>
                    <div>
                      <p className="font-semibold">{v.name}</p>
                      <p className="flex items-center gap-2 text-sm text-slate-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{v.ratingCount ? v.rating?.toFixed(1) : 'New'}
                        <span>·</span>{v.completedRequests || 0} helped
                        {v.vehicleType && <><span>·</span><Bike className="h-3.5 w-3.5" />{v.vehicleType}</>}
                      </p>
                    </div>
                  </div>
                  {isOpen && v.phoneNumber && (
                    <div className="grid grid-cols-2 gap-2">
                      <Button asChild className="bg-green-600 hover:bg-green-700"><a href={`tel:${v.phoneNumber}`}><Phone className="mr-2 h-4 w-4" />Call</a></Button>
                      <Button asChild variant="outline"><a href={`sms:${v.phoneNumber}`}><MessageSquare className="mr-2 h-4 w-4" />Message</a></Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : isOpen ? (
              <Card>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center gap-2 font-semibold"><Clock className="h-5 w-5 text-amber-500" />Waiting for a volunteer</div>
                  <p className="text-sm text-slate-600">Stay where you are if it is safe. You'll see their live location here once someone accepts.</p>
                  {isOwner && elapsed > 60 && request.status === 'pending' && (
                    <Button variant="outline" className="w-full" disabled={!!busy} onClick={() => act('rematch', { radius: (request.searchRadius || 10000) * 2 }, 'Search widened')}>
                      <Navigation className="mr-2 h-4 w-4" />Search a wider area
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader className="pb-3"><CardTitle className="flex items-center justify-between text-base">Request details <SeverityBadge severity={request.severity} /></CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-slate-700">
                <div className="flex items-center gap-2"><StatusBadge status={request.status} /></div>
                {request.description && <p>{request.description}</p>}
                {request.location.address && <p className="text-slate-500">📍 {request.location.address}</p>}
                <p className="text-slate-500">{request.peopleAffected || 1} person(s) · contact {request.contactPhone}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base">Activity</CardTitle></CardHeader>
              <CardContent><RequestTimeline items={request.timeline} /></CardContent>
            </Card>

            {isOpen && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {HELPLINES.slice(0, 3).map(h => (
                    <Button key={h.number} asChild size="sm" variant="outline" className="border-red-200 text-red-700"><a href={`tel:${h.number}`}>{h.name} {h.number}</a></Button>
                  ))}
                </div>
                {(isOwner || user?.userType === 'admin') && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" className="w-full text-slate-500 hover:text-red-600">Cancel request</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Cancel this request?</AlertDialogTitle>
                        <AlertDialogDescription>Only cancel if you no longer need help. {v ? `${v.name} will be told to stop.` : ''}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep request</AlertDialogCancel>
                        <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => act('cancel', { reason: 'No longer needed' }, 'Request cancelled')}>Yes, cancel</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
