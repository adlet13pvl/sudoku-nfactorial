// 3×3 dialpad-попап рядом с выбранной клеткой.
// Показывается над любой редактируемой клеткой (пустой или с твоей цифрой).
// Если в клетке уже стоит твоя цифра — она помечена ✕, клик на неё стирает.

import { useSudokuStore } from '../store';
import { FOOD } from '../lib/skins';

export function NumberPopup() {
  const selected = useSudokuStore((s) => s.selected);
  const puzzle = useSudokuStore((s) => s.puzzle);
  const input = useSudokuStore((s) => s.input);
  const erase = useSudokuStore((s) => s.erase);
  const pencil = useSudokuStore((s) => s.pencil);
  const status = useSudokuStore((s) => s.status);
  const board = useSudokuStore((s) => s.board);
  const notes = useSudokuStore((s) => s.notes);
  const skin = useSudokuStore((s) => s.skin);

  if (selected < 0) return null;
  if (status !== 'playing') return null;
  // не показываем над заданными клетками — их менять нельзя
  if (puzzle[selected] !== 0) return null;

  const r = Math.floor(selected / 9);
  const c = selected % 9;
  const cellPct = 100 / 9;

  const popupSizePct = cellPct * 3;
  const topCenterPct = (r + 0.5) * cellPct;
  const top = Math.max(
    0,
    Math.min(100 - popupSizePct, topCenterPct - popupSizePct / 2),
  );

  const placeRight = c < 6;
  const style: React.CSSProperties = placeRight
    ? { top: `${top}%`, left: `calc(${(c + 1) * cellPct}% + 6px)` }
    : { top: `${top}%`, right: `calc(${(9 - c) * cellPct}% + 6px)` };

  const left = Array.from({ length: 10 }, () => 0);
  for (let n = 1; n <= 9; n++) left[n] = 9;
  for (const v of board) if (v >= 1 && v <= 9) left[v]--;

  const currentValue = board[selected]; // 0 если пустая, иначе твоя цифра

  function handleClick(n: number) {
    if (currentValue === n) {
      // Тот же номер — стереть.
      erase();
    } else {
      input(n);
    }
  }

  return (
    <div
      data-sudoku-popup
      className="hidden lg:grid absolute z-20 grid-cols-3 gap-1.5 bg-white dark:bg-[#1a1a2e] rounded-2xl shadow-2xl border border-black/10 dark:border-white/10 p-2"
      style={{ ...style, width: `${popupSizePct}%`, aspectRatio: '1 / 1' }}
      onClick={(e) => e.stopPropagation()}
    >
      {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => {
        const done = left[n] <= 0 && currentValue !== n;
        const isCurrent = currentValue === n;
        const isNoted = pencil && (notes[selected]?.includes(n) ?? false);
        return (
          <button
            key={n}
            type="button"
            disabled={done}
            onClick={() => handleClick(n)}
            className={`relative aspect-square rounded-lg font-bold transition active:scale-95
              ${isCurrent
                ? 'bg-red-500 text-white border-2 border-red-600 hover:bg-red-600 shadow-lg shadow-red-500/40'
                : isNoted
                  ? 'bg-red-500/80 text-white border-2 border-red-500 hover:bg-red-600/80'
                  : done
                    ? 'bg-transparent text-black/15 dark:text-white/15 cursor-not-allowed'
                    : pencil
                      ? 'bg-[#4f46e5]/10 dark:bg-[#4f46e5]/30 text-[#4f46e5] dark:text-[#a5b4fc] border border-[#4f46e5]/40 hover:bg-[#4f46e5]/20'
                      : 'bg-white dark:bg-white/10 text-[#4f46e5] dark:text-[#a5b4fc] hover:bg-[#eef2ff] dark:hover:bg-white/20 border border-black/5 dark:border-white/5'}`}
            title={isCurrent ? 'Стереть' : isNoted ? 'Удалить заметку' : `Поставить ${n}`}
          >
            {(isCurrent || isNoted) ? (
              <span className="flex flex-col items-center justify-center leading-none">
                <span className="text-xl md:text-2xl">✕</span>
                <span className="text-[8px] md:text-[9px] font-semibold opacity-90 mt-0.5">
                  {skin === 'food' ? FOOD[n] : n}
                </span>
              </span>
            ) : (
              <>
                <span className={skin === 'food' ? 'text-sm md:text-base' : 'text-base md:text-lg'}>
                  {skin === 'food' ? FOOD[n] : n}
                </span>
                {!done && (
                  <span className="absolute bottom-0.5 right-1 text-[8px] font-semibold text-black/30 dark:text-white/40">
                    {left[n]}
                  </span>
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
