// Локальное хранилище прогресса/streak/статистики для Sudoku.
// Всё в localStorage под ключом 'sudoku:*'. Бэкенд не трогаем.

import type { Board, Difficulty } from './sudoku';

const KEY_PROFILE = 'sudoku:profile';
const KEY_STATS = 'sudoku:stats';
const KEY_DAILY = 'sudoku:daily';
const KEY_LEADERBOARD = 'sudoku:leaderboard';
const KEY_GAME = 'sudoku:current';
const KEY_PRO = 'sudoku:pro';

export type Profile = {
  name: string;
  city: string; // 'Алматы' / 'Астана' / ...
};

export type Stats = {
  played: number;
  won: number;
  bestTimeSec: Record<Difficulty, number | null>;
  totalSeconds: number;
  streakDays: number;
  lastPlayedDate: string; // YYYY-MM-DD UTC
};

export type DailyRecord = {
  date: string; // YYYY-MM-DD
  finishedSec: number | null; // null = not finished
  mistakes: number;
};

export type LeaderboardEntry = {
  name: string;
  city: string;
  date: string;
  seconds: number;
  mistakes: number;
  difficulty?: Difficulty;
  mode?: 'daily' | 'random';
  hintsUsed?: number;
};

export type SavedGame = {
  puzzle: Board;
  solution: Board;
  current: Board;
  notes: number[][]; // 81 ячеек × массив 1..9
  difficulty: Difficulty;
  seedKind: 'daily' | 'random';
  startedAt: number; // epoch ms
  elapsedSec: number;
  mistakes: number;
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded — игнорируем
  }
}

export function getProfile(): Profile {
  return read<Profile>(KEY_PROFILE, { name: 'Гость', city: 'Алматы' });
}
export function setProfile(p: Profile) {
  write(KEY_PROFILE, p);
}

export function getStats(): Stats {
  return read<Stats>(KEY_STATS, {
    played: 0,
    won: 0,
    bestTimeSec: { easy: null, medium: null, hard: null, expert: null },
    totalSeconds: 0,
    streakDays: 0,
    lastPlayedDate: '',
  });
}
export function setStats(s: Stats) {
  write(KEY_STATS, s);
}

export function todayKey(d = new Date()): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function getDaily(): DailyRecord | null {
  const r = read<DailyRecord | null>(KEY_DAILY, null);
  if (!r) return null;
  if (r.date !== todayKey()) return null;
  return r;
}
export function clearDaily() {
  try { localStorage.removeItem(KEY_DAILY); } catch {}
}
export function setDaily(r: DailyRecord) {
  write(KEY_DAILY, r);
}

export function getLeaderboard(): LeaderboardEntry[] {
  return read<LeaderboardEntry[]>(KEY_LEADERBOARD, []);
}
export function pushLeaderboard(entry: LeaderboardEntry) {
  const all = getLeaderboard();
  all.push(entry);
  all.sort((a, b) => a.seconds - b.seconds);
  write(KEY_LEADERBOARD, all.slice(0, 50));
}

export function getSavedGame(): SavedGame | null {
  return read<SavedGame | null>(KEY_GAME, null);
}
export function setSavedGame(g: SavedGame | null) {
  if (g === null) {
    localStorage.removeItem(KEY_GAME);
  } else {
    write(KEY_GAME, g);
  }
}

export function isPro(): boolean {
  return read<boolean>(KEY_PRO, false);
}
export function setPro(v: boolean) {
  write(KEY_PRO, v);
}

// Обновляет streak: если играли вчера — +1; если сегодня — без изменений; иначе сбрасываем на 1.
export function bumpStreakOnWin(now = new Date()): Stats {
  const stats = getStats();
  const today = todayKey(now);
  if (stats.lastPlayedDate === today) {
    // уже учли сегодня
  } else {
    const y = new Date(now.getTime() - 86400000);
    const yKey = todayKey(y);
    if (stats.lastPlayedDate === yKey) {
      stats.streakDays += 1;
    } else {
      stats.streakDays = 1;
    }
    stats.lastPlayedDate = today;
  }
  setStats(stats);
  return stats;
}
