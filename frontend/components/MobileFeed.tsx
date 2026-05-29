// Мобильная лента AI Coach — скроллится как чат, под цифрами.

import { useSudokuStore } from '../store';
import { fmtClock } from '../lib/formatters';

export function MobileFeed() {
  const coachFeed = useSudokuStore((s) => s.coachFeed);
  const showFeedItem = useSudokuStore((s) => s.showFeedItem);
  const visualLoading = useSudokuStore((s) => s.visualHintLoading);
  const visualError = useSudokuStore((s) => s.visualHintError);

  return (
    <div
      data-sudoku-controls
      className="w-full max-w-[600px] bg-white dark:bg-white/[0.04] rounded-2xl border border-black/5 dark:border-white/10 overflow-hidden"
    >
      <div className="px-3 py-2.5 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wider font-bold text-black/50 dark:text-white/50">
          Лента AI Coach
        </span>
        {coachFeed.length > 0 && (
          <span className="text-[11px] text-black/40 dark:text-white/40">{coachFeed.length}</span>
        )}
      </div>
      <div className="max-h-[50vh] overflow-y-auto px-2 py-2 space-y-2">
        {coachFeed.length === 0 && !visualLoading && !visualError && (
          <div className="text-[13px] text-black/45 dark:text-white/45 px-2 py-5 text-center leading-relaxed">
            Пока пусто. Сюда попадут объяснения AI и поставленные ходы — нажми на карточку, чтобы заново увидеть разбор на доске.
          </div>
        )}
        {visualLoading && (
          <div className="flex items-center gap-2 text-sm text-black/60 dark:text-white/60 px-2 py-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse" />
            <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse [animation-delay:150ms]" />
            <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse [animation-delay:300ms]" />
            AI думает…
          </div>
        )}
        {visualError && (
          <div className="text-[11px] rounded-lg px-2.5 py-1.5 bg-red-500/10 text-red-600 dark:text-red-300 border border-red-500/30">
            ⚠️ {visualError}
          </div>
        )}
        {coachFeed.map((it) => (
          <div
            key={it.id}
            onClick={() => showFeedItem(it.id)}
            className={`cursor-pointer rounded-xl px-3 py-2.5 border transition ${
              it.kind === 'ai'
                ? 'bg-[#4f46e5]/5 border-[#4f46e5]/15 active:bg-[#4f46e5]/10'
                : 'bg-amber-500/5 border-amber-500/15 active:bg-amber-500/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] uppercase tracking-wider font-bold opacity-70">
                {it.kind === 'ai' ? '🧠 AI Coach' : '💡 Подсказка'}
                {it.technique ? ` · ${it.technique}` : ''}
              </span>
              <span className="text-[10px] text-black/40 dark:text-white/40 font-mono">{fmtClock(it.ts)}</span>
            </div>
            <div className="text-[15px] leading-relaxed">{it.text}</div>
            <div className="flex items-center justify-between gap-2 mt-2">
              <span className="text-[11px] text-black/50 dark:text-white/50">
                клетка {it.focusRow + 1}:{it.focusCol + 1}
              </span>
              {it.kind === 'ai' && it.answerValue > 0 && !it.hideAnswer && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const focusIdx = it.focusRow * 9 + it.focusCol;
                    useSudokuStore.getState().select(focusIdx);
                    useSudokuStore.getState().input(it.answerValue, { assisted: true });
                  }}
                  className="text-xs h-8 px-3 rounded-lg bg-[#4f46e5] text-white font-semibold active:scale-95"
                >
                  Поставить {it.answerValue}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
