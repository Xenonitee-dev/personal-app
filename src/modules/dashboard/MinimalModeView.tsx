import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  CalendarClock,
  Coffee,
  MailOpen,
  Maximize2,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeHabitStreaks,
  formatLongDate,
  getTodayKey,
  isHabitDueOnDate,
} from '../../storage/localStore';
import {
  LIFE_MODES,
  getFutureLetterUnlockEventsForDate,
  isHabitVisibleInMode,
  shouldShowReminderCategoryInMode,
} from '../../storage/personalizationStore';
import { getLifeAdminEventsForDate } from '../../storage/lifeAdminStore';
import { getOccurrencesForDate } from '../../storage/calendarStore';
import {
  ENERGY_LABELS,
  MOOD_LABELS,
  type AppTab,
  type EnergyLevel,
  type MoodLevel,
} from '../../types/life';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { LifeModeBar } from '../../components/ui/LifeModeBar';
import { MOTION_EASE, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface MinimalModeViewProps {
  onNavigateTab: (tab: AppTab) => void;
}

export function MinimalModeView({ onNavigateTab }: MinimalModeViewProps) {
  const {
    data,
    theme,
    toggleTheme,
    setMinimalMode,
    addPriority,
    togglePriority,
    toggleHabitDate,
    toggleHabitRestDate,
    saveCheckIn,
  } = useLifeStore();

  const today = getTodayKey();
  const cfg = data.workspaceConfig;
  const activeMode = LIFE_MODES.find((m) => m.id === cfg.lifeMode) ?? LIFE_MODES[0];

  const [newPriority, setNewPriority] = useState('');
  const existingCheckIn = data.checkInsByDate[today];
  const [mood, setMood] = useState<MoodLevel>(existingCheckIn?.mood ?? 3);
  const [energy, setEnergy] = useState<EnergyLevel>(existingCheckIn?.energy ?? 3);
  const [note, setNote] = useState<string>(existingCheckIn?.note ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  const priorities = data.prioritiesByDate[today] ?? [];
  const prioritiesDone = priorities.filter((p) => p.completed).length;

  const essentialHabits = useMemo(
    () =>
      data.habits.filter(
        (h) => isHabitDueOnDate(h, today) && isHabitVisibleInMode(h, cfg.lifeMode)
      ),
    [data.habits, today, cfg.lifeMode]
  );

  const habitsDone = essentialHabits.filter((h) => h.completedDates.includes(today)).length;

  const todayReminders = useMemo(() => {
    const items: { id: string; title: string; time?: string; kind: string; tab: AppTab }[] = [];

    const blocks = getOccurrencesForDate(data.timeBlocks, today);
    blocks.forEach((b) => {
      if (shouldShowReminderCategoryInMode('timeblock', cfg.lifeMode)) {
        const hh = String(Math.floor(b.startMin / 60)).padStart(2, '0');
        const mm = String(b.startMin % 60).padStart(2, '0');
        items.push({
          id: `blk_${b.block.id}`,
          title: b.block.title,
          time: `${hh}:${mm}`,
          kind: b.block.category,
          tab: 'calendar',
        });
      }
    });

    const adminEvents = getLifeAdminEventsForDate(data.lifeAdmin, today);
    adminEvents.forEach((ev) => {
      const cat =
        ev.kind === 'deadline' || ev.kind === 'document'
          ? 'deadline'
          : ev.kind === 'birthday' || ev.kind === 'anniversary' || ev.kind === 'checkin'
            ? 'relationship'
            : 'admin';
      if (shouldShowReminderCategoryInMode(cat, cfg.lifeMode)) {
        items.push({
          id: ev.id,
          title: ev.title,
          kind: ev.subtitle || 'Reminder',
          tab: 'admin',
        });
      }
    });

    const letters = getFutureLetterUnlockEventsForDate(data.futureLetters, today);
    letters.forEach((l) => {
      items.push({
        id: l.id,
        title: `Letter unlocked: ${l.title}`,
        kind: 'Future Self',
        tab: 'vault',
      });
    });

    return items;
  }, [data.timeBlocks, data.lifeAdmin, data.futureLetters, today, cfg.lifeMode]);

  const readyLettersCount = useMemo(
    () => data.futureLetters.filter((l) => !l.openedAt && l.unlockDate <= today).length,
    [data.futureLetters, today]
  );

  const handleAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPriority.trim() || priorities.length >= 3) return;
    addPriority(newPriority.trim(), today);
    setNewPriority('');
  };

  const handleSaveCheckIn = () => {
    saveCheckIn({ date: today, mood, energy, note });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: MOTION_EASE }}
      className="min-h-screen w-full relative z-10 px-4 sm:px-6 py-6 sm:py-10"
    >
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Top Minimal Bar */}
        <TextmodeFrame className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-code uppercase tracking-wider text-[var(--accent)]">
                Minimal Mode · Today&apos;s Essentials Only
              </p>
              <h1 className="text-3xl sm:text-4xl leading-none text-[var(--text-primary)] mt-1">
                {formatLongDate(today)}
              </h1>
              <p className="text-sm text-[var(--text-muted)] mt-1.5 inline-flex items-center gap-1.5">
                {activeMode.protectsStreaks && (
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                )}
                <span>
                  {activeMode.label} Mode — {activeMode.description}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="icon"
                onClick={toggleTheme}
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setMinimalMode(false)}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Exit Minimal Mode</span>
              </Button>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-hairline)]">
            <LifeModeBar compact showMinimalToggle={false} />
          </div>
        </TextmodeFrame>

        {/* Ready Future Letters Callout */}
        {readyLettersCount > 0 && (
          <TextmodeFrame className="p-4 border-[var(--accent)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MailOpen className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <div>
                <p className="text-lg leading-none text-[var(--text-primary)]">
                  {readyLettersCount} {readyLettersCount === 1 ? 'letter' : 'letters'} from your
                  past self ready to open
                </p>
                <p className="text-sm text-[var(--text-muted)] mt-0.5">
                  Break the seal when you have a quiet moment.
                </p>
              </div>
            </div>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                setMinimalMode(false);
                onNavigateTab('vault');
              }}
            >
              <span>Open Letters</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </TextmodeFrame>
        )}

        {/* 01. TOP 3 PRIORITIES */}
        <TextmodeFrame className="p-4 sm:p-5 space-y-3">
          <SectionHeader
            index="01"
            title="Top 3 Priorities"
            meta={`${prioritiesDone}/${priorities.length} complete`}
          />

          {priorities.length === 0 ? (
            <p className="text-base text-[var(--text-muted)] py-2">
              Pick up to three things that matter most today.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {priorities.map((p, idx) => (
                <li key={p.id} className="py-2.5 flex items-center gap-3">
                  <Checkbox
                    checked={p.completed}
                    onChange={() => togglePriority(p.id, today)}
                    ariaLabel={`Toggle priority "${p.title}"`}
                    accent
                  />
                  <span className="text-sm font-code text-[var(--text-muted)] tnum">
                    0{idx + 1}
                  </span>
                  <span
                    className={`text-xl leading-tight flex-1 ${
                      p.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {p.title}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {priorities.length < 3 && (
            <form onSubmit={handleAddPriority} className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                placeholder={`Add priority #${priorities.length + 1}...`}
                className="flex-1 min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <Button type="submit" variant="primary" size="sm" disabled={!newPriority.trim()}>
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </Button>
            </form>
          )}
        </TextmodeFrame>

        {/* 02. ESSENTIAL HABITS FOR CURRENT MODE */}
        <TextmodeFrame className="p-4 sm:p-5 space-y-3">
          <SectionHeader
            index="02"
            title={`Habits · ${activeMode.label} Mode`}
            meta={`${habitsDone}/${essentialHabits.length} done`}
          />

          {essentialHabits.length === 0 ? (
            <p className="text-base text-[var(--text-muted)] py-2">
              No habits scheduled for {activeMode.label} mode today. Enjoy the breathing room.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {essentialHabits.map((habit) => {
                const done = habit.completedDates.includes(today);
                const isRest = (habit.restDates ?? []).includes(today);
                const streak = computeHabitStreaks(habit, today, {
                  gentleEnabled: cfg.gentleStreaksEnabled,
                  defaultFreezesPerMonth: cfg.defaultFreezesPerMonth,
                  modePausedDates: cfg.modePausedDates,
                });
                return (
                  <li key={habit.id} className="py-2.5 flex items-center gap-3">
                    <Checkbox
                      checked={done}
                      onChange={() => toggleHabitDate(habit.id, today)}
                      ariaLabel={`Toggle "${habit.name}" for today`}
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xl leading-tight truncate ${
                          done
                            ? 'line-through text-[var(--text-muted)]'
                            : isRest
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {habit.name}
                      </p>
                      <p className="text-sm text-[var(--text-muted)] tnum">
                        {streak.current}d streak
                        {isRest ? ' · Rest day protected' : ''}
                      </p>
                    </div>
                    {cfg.gentleStreaksEnabled && !done && (
                      <motion.button
                        type="button"
                        whileTap={TAP_PRESS}
                        transition={TRANSITION_FAST}
                        onClick={() => toggleHabitRestDate(habit.id, today)}
                        title={isRest ? 'Remove rest day' : 'Mark rest day (protect streak)'}
                        className={`min-h-[32px] px-2.5 border text-xs inline-flex items-center gap-1 cursor-pointer interactive-transition ${
                          isRest
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--border-strong)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <Coffee className="w-3.5 h-3.5" />
                        <span>{isRest ? 'Rested' : 'Rest'}</span>
                      </motion.button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </TextmodeFrame>

        {/* 03. TODAY'S ESSENTIAL REMINDERS */}
        <TextmodeFrame className="p-4 sm:p-5 space-y-3">
          <SectionHeader
            index="03"
            title="Today's Reminders"
            meta={`${todayReminders.length} active in ${activeMode.label} mode`}
          />

          {todayReminders.length === 0 ? (
            <p className="text-base text-[var(--text-muted)] py-2">
              No urgent reminders or time blocks queued for today.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {todayReminders.map((rem) => (
                <li key={rem.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CalendarClock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-lg leading-tight text-[var(--text-primary)] truncate">
                        {rem.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {rem.time ? `${rem.time} · ` : ''}
                        {rem.kind}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMinimalMode(false);
                      onNavigateTab(rem.tab);
                    }}
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </TextmodeFrame>

        {/* 04. QUICK MOOD & ENERGY CHECK-IN */}
        <TextmodeFrame className="p-4 sm:p-5 space-y-4">
          <SectionHeader
            index="04"
            title="Daily Check-In"
            meta={savedNotice ? 'Saved' : existingCheckIn ? 'Logged today' : 'Not logged yet'}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-sm text-[var(--text-muted)]">
                Mood · {MOOD_LABELS[mood]}
              </span>
              <div className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setMood(lvl)}
                    className={`min-h-[38px] text-base tnum cursor-pointer interactive-transition ${
                      mood === lvl
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-sm text-[var(--text-muted)]">
                Energy · {ENERGY_LABELS[energy]}
              </span>
              <div className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                {([1, 2, 3, 4, 5] as EnergyLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergy(lvl)}
                    className={`min-h-[38px] text-base tnum cursor-pointer interactive-transition ${
                      energy === lvl
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="One-line check-in note..."
              className="flex-1 min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <Button variant="primary" size="md" onClick={handleSaveCheckIn}>
              {savedNotice ? 'Saved' : 'Save check-in'}
            </Button>
          </div>
        </TextmodeFrame>
      </div>
    </motion.div>
  );
}
