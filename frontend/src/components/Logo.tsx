import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/** Rapid Rescue mark: a location pin with a pulse line, on a signal-red tile. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-red-700 shadow-glow',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" aria-hidden="true">
        <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" fill="white" fillOpacity=".18" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M7.5 10h2l1.2-2.4 2 4.8 1.3-2.4h2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link to="/" className={cn('group flex items-center gap-2.5', className)} aria-label="Rapid Rescue home">
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className={cn('font-display text-xl font-extrabold tracking-tight', light ? 'text-white' : 'text-ink')}>
        Rapid<span className="text-red-600">Rescue</span>
      </span>
    </Link>
  );
}
