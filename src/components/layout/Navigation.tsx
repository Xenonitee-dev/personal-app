import React from 'react';
import { motion } from 'motion/react';
import {
  BookMarked,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Compass,
  Database,
  HeartPulse,
  Inbox,
  LayoutGrid,
  Library,
  Lightbulb,
  Lock,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  Wallet,
} from 'lucide-react';
import type { AppTab } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey, isHabitDueOnDate } from '../../storage/localStore';
import { ProgressBar } from '../ui/ProgressBar';
import { ScrambleText } from '../textmode/ScrambleText';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface NavigationProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenDataModal: () => void;
  onOpenLockScreen?: () => void;
}

const NAV_ITEMS: {
  id: AppTab;
  index: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', index: '01', label: 'Dashboard', mobileLabel: 'Today', icon: LayoutGrid },
  { id: 'goals', index: '02', label: 'Goals', mobileLabel: 'Goals', icon: Target },
  { id: 'habits', index: '03', label: 'Habits', mobileLabel: 'Habits', icon: CheckSquare },
  { id: 'journal', index: '04', label: 'Journal', mobileLabel: 'Journal', icon: BookOpen },
  { id: 'inbox', index: '05', label: 'Inbox', mobileLabel: 'Inbox', icon: Inbox },
  { id: 'calendar', index: '06', label: 'Calendar', mobileLabel: 'Cal', icon: CalendarDays },
  { id: 'finance', index: '07', label: 'Finance', mobileLabel: 'Money', icon: Wallet },
  { id: 'health', index: '08', label: 'Health', mobileLabel: 'Health', icon: HeartPulse },
  { id: 'reading', index: '09', label: 'Reading', mobileLabel: 'Read', icon: Library },
  { id: 'skills', index: '10', label: 'Skills', mobileLabel: 'Skills', icon: Compass },
  { id: 'projects', index: '11', label: 'Projects', mobileLabel: 'Ideas', icon: Lightbulb },
  { id: 'review', index: '12', label: 'Review', mobileLabel: 'Review', icon: BookMarked },
  { id: 'life-admin', index: '13', label: 'Life Admin', mobileLabel: 'Admin', icon: ShieldCheck },
  { id: 'settings', index: '14', label: 'Settings', mobileLabel: 'Settings', icon: Settings },
];

export function Navigation({
  activeTab,
  onSelectTab,
  onOpenDataModal,
  onOpenLockScreen,
}: NavigationProps) {
  const { data, theme, setThemeMode, toggleTheme } = useLifeStore();

  const today = getTodayKey();
  const todayGoals = data.goals.filter((g) => !g.archived && g.date === today);
  const todayPriorities = data.prioritiesByDate[today] ?? [];
  const dueHabits = data.habits.filter((h) => isHabitDueOnDate(h, today));

  const totalItems = todayGoals.length + todayPriorities.length + dueHabits.length;
  const doneItems =
    todayGoals.filter((g) => g.completed).length +
    todayPriorities.filter((p) => p.completed).length +
    dueHabits.filter((h) => h.completedDates.includes(today)).length;
  const dailyPct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  return (
    <>
      {/* Desktop Left Sidebar — exact extension.textmode.art 1px rule & inversion rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 md:left-0 bg-[var(--bg-surface)] wallpaper-chrome border-r border-[var(--border-strong)] z-30"
      >
        {/* Brand */}
        <div className="px-5 h-16 border-b border-[var(--border-strong)] flex items-center justify-between">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <span
              className="w-3 h-3 bg-[var(--accent)] inline-block shrink-0"
              aria-hidden="true"
            />
            <span className="text-2xl leading-none tracking-[0.06em] text-[var(--text-primary)] whitespace-nowrap">
              <ScrambleText text="ANOINTED" triggerOnChange={false} scrambleOnHover />
            </span>
          </button>
        </div>

        {/* Navigation Links — full-cell inversion on active & hover */}
        <nav className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)] border-b border-[var(--border-hairline)]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`group w-full min-h-[46px] px-5 py-2.5 flex items-center justify-between gap-3 text-xl leading-none cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]'
                    }`}
                  />
                  <ScrambleText text={item.label} triggerOnChange={false} scrambleOnHover />
                  {item.id === 'inbox' && data.inboxItems.length > 0 && (
                    <span
                      className={`text-base tnum ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--accent)]'
                      }`}
                    >
                      ({data.inboxItems.length})
                    </span>
                  )}
                </span>
                <span
                  className={`text-base tnum ${
                    active
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]/75'
                  }`}
                >
                  {item.index}
                </span>
              </motion.button>
            );
          })}
        </nav>

        {/* Bottom Utility Zone: Today Rhythm, Light/Dark Switch, Local Data */}
        <div className="p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-base leading-none">
              <span className="text-[var(--text-secondary)]">Today's rhythm</span>
              <span className="text-[var(--text-muted)] tnum">
                {doneItems}/{totalItems}
              </span>
            </div>
            <ProgressBar
              value={dailyPct}
              label="Overall daily completion"
              accent
              showBlocks
              blockCount={12}
            />
          </div>

          {/* Exact extension.textmode.art Light / Dark Mode Switcher */}
          <div
            className="grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-strong)]"
            role="group"
            aria-label="Color theme"
          >
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              aria-pressed={theme === 'light'}
              className={`min-h-[42px] px-2.5 py-1.5 text-lg leading-none flex items-center justify-center gap-1.5 cursor-pointer interactive-transition ${
                theme === 'light'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              aria-pressed={theme === 'dark'}
              className={`min-h-[42px] px-2.5 py-1.5 text-lg leading-none flex items-center justify-center gap-1.5 cursor-pointer interactive-transition ${
                theme === 'dark'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onOpenDataModal}
              className="w-full min-h-[40px] px-2.5 py-1.5 border border-[var(--border-strong)] text-base leading-none text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] flex items-center justify-center gap-1.5 cursor-pointer interactive-transition"
            >
              <Database className="w-3.5 h-3.5 shrink-0" />
              <span>Backup</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenLockScreen?.()}
              className="w-full min-h-[40px] px-2.5 py-1.5 border border-[var(--border-strong)] text-base leading-none text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] flex items-center justify-center gap-1.5 cursor-pointer interactive-transition"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar (48px) */}
      <header className="md:hidden sticky top-0 z-30 h-12 px-4 bg-[var(--bg-surface)] wallpaper-chrome border-b border-[var(--border-strong)] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <span className="w-2.5 h-2.5 bg-[var(--accent)] inline-block" aria-hidden="true" />
          <span className="text-2xl leading-none tracking-[0.06em] text-[var(--text-primary)] whitespace-nowrap">
            ANOINTED
          </span>
        </button>

        <div className="flex items-center gap-1 -mr-2">
          {onOpenLockScreen && (
            <button
              type="button"
              onClick={onOpenLockScreen}
              aria-label="Open Lock Screen"
              className="min-h-[44px] min-w-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            aria-label="Open Settings and Wallpaper"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer interactive-transition ${
              activeTab === 'settings'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="min-h-[44px] px-2.5 flex items-center gap-1.5 text-base leading-none text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (58px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)] wallpaper-chrome border-t border-[var(--border-strong)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex overflow-x-auto h-[58px] divide-x divide-[var(--border-hairline)]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const showInboxCount = item.id === 'inbox' && data.inboxItems.length > 0;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex-1 min-w-[56px] flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span className="text-[13px] leading-none tnum whitespace-nowrap">
                  {item.mobileLabel}
                  {showInboxCount ? `(${data.inboxItems.length})` : ''}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
