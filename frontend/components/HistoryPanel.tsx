import { useState } from 'react';
import { getLeaderboard } from '../lib/storage';
import { useAuthStore } from '../lib/authStore';
import { fmt } from '../lib/formatters';
import { DIFF_LABELS } from '../lib/constants';

export function HistoryPanel() {
  const [expanded, setExpanded] = useState(false);
  const user = useAuthStore((s) => s.user);

  const serverHistory = user?.progress.history ?? [];
  const localHistory = getLeaderboard();
  const entries =
    serverHistory.length > 0
      ? serverHistory.map((e) => ({
          date: e.date,
          seconds: e.seconds,
          mistakes: e.mistakes,
          difficulty: e.difficulty,
          mode: e.mode,
        }))
      : localHistory.map((e) => ({
          date: e.date,
          seconds: e.seconds,
          mistakes: e.mistakes,
          difficulty: e.difficulty ?? '',
          mode: e.mode ?? '',
        }));

  const sorted = [...entries].sort((a, b) => (a.date < b.date ? 1 : -1));
  const shown = expanded ? sorted : sorted.slice(0, 8);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-sm">📜 История партий</h3>
          <p className="text-[11px] text-black/50 dark:text-white/50 mt-0.5">
            {user ? 'Синхронизировано с сервером' : 'Локально (войдите для синка между устройствами)'}
          </p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-black/50 dark:text-white/50 py-6 text-center bg-black/[0.02] dark:bg-white/[0.02] rounded-xl">
          Завершите первую партию — здесь появится история.
        </p>
      ) : (
        <>
          <div className="space-y-1">
            {shown.map((e, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-2 text-xs rounded-lg px-2.5 py-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-[10px] text-black/40 dark:text-white/40 font-mono shrink-0">
                    {e.date}
                  </span>
                  <span className="truncate">
                    {DIFF_LABELS[e.difficulty as keyof typeof DIFF_LABELS] ?? e.difficulty ?? '—'}
                  </span>
                  {e.mode && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-full shrink-0 ${
                        e.mode === 'daily'
                          ? 'bg-[#4f46e5]/10 text-[#4f46e5] dark:bg-[#4f46e5]/20 dark:text-[#a5b4fc]'
                          : 'bg-black/5 dark:bg-white/10'
                      }`}
                    >
                      {e.mode === 'daily' ? 'Daily' : 'Random'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {e.mistakes > 0 && (
                    <span className="text-[10px] text-black/40 dark:text-white/40">
                      {e.mistakes}❌
                    </span>
                  )}
                  <span className="font-mono font-semibold">{fmt(e.seconds)}</span>
                </div>
              </div>
            ))}
          </div>

          {sorted.length > 8 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="w-full text-xs py-2 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-[#4f46e5] dark:text-[#a5b4fc] font-semibold"
            >
              {expanded ? 'Свернуть' : `Показать все (${sorted.length})`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
