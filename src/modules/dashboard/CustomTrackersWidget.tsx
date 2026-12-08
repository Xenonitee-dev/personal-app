import React from 'react';
import { ArrowRight, Check, Minus, Plus, Star } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { isTrackerVisibleInMode } from '../../storage/personalizationStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';

interface CustomTrackersWidgetProps {
  onNavigateToTrackers: () => void;
}

export function CustomTrackersWidget({ onNavigateToTrackers }: CustomTrackersWidgetProps) {
  const { data, selectedDate, logCustomTrackerEntry, clearCustomTrackerEntry } = useLifeStore();

  const activeTrackers = data.customTrackers
    .filter((t) => isTrackerVisibleInMode(t, data.workspaceConfig.lifeMode))
    .slice(0, 4);

  if (activeTrackers.length === 0) return null;

  const loggedToday = activeTrackers.filter(
    (t) => (t.entriesByDate[selectedDate]?.value ?? 0) > 0
  ).length;

  return (
    <TextmodeFrame className="p-5 space-y-3">
      <SectionHeader
        index="05"
        title="Custom Trackers"
        meta={`${loggedToday}/${activeTrackers.length} logged`}
        action={
          <Button variant="ghost" size="sm" onClick={onNavigateToTrackers}>
            <span>All trackers</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {activeTrackers.map((tracker) => {
          const val = tracker.entriesByDate[selectedDate]?.value ?? 0;
          return (
            <div
              key={tracker.id}
              className="p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-col justify-between gap-2.5"
            >
              <div>
                <p className="text-lg leading-tight text-[var(--text-primary)] truncate">
                  {tracker.name}
                </p>
                <p className="text-xs text-[var(--text-muted)] tnum mt-0.5">
                  {tracker.target
                    ? `Goal ${tracker.target}${tracker.unit ? ` ${tracker.unit}` : ''}`
                    : tracker.unit || 'Daily log'}
                </p>
              </div>

              {tracker.kind === 'boolean' && (
                <button
                  type="button"
                  onClick={() =>
                    val > 0
                      ? clearCustomTrackerEntry(tracker.id, selectedDate)
                      : logCustomTrackerEntry(tracker.id, selectedDate, 1)
                  }
                  className={`min-h-[34px] px-2.5 border text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer interactive-transition ${
                    val > 0
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{val > 0 ? 'Done' : 'Log'}</span>
                </button>
              )}

              {(tracker.kind === 'count' || tracker.kind === 'number') && (
                <div className="inline-flex items-center justify-between border border-[var(--border-strong)] bg-[var(--bg-subtle)]">
                  <button
                    type="button"
                    aria-label={`Decrease ${tracker.name}`}
                    onClick={() => {
                      const next = Math.max(0, val - 1);
                      if (next === 0) clearCustomTrackerEntry(tracker.id, selectedDate);
                      else logCustomTrackerEntry(tracker.id, selectedDate, next);
                    }}
                    className="min-h-[34px] w-8 inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-base tnum text-[var(--text-primary)] px-2">
                    {val}
                    {tracker.unit ? ` ${tracker.unit}` : ''}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${tracker.name}`}
                    onClick={() => logCustomTrackerEntry(tracker.id, selectedDate, val + 1)}
                    className="min-h-[34px] w-8 inline-flex items-center justify-center bg-[var(--invert-bg)] text-[var(--invert-fg)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {tracker.kind === 'rating' && (
                <div className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => logCustomTrackerEntry(tracker.id, selectedDate, star)}
                      className={`min-h-[34px] inline-flex items-center justify-center text-xs tnum cursor-pointer ${
                        val === star
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <Star className="w-3 h-3 mr-0.5" />
                      {star}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </TextmodeFrame>
  );
}
