import { Link, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Brain,
  Car,
  Flame,
  HandHeart,
  Landmark,
  MapPin,
  Navigation,
  PawPrint,
  Phone,
  Radio,
  Scale,
  Shield,
  Siren,
  Star,
  Stethoscope,
  Users,
} from 'lucide-react';

const EMERGENCIES = [
  { title: 'Accident help', text: 'Road or home accidents', icon: Car, path: '/emergency/accident' },
  { title: 'Elderly care', text: 'Falls, illness, assistance', icon: HandHeart, path: '/emergency/elderly' },
  { title: 'Women safety', text: 'Feel unsafe? Alert now', icon: Shield, path: '/emergency/women-safety' },
  { title: 'Fire emergency', text: 'Evacuation and support', icon: Flame, path: '/emergency/fire' },
];

const PROFESSIONALS = [
  { title: 'Mental health', text: 'Counsellors and psychologists', icon: Brain, path: '/professional/mental-health', tint: 'bg-purple-50 text-purple-600' },
  { title: 'Legal aid', text: 'Affordable advice from lawyers', icon: Scale, path: '/professional/legal', tint: 'bg-blue-50 text-blue-600' },
  { title: 'Financial advice', text: 'Planning, debt and savings', icon: Landmark, path: '/professional/financial', tint: 'bg-amber-50 text-amber-600' },
  { title: 'Weekend tutoring', text: 'Learning support for kids', icon: BookOpen, path: '/professional/tutoring', tint: 'bg-green-50 text-green-600' },
];

const STATS = [
  { value: '24/7', label: 'Always on' },
  { value: '5,000+', label: 'Verified volunteers' },
  { value: '< 5 min', label: 'Average response' },
  { value: '500+', label: 'Cities covered' },
];

const STEPS = [
  { icon: Siren, title: 'Tap SOS', text: 'Pick what happened. Your location is shared automatically, no typing needed.' },
  { icon: Radio, title: 'Nearby helpers are alerted', text: 'Verified volunteers closest to you get your request instantly and one accepts.' },
  { icon: Navigation, title: 'Track them live', text: 'Watch your helper on the map until they arrive, then rate the help you got.' },
];

