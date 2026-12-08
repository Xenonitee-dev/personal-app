import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Check,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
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
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface ProjectDetailModalProps {
  item: ProjectItem | null;
  onClose: () => void;
  onRequestEdit: (item: ProjectItem) => void;
  onRequestArchive: (item: ProjectItem) => void;
  onRequestRestore: (item: ProjectItem) => void;
  onRequestDelete: (item: ProjectItem) => void;
  onNavigateCalendar?: () => void;
  onFeedback: (msg: string) => void;
}

const RATINGS: ScoreRating[] = [1, 2, 3, 4, 5];

export function ProjectDetailModal({
  item,
  onClose,
  onRequestEdit,
  onRequestArchive,
  onRequestRestore,
  onRequestDelete,
  onNavigateCalendar,
  onFeedback,
}: ProjectDetailModalProps) {
  const {
    moveProjectStage,
    updateProjectNotes,
    updateProjectScores,
    updateProjectDeadline,
    addProjectTask,
    toggleProjectTask,
    removeProjectTask,
  } = useLifeStore();

  const [notesDraft, setNotesDraft] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');

  useEffect(() => {
    if (!item) return;
    setNotesDraft(item.notes);
    setNotesSaved(false);
    setNewTaskTitle('');
    setNewTaskDue('');
  }, [item?.id]);

  if (!item) return null;

  const today = getTodayKey();
  const evalScore = evaluateEffortPotential(item.effort, item.potential);
  const taskStats = getProjectTaskStats(item);
  const isOverdue = Boolean(item.deadline && item.deadline < today && item.stage !== 'launched');
  const notesDirty = notesDraft !== item.notes;

  const handleStageSelect = (stage: ProjectStage) => {
    if (stage === item.stage) return;
    moveProjectStage(item.id, stage);
    const label = PROJECT_STAGES.find((s) => s.id === stage)?.label ?? stage;
    onFeedback(`Moved "${item.title}" to ${label}.`);
  };

  const handleSaveNotes = () => {
    updateProjectNotes(item.id, notesDraft);
    setNotesSaved(true);
    window.setTimeout(() => setNotesSaved(false), 1800);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const created = addProjectTask(item.id, {
      title: newTaskTitle,
      dueDate: newTaskDue || null,
    });
    if (created) {
      setNewTaskTitle('');
      setNewTaskDue('');
      if (created.dueDate) {
        onFeedback(`Added task "${created.title}" due ${formatShortDate(created.dueDate)}.`);
      }
    }
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={item.title}
      subtitle={`${item.kind === 'business' ? 'Business Idea' : 'Project'} · ${item.category}${
        item.archived ? ' · Archived' : ''
      }`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {item.summary && (
          <p className="text-lg text-[var(--text-secondary)] leading-snug">
            {item.summary}
          </p>
        )}

        {/* Business Metadata Strip (unboxed typography) */}
        {item.kind === 'business' && (item.businessModel || item.targetAudience) && (
          <div className="p-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)]/40 flex flex-wrap gap-x-6 gap-y-1.5 text-sm">
            {item.businessModel && (
              <div>
                <span className="text-[var(--text-muted)]">Model: </span>
                <span className="text-[var(--text-primary)]">{item.businessModel}</span>
              </div>
            )}
            {item.targetAudience && (
              <div>
                <span className="text-[var(--text-muted)]">Audience: </span>
                <span className="text-[var(--text-primary)]">{item.targetAudience}</span>
              </div>
            )}
          </div>
        )}

        {/* Pipeline Stage Switcher */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
            <span>Pipeline Stage</span>
            {item.tags.length > 0 && (
              <span className="truncate">
                {item.tags.map((t) => `#${t}`).join(' · ')}
              </span>
            )}
          </div>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Move item stage"
          >
            {PROJECT_STAGES.map((st) => {
              const active = item.stage === st.id;
              return (
                <motion.button
                  key={st.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  whileTap={TAP_PRESS}
                  transition={TRANSITION_FAST}
                  onClick={() => handleStageSelect(st.id)}
                  className={`min-h-[40px] px-2.5 text-base cursor-pointer interactive-transition flex items-center justify-between gap-1.5 ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span className="truncate">{st.label}</span>
                  <span
                    className={`text-xs tnum ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {st.index}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Deadline + Effort vs. Potential Live Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Deadline Box */}
          <div className="md:col-span-5 p-3.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-[var(--text-secondary)]">Deadline</span>
              {item.deadline && (
                <span
                  className={`text-xs tnum ${
                    isOverdue ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {isOverdue ? 'Overdue' : 'Synced to Calendar'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={item.deadline ?? ''}
                onChange={(e) => {
                  const next = e.target.value || null;
                  updateProjectDeadline(item.id, next);
                  onFeedback(
                    next
                      ? `Deadline set to ${formatShortDate(next)} (shown on Calendar).`
                      : 'Deadline cleared.'
                  );
                }}
                aria-label="Project deadline"
                className="flex-1 min-w-0 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
              {item.deadline && (
                <button
                  type="button"
                  onClick={() => updateProjectDeadline(item.id, null)}
                  aria-label="Clear deadline"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center border border-[var(--border-rule)] text-[var(--text-muted)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {item.deadline && onNavigateCalendar && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateCalendar();
                }}
                className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>View on Calendar</span>
              </button>
            )}
          </div>

          {/* Effort vs. Potential Live Scorer */}
          <div className="md:col-span-7 p-3.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm text-[var(--text-secondary)]">
                Effort vs. Potential
              </span>
              <span className="text-sm tnum">
                <span
                  className={
                    evalScore.quadrant === 'Quick Win'
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-primary)]'
                  }
                >
                  {evalScore.quadrant}
                </span>
                <span className="text-[var(--text-muted)]">
                  {' '}
                  · {evalScore.priorityScore}/100 ({evalScore.leverageRatio}x)
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                  <span>Effort</span>
                  <span className="tnum">
                    {item.effort}/5 ({EFFORT_LABELS[item.effort]})
                  </span>
                </div>
                <div className="grid grid-cols-5 border border-[var(--border-rule)] divide-x divide-[var(--border-rule)]">
                  {RATINGS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => updateProjectScores(item.id, r, item.potential)}
                      className={`min-h-[32px] text-sm tnum cursor-pointer interactive-transition ${
                        item.effort === r
                          ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                  <span>Potential</span>
                  <span className="tnum">
                    {item.potential}/5 ({POTENTIAL_LABELS[item.potential]})
                  </span>
                </div>
                <div className="grid grid-cols-5 border border-[var(--border-rule)] divide-x divide-[var(--border-rule)]">
                  {RATINGS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => updateProjectScores(item.id, item.effort, r)}
                      className={`min-h-[32px] text-sm tnum cursor-pointer interactive-transition ${
                        item.potential === r
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tasks Section */}
        <div className="p-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xl leading-none text-[var(--text-primary)]">Tasks</h3>
            <span className="text-sm text-[var(--text-muted)] tnum">
              {taskStats.done}/{taskStats.total} done ({taskStats.percent}%)
            </span>
          </div>

          {taskStats.total > 0 && (
            <ProgressBar
              value={taskStats.percent}
              label="Project task completion"
              accent={taskStats.percent >= 100}
              showBlocks
              blockCount={12}
            />
          )}

          {item.tasks.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-1">
              No tasks yet. Break this down into the next concrete step below.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
              {item.tasks.map((task) => {
                const taskOverdue = Boolean(
                  task.dueDate && task.dueDate < today && !task.completed
                );
                return (
                  <li
                    key={task.id}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Checkbox
                        checked={task.completed}
                        onChange={() => toggleProjectTask(item.id, task.id)}
                        ariaLabel={`Toggle task ${task.title}`}
                        accent
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-base leading-tight ${
                            task.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.dueDate && (
                          <p
                            className={`text-xs tnum mt-0.5 ${
                              taskOverdue
                                ? 'text-[var(--accent)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            Due {formatShortDate(task.dueDate)}
                            {taskOverdue ? ' · Overdue' : ' · On Calendar'}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeProjectTask(item.id, task.id)}
                      aria-label={`Remove task ${task.title}`}
                      className="min-h-[30px] min-w-[30px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer interactive-transition shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <form
            onSubmit={handleAddTask}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1"
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add next task..."
              aria-label="New project task"
              className="sm:col-span-7 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <input
              type="date"
              value={newTaskDue}
              onChange={(e) => setNewTaskDue(e.target.value)}
              aria-label="Task due date (optional)"
              title="Optional due date (shows on Calendar)"
              className="sm:col-span-3 min-h-[38px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-sm text-[var(--text-primary)] tnum"
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              className="sm:col-span-2 w-full"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </Button>
          </form>
        </div>

        {/* Notes Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xl leading-none text-[var(--text-primary)]">Notes</h3>
            <div className="flex items-center gap-2">
              {notesSaved && (
                <span className="text-sm text-[var(--success)] inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </span>
              )}
              <Button
                variant={notesDirty ? 'accent' : 'secondary'}
                size="sm"
                onClick={handleSaveNotes}
                disabled={!notesDirty}
              >
                Save notes
              </Button>
            </div>
          </div>
          <textarea
            rows={5}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={() => {
              if (notesDraft !== item.notes) {
                updateProjectNotes(item.id, notesDraft);
              }
            }}
            placeholder="Write research notes, customer insights, scope decisions, or launch plans..."
            className="w-full px-3 py-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] leading-relaxed"
          />
        </div>

        {/* Modal Footer Actions: Edit, Archive/Restore & Delete */}
        <div className="pt-3 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => onRequestEdit(item)}
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit details</span>
            </Button>
            {item.archived ? (
              <Button
                variant="accent"
                size="md"
                onClick={() => {
                  onRequestRestore(item);
                  onClose();
                }}
              >
                <ArchiveRestore className="w-4 h-4" />
                <span>Restore from archive</span>
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  onRequestArchive(item);
                  onClose();
                }}
              >
                <Archive className="w-4 h-4" />
                <span>Archive</span>
              </Button>
            )}
            <button
              type="button"
              onClick={() => onRequestDelete(item)}
              className="min-h-[40px] px-3.5 border border-[var(--accent)]/60 bg-[var(--bg-surface)] text-base text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1.5 cursor-pointer interactive-transition"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Delete</span>
            </button>
          </div>

          <Button variant="primary" size="md" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
