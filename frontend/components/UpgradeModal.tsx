import { isPro, setPro } from '../lib/storage';

const FEATURES = [
  '☁️ Облачная синхронизация и онлайн-лидерборд',
  '🎨 Кастомные скины досок и темы',
  '📊 Расширенная статистика и графики прогресса',
  '🏆 Турниры и недельные челленджи',
  '🧠 Безлимитный AI Coach c персональным планом тренировок',
  '🚫 Без рекламы (когда появится)',
];

export function UpgradeModal({ onClose }: { onClose: () => void }) {
  const pro = isPro();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-3xl max-w-md w-full p-6 md:p-8 space-y-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="text-center space-y-1">
          <div className="text-4xl">✨</div>
          <h2 className="text-2xl font-bold">Sudoku Pro</h2>
          <p className="text-sm text-black/60 dark:text-white/60">Для тех, кто хочет тренировать мозг серьёзно</p>
        </div>

        <div className="bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white rounded-2xl p-4 text-center">
          <div className="text-xs uppercase tracking-widest opacity-80">Pro</div>
          <div className="text-3xl font-bold mt-1">990 ₸ <span className="text-base font-normal opacity-70">/ мес</span></div>
          <div className="text-xs opacity-70 mt-1">или 7 990 ₸ навсегда</div>
        </div>

        <ul className="space-y-2 text-sm">
          {FEATURES.map((f, i) => (
            <li key={i} className="flex items-start gap-2">
              <span>{f}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-2">
          {pro ? (
            <div className="text-center text-sm text-emerald-600 font-semibold">
              ✓ У вас уже есть Pro (демо-режим)
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPro(true);
                alert('Демо: Pro активирован локально. В реальном приложении тут Stripe Checkout.');
                onClose();
              }}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#ef4444] text-white font-semibold shadow"
            >
              Активировать Pro (демо)
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-sm text-black/60 dark:text-white/60 hover:bg-black/5 dark:hover:bg-white/5"
          >
            Может позже
          </button>
        </div>

        <p className="text-[10px] text-center text-black/40 dark:text-white/40">
          MVP под nFactorial Incubator. Платежи — заглушка для демонстрации бизнес-модели.
        </p>
      </div>
    </div>
  );
}
