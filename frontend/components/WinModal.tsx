import { useSudokuStore } from '../store';
import { getStats } from '../lib/storage';
import { fmt } from '../lib/formatters';

export function WinModal() {
  const status = useSudokuStore((s) => s.status);
  const elapsed = useSudokuStore((s) => s.elapsedSec);
  const mistakes = useSudokuStore((s) => s.mistakes);
  const difficulty = useSudokuStore((s) => s.difficulty);
  const seedKind = useSudokuStore((s) => s.seedKind);
  const newGame = useSudokuStore((s) => s.newGame);

  if (status !== 'won') return null;
  const stats = getStats();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={() => newGame(difficulty, false)}
    >
      <div
        className="bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-3xl max-w-sm w-full p-6 md:p-8 space-y-5 shadow-2xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-5xl">🎉</div>
        <h2 className="text-2xl font-bold">Готово!</h2>
        <p className="text-sm text-black/60 dark:text-white/60">
          {seedKind === 'daily'
            ? 'Дневной челлендж завершён. Streak продолжается 🔥'
            : 'Партия завершена. Молодец!'}
        </p>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <div className="text-[10px] uppercase text-black/40 dark:text-white/40">Время</div>
            <div className="font-bold">{fmt(elapsed)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-black/40 dark:text-white/40">Ошибок</div>
            <div className="font-bold">{mistakes}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-black/40 dark:text-white/40">Streak</div>
            <div className="font-bold">{stats.streakDays} 🔥</div>
          </div>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => newGame(difficulty, false)}
            className="w-full py-3 rounded-xl bg-[#4f46e5] text-white font-semibold"
          >
            Ещё партию
          </button>
          <button
            type="button"
            onClick={() => newGame(difficulty, true)}
            className="w-full py-2.5 rounded-xl text-sm bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20"
          >
            К Daily Challenge
          </button>
        </div>
      </div>
    </div>
  );
}
