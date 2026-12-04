import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Crosshair, Loader2, LogIn, MapPin, Phone, Send, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import MapView from '@/components/map/MapView';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, get, post } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DOMAINS, HELPLINES, SEVERITIES } from '@/lib/constants';
import { geoErrorMessage, useCurrentPosition } from '@/lib/useGeolocation';
import type { Domain, EmergencyRequest } from '@/lib/types';

// Maps old URL slugs (/emergency/women-safety etc.) to request domains.
const SLUG_TO_DOMAIN: Record<string, Domain> = {
  accident: 'accident', 'accident-help': 'accident', elderly: 'elderly', 'women-safety': 'womenSafety',
  womenSafety: 'womenSafety', fire: 'fire', 'fire-emergency': 'fire', medical: 'medical', police: 'other', other: 'other',
};

const EmergencyHelp = () => {
  const navigate = useNavigate();
  const { type: slug } = useParams();
  const [params] = useSearchParams();
  const { user, loading } = useAuth();

  const initialDomain = SLUG_TO_DOMAIN[slug || params.get('type') || ''] || null;
  const [domain, setDomain] = useState<Domain | null>(initialDomain);
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high'>('high');
  const [description, setDescription] = useState(params.get('note') || '');
  const [landmark, setLandmark] = useState('');
  const [people, setPeople] = useState(1);
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { position, setPosition, accuracy, state: geoState, locate } = useCurrentPosition(true);
  const [manual, setManual] = useState(false);

  useEffect(() => { if (user) setPhone(user.phoneNumber); }, [user]);

  // If the user already has an open request, take them straight to tracking.
  useEffect(() => {
    if (!user || user.userType !== 'helpSeeker') return;
    get<{ items: EmergencyRequest[] }>('/api/requests/mine').then(r => {
      const open = r.items.find(x => ['pending', 'accepted', 'inProgress', 'escalated'].includes(x.status));
      if (open) navigate(`/track/${open._id}`, { replace: true });
    }).catch(() => {});
  }, [user, navigate]);

  const markers = useMemo(() => (position ? [{ id: 'me', position, kind: 'pick' as const, label: 'Emergency location' }] : []), [position]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain) { setError('Choose what kind of emergency this is.'); return; }
    if (!position) { setError('We need your location. Allow GPS or tap the map to set it.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const r = await post<{ request: EmergencyRequest; matched: number }>('/api/requests', {
        domain, severity, description, peopleAffected: people, contactPhone: phone,
        latitude: position.lat, longitude: position.lng, address: landmark || undefined,
      });
      toast.success(r.matched ? `Alert sent to ${r.matched} nearby volunteer${r.matched > 1 ? 's' : ''}` : 'Request sent. Searching for volunteers…');
      navigate(`/track/${r.request._id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.data?.requestId) {
        navigate(`/track/${err.data.requestId}`);
        return;
      }
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const Helplines = (
    <div className="flex flex-wrap gap-2">
      {HELPLINES.map(h => (
        <a key={h.number} href={`tel:${h.number}`} className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50">
          <Phone className="h-3.5 w-3.5" /> {h.name} {h.number}
        </a>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50">
      <Header />
      <div className="container mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-red-600 md:text-4xl">Request emergency help</h1>
            <p className="mt-1 text-gray-600">Nearby verified volunteers are alerted the moment you send this.</p>
          </div>
          {Helplines}
        </div>

        {!loading && !user && (
          <Card className="mx-auto max-w-xl border-red-200 shadow-lg">
            <CardContent className="space-y-4 p-6 text-center">
              <AlertTriangle className="mx-auto h-10 w-10 text-red-600" />
              <h2 className="text-xl font-semibold">Sign in to send an SOS</h2>
              <p className="text-gray-600">An account lets volunteers see your exact location, call you, and lets you track them live. It takes under a minute.</p>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button asChild className="bg-red-600 hover:bg-red-700"><Link to={`/signup?type=helpseeker`}><UserPlus className="mr-2 h-4 w-4" />Create account</Link></Button>
                <Button asChild variant="outline"><Link to={`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}><LogIn className="mr-2 h-4 w-4" />Sign in</Link></Button>
              </div>
              <p className="text-sm text-red-700">If anyone's life is at risk, call <a href="tel:112" className="font-bold underline">112</a> first.</p>
            </CardContent>
          </Card>
        )}

        {user && user.userType !== 'helpSeeker' && (
          <Card className="mx-auto max-w-xl"><CardContent className="p-6 text-center text-gray-700">
            SOS requests are raised from a help seeker account. {user.userType === 'volunteer' ? 'Open your dashboard to respond to requests.' : 'Use the admin panel to manage requests.'}
          </CardContent></Card>
        )}

        {user && user.userType === 'helpSeeker' && (
          <form onSubmit={submit} className="grid gap-6 lg:grid-cols-5">
            <div className="space-y-6 lg:col-span-3">
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-lg">1. What's happening?</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {DOMAINS.map(d => (
                    <button
                      type="button"
                      key={d.id}
                      onClick={() => setDomain(d.id)}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm font-semibold transition ${domain === d.id ? 'border-red-500 bg-red-50 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
                    >
                      <span className={`flex h-11 w-11 items-center justify-center rounded-full ${d.bg}`}><d.icon className={`h-6 w-6 ${d.color}`} /></span>
                      {d.short}
                    </button>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-lg">2. How serious is it?</CardTitle></CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-3">
                  {SEVERITIES.map(s => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setSeverity(s.id)}
                      className={`rounded-xl border-2 p-3 text-left transition ${severity === s.id ? s.cls + ' ring-2 ring-offset-1 ring-current' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                    >
                      <p className="font-bold">{s.label}</p>
                      <p className="text-xs opacity-80">{s.hint}</p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-lg">3. Details (optional)</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <Textarea placeholder="What happened? Anything the volunteer should know or bring?" value={description} onChange={e => setDescription(e.target.value)} rows={3} maxLength={1000} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">Phone volunteers can call</Label>
                      <Input id="phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="people">People who need help</Label>
                      <Input id="people" type="number" min={1} max={100} value={people} onChange={e => setPeople(Number(e.target.value) || 1)} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6 lg:col-span-2">
              <Card className="overflow-hidden">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg"><MapPin className="h-5 w-5 text-red-600" />4. Your location</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <MapView
                    markers={markers}
                    center={position}
                    zoom={16}
                    onPick={p => { setPosition(p); setManual(true); }}
                    className="h-64 w-full rounded-lg border"
                  />
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-slate-600">
                      {geoState === 'locating' && <span className="inline-flex items-center gap-1"><Loader2 className="h-3.5 w-3.5 animate-spin" />Finding you…</span>}
                      {position && (manual ? 'Pinned on map' : `GPS fix${accuracy ? ` (±${Math.round(accuracy)} m)` : ''}`)}
                      {!position && geoState !== 'locating' && <span className="text-red-700">{geoErrorMessage(geoState)}</span>}
                    </span>
                    <Button type="button" size="sm" variant="outline" onClick={() => { setManual(false); locate(); }}>
                      <Crosshair className="mr-1 h-4 w-4" />Use GPS
                    </Button>
                  </div>
                  <p className="text-xs text-slate-500">Tap the map to move the pin if the GPS spot is wrong.</p>
                  <Input placeholder="Landmark or address (helps volunteers find you)" value={landmark} onChange={e => setLandmark(e.target.value)} />
                </CardContent>
              </Card>

              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

              <Button type="submit" disabled={submitting} className="h-16 w-full rounded-2xl bg-red-600 text-xl font-bold shadow-lg shadow-red-200 hover:bg-red-700">
                {submitting ? <Loader2 className="h-6 w-6 animate-spin" /> : (<><Send className="mr-2 h-6 w-6" />Send SOS</>)}
              </Button>
              <p className="text-center text-xs text-slate-500">Volunteers are community members, not a replacement for 112.</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default EmergencyHelp;
