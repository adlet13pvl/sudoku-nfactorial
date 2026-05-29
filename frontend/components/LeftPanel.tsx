// LeftPanel — единственная sidebar на десктопе. Содержит ВСЁ управление:
// профиль, статус, инструменты (заметки/проверка), AI Coach hero,
// «Поставь ход», фид помощи (AI ответы + algo ходы), выбор партии, нав, тема, Pro.
//
// На мобиле НЕ рендерится — там TopBar+Toolbar+Numbers.

import { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  Undo2,
  Pencil,
  Check,
  Lightbulb,
  ScrollText,
  Target,
  Moon,
  Sun,
  ChevronDown,
} from 'lucide-react';
import { useSudokuStore } from '../store';
import { useAuthStore } from '../lib/authStore';
import { getStats, getProfile, setProfile } from '../lib/storage';
import type { Board, Difficulty } from '../lib/sudoku';
import type { HintMode } from '../lib/visualHint';
import type { Theme } from '../lib/theme';
import { ConfirmModal } from './ConfirmModal';
import { TimePicker } from './TimePicker';
import { BlurPicker } from './BlurPicker';
import { displayCell } from '../lib/skins';
import { fmtTime, fmtClock } from '../lib/formatters';
import { DIFF_LABELS, GAME_MODES, AI_HINT_MODES, activeModeKey, applyGameMode } from '../lib/constants';
import { useClickOutside } from '../lib/useClickOutside';

type Props = {
  onUpgrade: () => void;
  onAuth: () => void;
  onOpenTop: () => void;
  onOpenHistory: () => void;
  theme: Theme;
  onToggleTheme: () => void;
};

