import { useSudokuStore } from '../store';
import { FOOD } from '../lib/skins';

// Два варианта в одном компоненте:
// - mobile (< lg): один ряд 9 кнопок (компактно под доской)
// - desktop (lg+): 3×3 dialpad рядом с доской
export function NumberPad() {
  const input = useSudokuStore((s) => s.input);
  const board = useSudokuStore((s) => s.board);
  const pencil = useSudokuStore((s) => s.pencil);
  const selected = useSudokuStore((s) => s.selected);
  const notes = useSudokuStore((s) => s.notes);
  const skin = useSudokuStore((s) => s.skin);

  const left = Array.from({ length: 10 }, () => 0);
  for (let n = 1; n <= 9; n++) left[n] = 9;
  for (const v of board) if (v >= 1 && v <= 9) left[v]--;

  // В режиме заметок при выбранной пустой клетке подсвечиваем красным
  // те цифры, которые уже есть в её заметках — клик снимет их.
  const cellNotes = pencil && selected >= 0 && board[selected] === 0 ? notes[selected] : [];
  const noted = (n: number) => cellNotes.includes(n);

  return (
    <>
      {/* Баннер «Режим заметок» — всегда виден когда pencil активен */}
      {pencil && (
        <div className="px-3 py-1.5 rounded-lg bg-[#4f46e5] text-white text-[11px] font-semibold flex items-center justify-center gap-1 mb-1">
          ✎ Режим заметок · красным — уже стоят, клик снимет
        </div>
      )}
      {/* mobile: 9-wide row */}
      <div className="grid grid-cols-9 gap-1 lg:hidden">
        {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => {
          const done = left[n] <= 0;
          const isNoted = noted(n);
          const label = skin === 'food' ? FOOD[n] : String(n);
          return (
            <button
              key={n}
              type="button"
              disabled={done}
              onClick={() => input(n)}
              className={`relative aspect-square rounded-xl font-bold ${skin === 'food' ? 'text-lg' : 'text-xl'} transition active:scale-95
                ${done
                  ? 'bg-transparent text-black/15 dark:text-white/15 cursor-not-allowed'
                  : isNoted
                    ? 'bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-300 border border-red-500/40 shadow-sm'
                    : pencil
                      ? 'bg-[#4f46e5]/10 dark:bg-[#4f46e5]/25 text-[#4f46e5] dark:text-[#a5b4fc] border border-[#4f46e5]/30 shadow-sm'
                      : 'bg-white dark:bg-white/10 text-[#4f46e5] dark:text-[#a5b4fc] shadow-sm hover:bg-[#eef2ff] dark:hover:bg-white/20 border border-black/5 dark:border-white/5'}`}
            >
              {label}
              {isNoted && (
                <span className="absolute top-0.5 right-1 text-[10px] leading-none font-bold">×</span>
              )}
              {!done && !isNoted && (
                <span className="absolute bottom-0.5 right-1 text-[9px] font-semibold text-black/30 dark:text-white/40">
                  {left[n]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* desktop: 3×3 dialpad — компактные кнопки.
          В режиме заметок кнопки меняют цвет (фиолетовый фон), чтобы было ясно
          что цифра пойдёт в заметки, а не в основное значение клетки. */}
      <div className="hidden lg:grid grid-cols-3 gap-2 w-full max-w-[320px] mx-auto">
        {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => {
          const done = left[n] <= 0;
          const isNoted = noted(n);
          const label = skin === 'food' ? FOOD[n] : String(n);
          return (
            <button
              key={n}
              type="button"
              disabled={done}
              onClick={() => input(n)}
              className={`relative aspect-square rounded-xl font-bold ${skin === 'food' ? 'text-xl' : 'text-2xl'} transition active:scale-95
                ${done
                  ? 'bg-transparent text-black/15 dark:text-white/15 cursor-not-allowed'
                  : isNoted
                    ? 'bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-300 border border-red-500/40 shadow-sm hover:bg-red-500/15'
                    : pencil
                      ? 'bg-[#4f46e5]/10 dark:bg-[#4f46e5]/30 text-[#4f46e5] dark:text-[#a5b4fc] border border-[#4f46e5]/40 shadow-sm hover:bg-[#4f46e5]/20'
                      : 'bg-white dark:bg-white/10 text-[#4f46e5] dark:text-[#a5b4fc] shadow-sm hover:shadow-md hover:bg-[#eef2ff] dark:hover:bg-white/20 border border-black/5 dark:border-white/5'}`}
            >
              {label}
              {isNoted && (
                <span className="absolute top-1 right-1.5 text-xs leading-none font-bold">×</span>
              )}
              {!done && !isNoted && (
                <span className="absolute bottom-1 right-1.5 text-[10px] font-semibold text-black/30 dark:text-white/40">
                  {left[n]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
