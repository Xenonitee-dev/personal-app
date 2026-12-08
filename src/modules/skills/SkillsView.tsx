import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Edit3,
  Play,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { SkillItem } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeSkillProgress,
  computeSkillStreak,
  getSkillTotalHours,
} from '../../storage/skillsStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { TAP_PRESS, TRANSITION_FAST, pageVariants } from '../../design/motion';
import { SKILL_COLOR_CLASSES, SkillIcon } from './SkillIcon';
import { SkillFormModal } from './SkillFormModal';
import { SkillDetailPanel } from './SkillDetailPanel';

function formatShortClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(
    2,
    '0'
  )}`;
}

export function SkillsView() {
  const {
    data,
    activePracticeTimer,
    startSkillTimer,
    stopAndSaveSkillTimer,
    archiveSkill,
    restoreSkill,
    deleteSkill,
    restoreDeletedSkill,
  } = useLifeStore();

  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillItem | null>(null);
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState<SkillItem | null>(null);
  const [undoSkill, setUndoSkill] = useState<SkillItem | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!activePracticeTimer?.running) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [activePracticeTimer?.running]);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!undoSkill) return;
    const t = window.setTimeout(() => setUndoSkill(null), 8000);
    return () => window.clearTimeout(t);
  }, [undoSkill]);

  const handleConfirmDeleteSkill = () => {
    if (!confirmDeleteSkill) return;
    const target = confirmDeleteSkill;
    deleteSkill(target.id);
    if (selectedSkillId === target.id) setSelectedSkillId(null);
    setUndoSkill(target);
    setConfirmDeleteSkill(null);
    setFeedback(`Deleted "${target.name}".`);
  };

  const activeSkills = useMemo(
    () => data.skills.skills.filter((s) => !s.archived),
    [data.skills.skills]
  );
  const archivedSkills = useMemo(
    () => data.skills.skills.filter((s) => s.archived),
    [data.skills.skills]
  );

  const visibleSkills = showArchived ? archivedSkills : activeSkills;

  const selectedSkill = useMemo(
    () =>
      selectedSkillId
        ? data.skills.skills.find((s) => s.id === selectedSkillId) ?? null
        : null,
    [selectedSkillId, data.skills.skills]
  );

  const summary = useMemo(() => {
    const totalHours =
      Math.round(
        activeSkills.reduce((sum, s) => sum + getSkillTotalHours(s), 0) * 10
      ) / 10;
    const bestStreak = activeSkills.reduce(
      (max, s) => Math.max(max, computeSkillStreak(s)),
      0
    );
    const portfolioCount = data.skills.skills.reduce(
      (sum, s) => sum + s.portfolio.length,
      0
    );
    const avgPct =
      activeSkills.length > 0
        ? Math.round(
            activeSkills.reduce((sum, s) => sum + computeSkillProgress(s).percent, 0) /
              activeSkills.length
          )
        : 0;
    return { totalHours, bestStreak, portfolioCount, avgPct };
  }, [activeSkills, data.skills.skills]);

  const runningSkill = activePracticeTimer
    ? data.skills.skills.find((s) => s.id === activePracticeTimer.skillId) ?? null
    : null;
  const runningElapsedMs = activePracticeTimer
    ? activePracticeTimer.accumulatedMs +
      (activePracticeTimer.running && activePracticeTimer.startedAt !== null
        ? Math.max(0, nowTick - activePracticeTimer.startedAt)
        : 0)
    : 0;

  return (
    <div className="space-y-5">
      {!selectedSkill && (
        <AsciiHeroBanner
          kicker={`CRAFT · ${activeSkills.length} ACTIVE SKILLS · ${summary.totalHours}H LOGGED`}
          title="Skills"
          italicSuffix="& Practice"
          intensity={Math.max(0.25, summary.avgPct / 100)}
          rightSlot={
            <Button
              variant="accent"
              size="md"
              onClick={() => {
                setEditingSkill(null);
                setFormOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Add skill</span>
            </Button>
          }
        />
      )}

      {/* Global Running Timer Strip when viewing overview */}
      {!selectedSkill && runningSkill && activePracticeTimer && (
        <div className="px-4 py-3 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Timer className="w-4 h-4 text-[var(--accent)]" />
            <span className="text-lg">
              Practicing: {runningSkill.name}
            </span>
            <span className="text-xl text-[var(--accent)] tnum">
              {formatShortClock(runningElapsedMs)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSkillId(runningSkill.id)}
              className="min-h-[34px] px-3 border border-[var(--invert-fg)]/40 text-base cursor-pointer hover:bg-[var(--invert-fg)] hover:text-[var(--invert-bg)] interactive-transition"
            >
              Open skill
            </button>
            <button
              type="button"
              onClick={() => {
                const saved = stopAndSaveSkillTimer();
                if (saved) {
                  setFeedback(`Saved ${saved.durationMinutes}m for "${runningSkill.name}".`);
                }
              }}
              className="min-h-[34px] px-3 bg-[var(--accent)] text-[var(--accent-fg)] text-base inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop & Save</span>
            </button>
          </div>
        </div>
      )}

      {/* Feedback / Undo Delete Banner */}
      <AnimatePresence>
        {(undoSkill || feedback) && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-base">{feedback || `Deleted "${undoSkill?.name}".`}</span>
            <div className="flex items-center gap-2">
              {undoSkill && (
                <button
                  type="button"
                  onClick={() => {
                    restoreDeletedSkill(undoSkill);
                    setFeedback(`Restored "${undoSkill.name}".`);
                    setUndoSkill(null);
                  }}
                  className="min-h-[32px] px-3 bg-[var(--accent)] text-[var(--accent-fg)] text-base inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setUndoSkill(null);
                }}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {selectedSkill ? (
          <motion.div
            key={`skill_${selectedSkill.id}`}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <SkillDetailPanel
              skill={selectedSkill}
              onBack={() => setSelectedSkillId(null)}
              onEditSkill={(sk) => {
                setEditingSkill(sk);
                setFormOpen(true);
              }}
              onRequestDeleteSkill={(sk) => setConfirmDeleteSkill(sk)}
              onFeedback={setFeedback}
            />
          </motion.div>
        ) : (
          <motion.div
            key="skills_list"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="space-y-5"
          >
            {/* Summary Strip */}
            <TextmodeFrame className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]">
              <div className="p-4">
                <p className="text-sm text-[var(--text-muted)]">Active skills</p>
                <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
                  {activeSkills.length}
                </p>
                <p className="text-sm text-[var(--text-muted)] tnum mt-1">
                  {archivedSkills.length} archived
                </p>
              </div>
              <div className="p-4">
                <p className="text-sm text-[var(--text-muted)]">Total practice</p>
                <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
                  {summary.totalHours}h
                </p>
                <p className="text-sm text-[var(--text-muted)] tnum mt-1">
                  {summary.avgPct}% avg progress
                </p>
              </div>
              <div className="p-4">
                <p className="text-sm text-[var(--text-muted)]">Top streak</p>
                <p className="text-3xl leading-none text-[var(--accent)] tnum mt-1.5">
                  {summary.bestStreak}d
                </p>
                <p className="text-sm text-[var(--text-muted)] mt-1">Active daily rhythm</p>
              </div>
              <div className="p-4">
                <p className="text-sm text-[var(--text-muted)]">Portfolio works</p>
                <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
                  {summary.portfolioCount}
                </p>
                <p className="text-sm text-[var(--text-muted)] mt-1">Stored in IndexedDB</p>
              </div>
            </TextmodeFrame>

            {/* Active / Archived Switcher */}
            <div className="flex items-center justify-between gap-3">
              <div
                className="inline-grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
                role="tablist"
                aria-label="Filter skills"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!showArchived}
                  onClick={() => setShowArchived(false)}
                  className={`min-h-[40px] px-4 text-base cursor-pointer interactive-transition ${
                    !showArchived
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  Active ({activeSkills.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={showArchived}
                  onClick={() => setShowArchived(true)}
                  className={`min-h-[40px] px-4 text-base cursor-pointer interactive-transition ${
                    showArchived
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  Archived ({archivedSkills.length})
                </button>
              </div>
            </div>

            {/* Skills Cards Grid */}
            {visibleSkills.length === 0 ? (
              <TextmodeFrame className="p-10 text-center space-y-3">
                <p className="text-xl text-[var(--text-secondary)]">
                  {showArchived
                    ? 'No archived skills.'
                    : 'No active skills yet. Start tracking your first craft.'}
                </p>
                {!showArchived && (
                  <Button
                    variant="accent"
                    size="md"
                    onClick={() => {
                      setEditingSkill(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add skill</span>
                  </Button>
                )}
              </TextmodeFrame>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {visibleSkills.map((skill) => {
                  const prog = computeSkillProgress(skill);
                  const streak = computeSkillStreak(skill);
                  const colorStyle =
                    SKILL_COLOR_CLASSES[skill.colorKey] ?? SKILL_COLOR_CLASSES.projects;
                  const isTimingThis = activePracticeTimer?.skillId === skill.id;

                  return (
                    <TextmodeFrame
                      key={skill.id}
                      className="p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 overflow-hidden"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-9 h-9 border border-[var(--border-strong)] bg-[var(--bg-subtle)] flex items-center justify-center shrink-0 ${colorStyle.text}`}
                            >
                              <SkillIcon iconKey={skill.iconKey} className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setSelectedSkillId(skill.id)}
                                className="text-left text-2xl leading-tight text-[var(--text-primary)] hover:underline cursor-pointer truncate block w-full"
                              >
                                {skill.name}
                              </button>
                              <p className="text-sm text-[var(--text-muted)]">
                                <span className={colorStyle.text}>{skill.category}</span> ·{' '}
                                {skill.level}
                              </p>
                            </div>
                          </div>

                          <span className="text-xl text-[var(--text-primary)] tnum shrink-0">
                            {prog.percent}%
                          </span>
                        </div>

                        {skill.goal && (
                          <p className="text-base text-[var(--text-secondary)] leading-snug line-clamp-2">
                            {skill.goal}
                          </p>
                        )}

                        <ProgressBar
                          value={prog.percent}
                          label={`${skill.name} progress`}
                          accent={isTimingThis || prog.percent >= 100}
                          showBlocks
                          blockCount={12}
                        />

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-muted)] tnum">
                          <span>
                            {prog.totalHours}h / {prog.targetHours}h
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Milestones {prog.milestonesDone}/{prog.milestonesTotal}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--accent)]">{streak}d streak</span>
                          <span aria-hidden="true">·</span>
                          <span>{skill.portfolio.length} portfolio</span>
                        </div>
                      </div>

                      {/* Card Footer — structured so every action stays strictly inside the card at all resolutions */}
                      <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {!skill.archived ? (
                            <motion.button
                              type="button"
                              whileTap={TAP_PRESS}
                              transition={TRANSITION_FAST}
                              onClick={() => {
                                if (!isTimingThis) {
                                  setNowTick(Date.now());
                                  startSkillTimer(skill.id);
                                }
                                setSelectedSkillId(skill.id);
                              }}
                              className="min-h-[38px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center gap-1.5 cursor-pointer interactive-transition"
                            >
                              <Play className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                              <span>{isTimingThis ? 'Timer running' : 'Practice'}</span>
                            </motion.button>
                          ) : (
                            <span className="text-sm text-[var(--text-muted)]">Archived skill</span>
                          )}

                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedSkillId(skill.id)}
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSkill(skill);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${skill.name}`}
                            className="min-h-[34px] min-w-0 px-2 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                          >
                            <Edit3 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Edit</span>
                          </button>

                          {skill.archived ? (
                            <button
                              type="button"
                              onClick={() => {
                                restoreSkill(skill.id);
                                setFeedback(`Restored "${skill.name}".`);
                              }}
                              aria-label={`Restore ${skill.name}`}
                              className="min-h-[34px] min-w-0 px-2 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                            >
                              <ArchiveRestore className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Restore</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                archiveSkill(skill.id);
                                setFeedback(`Archived "${skill.name}".`);
                              }}
                              aria-label={`Archive ${skill.name}`}
                              className="min-h-[34px] min-w-0 px-2 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                            >
                              <Archive className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Archive</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSkill(skill)}
                            aria-label={`Delete ${skill.name}`}
                            className="min-h-[34px] min-w-0 px-2 border border-[var(--accent)] bg-transparent text-xs sm:text-sm text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Delete</span>
                          </button>
                        </div>
                      </div>
                    </TextmodeFrame>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <SkillFormModal
        open={formOpen}
        editingSkill={editingSkill}
        onClose={() => setFormOpen(false)}
        onRequestDelete={(sk) => {
          setFormOpen(false);
          setConfirmDeleteSkill(sk);
        }}
        onSaved={(_sk, msg) => setFeedback(msg)}
      />

      {/* Delete Skill Confirmation Modal */}
      <Modal
        open={Boolean(confirmDeleteSkill)}
        onClose={() => setConfirmDeleteSkill(null)}
        title="Delete Skill"
        subtitle="You can immediately undo this action from the notification bar."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-lg text-[var(--text-primary)] leading-snug">
            Delete “{confirmDeleteSkill?.name}” along with its milestones, practice logs, and
            portfolio items?
          </p>
          <div className="pt-2 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="md"
              onClick={() => setConfirmDeleteSkill(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" size="md" onClick={handleConfirmDeleteSkill}>
              Delete skill
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
