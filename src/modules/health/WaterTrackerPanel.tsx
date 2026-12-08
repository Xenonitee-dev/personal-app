import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Droplets, Minus, Pencil, Plus, X } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface WaterTrackerPanelProps {
  dateKey: string;
  onFeedback: (msg: string) => void;
}

export function WaterTrackerPanel({ dateKey, onFeedback }: WaterTrackerPanelProps) {
  const { data, adjustWaterIntake, setWaterIntake, setWaterGoalMl } = useLifeStore();
  const goalMl = data.health.waterGoalMl;
  const currentMl = data.health.waterByDate[dateKey] ?? 0;
  const pct = goalMl > 0 ? Math.min(100, Math.round((currentMl / goalMl) * 100)) : 0;

  const [customMl, setCustomMl] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(goalMl));

  const cupSize = 250;
  const totalCups = Math.max(4, Math.min(12, Math.round(goalMl / cupSize)));
  const filledCups = Math.floor(currentMl / cupSize);

  const handleAdjust = (delta: number) => {
    adjustWaterIntake(dateKey, delta);
    onFeedback(
      `${delta > 0 ? 'Added' : 'Removed'} ${Math.abs(delta)} ml water (${formatShortDate(
        dateKey
      )}).`
    );
  };

  const handleCustomAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseInt(customMl, 10);
    if (!Number.isFinite(val) || val <= 0) return;
    handleAdjust(val);
    setCustomMl('');
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseInt(goalInput, 10);
    if (!Number.isFinite(val) || val < 500) return;
    setWaterGoalMl(val);
    setEditingGoal(false);
    onFeedback(`Daily water target updated to ${val.toLocaleString()} ml.`);
  };

  return (
    <TextmodeFrame className="p-5 flex flex-col justify-between gap-4">
      <SectionHeader
        index="04"
        title="Daily Water Intake"
        meta={`${currentMl.toLocaleString()} / ${goalMl.toLocaleString()} ml`}
        action={
          !editingGoal ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setGoalInput(String(goalMl));
                setEditingGoal(true);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Goal</span>
            </Button>
          ) : undefined
        }
      />

      {editingGoal && (
        <form
          onSubmit={handleSaveGoal}
          className="p-3 surface-subtle flex flex-wrap items-center gap-2"
        >
          <label htmlFor="water-goal-input" className="text-sm text-[var(--text-secondary)]">
            Daily target (ml):
          </label>
          <input
            id="water-goal-input"
            type="number"
            min="500"
            max="10000"
            step="250"
            autoFocus
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className="w-28 min-h-[36px] px-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
          />
          <Button type="submit" variant="primary" size="sm">
            <Check className="w-3.5 h-3.5" />
            <span>Save</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEditingGoal(false)}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </form>
      )}

      {/* Primary Readout & Animated Progress */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2 tnum">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl leading-none text-[var(--text-primary)]">
              {(currentMl / 1000).toFixed(2)} L
            </span>
            <span className="text-base text-[var(--text-muted)]">
              ({filledCups}/{totalCups} glasses)
            </span>
          </div>
          <span
            className={`text-lg ${
              pct >= 100 ? 'text-[var(--success)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {pct >= 100 ? 'Goal met' : `${Math.max(0, goalMl - currentMl).toLocaleString()} ml left`}
          </span>
        </div>

        <ProgressBar
          value={pct}
          label="Daily hydration progress"
          accent={pct >= 100}
          showBlocks
          blockCount={16}
        />

        {/* Interactive 250 ml Glass Grid */}
        <div
          className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 pt-1"
          role="group"
          aria-label="Tap a glass to set water intake"
        >
          {Array.from({ length: totalCups }, (_, idx) => {
            const cupNum = idx + 1;
            const targetMl = cupNum * cupSize;
            const filled = currentMl >= targetMl;
            return (
              <motion.button
                key={cupNum}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                aria-pressed={filled}
                aria-label={`Set water intake to ${targetMl} ml (${cupNum} glasses)`}
                onClick={() => {
                  const next = filled && currentMl === targetMl ? targetMl - cupSize : targetMl;
                  setWaterIntake(dateKey, next);
                }}
                className={`min-h-[42px] border flex flex-col items-center justify-center gap-0.5 cursor-pointer interactive-transition ${
                  filled
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Droplets
                  className={`w-3.5 h-3.5 ${
                    filled ? 'text-[var(--cat-learning)]' : 'opacity-50'
                  }`}
                />
                <span className="text-xs tnum leading-none">{cupNum}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Quick Increment & Custom Entry Controls */}
      <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" onClick={() => handleAdjust(250)}>
          <Plus className="w-3.5 h-3.5" />
          <span>250 ml</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleAdjust(500)}>
          <Plus className="w-3.5 h-3.5" />
          <span>500 ml</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={currentMl <= 0}
          onClick={() => handleAdjust(-250)}
        >
          <Minus className="w-3.5 h-3.5" />
          <span>250 ml</span>
        </Button>

        <form onSubmit={handleCustomAdd} className="flex items-center gap-1.5 flex-1 min-w-[150px]">
          <input
            type="number"
            min="10"
            step="50"
            value={customMl}
            onChange={(e) => setCustomMl(e.target.value)}
            placeholder="Custom ml"
            aria-label="Custom water amount in ml"
            className="flex-1 min-w-0 min-h-[36px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
          />
          <Button type="submit" variant="secondary" size="sm" disabled={!customMl}>
            Add
          </Button>
        </form>
      </div>
    </TextmodeFrame>
  );
}
