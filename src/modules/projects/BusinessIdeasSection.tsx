import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Archive,
  ArrowRight,
  Briefcase,
  Calendar,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  BUSINESS_MODEL_SUGGESTIONS,
  EFFORT_LABELS,
  POTENTIAL_LABELS,
  PROJECT_STAGES,
  type ProjectItem,
  type ProjectStage,
  type ScoreRating,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import {
  evaluateEffortPotential,
  getProjectTaskStats,
} from '../../storage/projectsStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { MOTION_EASE } from '../../design/motion';

interface BusinessIdeasSectionProps {
  items: ProjectItem[];
  onOpenItem: (item: ProjectItem) => void;
  onEditItem: (item: ProjectItem) => void;
  onMoveStage: (item: ProjectItem, stage: ProjectStage) => void;
  onArchiveItem: (item: ProjectItem) => void;
  onDeleteItem: (item: ProjectItem) => void;
  onOpenNewModal: () => void;
  onFeedback: (msg: string) => void;
}

type BizSort = 'score' | 'potential' | 'effort' | 'deadline';

export function BusinessIdeasSection({
  items,
  onOpenItem,
  onEditItem,
  onMoveStage,
  onArchiveItem,
  onDeleteItem,
  onOpenNewModal,
  onFeedback,
}: BusinessIdeasSectionProps) {
  const { addProjectItem } = useLifeStore();
  const prefersReduced = useReducedMotion();
  const today = getTodayKey();

  const [stageFilter, setStageFilter] = useState<ProjectStage | 'all'>('all');
  const [sortBy, setSortBy] = useState<BizSort>('score');

  // Quick inline business idea capture
  const [quickTitle, setQuickTitle] = useState('');
  const [quickModel, setQuickModel] = useState('Digital Product');
  const [quickEffort, setQuickEffort] = useState<ScoreRating>(2);
  const [quickPotential, setQuickPotential] = useState<ScoreRating>(4);

  const filtered = useMemo(() => {
    const list = items.filter((item) => {
      if (item.archived || item.kind !== 'business') return false;
      if (stageFilter !== 'all' && item.stage !== stageFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'potential') return b.potential - a.potential || a.effort - b.effort;
      if (sortBy === 'effort') return a.effort - b.effort || b.potential - a.potential;
      if (sortBy === 'deadline') {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return a.deadline.localeCompare(b.deadline);
      }
      return (
        evaluateEffortPotential(b.effort, b.potential).priorityScore -
        evaluateEffortPotential(a.effort, a.potential).priorityScore
      );
    });
  }, [items, stageFilter, sortBy]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const created = addProjectItem({
      kind: 'business',
      title: quickTitle,
      summary: '',
      stage: 'idea',
      category: 'Product',
      notes: '',
      deadline: null,
      effort: quickEffort,
      potential: quickPotential,
      businessModel: quickModel,
      targetAudience: '',
      tags: ['business'],
    });
    if (created) {
      setQuickTitle('');
      onFeedback(`Captured business idea "${created.title}".`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Quick Business Idea Capture Bar */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-3">
        <SectionHeader
          index="01"
          title="Quick Business Idea Capture"
          meta="Log a venture concept with model and effort vs. potential score"
          action={
            <Button variant="accent" size="sm" onClick={onOpenNewModal}>
              <Plus className="w-3.5 h-3.5" />
              <span>Full form</span>
            </Button>
          }
        />

        <form
          onSubmit={handleQuickAdd}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
        >
          <div className="md:col-span-5">
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Business idea
            </label>
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="e.g., Niche micro-SaaS for clinic bookings..."
              className="w-full min-h-[40px] px-3 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Business model
            </label>
            <select
              value={quickModel}
              onChange={(e) => setQuickModel(e.target.value)}
              className="w-full min-h-[40px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            >
              {BUSINESS_MODEL_SUGGESTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 md:col-span-2">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Effort
              </label>
              <select
                value={quickEffort}
                onChange={(e) => setQuickEffort(Number(e.target.value) as ScoreRating)}
                className="w-full min-h-[40px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              >
                {([1, 2, 3, 4, 5] as ScoreRating[]).map((r) => (
                  <option key={r} value={r}>
                    E{r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Potential
              </label>
              <select
                value={quickPotential}
                onChange={(e) => setQuickPotential(Number(e.target.value) as ScoreRating)}
                className="w-full min-h-[40px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              >
                {([1, 2, 3, 4, 5] as ScoreRating[]).map((r) => (
                  <option key={r} value={r}>
                    P{r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <Button type="submit" variant="primary" size="md" className="w-full min-h-[40px]">
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </Button>
          </div>
        </form>
      </TextmodeFrame>

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter business ideas by stage"
        >
          <button
            type="button"
            aria-pressed={stageFilter === 'all'}
            onClick={() => setStageFilter('all')}
            className={`min-h-[34px] px-3 text-sm border cursor-pointer interactive-transition ${
              stageFilter === 'all'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            All stages
          </button>
          {PROJECT_STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              aria-pressed={stageFilter === st.id}
              onClick={() => setStageFilter(st.id)}
              className={`min-h-[34px] px-3 text-sm border cursor-pointer interactive-transition ${
                stageFilter === st.id
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-[var(--text-muted)]">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as BizSort)}
            aria-label="Sort business ideas"
            className="min-h-[36px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
          >
            <option value="score">Best Effort / Potential</option>
            <option value="potential">Highest Potential</option>
            <option value="effort">Lowest Effort</option>
            <option value="deadline">Earliest Deadline</option>
          </select>
        </div>
      </div>

      {/* Business Ideas Grid */}
      {filtered.length === 0 ? (
        <TextmodeFrame className="p-10 text-center space-y-3">
          <Briefcase className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
          <p className="text-xl text-[var(--text-secondary)]">
            No active business ideas match this filter.
          </p>
          <Button variant="accent" size="md" onClick={onOpenNewModal}>
            <Plus className="w-4 h-4" />
            <span>Add business idea</span>
          </Button>
        </TextmodeFrame>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const evalScore = evaluateEffortPotential(item.effort, item.potential);
            const taskStats = getProjectTaskStats(item);
            const isOverdue = Boolean(
              item.deadline && item.deadline < today && item.stage !== 'launched'
            );

            return (
              <motion.div
                key={item.id}
                layout={!prefersReduced}
                transition={{ duration: 0.22, ease: MOTION_EASE }}
              >
                <TextmodeFrame className="p-4 sm:p-5 flex flex-col justify-between gap-4 h-full min-w-0 overflow-hidden">
                  <div className="space-y-3">
                    {/* Top Metadata Line */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                      <span className="truncate">
                        <span className="text-[var(--accent)]">
                          {item.businessModel || 'Business Idea'}
                        </span>
                        {item.targetAudience ? ` · ${item.targetAudience}` : ''}
                      </span>
                      <span
                        className={`tnum shrink-0 ${
                          evalScore.quadrant === 'Quick Win'
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {evalScore.quadrant} · {evalScore.priorityScore}/100
                      </span>
                    </div>

                    {/* Title & Summary */}
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenItem(item)}
                        className="text-left text-2xl leading-tight text-[var(--text-primary)] hover:underline cursor-pointer"
                      >
                        {item.title}
                      </button>
                      {item.summary && (
                        <p className="text-base text-[var(--text-secondary)] leading-snug mt-1">
                          {item.summary}
                        </p>
                      )}
                    </div>

                    {/* Effort vs Potential Bars */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                          <span>Effort</span>
                          <span>
                            {item.effort}/5 · {EFFORT_LABELS[item.effort]}
                          </span>
                        </div>
                        <ProgressBar
                          value={item.effort * 20}
                          label="Effort level"
                          showBlocks
                          blockCount={5}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                          <span>Potential</span>
                          <span>
                            {item.potential}/5 · {POTENTIAL_LABELS[item.potential]}
                          </span>
                        </div>
                        <ProgressBar
                          value={item.potential * 20}
                          label="Potential level"
                          accent
                          showBlocks
                          blockCount={5}
                        />
                      </div>
                    </div>

                    {/* Tasks & Deadline Metadata */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-muted)] tnum">
                      <span>
                        Tasks {taskStats.done}/{taskStats.total}
                      </span>
                      {item.deadline && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isOverdue ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>
                              Due {formatShortDate(item.deadline)}
                              {isOverdue ? ' (Overdue)' : ''}
                            </span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Card Footer: Stage Select + Open / Edit / Archive */}
                  <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={item.stage}
                        onChange={(e) =>
                          onMoveStage(item, e.target.value as ProjectStage)
                        }
                        aria-label={`Stage for ${item.title}`}
                        className="min-h-[36px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] cursor-pointer"
                      >
                        {PROJECT_STAGES.map((st) => (
                          <option key={st.id} value={st.id}>
                            Stage: {st.label}
                          </option>
                        ))}
                      </select>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onOpenItem(item)}
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        className="min-h-[34px] min-w-0 px-2 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                      >
                        <Edit3 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onArchiveItem(item)}
                        className="min-h-[34px] min-w-0 px-2 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                      >
                        <Archive className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Archive</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item)}
                        aria-label={`Delete ${item.title}`}
                        className="min-h-[34px] min-w-0 px-2 border border-[var(--accent)]/60 bg-[var(--bg-surface)] text-xs sm:text-sm text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Delete</span>
                      </button>
                    </div>
                  </div>
                </TextmodeFrame>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
