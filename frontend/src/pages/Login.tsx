import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/components/AuthLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Phone, Mail, Loader2, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { homeFor, useAuth } from '@/lib/auth';

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, user } = useAuth();
  const next = searchParams.get('next');

  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (user && !submitting) return <Navigate to={next || homeFor(user)} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const u = await login(identifier.trim(), password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}!`);
      navigate(next || homeFor(u), { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Welcome back</h1>
          <p className="mt-2 text-slate-500">Sign in to request help, respond to alerts, or manage the platform.</p>
        </div>
        <div>
            <Tabs value={method} onValueChange={v => { setMethod(v as 'email' | 'phone'); setIdentifier(''); }} className="mb-6">
              <TabsList className="grid h-11 w-full grid-cols-2 rounded-xl bg-slate-100 p-1">
                <TabsTrigger value="email" className="flex items-center gap-2 rounded-lg"><Mail className="h-4 w-4" />Email</TabsTrigger>
                <TabsTrigger value="phone" className="flex items-center gap-2 rounded-lg"><Phone className="h-4 w-4" />Phone</TabsTrigger>
              </TabsList>
            </Tabs>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="identifier">{method === 'email' ? 'Email address' : 'Phone number'}</Label>
                <Input
                  id="identifier"
                  type={method === 'email' ? 'email' : 'tel'}
                  autoComplete={method === 'email' ? 'email' : 'tel'}
                  placeholder={method === 'email' ? 'you@example.com' : '+91 98765 43210'}
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  required
                  className="h-12"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    className="h-12 pr-12"
                  />
                  <button type="button" onClick={() => setShowPassword(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Show password">
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-red-600 hover:bg-red-700 shadow-glow text-white font-semibold text-lg"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Sign in'}
              </Button>
            </form>

            <div className="mt-6 space-y-3 text-center text-sm text-gray-600">
              <p>
                New here?{' '}
                <Link to="/signup?type=helpseeker" className="font-medium text-ink underline-offset-4 hover:underline">Create an account</Link>
                {' '}or{' '}
                <Link to="/signup?type=volunteer" className="font-medium text-red-600 underline-offset-4 hover:underline">become a volunteer</Link>
              </p>
              <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-red-800 lg:hidden">
                In immediate danger? <a href="tel:112" className="font-bold underline">Call 112</a>
              </div>
            </div>
        </div>
    </AuthLayout>
  );
};

export default Login;