export function LeftPanel({
  onUpgrade,
  onAuth,
  onOpenTop,
  onOpenHistory,
  theme,
  onToggleTheme,
}: Props) {
  const elapsed = useSudokuStore((s) => s.elapsedSec);
  const mistakes = useSudokuStore((s) => s.mistakes);
  const gameModeOuter = useSudokuStore((s) => s.gameMode);
  const mineTimeLimitOuter = useSudokuStore((s) => s.mineTimeLimit);
  const status = useSudokuStore((s) => s.status);
  const pause = useSudokuStore((s) => s.pause);
  const resume = useSudokuStore((s) => s.resume);
  const reset = useSudokuStore((s) => s.reset);
  const togglePencil = useSudokuStore((s) => s.togglePencil);
  const pencil = useSudokuStore((s) => s.pencil);
  const undo = useSudokuStore((s) => s.undo);
  const board = useSudokuStore((s) => s.board);
  const solution = useSudokuStore((s) => s.solution);
  const puzzle = useSudokuStore((s) => s.puzzle);
  const selected = useSudokuStore((s) => s.selected);
  const hint = useSudokuStore((s) => s.hint);
  const skin = useSudokuStore((s) => s.skin);
  const setSkin = useSudokuStore((s) => s.setSkin);
  const askVisualHint = useSudokuStore((s) => s.askVisualHint);
  const visualLoading = useSudokuStore((s) => s.visualHintLoading);
  const visualError = useSudokuStore((s) => s.visualHintError);
  const newGame = useSudokuStore((s) => s.newGame);
  const difficulty = useSudokuStore((s) => s.difficulty);
  const seedKind = useSudokuStore((s) => s.seedKind);
  const coachFeed = useSudokuStore((s) => s.coachFeed);
  const showFeedItem = useSudokuStore((s) => s.showFeedItem);

  const stats = getStats();
  const paused = status === 'paused';

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [showReset, setShowReset] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const initialProfile = user ? { name: user.name, city: user.city } : getProfile();
  const [name, setName] = useState(initialProfile.name);
  const [city, setCity] = useState(initialProfile.city);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setCity(user.city);
    }
  }, [user]);

  const [check, setCheck] = useState<{ wrong: number; left: number } | null>(null);
  function doCheck() {
    let wrong = 0;
    let leftCount = 0;
    for (let i = 0; i < 81; i++) {
      if (board[i] === 0) leftCount++;
      else if (board[i] !== solution[i]) wrong++;
    }
    setCheck({ wrong, left: leftCount });
    setTimeout(() => setCheck(null), 4000);
  }

  const aiDisabled =
    visualLoading || selected < 0 || puzzle[selected] !== 0 || board[selected] !== 0;

  // Подсказку показываем только когда кнопка заблокирована — это объясняет почему.
  let aiHint = '';
  if (selected < 0) aiHint = 'выбери пустую клетку';
  else if (puzzle[selected] !== 0) aiHint = 'эту клетку нельзя менять';
  else if (board[selected] !== 0) aiHint = 'клетка уже заполнена';

  const displayName = user ? user.name : getProfile().name;
  const displayCity = user ? user.city : getProfile().city;
  const initial = displayName.charAt(0).toUpperCase() || '👤';

  return (
    <aside data-sudoku-controls className="w-[300px] shrink-0 flex flex-col gap-2 h-full min-h-0">
      {/* Profile row + theme + Pro */}
      <div className="flex items-center gap-1.5 shrink-0">
        {user ? (
          <button
            type="button"
            onClick={() => setEditingProfile((v) => !v)}
            className="flex-1 min-w-0 h-12 px-2 inline-flex items-center gap-2 rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <span className="w-8 h-8 rounded-xl bg-[#4f46e5] text-white text-sm font-bold inline-flex items-center justify-center shrink-0">
              {initial}
            </span>
            <div className="min-w-0 flex-1 text-left">
              <div className="font-semibold truncate text-sm leading-tight">{displayName}</div>
              <div className="text-[10px] text-black/50 dark:text-white/50 truncate leading-tight">{displayCity}</div>
            </div>
            <span className="text-[11px] text-black/40 dark:text-white/40 shrink-0">{editingProfile ? '✕' : '✎'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onAuth}
            className="flex-1 h-12 px-3 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1a1a2e] text-white dark:bg-white dark:text-[#1a1a2e] font-semibold text-sm"
          >
            <span className="text-base">👤</span>
            <span>Войти</span>
          </button>
        )}
        <button
          type="button"
          onClick={onUpgrade}
          className="h-12 px-3 inline-flex items-center justify-center gap-1 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#ef4444] text-white font-bold text-xs shadow"
        >
          <span>✨</span>
          <span>Pro</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          className="w-12 h-12 inline-flex items-center justify-center rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" strokeWidth={2} /> : <Moon className="w-5 h-5" strokeWidth={2} />}
        </button>
      </div>

      {/* Editing profile expanded section */}
      {user && editingProfile && (
        <div className="bg-white dark:bg-white/[0.04] rounded-2xl border border-black/5 dark:border-white/10 p-2.5 space-y-1.5 shrink-0">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Имя"
            className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-white/5 text-xs"
          />
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Город"
            className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-white/5 text-xs"
          />
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const n = name.trim() || user!.name;
                const c = city.trim() || user!.city;
                setProfile({ name: n, city: c });
                await updateProfile(n, c);
                setEditingProfile(false);
              }}
              className="flex-1 py-1.5 rounded-lg bg-[#4f46e5] text-white text-xs font-semibold"
            >
              Сохранить
            </button>
            <button
              type="button"
              onClick={async () => { await logout(); setEditingProfile(false); }}
              className="px-2 py-1.5 rounded-lg text-xs text-black/50 dark:text-white/50 hover:bg-black/5 dark:hover:bg-white/5"
            >
              Выйти
            </button>
          </div>
        </div>
      )}

      {/* Единая карточка с 3 секциями: статус, таймер, инструменты */}
      <div className="bg-white dark:bg-white/[0.04] rounded-2xl border border-black/5 dark:border-white/10 shrink-0">
        {/* Stats sub-row */}
        <div className="grid grid-cols-4 gap-1 p-1.5">
          <FlatPill
            onClick={() => newGame(difficulty, true)}
            active={seedKind === 'daily'}
            title="Один пазл для всех в мире на сегодня"
          >
            <div className="text-sm font-bold leading-tight">✨</div>
            <div className="text-[8px] uppercase tracking-wider opacity-70 mt-0.5">Daily</div>
          </FlatPill>
          <FlatPill tone={mistakes > 0 ? 'warn' : 'ok'}>
            <div className="text-sm font-bold leading-tight">❌ {mistakes}</div>
            <div className="text-[8px] uppercase tracking-wider opacity-50 mt-0.5">Ошибки</div>
          </FlatPill>
          <FlatPill>
            <div className="text-sm font-bold leading-tight">🔥 {user ? stats.streakDays : 0}</div>
            <div className="text-[8px] uppercase tracking-wider opacity-50 mt-0.5">Streak</div>
          </FlatPill>
          <FlatPill onClick={onOpenTop} title="Открыть Топ дня">
            <div className="text-sm font-bold leading-tight">🏆 {user ? stats.won : 0}</div>
            <div className="text-[8px] uppercase tracking-wider opacity-50 mt-0.5">Побед</div>
          </FlatPill>
        </div>

        <div className="h-px bg-black/5 dark:bg-white/10" />

        {/* Time sub-row — те же grid-cols-4 и gap-1 что и остальные ряды */}
        <div className="grid grid-cols-4 gap-1 p-1.5">
          <button
            type="button"
            onClick={() => (paused ? resume() : pause())}
            className={`h-9 inline-flex items-center justify-center gap-1 rounded-lg text-xs font-bold font-mono transition ${
              gameModeOuter === 'minesweeper' && (mineTimeLimitOuter - elapsed) < 60
                ? 'bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/15'
                : paused
                  ? 'bg-[#4f46e5] text-white'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <span>{paused ? '▶' : gameModeOuter === 'minesweeper' ? '⏱' : '⏸'}</span>
            <span>
              {gameModeOuter === 'minesweeper'
                ? fmtTime(Math.max(0, mineTimeLimitOuter - elapsed))
                : fmtTime(elapsed)}
            </span>
          </button>
          <FlatIcon onClick={() => setShowReset(true)} label="Начать заново">
            <RotateCw className="w-4 h-4" strokeWidth={2} />
          </FlatIcon>
          <FlatIcon onClick={onOpenHistory} label="Мои партии">
            <ScrollText className="w-4 h-4" strokeWidth={2} />
          </FlatIcon>
          <FlatDifficulty difficulty={difficulty} seedKind={seedKind} newGame={newGame} />
        </div>

        <div className="h-px bg-black/5 dark:bg-white/10" />

        {/* Actions sub-row */}
        <div className="grid grid-cols-4 gap-1 p-1.5">
          <FlatIcon onClick={undo} label="Отмена">
            <Undo2 className="w-4 h-4" strokeWidth={2} />
          </FlatIcon>
          <FlatIcon onClick={togglePencil} label="Заметки" active={pencil}>
            <Pencil className="w-4 h-4" strokeWidth={2} />
          </FlatIcon>
          <FlatIcon onClick={doCheck} label="Проверить">
            <Check className="w-4 h-4" strokeWidth={2.5} />
          </FlatIcon>
          <FlatIcon onClick={hint} label="Поставь ход">
            <Lightbulb className="w-4 h-4" strokeWidth={2} />
          </FlatIcon>
        </div>
      </div>

      {check && (
        <div
          className={`text-[11px] rounded-xl px-3 py-1.5 shrink-0 ${
            check.wrong === 0 && check.left === 0
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
              : check.wrong === 0
                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30'
                : 'bg-red-500/10 text-red-600 dark:text-red-300 border border-red-500/30'
          }`}
        >
          {check.wrong === 0 && check.left === 0 && '✨ Идеально!'}
          {check.wrong === 0 && check.left > 0 && `Пока всё верно. Осталось: ${check.left}.`}
          {check.wrong > 0 && `Ошибок: ${check.wrong}. Пустых: ${check.left}.`}
        </div>
      )}

      <AICoachMenu
        askVisualHint={askVisualHint}
        loading={visualLoading}
        selected={selected}
        puzzle={puzzle}
        board={board}
        disabledHint={aiHint}
      />

      {/* Feed — единственная область со скроллом, как чат-история */}
      <div className="flex-1 min-h-0 flex flex-col bg-white dark:bg-white/[0.04] rounded-2xl border border-black/5 dark:border-white/10 overflow-hidden">
        <div className="px-3 py-2 border-b border-black/5 dark:border-white/10 flex items-center justify-between shrink-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-black/50 dark:text-white/50">
            Лента помощи
          </span>
          {coachFeed.length > 0 && (
            <span className="text-[10px] text-black/40 dark:text-white/40">{coachFeed.length}</span>
          )}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-1.5">
          {visualLoading && (
            <div className="flex items-center gap-2 text-xs text-black/50 dark:text-white/50 px-2 py-1">
              <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse" />
              <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse [animation-delay:150ms]" />
              <span className="inline-block w-2 h-2 rounded-full bg-[#4f46e5] animate-pulse [animation-delay:300ms]" />
              AI думает…
            </div>
          )}
          {visualError && (
            <div className="text-[11px] rounded-lg px-2.5 py-1.5 bg-red-500/10 text-red-600 dark:text-red-300 border border-red-500/30">
              ⚠️ {visualError}
            </div>
          )}
          {coachFeed.length === 0 && !visualLoading && (
            <div className="text-xs text-black/40 dark:text-white/40 px-2 py-4 text-center leading-relaxed">
              Пока пусто. Сюда попадут объяснения AI и поставленные ходы — нажми на карточку, чтобы заново увидеть разбор на доске.
            </div>
          )}
          {coachFeed.map((it) => (
            <div
              key={it.id}
              onClick={() => showFeedItem(it.id)}
              title="Показать на доске"
              className={`cursor-pointer rounded-xl px-2.5 py-2 border transition ${
                it.kind === 'ai'
                  ? 'bg-[#4f46e5]/5 border-[#4f46e5]/15 hover:bg-[#4f46e5]/10'
                  : 'bg-amber-500/5 border-amber-500/15 hover:bg-amber-500/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] uppercase tracking-wider font-bold opacity-70">
                  {it.kind === 'ai' ? '🧠 AI Coach' : '💡 Подсказка'}
                  {it.technique ? ` · ${it.technique}` : ''}
                </span>
                <span className="text-[9px] text-black/40 dark:text-white/40 font-mono">{fmtClock(it.ts)}</span>
              </div>
              <div className="text-[12px] leading-snug">{it.text}</div>
              <div className="flex items-center justify-between gap-2 mt-1.5">
                <span className="text-[9px] text-black/40 dark:text-white/40">
                  клетка {it.focusRow + 1}:{it.focusCol + 1}
                </span>
                {it.kind === 'ai' && it.answerValue > 0 && !it.hideAnswer && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const focusIdx = it.focusRow * 9 + it.focusCol;
                      useSudokuStore.getState().select(focusIdx);
                      useSudokuStore.getState().input(it.answerValue, { assisted: true });
                    }}
                    className="text-[10px] px-2 py-1 rounded-md bg-[#4f46e5] text-white font-semibold hover:bg-[#4338ca] active:scale-95"
                  >
                    Поставить {displayCell(it.answerValue, it.skin ?? skin)}
                  </button>
                )}
              </div>
            </div>
          ))}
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
    </aside>
  );
}

