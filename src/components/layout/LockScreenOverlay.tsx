import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LockOpen, Sparkles } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatLongDate, getTodayKey, isHabitDueOnDate } from '../../storage/localStore';
import { resolveAccentTokens } from '../../storage/appearanceStore';
import { TextmodePatternCanvas } from '../textmode/TextmodePatternCanvas';
import { Button } from '../ui/Button';
import { MOTION_EASE } from '../../design/motion';

interface LockScreenOverlayProps {
  open: boolean;
  onUnlock: () => void;
}

/**
 * Ambient Lock Screen overlay showcasing live time, today's focus rhythm,
 * and the user's wallpaper or animated Textmode pattern.
 */
export function LockScreenOverlay({ open, onUnlock }: LockScreenOverlayProps) {
  const { data, theme } = useLifeStore();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!open) return;
    const tick = window.setInterval(() => setNow(new Date()), 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onUnlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onUnlock]);

  const today = getTodayKey();
  const todayGoals = data.goals.filter((g) => !g.archived && g.date === today);
  const todayPriorities = data.prioritiesByDate[today] ?? [];
  const dueHabits = data.habits.filter((h) => isHabitDueOnDate(h, today));
  const totalItems = todayGoals.length + todayPriorities.length + dueHabits.length;
  const doneItems =
    todayGoals.filter((g) => g.completed).length +
    todayPriorities.filter((p) => p.completed).length +
    dueHabits.filter((h) => h.completedDates.includes(today)).length;

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const appearance = data.appearance;
  const accentTokens = resolveAccentTokens(appearance, theme);
  const showDedicatedPattern =
    appearance.wallpaper.mode === 'pattern' || appearance.patternScope === 'lockscreen';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Workspace lock screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.24, ease: MOTION_EASE } }}
          exit={{ opacity: 0, transition: { duration: 0.18, ease: MOTION_EASE } }}
          className="fixed inset-0 z-50 flex items-center justify-center p-6 overflow-hidden"
        >
          {/* Lock screen ambient pattern backdrop when active */}
          {showDedicatedPattern && (
            <div className="absolute inset-0">
              <TextmodePatternCanvas
                config={appearance.pattern}
                theme={theme}
                accentHex={accentTokens.accent}
                performanceMode={appearance.performanceMode}
                overrideReduceMotion={appearance.overrideReduceMotion}
                glowIntensity={appearance.effects.glow ? appearance.effects.glowIntensity : 0}
                globalPointer
              />
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: `rgba(10, 10, 10, ${Math.max(0.18, appearance.wallpaper.overlayOpacity / 100)})`,
                }}
              />
            </div>
          )}

          {!showDedicatedPattern && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-md" />
          )}

          {/* Center Lock Card */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.28, ease: MOTION_EASE },
            }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            className="relative z-10 surface-panel w-full max-w-md p-7 sm:p-9 text-center space-y-6"
          >
            <div className="space-y-2">
              <p className="text-sm text-[var(--text-muted)] tracking-[0.12em] uppercase tnum">
                ANOINTED · {formatLongDate(today)}
              </p>
              <div className="text-6xl sm:text-7xl leading-none tracking-[-0.03em] text-[var(--text-primary)] font-mono tnum">
                {hours}:{minutes}
                <span className="text-2xl text-[var(--accent)] ml-1.5">{seconds}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-center gap-4 text-sm text-[var(--text-secondary)] tnum">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>
                  Today's focus: {doneItems}/{totalItems} complete
                </span>
              </span>
            </div>

            <div className="pt-1 flex flex-col items-center gap-2">
              <Button variant="accent" size="md" onClick={onUnlock} className="w-full justify-center">
                <LockOpen className="w-4 h-4" />
                <span>Unlock Workspace</span>
              </Button>
              <span className="text-xs text-[var(--text-muted)]">
                Press Enter, Space, or Esc to return
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
