import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  GripVertical,
  Pause,
  Play,
  Plus,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import type { SkillItem, SkillPortfolioItem } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import {
  computeSkillProgress,
  computeSkillStreak,
  formatDurationHrsMins,
} from '../../storage/skillsStore';
import { normalizeSafeUrl } from '../../storage/mediaUtils';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { MediaAssetImage } from '../../components/ui/MediaAssetImage';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';
import { SKILL_COLOR_CLASSES, SkillIcon } from './SkillIcon';
import { SkillPracticeChart } from './SkillPracticeChart';
import { PortfolioModal } from './PortfolioModal';
import { PortfolioLightboxModal } from './PortfolioLightboxModal';

type SkillDetailTab = 'practice' | 'milestones' | 'portfolio';

interface SkillDetailPanelProps {
  skill: SkillItem;
  onBack: () => void;
  onEditSkill: (skill: SkillItem) => void;
  onRequestDeleteSkill: (skill: SkillItem) => void;
  onFeedback: (msg: string) => void;
}

function formatClockMs(ms: number): string {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')}`;
}

export function SkillDetailPanel({
  skill,
  onBack,
  onEditSkill,
  onRequestDeleteSkill,
  onFeedback,
}: SkillDetailPanelProps) {
  const {
    activePracticeTimer,
    startSkillTimer,
    pauseSkillTimer,
    resumeSkillTimer,
    stopAndSaveSkillTimer,
    discardSkillTimer,
    archiveSkill,
    restoreSkill,
    addSkillMilestone,
    toggleSkillMilestone,
    reorderSkillMilestone,
    removeSkillMilestone,
    addSkillPracticeLog,
    deleteSkillPracticeLog,
    addPortfolioItem,
    updatePortfolioItem,
    deletePortfolioItem,
  } = useLifeStore();

  const [tab, setTab] = useState<SkillDetailTab>('practice');

  // Timer tick & optional note
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [timerNote, setTimerNote] = useState('');

  // Manual practice log form
  const [logDate, setLogDate] = useState(getTodayKey());
  const [logMinutes, setLogMinutes] = useState('45');
  const [logNote, setLogNote] = useState('');

  // Milestone input + drag reorder
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [dragMilestoneIdx, setDragMilestoneIdx] = useState<number | null>(null);

  // Portfolio modals
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<SkillPortfolioItem | null>(null);
  const [lightboxItem, setLightboxItem] = useState<SkillPortfolioItem | null>(null);

  const isThisTimer = activePracticeTimer?.skillId === skill.id;
  const isOtherTimerRunning = Boolean(activePracticeTimer && activePracticeTimer.skillId !== skill.id);

  useEffect(() => {
    if (!isThisTimer || !activePracticeTimer?.running) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [isThisTimer, activePracticeTimer?.running]);

  const elapsedMs = isThisTimer && activePracticeTimer
    ? activePracticeTimer.accumulatedMs +
      (activePracticeTimer.running && activePracticeTimer.startedAt !== null
        ? Math.max(0, nowTick - activePracticeTimer.startedAt)
        : 0)
    : 0;

  const progress = useMemo(() => computeSkillProgress(skill), [skill]);
  const streak = useMemo(() => computeSkillStreak(skill), [skill]);
  const colorStyle = SKILL_COLOR_CLASSES[skill.colorKey] ?? SKILL_COLOR_CLASSES.projects;

  const sortedLogs = useMemo(
    () =>
      [...skill.practiceLogs].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      ),
    [skill.practiceLogs]
  );

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.round(Number(logMinutes) || 0);
    if (mins <= 0) return;
    const saved = addSkillPracticeLog(skill.id, {
      date: logDate || getTodayKey(),
      durationMinutes: mins,
      note: logNote,
    });
    if (saved) {
      setLogNote('');
      onFeedback(`Logged ${formatDurationHrsMins(saved.durationMinutes)} of practice.`);
    }
  };

  const handleStopAndSave = () => {
    const saved = stopAndSaveSkillTimer(timerNote);
    setTimerNote('');
    if (saved) {
      onFeedback(`Recorded ${formatDurationHrsMins(saved.durationMinutes)} practice session.`);
    }
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneTitle.trim()) return;
    addSkillMilestone(skill.id, milestoneTitle);
    setMilestoneTitle('');
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="md" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>All skills</span>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="md" onClick={() => onEditSkill(skill)}>
            <Edit3 className="w-4 h-4" />
            <span>Edit</span>
          </Button>
          {skill.archived ? (
            <Button
              variant="accent"
              size="md"
              onClick={() => {
                restoreSkill(skill.id);
                onFeedback(`Restored "${skill.name}" to active skills.`);
              }}
            >
              <ArchiveRestore className="w-4 h-4" />
              <span>Restore</span>
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                archiveSkill(skill.id);
                onFeedback(`Archived "${skill.name}".`);
                onBack();
              }}
            >
              <Archive className="w-4 h-4" />
              <span>Archive</span>
            </Button>
          )}
          <Button
            variant="danger"
            size="md"
            onClick={() => onRequestDeleteSkill(skill)}
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      {/* Skill Summary Header + Live Practice Timer */}
      <TextmodeFrame className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-base text-[var(--text-muted)]">
              <span className={`inline-flex items-center gap-1.5 ${colorStyle.text}`}>
                <SkillIcon iconKey={skill.iconKey} className="w-4 h-4" />
                <span>{skill.category}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{skill.level}</span>
              {skill.archived && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--accent)]">Archived</span>
                </>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl leading-[0.95] text-[var(--text-primary)] tracking-[-0.02em]">
              {skill.name}
            </h1>

            {skill.goal && (
              <p className="text-lg text-[var(--text-secondary)] leading-snug max-w-2xl">
                {skill.goal}
              </p>
            )}
          </div>

          {/* Live Start / Stop Practice Timer Card */}
          <div className="lg:w-[320px] shrink-0 border border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-[var(--text-muted)] inline-flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Practice Timer</span>
              </span>
              <span className="text-2xl leading-none text-[var(--text-primary)] tnum">
                {formatClockMs(elapsedMs)}
              </span>
            </div>

            {isThisTimer && activePracticeTimer ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={timerNote}
                  onChange={(e) => setTimerNote(e.target.value)}
                  placeholder="Session focus note (optional)..."
                  className="w-full min-h-[36px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-sm text-[var(--text-primary)]"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {activePracticeTimer.running ? (
                    <Button variant="secondary" size="sm" onClick={pauseSkillTimer} className="w-full">
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </Button>
                  ) : (
                    <Button variant="secondary" size="sm" onClick={resumeSkillTimer} className="w-full">
                      <Play className="w-3.5 h-3.5" />
                      <span>Resume</span>
                    </Button>
                  )}
                  <Button variant="accent" size="sm" onClick={handleStopAndSave} className="w-full">
                    <Square className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      discardSkillTimer();
                      setTimerNote('');
                    }}
                    className="w-full border border-[var(--border-rule)]"
                  >
                    Discard
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="accent"
                size="md"
                onClick={() => {
                  setNowTick(Date.now());
                  startSkillTimer(skill.id);
                }}
                className="w-full"
              >
                <Play className="w-4 h-4" />
                <span>
                  {isOtherTimerRunning ? 'Switch timer to this skill' : 'Start practice timer'}
                </span>
              </Button>
            )}
          </div>
        </div>

        {/* KPI Metrics + Progress Bar */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-rule)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]">
            <div className="p-3">
              <p className="text-sm text-[var(--text-muted)]">Total hours</p>
              <p className="text-2xl text-[var(--text-primary)] tnum mt-0.5">
                {progress.totalHours}h{' '}
                <span className="text-sm text-[var(--text-muted)]">/ {progress.targetHours}h</span>
              </p>
            </div>
            <div className="p-3">
              <p className="text-sm text-[var(--text-muted)]">Practice streak</p>
              <p className="text-2xl text-[var(--accent)] tnum mt-0.5">{streak}d</p>
            </div>
            <div className="p-3">
              <p className="text-sm text-[var(--text-muted)]">Milestones</p>
              <p className="text-2xl text-[var(--text-primary)] tnum mt-0.5">
                {progress.milestonesDone}/{progress.milestonesTotal}
              </p>
            </div>
            <div className="p-3">
              <p className="text-sm text-[var(--text-muted)]">Portfolio pieces</p>
              <p className="text-2xl text-[var(--text-primary)] tnum mt-0.5">
                {skill.portfolio.length}
              </p>
            </div>
          </div>

          <ProgressBar
            value={progress.percent}
            label={`${skill.name} overall progress`}
            accent
            showBlocks
            blockCount={16}
          />
        </div>
      </TextmodeFrame>

      {/* Sub-Tabs: Practice & Chart · Milestones · Portfolio */}
      <div
        className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)]"
        role="tablist"
        aria-label="Skill workspace tabs"
      >
        {(
          [
            { id: 'practice', label: 'Practice Log', count: skill.practiceLogs.length },
            { id: 'milestones', label: 'Milestones', count: skill.milestones.length },
            { id: 'portfolio', label: 'Portfolio', count: skill.portfolio.length },
          ] as { id: SkillDetailTab; label: string; count: number }[]
        ).map((t) => {
          const active = tab === t.id;
          return (
            <motion.button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => setTab(t.id)}
              className={`min-h-[46px] px-3 sm:px-4 text-base sm:text-lg leading-none flex items-center justify-between gap-2 cursor-pointer interactive-transition ${
                active
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span className="truncate">{t.label}</span>
              <span
                className={`text-sm sm:text-base tnum ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {t.count}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* TAB 1: PRACTICE LOG & WEEKLY CHART */}
      {tab === 'practice' && (
        <TextmodeFrame className="p-5 space-y-5">
          <form onSubmit={handleManualLog} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              aria-label="Practice date"
              className="sm:col-span-3 min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base tnum"
            />
            <input
              type="number"
              min={1}
              max={1440}
              value={logMinutes}
              onChange={(e) => setLogMinutes(e.target.value)}
              placeholder="Minutes"
              aria-label="Duration in minutes"
              className="sm:col-span-2 min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base tnum"
            />
            <input
              type="text"
              value={logNote}
              onChange={(e) => setLogNote(e.target.value)}
              placeholder="What did you practice?"
              className="sm:col-span-5 min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base placeholder:text-[var(--text-muted)]"
            />
            <Button type="submit" variant="accent" size="md" className="sm:col-span-2 w-full">
              <Plus className="w-4 h-4" />
              <span>Log</span>
            </Button>
          </form>

          <SkillPracticeChart skill={skill} />

          <div className="space-y-2">
            <h3 className="text-lg text-[var(--text-secondary)]">
              Session History ({sortedLogs.length})
            </h3>
            {sortedLogs.length === 0 ? (
              <p className="py-6 text-center text-base text-[var(--text-muted)] border border-dashed border-[var(--border-rule)]">
                No practice sessions logged yet. Start the timer or add a manual entry above.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-rule)]">
                {sortedLogs.map((log) => (
                  <li
                    key={log.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-lg leading-tight">
                        <span className="text-[var(--text-primary)] tnum">
                          {formatDurationHrsMins(log.durationMinutes)}
                        </span>
                        <span className="text-sm text-[var(--text-muted)] tnum">
                          · {formatShortDate(log.date)}
                        </span>
                      </div>
                      {log.note && (
                        <p className="text-base text-[var(--text-secondary)] mt-0.5">
                          {log.note}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        deleteSkillPracticeLog(skill.id, log.id);
                        onFeedback('Removed practice session.');
                      }}
                      aria-label="Delete practice session"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TextmodeFrame>
      )}

      {/* TAB 2: MILESTONES (Add, Reorder, Mark Complete with Date) */}
      {tab === 'milestones' && (
        <TextmodeFrame className="p-5 space-y-4">
          <form onSubmit={handleAddMilestone} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              placeholder="Add a concrete milestone..."
              required
              className="flex-1 min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <Button type="submit" variant="accent" size="md">
              <Plus className="w-4 h-4" />
              <span>Add milestone</span>
            </Button>
          </form>

          {skill.milestones.length === 0 ? (
            <p className="py-8 text-center text-lg text-[var(--text-muted)] border border-dashed border-[var(--border-rule)]">
              No milestones yet. Break this skill into clear, testable checkpoints.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-rule)]">
              {skill.milestones.map((m, idx) => (
                <li
                  key={m.id}
                  draggable
                  onDragStart={() => setDragMilestoneIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragMilestoneIdx !== null && dragMilestoneIdx !== idx) {
                      reorderSkillMilestone(skill.id, dragMilestoneIdx, idx);
                    }
                    setDragMilestoneIdx(null);
                  }}
                  onDragEnd={() => setDragMilestoneIdx(null)}
                  className={`py-3 flex items-center justify-between gap-3 ${
                    dragMilestoneIdx === idx ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <GripVertical
                      className="w-4 h-4 mt-1 text-[var(--text-muted)] cursor-grab shrink-0"
                      aria-hidden="true"
                    />
                    <Checkbox
                      checked={m.completed}
                      onChange={() => toggleSkillMilestone(skill.id, m.id)}
                      ariaLabel={`Mark milestone "${m.title}" ${
                        m.completed ? 'incomplete' : 'complete'
                      }`}
                      accent
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-lg leading-snug ${
                          m.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {m.title}
                      </p>
                      <p className="text-sm text-[var(--text-muted)] tnum">
                        Step {idx + 1}
                        {m.completed && m.completedAt
                          ? ` · Completed ${formatShortDate(m.completedAt)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={idx === 0}
                      onClick={() => reorderSkillMilestone(skill.id, idx, idx - 1)}
                      aria-label={`Move milestone "${m.title}" up`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={idx === skill.milestones.length - 1}
                      onClick={() => reorderSkillMilestone(skill.id, idx, idx + 1)}
                      aria-label={`Move milestone "${m.title}" down`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSkillMilestone(skill.id, m.id)}
                      aria-label={`Remove milestone "${m.title}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TextmodeFrame>
      )}

      {/* TAB 3: PORTFOLIO GALLERY (Unlimited images/files + Full Lightbox View) */}
      {tab === 'portfolio' && (
        <TextmodeFrame className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl text-[var(--text-primary)]">Portfolio Creations</h3>
              <p className="text-sm text-[var(--text-muted)]">
                Click any piece to open the full gallery view and download attached files.
              </p>
            </div>
            <Button
              variant="accent"
              size="md"
              onClick={() => {
                setEditingPortfolio(null);
                setPortfolioModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Add creation</span>
            </Button>
          </div>

          {skill.portfolio.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[var(--border-rule)] space-y-3">
              <FolderOpen className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
              <p className="text-lg text-[var(--text-secondary)]">
                No portfolio works added for this skill yet.
              </p>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setEditingPortfolio(null);
                  setPortfolioModalOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                <span>Add your first creation</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {skill.portfolio.map((item) => {
                const firstImage = item.attachments.find((a) => a.isImage);
                const safeUrl = normalizeSafeUrl(item.link);
                return (
                  <article
                    key={item.id}
                    className="border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-col justify-between overflow-hidden group"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="text-left flex-1 flex flex-col cursor-pointer"
                    >
                      {firstImage ? (
                        <div className="aspect-video w-full border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] overflow-hidden">
                          <MediaAssetImage
                            mediaId={firstImage.mediaId}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                        </div>
                      ) : (
                        <div className="aspect-video w-full border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] p-4 flex flex-col justify-between">
                          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                            <span>{skill.category}</span>
                            <span className="tnum">{formatShortDate(item.date)}</span>
                          </div>
                          <p className="text-xl text-[var(--text-primary)] line-clamp-2">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                            <FileText className="w-3.5 h-3.5" />
                            <span className="tnum">
                              {item.attachments.length} file
                              {item.attachments.length === 1 ? '' : 's'}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="p-4 space-y-1.5 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] tnum">
                          <span>{formatShortDate(item.date)}</span>
                          <span>
                            {item.attachments.length} attachment
                            {item.attachments.length === 1 ? '' : 's'}
                          </span>
                        </div>
                        <h4 className="text-xl text-[var(--text-primary)] leading-tight group-hover:underline">
                          {item.title}
                        </h4>
                        {item.description && (
                          <p className="text-base text-[var(--text-secondary)] line-clamp-2 leading-snug">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="px-3.5 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        className="text-sm text-[var(--text-primary)] hover:underline cursor-pointer"
                      >
                        Full view
                      </button>

                      <div className="flex items-center gap-1">
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open link for ${item.title}`}
                            className="min-h-[30px] min-w-[30px] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPortfolio(item);
                            setPortfolioModalOpen(true);
                          }}
                          aria-label={`Edit ${item.title}`}
                          className="min-h-[30px] min-w-[30px] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deletePortfolioItem(skill.id, item.id);
                            onFeedback(`Removed "${item.title}" from portfolio.`);
                          }}
                          aria-label={`Delete ${item.title}`}
                          className="min-h-[30px] min-w-[30px] flex items-center justify-center text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </TextmodeFrame>
      )}

      {/* Portfolio Modals */}
      <PortfolioModal
        open={portfolioModalOpen}
        editingItem={editingPortfolio}
        onClose={() => setPortfolioModalOpen(false)}
        onSave={(payload) => {
          if (editingPortfolio) {
            updatePortfolioItem(skill.id, editingPortfolio.id, payload);
            onFeedback(`Updated "${payload.title}".`);
          } else {
            addPortfolioItem(skill.id, payload);
            onFeedback(`Added "${payload.title}" to portfolio.`);
          }
        }}
      />

      <PortfolioLightboxModal
        item={lightboxItem}
        onClose={() => setLightboxItem(null)}
        onEdit={(item) => {
          setEditingPortfolio(item);
          setPortfolioModalOpen(true);
        }}
        onDelete={(item) => {
          deletePortfolioItem(skill.id, item.id);
          onFeedback(`Removed "${item.title}" from portfolio.`);
        }}
      />
    </div>
  );
}
