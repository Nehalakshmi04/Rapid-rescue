// Live updates. Socket.IO is used wherever the backend can hold connections
// open. On serverless hosting (Vercel) the build sets VITE_REALTIME=polling and
// the same events arrive by polling /api/realtime/poll every few seconds.
// Both share one small interface, so pages do not care which one is running.
import { io } from 'socket.io-client';
import { API_URL, SOCKET_URL, REALTIME_MODE } from './config';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Handler = (...args: any[]) => void;

export interface RealtimeSocket {
  on(event: string, fn: Handler): unknown;
  off(event: string, fn?: Handler): unknown;
  emit(event: string, ...args: any[]): unknown;
  disconnect(): unknown;
}

class PollingSocket implements RealtimeSocket {
  private handlers = new Map<string, Set<Handler>>();
  private watched = new Set<string>();
  private seen: string[] = [];
  private since = new Date().toISOString();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  private connected = false;
  private lastLocationAt = 0;

  constructor(private token: string) {
    document.addEventListener('visibilitychange', this.onVisibility);
    this.schedule(0);
  }

  on(event: string, fn: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(fn);
    return this;
  }

  off(event: string, fn?: Handler) {
    if (!fn) this.handlers.delete(event);
    else this.handlers.get(event)?.delete(fn);
    return this;
  }

  emit(event: string, ...args: any[]) {
    const ack = typeof args[args.length - 1] === 'function' ? args.pop() as Handler : null;
    if (event === 'request:watch') {
      this.watched.add(String(args[0]));
      ack?.({ ok: true });
      this.schedule(0);
    } else if (event === 'request:unwatch') {
      this.watched.delete(String(args[0]));
    } else if (event === 'volunteer:location') {
      // Throttled: one position every 5 seconds is plenty for tracking.
      const now = Date.now();
      if (now - this.lastLocationAt < 5000) return this;
      this.lastLocationAt = now;
      this.request('/api/realtime/location', { method: 'POST', body: JSON.stringify(args[0] ?? {}) }).catch(() => {});
    }
    return this;
  }

  disconnect() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.handlers.clear();
  }

  private onVisibility = () => { if (!document.hidden) this.schedule(0); };

  private dispatch(event: string, ...args: any[]) {
    this.handlers.get(event)?.forEach(fn => { try { fn(...args); } catch (err) { console.error(err); } });
  }

  private request(path: string, init: RequestInit = {}) {
    return fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` },
    });
  }

  private schedule(delay: number) {
    if (this.stopped) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.poll(), delay);
  }

  private async poll() {
    if (this.stopped) return;
    try {
      const watch = [...this.watched].join(',');
      const res = await this.request(`/api/realtime/poll?since=${encodeURIComponent(this.since)}&watch=${encodeURIComponent(watch)}`);
      if (res.status === 401) { this.stopped = true; return; }
      if (res.ok) {
        const data = await res.json() as { now: string; events: { id: string; event: string; payload: unknown }[] };
        this.since = data.now;
        if (!this.connected) { this.connected = true; this.dispatch('connect'); }
        for (const e of data.events) {
          if (this.seen.includes(e.id)) continue;
          this.seen.push(e.id);
          this.dispatch(e.event, e.payload);
        }
        if (this.seen.length > 500) this.seen = this.seen.slice(-300);
      }
    } catch {
      // Offline or server busy: try again on the next tick.
    }
    this.schedule(document.hidden ? 15000 : 3000);
  }
}

let socket: RealtimeSocket | null = null;

export function connectSocket(token: string) {
  if (socket) socket.disconnect();
  socket = REALTIME_MODE === 'polling'
    ? new PollingSocket(token)
    : io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'], reconnection: true });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
