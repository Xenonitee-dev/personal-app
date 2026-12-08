import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckSquare,
  FileText,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  PROJECT_STAGES,
  type ProjectItem,
  type ProjectStage,
} from '../../types/life';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import {
  evaluateEffortPotential,
  getProjectTaskStats,
} from '../../storage/projectsStore';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { MOTION_EASE, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface PipelineBoardViewProps {
  items: ProjectItem[];
  onMoveStage: (item: ProjectItem, stage: ProjectStage) => void;
  onOpenItem: (item: ProjectItem) => void;
  onArchiveItem: (item: ProjectItem) => void;
  onDeleteItem: (item: ProjectItem) => void;
  onAddInStage: (stage: ProjectStage) => void;
}

const STAGE_ORDER: ProjectStage[] = ['idea', 'researching', 'building', 'launched'];

export function PipelineBoardView({
  items,
  onMoveStage,
  onOpenItem,
  onArchiveItem,
  onDeleteItem,
  onAddInStage,
}: PipelineBoardViewProps) {
  const prefersReduced = useReducedMotion();
  const today = getTodayKey();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProjectStage | null>(null);

  const handleDropOnStage = (e: React.DragEvent, targetStage: ProjectStage) => {
    e.preventDefault();
    setDragOverStage(null);
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    if (!id) return;
    const found = items.find((i) => i.id === id);
    if (!found || found.stage === targetStage) return;
    onMoveStage(found, targetStage);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {PROJECT_STAGES.map((stageObj, stageIdx) => {
        const colItems = items
          .filter((i) => i.stage === stageObj.id)
          .sort(
            (a, b) =>
              evaluateEffortPotential(b.effort, b.potential).priorityScore -
              evaluateEffortPotential(a.effort, a.potential).priorityScore
          );
        const isDropTarget = dragOverStage === stageObj.id;

        return (
          <section
            key={stageObj.id}
            aria-label={`${stageObj.label} stage`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverStage !== stageObj.id) setDragOverStage(stageObj.id);
            }}
            onDragLeave={() => {
              if (dragOverStage === stageObj.id) setDragOverStage(null);
            }}
            onDrop={(e) => handleDropOnStage(e, stageObj.id)}
            className={`border bg-[var(--bg-surface)] flex flex-col min-w-0 interactive-transition ${
              isDropTarget
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border-strong)]'
            }`}
          >
            {/* Stage Column Header */}
            <div className="px-3.5 py-3 border-b border-[var(--border-strong)] bg-[var(--bg-subtle)]/55 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm text-[var(--accent)] tnum">{stageObj.index}</span>
                  <h2 className="text-xl leading-none text-[var(--text-primary)] truncate">
                    {stageObj.label}
                  </h2>
                  <span className="text-sm text-[var(--text-muted)] tnum">
                    ({colItems.length})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onAddInStage(stageObj.id)}
                aria-label={`Add item to ${stageObj.label}`}
                className="min-h-[30px] min-w-[30px] flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Cards Stack */}
            <div className="p-3 space-y-3 min-h-[180px]">
              {colItems.length === 0 ? (
                <div className="py-8 px-3 border border-dashed border-[var(--border-rule)] text-center space-y-2">
                  <p className="text-sm text-[var(--text-muted)]">
                    {isDropTarget
                      ? `Drop to move to ${stageObj.label}`
                      : `No items in ${stageObj.label}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddInStage(stageObj.id)}
                    className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                  >
                    + Add here
                  </button>
                </div>
              ) : (
                colItems.map((item) => {
                  const score = evaluateEffortPotential(item.effort, item.potential);
                  const taskStats = getProjectTaskStats(item);
                  const isDragging = draggingId === item.id;
                  const isOverdue = Boolean(
                    item.deadline && item.deadline < today && item.stage !== 'launched'
                  );
                  const prevStage = stageIdx > 0 ? STAGE_ORDER[stageIdx - 1] : null;
                  const nextStage =
                    stageIdx < STAGE_ORDER.length - 1 ? STAGE_ORDER[stageIdx + 1] : null;

                  return (
                    <motion.article
                      key={item.id}
                      layout={!prefersReduced}
                      transition={{ duration: 0.22, ease: MOTION_EASE }}
                      draggable
                      onDragStart={(e) => {
                        const de = e as unknown as React.DragEvent;
                        de.dataTransfer.setData('text/plain', item.id);
                        de.dataTransfer.effectAllowed = 'move';
                        setDraggingId(item.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverStage(null);
                      }}
                      className={`border border-[var(--border-rule)] bg-[var(--bg-canvas)] flex flex-col justify-between min-w-0 overflow-hidden transition-opacity ${
                        isDragging ? 'opacity-45' : 'opacity-100'
                      }`}
                    >
                      {/* Clickable Main Body */}
                      <motion.button
                        type="button"
                        whileTap={prefersReduced ? undefined : TAP_PRESS}
                        transition={TRANSITION_FAST}
                        onClick={() => onOpenItem(item)}
                        className="w-full text-left p-3 space-y-2.5 cursor-pointer group hover:bg-[var(--bg-subtle)]/40 interactive-transition"
                      >
                        {/* Quiet 1-line unboxed kicker */}
                        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1 min-w-0 truncate">
                            <GripVertical
                              className="hidden md:inline-block w-3 h-3 shrink-0 cursor-grab"
                              aria-hidden="true"
                            />
                            <span
                              className={
                                item.kind === 'business'
                                  ? 'text-[var(--accent)]'
                                  : 'text-[var(--text-muted)]'
                              }
                            >
                              {item.kind === 'business' ? 'Business' : item.category}
                            </span>
                            {item.kind === 'business' && item.businessModel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{item.businessModel}</span>
                              </>
                            )}
                          </span>
                          <span
                            className={`tnum shrink-0 ${
                              score.quadrant === 'Quick Win'
                                ? 'text-[var(--accent)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {score.quadrant}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-lg leading-tight text-[var(--text-primary)] group-hover:underline line-clamp-2">
                            {item.title}
                          </h3>
                          {item.summary && (
                            <p className="text-sm text-[var(--text-muted)] leading-snug line-clamp-2 mt-1">
                              {item.summary}
                            </p>
                          )}
                        </div>

                        {/* Effort vs Potential compact bar + metrics */}
                        <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[var(--text-muted)] tnum pt-0.5">
                          <span>
                            Effort {item.effort}/5 · Potential {item.potential}/5
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            {score.priorityScore}pt
                          </span>
                        </div>

                        {/* Task progress if any */}
                        {taskStats.total > 0 && (
                          <div className="space-y-1">
                            <ProgressBar
                              value={taskStats.percent}
                              label={`${item.title} task progress`}
                              accent={item.stage === 'launched' || taskStats.percent >= 100}
                            />
                            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                              <span className="inline-flex items-center gap-1">
                                <CheckSquare className="w-3 h-3" />
                                <span>
                                  {taskStats.done}/{taskStats.total} tasks
                                </span>
                              </span>
                              {item.notes.trim().length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <FileText className="w-3 h-3" />
                                  <span>Notes</span>
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Deadline */}
                        {item.deadline && (
                          <div
                            className={`flex items-center gap-1.5 text-xs tnum ${
                              isOverdue
                                ? 'text-[var(--accent)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            <Calendar className="w-3 h-3 shrink-0" />
                            <span>
                              Due {formatShortDate(item.deadline)}
                              {isOverdue ? ' · Overdue' : ''}
                            </span>
                          </div>
                        )}
                      </motion.button>

                      {/* Card Action Footer: Stage Move + Archive + Delete (contained at all widths) */}
                      <div className="px-2.5 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            disabled={!prevStage}
                            onClick={() => prevStage && onMoveStage(item, prevStage)}
                            aria-label={`Move ${item.title} back to ${prevStage ?? ''}`}
                            title={prevStage ? `Move to ${prevStage}` : 'First stage'}
                            className="min-h-[30px] min-w-0 px-2 flex items-center justify-center gap-1 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer interactive-transition"
                          >
                            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Prev</span>
                          </button>
                          <button
                            type="button"
                            disabled={!nextStage}
                            onClick={() => nextStage && onMoveStage(item, nextStage)}
                            aria-label={`Advance ${item.title} to ${nextStage ?? ''}`}
                            title={nextStage ? `Move to ${nextStage}` : 'Final stage'}
                            className="min-h-[30px] min-w-0 px-2 flex items-center justify-center gap-1 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer interactive-transition"
                          >
                            <span className="truncate">Next</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onArchiveItem(item)}
                            aria-label={`Archive ${item.title}`}
                            className="min-h-[30px] min-w-0 px-2 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                          >
                            <Archive className="w-3 h-3 shrink-0" />
                            <span className="truncate">Archive</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item)}
                            aria-label={`Delete ${item.title}`}
                            className="min-h-[30px] min-w-0 px-2 border border-[var(--accent)]/60 bg-[var(--bg-surface)] text-xs text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                          >
                            <Trash2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">Delete</span>
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
