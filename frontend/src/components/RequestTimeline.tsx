import { format } from 'date-fns';
import type { TimelineEntry } from '@/lib/types';
import { STATUS_META } from '@/lib/constants';

export default function RequestTimeline({ items }: { items: TimelineEntry[] }) {
  return (
    <ol className="relative ml-2 border-l border-slate-200">
      {[...items].reverse().map((t, i) => (
        <li key={i} className="mb-4 ml-4">
          <span className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ${(STATUS_META[t.status] || STATUS_META.matching).dot}`} />
          <p className="text-sm font-medium text-slate-800">{t.note || (STATUS_META[t.status] || STATUS_META.matching).label}</p>
          <time className="text-xs text-slate-500">{format(new Date(t.at), 'd MMM, h:mm a')}</time>
        </li>
      ))}
    </ol>
  );
}
