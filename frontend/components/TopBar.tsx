import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MedalCard } from './MedalCard';
import { TimePicker } from './TimePicker';
import { BlurPicker } from './BlurPicker';
import {
  Sparkles,
  Shuffle,
  RotateCw,
  Trophy,
  ScrollText,
  Brain,
  Moon,
  Sun,
  Crown,
  X,
  Menu,
  ChevronDown,
} from 'lucide-react';
import { useSudokuStore } from '../store';
import { useAuthStore } from '../lib/authStore';
import type { Difficulty } from '../lib/sudoku';
import { getProfile, setProfile } from '../lib/storage';
import type { Theme } from '../lib/theme';
import { ConfirmModal } from './ConfirmModal';
import { DIFF_LABELS, GAME_MODES, activeModeKey, applyGameMode } from '../lib/constants';
import { useClickOutside } from '../lib/useClickOutside';

type Props = {
  onUpgrade: () => void;
  onAuth: () => void;
  onOpenTop: () => void;
  onOpenHistory: () => void;
  theme: Theme;
  onToggleTheme: () => void;
};

export function TopBar(props: Props) {
  const { onUpgrade, onAuth, onOpenTop, onOpenHistory, theme, onToggleTheme } = props;

  const newGame = useSudokuStore((s) => s.newGame);
  const reset = useSudokuStore((s) => s.reset);
  const difficulty = useSudokuStore((s) => s.difficulty);
  const seedKind = useSudokuStore((s) => s.seedKind);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [openMenu, setOpenMenu] = useState<null | 'new' | 'profile'>(null);
  const [showReset, setShowReset] = useState(false);
  const [showMobile, setShowMobile] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpenMenu(null));

  const initialProfile = user ? { name: user.name, city: user.city } : getProfile();
  const [name, setName] = useState(initialProfile.name);
  const [city, setCity] = useState(initialProfile.city);
  useEffect(() => {
    if (user) {
      setName(user.name);
      setCity(user.city);
    }
  }, [user]);

  const displayName = user ? user.name : getProfile().name;

  // На lg+ TopBar становится минимальным — основной UI ушёл в SidePanel.
  return (
    <div data-sudoku-topbar className="sticky top-0 z-30 backdrop-blur-lg bg-white/80 dark:bg-[#0e0e1a]/80 border-b border-black/5 dark:border-white/10 lg:hidden">
      <div className="mx-auto max-w-6xl px-3 md:px-6 h-16 md:h-14 flex items-center justify-between gap-2">
        {/* Mobile: hamburger LEFT */}
        <button
          type="button"
          onClick={() => setShowMobile(true)}
          className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-xl bg-black/5 dark:bg-white/10 shrink-0"
          aria-label="Меню"
        >
          <Menu className="w-5 h-5" strokeWidth={2} />
        </button>

        {/* Mobile: stats center */}
        <MobileStats />

        {/* Mobile: reset right */}
        <button
          type="button"
          onClick={() => setShowReset(true)}
          className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-xl bg-black/5 dark:bg-white/10 shrink-0"
          aria-label="Начать заново"
          title="Начать заново"
        >
          <RotateCw className="w-5 h-5" strokeWidth={2} />
        </button>

        {/* Logo (планшеты только) */}
        <a href="/sudoku" className="hidden md:flex items-center gap-2 font-bold tracking-tight shrink-0">
          <span className="hidden md:block text-base">☀️ Morning Sudoku</span>
        </a>

        {/* Center: difficulty (md tablet) — на десктопе TopBar скрыт через lg:hidden, здесь не нужно */}
        <div className="hidden md:flex items-center gap-1.5 flex-1 justify-center" ref={ref}>
          <button
            type="button"
            onClick={() => newGame(difficulty, true)}
            className={`px-3 h-8 inline-flex items-center rounded-full text-xs font-semibold transition ${
              seedKind === 'daily'
                ? 'bg-[#4f46e5] text-white'
                : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20'
            }`}
          >
            ✨ Daily
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((v) => (v === 'new' ? null : 'new'))}
              className="px-3 h-8 inline-flex items-center gap-1 rounded-full text-xs font-semibold bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20"
            >
              {DIFF_LABELS[difficulty]}
              <span className="opacity-50">▾</span>
            </button>
            {openMenu === 'new' && (
              <div className="absolute top-10 left-1/2 -translate-x-1/2 bg-white dark:bg-[#1a1a2e] border border-black/10 dark:border-white/10 rounded-xl shadow-xl p-1 min-w-[200px] z-40">
                <button
                  type="button"
                  onClick={() => { newGame(difficulty, true); setOpenMenu(null); }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-between"
                >
                  <span>✨ Daily Challenge</span>
                  <span className="text-[10px] text-black/40 dark:text-white/40">сегодня</span>
                </button>
                <div className="my-1 h-px bg-black/5 dark:bg-white/10" />
                <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-black/40 dark:text-white/40">
                  Случайная партия
                </div>
                {(['easy', 'medium', 'hard', 'expert'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => { newGame(d, false); setOpenMenu(null); }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
                      d === difficulty ? 'font-semibold' : ''
                    }`}
                  >
                    {DIFF_LABELS[d]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right (desktop) */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowReset(true)}
            className="h-8 px-3 inline-flex items-center gap-1 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-xs font-semibold"
          >
            ⟲ Заново
          </button>
          <IconBtn label="Топ дня" onClick={onOpenTop}>🏆</IconBtn>
          <IconBtn label="История партий" onClick={onOpenHistory}>📜</IconBtn>
          <IconBtn label="Переключить тему" onClick={onToggleTheme}>{theme === 'dark' ? '☀️' : '🌙'}</IconBtn>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((v) => (v === 'profile' ? null : 'profile'))}
                className="h-8 px-2 inline-flex items-center gap-2 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20"
              >
                <span className="w-6 h-6 rounded-full bg-[#4f46e5] text-white text-xs font-bold inline-flex items-center justify-center">
                  {displayName.charAt(0).toUpperCase()}
                </span>
                <span className="hidden lg:block text-xs font-medium pr-1">{displayName}</span>
              </button>
              {openMenu === 'profile' && (
                <ProfileDropdown
                  user={user}
                  name={name}
                  setName={setName}
                  city={city}
                  setCity={setCity}
                  onSave={async () => {
                    const n = name.trim() || user.name;
                    const c = city.trim() || user.city;
                    setProfile({ name: n, city: c });
                    await updateProfile(n, c);
                    setOpenMenu(null);
                  }}
                  onLogout={async () => { await logout(); setOpenMenu(null); }}
                />
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onAuth}
              className="h-8 px-3 inline-flex items-center rounded-full text-xs font-semibold bg-[#1a1a2e] text-white dark:bg-white dark:text-[#1a1a2e] hover:opacity-90"
            >
              Войти
            </button>
          )}

          <button
            type="button"
            onClick={onUpgrade}
            className="h-8 px-3 inline-flex items-center rounded-full text-xs font-semibold bg-gradient-to-r from-[#f59e0b] to-[#ef4444] text-white shadow hover:opacity-90"
          >
            Pro ✨
          </button>
        </div>

      </div>

      {showReset && (
        <ConfirmModal
          title="Начать заново?"
          message="Текущий прогресс этой партии будет потерян. Пазл останется тот же."
          confirmLabel="Начать заново"
          cancelLabel="Отмена"
          destructive
          onConfirm={reset}
          onClose={() => setShowReset(false)}
        />
      )}

      {showMobile && (
        <MobileDrawer
          onClose={() => setShowMobile(false)}
          {...props}
          onResetGame={() => setShowReset(true)}
        />
      )}
    </div>
  );
}

function IconBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-sm"
    >
      {children}
    </button>
  );
}

function ProfileDropdown({
  user,
  name,
  setName,
  city,
  setCity,
  onSave,
  onLogout,
}: {
  user: { email: string };
  name: string;
  setName: (v: string) => void;
  city: string;
  setCity: (v: string) => void;
  onSave: () => void | Promise<void>;
  onLogout: () => void | Promise<void>;
}) {
  return (
    <div className="absolute right-0 top-10 w-72 bg-white dark:bg-[#1a1a2e] border border-black/10 dark:border-white/10 rounded-2xl shadow-xl p-4 space-y-2 z-40">
      <div className="text-xs text-black/40 dark:text-white/40 truncate">{user.email}</div>
      <label className="block text-xs text-black/60 dark:text-white/60">Имя</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-white/5 text-sm"
      />
      <label className="block text-xs text-black/60 dark:text-white/60">Город</label>
      <input
        value={city}
        onChange={(e) => setCity(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-white/5 text-sm"
      />
      <button
        type="button"
        onClick={onSave}
        className="w-full py-2 rounded-lg bg-[#4f46e5] text-white text-sm font-semibold"
      >
        Сохранить
      </button>
      <button
        type="button"
        onClick={onLogout}
        className="w-full py-2 rounded-lg text-sm text-black/50 dark:text-white/50 hover:bg-black/5 dark:hover:bg-white/5"
      >
        Выйти
      </button>
    </div>
  );
}

// Полноразмерный sidebar справа для мобилы — все функции TopBar собраны вместе.
function MobileDrawer({
  onClose,
  onUpgrade,
  onAuth,
  onOpenTop,
  onOpenHistory,
  theme,
  onToggleTheme,
  onResetGame,
}: Props & { onClose: () => void; onResetGame: () => void }) {
  const newGame = useSudokuStore((s) => s.newGame);
  const difficulty = useSudokuStore((s) => s.difficulty);
  const seedKind = useSudokuStore((s) => s.seedKind);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex" onClick={onClose}>
      <div
        className="w-72 max-w-[85vw] bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white shadow-2xl h-full overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
          <div className="font-bold flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-500" strokeWidth={2} />
            <span>Morning Sudoku</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

        {/* User + Pro at top */}
        <div className="px-5 py-4 border-b border-black/5 dark:border-white/10 space-y-3">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-[#4f46e5] text-white text-base font-bold inline-flex items-center justify-center">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold truncate">{user.name}</div>
                <div className="text-[11px] text-black/50 dark:text-white/50 truncate">{user.email}</div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => { onAuth(); onClose(); }}
              className="w-full h-11 rounded-xl bg-[#1a1a2e] text-white dark:bg-white dark:text-[#1a1a2e] font-semibold text-sm"
            >
              Войти
            </button>
          )}
          <button
            type="button"
            onClick={() => { onUpgrade(); onClose(); }}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#ef4444] text-white font-semibold text-sm shadow inline-flex items-center justify-center gap-2"
          >
            <Crown className="w-4 h-4" strokeWidth={2} />
            Upgrade to Pro
          </button>
        </div>

        {/* Game controls */}
        <div className="px-3 py-2 space-y-1">
          <SectionLabel>Партия</SectionLabel>
          <DrawerBtn
            icon={<Sparkles className="w-5 h-5" strokeWidth={2} />}
            label="Daily Challenge"
            hint={seedKind === 'daily' ? 'сейчас активен' : 'сегодняшний пазл'}
            onClick={() => { newGame(difficulty, true); onClose(); }}
            active={seedKind === 'daily'}
          />
          <DifficultyOnlyPicker
            value={difficulty}
            onPick={(d) => { newGame(d, false); onClose(); }}
          />
        </div>

        <div className="px-3 py-2 border-t border-black/5 dark:border-white/10">
          <MobileModePicker />
        </div>

        <div className="px-3 py-2 space-y-1 border-t border-black/5 dark:border-white/10">
          <SectionLabel>Сообщество</SectionLabel>
          <DrawerBtn icon={<Trophy className="w-5 h-5" strokeWidth={2} />} label="Топ дня" onClick={() => { onOpenTop(); onClose(); }} />
          <DrawerBtn icon={<ScrollText className="w-5 h-5" strokeWidth={2} />} label="История моих партий" onClick={() => { onOpenHistory(); onClose(); }} />
        </div>

        <div className="px-3 py-2 space-y-1 border-t border-black/5 dark:border-white/10">
          <SectionLabel>Настройки</SectionLabel>
          <DrawerBtn
            icon={theme === 'dark' ? <Sun className="w-5 h-5" strokeWidth={2} /> : <Moon className="w-5 h-5" strokeWidth={2} />}
            label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            onClick={onToggleTheme}
          />
        </div>

        {user && (
          <div className="px-3 py-3 border-t border-black/5 dark:border-white/10 mt-auto">
            <button
              type="button"
              onClick={async () => { await logout(); onClose(); }}
              className="w-full h-11 rounded-xl text-sm text-black/60 dark:text-white/60 hover:bg-black/5 dark:hover:bg-white/5"
            >
              Выйти
            </button>
          </div>
        )}
      </div>
      <div className="flex-1 bg-black/50 backdrop-blur-sm" />
    </div>,
    document.body,
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-2 pt-2 pb-1 text-[10px] uppercase tracking-wider text-black/40 dark:text-white/40 font-semibold">
      {children}
    </div>
  );
}

function DifficultyOnlyPicker({
  value,
  onPick,
}: {
  value: Difficulty;
  onPick: (d: Difficulty) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-3 transition hover:bg-black/5 dark:hover:bg-white/10"
      >
        <span className="w-9 h-9 inline-flex items-center justify-center rounded-xl shrink-0 bg-black/5 dark:bg-white/10">
          <Shuffle className="w-5 h-5" strokeWidth={2} />
        </span>
        <span className="flex-1 truncate">Сложность · {DIFF_LABELS[value]}</span>
        <ChevronDown className={`w-4 h-4 opacity-50 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 z-10 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1a1a2e] shadow-2xl overflow-hidden">
          {(['easy', 'medium', 'hard', 'expert'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => { setOpen(false); onPick(d); }}
              className={`w-full text-left px-4 py-3 text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
                d === value ? 'font-semibold text-[#4f46e5] dark:text-[#a5b4fc] bg-[#4f46e5]/5' : ''
              }`}
            >
              {DIFF_LABELS[d]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MobileModePicker() {
  const skin = useSudokuStore((s) => s.skin);
  const setSkin = useSudokuStore((s) => s.setSkin);
  const gameMode = useSudokuStore((s) => s.gameMode);
  const setGameMode = useSudokuStore((s) => s.setGameMode);
  const mineTimeLimit = useSudokuStore((s) => s.mineTimeLimit);
  const setMineTimeLimit = useSudokuStore((s) => s.setMineTimeLimit);
  const memoryBlurPct = useSudokuStore((s) => s.memoryBlurPct);
  const setMemoryBlurPct = useSudokuStore((s) => s.setMemoryBlurPct);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);

  const activeKey = activeModeKey(skin, gameMode);
  const activeLabel = GAME_MODES.find((m) => m.key === activeKey)?.label ?? 'Обычный';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-3 transition hover:bg-black/5 dark:hover:bg-white/10"
      >
        <span className="w-9 h-9 inline-flex items-center justify-center rounded-xl shrink-0 bg-black/5 dark:bg-white/10">
          <Brain className="w-5 h-5" strokeWidth={2} />
        </span>
        <span className="flex-1 truncate">Режим · {activeLabel}</span>
        <ChevronDown className={`w-4 h-4 opacity-50 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 z-10 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1a1a2e] shadow-2xl overflow-hidden">
          {GAME_MODES.map((m) => {
            const active = activeKey === m.key;
            return (
              <div key={m.key}>
                <button
                  type="button"
                  onClick={() => applyGameMode(m.key, setSkin, setGameMode)}
                  className={`w-full text-left px-4 py-3 text-sm flex items-center justify-between transition hover:bg-black/5 dark:hover:bg-white/10 ${
                    active ? 'bg-[#4f46e5]/10 text-[#4f46e5] dark:text-[#a5b4fc] font-semibold' : ''
                  }`}
                >
                  <span>
                    {m.label}
                    {'hint' in m && m.hint && <span className="ml-1 text-[11px] opacity-55 font-normal">· {m.hint}</span>}
                  </span>
                  {active && <span className="w-2 h-2 rounded-full bg-[#4f46e5] flex-shrink-0" />}
                </button>
                {active && m.key === 'memory' && (
                  <div className="border-t border-black/5 dark:border-white/10 px-1 py-1">
                    <BlurPicker value={memoryBlurPct} onChange={setMemoryBlurPct} large />
                  </div>
                )}
                {active && m.key === 'minesweeper' && (
                  <div className="border-t border-black/5 dark:border-white/10 px-1 py-1">
                    <TimePicker value={mineTimeLimit} onChange={setMineTimeLimit} large />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DrawerBtn({
  icon,
  label,
  hint,
  onClick,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-3 transition ${
        active
          ? 'bg-[#4f46e5]/10 text-[#4f46e5] dark:text-[#a5b4fc] font-semibold'
          : 'hover:bg-black/5 dark:hover:bg-white/10'
      }`}
    >
      <span className={`w-9 h-9 inline-flex items-center justify-center rounded-xl shrink-0 ${active ? 'bg-[#4f46e5]/15' : 'bg-black/5 dark:bg-white/10'}`}>
        {icon}
      </span>
      <span className="flex-1 truncate">{label}</span>
      {hint && <span className="text-[10px] text-black/40 dark:text-white/40">{hint}</span>}
    </button>
  );
}

function MobileStats() {
  const elapsed = useSudokuStore((s) => s.elapsedSec);
  const mistakes = useSudokuStore((s) => s.mistakes);
  const streak = useSudokuStore((s) => s.streak);
  const status = useSudokuStore((s) => s.status);
  const pause = useSudokuStore((s) => s.pause);
  const resume = useSudokuStore((s) => s.resume);
  const gameMode = useSudokuStore((s) => s.gameMode);
  const mineTimeLimit = useSudokuStore((s) => s.mineTimeLimit);
  const paused = status === 'paused';
  const [showStreak, setShowStreak] = useState(false);

  const displaySec = gameMode === 'minesweeper' ? Math.max(0, mineTimeLimit - elapsed) : elapsed;
  const m = Math.floor(displaySec / 60);
  const s = displaySec % 60;
  const time = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const mineWarning = gameMode === 'minesweeper' && displaySec < 60;

  const streakStyle =
    streak >= 10 ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white' :
    streak >= 5  ? 'bg-orange-500/15 text-orange-600 dark:text-orange-300' :
    streak >= 3  ? 'bg-[#4f46e5]/10 text-[#4f46e5] dark:text-[#a5b4fc]' :
    'bg-black/5 dark:bg-white/10 text-black/50 dark:text-white/50';

  return (
    <div className="md:hidden flex items-center gap-1.5 flex-1 justify-center">
      <span className={`h-11 px-2.5 inline-flex items-center gap-0.5 rounded-xl text-xs font-bold ${
        mistakes > 0 ? 'bg-red-500/10 text-red-600 dark:text-red-300' : 'bg-black/5 dark:bg-white/10'
      }`}>
        ❌ {mistakes}
      </span>
      <button
        type="button"
        onClick={() => setShowStreak(true)}
        className={`h-11 px-2.5 inline-flex items-center gap-0.5 rounded-xl text-xs font-bold transition active:scale-95 ${streakStyle}`}
        aria-label="Серия безошибочных ходов"
      >
        🔥 {streak}
      </button>
      {showStreak && <StreakSheet onClose={() => setShowStreak(false)} />}
      <button
        type="button"
        onClick={() => (paused ? resume() : pause())}
        className={`h-11 px-3 inline-flex items-center gap-1 rounded-xl text-xs font-bold font-mono ${
          mineWarning
            ? 'bg-red-500/10 text-red-600 dark:text-red-400 animate-pulse'
            : paused
              ? 'bg-[#4f46e5] text-white'
              : 'bg-black/5 dark:bg-white/10'
        }`}
      >
        <span>{paused ? '▶' : gameMode === 'minesweeper' ? '⏱' : '⏸'}</span>
        <span>{time}</span>
      </button>
    </div>
  );
}

// Мобильный bottom-sheet со списком медалей за серию. Открывается по тапу на чип 🔥.
function StreakSheet({ onClose }: { onClose: () => void }) {
  const streak = useSudokuStore((s) => s.streak);
  const bestStreak = useSudokuStore((s) => s.bestStreak);
  const medals = useSudokuStore((s) => s.medals);
  const praiseTable = useSudokuStore((s) => s.praiseTable);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      data-sudoku-controls
      className="fixed inset-0 z-[80] flex items-end bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-t-3xl max-h-[85vh] flex flex-col shadow-2xl pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 flex items-center justify-between border-b border-black/5 dark:border-white/10">
          <h3 className="font-bold text-base">🔥 Серия безошибочных ходов</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 py-3 border-b border-black/5 dark:border-white/10 flex items-center justify-around">
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-500">{streak}</div>
            <div className="text-[10px] uppercase tracking-wider text-black/50 dark:text-white/50">сейчас</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-[#4f46e5] dark:text-[#a5b4fc]">{bestStreak}</div>
            <div className="text-[10px] uppercase tracking-wider text-black/50 dark:text-white/50">лучшая</div>
          </div>
        </div>
        <div className="px-4 py-3 text-[12px] leading-relaxed text-black/60 dark:text-white/60 border-b border-black/5 dark:border-white/10">
          <div className="font-bold mb-1 text-black/80 dark:text-white/80">Как считается серия</div>
          <ul className="space-y-1">
            <li>✓ твой ход без помощи — <b>+1</b></li>
            <li>✗ любая ошибка — серия <b>обнуляется</b></li>
            <li>· кнопка «Подсказка» и «Поставить N» из ленты AI — <b>не растят</b></li>
            <li>· если AI назвал цифру в клетке — клетка <b>помечается</b>, даже сотрёшь и набьёшь сам — не даст +1</li>
            <li>· совет AI без цифры (направление, техника) — твой ход после него <b>засчитывается</b></li>
          </ul>
        </div>
        <div className="overflow-y-auto px-3 py-3">
          <div className="grid grid-cols-4 gap-2">
            {praiseTable.map((p) => (
              <MedalCard key={p.n} p={p} earned={medals.includes(p.n)} />
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
