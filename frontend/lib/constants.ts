import type { Difficulty } from './sudoku';
import type { HintMode } from './visualHint';

export const DIFF_LABELS: Record<Difficulty, string> = {
  easy: 'Лёгкий',
  medium: 'Средний',
  hard: 'Сложный',
  expert: 'Эксперт',
};

export const GAME_MODES = [
  { key: 'normal',      label: 'Обычный',           hint: undefined },
  { key: 'food',        label: '🍎 Скин: еда',       hint: 'цифры → эмодзи' },
  { key: 'memory',      label: '🧠 Memory',           hint: 'рандомный блюр' },
  { key: 'minesweeper', label: '💣 Сапёр',            hint: 'взрыв на ошибку' },
  { key: 'math',        label: '🔢 Математика',       hint: 'цифры = формулы' },
] as const;

export type GameModeKey = (typeof GAME_MODES)[number]['key'];

export const AI_HINT_MODES: {
  key: HintMode;
  icon: string;
  label: string;
  desc: string;
  needsCell?: boolean;
}[] = [
  { key: 'explain',   icon: '🧠', label: 'Объясни клетку',       desc: 'почему стоит эта цифра',        needsCell: true },
  { key: 'direction', icon: '👆', label: 'Подскажи направление', desc: 'наводит без ответа'                             },
  { key: 'notes',     icon: '✎',  label: 'Помоги с заметками',   desc: 'ставит pencil marks автоматом', needsCell: true },
  { key: 'mistake',   icon: '⚠️', label: 'Что я делаю не так',   desc: 'разбор первой ошибки'                           },
  { key: 'technique', icon: '🎯', label: 'Найди технику',        desc: 'Naked / Hidden Single'                          },
  { key: 'strategy',  icon: '🗺',  label: 'Стратегия партии',     desc: 'куда смотреть сейчас'                           },
];

export function activeModeKey(skin: string, gameMode: string): string {
  if (skin === 'food') return 'food';
  return gameMode;
}

export function applyGameMode(
  key: string,
  setSkin: (s: 'digits' | 'food') => void,
  setGameMode: (m: 'normal' | 'memory' | 'minesweeper' | 'math') => void,
) {
  if (key === 'food') {
    setSkin('food');
    setGameMode('normal');
  } else {
    setSkin('digits');
    setGameMode(key as 'normal' | 'memory' | 'minesweeper' | 'math');
  }
}
