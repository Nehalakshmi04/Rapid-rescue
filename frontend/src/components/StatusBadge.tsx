import { STATUS_META } from '@/lib/constants';

export default function StatusBadge({ status, className = '' }: { status: string; className?: string }) {
  const m = STATUS_META[status] || STATUS_META.pending;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${m.cls} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot} ${['pending', 'accepted'].includes(status) ? 'animate-pulse' : ''}`} />
      {m.label}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const cls = severity === 'high' ? 'bg-red-600 text-white' : severity === 'medium' ? 'bg-orange-500 text-white' : 'bg-amber-400 text-amber-950';
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${cls}`}>{severity}</span>;
}
