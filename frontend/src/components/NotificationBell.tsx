import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { get, put } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import type { AppNotification } from '@/lib/types';

export default function NotificationBell() {
  const { unread, setUnread, user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onOpen = async (open: boolean) => {
    if (!open) return;
    setLoading(true);
    try {
      const r = await get<{ items: AppNotification[] }>('/api/users/me/notifications');
      setItems(r.items);
      if (unread) { await put('/api/users/me/notifications/read'); setUnread(0); }
    } finally {
      setLoading(false);
    }
  };

  const openItem = (n: AppNotification) => {
    const id = n.data?.requestId;
    if (!id) return;
    if (user?.userType === 'volunteer') navigate('/volunteer-dashboard');
    else navigate(`/track/${id}`);
  };

  return (
    <Popover onOpenChange={onOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative rounded-full" aria-label="Notifications">
          <Bell className="h-5 w-5 text-slate-700" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3 font-semibold">Notifications</div>
        <div className="max-h-96 overflow-y-auto">
          {loading && <p className="p-4 text-sm text-slate-500">Loading…</p>}
          {!loading && items.length === 0 && <p className="p-4 text-sm text-slate-500">You're all caught up.</p>}
          {items.map(n => (
            <button key={n._id} onClick={() => openItem(n)} className="block w-full border-b px-4 py-3 text-left hover:bg-slate-50">
              <p className="text-sm font-medium text-slate-800">{n.title}</p>
              <p className="text-xs text-slate-600">{n.message}</p>
              <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
