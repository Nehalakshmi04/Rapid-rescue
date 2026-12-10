import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CalendarCheck, CheckCircle, Clock, CreditCard, Loader2, PawPrint, Phone, User } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { post } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { PET_SERVICES, PROFESSIONALS, TIME_SLOTS, VETS, type Provider } from '@/lib/catalog';

type Kind = 'consultation' | 'petService' | 'vetVisit';

// One booking page for professional consultations, vet visits and pet services.
//   /professional/:id/book, /book-consultation?pro=<id>   -> consultation
//   /petcare/vet/:id                                      -> vet visit
//   /book-pet-service?service=<slug>, /pet-grooming ...   -> pet service
const BookConsultation = () => {
  const { id } = useParams();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const kind: Kind = pathname.startsWith('/petcare/vet') ? 'vetVisit'
    : pathname.startsWith('/professional') || pathname.startsWith('/book-consultation') ? 'consultation'
    : 'petService';

  const pathSlug = pathname.match(/^\/pet-([a-z]+)$/)?.[1];
  const [providerId, setProviderId] = useState(id || params.get('pro') || '');
  const [serviceSlug, setServiceSlug] = useState(pathSlug || params.get('service') || '');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', notes: '', petName: '', petType: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<null | { date: string; time: string; what: string }>(null);

  useEffect(() => {
    if (user) setForm(f => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phoneNumber }));
  }, [user]);

  const list = kind === 'vetVisit' ? VETS : PROFESSIONALS;
  const provider: Provider | undefined = kind === 'petService' ? undefined : list.find(p => p.id === providerId);
  const service = PET_SERVICES.find(s => s.slug === serviceSlug);
  const isPet = kind !== 'consultation';

  const heading = kind === 'consultation' ? 'Book a consultation' : kind === 'vetVisit' ? 'Book a vet visit' : 'Book a pet service';
  const price = provider?.price || service?.price || '';
  const what = provider ? provider.name : service ? service.title : '';
  const today = useMemo(() => new Date().toISOString().split('T')[0], []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kind !== 'petService' && !provider) return toast.error('Please choose who you want to book.');
    if (kind === 'petService' && !service) return toast.error('Please choose a service.');
    if (!date || !time) return toast.error('Please choose a date and a time.');
    if (!form.name.trim() || !form.phone.trim()) return toast.error('Please enter your name and phone number.');
    setSubmitting(true);
    try {
      await post('/api/bookings', {
        kind,
        provider: provider ? { id: provider.id, name: provider.name, specialty: provider.specialty } : undefined,
        service: kind === 'petService' ? service?.title : kind === 'vetVisit' ? 'Vet visit' : provider?.specialty,
        date, time, price,
        ...form,
      });
      setDone({ date, time, what });
      toast.success('Booking received');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <Header />
        <div className="container mx-auto max-w-lg px-4 py-16">
          <Card className="text-center">
            <CardContent className="space-y-4 p-8">
              <CheckCircle className="mx-auto h-14 w-14 text-green-500" />
              <h1 className="text-2xl font-bold">Booking received</h1>
              <p className="text-slate-600">{done.what} on <b>{done.date}</b> at <b>{done.time}</b>. Our team will confirm it shortly{user ? ' and you will get a notification' : ' by phone'}.</p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {user && <Button asChild><Link to="/bookings">View my bookings</Link></Button>}
                <Button variant="outline" onClick={() => navigate(isPet ? '/petcare' : '/professional-help')}>Back to services</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 lg:grid-cols-2">
          <Card className="h-fit">
            <CardHeader>
              <div className="flex items-center space-x-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-200">
                  {isPet ? <PawPrint className="h-8 w-8 text-gray-500" /> : <User className="h-8 w-8 text-gray-400" />}
                </div>
                <div>
                  <CardTitle>{what || heading}</CardTitle>
                  <p className="text-gray-600">{provider?.specialty || (service ? 'Pet care service' : 'Choose below')}</p>
                  {price && <Badge className="mt-2">{price}</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center text-sm text-gray-600"><CheckCircle className="mr-2 h-4 w-4 text-green-500" />Verified provider</div>
              <div className="flex items-center text-sm text-gray-600"><Clock className="mr-2 h-4 w-4" />{provider?.availability || 'Pick a slot that suits you'}</div>
              {provider?.phone && (
                <a href={`tel:${provider.phone}`} className="flex items-center text-sm text-blue-700 hover:underline"><Phone className="mr-2 h-4 w-4" />{provider.phone}</a>
              )}
              {!user && (
                <p className="rounded-md bg-blue-50 p-3 text-sm text-blue-800">
                  <Link to={`/login?next=${encodeURIComponent(pathname + (params.toString() ? `?${params}` : ''))}`} className="font-semibold underline">Log in</Link> to track this booking in your account. You can also book as a guest.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{heading}</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-6">
                {kind !== 'petService' ? (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">{kind === 'vetVisit' ? 'Veterinarian' : 'Professional'} *</label>
                    <select value={providerId} onChange={e => setProviderId(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required>
                      <option value="">Choose…</option>
                      {list.map(p => <option key={p.id} value={p.id}>{p.name} · {p.specialty}</option>)}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">Service *</label>
                    <select value={serviceSlug} onChange={e => setServiceSlug(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required>
                      <option value="">Choose…</option>
                      {PET_SERVICES.map(s => <option key={s.slug} value={s.slug}>{s.title} ({s.price})</option>)}
                    </select>
                  </div>
                )}

                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-800">Your details</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium">Full name *</label>
                      <Input value={form.name} onChange={set('name')} placeholder="Your full name" required />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Phone number *</label>
                      <Input value={form.phone} onChange={set('phone')} placeholder="Your phone number" required />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">Email</label>
                    <Input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
                  </div>
                  {isPet && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium">Pet's name</label>
                        <Input value={form.petName} onChange={set('petName')} placeholder="e.g. Bruno" />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium">Type of pet</label>
                        <Input value={form.petType} onChange={set('petType')} placeholder="Dog, cat, bird…" />
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-sm font-medium">{isPet ? 'Anything we should know?' : 'Brief description of the issue'}</label>
                    <Textarea value={form.notes} onChange={set('notes')} rows={3} placeholder="Optional" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-800">Date *</h3>
                  <Input type="date" value={date} onChange={e => setDate(e.target.value)} min={today} required />
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-800">Time *</h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {TIME_SLOTS.map(t => (
                      <Button key={t} type="button" variant={time === t ? 'default' : 'outline'} onClick={() => setTime(t)} className="text-sm">{t}</Button>
                    ))}
                  </div>
                </div>

                {price && (
                  <div className="rounded-lg bg-gray-50 p-4">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium">Fee</span>
                      <span className="text-lg font-semibold">{price}</span>
                    </div>
                    <p className="text-sm text-gray-600">Pay the provider at the session. No online payment is taken.</p>
                  </div>
                )}

                <Button type="submit" disabled={submitting} className="w-full bg-blue-600 hover:bg-blue-700">
                  {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : price ? <CreditCard className="mr-2 h-4 w-4" /> : <CalendarCheck className="mr-2 h-4 w-4" />}
                  Confirm booking
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default BookConsultation;
