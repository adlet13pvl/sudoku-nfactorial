// Глобальный auth-стейт. Отдельный zustand-стор чтобы Header/AuthModal/Leaderboard
// могли подписаться без пробрасывания пропсов.

import { create } from 'zustand';
import {
  apiLogin,
  apiLogout,
  apiMe,
  apiRegister,
  apiSaveProgress,
  apiUpdateProfile,
  getToken,
  setToken,
  type ServerProgress,
  type ServerUser,
} from './api';
import { setProfile, setStats, clearDaily } from './storage';

type AuthState = {
  user: ServerUser | null;
  loading: boolean;
  error: string;
  syncedAt: number;

  init: () => Promise<void>;
  register: (email: string, password: string, name: string, city: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (name: string, city: string) => Promise<void>;
  syncProgress: (p: ServerProgress) => Promise<void>;
  setError: (e: string) => void;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: false,
  error: '',
  syncedAt: 0,

  init: async () => {
    const t = getToken();
    if (!t) return;
    try {
      const u = await apiMe();
      setProfile({ name: u.name, city: u.city });
      set({ user: u });
    } catch {
      setToken(null);
    }
  },

  register: async (email, password, name, city) => {
    set({ loading: true, error: '' });
    try {
      const res = await apiRegister({ email, password, name, city });
      setToken(res.token);
      setProfile({ name: res.user.name, city: res.user.city });
      set({ user: res.user, loading: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Ошибка регистрации';
      set({ loading: false, error: msg });
      throw e;
    }
  },

  login: async (email, password) => {
    set({ loading: true, error: '' });
    try {
      const res = await apiLogin(email, password);
      setToken(res.token);
      setProfile({ name: res.user.name, city: res.user.city });
      set({ user: res.user, loading: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Ошибка входа';
      set({ loading: false, error: msg });
      throw e;
    }
  },

  logout: async () => {
    try {
      await apiLogout();
    } catch {
      // даже если сервер не ответил — локально разлогиниваемся
    }
    setToken(null);
    setProfile({ name: 'Гость', city: 'Алматы' });
    setStats({
      played: 0,
      won: 0,
      bestTimeSec: { easy: null, medium: null, hard: null, expert: null },
      totalSeconds: 0,
      streakDays: 0,
      lastPlayedDate: '',
    });
    clearDaily();
    set({ user: null });
  },

  updateProfile: async (name, city) => {
    try {
      const u = await apiUpdateProfile(name, city);
      set({ user: u });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Ошибка профиля';
      set({ error: msg });
    }
  },

  syncProgress: async (p) => {
    if (!get().user) return;
    try {
      const u = await apiSaveProgress(p);
      set({ user: u, syncedAt: Date.now() });
    } catch {
      // тихо, локальный прогресс не теряется
    }
  },

  setError: (e) => set({ error: e }),
}));
