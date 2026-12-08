import React from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, MailOpen } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatLongDate,
  getTodayKey,
  isHabitDueOnDate,
  shiftDateKey,
} from '../../storage/localStore';
import { isHabitVisibleInMode, isModuleEnabled } from '../../storage/personalizationStore';
import { Button } from '../../components/ui/Button';
import { LifeModeBar } from '../../components/ui/LifeModeBar';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { DailySummaryStrip } from './DailySummaryStrip';
import { GoalsModule } from './GoalsModule';
import { PrioritiesModule } from './PrioritiesModule';
import { HabitsDueWidget } from './HabitsDueWidget';
import { CheckInModule } from './CheckInModule';
import { LongTermGoalsWidget } from './LongTermGoalsWidget';
import { ReadingAndSkillsWidget } from './ReadingAndSkillsWidget';
import { CustomTrackersWidget } from './CustomTrackersWidget';

interface DashboardViewProps {
  onNavigateToHabits: () => void;
  onNavigateToGoals: () => void;
  onNavigateToReading: () => void;
  onNavigateToSkills: () => void;
  onNavigateToTrackers?: () => void;
  onNavigateToVault?: () => void;
}

export function DashboardView({
  onNavigateToHabits,
  onNavigateToGoals,
  onNavigateToReading,
  onNavigateToSkills,
  onNavigateToTrackers,
  onNavigateToVault,
}: DashboardViewProps) {
  const { data, selectedDate, setSelectedDate } = useLifeStore();
  const todayKey = getTodayKey();
  const isToday = selectedDate === todayKey;
  const cfg = data.workspaceConfig;

  const dayGoals = data.goals.filter((g) => !g.archived && g.date === selectedDate);
  const goalsDone = dayGoals.filter((g) => g.completed).length;

  const dayPriorities = data.prioritiesByDate[selectedDate] ?? [];
  const prioritiesDone = dayPriorities.filter((p) => p.completed).length;

  const dueHabits = data.habits.filter(
    (h) => isHabitDueOnDate(h, selectedDate) && isHabitVisibleInMode(h, cfg.lifeMode)
  );
  const habitsDone = dueHabits.filter((h) => h.completedDates.includes(selectedDate)).length;

  const checkIn = data.checkInsByDate[selectedDate];

  const readyLettersCount = data.futureLetters.filter(
    (l) => !l.openedAt && l.unlockDate <= todayKey
  ).length;

  const totalCount = dayGoals.length + dayPriorities.length + dueHabits.length;
  const doneCount = goalsDone + prioritiesDone + habitsDone;
  const intensity = totalCount > 0 ? doneCount / totalCount : 0.35;

  return (
    <div className="space-y-6">
      {/* Live Textmode ASCII Stage Header + Date Switcher */}
      <AsciiHeroBanner
        kicker={`${selectedDate}${isToday ? ' · Today' : ' · Archive'}`}
        title={formatLongDate(selectedDate)}
        intensity={intensity}
        rightSlot={
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant={isToday ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setSelectedDate(todayKey)}
              className="min-h-[40px] px-3.5"
            >
              Today
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        }
      />

      {/* Life Mode & Minimal Mode Quick Bar */}
      <LifeModeBar />

      {/* Unlocked Future Letter Notification */}
      {readyLettersCount > 0 && onNavigateToVault && isModuleEnabled(cfg, 'vault') && (
        <TextmodeFrame className="px-4 py-3 border-[var(--accent)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MailOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="text-base text-[var(--text-primary)]">
              {readyLettersCount} {readyLettersCount === 1 ? 'letter' : 'letters'} to your future
              self {readyLettersCount === 1 ? 'is' : 'are'} unlocked and ready to open.
            </span>
          </div>
          <Button variant="accent" size="sm" onClick={onNavigateToVault}>
            <span>Open Letters</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </TextmodeFrame>
      )}

      {/* Top Summary Strip */}
      <DailySummaryStrip
        goalsDone={goalsDone}
        goalsTotal={dayGoals.length}
        prioritiesDone={prioritiesDone}
        prioritiesTotal={dayPriorities.length}
        habitsDone={habitsDone}
        habitsDue={dueHabits.length}
        checkIn={checkIn}
      />

      {/* Main 2-Column Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <PrioritiesModule />
          <GoalsModule />
        </div>
        <div className="lg:col-span-5 space-y-5">
          <HabitsDueWidget onNavigateToHabits={onNavigateToHabits} />
          <CheckInModule />
        </div>
      </div>

      {/* Custom Trackers Quick Widget */}
      {onNavigateToTrackers && isModuleEnabled(cfg, 'trackers') && (
        <CustomTrackersWidget onNavigateToTrackers={onNavigateToTrackers} />
      )}

      {/* Long-Term Goals Progress Overview */}
      <LongTermGoalsWidget onNavigateToGoals={onNavigateToGoals} />

      {/* Daily Reading Goal & Skills Progress Overview */}
      <ReadingAndSkillsWidget
        onNavigateToReading={onNavigateToReading}
        onNavigateToSkills={onNavigateToSkills}
      />
    </div>
  );
}
