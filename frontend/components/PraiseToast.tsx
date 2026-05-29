// Всплывающий тост при достижении нового порога серии безошибочных ходов.
// Слушает medals в сторе: при появлении новой медали показывает похвалу на ~2 сек.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSudokuStore } from '../store';
import { getPraise, type PraiseLevel } from '../lib/praise';

export function PraiseToast() {
  const medals = useSudokuStore((s) => s.medals);
  const praiseTable = useSudokuStore((s) => s.praiseTable);
  const [current, setCurrent] = useState<PraiseLevel | null>(null);
  const lastSeenLenRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (medals.length > lastSeenLenRef.current) {
      const newest = medals[medals.length - 1];
      const praise = getPraise(newest, praiseTable);
      if (praise) {
        setCurrent(praise);
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => setCurrent(null), 2200);
      }
    }
    lastSeenLenRef.current = medals.length;
  }, [medals, praiseTable]);

  if (typeof document === 'undefined' || !current) return null;

  return createPortal(
    <div className="fixed left-1/2 top-20 -translate-x-1/2 z-[200] pointer-events-none">
      <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#4f46e5] via-[#6366f1] to-[#7c3aed] text-white font-semibold text-sm shadow-2xl flex items-center gap-2 praise-pop">
        <span className="text-xl leading-none">{current.emoji}</span>
        <span>{current.text}</span>
        <span className="text-[10px] opacity-80 font-mono">×{current.n}</span>
      </div>
    </div>,
    document.body,
  );
}
