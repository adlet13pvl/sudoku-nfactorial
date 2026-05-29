// Тема (светлая/тёмная). Класс 'dark' вешается на корневой контейнер судоку,
// а Tailwind 4 умеет class-based dark mode через @custom-variant.

const KEY = 'sudoku:theme';

export type Theme = 'light' | 'dark';

export function getTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    if (t === 'dark' || t === 'light') return t;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function setTheme(t: Theme) {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    // ignore
  }
}
