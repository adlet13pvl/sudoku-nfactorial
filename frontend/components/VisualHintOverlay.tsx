// Анимированная подсветка совета AI прямо на доске.
// Рендерится поверх клеток как absolute-overlay внутри Board container.
//
// Стадии анимации (каждая ~900 мс):
//   step 0 — пульсирует focus клетка
//   step 1 — добавляется подсветка строки
//   step 2 — добавляется подсветка столбца
//   step 3 — добавляется подсветка квадрата 3×3
//   step 4 — подсвечиваются blocker-клетки (мешающие)
//   step 5 — финальный пульс на focus с ответом-цифрой

import { useEffect, useState } from 'react';
import { useSudokuStore } from '../store';
import { STEP_DURATION_MS } from '../lib/visualHint';
import { displayCell } from '../lib/skins';

const ROW_COLOR = 'rgba(79, 70, 229, 0.16)'; // фиолетовый
const COL_COLOR = 'rgba(245, 158, 11, 0.18)'; // оранжевый
const BOX_COLOR = 'rgba(16, 185, 129, 0.16)'; // зелёный
const BLOCKER_COLOR = 'rgba(239, 68, 68, 0.22)'; // красный

export function VisualHintOverlay() {
  const hint = useSudokuStore((s) => s.currentVisualHint);
  const skin = useSudokuStore((s) => s.skin);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!hint) {
      setStep(0);
      return;
    }
    setStep(0);
    const stepTimers = [1, 2, 3, 4, 5].map((s) =>
      setTimeout(() => setStep(s), s * STEP_DURATION_MS),
    );
    return () => {
      stepTimers.forEach(clearTimeout);
    };
  }, [hint]);

  if (!hint) return null;

  const cellPct = 100 / 9;

  // Утилитки для абсолютных стилей клеток.
  const cellStyle = (row: number, col: number): React.CSSProperties => ({
    position: 'absolute',
    top: `${row * cellPct}%`,
    left: `${col * cellPct}%`,
    width: `${cellPct}%`,
    height: `${cellPct}%`,
  });

  // Целая строка/столбец = 9 клеток подряд, удобнее одним блоком.
  const rowStyle = (row: number): React.CSSProperties => ({
    position: 'absolute',
    top: `${row * cellPct}%`,
    left: 0,
    width: '100%',
    height: `${cellPct}%`,
  });
  const colStyle = (col: number): React.CSSProperties => ({
    position: 'absolute',
    top: 0,
    left: `${col * cellPct}%`,
    width: `${cellPct}%`,
    height: '100%',
  });
  const boxStyle = (box: number): React.CSSProperties => {
    const br = Math.floor(box / 3) * 3;
    const bc = (box % 3) * 3;
    return {
      position: 'absolute',
      top: `${br * cellPct}%`,
      left: `${bc * cellPct}%`,
      width: `${cellPct * 3}%`,
      height: `${cellPct * 3}%`,
    };
  };

  const fadeIn = 'transition-opacity duration-500';

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl">
      {/* Подсветка строки */}
      {hint.highlightRow >= 0 && (
        <div
          className={fadeIn}
          style={{
            ...rowStyle(hint.highlightRow),
            background: ROW_COLOR,
            opacity: step >= 1 ? 1 : 0,
          }}
        />
      )}

      {/* Подсветка колонки */}
      {hint.highlightCol >= 0 && (
        <div
          className={fadeIn}
          style={{
            ...colStyle(hint.highlightCol),
            background: COL_COLOR,
            opacity: step >= 2 ? 1 : 0,
          }}
        />
      )}

      {/* Подсветка квадрата */}
      {hint.highlightBox >= 0 && (
        <div
          className={fadeIn}
          style={{
            ...boxStyle(hint.highlightBox),
            background: BOX_COLOR,
            opacity: step >= 3 ? 1 : 0,
          }}
        />
      )}

      {/* Blocker-клетки */}
      {hint.blockers.map((b, i) => (
        <div
          key={i}
          className={fadeIn}
          style={{
            ...cellStyle(b.row, b.col),
            background: BLOCKER_COLOR,
            opacity: step >= 4 ? 1 : 0,
          }}
        >
          <div
            className="absolute inset-1 border-2 border-red-500/60 rounded-md flex items-end justify-end p-0.5"
            style={{ opacity: step >= 4 ? 1 : 0 }}
          >
            <span className="text-[9px] font-bold text-red-700 dark:text-red-200 bg-white/80 dark:bg-black/40 px-1 rounded">
              {b.reason}
            </span>
          </div>
        </div>
      ))}

      {/* Главная focus-клетка — обводка + пульсация */}
      {hint.focusRow >= 0 && hint.focusCol >= 0 && (
        <div
          className="transition-all duration-300"
          style={{
            ...cellStyle(hint.focusRow, hint.focusCol),
            opacity: step >= 0 ? 1 : 0,
          }}
        >
          <div
            className={`absolute inset-1 rounded-md border-2 ${
              step >= 5 ? 'border-emerald-500 animate-pulse' : 'border-[#4f46e5]'
            } bg-white/30 dark:bg-white/10`}
          />
          {/* Финальный ответ — скрываем для режима direction */}
          {step >= 5 && hint.answerValue > 0 && !hint.hideAnswer && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl md:text-3xl font-bold text-emerald-600 dark:text-emerald-400 drop-shadow animate-bounce">
                {displayCell(hint.answerValue, hint.skin ?? skin)}
              </span>
            </div>
          )}
          {step >= 5 && hint.hideAnswer && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl md:text-3xl font-bold text-[#4f46e5] drop-shadow animate-pulse">?</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
