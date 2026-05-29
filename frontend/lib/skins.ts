export type SkinType = 'digits' | 'food';

const KEY = 'sudoku:skin';

// 9 продуктов для цифр 1..9
export const FOOD: Record<number, string> = {
  1: '🍎', 2: '🍌', 3: '🍇', 4: '🍒', 5: '🍋',
  6: '🥕', 7: '🍑', 8: '🍓', 9: '🌽',
};

export function getSkin(): SkinType {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'food' || v === 'digits') return v;
  } catch { /* ignore */ }
  return 'digits';
}

export function setSkinStorage(s: SkinType) {
  try { localStorage.setItem(KEY, s); } catch { /* ignore */ }
}

// Возвращает строку для отображения в клетке (не в паде — пад всегда цифры).
export function displayCell(n: number, skin: SkinType): string {
  if (n === 0) return '';
  return skin === 'food' ? (FOOD[n] ?? String(n)) : String(n);
}
