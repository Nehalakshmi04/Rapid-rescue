import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, CalendarCheck, ChevronRight, Heart, History, Loader2, PawPrint, Phone, Siren, Star } from 'lucide-react';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { get } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DOMAINS, domainInfo, HELPLINES, OPEN_STATUSES } from '@/lib/constants';
import { timeAgo } from '@/lib/format';
import { getSocket } from '@/lib/socket';
import type { EmergencyRequest } from '@/lib/types';

const OTHER_SERVICES = [
  { title: 'Mental health', path: '/mental-health-services', icon: Heart, color: 'bg-green-500' },
  { title: 'Legal consultation', path: '/legal-services', icon: Briefcase, color: 'bg-blue-500' },
  { title: 'Financial advisory', path: '/financial-services', icon: Briefcase, color: 'bg-indigo-500' },
  { title: 'Tutoring', path: '/tutoring-services', icon: Briefcase, color: 'bg-teal-500' },
  { title: 'Animal rescue', path: '/animal-rescue', icon: PawPrint, color: 'bg-orange-500' },
  { title: 'Pet care', path: '/pet-care-services', icon: PawPrint, color: 'bg-emerald-500' },
  { title: 'My bookings', path: '/bookings', icon: CalendarCheck, color: 'bg-slate-600' },
];

const HelpseekerDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [items, setItems] = useState<EmergencyRequest[] | null>(null);

  useEffect(() => {
    const load = () => get<{ items: EmergencyRequest[] }>('/api/requests/mine').then(r => setItems(r.items)).catch(() => setItems([]));
    load();
    const socket = getSocket();
    socket?.on('request:updated', load);
    return () => { socket?.off('request:updated', load); };
  }, []);

  const active = items?.find(r => OPEN_STATUSES.includes(r.status));
  const past = items?.filter(r => r !== active) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-blue-50">
      <Header />
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Hi {user?.name.split(' ')[0]} 👋</h1>
            <p className="text-slate-600">Help is one tap away. Your requests and their live status appear here.</p>
          </div>
          <Button onClick={() => window.open('tel:112', '_self')} variant="outline" className="border-red-300 text-red-700 hover:bg-red-50">
            <Phone className="mr-2 h-4 w-4" />Call 112
          </Button>
        </div>

        {/* Active request or SOS */}
        {items === null ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-red-600" /></div>
        ) : active ? (
          <Card className="mb-8 border-blue-200 bg-blue-50/60 shadow-md">
            <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                {(() => { const d = domainInfo(active.domain); return <span className={`flex h-14 w-14 items-center justify-center rounded-full ${d.bg}`}><d.icon className={`h-7 w-7 ${d.color}`} /></span>; })()}
                <div>
                  <p className="text-sm text-slate-600">Active request · {timeAgo(active.createdAt)}</p>
                  <p className="text-xl font-semibold">{domainInfo(active.domain).label}</p>
                  <StatusBadge status={active.status} className="mt-1" />
                </div>
              </div>
              <Button onClick={() => navigate(`/track/${active._id}`)} className="h-12 bg-blue-600 px-6 text-base hover:bg-blue-700">
                Track live <ChevronRight className="ml-1 h-5 w-5" />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="mb-8 overflow-hidden border-0 bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-xl">
            <CardContent className="flex flex-col items-center gap-6 p-8 md:flex-row md:justify-between">
              <div>
                <h2 className="text-2xl font-bold">Need help right now?</h2>
                <p className="opacity-90">Send an SOS with your location. Verified volunteers nearby are alerted instantly.</p>
              </div>
              <button
                onClick={() => navigate('/emergency-help')}
                className="relative flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-full bg-white text-red-600 shadow-2xl transition hover:scale-105 focus:outline-none focus:ring-4 focus:ring-white/60"
              >
                <span className="absolute inset-0 animate-ping rounded-full bg-white/40" />
                <Siren className="h-10 w-10" />
                <span className="text-xl font-extrabold">SOS</span>
              </button>
            </CardContent>
          </Card>
        )}

        {/* Quick emergency types */}
        <h2 className="mb-3 text-lg font-semibold text-slate-800">Report a specific emergency</h2>
        <div className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {DOMAINS.map(d => (
            <Link key={d.id} to={`/emergency-help?type=${d.id}`} className="flex flex-col items-center gap-2 rounded-xl border bg-white p-4 text-center text-sm font-medium shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${d.bg}`}><d.icon className={`h-6 w-6 ${d.color}`} /></span>
              {d.short}
            </Link>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-5 w-5" />Request history</CardTitle></CardHeader>
            <CardContent>
              {past.length === 0 ? (
                <p className="py-6 text-center text-slate-500">No past requests. We hope it stays that way.</p>
              ) : (
                <ul className="divide-y">
                  {past.map(r => {
                    const d = domainInfo(r.domain);
                    return (
                      <li key={r._id}>
                        <Link to={`/track/${r._id}`} className="flex items-center gap-3 py-3 hover:bg-slate-50">
                          <span className={`flex h-10 w-10 items-center justify-center rounded-full ${d.bg}`}><d.icon className={`h-5 w-5 ${d.color}`} /></span>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{d.label}</p>
                            <p className="truncate text-sm text-slate-500">{r.assignedTo ? `Helped by ${r.assignedTo.name}` : r.description || 'No volunteer assigned'} · {timeAgo(r.createdAt)}</p>
                          </div>
                          {r.feedback?.rating ? <span className="flex items-center gap-1 text-sm text-amber-600"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{r.feedback.rating}</span> : null}
                          <StatusBadge status={r.status} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle>Helplines</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                {HELPLINES.map(h => (
                  <a key={h.number} href={`tel:${h.number}`} className="rounded-lg border p-3 text-center hover:bg-red-50">
                    <p className="text-lg font-bold text-red-600">{h.number}</p>
                    <p className="text-xs text-slate-600">{h.name}</p>
                  </a>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Other services</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                {OTHER_SERVICES.map(s => (
                  <Link key={s.path} to={s.path} className="flex items-center gap-2 rounded-lg border p-2.5 text-sm hover:bg-slate-50">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-md ${s.color}`}><s.icon className="h-4 w-4 text-white" /></span>
                    {s.title}
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpseekerDashboard;
