// Стейт игры на zustand (он уже в зависимостях speca-front).

import { create } from 'zustand';
import {
  boardToString,
  cloneBoard,
  dateSeed,
  emptyBoard,
  findConflicts,
  generatePuzzle,
  type Board,
  type Difficulty,
} from './lib/sudoku';
import { getPraiseTable, type PraiseLevel } from './lib/praise';
import { getSkin, setSkinStorage, type SkinType } from './lib/skins';

function buildPraiseTable(puzzle: Board): PraiseLevel[] {
  let empty = 0;
  for (let i = 0; i < puzzle.length; i++) if (puzzle[i] === 0) empty++;
  return getPraiseTable(empty);
}
import {
  bumpStreakOnWin,
  getDaily,
  getLeaderboard,
  getSavedGame,
  getStats,
  pushLeaderboard,
  setDaily,
  setSavedGame,
  setStats,
  todayKey,
  getProfile,
  type SavedGame,
} from './lib/storage';
import { useAuthStore } from './lib/authStore';
import type { HintMode, VisualHint } from './lib/visualHint';
import { generateMathFormulas, randomFormula } from './lib/math';

type Status = 'playing' | 'paused' | 'won' | 'lost' | 'idle';

type Snapshot = { board: Board; notes: number[][]; mistakes: number };

type SudokuStore = {
  puzzle: Board;
  solution: Board;
  board: Board;
  notes: number[][]; // notes[i] = массив 1..9
  difficulty: Difficulty;
  seedKind: 'daily' | 'random';
  selected: number; // индекс выделенной клетки (0..80), -1 = нет
  elapsedSec: number;
  mistakes: number;
  // Серия безошибочных ходов в текущей партии. Сбрасывается на любой `wrong`.
  // Не зависит от erase/undo. Лучшая серия за партию — bestStreak.
  streak: number;
  bestStreak: number;
  // Достигнутые пороги похвалы в этой партии (например [3, 5, 10]).
  // Используется чтобы показать тост один раз при первом пересечении порога.
  medals: number[];
  // Динамические пороги похвалы для текущей партии (зависят от количества пустых клеток).
  // [3, ..., emptyCount]. 8 значений, монотонно возрастают.
  praiseTable: PraiseLevel[];
  skin: SkinType;
  setSkin: (skin: SkinType) => void;
  gameMode: 'normal' | 'memory' | 'minesweeper' | 'math';
  setGameMode: (mode: 'normal' | 'memory' | 'minesweeper' | 'math') => void;
  // Memory mode: рандомные индексы клеток которые сейчас блюрятся. Меняются каждый ход.
  memoryBlurredCells: Set<number>;
  // Memory mode: процент заполненных клеток для блюра (1..100). По умолчанию 20.
  memoryBlurPct: number;
  setMemoryBlurPct: (pct: number) => void;
  // Minesweeper mode: клетки сейчас анимируют взрыв от неверного хода.
  mineExploding: Set<number>;
  // Minesweeper: лимит времени в секундах (обратный отсчёт).
  mineTimeLimit: number;
  setMineTimeLimit: (sec: number) => void;
  // Math mode: формулы для каждой клетки (81 элемент). Пустая = ''.
  mathFormulas: string[];
  // Индексы клеток, для которых юзер уже видел/применил готовый ответ
  // (кнопка «Подсказка», «Поставить N» из ленты, или AI ответил конкретной цифрой).
  // Эти клетки помечаются навсегда: erase их не очищает.
  // Любой ход в такую клетку не растит стрик — это анти-чит.
  assistedCells: number[];
  conflicts: Set<number>;
  status: Status;
  pencil: boolean;
  history: Snapshot[];
  // Эфемерные UI-флэши: индекс клетки куда только что встала подсказка.
  hintCell: number;
  lastHint: { row: number; col: number; value: number } | null;

  // Текущий визуальный совет от AI (показывается анимацией на доске).
  currentVisualHint: VisualHint | null;
  // История всех визуальных советов в текущей партии.
  coachFeed: VisualHint[];
  // Загрузка ответа от AI.
  visualHintLoading: boolean;
  // Ошибка от AI Coach.
  visualHintError: string;

  init: () => void;
  newGame: (difficulty: Difficulty, daily?: boolean) => void;
  reset: () => void;
  pause: () => void;
  resume: () => void;
  select: (i: number) => void;
  input: (n: number, opts?: { assisted?: boolean }) => void;
  erase: () => void;
  togglePencil: () => void;
  undo: () => void;
  hint: () => void;
  tick: () => void;
  askVisualHint: (mode: HintMode) => Promise<void>;
  clearVisualHint: () => void;
  showFeedItem: (id: string) => void;
};

