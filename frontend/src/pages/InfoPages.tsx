import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, HelpCircle, Loader2, Mail, Phone, ScrollText, Shield } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { post } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { HELPLINES } from '@/lib/constants';

function Page({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <div className="container mx-auto max-w-3xl px-4 py-10">
        <h1 className="mb-6 flex items-center gap-2 text-3xl font-bold"><Icon className="h-7 w-7 text-blue-600" />{title}</h1>
        <div className="space-y-6">{children}</div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-lg">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-2 text-slate-700">{children}</CardContent>
    </Card>
  );
}

const FAQ = [
  { q: 'How do I ask for emergency help?', a: <>Press <Link className="text-blue-700 underline" to="/emergency-help">SOS</Link>, choose the type of emergency and confirm your location. Nearby verified volunteers are alerted at once, and you can track the one who accepts live on the map. For life-threatening situations, also call 112.</> },
  { q: 'Do I need an account?', a: <>Yes for SOS requests, so volunteers can see your exact location and call you. <Link className="text-blue-700 underline" to="/signup">Signing up</Link> takes under a minute.</> },
  { q: 'How do I become a volunteer?', a: <><Link className="text-blue-700 underline" to="/signup?type=volunteer">Sign up as a volunteer</Link>, choose the emergencies you can help with and upload an ID proof. Once an admin approves you, go online on your dashboard to receive nearby requests.</> },
  { q: 'How do bookings work?', a: <>Book a <Link className="text-blue-700 underline" to="/professional-help">professional</Link> or <Link className="text-blue-700 underline" to="/book-pet-service">pet care service</Link>, pick a date and time, and our team confirms it. Signed-in users see the status under <Link className="text-blue-700 underline" to="/bookings">My bookings</Link>.</> },
  { q: 'I found an injured animal. What do I do?', a: <>Use <Link className="text-blue-700 underline" to="/animal-rescue">Animal Rescue</Link> to alert nearby volunteers, or call the animal helpline 1962.</> },
  { q: 'How do I delete my account or download my data?', a: <>Open <Link className="text-blue-700 underline" to="/settings">Settings</Link> → Privacy to export your data, or Account to delete your account.</> },
];

export function HelpCenter() {
  return (
    <Page icon={HelpCircle} title="Help Center">
      {FAQ.map(f => <Section key={f.q} title={f.q}><p>{f.a}</p></Section>)}
      <Section title="Still need help?"><p><Link className="text-blue-700 underline" to="/contact">Contact us</Link> and our team will get back to you.</p></Section>
    </Page>
  );
}

export function ContactUs() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', notes: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (user) setForm(f => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phoneNumber }));
  }, [user]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await post('/api/bookings', { kind: 'contactMessage', service: 'Contact form', ...form });
      setSent(true);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Page icon={Mail} title="Contact us">
      <Section title="In an emergency">
        <p>Do not wait for a reply. Use <Link className="font-semibold text-red-600 underline" to="/emergency-help">SOS</Link> or call:</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {HELPLINES.map(h => (
            <a key={h.number} href={`tel:${h.number}`} className="rounded-lg border bg-white p-2 text-center hover:bg-red-50">
              <p className="text-lg font-bold text-red-600">{h.number}</p><p className="text-xs text-slate-600">{h.name}</p>
            </a>
          ))}
        </div>
      </Section>
      <Section title="Send us a message">
        {sent ? (
          <p className="flex items-center gap-2 text-green-700"><CheckCircle className="h-5 w-5" />Thanks, your message has reached our team. We will reply on {form.phone || form.email}.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input value={form.name} onChange={set('name')} placeholder="Your name *" required />
              <Input value={form.phone} onChange={set('phone')} placeholder="Phone *" required />
            </div>
            <Input type="email" value={form.email} onChange={set('email')} placeholder="Email" />
            <Textarea value={form.notes} onChange={set('notes')} rows={4} placeholder="How can we help? *" required />
            <Button type="submit" disabled={sending} className="bg-blue-600 hover:bg-blue-700">
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Phone className="mr-2 h-4 w-4" />}Send message
            </Button>
          </form>
        )}
      </Section>
    </Page>
  );
}

export function PrivacyPolicy() {
  return (
    <Page icon={Shield} title="Privacy Policy">
      <Section title="What we collect">
        <p>Your name, email, phone number and password (stored encrypted). Your location when you raise an SOS or go online as a volunteer. Volunteers' ID proofs for verification. Requests, bookings and messages you send through the app.</p>
      </Section>
      <Section title="How we use it">
        <p>To match emergency requests with nearby volunteers, show the assigned volunteer and the requester each other's location and phone number during a request, verify volunteers, and manage bookings. We do not sell your data.</p>
      </Section>
      <Section title="Who can see it">
        <p>Volunteers see a request's location, description and contact number. Requesters see their volunteer's name, phone and live location while the request is active. Platform admins can see accounts, requests and bookings to keep the service safe.</p>
      </Section>
      <Section title="Your choices">
        <p>You can edit your profile, download all your data, or delete your account at any time from <Link className="text-blue-700 underline" to="/settings">Settings</Link>.</p>
      </Section>
    </Page>
  );
}

export function TermsOfService() {
  return (
    <Page icon={ScrollText} title="Terms of Service">
      <Section title="Not a replacement for emergency services">
        <p>Rapid Rescue connects you with community volunteers. It does not replace police, ambulance or fire services. In a life-threatening emergency, always call 112.</p>
      </Section>
      <Section title="Using the service">
        <p>Give accurate information, raise SOS requests only for real situations, and treat volunteers and requesters with respect. False alerts or abuse can lead to your account being blocked.</p>
      </Section>
      <Section title="Volunteers">
        <p>Volunteers help voluntarily and must be verified by an admin. They should act within their abilities and call professional services when needed.</p>
      </Section>
      <Section title="Bookings">
        <p>Bookings with professionals and pet-care providers are confirmed by our team. Fees are paid to the provider at the session.</p>
      </Section>
    </Page>
  );
}
