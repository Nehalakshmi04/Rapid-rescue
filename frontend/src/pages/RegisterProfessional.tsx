import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { post } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const FIELDS = ['Veterinarian', 'Pet groomer', 'Pet trainer', 'Pet boarding', 'Pet transport', 'Pet photographer', 'Mental health', 'Legal', 'Financial', 'Tutoring', 'Other'];

// Professionals apply to be listed. Admins review applications in the admin panel.
const RegisterProfessional = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', service: 'Veterinarian', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (user) setForm(f => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phoneNumber }));
  }, [user]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await post('/api/bookings', { kind: 'providerApplication', ...form });
      setDone(true);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <Header />
      <div className="container mx-auto max-w-xl px-4 py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6"><ArrowLeft className="mr-2 h-4 w-4" />Back</Button>
        {done ? (
          <Card className="text-center">
            <CardContent className="space-y-4 p-8">
              <CheckCircle className="mx-auto h-14 w-14 text-green-500" />
              <h1 className="text-2xl font-bold">Application received</h1>
              <p className="text-slate-600">Thank you. Our team will review it and contact you on {form.phone}.</p>
              <Button asChild variant="outline"><Link to="/petcare">Back to Pet Care</Link></Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Briefcase className="h-5 w-5 text-blue-600" />Register as a professional</CardTitle>
              <p className="text-sm text-slate-600">Vets, groomers, trainers and other professionals can apply to be listed on Rapid Rescue.</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">Full name or business name *</label>
                  <Input value={form.name} onChange={set('name')} required />
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">Phone *</label>
                    <Input value={form.phone} onChange={set('phone')} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">Email</label>
                    <Input type="email" value={form.email} onChange={set('email')} />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Field *</label>
                  <select value={form.service} onChange={set('service')} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                    {FIELDS.map(f => <option key={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Qualifications, experience and area you serve</label>
                  <Textarea value={form.notes} onChange={set('notes')} rows={4} />
                </div>
                <Button type="submit" disabled={submitting} className="w-full bg-blue-600 hover:bg-blue-700">
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Submit application
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default RegisterProfessional;
