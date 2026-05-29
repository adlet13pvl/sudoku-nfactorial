import { useSudokuStore } from '../store';
import { useEffect } from 'react';
import { NumberPopup } from './NumberPopup';
import { VisualHintOverlay } from './VisualHintOverlay';
import { displayCell } from '../lib/skins';

export function Board() {
  const board = useSudokuStore((s) => s.board);
  const puzzle = useSudokuStore((s) => s.puzzle);
  const notes = useSudokuStore((s) => s.notes);
  const selected = useSudokuStore((s) => s.selected);
  const conflicts = useSudokuStore((s) => s.conflicts);
  const solution = useSudokuStore((s) => s.solution);
  const hintCell = useSudokuStore((s) => s.hintCell);
  const status = useSudokuStore((s) => s.status);
  const resume = useSudokuStore((s) => s.resume);
  const reset = useSudokuStore((s) => s.reset);
  const skin = useSudokuStore((s) => s.skin);
  const gameMode = useSudokuStore((s) => s.gameMode);
  const memoryBlurredCells = useSudokuStore((s) => s.memoryBlurredCells);
  const mineExploding = useSudokuStore((s) => s.mineExploding);
  const mathFormulas = useSudokuStore((s) => s.mathFormulas);
  const select = useSudokuStore((s) => s.select);
  const input = useSudokuStore((s) => s.input);
  const erase = useSudokuStore((s) => s.erase);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key >= '1' && e.key <= '9') {
        input(parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        erase();
      } else if (e.key === 'ArrowLeft') moveSel(-1, 0);
      else if (e.key === 'ArrowRight') moveSel(1, 0);
      else if (e.key === 'ArrowUp') moveSel(0, -1);
      else if (e.key === 'ArrowDown') moveSel(0, 1);
    }
    function moveSel(dx: number, dy: number) {
      const i = useSudokuStore.getState().selected;
      if (i < 0) return select(0);
      const r = Math.floor(i / 9) + dy;
      const c = (i % 9) + dx;
      if (r < 0 || r > 8 || c < 0 || c > 8) return;
      select(r * 9 + c);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [input, erase, select]);

  const selValue = selected >= 0 ? board[selected] : 0;
  const selRow = selected >= 0 ? Math.floor(selected / 9) : -1;
  const selCol = selected >= 0 ? selected % 9 : -1;
  const selBox = selected >= 0 ? Math.floor(selRow / 3) * 3 + Math.floor(selCol / 3) : -1;

  return (
    <div data-sudoku-board className="relative aspect-square w-full max-w-[600px] lg:w-[min(960px,calc(100vh-48px))] lg:max-w-none mx-auto select-none">
      <div className="grid grid-cols-9 grid-rows-9 w-full h-full bg-white dark:bg-[#1a1a2e] rounded-2xl overflow-hidden shadow-[0_8px_40px_-12px_rgba(79,70,229,0.25)] border border-black/10 dark:border-white/10">
        {board.map((v, i) => {
          const r = Math.floor(i / 9);
          const c = i % 9;
          const box = Math.floor(r / 3) * 3 + Math.floor(c / 3);
          const isGiven = puzzle[i] !== 0;
          const isSelected = i === selected;
          const sameRow = r === selRow;
          const sameCol = c === selCol;
          const sameBox = box === selBox;
          const sameValue = v !== 0 && v === selValue && !isSelected;
          const isConflict = conflicts.has(i);
          const isWrong = v !== 0 && v !== solution[i];
          const isExploding = mineExploding.has(i);
          const isBlurred = gameMode === 'memory' && memoryBlurredCells.has(i) && v !== 0 && !isExploding;
          const isMath = gameMode === 'math';

          const borderRight = c % 3 === 2 && c !== 8 ? 'border-r-2 border-r-[#1a1a2e]/70 dark:border-r-white/40' : 'border-r border-r-black/10 dark:border-r-white/10';
          const borderBottom = r % 3 === 2 && r !== 8 ? 'border-b-2 border-b-[#1a1a2e]/70 dark:border-b-white/40' : 'border-b border-b-black/10 dark:border-b-white/10';

          let bg = 'bg-white dark:bg-[#1a1a2e]';
          if (i === hintCell) bg = 'bg-amber-200 dark:bg-amber-500/40 animate-pulse';
          else if (isSelected) bg = 'bg-[#e0e7ff] dark:bg-[#4f46e5]/40';
          else if (sameValue) bg = 'bg-[#c7d2fe] dark:bg-[#4f46e5]/30';
          else if (sameRow || sameCol || sameBox) bg = 'bg-[#f1f5f9] dark:bg-white/5';

          let color = isGiven ? 'text-[#1a1a2e] dark:text-white' : 'text-[#4f46e5] dark:text-[#a5b4fc]';
          if (isConflict || isWrong) color = 'text-red-500 dark:text-red-400';

          // Font size: math mode uses smaller text, food uses emoji-friendly size
          const fontSize = isMath ? 'text-[10px] md:text-xs' : skin === 'food' ? 'text-lg md:text-xl' : 'text-xl md:text-2xl';

          return (
            <button
              key={i}
              type="button"
              onClick={() => select(i)}
              className={`relative flex items-center justify-center ${fontSize} font-semibold transition-colors ${bg} ${borderRight} ${borderBottom} ${color}`}
            >
              {isExploding ? (
                <span className="mine-explode text-2xl select-none">💥</span>
              ) : v !== 0 ? (
                <span
                  className={isMath ? 'font-mono leading-none' : ''}
                  style={isBlurred ? { filter: 'blur(5px)', userSelect: 'none' } : undefined}
                >
                  {isMath ? (mathFormulas[i] || displayCell(v, skin)) : displayCell(v, skin)}
                </span>
              ) : (
                <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-0.5 text-[10px] md:text-xs text-black/55 dark:text-white/55 font-semibold">
                  {Array.from({ length: 9 }, (_, k) => k + 1).map((n) => (
                    <div key={n} className="flex items-center justify-center">
                      {notes[i].includes(n) ? n : ''}
                    </div>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
      <NumberPopup />
      <VisualHintOverlay />

      {status === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/80 dark:bg-[#0e0e1a]/80 backdrop-blur-md rounded-2xl">
          <button
            type="button"
            onClick={resume}
            className="flex flex-col items-center gap-2 px-8 py-6 rounded-3xl bg-[#4f46e5] text-white shadow-2xl hover:bg-[#4338ca] transition active:scale-95"
          >
            <span className="text-4xl">▶</span>
            <span className="font-bold text-base">Продолжить</span>
            <span className="text-[11px] opacity-80">Таймер остановлен</span>
          </button>
        </div>
      )}

      {status === 'lost' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/85 dark:bg-[#0e0e1a]/85 backdrop-blur-md rounded-2xl">
          <div className="flex flex-col items-center gap-3 px-8 py-6 rounded-3xl bg-white dark:bg-[#1a1a2e] shadow-2xl border border-black/10 dark:border-white/10 text-center">
            <span className="text-5xl">⏰</span>
            <span className="font-bold text-lg text-red-500">Время вышло!</span>
            <button
              type="button"
              onClick={reset}
              className="mt-1 px-6 py-2.5 rounded-2xl bg-[#4f46e5] text-white font-semibold text-sm hover:bg-[#4338ca] transition active:scale-95"
            >
              Начать заново
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
