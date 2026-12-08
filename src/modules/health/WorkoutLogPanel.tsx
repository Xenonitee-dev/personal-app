import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  WORKOUT_CATEGORIES,
  type WorkoutCategory,
  type WorkoutLog,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getWorkoutVolume } from '../../storage/healthStore';
import { formatShortDate } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface WorkoutLogPanelProps {
  onOpenNew: () => void;
  onEdit: (workout: WorkoutLog) => void;
  onDelete: (workout: WorkoutLog) => void;
}

export function WorkoutLogPanel({
  onOpenNew,
  onEdit,
  onDelete,
}: WorkoutLogPanelProps) {
  const { data } = useLifeStore();
  const [catFilter, setCatFilter] = useState<'all' | WorkoutCategory>('all');

  const sortedWorkouts = useMemo(() => {
    return [...data.health.workouts]
      .filter((w) => catFilter === 'all' || w.category === catFilter)
      .sort((a, b) => {
        const cmp = b.date.localeCompare(a.date);
        if (cmp !== 0) return cmp;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [data.health.workouts, catFilter]);

  const totalMinutes = sortedWorkouts.reduce((s, w) => s + w.durationMin, 0);

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="01"
        title="Workout Log"
        meta={`${sortedWorkouts.length} entries · ${totalMinutes} min total`}
        action={
          <Button variant="primary" size="sm" onClick={onOpenNew}>
            <Plus className="w-3.5 h-3.5" />
            <span>Log workout</span>
          </Button>
        }
      />

      {/* Category Filter */}
      <div
        className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[var(--border-hairline)]"
        role="group"
        aria-label="Filter workouts by category"
      >
        {(['all', ...WORKOUT_CATEGORIES] as const).map((cat) => {
          const active = catFilter === cat;
          return (
            <motion.button
              key={cat}
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              aria-pressed={active}
              onClick={() => setCatFilter(cat)}
              className={`min-h-[34px] px-3 text-base leading-none border cursor-pointer interactive-transition ${
                active
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {cat === 'all' ? 'All' : cat}
            </motion.button>
          );
        })}
      </div>

      {sortedWorkouts.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">
            No workouts logged in this filter yet.
          </p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Record sets, reps, weight, and duration to build your training history.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {sortedWorkouts.map((w) => {
            const volume = getWorkoutVolume(w);
            const metrics = [
              w.sets > 0 && w.reps > 0 ? `${w.sets} × ${w.reps}` : null,
              w.weightKg > 0 ? `${w.weightKg} kg` : 'Bodyweight',
              w.durationMin > 0 ? `${w.durationMin} min` : null,
              volume > 0 ? `${volume.toLocaleString()} kg vol` : null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <li
                key={w.id}
                className="py-3 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-sm text-[var(--text-muted)]">
                    <span className="text-[var(--cat-health)]">{w.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tnum">{formatShortDate(w.date)}</span>
                  </div>
                  <p className="text-xl leading-tight text-[var(--text-primary)]">
                    {w.exercise}
                  </p>
                  <p className="text-base text-[var(--text-secondary)] tnum">{metrics}</p>
                  {w.note && (
                    <p className="text-sm text-[var(--text-muted)]">{w.note}</p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit workout ${w.exercise}`}
                    onClick={() => onEdit(w)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete workout ${w.exercise}`}
                    onClick={() => onDelete(w)}
                    className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </TextmodeFrame>
  );
}
