import { useState } from 'react';
import { useAuthStore } from '../lib/authStore';

export function AuthModal({ onClose }: { onClose: () => void }) {
  const register = useAuthStore((s) => s.register);
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const setError = useAuthStore((s) => s.setError);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('Алматы');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, name.trim(), city.trim());
      }
      onClose();
    } catch {
      // ошибку отрисует error из стора
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-3xl max-w-sm w-full p-6 md:p-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
              mode === 'login'
                ? 'bg-[#4f46e5] text-white'
                : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
              mode === 'register'
                ? 'bg-[#4f46e5] text-white'
                : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="player@example.com"
            required
          />
          <Field
            label="Пароль"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="минимум 6 символов"
            required
            minLength={6}
          />
          {mode === 'register' && (
            <>
              <Field label="Имя" value={name} onChange={setName} placeholder="Адлет" />
              <div>
                <span className="block text-xs text-black/60 dark:text-white/60 mb-1">Город</span>
                <div className="flex gap-2">
                  {(['Алматы', 'Worldwide'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCity(opt)}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                        city === opt
                          ? 'bg-[#4f46e5] text-white'
                          : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20'
                      }`}
                    >
                      {opt === 'Worldwide' ? '🌍 Worldwide' : opt}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="text-xs bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 rounded-lg p-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#4f46e5] text-white font-semibold disabled:opacity-60"
          >
            {loading ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-3 py-2 text-sm text-black/50 dark:text-white/50 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg"
        >
          Закрыть
        </button>

        <p className="text-[10px] text-center text-black/40 dark:text-white/40 mt-3 leading-relaxed">
          Free-аккаунт: email + пароль. Прогресс синхронизируется между устройствами.
          Pro добавит восстановление пароля и 2FA.
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required,
  minLength,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <label className="block">
      <span className="block text-xs text-black/60 dark:text-white/60 mb-1">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        className="w-full px-3 py-2 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-white/5 text-sm focus:outline-none focus:border-[#4f46e5]"
      />
    </label>
  );
}
