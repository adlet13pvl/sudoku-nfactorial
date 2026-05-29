// Inline-карточка с текстом совета AI. Показывается над доской.
// Не блокирует игру, есть кнопка закрытия. На мобиле тоже инлайн.

import { useSudokuStore } from '../store';

export function HintToast() {
  const hint = useSudokuStore((s) => s.currentVisualHint);
  const loading = useSudokuStore((s) => s.visualHintLoading);
  const error = useSudokuStore((s) => s.visualHintError);
  const clear = useSudokuStore((s) => s.clearVisualHint);

  if (!hint && !loading && !error) return null;

  return (
    <div data-sudoku-controls className="w-full max-w-[700px] mx-auto">
      <div className="bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-2xl shadow-lg border border-[#4f46e5]/30 overflow-hidden">
        <div className="flex items-start gap-3 px-4 py-3">
          <span className="text-2xl shrink-0 leading-none mt-0.5">🧠</span>
          <div className="flex-1 min-w-0">
            {loading && (
              <div className="text-sm text-black/60 dark:text-white/60 flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse" />
                <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse [animation-delay:150ms]" />
                <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse [animation-delay:300ms]" />
                AI Coach думает…
              </div>
            )}
            {!loading && error && (
              <>
                <div className="text-xs font-semibold text-red-600 dark:text-red-300 mb-0.5">⚠️ AI Coach сейчас недоступен</div>
                <div className="text-xs text-black/60 dark:text-white/60">{error}</div>
              </>
            )}
            {!loading && !error && hint && (
              <div className="text-sm leading-relaxed whitespace-pre-wrap">{hint.text}</div>
            )}
          </div>
          <button
            type="button"
            onClick={clear}
            aria-label="Закрыть"
            className="shrink-0 w-7 h-7 inline-flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-lg leading-none"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
