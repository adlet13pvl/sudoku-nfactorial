// Sudoku engine — генерация, валидация, решатель.
// Без внешних зависимостей: один файл целиком.

export type Cell = number; // 0 = пусто, 1..9
export type Board = Cell[]; // длина 81, индекс = row*9+col
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

const N = 9;
const idx = (r: number, c: number) => r * N + c;

// ----- PRNG (детерминированный, чтобы Daily Challenge был одинаковым у всех) -----
export function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function () {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function dateSeed(d = new Date()): number {
  // YYYYMMDD как число — стабильно по UTC.
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  return y * 10000 + m * 100 + day;
}

function shuffled<T>(arr: T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ----- Валидация -----
export function isPlacementValid(board: Board, r: number, c: number, n: number): boolean {
  for (let i = 0; i < N; i++) {
    if (board[idx(r, i)] === n && i !== c) return false;
    if (board[idx(i, c)] === n && i !== r) return false;
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const rr = br + i;
      const cc = bc + j;
      if (board[idx(rr, cc)] === n && (rr !== r || cc !== c)) return false;
    }
  }
  return true;
}

// Возвращает массив координат всех клеток, нарушающих правила.
export function findConflicts(board: Board): Set<number> {
  const out = new Set<number>();
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = board[idx(r, c)];
      if (v === 0) continue;
      if (!isPlacementValid(board, r, c, v)) out.add(idx(r, c));
    }
  }
  return out;
}

// ----- Решатель (backtracking, считает решения до limit) -----
function solveCount(board: Board, limit: number, rnd?: () => number): number {
  let count = 0;
  function backtrack(): boolean {
    let bestI = -1;
    let bestOptions: number[] = [];
    for (let i = 0; i < 81; i++) {
      if (board[i] !== 0) continue;
      const r = Math.floor(i / 9);
      const c = i % 9;
      const opts: number[] = [];
      for (let n = 1; n <= 9; n++) {
        if (isPlacementValid(board, r, c, n)) opts.push(n);
      }
      if (opts.length === 0) return false;
      if (bestI === -1 || opts.length < bestOptions.length) {
        bestI = i;
        bestOptions = opts;
        if (opts.length === 1) break;
      }
    }
    if (bestI === -1) {
      count++;
      return count >= limit;
    }
    const order = rnd ? shuffled(bestOptions, rnd) : bestOptions;
    const r = Math.floor(bestI / 9);
    const c = bestI % 9;
    for (const n of order) {
      board[bestI] = n;
      if (backtrack()) return true;
      board[bestI] = 0;
    }
    return false;
  }
  backtrack();
  return count;
}

export function solve(board: Board): Board | null {
  const copy = board.slice();
  const found = solveCount(copy, 1);
  return found >= 1 ? copy : null;
}

export function hasUniqueSolution(board: Board): boolean {
  const copy = board.slice();
  return solveCount(copy, 2) === 1;
}

// ----- Генератор -----
function generateFull(rnd: () => number): Board {
  const board: Board = new Array(81).fill(0);
  function fill(i: number): boolean {
    if (i === 81) return true;
    const r = Math.floor(i / 9);
    const c = i % 9;
    const nums = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd);
    for (const n of nums) {
      if (isPlacementValid(board, r, c, n)) {
        board[i] = n;
        if (fill(i + 1)) return true;
        board[i] = 0;
      }
    }
    return false;
  }
  fill(0);
  return board;
}

const HOLES_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 38,
  medium: 46,
  hard: 52,
  expert: 56,
};

export function generatePuzzle(difficulty: Difficulty, seed?: number): { puzzle: Board; solution: Board } {
  const rnd = mulberry32(seed ?? Math.floor(Math.random() * 1e9));
  const solution = generateFull(rnd);
  const puzzle = solution.slice();
  const targetHoles = HOLES_BY_DIFFICULTY[difficulty];

  const positions = shuffled(
    Array.from({ length: 81 }, (_, i) => i),
    rnd,
  );

  let holes = 0;
  for (const pos of positions) {
    if (holes >= targetHoles) break;
    const backup = puzzle[pos];
    if (backup === 0) continue;
    puzzle[pos] = 0;
    if (!hasUniqueSolution(puzzle)) {
      puzzle[pos] = backup;
    } else {
      holes++;
    }
  }
  return { puzzle, solution };
}

// ----- Сериализация (для API/AI Coach) -----
export function boardToString(board: Board): string {
  return board.map((v) => (v === 0 ? '0' : String(v))).join('');
}

export function stringToBoard(s: string): Board {
  return s.split('').map((c) => {
    const n = parseInt(c, 10);
    return isNaN(n) ? 0 : n;
  });
}

export function emptyBoard(): Board {
  return new Array(81).fill(0);
}

export function cloneBoard(b: Board): Board {
  return b.slice();
}
