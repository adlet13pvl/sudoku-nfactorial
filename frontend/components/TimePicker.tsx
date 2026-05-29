const PRESETS = [300, 600, 1800]; // 5м 10м 30м

type Props = { value: number; onChange: (sec: number) => void; large?: boolean };

export function TimePicker({ value, onChange, large }: Props) {
  const btn = large
    ? 'px-4 py-3 rounded-xl text-base min-h-[48px]'
    : 'px-2 py-0.5 rounded-md text-[10px]';

  return (
    <div className={`px-3 space-y-1.5 ${large ? 'py-2' : 'py-1.5'}`}>
      <div className="flex gap-1.5">
        {PRESETS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => onChange(sec)}
            className={`${btn} font-semibold transition ${
              value === sec
                ? 'bg-[#4f46e5] text-white'
                : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20'
            }`}
          >
            {sec / 60}м
          </button>
        ))}
      </div>
    </div>
  );
}
