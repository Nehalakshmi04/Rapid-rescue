import { useState } from 'react';
import { Award, KeyRound, Loader2, Plus, Save, ShieldCheck, Star, Trash2, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { put } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { domainInfo } from '@/lib/constants';
import type { User } from '@/lib/types';

const ROLE_LABEL: Record<string, string> = { helpSeeker: 'Help seeker', volunteer: 'Volunteer', admin: 'Administrator', professional: 'Professional' };

const Profile = () => {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [contacts, setContacts] = useState(user?.emergencyContacts || []);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState('');

  if (!user) return null;

  const save = async (kind: 'profile' | 'password') => {
    setSaving(kind);
    try {
      const body = kind === 'profile' ? { name, phoneNumber: phone, emergencyContacts: contacts.filter(c => c.name && c.phone) } : pw;
      const r = await put<{ user: User }>('/api/users/me', body);
      setUser(r.user);
      if (kind === 'password') setPw({ currentPassword: '', newPassword: '' });
      toast.success(kind === 'profile' ? 'Profile saved' : 'Password changed');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card className="mb-6 overflow-hidden">
          <div className="h-20 bg-gradient-to-r from-red-600 to-blue-600" />
          <CardContent className="-mt-10 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-end">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-blue-100 text-3xl font-bold text-blue-700 shadow">
              {user.name[0]}
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">{user.name}</h1>
              <p className="text-slate-600">{ROLE_LABEL[user.userType]} · {user.email}</p>
            </div>
            {user.userType === 'volunteer' && (
              <div className="flex gap-4 text-center">
                <div><p className="flex items-center gap-1 text-xl font-bold"><Award className="h-5 w-5 text-green-600" />{user.completedRequests}</p><p className="text-xs text-slate-500">helped</p></div>
                <div><p className="flex items-center gap-1 text-xl font-bold"><Star className="h-5 w-5 fill-amber-400 text-amber-400" />{user.ratingCount ? user.rating.toFixed(1) : '—'}</p><p className="text-xs text-slate-500">rating</p></div>
                <div><p className="flex items-center gap-1 text-xl font-bold"><ShieldCheck className={`h-5 w-5 ${user.isVerified ? 'text-green-600' : 'text-amber-500'}`} /></p><p className="text-xs text-slate-500">{user.isVerified ? 'verified' : user.verificationStatus}</p></div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><UserIcon className="h-5 w-5" />Personal details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5"><Label>Full name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Email</Label><Input value={user.email} disabled /></div>
              {user.userType === 'volunteer' && (
                <div className="space-y-1.5">
                  <Label>Skills</Label>
                  <div className="flex flex-wrap gap-1">{user.domains.length ? user.domains.map(d => <span key={d} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{domainInfo(d).short}</span>) : <span className="text-sm text-slate-500">All emergency types</span>}</div>
                  <p className="text-xs text-slate-500">Change skills from your dashboard.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Emergency contacts</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-slate-600">Shared with the volunteer and admins when you raise a request.</p>
              {contacts.map((c, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                  <Input placeholder="Name" value={c.name} onChange={e => setContacts(cs => cs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  <Input placeholder="Phone" value={c.phone} onChange={e => setContacts(cs => cs.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} />
                  <Button variant="ghost" size="icon" onClick={() => setContacts(cs => cs.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              {contacts.length < 5 && (
                <Button variant="outline" size="sm" onClick={() => setContacts(cs => [...cs, { name: '', relationship: '', phone: '' }])}><Plus className="mr-1 h-4 w-4" />Add contact</Button>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-4 flex justify-end">
          <Button onClick={() => save('profile')} disabled={!!saving}>{saving === 'profile' ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="mr-2 h-4 w-4" />Save profile</>}</Button>
        </div>

        <Card className="mt-6">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-5 w-5" />Change password</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="space-y-1.5"><Label>Current password</Label><Input type="password" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>New password</Label><Input type="password" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></div>
            <Button variant="outline" onClick={() => save('password')} disabled={!!saving || !pw.newPassword}>Update</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