function snapshot(s: SudokuStore): Snapshot {
  return {
    board: cloneBoard(s.board),
    notes: s.notes.map((arr) => arr.slice()),
    mistakes: s.mistakes,
  };
}

function isComplete(b: Board, sol: Board): boolean {
  for (let i = 0; i < 81; i++) if (b[i] !== sol[i]) return false;
  return true;
}

// Общая логика «партия завершена» — вызывается и из input(), и из hint().
function recordWin(s: SudokuStore): { status: 'won' } | null {
  if (!isComplete(s.board, s.solution)) return null;

  const profile = getProfile();
  const stats = getStats();
  stats.played += 1;
  stats.won += 1;
  stats.totalSeconds += s.elapsedSec;
  const best = stats.bestTimeSec[s.difficulty];
  if (best === null || s.elapsedSec < best) {
    stats.bestTimeSec[s.difficulty] = s.elapsedSec;
  }
  setStats(stats);
  bumpStreakOnWin();

  if (s.seedKind === 'daily') {
    setDaily({
      date: todayKey(),
      finishedSec: s.elapsedSec,
      mistakes: s.mistakes,
    });
  }

  pushLeaderboard({
    name: profile.name,
    city: profile.city,
    date: todayKey(),
    seconds: s.elapsedSec,
    mistakes: s.mistakes,
    difficulty: s.difficulty,
    mode: s.seedKind,
    hintsUsed: s.assistedCells.length,
  });

  const auth = useAuthStore.getState();
  if (auth.user) {
    const freshStats = getStats();
    const recent = getLeaderboard().slice(0, 100);
    void auth.syncProgress({
      played: freshStats.played,
      won: freshStats.won,
      best_time_sec: Object.fromEntries(
        Object.entries(freshStats.bestTimeSec).filter(([, v]) => v != null) as [string, number][],
      ),
      total_seconds: freshStats.totalSeconds,
      streak_days: freshStats.streakDays,
      last_played_date: freshStats.lastPlayedDate,
      history: recent.map((e) => ({
        date: e.date,
        difficulty: e.difficulty ?? s.difficulty,
        mode: e.mode ?? s.seedKind,
        seconds: e.seconds,
        mistakes: e.mistakes,
        hints_used: e.hintsUsed ?? 0,
      })),
    });
  }

  setSavedGame(null);
  return { status: 'won' };
}

function persist(s: SudokuStore) {
  const g: SavedGame = {
    puzzle: s.puzzle,
    solution: s.solution,
    current: s.board,
    notes: s.notes,
    difficulty: s.difficulty,
    seedKind: s.seedKind,
    startedAt: Date.now() - s.elapsedSec * 1000,
    elapsedSec: s.elapsedSec,
    mistakes: s.mistakes,
  };
  setSavedGame(g);
}

