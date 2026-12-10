import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Phone, Mail, ArrowLeft, Shield, Loader2, Eye, EyeOff } from 'lucide-react';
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-red-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Button onClick={() => navigate('/')} variant="ghost" className="mb-6 text-gray-600 hover:text-gray-800">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Button>

        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur">
          <CardHeader className="text-center pb-4">
            <div className="p-3 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gradient-to-r from-red-600 to-blue-600">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-red-600 to-blue-600 bg-clip-text text-transparent">
              Welcome back
            </CardTitle>
            <p className="text-gray-600 mt-2">Sign in to request help, respond, or manage the platform</p>
          </CardHeader>

          <CardContent>
            <Tabs value={method} onValueChange={v => { setMethod(v as 'email' | 'phone'); setIdentifier(''); }} className="mb-6">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="email" className="flex items-center gap-2"><Mail className="h-4 w-4" />Email</TabsTrigger>
                <TabsTrigger value="phone" className="flex items-center gap-2"><Phone className="h-4 w-4" />Phone</TabsTrigger>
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
                className="w-full h-12 bg-gradient-to-r from-red-600 to-blue-600 hover:from-red-700 hover:to-blue-700 text-white font-semibold text-lg"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Sign in'}
              </Button>
            </form>

            <div className="mt-6 space-y-3 text-center text-sm text-gray-600">
              <p>
                New here?{' '}
                <Link to="/signup?type=helpseeker" className="font-medium text-blue-600 hover:underline">Create an account</Link>
                {' '}or{' '}
                <Link to="/signup?type=volunteer" className="font-medium text-green-700 hover:underline">become a volunteer</Link>
              </p>
              <div className="rounded-lg bg-red-50 p-3 text-red-800">
                In immediate danger? <a href="tel:112" className="font-bold underline">Call 112</a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
