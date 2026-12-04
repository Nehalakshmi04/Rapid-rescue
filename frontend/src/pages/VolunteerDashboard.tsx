import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Award, CheckCircle2, Clock, ExternalLink, Loader2, MapPin, Navigation, Phone,
  Power, RefreshCw, ShieldCheck, Star, X, XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import MapView, { MapMarker, RouteInfo } from '@/components/map/MapView';
import StatusBadge, { SeverityBadge } from '@/components/StatusBadge';
import RequestTimeline from '@/components/RequestTimeline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { get, post, put } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { domainInfo, VOLUNTEER_SKILLS } from '@/lib/constants';
import { directionsUrl, formatDistance, formatDuration, haversine, timeAgo, toLatLng } from '@/lib/format';
import { getSocket } from '@/lib/socket';
import { liveProvider, publishLocation } from '@/lib/liveLocation';
import { getPositionOnce, useWatchPosition } from '@/lib/useGeolocation';
import type { EmergencyRequest, LatLng, User } from '@/lib/types';

interface Stats { completed: number; active: number; avgRating: number; ratingCount: number; avgResponseSec: number | null }

const VolunteerDashboard = () => {
  const { user, setUser } = useAuth();
  const [mission, setMission] = useState<EmergencyRequest | null>(null);
  const [nearby, setNearby] = useState<EmergencyRequest[]>([]);
  const [history, setHistory] = useState<EmergencyRequest[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [myPos, setMyPos] = useState<LatLng | null>(toLatLng(user?.location));
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [skills, setSkills] = useState<string[]>(user?.domains || []);

  const verified = user?.isVerified;
  const online = Boolean(user?.isAvailable);

  const loadNearby = useCallback(() => {
    if (!verified) return;
    get<{ items: EmergencyRequest[] }>('/api/requests/nearby').then(r => setNearby(r.items)).catch(() => {});
  }, [verified]);

  const loadAll = useCallback(async () => {
    try {
      const [m, h, s] = await Promise.all([
        get<{ request: EmergencyRequest | null }>('/api/requests/active'),
        get<{ items: EmergencyRequest[] }>('/api/requests/history'),
        get<Stats>('/api/users/me/stats'),
      ]);
      setMission(m.request);
      setHistory(h.items);
      setStats(s);
      loadNearby();
    } finally {
      setLoading(false);
    }
  }, [loadNearby]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Stream GPS while online or on a mission.
  const tracking = online || Boolean(mission);
  const gpsError = useWatchPosition(tracking, p => {
    const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
    setMyPos(pos);
    publishLocation({ latitude: pos.lat, longitude: pos.lng, heading: p.coords.heading, speed: p.coords.speed }, mission?._id);
  });

  // Real-time events.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onNew = (r: EmergencyRequest) => {
      toast.error(`New ${domainInfo(r.domain).short.toLowerCase()} emergency ${formatDistance(r.distance)} away`, {
        description: r.description || `${r.severity} severity`, duration: 10000,
      });
      try { navigator.vibrate?.([200, 100, 200]); } catch { /* ignore */ }
      loadNearby();
    };
    const onTaken = ({ requestId }: { requestId: string }) => setNearby(n => n.filter(x => x._id !== requestId));
    const onUpdated = (r: EmergencyRequest) => {
      setMission(prev => {
        if (prev && prev._id === r._id) {
          if (r.status === 'cancelled') { toast.warning('The requester cancelled this request.'); return null; }
          if (r.assignedTo?._id !== user?._id) return null;
          return r.status === 'completed' ? null : r;
        }
        if (!prev && r.assignedTo?._id === user?._id && ['accepted', 'inProgress'].includes(r.status)) return r;
        return prev;
      });
      loadNearby();
    };
    socket.on('request:new', onNew);
    socket.on('request:taken', onTaken);
    socket.on('request:updated', onUpdated);
    return () => {
      socket.off('request:new', onNew);
      socket.off('request:taken', onTaken);
      socket.off('request:updated', onUpdated);
    };
  }, [loadNearby, user?._id]);

  const toggleOnline = async (next: boolean) => {
    setBusy('online');
    try {
      const body: { isAvailable: boolean; latitude?: number; longitude?: number } = { isAvailable: next };
      if (next) {
        const p = await getPositionOnce();
        setMyPos(p);
        body.latitude = p.lat;
        body.longitude = p.lng;
      }
      const r = await put<{ user: User }>('/api/users/me/availability', body);
      setUser(r.user);
      toast.success(next ? 'You are online. We will alert you about nearby emergencies.' : 'You are offline.');
      if (next) loadNearby();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  const act = async (id: string, action: string, body?: unknown, msg?: string) => {
    setBusy(`${action}:${id}`);
    try {
      const r = await post<{ request?: EmergencyRequest }>(`/api/requests/${id}/${action}`, body);
      if (action === 'accept' && r.request) { setMission(r.request); setNearby(n => n.filter(x => x._id !== id)); }
      if (action === 'arrive' && r.request) setMission(r.request);
      if (action === 'complete' || action === 'release') { setMission(null); loadAll(); }
      if (action === 'decline') setNearby(n => n.filter(x => x._id !== id));
      if (msg) toast.success(msg);
    } catch (err) {
      toast.error((err as Error).message);
      loadNearby();
    } finally {
      setBusy('');
    }
  };

  const saveSkills = async () => {
    setBusy('skills');
    try {
      const r = await put<{ user: User }>('/api/users/me', { domains: skills });
      setUser(r.user);
      toast.success('Skills updated');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  const target = mission ? toLatLng(mission.location) : null;
  const missionMarkers = useMemo(() => {
    const m: MapMarker[] = [];
    if (target) m.push({ id: 'req', position: target, kind: 'emergency', label: mission?.user.name });
    if (myPos) m.push({ id: 'me', position: myPos, kind: 'volunteer', label: 'You' });
    return m;
  }, [target?.lat, target?.lng, myPos?.lat, myPos?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const missionRoute = useMemo(
    () => (mission?.status === 'accepted' && myPos && target ? { from: myPos, to: target } : null),
    [mission?.status, myPos?.lat, myPos?.lng, target?.lat, target?.lng] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const nearbyMarkers = useMemo(() => {
    const m: MapMarker[] = nearby.map(r => ({ id: r._id, position: toLatLng(r.location)!, kind: 'emergency', label: `${domainInfo(r.domain).short} · ${formatDistance(r.distance)}` }));
    if (myPos) m.push({ id: 'me', position: myPos, kind: 'me', label: 'You' });
    return m;
  }, [nearby, myPos?.lat, myPos?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <Header />
      <div className="container mx-auto max-w-6xl px-4 py-8">
        {/* Header row */}
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Volunteer dashboard</h1>
            <p className="text-slate-600">Thank you for being there, {user.name.split(' ')[0]}.</p>
          </div>
          {verified && (
            <Card className={`border-2 ${online ? 'border-green-400 bg-green-50' : 'border-slate-200'}`}>
              <CardContent className="flex items-center gap-4 p-4">
                <span className={`relative flex h-3 w-3`}>
                  {online && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />}
                  <span className={`relative inline-flex h-3 w-3 rounded-full ${online ? 'bg-green-500' : 'bg-slate-400'}`} />
                </span>
                <div>
                  <p className="font-semibold">{online ? 'Online, receiving alerts' : 'Offline'}</p>
                  <p className="text-xs text-slate-500">{online ? (gpsError ? `⚠ ${gpsError}` : `Sharing location via ${liveProvider}`) : 'Go online to be matched'}</p>
                </div>
                {busy === 'online' ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                  <Switch checked={online} onCheckedChange={toggleOnline} aria-label="Go online" />
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Verification states */}
        {!verified && (
          <Card className={`mb-6 ${user.verificationStatus === 'rejected' ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50'}`}>
            <CardContent className="flex items-start gap-3 p-5">
              {user.verificationStatus === 'rejected' ? <XCircle className="mt-0.5 h-6 w-6 text-red-600" /> : <Clock className="mt-0.5 h-6 w-6 text-amber-600" />}
              <div>
                <p className="font-semibold">{user.verificationStatus === 'rejected' ? 'Verification was rejected' : 'Your account is awaiting verification'}</p>
                <p className="text-sm text-slate-700">
                  {user.verificationStatus === 'rejected'
                    ? `Reason: ${user.rejectionReason || 'not given'}. Contact support to resubmit your documents.`
                    : 'An administrator is reviewing your ID. You will get a notification as soon as you are approved, and can then go online.'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: 'People helped', value: stats?.completed ?? '—', icon: Award, cls: 'text-green-600' },
            { label: 'Rating', value: stats?.ratingCount ? stats.avgRating.toFixed(1) : 'New', icon: Star, cls: 'text-amber-500' },
            { label: 'Avg. response', value: stats?.avgResponseSec != null ? formatDuration(stats.avgResponseSec) : '—', icon: Clock, cls: 'text-blue-600' },
            { label: 'Status', value: verified ? 'Verified' : 'Pending', icon: ShieldCheck, cls: verified ? 'text-green-600' : 'text-amber-600' },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="flex items-center gap-3 p-4">
                <s.icon className={`h-8 w-8 ${s.cls}`} />
                <div><p className="text-2xl font-bold">{s.value}</p><p className="text-xs text-slate-500">{s.label}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
        ) : mission ? (
          /* Active mission */
          <Card className="mb-6 border-2 border-blue-300 shadow-lg">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <AlertTriangle className="h-6 w-6 text-red-600" />Active mission: {domainInfo(mission.domain).label}
                </CardTitle>
                <div className="flex items-center gap-2"><SeverityBadge severity={mission.severity} /><StatusBadge status={mission.status} /></div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-6 lg:grid-cols-5">
              <div className="lg:col-span-3">
                <MapView markers={missionMarkers} route={missionRoute} onRouteInfo={setRoute} fitToMarkers className="h-[380px] w-full rounded-lg border" />
                <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-slate-50 p-2"><p className="text-lg font-bold">{route ? formatDuration(route.duration) : myPos && target ? formatDistance(haversine(myPos, target)) : '—'}</p><p className="text-xs text-slate-500">{route ? 'ETA' : 'distance'}</p></div>
                  <div className="rounded-lg bg-slate-50 p-2"><p className="text-lg font-bold">{route ? formatDistance(route.distance) : '—'}</p><p className="text-xs text-slate-500">{route?.source === 'straight' ? 'straight line' : 'by road'}</p></div>
                  <div className="rounded-lg bg-slate-50 p-2"><p className="text-lg font-bold">{timeAgo(mission.createdAt).replace(' ago', '')}</p><p className="text-xs text-slate-500">since SOS</p></div>
                </div>
              </div>
              <div className="space-y-4 lg:col-span-2">
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-slate-500">Requester</p>
                  <p className="text-lg font-semibold">{mission.user.name}</p>
                  {mission.description && <p className="mt-1 text-sm text-slate-700">“{mission.description}”</p>}
                  {mission.location.address && <p className="mt-1 text-sm text-slate-500"><MapPin className="mr-1 inline h-3.5 w-3.5" />{mission.location.address}</p>}
                  <p className="mt-1 text-sm text-slate-500">{mission.peopleAffected || 1} person(s) need help</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button asChild className="bg-green-600 hover:bg-green-700"><a href={`tel:${mission.contactPhone || mission.user.phoneNumber}`}><Phone className="mr-2 h-4 w-4" />Call</a></Button>
                    <Button asChild variant="outline"><a href={directionsUrl(target!, myPos)} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Navigate</a></Button>
                  </div>
                </div>

                {mission.status === 'accepted' && (
                  <Button className="h-12 w-full bg-blue-600 text-base hover:bg-blue-700" disabled={!!busy} onClick={() => act(mission._id, 'arrive', undefined, 'Marked as arrived')}>
                    <Navigation className="mr-2 h-5 w-5" />I've arrived
                  </Button>
                )}
                {['accepted', 'inProgress', 'escalated'].includes(mission.status) && (
                  <Button className="h-12 w-full bg-green-600 text-base hover:bg-green-700" disabled={!!busy} onClick={() => act(mission._id, 'complete', undefined, 'Great work! Request resolved.')}>
                    <CheckCircle2 className="mr-2 h-5 w-5" />Mark as resolved
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" className="w-full text-slate-500 hover:text-red-600">I can't continue</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Release this request?</AlertDialogTitle>
                      <AlertDialogDescription>It goes back to other nearby volunteers straight away. Only do this if you really cannot reach them.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep helping</AlertDialogCancel>
                      <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => act(mission._id, 'release', { reason: 'Volunteer unable to continue' }, 'Request released')}>Release</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <details className="rounded-lg border p-3 text-sm">
                  <summary className="cursor-pointer font-medium">Activity</summary>
                  <div className="mt-3"><RequestTimeline items={mission.timeline} /></div>
                </details>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Tabs defaultValue="nearby">
          <TabsList className="mb-4">
            <TabsTrigger value="nearby">Nearby requests{nearby.length ? ` (${nearby.length})` : ''}</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="skills">My skills</TabsTrigger>
          </TabsList>

          <TabsContent value="nearby">
            {!verified ? (
              <Card><CardContent className="p-8 text-center text-slate-500">Nearby requests appear here once your account is verified.</CardContent></Card>
            ) : (
              <div className="grid gap-6 lg:grid-cols-5">
                <div className="space-y-3 lg:col-span-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-600">{online ? 'Open requests near you, nearest first.' : 'You are offline. You can still browse and accept.'}</p>
                    <Button size="sm" variant="ghost" onClick={loadNearby}><RefreshCw className="mr-1 h-4 w-4" />Refresh</Button>
                  </div>
                  {nearby.length === 0 && (
                    <Card><CardContent className="p-8 text-center text-slate-500">
                      <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-green-500" />No open emergencies near you right now.
                    </CardContent></Card>
                  )}
                  {nearby.map(r => {
                    const d = domainInfo(r.domain);
                    return (
                      <Card key={r._id} className={`transition hover:shadow-md ${r.severity === 'high' ? 'border-l-4 border-l-red-500' : ''}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${d.bg}`}><d.icon className={`h-6 w-6 ${d.color}`} /></span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold">{d.label}</p>
                                <SeverityBadge severity={r.severity} />
                              </div>
                              <p className="text-sm text-slate-500">{formatDistance(r.distance)} away · {timeAgo(r.createdAt)} · {r.user?.name}</p>
                              {r.description && <p className="mt-1 text-sm text-slate-700">{r.description}</p>}
                            </div>
                          </div>
                          <div className="mt-3 flex gap-2">
                            <Button className="flex-1 bg-red-600 hover:bg-red-700" disabled={!!busy || !!mission} onClick={() => act(r._id, 'accept', undefined, 'Accepted. Head to the location now.')}>
                              {busy === `accept:${r._id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Accept & respond'}
                            </Button>
                            <Button variant="outline" size="icon" disabled={!!busy} onClick={() => act(r._id, 'decline')} aria-label="Hide"><X className="h-4 w-4" /></Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                <div className="lg:col-span-2">
                  <MapView markers={nearbyMarkers} center={myPos} zoom={13} fitToMarkers={nearbyMarkers.length > 1} className="sticky top-24 h-[420px] w-full rounded-xl border" />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardContent className="p-0">
                {history.length === 0 ? <p className="p-8 text-center text-slate-500">Your completed missions will show here.</p> : (
                  <ul className="divide-y">
                    {history.map(r => (
                      <li key={r._id} className="flex items-center gap-3 p-4">
                        {(() => { const d = domainInfo(r.domain); return <span className={`flex h-10 w-10 items-center justify-center rounded-full ${d.bg}`}><d.icon className={`h-5 w-5 ${d.color}`} /></span>; })()}
                        <div className="flex-1">
                          <p className="font-medium">{domainInfo(r.domain).label} · {r.user?.name}</p>
                          <p className="text-sm text-slate-500">{timeAgo(r.updatedAt)}{r.feedback?.comment ? ` · “${r.feedback.comment}”` : ''}</p>
                        </div>
                        {r.feedback?.rating ? <span className="flex items-center gap-1 text-sm"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{r.feedback.rating}</span> : null}
                        <StatusBadge status={r.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="skills">
            <Card>
              <CardHeader><CardTitle className="text-base">Emergencies you'll be alerted about</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
                  {VOLUNTEER_SKILLS.map(s => {
                    const on = skills.includes(s.id);
                    return (
                      <button key={s.id} onClick={() => setSkills(x => (on ? x.filter(y => y !== s.id) : [...x, s.id]))}
                        className={`flex flex-col items-center gap-2 rounded-lg border p-3 text-sm ${on ? 'border-green-500 bg-green-50 ring-1 ring-green-500' : 'hover:bg-slate-50'}`}>
                        <s.icon className={`h-6 w-6 ${s.color}`} />{s.short}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-slate-500">Leave all unselected to be alerted for every type.</p>
                <Button className="mt-4" disabled={busy === 'skills'} onClick={saveSkills}><Power className="mr-2 h-4 w-4" />Save skills</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default VolunteerDashboard;
