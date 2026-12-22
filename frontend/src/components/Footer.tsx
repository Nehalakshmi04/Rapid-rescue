import { Link } from 'react-router-dom';
import { Phone, ShieldCheck } from 'lucide-react';
import Logo from './Logo';

const COLUMNS = [
  {
    title: 'Emergency',
    links: [
      ['Request help (SOS)', '/emergency-help'],
      ['Accident help', '/emergency-help?type=accident'],
      ['Women safety', '/women-safety'],
      ['Animal rescue', '/animal-rescue'],
    ],
  },
  {
    title: 'Services',
    links: [
      ['Mental health', '/professional/mental-health'],
      ['Legal aid', '/professional/legal'],
      ['Financial advice', '/professional/financial'],
      ['Pet care', '/petcare'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About us', '/about'],
      ['Become a volunteer', '/signup?type=volunteer'],
      ['Join as a professional', '/register-professional'],
      ['Contact us', '/contact'],
    ],
  },
  {
    title: 'Support',
    links: [
      ['Help center', '/help'],
      ['My bookings', '/bookings'],
      ['Privacy policy', '/privacy'],
      ['Terms of service', '/terms'],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative mt-16 bg-ink text-slate-300">
      <div className="container mx-auto px-4 py-14">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div className="space-y-5">
            <Logo light />
            <p className="max-w-xs text-sm leading-relaxed text-slate-400">
              Nearby volunteers and trusted professionals, one tap away. Help when it matters most.
            </p>
            <a
              href="tel:112"
              className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition-colors hover:bg-white/10"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white"><Phone className="h-4 w-4" /></span>
              <span>
                <span className="block text-xs text-slate-400">National emergency</span>
                <span className="block font-display text-lg font-bold text-white">112</span>
              </span>
            </a>
          </div>
          {COLUMNS.map(col => (
            <div key={col.title}>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{col.title}</h3>
              <ul className="space-y-2.5 text-sm">
                {col.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-slate-400 transition-colors hover:text-white">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Rapid Rescue. Saving lives, one tap at a time.</p>
          <p className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-green-400" /> Every volunteer is ID-verified by our team</p>
        </div>
      </div>
    </footer>
  );
}