/** The hero illustration: a live rescue card on a stylised map. */
function LiveRescuePreview() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-red-200/50 via-transparent to-blue-200/60 blur-2xl" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white p-3 shadow-lift">
        {/* Map */}
        <div className="relative h-72 overflow-hidden rounded-[1.5rem] bg-[#EEF1F7] sm:h-80">
          <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="400" height="300" fill="#EEF1F7" />
            <path d="M0 210 C 90 190, 140 240, 230 215 S 360 170, 400 185 L400 300 L0 300 Z" fill="#DCEFE5" />
            <circle cx="70" cy="60" r="38" fill="#DCEFE5" />
            <g stroke="#fff" strokeWidth="14" strokeLinecap="round" fill="none">
              <path d="M-10 120 L 410 100" />
              <path d="M140 -10 L 170 310" />
              <path d="M300 -10 L 280 310" />
              <path d="M-10 250 L 410 235" />
            </g>
            <g stroke="#E2E6EF" strokeWidth="6" strokeLinecap="round" fill="none">
              <path d="M30 -10 L 50 310" />
              <path d="M-10 40 L 410 30" />
              <path d="M220 -10 L 225 310" />
              <path d="M-10 180 L 410 165" />
            </g>
            <path d="M285 60 C 270 90, 230 105, 215 140 S 170 170, 160 200" stroke="#DE2D2D" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" fill="none" />
          </svg>
          {/* Volunteer pin */}
          <div className="absolute left-[69%] top-[14%] -translate-x-1/2 -translate-y-1/2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-blue-600 text-white shadow-lift">
              <Car className="h-4 w-4" />
            </div>
          </div>
          {/* Your pin */}
          <div className="absolute left-[40%] top-[67%] -translate-x-1/2 -translate-y-1/2">
            <span className="absolute inset-0 rounded-full bg-red-500 animate-ping-slow" />
            <div className="relative flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white bg-red-600 text-white shadow-glow">
              <MapPin className="h-5 w-5" />
            </div>
          </div>
          {/* Floating ETA chip */}
          <div className="absolute right-3 top-3 rounded-2xl border border-white/60 bg-white/90 px-3 py-2 shadow-soft backdrop-blur animate-float">
            <p className="text-[11px] font-medium text-slate-500">Arriving in</p>
            <p className="font-display text-lg font-extrabold leading-none text-ink">3 min</p>
          </div>
        </div>

        {/* Status card */}
        <div className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 font-display font-bold text-white">R</div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold text-ink">
                Ravi K. <BadgeCheck className="h-4 w-4 text-blue-600" />
              </p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> 4.9 · 1.2 km away · Two-wheeler
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> On the way
            </span>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-1.5">
            {['Sent', 'Accepted', 'On the way', 'Arrived'].map((s, i) => (
              <div key={s}>
                <div className={`h-1.5 rounded-full ${i < 3 ? 'bg-red-500' : 'bg-slate-200'}`} />
                <p className={`mt-1.5 text-[11px] font-medium ${i < 3 ? 'text-ink' : 'text-slate-400'}`}>{s}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating notification */}
      <div className="absolute -left-6 top-24 hidden items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-lift sm:flex animate-float [animation-delay:1.2s]">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-100 text-green-700"><Users className="h-4 w-4" /></span>
        <div>
          <p className="text-sm font-semibold text-ink">3 volunteers alerted</p>
          <p className="text-xs text-slate-500">within 2 km of you</p>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <span className="rr-eyebrow">{eyebrow}</span>
      <h2 className="mt-4 text-3xl font-extrabold text-ink md:text-[2.6rem] md:leading-[1.1]">{title}</h2>
      {text && <p className="mt-4 text-lg text-slate-600">{text}</p>}
    </div>
  );
}

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen rr-page-bg">
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="rr-grid-bg absolute inset-0" aria-hidden="true" />
        <div className="container relative mx-auto grid items-center gap-14 px-4 pb-20 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div className="animate-fade-in">
            <span className="rr-eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" /> Live help network · 24/7
            </span>
            <h1 className="mt-6 text-[2.75rem] font-extrabold leading-[1.04] text-ink sm:text-6xl lg:text-[4.25rem]">
              Help is closer
              <br />
              than you <span className="relative whitespace-nowrap text-red-600">
                think.
                <svg viewBox="0 0 200 12" className="absolute -bottom-2 left-0 h-3 w-full" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 9 C 50 2, 150 2, 198 8" stroke="#FCA395" strokeWidth="5" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600 md:text-xl">
              One tap alerts verified volunteers near you, and you can follow them live until they arrive. Book counsellors,
              lawyers and vets whenever you need them.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                onClick={() => navigate('/emergency-help')}
                className="group h-14 rounded-2xl bg-red-600 px-7 text-base text-white shadow-glow hover:bg-red-700"
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  <span className="absolute inset-0 rounded-full bg-white/40 animate-ping-slow" />
                  <Siren className="relative h-5 w-5" />
                </span>
                Get emergency help
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/services')}
                className="h-14 rounded-2xl border-slate-300 px-7 text-base text-ink hover:bg-white"
              >
                Explore services
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2.5">
                  {['bg-red-500', 'bg-blue-600', 'bg-green-600', 'bg-purple-600'].map((c, i) => (
                    <span key={c} className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white ${c}`}>
                      {['A', 'R', 'M', 'K'][i]}
                    </span>
                  ))}
                </div>
                <div className="text-sm">
                  <p className="font-semibold text-ink">5,000+ volunteers</p>
                  <p className="text-slate-500">ID-verified by our team</p>
                </div>
              </div>
              <a href="tel:112" className="flex items-center gap-2 text-sm font-semibold text-ink hover:text-red-600">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600"><Phone className="h-4 w-4" /></span>
                Life-threatening? Call 112
              </a>
            </div>
          </div>

          <LiveRescuePreview />
        </div>
      </section>

      {/* Stats */}
      <section className="container mx-auto px-4">
        <div className="grid grid-cols-2 divide-slate-200 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft md:grid-cols-4 md:divide-x">
          {STATS.map(s => (
            <div key={s.label} className="p-6 text-center md:p-8">
              <p className="font-display text-3xl font-extrabold text-ink md:text-4xl">{s.value}</p>
              <p className="mt-1 text-sm font-medium text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Emergency services */}
      <section className="container mx-auto px-4 pt-24">
        <SectionHeading
          eyebrow="Emergency"
          title="What’s happening right now?"
          text="Choose the closest match and we alert the nearest volunteers with the right skills. Every second counts, so it takes one tap."
        />
        <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EMERGENCIES.map(s => (
            <button
              key={s.title}
              onClick={() => navigate(s.path)}
              className="rr-card rr-card-hover group relative overflow-hidden p-6 text-left"
            >
              <span className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-red-50 transition-transform duration-500 group-hover:scale-150" aria-hidden="true" />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600 text-white shadow-glow">
                <s.icon className="h-6 w-6" />
              </span>
              <h3 className="relative mt-6 text-lg font-bold text-ink">{s.title}</h3>
              <p className="relative mt-1 text-sm text-slate-500">{s.text}</p>
              <span className="relative mt-6 inline-flex items-center gap-1 text-sm font-semibold text-red-600">
                Get help now <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Professional + pet care bento */}
      <section className="container mx-auto px-4 pt-24">
        <SectionHeading
          eyebrow="Beyond emergencies"
          title="Trusted experts, when you need them"
          text="Book verified professionals at fair prices, from a counsellor tonight to a vet this weekend."
        />
        <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-3">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {PROFESSIONALS.map(s => (
              <Link key={s.title} to={s.path} className="rr-card rr-card-hover group flex flex-col gap-5 p-6">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.tint}`}>
                  <s.icon className="h-6 w-6" />
                </span>
                <span className="mt-auto block">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-bold text-ink">{s.title}</span>
                    <ArrowUpRight className="h-5 w-5 text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                  </span>
                  <span className="mt-1 block text-sm text-slate-500">{s.text}</span>
                </span>
              </Link>
            ))}
          </div>

          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-green-600 to-green-800 p-8 text-white shadow-lift">
            <PawPrint className="absolute -right-8 -top-8 h-44 w-44 rotate-12 text-white/10" aria-hidden="true" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                <PawPrint className="h-3.5 w-3.5" /> Pet care
              </span>
              <h3 className="mt-5 text-2xl font-extrabold leading-tight">Every animal deserves a rescue too.</h3>
              <p className="mt-3 text-sm leading-relaxed text-green-50/90">
                Report an injured street animal, or book vets, grooming, training and boarding for your pet.
              </p>
            </div>
            <div className="relative mt-8 flex flex-col gap-2.5">
              <Button onClick={() => navigate('/petcare/rescue')} className="h-11 rounded-xl bg-white text-green-800 hover:bg-green-50">
                <Siren className="h-4 w-4" /> Report an animal in need
              </Button>
              <Button onClick={() => navigate('/petcare/services')} variant="outline" className="h-11 rounded-xl border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white">
                <Stethoscope className="h-4 w-4" /> Pet care services
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-4 pt-24">
        <SectionHeading eyebrow="How it works" title="From SOS to safe in three steps" />
        <div className="relative mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          <div className="absolute left-[16%] right-[16%] top-8 hidden h-px bg-gradient-to-r from-red-200 via-slate-300 to-blue-200 md:block" aria-hidden="true" />
          {STEPS.map((s, i) => (
            <div key={s.title} className="relative text-center">
              <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-soft">
                <s.icon className="h-7 w-7 text-red-600" />
                <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-ink">{s.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Community CTA */}
      <section className="container mx-auto px-4 pt-24">
        <div className="rr-cta rounded-[2rem] px-6 py-14 text-center text-white md:px-12 md:py-20">
          <div className="rr-grid-bg absolute inset-0 opacity-20 invert" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <HandHeart className="h-3.5 w-3.5" /> Join the community
            </span>
            <h2 className="mt-5 text-3xl font-extrabold md:text-5xl md:leading-[1.08]">Be the reason someone gets home safe tonight.</h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-slate-300">
              Volunteer a few hours a week near where you live, or create a free account so help is always one tap away.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Button size="lg" onClick={() => navigate('/signup?type=volunteer')} className="h-14 rounded-2xl bg-white px-7 text-ink hover:bg-slate-100">
                Become a volunteer <ArrowRight className="h-5 w-5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/signup?type=helpseeker')}
                className="h-14 rounded-2xl border-white/30 bg-white/5 px-7 text-white hover:bg-white/15 hover:text-white"
              >
                Create a free account
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
