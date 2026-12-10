import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { get, post, tokenStore } from './api';
import { connectSocket, disconnectSocket, getSocket } from './socket';
import type { AppNotification, User } from './types';

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  register: (form: FormData) => Promise<User>;
  logout: () => void;
  setUser: (u: User) => void;
  refresh: () => Promise<void>;
  unread: number;
  setUnread: React.Dispatch<React.SetStateAction<number>>;
}

const AuthContext = createContext<AuthState | null>(null);

export const homeFor = (u?: User | null) =>
  !u ? '/' : u.userType === 'admin' ? '/admin' : u.userType === 'volunteer' ? '/volunteer-dashboard' : '/helpseeker-dashboard';

// Older pages (Settings, etc.) read these localStorage keys; keep them in sync.
function syncLegacyKeys(u: User | null) {
  if (!u) {
    ['isLoggedIn', 'userType', 'userName'].forEach(k => localStorage.removeItem(k));
    return;
  }
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('userType', u.userType === 'helpSeeker' ? 'helpseeker' : u.userType);
  localStorage.setItem('userName', u.name);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);

  const setUser = useCallback((u: User | null) => {
    setUserState(u);
    syncLegacyKeys(u);
  }, []);

  const startSession = useCallback((token: string, u: User) => {
    tokenStore.set(token);
    setUser(u);
    connectSocket(token);
  }, [setUser]);

  const logout = useCallback(() => {
    tokenStore.clear();
    disconnectSocket();
    setUser(null);
    setUnread(0);
  }, [setUser]);

  const refresh = useCallback(async () => {
    const { user } = await get<{ user: User }>('/api/auth/me');
    setUser(user);
  }, [setUser]);

  // Restore the session on page load.
  useEffect(() => {
    const token = tokenStore.get();
    if (!token) { setLoading(false); return; }
    get<{ user: User }>('/api/auth/me')
      .then(({ user }) => { setUser(user); connectSocket(token); })
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout, setUser]);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('rr:unauthorized', onUnauthorized);
    return () => window.removeEventListener('rr:unauthorized', onUnauthorized);
  }, [logout]);

  // Live notifications and account changes.
  useEffect(() => {
    if (!user) return;
    get<{ unread: number }>('/api/users/me/notifications').then(r => setUnread(r.unread)).catch(() => {});
    const socket = getSocket();
    if (!socket) return;
    const onNotification = (n: AppNotification) => {
      setUnread(c => c + 1);
      const show = n.priority === 'high' ? toast.error : toast;
      show(n.title, { description: n.message });
    };
    const onAccount = (u: User) => setUser(u);
    socket.on('notification', onNotification);
    socket.on('account:updated', onAccount);
    return () => {
      socket.off('notification', onNotification);
      socket.off('account:updated', onAccount);
    };
  }, [user?._id, setUser]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<AuthState>(() => ({
    user,
    loading,
    unread,
    setUnread,
    setUser,
    refresh,
    logout,
    login: async (identifier, password) => {
      const { token, user } = await post<{ token: string; user: User }>('/api/auth/login', { identifier, password });
      startSession(token, user);
      return user;
    },
    register: async (form) => {
      const { token, user } = await post<{ token: string; user: User }>('/api/auth/register', form);
      startSession(token, user);
      return user;
    },
  }), [user, loading, unread, setUser, refresh, logout, startSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
