import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, AlertTriangle, Ban, CheckCircle2, Clock, ExternalLink, FileText, Loader2, RefreshCw,
  Search, ShieldCheck, Siren, UserCheck, Users, XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import MapView from '@/components/map/MapView';
import StatusBadge, { SeverityBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { fileUrl, get, post } from '@/lib/api';
import { DOMAINS, domainInfo } from '@/lib/constants';
import { formatDistance, formatDuration, haversine, timeAgo, toLatLng } from '@/lib/format';
import { getSocket } from '@/lib/socket';
import type { Booking, EmergencyRequest, User } from '@/lib/types';
import { BOOKING_KIND_LABEL, BOOKING_STATUS_STYLE } from '@/lib/bookings';

interface Stats {
  users: number; helpSeekers: number; volunteers: number; verifiedVolunteers: number; availableVolunteers: number;
  pendingVolunteers: number; openRequests: number; pendingRequests: number; completedRequests: number; requests24h: number;
  byDomain: Record<string, number>; byStatus: Record<string, number>; avgResponseSec: number | null;
}
type LiveVolunteer = Pick<User, '_id' | 'name' | 'isAvailable' | 'location' | 'domains' | 'phoneNumber'> & { activeRequest?: string | null };

const ROLE_LABEL: Record<string, string> = { helpSeeker: 'Help seeker', volunteer: 'Volunteer', admin: 'Admin', professional: 'Professional' };

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [requests, setRequests] = useState<EmergencyRequest[]>([]);
  const [reqFilter, setReqFilter] = useState('open');
  const [users, setUsers] = useState<User[]>([]);
  const [pending, setPending] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [q, setQ] = useState('');
  const [live, setLive] = useState<LiveVolunteer[]>([]);
  const [assignFor, setAssignFor] = useState<EmergencyRequest | null>(null);
  const [escalateFor, setEscalateFor] = useState<EmergencyRequest | null>(null);
  const [escalation, setEscalation] = useState({ type: 'ambulance', contact: '108', reason: '' });
  const [rejectFor, setRejectFor] = useState<User | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingFilter, setBookingFilter] = useState('');

  const loadStats = useCallback(() => get<Stats>('/api/admin/stats').then(setStats).catch(() => {}), []);
  const loadRequests = useCallback(() => get<{ items: EmergencyRequest[] }>(`/api/admin/requests?status=${reqFilter}`).then(r => setRequests(r.items)).catch(() => {}), [reqFilter]);
  const loadPending = useCallback(() => get<{ items: User[] }>('/api/admin/users?role=volunteer&status=pending').then(r => setPending(r.items)).catch(() => {}), []);
  const loadUsers = useCallback(() => get<{ items: User[] }>(`/api/admin/users?role=${roleFilter}&q=${encodeURIComponent(q)}`).then(r => setUsers(r.items)).catch(() => {}), [roleFilter, q]);
  const loadBookings = useCallback(() => get<{ items: Booking[] }>(`/api/bookings?status=${bookingFilter}`).then(r => setBookings(r.items)).catch(() => {}), [bookingFilter]);
  const loadLive = useCallback(() => get<{ items: LiveVolunteer[] }>('/api/admin/volunteers/live').then(r => setLive(r.items)).catch(() => {}), []);

  useEffect(() => { loadStats(); loadPending(); loadLive(); }, [loadStats, loadPending, loadLive]);
  useEffect(() => { loadRequests(); }, [loadRequests]);
  useEffect(() => { loadBookings(); }, [loadBookings]);
  useEffect(() => { const t = setTimeout(loadUsers, 250); return () => clearTimeout(t); }, [loadUsers]);

  // Real-time feed.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onReq = (r: EmergencyRequest, created?: boolean) => {
      if (created) toast.error(`New SOS: ${domainInfo(r.domain).label}`, { description: `${r.user?.name} · ${r.severity} severity` });
      loadRequests(); loadStats();
    };
    const onCreated = (r: EmergencyRequest) => onReq(r, true);
    const onUpdated = (r: EmergencyRequest) => onReq(r);
    const onLoc = (p: { volunteerId: string; latitude: number; longitude: number }) =>
      setLive(l => l.map(v => (v._id === p.volunteerId ? { ...v, location: { latitude: p.latitude, longitude: p.longitude } } : v)));
    const onPendingVol = () => { loadPending(); loadStats(); toast('New volunteer waiting for approval'); };
    const onAvail = () => { loadLive(); loadStats(); };
    const onBooking = (b?: Booking) => { loadBookings(); if (b && b.status === 'pending' && b.name) toast(`New ${BOOKING_KIND_LABEL[b.kind]?.toLowerCase() || 'booking'} from ${b.name}`); };
    const onBookingUpdated = () => loadBookings();
    socket.on('booking:created', onBooking);
    socket.on('booking:updated', onBookingUpdated);
    socket.on('request:created', onCreated);
    socket.on('request:updated', onUpdated);
    socket.on('volunteer:location', onLoc);
    socket.on('admin:volunteer-pending', onPendingVol);
    socket.on('admin:volunteer-availability', onAvail);
    return () => {
      socket.off('request:created', onCreated);
      socket.off('request:updated', onUpdated);
      socket.off('volunteer:location', onLoc);
      socket.off('admin:volunteer-pending', onPendingVol);
      socket.off('admin:volunteer-availability', onAvail);
      socket.off('booking:created', onBooking);
      socket.off('booking:updated', onBookingUpdated);
    };
  }, [loadRequests, loadStats, loadPending, loadLive, loadBookings]);

  const run = async (key: string, fn: () => Promise<unknown>, msg: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(msg);
      loadStats(); loadRequests(); loadPending(); loadUsers(); loadLive(); loadBookings();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  const verify = (u: User, approve: boolean, reason?: string) =>
    run(`verify:${u._id}`, () => post(`/api/admin/users/${u._id}/verify`, { approve, reason }), approve ? `${u.name} approved` : `${u.name} rejected`);

  const openRequests = useMemo(() => requests.filter(r => ['pending', 'accepted', 'inProgress', 'escalated'].includes(r.status)), [requests]);

  const mapMarkers = useMemo(() => [
    ...(reqFilter === 'open' ? requests : openRequests).map(r => ({
      id: `r-${r._id}`, position: toLatLng(r.location)!, kind: 'emergency' as const,
      label: `${domainInfo(r.domain).short} · ${r.user?.name || ''} · ${r.status}`,
    })),
    ...live.filter(v => v.location?.latitude != null).map(v => ({
      id: `v-${v._id}`, position: toLatLng(v.location)!, kind: (v.isAvailable || v.activeRequest ? 'volunteer' : 'volunteerIdle') as 'volunteer' | 'volunteerIdle',
      label: `${v.name}${v.activeRequest ? ' (on mission)' : v.isAvailable ? ' (available)' : ' (offline)'}`,
    })),
  ], [requests, openRequests, live, reqFilter]);

  const candidates = useMemo(() => {
    if (!assignFor) return [];
    const at = toLatLng(assignFor.location)!;
    return live
      .filter(v => !v.activeRequest || v.activeRequest === assignFor._id)
      .map(v => ({ ...v, distance: v.location ? haversine(at, toLatLng(v.location)!) : Infinity }))
      .sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable) || a.distance - b.distance);
  }, [assignFor, live]);

  const statCards = [
    { label: 'Open requests', value: stats?.openRequests, icon: Siren, cls: 'text-red-600 bg-red-50' },
    { label: 'Waiting for volunteer', value: stats?.pendingRequests, icon: Clock, cls: 'text-amber-600 bg-amber-50' },
    { label: 'Volunteers online', value: stats ? `${stats.availableVolunteers}/${stats.verifiedVolunteers}` : undefined, icon: Activity, cls: 'text-green-600 bg-green-50' },
    { label: 'Pending approvals', value: stats?.pendingVolunteers, icon: UserCheck, cls: 'text-purple-600 bg-purple-50' },
    { label: 'Resolved', value: stats?.completedRequests, icon: CheckCircle2, cls: 'text-emerald-600 bg-emerald-50' },
    { label: 'Avg. response', value: stats ? formatDuration(stats.avgResponseSec) : undefined, icon: Clock, cls: 'text-blue-600 bg-blue-50' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <div className="container mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold text-slate-900"><ShieldCheck className="h-8 w-8 text-blue-600" />Admin panel</h1>
            <p className="text-slate-600">{stats ? `${stats.users} users · ${stats.requests24h} requests in the last 24 h` : 'Loading…'}</p>
          </div>
          <Button variant="outline" onClick={() => { loadStats(); loadRequests(); loadPending(); loadUsers(); loadLive(); }}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {statCards.map(s => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className={`mb-2 inline-flex rounded-lg p-2 ${s.cls}`}><s.icon className="h-5 w-5" /></div>
                <p className="text-2xl font-bold">{s.value ?? '—'}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="overview">
          <TabsList className="mb-4 flex-wrap">
            <TabsTrigger value="overview">Live overview</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
            <TabsTrigger value="approvals">Volunteer approvals{pending.length ? ` (${pending.length})` : ''}</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="bookings">Bookings{bookings.filter(b => b.status === 'pending').length ? ` (${bookings.filter(b => b.status === 'pending').length})` : ''}</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="overflow-hidden lg:col-span-2">
                <CardHeader className="pb-2"><CardTitle className="text-base">Live map</CardTitle></CardHeader>
                <MapView markers={mapMarkers} fitToMarkers={mapMarkers.length > 1} zoom={12} className="h-[460px] w-full" />
                <div className="flex gap-4 px-4 py-2 text-xs text-slate-500">
                  <span>🆘 open request</span><span className="text-blue-600">🦺 volunteer online / on mission</span><span>🦺 grey = offline</span>
                </div>
              </Card>
              <div className="space-y-6">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Needs attention</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {openRequests.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No open requests.</p>}
                    {openRequests.slice(0, 8).map(r => (
                      <Link key={r._id} to={`/track/${r._id}`} className="flex items-center gap-2 rounded-lg border p-2.5 hover:bg-slate-50">
                        {(() => { const d = domainInfo(r.domain); return <d.icon className={`h-5 w-5 ${d.color}`} />; })()}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{r.user?.name} · {domainInfo(r.domain).short}</p>
                          <p className="text-xs text-slate-500">{timeAgo(r.createdAt)}</p>
                        </div>
                        <StatusBadge status={r.status} />
                      </Link>
                    ))}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Requests by type</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {DOMAINS.map(d => {
                      const n = stats?.byDomain?.[d.id] || 0;
                      const max = Math.max(1, ...Object.values(stats?.byDomain || {}));
                      return (
                        <div key={d.id} className="flex items-center gap-2 text-sm">
                          <span className="w-24 shrink-0 text-slate-600">{d.short}</span>
                          <div className="h-2.5 flex-1 rounded-full bg-slate-100"><div className="h-2.5 rounded-full bg-blue-500" style={{ width: `${(n / max) * 100}%` }} /></div>
                          <span className="w-6 text-right font-medium">{n}</span>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Requests */}
          <TabsContent value="requests">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base">Emergency requests</CardTitle>
                <select value={reqFilter} onChange={e => setReqFilter(e.target.value)} className="h-9 rounded-md border px-2 text-sm">
                  <option value="open">Open</option><option value="pending">Waiting</option><option value="accepted">On the way</option>
                  <option value="inProgress">On scene</option><option value="escalated">Escalated</option><option value="completed">Resolved</option>
                  <option value="cancelled">Cancelled</option><option value="">All</option>
                </select>
              </CardHeader>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                    <tr><th className="p-3">Type</th><th className="p-3">Requester</th><th className="p-3">Status</th><th className="p-3">Volunteer</th><th className="p-3">Raised</th><th className="p-3 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {requests.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-slate-500">No requests.</td></tr>}
                    {requests.map(r => {
                      const open = ['pending', 'accepted', 'inProgress', 'escalated'].includes(r.status);
                      return (
                        <tr key={r._id} className="hover:bg-slate-50">
                          <td className="p-3"><div className="flex items-center gap-2">{domainInfo(r.domain).short}<SeverityBadge severity={r.severity} /></div></td>
                          <td className="p-3">{r.user?.name}<div className="text-xs text-slate-500">{r.user?.phoneNumber}</div></td>
                          <td className="p-3"><StatusBadge status={r.status} /></td>
                          <td className="p-3">{r.assignedTo?.name || <span className="text-slate-400">—</span>}</td>
                          <td className="p-3 text-slate-500">{timeAgo(r.createdAt)}</td>
                          <td className="p-3">
                            <div className="flex justify-end gap-1">
                              <Button asChild size="sm" variant="ghost"><Link to={`/track/${r._id}`}><ExternalLink className="h-4 w-4" /></Link></Button>
                              {open && <Button size="sm" variant="outline" onClick={() => setAssignFor(r)}>Assign</Button>}
                              {open && r.status === 'pending' && <Button size="sm" variant="outline" disabled={!!busy} onClick={() => run(`rematch:${r._id}`, () => post(`/api/admin/requests/${r._id}/rematch`, {}), 'Search widened')}>Widen</Button>}
                              {open && r.status !== 'escalated' && <Button size="sm" variant="outline" className="text-red-600" onClick={() => setEscalateFor(r)}>Escalate</Button>}
                              {open && <Button size="sm" variant="ghost" className="text-slate-500" disabled={!!busy} onClick={() => run(`cancel:${r._id}`, () => post(`/api/requests/${r._id}/cancel`, { reason: 'Closed by admin' }), 'Request cancelled')}>Close</Button>}
                              {['accepted', 'inProgress', 'escalated'].includes(r.status) && r.assignedTo && <Button size="sm" variant="ghost" className="text-green-700" disabled={!!busy} onClick={() => run(`complete:${r._id}`, () => post(`/api/requests/${r._id}/complete`, { note: 'Resolved by admin' }), 'Marked resolved')}>Resolve</Button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Approvals */}
          <TabsContent value="approvals">
            {pending.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-slate-500"><CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-green-500" />No volunteers waiting for approval.</CardContent></Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pending.map(u => (
                  <Card key={u._id}>
                    <CardContent className="space-y-3 p-5">
                      <div>
                        <p className="text-lg font-semibold">{u.name}</p>
                        <p className="text-sm text-slate-500">{u.email} · {u.phoneNumber}</p>
                        <p className="text-xs text-slate-400">Signed up {timeAgo(u.createdAt)}{u.vehicleType ? ` · ${u.vehicleType}` : ''}</p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {u.domains.map(d => <span key={d} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{domainInfo(d).short}</span>)}
                      </div>
                      {(u.verificationDocuments || []).map(doc => (
                        <a key={doc._id} href={fileUrl(doc.documentUrl)} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border p-2 text-sm text-blue-700 hover:bg-blue-50">
                          <FileText className="h-4 w-4" />{doc.documentName}<ExternalLink className="ml-auto h-3.5 w-3.5" />
                        </a>
                      ))}
                      <div className="grid grid-cols-2 gap-2">
                        <Button className="bg-green-600 hover:bg-green-700" disabled={!!busy} onClick={() => verify(u, true)}><CheckCircle2 className="mr-1 h-4 w-4" />Approve</Button>
                        <Button variant="outline" className="text-red-600" disabled={!!busy} onClick={() => { setRejectFor(u); setRejectReason(''); }}><XCircle className="mr-1 h-4 w-4" />Reject</Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Users */}
          <TabsContent value="users">
            <Card>
              <CardHeader className="flex flex-col gap-2 pb-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-2 text-base"><Users className="h-5 w-5" />All users</CardTitle>
                <div className="flex gap-2">
                  <div className="relative"><Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, email, phone" className="h-9 w-56 pl-8" /></div>
                  <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="h-9 rounded-md border px-2 text-sm">
                    <option value="">All roles</option><option value="helpSeeker">Help seekers</option><option value="volunteer">Volunteers</option><option value="admin">Admins</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                    <tr><th className="p-3">Name</th><th className="p-3">Role</th><th className="p-3">Contact</th><th className="p-3">Status</th><th className="p-3">Joined</th><th className="p-3 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {users.map(u => (
                      <tr key={u._id} className={u.isBlocked ? 'bg-red-50/50' : ''}>
                        <td className="p-3 font-medium">{u.name}</td>
                        <td className="p-3">{ROLE_LABEL[u.userType]}</td>
                        <td className="p-3 text-slate-600">{u.email}<div className="text-xs">{u.phoneNumber}</div></td>
                        <td className="p-3">
                          {u.isBlocked ? <span className="text-red-600">Blocked</span>
                            : u.userType === 'volunteer' ? (u.isVerified ? (u.isAvailable ? <span className="text-green-700">Verified · online</span> : 'Verified · offline') : <span className="text-amber-700">{u.verificationStatus}</span>)
                            : 'Active'}
                        </td>
                        <td className="p-3 text-slate-500">{timeAgo(u.createdAt)}</td>
                        <td className="p-3 text-right">
                          {u.userType !== 'admin' && (
                            <Button size="sm" variant="outline" className={u.isBlocked ? '' : 'text-red-600'} disabled={!!busy}
                              onClick={() => run(`block:${u._id}`, () => post(`/api/admin/users/${u._id}/block`, { blocked: !u.isBlocked }), u.isBlocked ? `${u.name} unblocked` : `${u.name} blocked`)}>
                              <Ban className="mr-1 h-3.5 w-3.5" />{u.isBlocked ? 'Unblock' : 'Block'}
                            </Button>
                          )}
                          {u.userType === 'volunteer' && !u.isVerified && !u.isBlocked && (
                            <Button size="sm" className="ml-1 bg-green-600 hover:bg-green-700" disabled={!!busy} onClick={() => verify(u, true)}>Approve</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Bookings and provider applications */}
          <TabsContent value="bookings">
            <Card>
              <CardHeader className="flex flex-col gap-2 pb-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-base">Bookings and applications</CardTitle>
                <select value={bookingFilter} onChange={e => setBookingFilter(e.target.value)} className="h-9 rounded-md border px-2 text-sm">
                  <option value="">All</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="rejected">Rejected</option>
                </select>
              </CardHeader>
              <CardContent className="overflow-x-auto p-0">
                {bookings.length === 0 ? <p className="p-6 text-center text-slate-500">No bookings.</p> : (
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                      <tr><th className="p-3">Type</th><th className="p-3">What</th><th className="p-3">When</th><th className="p-3">Customer</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
                    </thead>
                    <tbody className="divide-y">
                      {bookings.map(b => (
                        <tr key={b._id}>
                          <td className="p-3">{BOOKING_KIND_LABEL[b.kind]}<div className="text-xs text-slate-500">{timeAgo(b.createdAt)}</div></td>
                          <td className="p-3">
                            <p className="font-medium">{b.provider?.name || b.service}</p>
                            {b.provider?.name && b.service && <p className="text-xs text-slate-500">{b.service}</p>}
                            {(b.petName || b.petType) && <p className="text-xs text-slate-500">Pet: {[b.petName, b.petType].filter(Boolean).join(', ')}</p>}
                            {b.notes && <p className="max-w-xs text-xs text-slate-600">{b.notes}</p>}
                          </td>
                          <td className="p-3">{b.date ? `${b.date}, ${b.time}` : '—'}</td>
                          <td className="p-3 text-slate-600">{b.name}<div className="text-xs"><a href={`tel:${b.phone}`} className="hover:underline">{b.phone}</a>{b.email ? ` · ${b.email}` : ''}</div>{!b.user && <div className="text-xs text-slate-400">guest</div>}</td>
                          <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${BOOKING_STATUS_STYLE[b.status]}`}>{b.status}</span></td>
                          <td className="space-x-1 whitespace-nowrap p-3 text-right">
                            {b.status === 'pending' && (
                              <>
                                <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={!!busy}
                                  onClick={() => run(`bk:${b._id}`, () => post(`/api/bookings/${b._id}/status`, { status: b.kind === 'consultation' || b.kind === 'petService' || b.kind === 'vetVisit' ? 'confirmed' : 'completed' }), b.kind === 'providerApplication' ? 'Application accepted' : b.kind === 'contactMessage' ? 'Marked as handled' : 'Booking confirmed')}>
                                  {b.kind === 'providerApplication' ? 'Accept' : b.kind === 'contactMessage' ? 'Mark handled' : 'Confirm'}
                                </Button>
                                <Button size="sm" variant="outline" className="text-red-600" disabled={!!busy}
                                  onClick={() => run(`bk:${b._id}`, () => post(`/api/bookings/${b._id}/status`, { status: 'rejected' }), 'Rejected')}>Reject</Button>
                              </>
                            )}
                            {b.status === 'confirmed' && (
                              <Button size="sm" variant="outline" disabled={!!busy}
                                onClick={() => run(`bk:${b._id}`, () => post(`/api/bookings/${b._id}/status`, { status: 'completed' }), 'Marked completed')}>Mark completed</Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Assign dialog */}
      <Dialog open={!!assignFor} onOpenChange={o => !o && setAssignFor(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Assign a volunteer</DialogTitle></DialogHeader>
          <p className="text-sm text-slate-600">{assignFor && `${domainInfo(assignFor.domain).label} for ${assignFor.user?.name}. Nearest volunteers first.`}</p>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {candidates.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No verified volunteers with a known location.</p>}
            {candidates.map(v => (
              <div key={v._id} className="flex items-center gap-3 rounded-lg border p-3">
                <span className={`h-2.5 w-2.5 rounded-full ${v.isAvailable ? 'bg-green-500' : 'bg-slate-300'}`} />
                <div className="flex-1">
                  <p className="font-medium">{v.name}</p>
                  <p className="text-xs text-slate-500">{formatDistance(v.distance)} away · {v.domains.length ? v.domains.map(d => domainInfo(d).short).join(', ') : 'All types'}</p>
                </div>
                <Button size="sm" disabled={!!busy} onClick={() => run(`assign:${v._id}`, () => post(`/api/admin/requests/${assignFor!._id}/assign`, { volunteerId: v._id }), `${v.name} assigned`).then(() => setAssignFor(null))}>
                  {busy === `assign:${v._id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Assign'}
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Escalate dialog */}
      <Dialog open={!!escalateFor} onOpenChange={o => !o && setEscalateFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-red-600" />Escalate to emergency services</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <select value={escalation.type} onChange={e => setEscalation({ ...escalation, type: e.target.value, contact: { ambulance: '108', police: '100', fire: '101', hospital: '' }[e.target.value] || '' })} className="h-10 w-full rounded-md border px-2">
              <option value="ambulance">Ambulance</option><option value="police">Police</option><option value="fire">Fire brigade</option><option value="hospital">Hospital</option>
            </select>
            <Input placeholder="Contact number or name" value={escalation.contact} onChange={e => setEscalation({ ...escalation, contact: e.target.value })} />
            <Textarea placeholder="Reason" value={escalation.reason} onChange={e => setEscalation({ ...escalation, reason: e.target.value })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEscalateFor(null)}>Cancel</Button>
            <Button className="bg-red-600 hover:bg-red-700" disabled={!!busy} onClick={() => run(`esc:${escalateFor!._id}`, () => post(`/api/admin/requests/${escalateFor!._id}/escalate`, escalation), 'Request escalated').then(() => setEscalateFor(null))}>Escalate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog open={!!rejectFor} onOpenChange={o => !o && setRejectFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject {rejectFor?.name}?</DialogTitle></DialogHeader>
          <Textarea placeholder="Reason shown to the volunteer (e.g. ID photo unreadable)" value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectFor(null)}>Cancel</Button>
            <Button className="bg-red-600 hover:bg-red-700" disabled={!!busy} onClick={() => verify(rejectFor!, false, rejectReason).then(() => setRejectFor(null))}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
