import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Shield, Users, Upload, Loader2, Check, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { homeFor, useAuth } from '@/lib/auth';
import { VOLUNTEER_SKILLS } from '@/lib/constants';
import { getPositionOnce } from '@/lib/useGeolocation';

const VEHICLES = ['None / on foot', 'Bicycle', 'Bike', 'Scooter', 'Car', 'Ambulance'];

const Signup = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { register } = useAuth();
  const userType = searchParams.get('type') === 'volunteer' ? 'volunteer' : 'helpseeker';
  const isVolunteer = userType === 'volunteer';

  const [form, setForm] = useState({ name: '', email: '', phoneNumber: '', password: '', confirmPassword: '', vehicleType: 'Bike' });
  const [skills, setSkills] = useState<string[]>([]);
  const [idProof, setIdProof] = useState<File | null>(null);
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const toggleSkill = (id: string) => setSkills(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));

  const validate = () => {
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    if (isVolunteer && skills.length === 0) return 'Pick at least one kind of emergency you can help with.';
    if (isVolunteer && !idProof) return 'Upload an ID proof so an admin can verify you.';
    if (!agree) return 'Please accept the terms to continue.';
    return '';
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate();
    if (problem) { setError(problem); return; }
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('email', form.email.trim());
      fd.append('phoneNumber', form.phoneNumber.trim());
      fd.append('password', form.password);
      fd.append('userType', isVolunteer ? 'volunteer' : 'helpSeeker');
      if (isVolunteer) {
        fd.append('domains', JSON.stringify(skills));
        fd.append('vehicleType', form.vehicleType);
        if (idProof) fd.append('idProof', idProof);
        // Best effort: store a starting location so matching works once approved.
        try {
          const p = await Promise.race([getPositionOnce(), new Promise<never>((_, r) => setTimeout(() => r(new Error()), 4000))]);
          fd.append('latitude', String(p.lat));
          fd.append('longitude', String(p.lng));
        } catch { /* optional */ }
      }
      const user = await register(fd);
      toast.success(isVolunteer ? 'Account created. An admin will verify your ID shortly.' : `Welcome to Rapid Rescue, ${user.name.split(' ')[0]}!`);
      navigate(homeFor(user), { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-red-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg py-6">
        <Button onClick={() => navigate('/')} variant="ghost" className="mb-6 text-gray-600 hover:text-gray-800">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Button>

        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur">
          <CardHeader className="text-center pb-4">
            <div className={`p-3 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center ${
              isVolunteer ? 'bg-gradient-to-r from-blue-600 to-green-600' : 'bg-gradient-to-r from-red-600 to-blue-600'
            }`}>
              {isVolunteer ? <Users className="h-8 w-8 text-white" /> : <Shield className="h-8 w-8 text-white" />}
            </div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-red-600 to-blue-600 bg-clip-text text-transparent">
              Join Rapid Rescue
            </CardTitle>
            <p className="text-gray-600 mt-2">{isVolunteer ? 'Become a community hero' : 'Get help when you need it'}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
              {(['helpseeker', 'volunteer'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setSearchParams({ type: t }); setError(''); }}
                  className={`rounded-md py-2 text-sm font-semibold transition ${userType === t ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {t === 'volunteer' ? 'I want to volunteer' : 'I may need help'}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" autoComplete="name" placeholder="Your full name" value={form.name} onChange={set('name')} required className="h-11" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required className="h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={form.phoneNumber} onChange={set('phoneNumber')} required className="h-11" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={form.password} onChange={set('password')} required className="h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input id="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} required className="h-11" />
                </div>
              </div>

              {isVolunteer && (
                <>
                  <div className="space-y-2">
                    <Label>What can you help with?</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {VOLUNTEER_SKILLS.map(s => {
                        const on = skills.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => toggleSkill(s.id)}
                            className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-sm transition ${on ? 'border-green-500 bg-green-50 ring-1 ring-green-500' : 'border-slate-200 hover:border-slate-300'}`}
                          >
                            <span className={`flex h-8 w-8 items-center justify-center rounded-md ${s.bg}`}><s.icon className={`h-4 w-4 ${s.color}`} /></span>
                            <span className="flex-1 font-medium">{s.short}</span>
                            {on && <Check className="h-4 w-4 text-green-600" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="vehicle">How do you usually travel?</Label>
                    <select id="vehicle" value={form.vehicleType} onChange={set('vehicleType')} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
                      {VEHICLES.map(v => <option key={v}>{v}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="idProof">ID proof (Aadhaar, PAN or driving licence)</Label>
                    <label htmlFor="idProof" className="flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed border-slate-300 p-4 hover:border-blue-400 hover:bg-blue-50/40">
                      {idProof ? <FileText className="h-6 w-6 text-blue-600" /> : <Upload className="h-6 w-6 text-slate-400" />}
                      <span className="text-sm text-slate-600">{idProof ? idProof.name : 'Upload a clear photo or PDF (max 5 MB)'}</span>
                    </label>
                    <input id="idProof" type="file" accept="image/*,.pdf" className="sr-only" onChange={e => setIdProof(e.target.files?.[0] || null)} />
                  </div>
                </>
              )}

              <div className="flex items-start space-x-2">
                <Checkbox id="terms" checked={agree} onCheckedChange={c => setAgree(Boolean(c))} className="mt-0.5" />
                <Label htmlFor="terms" className="text-sm font-normal leading-snug">
                  I agree to the Terms and Privacy Policy, and to share my location while {isVolunteer ? 'I am online as a volunteer' : 'a request is open'}.
                </Label>
              </div>

              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-gradient-to-r from-red-600 to-blue-600 hover:from-red-700 hover:to-blue-700 text-white font-semibold text-lg"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create account'}
              </Button>
            </form>

            {isVolunteer && (
              <div className="mt-6 rounded-lg bg-blue-50 p-4 text-sm">
                <h4 className="mb-2 font-semibold text-blue-800">How verification works</h4>
                <ol className="list-decimal space-y-1 pl-5 text-blue-700">
                  <li>You sign up and upload your ID.</li>
                  <li>An administrator reviews it.</li>
                  <li>Once approved, you go online and get alerts for emergencies near you.</li>
                </ol>
              </div>
            )}

            <p className="mt-6 text-center text-sm text-gray-600">
              Already have an account? <Link to="/login" className="font-medium text-blue-600 hover:underline">Sign in</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Signup;
