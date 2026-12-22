import { Link } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, MapPin, Radio } from 'lucide-react';
import Logo from './Logo';

const POINTS = [
  { icon: Radio, title: 'One-tap SOS', text: 'Nearby volunteers are alerted in seconds.' },
  { icon: MapPin, title: 'Live tracking', text: 'Follow your helper on the map until they arrive.' },
  { icon: BadgeCheck, title: 'Verified people', text: 'Every volunteer is ID-checked by our team.' },
];

/** Split screen used by sign-in and sign-up: brand story on the left, form on the right. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="rr-cta hidden flex-col justify-between p-12 text-white lg:flex">
        <div className="rr-grid-bg absolute inset-0 opacity-20 invert" aria-hidden="true" />
        <Logo light className="relative" />
        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-[1.1]">Help is closer than you think.</h2>
          <p className="mt-4 text-lg text-slate-300">A community of verified volunteers and professionals, ready when you need them.</p>
          <ul className="mt-10 space-y-5">
            {POINTS.map(p => (
              <li key={p.title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                  <p.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">{p.title}</span>
                  <span className="block text-sm text-slate-400">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-slate-400">
          In immediate danger? <a href="tel:112" className="font-semibold text-white underline-offset-4 hover:underline">Call 112</a>
        </p>
      </aside>

      <main className="rr-page-bg flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo className="lg:invisible" />
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md animate-fade-in">{children}</div>
        </div>
      </main>
    </div>
  );
}
