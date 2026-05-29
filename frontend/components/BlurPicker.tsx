const PRESETS = [10, 30, 50];

type Props = { value: number; onChange: (pct: number) => void; large?: boolean };

export function BlurPicker({ value, onChange, large }: Props) {
  const btn = large
    ? 'px-4 py-3 rounded-xl text-base min-h-[48px]'
    : 'px-2 py-0.5 rounded-md text-[10px]';

  return (
    <div className={`px-3 space-y-1.5 ${large ? 'py-2' : 'py-1.5'}`}>
      <div className="flex gap-1.5">
        {PRESETS.map((pct) => (
          <button
            key={pct}
            type="button"
            onClick={() => onChange(pct)}
            className={`${btn} font-semibold transition ${
              value === pct
                ? 'bg-[#4f46e5] text-white'
                : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20'
            }`}
          >
            {pct}%
          </button>
        ))}
      </div>
    </div>
  );
}
