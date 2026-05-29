// Мобильная нижняя панель действий в стиле Speca.
// 5 элементов: [Отменить][Заметки] [🧠 AI FAB] [Проверить][Подсказка]

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useSudokuStore } from '../store';
import { Undo2, Pencil, Eraser, Lightbulb, X } from 'lucide-react';
import type { HintMode } from '../lib/visualHint';
import { AI_HINT_MODES } from '../lib/constants';

export function MobileBottomNav() {
  const undo = useSudokuStore((s) => s.undo);
  const erase = useSudokuStore((s) => s.erase);
  const togglePencil = useSudokuStore((s) => s.togglePencil);
  const pencil = useSudokuStore((s) => s.pencil);
  const selected = useSudokuStore((s) => s.selected);
  const puzzle = useSudokuStore((s) => s.puzzle);
  const board = useSudokuStore((s) => s.board);
  const hint = useSudokuStore((s) => s.hint);
  const askVisualHint = useSudokuStore((s) => s.askVisualHint);
  const visualLoading = useSudokuStore((s) => s.visualHintLoading);

  const [showAI, setShowAI] = useState(false);

  function canRun(mode: HintMode): { ok: boolean; reason?: string } {
    const m = AI_HINT_MODES.find((x) => x.key === mode);
    if (visualLoading) return { ok: false, reason: 'AI думает…' };
    if (m?.needsCell) {
      if (selected < 0) return { ok: false, reason: 'выбери пустую клетку' };
      if (puzzle[selected] !== 0) return { ok: false, reason: 'эту клетку нельзя менять' };
      if (board[selected] !== 0) return { ok: false, reason: 'клетка уже заполнена' };
    }
    return { ok: true };
  }

  return (
    <>
      <div data-sudoku-controls className="fixed left-0 right-0 bottom-0 z-30 bg-white/95 dark:bg-[#0e0e1a]/95 backdrop-blur-lg border-t border-black/5 dark:border-white/10 pb-[env(safe-area-inset-bottom)]">
        <div className="relative grid grid-cols-5 items-center gap-1 px-2 pt-2 pb-1.5">
          <NavBtn label="Отменить" onClick={undo}>
            <Undo2 className="w-5 h-5" strokeWidth={2} />
          </NavBtn>
          <NavBtn label="Заметки" onClick={togglePencil} active={pencil}>
            <Pencil className="w-5 h-5" strokeWidth={2} />
          </NavBtn>

          <button
            type="button"
            onClick={() => setShowAI(true)}
            disabled={visualLoading}
            className="relative -mt-6 mx-auto w-14 h-14 inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#7c3aed] text-white shadow-2xl shadow-[#4f46e5]/40 ai-glow disabled:opacity-60"
            aria-label="AI Coach"
          >
            <span className="text-2xl">🧠</span>
            {visualLoading && (
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                <span className="w-1 h-1 rounded-full bg-white animate-pulse" />
                <span className="w-1 h-1 rounded-full bg-white animate-pulse [animation-delay:150ms]" />
                <span className="w-1 h-1 rounded-full bg-white animate-pulse [animation-delay:300ms]" />
              </div>
            )}
          </button>

          <NavBtn label="Стереть" onClick={erase}>
            <Eraser className="w-5 h-5" strokeWidth={2} />
          </NavBtn>
          <NavBtn label="Подсказка" onClick={hint}>
            <Lightbulb className="w-5 h-5" strokeWidth={2} />
          </NavBtn>
        </div>
      </div>

      {showAI && (
        <BottomSheet title="AI Coach · выбери режим" onClose={() => setShowAI(false)}>
          {AI_HINT_MODES.map((m) => {
            const status = canRun(m.key);
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  if (!status.ok) return;
                  askVisualHint(m.key);
                  setShowAI(false);
                }}
                disabled={!status.ok}
                className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 transition ${
                  status.ok ? 'hover:bg-black/5 dark:hover:bg-white/10' : 'opacity-50 cursor-not-allowed'
                }`}
              >
                <span className="text-2xl shrink-0 w-8 text-center">{m.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium leading-tight">{m.label}</div>
                  {!status.ok && status.reason && (
                    <div className="text-[11px] text-black/50 dark:text-white/50 leading-tight mt-0.5">{status.reason}</div>
                  )}
                </div>
              </button>
            );
          })}
        </BottomSheet>
      )}
    </>
  );
}

function NavBtn({
  children,
  label,
  onClick,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition active:scale-95 ${
        active ? 'text-[#4f46e5]' : 'text-black/70 dark:text-white/70'
      }`}
    >
      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${active ? 'bg-[#4f46e5]/10' : ''}`}>
        {children}
      </span>
      <span className="text-[10px] leading-none">{label}</span>
    </button>
  );
}

function BottomSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      data-sudoku-controls
      className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-t-3xl max-h-[90vh] flex flex-col shadow-2xl pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 flex items-center justify-between border-b border-black/5 dark:border-white/10">
          <h3 className="font-bold text-base">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-2 py-2">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
