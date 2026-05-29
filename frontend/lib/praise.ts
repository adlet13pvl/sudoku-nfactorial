// Лестница похвалы за серию безошибочных ходов.
// Пороги динамические: подстраиваются под количество пустых клеток в текущей партии,
// чтобы «Легенда» = идеальная партия (закрыл все пустые без ошибок), даже на лёгкой.

export type PraiseLevel = {
  n: number;
  emoji: string;
  text: string;
  short: string; // короткая надпись для медали (1-2 слова)
};

// Базовые шаблоны (без числа). Числа подставляются динамически.
const PRAISE_BASE: Omit<PraiseLevel, 'n'>[] = [
  { emoji: '👍', text: 'Хорошо пошло',       short: 'Старт' },
  { emoji: '🔥', text: 'Так держать!',        short: 'Огонь' },
  { emoji: '🌊', text: 'На потоке',           short: 'Поток' },
  { emoji: '⚡', text: 'Разгон!',              short: 'Разгон' },
  { emoji: '🧊', text: 'Холодная голова',     short: 'Хладнокровие' },
  { emoji: '🎯', text: 'Без права на ошибку', short: 'Прицел' },
  { emoji: '🤖', text: 'Машина',              short: 'Машина' },
  { emoji: '🏆', text: 'Идеальная партия',    short: 'Легенда' },
];

// Считает 8 порогов по количеству пустых клеток.
// Самый высокий = N (нужно закрыть все без ошибок), самый низкий = 3.
export function computePraiseLevels(emptyCount: number): number[] {
  const E = Math.max(8, emptyCount);
  const raw = [
    3,
    Math.round(E * 0.20),
    Math.round(E * 0.32),
    Math.round(E * 0.45),
    Math.round(E * 0.58),
    Math.round(E * 0.72),
    Math.round(E * 0.86),
    E,
  ];
  // Гарантируем строго возрастающий ряд (на маленьких E значения могут совпадать).
  for (let i = 1; i < raw.length; i++) {
    if (raw[i] <= raw[i - 1]) raw[i] = raw[i - 1] + 1;
  }
  return raw;
}

export function getPraiseTable(emptyCount: number): PraiseLevel[] {
  const levels = computePraiseLevels(emptyCount);
  return PRAISE_BASE.map((p, i) => ({ ...p, n: levels[i] }));
}

export function getPraise(n: number, table: PraiseLevel[]): PraiseLevel | null {
  return table.find((p) => p.n === n) ?? null;
}