function FlatPill({
  children,
  onClick,
  active,
  tone = 'ok',
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  tone?: 'ok' | 'warn';
  title?: string;
}) {
  const cls = `rounded-lg px-1 py-1 text-center transition ${
    active
      ? 'bg-[#4f46e5] text-white shadow'
      : tone === 'warn'
        ? 'bg-red-500/10 text-red-600 dark:text-red-300'
        : ''
  } ${onClick && !active ? 'hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer active:scale-95' : ''}`;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} title={title} className={cls}>
        {children}
      </button>
    );
  }
  return <div className={cls}>{children}</div>;
}

function FlatIcon({
  children,
  onClick,
  label,
  active,
  accent,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  active?: boolean;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`h-9 inline-flex items-center justify-center rounded-lg text-base transition active:scale-95 ${
        active
          ? 'bg-[#4f46e5] text-white shadow'
          : accent
            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25'
            : 'hover:bg-black/5 dark:hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}

function activeModeLabel(skin: string, gameMode: string): string {
  return GAME_AI_HINT_MODES.find((m) => m.key === activeModeKey(skin, gameMode))?.label ?? 'Обычный';
}

function FlatDifficulty({
  difficulty,
  seedKind,
  newGame,
}: {
  difficulty: Difficulty;
  seedKind: 'daily' | 'random';
  newGame: (d: Difficulty, daily?: boolean) => void;
}) {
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Сложность"
        title={`Сложность · сейчас: ${DIFF_LABELS[difficulty]}`}
        className="w-full h-9 inline-flex items-center justify-center gap-0.5 rounded-lg transition active:scale-95 hover:bg-black/5 dark:hover:bg-white/10"
      >
        <Target className="w-4 h-4" strokeWidth={2} />
        <ChevronDown className="w-3 h-3 opacity-70" strokeWidth={2.5} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-[#1a1a2e] border border-black/10 dark:border-white/10 rounded-xl shadow-xl overflow-hidden z-20">
          <button
            type="button"
            onClick={() => { newGame('medium', true); setOpen(false); }}
            className={`w-full px-3 py-2 text-left text-xs flex items-center gap-2 transition ${
              seedKind === 'daily'
                ? 'bg-[#4f46e5]/10 text-[#4f46e5] dark:text-[#a5b4fc] font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <span>✨</span>
            <span>Daily</span>
            <span className="ml-auto text-[9px] opacity-50">один пазл для всех</span>
          </button>
          <div className="px-3 py-1.5 text-[9px] uppercase tracking-wider text-black/40 dark:text-white/40 font-semibold border-t border-black/5 dark:border-white/10">
            🎲 Случайная
          </div>
          {(['easy', 'medium', 'hard', 'expert'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => { newGame(d, false); setOpen(false); }}
              className={`w-full px-3 py-2 text-left text-xs transition ${
                d === difficulty && seedKind === 'random'
                  ? 'bg-[#4f46e5]/10 text-[#4f46e5] dark:text-[#a5b4fc] font-semibold'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {DIFF_LABELS[d]}
            </button>
          ))}
          <div className="px-3 py-1.5 text-[9px] uppercase tracking-wider text-black/40 dark:text-white/40 font-semibold border-t border-black/5 dark:border-white/10">
            Режим
          </div>
          {GAME_MODES.map((m) => {
            const active = activeModeKey(skin, gameMode) === m.key;
            return (
              <div key={m.key}>
                <button
                  type="button"
                  onClick={() => applyGameMode(m.key, setSkin, setGameMode)}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition ${
                    active ? 'bg-[#4f46e5]/10 text-[#4f46e5] dark:text-[#a5b4fc] font-semibold' : 'hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <span>{m.label}{m.hint && <span className="ml-1 text-[9px] opacity-60">· {m.hint}</span>}</span>
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-[#4f46e5] flex-shrink-0" />}
                </button>
                {active && m.key === 'memory' && <BlurPicker value={memoryBlurPct} onChange={setMemoryBlurPct} />}
                {active && m.key === 'minesweeper' && <TimePicker value={mineTimeLimit} onChange={setMineTimeLimit} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}



type AICoachMenuProps = {
  askVisualHint: (mode: HintMode) => Promise<void>;
  loading: boolean;
  selected: number;
  puzzle: Board;
  board: Board;
  disabledHint: string;
};


function AICoachMenu({ askVisualHint, loading, selected, puzzle, board, disabledHint }: AICoachMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);

  function canRun(mode: HintMode): { ok: boolean; reason?: string } {
    const m = AI_HINT_MODES.find((x) => x.key === mode);
    if (loading) return { ok: false, reason: "AI думает…" };
    if (m?.needsCell) {
      if (selected < 0) return { ok: false, reason: "выбери пустую клетку" };
      if (puzzle[selected] !== 0) return { ok: false, reason: "эту клетку нельзя менять" };
      if (board[selected] !== 0) return { ok: false, reason: "клетка уже заполнена" };
    }
    return { ok: true };
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className="relative w-full rounded-2xl p-3 text-left transition active:scale-[0.98] bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#7c3aed] text-white ai-glow disabled:opacity-60"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-2xl leading-none shrink-0">🧠</span>
          <div className="min-w-0 flex-1">
            <div className="text-[9px] uppercase tracking-wider opacity-80 font-bold">AI Coach</div>
            <div className="text-sm font-bold leading-tight">Спросить совет</div>
            <div className="text-[10px] opacity-85 mt-0.5 leading-snug">{disabledHint || "6 режимов помощи"}</div>
          </div>
          <ChevronDown className="w-4 h-4 opacity-90" strokeWidth={2.5} />
        </div>
        {loading && (
          <div className="absolute top-2 right-2 flex gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse [animation-delay:300ms]" />
          </div>
        )}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1a1a2e] border border-black/10 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden z-30 py-1">
          {AI_HINT_MODES.map((m) => {
            const status = canRun(m.key);
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  if (!status.ok) return;
                  askVisualHint(m.key);
                  setOpen(false);
                }}
                disabled={!status.ok}
                className={`w-full text-left px-3 py-2 flex items-center gap-2.5 transition ${
                  status.ok
                    ? "hover:bg-[#4f46e5]/10"
                    : "opacity-50 cursor-not-allowed"
                }`}
              >
                <span className="text-base shrink-0 w-6 text-center">{m.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm leading-tight font-semibold">{m.label}</div>
                  <div className="text-[10px] text-black/50 dark:text-white/50 leading-tight">
                    {status.ok ? m.desc : status.reason}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