export const useSudokuStore = create<SudokuStore>((set, get) => ({
  puzzle: emptyBoard(),
  solution: emptyBoard(),
  board: emptyBoard(),
  notes: Array.from({ length: 81 }, () => []),
  difficulty: 'easy',
  seedKind: 'daily',
  selected: -1,
  elapsedSec: 0,
  mistakes: 0,
  streak: 0,
  bestStreak: 0,
  medals: [],
  praiseTable: getPraiseTable(0),
  skin: getSkin(),
  setSkin: (skin) => { setSkinStorage(skin); set({ skin }); },
  gameMode: 'normal',
  setGameMode: (mode) => {
    const extra: Partial<SudokuStore> = mode === 'minesweeper' ? { elapsedSec: 0 } : {};
    // При включении математики перегенерируем формулы для всей текущей доски,
    // чтобы уже заполненные клетки (и заданные, и введённые игроком) получили формулы.
    if (mode === 'math') {
      extra.mathFormulas = generateMathFormulas(get().board);
    }
    set({ gameMode: mode, ...extra });
  },
  memoryBlurredCells: new Set<number>(),
  memoryBlurPct: 10,
  setMemoryBlurPct: (pct) => set({ memoryBlurPct: pct }),
  mineExploding: new Set(),
  mineTimeLimit: 300,
  setMineTimeLimit: (sec) => set({ mineTimeLimit: sec }),
  mathFormulas: Array(81).fill(''),
  assistedCells: [],
  conflicts: new Set(),
  status: 'idle',
  pencil: false,
  history: [],
  hintCell: -1,
  lastHint: null,
  currentVisualHint: null,
  coachFeed: [],
  visualHintLoading: false,
  visualHintError: '',

  init: () => {
    const saved = getSavedGame();
    if (saved) {
      set({
        puzzle: saved.puzzle,
        solution: saved.solution,
        board: saved.current,
        notes: saved.notes,
        difficulty: saved.difficulty,
        seedKind: saved.seedKind,
        elapsedSec: saved.elapsedSec,
        mistakes: saved.mistakes,
        praiseTable: buildPraiseTable(saved.puzzle),
        mathFormulas: generateMathFormulas(saved.current),
        conflicts: findConflicts(saved.current),
        status: 'playing',
        selected: -1,
      });
      return;
    }
    // первая загрузка — стартуем Daily Easy
    get().newGame('easy', true);
  },

  // reset — оставить тот же пазл, но обнулить весь прогресс игрока
  // (стереть всё что он понаписал, очистить заметки, сбросить таймер и ошибки).
  reset: () => {
    const s = get();
    set({
      board: cloneBoard(s.puzzle),
      notes: Array.from({ length: 81 }, () => []),
      selected: -1,
      elapsedSec: 0,
      mistakes: 0,
      streak: 0,
      bestStreak: 0,
      medals: [],
      praiseTable: buildPraiseTable(get().puzzle),
      assistedCells: [],
      memoryBlurredCells: new Set(),
      mineExploding: new Set(),
      mathFormulas: generateMathFormulas(get().puzzle),
      conflicts: new Set(),
      status: 'playing',
      history: [],
      pencil: false,
      hintCell: -1,
      lastHint: null,
      currentVisualHint: null,
      coachFeed: [],
      visualHintError: '',
    });
    persist(get());
  },

  newGame: (difficulty, daily = true) => {
    const seed = daily ? dateSeed() : undefined;
    const { puzzle, solution } = generatePuzzle(difficulty, seed);
    const praiseTable = buildPraiseTable(puzzle);
    set({
      puzzle,
      solution,
      praiseTable,
      board: cloneBoard(puzzle),
      notes: Array.from({ length: 81 }, () => []),
      difficulty,
      seedKind: daily ? 'daily' : 'random',
      selected: -1,
      elapsedSec: 0,
      mistakes: 0,
      streak: 0,
      bestStreak: 0,
      medals: [],
      assistedCells: [],
      memoryBlurredCells: new Set(),
      mineExploding: new Set(),
      mathFormulas: generateMathFormulas(puzzle),
      conflicts: new Set(),
      status: 'playing',
      history: [],
      pencil: false,
      currentVisualHint: null,
      coachFeed: [],
      visualHintError: '',
    });
    persist(get());
  },

  pause: () => {
    const s = get();
    if (s.status === 'playing') set({ status: 'paused' });
  },
  resume: () => {
    const s = get();
    if (s.status === 'paused') set({ status: 'playing' });
  },

  select: (i) => set({ selected: i }),

  togglePencil: () => set({ pencil: !get().pencil }),

  input: (n, opts) => {
    const s = get();
    const i = s.selected;
    if (i < 0 || s.status !== 'playing') return;
    if (s.puzzle[i] !== 0) return; // заданная клетка — не трогаем
    // Клетка считается assisted если: явно вызвано с {assisted:true},
    // или клетка уже была «зачарована» подсказкой/ответом AI ранее (анти-чит).
    const wasTainted = s.assistedCells.includes(i);
    const assisted = opts?.assisted === true || wasTainted;
    // Если это явно assisted ход — помечаем клетку как зачарованную.
    const nextAssistedCells = opts?.assisted === true && !wasTainted
      ? [...s.assistedCells, i]
      : s.assistedCells;

    // Действие на доске → снимаем подсветку AI-подсказки.
    if (s.currentVisualHint) set({ currentVisualHint: null });

    const hist = [...s.history, snapshot(s)].slice(-50);

    if (s.pencil) {
      const cell = s.notes[i].slice();
      const idx = cell.indexOf(n);
      if (idx === -1) cell.push(n);
      else cell.splice(idx, 1);
      cell.sort();
      const newNotes = s.notes.slice();
      newNotes[i] = cell;
      set({ notes: newNotes, history: hist });
      persist(get());
      return;
    }

    const newBoard = cloneBoard(s.board);
    newBoard[i] = n;
    const wrong = s.solution[i] !== n;
    const conflicts = findConflicts(newBoard);
    const newNotes = s.notes.slice();
    newNotes[i] = [];

    // Assisted-ход (кнопка «Подсказка» или «Поставить N» из ленты AI):
    // не растим стрик, но и не сбрасываем — это «нейтрально».
    // Ошибка всегда обнуляет, даже если её прислал ассист (теоретически невозможно).
    let nextStreak = s.streak;
    if (wrong) nextStreak = 0;
    else if (!assisted) nextStreak = s.streak + 1;
    const nextBest = Math.max(s.bestStreak, nextStreak);
    const levelNs = s.praiseTable.map((p) => p.n);
    const newMedal = !wrong && !assisted && levelNs.includes(nextStreak) && !s.medals.includes(nextStreak);
    const nextMedals = newMedal ? [...s.medals, nextStreak] : s.medals;

    // Memory: каждый ход — новый рандомный набор (memoryBlurPct% заполненных клеток).
    let nextMemoryBlurredCells = s.memoryBlurredCells;
    if (s.gameMode === 'memory') {
      const filled = newBoard.map((v, idx) => (v !== 0 ? idx : -1)).filter((idx) => idx >= 0);
      const count = Math.max(3, Math.round(filled.length * (s.memoryBlurPct / 100)));
      const shuffled = filled.sort(() => Math.random() - 0.5).slice(0, count);
      nextMemoryBlurredCells = new Set(shuffled);
    }

    // Math: обновляем формулу для заполняемой клетки.
    const nextMathFormulas = s.gameMode === 'math' && !s.pencil
      ? s.mathFormulas.map((f, idx) => idx === i ? randomFormula(n) : f)
      : s.mathFormulas;

    // Minesweeper: при ошибке — взрыв на 2.5s, потом клетка стирается.
    if (wrong && s.gameMode === 'minesweeper') {
      set({
        board: newBoard,
        notes: newNotes,
        mistakes: s.mistakes + 1,
        streak: 0,
        bestStreak: s.bestStreak,
        medals: s.medals,
        assistedCells: nextAssistedCells,
        mineExploding: new Set([...s.mineExploding, i]),
        memoryBlurredCells: nextMemoryBlurredCells,
        conflicts,
        history: hist,
      });
      persist(get());
      window.setTimeout(() => {
        const cur = get();
        const board = cloneBoard(cur.board);
        board[i] = 0;
        const exploding = new Set(cur.mineExploding);
        exploding.delete(i);
        set({ board, mineExploding: exploding, conflicts: findConflicts(board) });
        persist(get());
      }, 2500);
      return;
    }

    set({
      board: newBoard,
      notes: newNotes,
      mistakes: wrong ? s.mistakes + 1 : s.mistakes,
      streak: nextStreak,
      bestStreak: nextBest,
      medals: nextMedals,
      assistedCells: nextAssistedCells,
      memoryBlurredCells: nextMemoryBlurredCells,
      mathFormulas: nextMathFormulas,
      conflicts,
      history: hist,
    });

    persist(get());

    if (!wrong) {
      const finalState = get();
      const won = recordWin(finalState);
      if (won) set(won);
    }
  },

  erase: () => {
    const s = get();
    const i = s.selected;
    if (i < 0 || s.status !== 'playing') return;
    if (s.puzzle[i] !== 0) return;
    if (s.currentVisualHint) set({ currentVisualHint: null });
    const hist = [...s.history, snapshot(s)].slice(-50);
    const newBoard = cloneBoard(s.board);
    newBoard[i] = 0;
    const newNotes = s.notes.slice();
    newNotes[i] = [];
    set({
      board: newBoard,
      notes: newNotes,
      conflicts: findConflicts(newBoard),
      history: hist,
    });
    persist(get());
  },

  undo: () => {
    const s = get();
    if (s.history.length === 0) return;
    const prev = s.history[s.history.length - 1];
    set({
      board: prev.board,
      notes: prev.notes,
      mistakes: prev.mistakes,
      conflicts: findConflicts(prev.board),
      history: s.history.slice(0, -1),
    });
    persist(get());
  },

  hint: () => {
    const s = get();
    if (s.status !== 'playing') return;
    // Найти первую пустую/неправильную клетку и поставить правильную цифру.
    let target = s.selected;
    if (target < 0 || s.board[target] === s.solution[target]) {
      target = -1;
      for (let i = 0; i < 81; i++) {
        if (s.board[i] !== s.solution[i]) {
          target = i;
          break;
        }
      }
    }
    if (target < 0) return;
    const hist = [...s.history, snapshot(s)].slice(-50);
    const newBoard = cloneBoard(s.board);
    const value = s.solution[target];
    newBoard[target] = value;
    const row = Math.floor(target / 9) + 1;
    const col = (target % 9) + 1;
    const taintedCells = s.assistedCells.includes(target)
      ? s.assistedCells
      : [...s.assistedCells, target];
    set({
      board: newBoard,
      conflicts: findConflicts(newBoard),
      selected: target,
      history: hist,
      hintCell: target,
      lastHint: { row, col, value },
      assistedCells: taintedCells,
    });
    // Снять флэш через 2.5с
    setTimeout(() => {
      if (get().hintCell === target) {
        set({ hintCell: -1, lastHint: null });
      }
    }, 2500);
    persist(get());

    // Добавляем запись в коуч-фид (kind = 'algo').
    const fr = Math.floor(target / 9);
    const fc = target % 9;
    const fbox = Math.floor(fr / 3) * 3 + Math.floor(fc / 3);
    const feedItem: VisualHint = {
      id: 'a_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ts: Date.now(),
      kind: 'algo',
      mode: 'explain',
      text: `Поставил ${value} в клетку (строка ${row}, колонка ${col}).`,
      focusRow: fr,
      focusCol: fc,
      highlightRow: fr,
      highlightCol: fc,
      highlightBox: fbox,
      blockers: [],
      answerValue: value,
      technique: '',
      skin: get().skin,
    };
    set({ coachFeed: [feedItem, ...get().coachFeed].slice(0, 50) });

    // Если подсказка добила последнюю клетку — засчитать победу.
    const finalState = get();
    const won = recordWin(finalState);
    if (won) set(won);
  },

  tick: () => {
    const s = get();
    if (s.status !== 'playing') return;
    const newElapsed = s.elapsedSec + 1;
    if (s.gameMode === 'minesweeper' && newElapsed >= s.mineTimeLimit) {
      set({ elapsedSec: s.mineTimeLimit, status: 'lost' });
      return;
    }
    set({ elapsedSec: newElapsed });
    if (newElapsed % 10 === 0) persist(get());
  },

  askVisualHint: async (mode) => {
    const s = get();
    if (s.status !== 'playing') return;
    set({ visualHintLoading: true, visualHintError: '', currentVisualHint: null });

    // focus = выбранная клетка, иначе первая пустая.
    let focus = s.selected;
    if (focus < 0) {
      for (let i = 0; i < 81; i++) {
        if (s.board[i] === 0) { focus = i; break; }
      }
    }
    if (focus < 0) focus = 0;

    const r = Math.floor(focus / 9);
    const c = focus % 9;

    try {
      const res = await fetch('/api/sudoku/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          board: boardToString(s.board),
          solution: boardToString(s.solution),
          row: r,
          col: c,
          mode,
          difficulty: s.difficulty,
          gameMode: s.gameMode,
          skin: s.skin,
        }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const raw = data?.hint;
      if (!raw || typeof raw !== 'object') {
        throw new Error('Пустой ответ AI');
      }
      const hint: VisualHint = {
        id: 'h_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        ts: Date.now(),
        kind: 'ai',
        mode,
        text: String(raw.text || ''),
        focusRow: Number(raw.focusRow ?? -1),
        focusCol: Number(raw.focusCol ?? -1),
        highlightRow: Number(raw.highlightRow ?? -1),
        highlightCol: Number(raw.highlightCol ?? -1),
        highlightBox: Number(raw.highlightBox ?? -1),
        blockers: Array.isArray(raw.blockers)
          ? raw.blockers.slice(0, 8).map((b: { row?: number; col?: number; value?: number; reason?: string }) => ({
              row: Number(b?.row ?? 0),
              col: Number(b?.col ?? 0),
              value: Number(b?.value ?? 0),
              reason: (b?.reason === 'col' || b?.reason === 'box' ? b.reason : 'row') as 'row' | 'col' | 'box',
            }))
          : [],
        answerValue: Number(raw.answerValue ?? -1),
        technique: String(raw.technique || ''),
        pencilMarks: Array.isArray(raw.pencilMarks)
          ? raw.pencilMarks.map((n: number) => Number(n)).filter((n: number) => n >= 1 && n <= 9)
          : undefined,
        hideAnswer: Boolean(raw.hideAnswer),
        skin: s.skin,
      };

      // Режим notes — автоматически ставим заметки в фокус-клетку.
      if (mode === 'notes' && hint.pencilMarks && hint.pencilMarks.length > 0 && hint.focusRow >= 0 && hint.focusCol >= 0) {
        const idx = hint.focusRow * 9 + hint.focusCol;
        const cur = get();
        if (cur.puzzle[idx] === 0 && cur.board[idx] === 0) {
          const newNotes = cur.notes.slice();
          newNotes[idx] = hint.pencilMarks.slice().sort();
          set({ notes: newNotes });
        }
      }

      // Если AI вернул конкретный ответ (answerValue > 0 и не скрыт) — клетка теперь зачарована.
      // Любой дальнейший ход в неё не даст стрик (анти-чит: «увидел ответ → стёр → набил сам»).
      const revealsAnswer = hint.answerValue > 0 && !hint.hideAnswer && hint.focusRow >= 0 && hint.focusCol >= 0;
      const tainted = (() => {
        if (!revealsAnswer) return get().assistedCells;
        const idx = hint.focusRow * 9 + hint.focusCol;
        if (get().assistedCells.includes(idx)) return get().assistedCells;
        return [...get().assistedCells, idx];
      })();

      set({
        currentVisualHint: hint,
        coachFeed: [hint, ...get().coachFeed].slice(0, 30),
        visualHintLoading: false,
        assistedCells: tainted,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Ошибка запроса';
      set({ visualHintLoading: false, visualHintError: msg });
    }
  },

  clearVisualHint: () => set({ currentVisualHint: null, visualHintError: '' }),

  showFeedItem: (id) => {
    const h = get().coachFeed.find((x) => x.id === id);
    if (!h) return;
    // Сначала очищаем, потом ставим клон — это перезапускает анимацию overlay'а
    set({ currentVisualHint: null, visualHintError: '' });
    setTimeout(() => set({ currentVisualHint: { ...h } }), 30);
  },
}));
