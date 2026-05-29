import type { Board } from './sudoku';

const FORMULAS: Record<number, string[]> = {
  1: ['1', '2-1', '3-2', '5-4'],
  2: ['2', '1+1', '4÷2', '√4'],
  3: ['3', '1+2', '6÷2', '9÷3'],
  4: ['4', '2+2', '2²', '8÷2'],
  5: ['5', '2+3', '10÷2', '15÷3'],
  6: ['6', '2×3', '12÷2', '3!'],
  7: ['7', '4+3', '14÷2', '21÷3'],
  8: ['8', '2³', '4×2', '√64'],
  9: ['9', '3²', '3×3', '√81'],
};

export function randomFormula(n: number): string {
  const opts = FORMULAS[n];
  if (!opts) return String(n);
  return opts[Math.floor(Math.random() * opts.length)];
}

export function generateMathFormulas(board: Board): string[] {
  return board.map((v) => (v !== 0 ? randomFormula(v) : ''));
}
