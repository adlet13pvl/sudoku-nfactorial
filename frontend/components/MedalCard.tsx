import type { PraiseLevel } from '../lib/praise';

type Props = {
  p: PraiseLevel;
  earned: boolean;
  pulsing?: boolean;
};

// Единая карточка медали — используется и в десктопной MedalsPanel, и в мобильном StreakSheet.
export function MedalCard({ p, earned, pulsing }: Props) {
  return (
    <div
      className={`relative rounded-xl px-1 py-1.5 text-center transition ${
        earned
          ? 'bg-gradient-to-br from-[#4f46e5]/15 via-[#6366f1]/10 to-[#7c3aed]/15 border border-[#4f46e5]/30'
          : 'bg-black/[0.03] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 opacity-60'
      } ${pulsing ? 'medal-pop' : ''}`}
      title={`${p.text} · ${p.n} ходов`}
    >
      <div className={`text-xl leading-none ${earned ? '' : 'grayscale opacity-50'}`}>{p.emoji}</div>
      <div className={`text-[9px] font-bold mt-0.5 ${earned ? 'text-[#4f46e5] dark:text-[#a5b4fc]' : 'text-black/40 dark:text-white/40'}`}>
        {p.n}
      </div>
      <div className="text-[8px] leading-tight text-black/50 dark:text-white/50 truncate">{p.short}</div>
      {earned && (
        <span className="absolute top-0.5 right-1 text-[8px] font-bold text-[#4f46e5] dark:text-[#a5b4fc]">✓</span>
      )}
    </div>
  );
}
