// Клиент серверного API судоку (auth + progress).

import type { Difficulty } from './sudoku';

export type ServerHistoryEntry = {
  date: string;
  difficulty: string;
  mode: string;
  seconds: number;
  mistakes: number;
  hints_used?: number;
};

export type ServerProgress = {
  played: number;
  won: number;
  best_time_sec: Record<string, number>;
  total_seconds: number;
  streak_days: number;
  last_played_date: string;
  history: ServerHistoryEntry[];
};

export type ServerUser = {
  email: string;
  name: string;
  city: string;
  progress: ServerProgress;
};

export type LeaderboardLine = {
  name: string;
  city: string;
  date: string;
  seconds: number;
  mistakes: number;
  hints_used?: number;
};

const TOKEN_KEY = 'sudoku:token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(t: string | null) {
  try {
    if (t === null) localStorage.removeItem(TOKEN_KEY);
    else localStorage.setItem(TOKEN_KEY, t);
  } catch {
    // ignore
  }
}

async function request<T>(
  path: string,
  method: 'GET' | 'POST',
  body?: unknown,
  auth?: boolean,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const t = getToken();
    if (t) headers['Authorization'] = `Bearer ${t}`;
  }
  const res = await fetch(`/api/sudoku${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export type AuthResponse = { token: string; user: ServerUser };

export function apiRegister(payload: {
  email: string;
  password: string;
  name?: string;
  city?: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/register', 'POST', payload);
}

export function apiLogin(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/login', 'POST', { email, password });
}

export function apiLogout(): Promise<void> {
  return request<void>('/logout', 'POST', undefined, true);
}

export function apiMe(): Promise<ServerUser> {
  return request<ServerUser>('/me', 'GET', undefined, true);
}

export function apiSaveProgress(progress: ServerProgress): Promise<ServerUser> {
  return request<ServerUser>('/progress', 'POST', { progress }, true);
}

export function apiUpdateProfile(name: string, city: string): Promise<ServerUser> {
  return request<ServerUser>('/profile', 'POST', { name, city }, true);
}

export function apiLeaderboard(): Promise<{ entries: LeaderboardLine[] }> {
  return request<{ entries: LeaderboardLine[] }>('/leaderboard', 'GET');
}

// Конвертация между фронт-форматом stats и серверным.
export function difficultyKey(d: Difficulty): string {
  return d;
}
