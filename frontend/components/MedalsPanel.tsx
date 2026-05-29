// Вертикальная колонка медалей справа от доски (десктоп).
// Показывает все пороги серии: уже достигнутые подсвечены, остальные — приглушённые.
// При появлении новой медали — кратко анимируется.

import { useEffect, useRef, useState } from 'react';
import { useSudokuStore } from '../store';
import { MedalCard } from './MedalCard';

export function MedalsPanel() {
  const medals = useSudokuStore((s) => s.medals);
  const streak = useSudokuStore((s) => s.streak);
  const bestStreak = useSudokuStore((s) => s.bestStreak);
  const praiseTable = useSudokuStore((s) => s.praiseTable);
  const [pulseN, setPulseN] = useState<number | null>(null);
  const lastLenRef = useRef(0);

  useEffect(() => {
    if (medals.length > lastLenRef.current) {
      const newest = medals[medals.length - 1];
      setPulseN(newest);
      const t = window.setTimeout(() => setPulseN(null), 1400);
      return () => window.clearTimeout(t);
    }
    lastLenRef.current = medals.length;
  }, [medals]);

  return (
    <aside className="hidden lg:flex w-[88px] shrink-0 flex-col bg-white dark:bg-white/[0.04] rounded-2xl border border-black/5 dark:border-white/10">
      <div className="px-2 py-2 border-b border-black/5 dark:border-white/10 text-center">
        <div className="text-[9px] uppercase tracking-wider font-bold text-black/50 dark:text-white/50">Серия</div>
        <div className="mt-0.5 font-bold text-base">
          <span className={streak > 0 ? 'text-orange-500' : 'text-black/30 dark:text-white/30'}>🔥 {streak}</span>
        </div>
        {bestStreak > 0 && (
          <div className="text-[9px] text-black/40 dark:text-white/40 mt-0.5">лучшая: {bestStreak}</div>
        )}
      </div>
      {/* Инфо-карточка с правилами — вынесена ИЗ scrollable, чтобы тултип
          не клипался по overflow. Тот же размер что у медалей. */}
      <div className="px-1.5 pt-2 pb-1">
        <div className="relative group rounded-xl px-1 py-1.5 text-center bg-black/[0.04] dark:bg-white/[0.04] border border-dashed border-black/15 dark:border-white/15 cursor-help">
          <div className="text-xl leading-none">ⓘ</div>
          <div className="text-[8px] leading-tight text-black/40 dark:text-white/40 truncate mt-0.5">правила</div>

          {/* Панель с объяснением — слева, привязана к верху карточки (top:0),
              чтобы не уезжала за пределы экрана. */}
          <div className="hidden group-hover:block absolute right-full top-0 mr-3 w-64 z-50 bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-xl shadow-2xl border border-black/10 dark:border-white/10 p-3 text-left">
            <div className="text-xs font-bold mb-1.5">Как считается серия 🔥</div>
            <ul className="text-[11px] leading-relaxed text-black/70 dark:text-white/70 space-y-1.5">
              <li>✓ твой ход без помощи — <b>+1</b></li>
              <li>✗ любая ошибка — серия <b>обнуляется</b></li>
              <li>· кнопка «Подсказка» — <b>не растит</b> серию</li>
              <li>· «Поставить N» из ленты AI — <b>не растит</b></li>
              <li>· AI назвал конкретную цифру в клетке — клетка <b>помечается</b>: даже если ты её сотрёшь и набьёшь сам, она не даст +1</li>
              <li>· совет AI без цифры (направление, техника) — твой ход после него <b>засчитывается</b></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-1.5 py-1 space-y-1.5">

        {praiseTable.map((p) => (
          <MedalCard
            key={p.n}
            p={p}
            earned={medals.includes(p.n)}
            pulsing={pulseN === p.n}
          />
        ))}
      </div>
    </aside>
  );
}
