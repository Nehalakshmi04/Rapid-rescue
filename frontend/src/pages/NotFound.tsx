import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { ArrowLeft, Compass, Siren } from 'lucide-react';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen rr-page-bg">
      <Header />
      <section className="relative overflow-hidden">
        <div className="rr-grid-bg absolute inset-0" aria-hidden="true" />
        <div className="container relative mx-auto flex flex-col items-center px-4 py-24 text-center md:py-32">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white text-red-600 shadow-soft">
            <Compass className="h-8 w-8" />
          </span>
          <p className="mt-8 font-display text-7xl font-extrabold tracking-tight text-ink md:text-8xl">404</p>
          <h1 className="mt-3 text-2xl font-bold text-ink md:text-3xl">We couldn’t find that page</h1>
          <p className="mt-3 max-w-md text-slate-500">
            The link may be old or mistyped. If you need help right now, you can still raise an SOS.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="rounded-2xl bg-ink text-white hover:bg-ink-soft">
              <Link to="/"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
            </Button>
            <Button asChild size="lg" className="rounded-2xl bg-red-600 text-white shadow-glow hover:bg-red-700">
              <Link to="/emergency-help"><Siren className="h-4 w-4" /> Get emergency help</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default NotFound;
