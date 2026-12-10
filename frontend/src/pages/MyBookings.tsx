import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Loader2, PawPrint, User } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { get, post } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { BOOKING_KIND_LABEL, BOOKING_STATUS_STYLE } from '@/lib/bookings';

const MyBookings = () => {
  const [items, setItems] = useState<Booking[] | null>(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => get<{ items: Booking[] }>('/api/bookings/mine').then(r => setItems(r.items)).catch(err => { setItems([]); toast.error(err.message); }), []);
  useEffect(() => { load(); }, [load]);

  const cancel = async (b: Booking) => {
    setBusy(b._id);
    try {
      await post(`/api/bookings/${b._id}/cancel`);
      toast.success('Booking cancelled');
      load();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-3xl font-bold"><CalendarCheck className="h-7 w-7 text-blue-600" />My bookings</h1>
          <div className="flex gap-2">
            <Button asChild variant="outline"><Link to="/professional-help">Book a professional</Link></Button>
            <Button asChild variant="outline"><Link to="/book-pet-service">Book pet care</Link></Button>
          </div>
        </div>
        <Card>
          <CardHeader><CardTitle>Your bookings and applications</CardTitle></CardHeader>
          <CardContent>
            {items === null ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-slate-500">No bookings yet.</p>
            ) : (
              <ul className="divide-y">
                {items.map(b => (
                  <li key={b._id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                      {b.kind === 'consultation' ? <User className="h-5 w-5 text-blue-600" /> : <PawPrint className="h-5 w-5 text-emerald-600" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{b.provider?.name || b.service || BOOKING_KIND_LABEL[b.kind]}</p>
                      <p className="text-sm text-slate-500">
                        {BOOKING_KIND_LABEL[b.kind]}{b.service && b.provider?.name ? ` · ${b.service}` : ''}{b.date ? ` · ${b.date} at ${b.time}` : ''} · booked {timeAgo(b.createdAt)}
                      </p>
                      {b.adminNote && <p className="text-sm text-slate-600">Note: {b.adminNote}</p>}
                    </div>
                    <Badge className={`${BOOKING_STATUS_STYLE[b.status]} capitalize`}>{b.status}</Badge>
                    {['pending', 'confirmed'].includes(b.status) && !['providerApplication', 'contactMessage'].includes(b.kind) && (
                      <Button size="sm" variant="ghost" disabled={busy === b._id} onClick={() => cancel(b)}>Cancel</Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MyBookings;
