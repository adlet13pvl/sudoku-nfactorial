// Публичная страница /sudoku — Morning Brain Warmup.
// Desktop: 3 колонки — LeftPanel + Board (центр, hero) + RightPanel.
// Всё помещается в один экран, никакого скролла на странице.
// Mobile: TopBar+Toolbar+Board+NumPad, гамбургер открывает drawer.

import { useEffect, useState } from 'react';
import { Board } from './components/Board';
import { NumberPad } from './components/NumberPad';
import { TopBar } from './components/TopBar';
import { LeftPanel } from './components/LeftPanel';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileFeed } from './components/MobileFeed';
import { MedalsPanel } from './components/MedalsPanel';
import { PraiseToast } from './components/PraiseToast';
import { Leaderboard } from './components/Leaderboard';
import { HistoryPanel } from './components/HistoryPanel';
import { PanelModal } from './components/PanelModal';
import { UpgradeModal } from './components/UpgradeModal';
import { WinModal } from './components/WinModal';
import { AuthModal } from './components/AuthModal';
import { useSudokuStore } from './store';
import { useAuthStore } from './lib/authStore';
import { getTheme, setTheme, type Theme } from './lib/theme';

export default function SudokuPage() {
  const init = useSudokuStore((s) => s.init);
  const tick = useSudokuStore((s) => s.tick);
  const status = useSudokuStore((s) => s.status);
  const selected = useSudokuStore((s) => s.selected);
  const select = useSudokuStore((s) => s.select);
  const puzzle = useSudokuStore((s) => s.puzzle);
  const authInit = useAuthStore((s) => s.init);

  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    setThemeState(getTheme());
    init();
    authInit();
  }, [init, authInit]);

  useEffect(() => {
    if (status !== 'playing') return;
    const t = setInterval(() => tick(), 1000);
    return () => clearInterval(t);
  }, [status, tick]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (window.innerWidth < 1024) return;
      const t = e.target as HTMLElement;
      if (
        t.closest('[data-sudoku-board]') ||
        t.closest('[data-sudoku-popup]') ||
        t.closest('[data-sudoku-topbar]') ||
        t.closest('[data-sudoku-controls]')
      ) return;
      if (selected >= 0) select(-1);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [selected, select]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth >= 1024) return;
    if (selected < 0 && puzzle.length === 81 && status === 'playing') {
      for (let i = 0; i < 81; i++) {
        if (puzzle[i] === 0) {
          select(i);
          return;
        }
      }
    }
  }, [puzzle, status, selected, select]);

  function toggleTheme() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    setThemeState(next);
    setTheme(next);
  }

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="h-screen w-full bg-[#fafaf7] dark:bg-[#0e0e1a] text-[#1a1a2e] dark:text-white transition-colors flex flex-col overflow-hidden">
        <TopBar
          onUpgrade={() => setShowUpgrade(true)}
          onAuth={() => setShowAuth(true)}
          onOpenTop={() => setShowTop(true)}
          onOpenHistory={() => setShowHistory(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        {/* Desktop layout: LeftPanel + огромная доска */}
        <main className="hidden lg:flex flex-1 min-h-0 mx-auto w-full max-w-[1500px] px-4 py-3 gap-4">
          <LeftPanel
            onUpgrade={() => setShowUpgrade(true)}
            onAuth={() => setShowAuth(true)}
            onOpenTop={() => setShowTop(true)}
            onOpenHistory={() => setShowHistory(true)}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <div className="flex-1 min-w-0 min-h-0 flex items-center justify-center">
            <Board />
          </div>
          <MedalsPanel />
        </main>

        {/* Mobile layout: Board + NumberPad sticky выше нижнего нав-бара */}
        <main className="lg:hidden flex-1 min-h-0 overflow-y-auto mx-auto w-full max-w-[700px] px-3 pt-3 pb-32">
          <div className="flex flex-col gap-2 items-center">
            <Board />
            <div className="w-full max-w-[600px]">
              <NumberPad />
            </div>
            <MobileFeed />
          </div>
        </main>
        <div className="lg:hidden">
          <MobileBottomNav />
        </div>

        {showUpgrade && <UpgradeModal onClose={() => setShowUpgrade(false)} />}
        {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
        {showTop && (
          <PanelModal title="🏆 Daily Top" onClose={() => setShowTop(false)}>
            <Leaderboard />
          </PanelModal>
        )}
        {showHistory && (
          <PanelModal title="📜 История партий" onClose={() => setShowHistory(false)}>
            <HistoryPanel />
          </PanelModal>
        )}
        <WinModal />
        <PraiseToast />
      </div>
    </div>
  );
}
