import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatLongDate,
  getLastNDays,
  getTodayKey,
  getWeekdayIndex,
  shiftDateKey,
} from '../../storage/localStore';
import {
  CUSTOM_TRACKER_KINDS,
  LIFE_MODES,
  computeTrackerStreak,
  isTrackerVisibleInMode,
} from '../../storage/personalizationStore';
import {
  DAY_SHORT,
  type CustomTrackerItem,
  type CustomTrackerKind,
  type LifeMode,
} from '../../types/life';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Modal } from '../../components/ui/Modal';
import { LifeModeBar } from '../../components/ui/LifeModeBar';
import { listItemVariants, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

const TRACKER_COLORS: { key: CustomTrackerItem['colorKey']; label: string; dotClass: string }[] = [
  { key: 'accent', label: 'Accent', dotClass: 'bg-[var(--accent)]' },
  { key: 'ink', label: 'Ink', dotClass: 'bg-[var(--text-primary)]' },
  { key: 'success', label: 'Sage', dotClass: 'bg-[var(--success)]' },
  { key: 'warning', label: 'Amber', dotClass: 'bg-amber-500' },
];

export function TrackersView() {
  const {
    data,
    addCustomTracker,
    updateCustomTracker,
    logCustomTrackerEntry,
    clearCustomTrackerEntry,
    deleteCustomTracker,
    restoreCustomTracker,
  } = useLifeStore();

  const today = getTodayKey();
  const [activeDate, setActiveDate] = useState<string>(today);
  const [kindFilter, setKindFilter] = useState<'all' | CustomTrackerKind>('all');
  const [showPausedModes, setShowPausedModes] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomTrackerItem | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<CustomTrackerItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<CustomTrackerKind>('count');
  const [unit, setUnit] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [colorKey, setColorKey] = useState<CustomTrackerItem['colorKey']>('accent');
  const [activeModes, setActiveModes] = useState<LifeMode[]>([
    'normal',
    'busy',
    'vacation',
    'recovery',
  ]);

  // Inline note drafts
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const cfg = data.workspaceConfig;
  const activeMode = LIFE_MODES.find((m) => m.id === cfg.lifeMode) ?? LIFE_MODES[0];
  const last7Days = useMemo(() => getLastNDays(activeDate, 7), [activeDate]);

  const visibleTrackers = useMemo(() => {
    return data.customTrackers.filter((t) => {
      if (!showPausedModes && !isTrackerVisibleInMode(t, cfg.lifeMode)) return false;
      if (kindFilter !== 'all' && t.kind !== kindFilter) return false;
      return true;
    });
  }, [data.customTrackers, showPausedModes, cfg.lifeMode, kindFilter]);

  const pausedCount = useMemo(
    () => data.customTrackers.filter((t) => !isTrackerVisibleInMode(t, cfg.lifeMode)).length,
    [data.customTrackers, cfg.lifeMode]
  );

  const loggedCount = useMemo(() => {
    return visibleTrackers.filter((t) => {
      const entry = t.entriesByDate[activeDate];
      return entry && entry.value > 0;
    }).length;
  }, [visibleTrackers, activeDate]);

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setKind('count');
    setUnit('');
    setTargetStr('');
    setColorKey('accent');
    setActiveModes(['normal', 'busy', 'vacation', 'recovery']);
    setModalOpen(true);
  };

  const openEditModal = (tracker: CustomTrackerItem) => {
    setEditing(tracker);
    setName(tracker.name);
    setDescription(tracker.description);
    setKind(tracker.kind);
    setUnit(tracker.unit);
    setTargetStr(tracker.target !== null ? String(tracker.target) : '');
    setColorKey(tracker.colorKey);
    setActiveModes(
      tracker.activeModes.length > 0
        ? tracker.activeModes
        : ['normal', 'busy', 'vacation', 'recovery']
    );
    setModalOpen(true);
  };

  const toggleFormMode = (mode: LifeMode) => {
    setActiveModes((prev) => {
      if (prev.includes(mode)) {
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== mode);
      }
      return [...prev, mode];
    });
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedTarget =
      kind === 'boolean'
        ? 1
        : targetStr.trim()
          ? Math.max(0.1, Number(targetStr))
          : null;
    const payload = {
      name: name.trim(),
      description: description.trim(),
      kind,
      unit: kind === 'boolean' ? '' : unit.trim(),
      target: Number.isFinite(parsedTarget) ? parsedTarget : null,
      colorKey,
      activeModes,
    };
    if (editing) {
      updateCustomTracker(editing.id, payload);
    } else {
      addCustomTracker(payload);
    }
    setModalOpen(false);
  };

  const handleDeleteTracker = (tracker: CustomTrackerItem) => {
    deleteCustomTracker(tracker.id);
    setDeletedUndo(tracker);
    setConfirmDeleteId(null);
  };

  const completionRatio =
    visibleTrackers.length > 0 ? loggedCount / visibleTrackers.length : 0.25;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <AsciiHeroBanner
        kicker={`Custom Telemetry · ${activeDate === today ? 'Today' : activeDate} · ${loggedCount}/${visibleTrackers.length} logged`}
        title="Custom"
        italicSuffix="Trackers"
        intensity={completionRatio}
        rightSlot={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setActiveDate(shiftDateKey(activeDate, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant={activeDate === today ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setActiveDate(today)}
              className="min-h-[40px]"
            >
              {activeDate === today ? 'Today' : activeDate}
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setActiveDate(shiftDateKey(activeDate, 1))}
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button variant="accent" size="md" onClick={openCreateModal}>
              <Plus className="w-4 h-4" />
              <span>New tracker</span>
            </Button>
          </div>
        }
      />

      <LifeModeBar />

      {/* Undo banner */}
      <AnimatePresence>
        {deletedUndo && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="p-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-base text-[var(--text-primary)]">
              Deleted tracker &ldquo;{deletedUndo.name}&rdquo;.
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  restoreCustomTracker(deletedUndo);
                  setDeletedUndo(null);
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDeletedUndo(null)}>
                Dismiss
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex items-center overflow-x-auto border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)] max-w-full"
          role="tablist"
          aria-label="Filter trackers by type"
        >
          {(
            [
              { id: 'all', label: 'All Types' },
              ...CUSTOM_TRACKER_KINDS.map((k) => ({ id: k.id, label: k.label })),
            ] as { id: 'all' | CustomTrackerKind; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={kindFilter === tab.id}
              onClick={() => setKindFilter(tab.id)}
              className={`min-h-[38px] px-3.5 text-base whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                kindFilter === tab.id
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-[var(--text-muted)]">
            {formatLongDate(activeDate)}
          </span>
          {pausedCount > 0 && (
            <Button
              variant={showPausedModes ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setShowPausedModes((v) => !v)}
            >
              {showPausedModes ? `Hide paused (${pausedCount})` : `Show paused (${pausedCount})`}
            </Button>
          )}
        </div>
      </div>

      {/* Tracker Cards Grid */}
      {visibleTrackers.length === 0 ? (
        <TextmodeFrame className="p-6">
          <PatternEmptyState className="py-10 text-center border border-dashed border-[var(--border-rule)]">
            <p className="text-xl text-[var(--text-primary)]">
              {data.customTrackers.length === 0
                ? 'Build a tracker for anything you want to measure.'
                : pausedCount > 0 && !showPausedModes
                  ? `Your trackers are paused in ${activeMode.label} mode.`
                  : 'No trackers match this filter.'}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Track caffeine cups, guitar minutes, sunlight, symptoms, gratitude ratings, or daily checkmarks.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {pausedCount > 0 && !showPausedModes && (
                <Button variant="secondary" size="sm" onClick={() => setShowPausedModes(true)}>
                  Show paused ({pausedCount})
                </Button>
              )}
              <Button variant="primary" size="md" onClick={openCreateModal}>
                <Plus className="w-4 h-4" />
                <span>Create first tracker</span>
              </Button>
            </div>
          </PatternEmptyState>
        </TextmodeFrame>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AnimatePresence initial={false}>
            {visibleTrackers.map((tracker) => {
              const entry = tracker.entriesByDate[activeDate];
              const currentVal = entry?.value ?? 0;
              const streak = computeTrackerStreak(tracker, activeDate);
              const pct =
                tracker.target && tracker.target > 0
                  ? Math.min(100, Math.round((currentVal / tracker.target) * 100))
                  : currentVal > 0
                    ? 100
                    : 0;
              const pausedByMode = !isTrackerVisibleInMode(tracker, cfg.lifeMode);
              const noteKey = `${tracker.id}::${activeDate}`;
              const noteVal =
                noteKey in noteDrafts ? noteDrafts[noteKey] : entry?.note ?? '';

              return (
                <motion.div
                  key={tracker.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <TextmodeFrame
                    className={`p-4 sm:p-5 h-full flex flex-col justify-between gap-4 ${
                      pausedByMode ? 'opacity-70' : ''
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2.5 h-2.5 shrink-0 ${
                              TRACKER_COLORS.find((c) => c.key === tracker.colorKey)?.dotClass ??
                              'bg-[var(--accent)]'
                            }`}
                          />
                          <h3 className="text-2xl leading-none text-[var(--text-primary)] truncate">
                            {tracker.name}
                          </h3>
                        </div>
                        {tracker.description && (
                          <p className="text-sm text-[var(--text-muted)] mt-1 leading-snug">
                            {tracker.description}
                          </p>
                        )}
                        <p className="text-xs text-[var(--text-muted)] mt-1.5 font-code tnum">
                          {CUSTOM_TRACKER_KINDS.find((k) => k.id === tracker.kind)?.label}
                          {tracker.target
                            ? ` · Goal ${tracker.target}${tracker.unit ? ` ${tracker.unit}` : ''}`
                            : ''}
                          {' · '}
                          {streak}d streak
                          {pausedByMode ? ` · Paused in ${activeMode.label}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(tracker)}
                          aria-label={`Edit "${tracker.name}"`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        {confirmDeleteId === tracker.id ? (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => handleDeleteTracker(tracker)}
                          >
                            Confirm
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setConfirmDeleteId(tracker.id)}
                            aria-label={`Delete "${tracker.name}"`}
                            className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Interactive Value Input per Kind */}
                    <div className="space-y-3">
                      {tracker.kind === 'boolean' && (
                        <motion.button
                          type="button"
                          whileTap={TAP_PRESS}
                          transition={TRANSITION_FAST}
                          onClick={() => {
                            if (currentVal > 0) {
                              clearCustomTrackerEntry(tracker.id, activeDate);
                            } else {
                              logCustomTrackerEntry(tracker.id, activeDate, 1, noteVal);
                            }
                          }}
                          className={`w-full min-h-[44px] px-4 border flex items-center justify-between cursor-pointer interactive-transition ${
                            currentVal > 0
                              ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <span className="text-lg">
                            {currentVal > 0 ? 'Logged for this day' : 'Mark as completed'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-code text-sm">
                            {currentVal > 0 ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>YES</span>
                              </>
                            ) : (
                              <span>NO</span>
                            )}
                          </span>
                        </motion.button>
                      )}

                      {tracker.kind === 'count' && (
                        <div className="flex items-center justify-between gap-3">
                          <div className="inline-flex items-center border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                            <button
                              type="button"
                              aria-label={`Decrease ${tracker.name}`}
                              onClick={() => {
                                const next = Math.max(0, currentVal - 1);
                                if (next === 0 && !noteVal.trim()) {
                                  clearCustomTrackerEntry(tracker.id, activeDate);
                                } else {
                                  logCustomTrackerEntry(tracker.id, activeDate, next, noteVal);
                                }
                              }}
                              className="min-h-[42px] w-11 inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="min-w-[80px] text-center text-2xl tnum text-[var(--text-primary)] border-x border-[var(--border-rule)] px-3">
                              {currentVal}
                              {tracker.unit ? (
                                <span className="text-sm text-[var(--text-muted)] ml-1">
                                  {tracker.unit}
                                </span>
                              ) : null}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${tracker.name}`}
                              onClick={() =>
                                logCustomTrackerEntry(tracker.id, activeDate, currentVal + 1, noteVal)
                              }
                              className="min-h-[42px] w-11 inline-flex items-center justify-center bg-[var(--invert-bg)] text-[var(--invert-fg)] hover:opacity-90 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>

                          {currentVal > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => clearCustomTrackerEntry(tracker.id, activeDate)}
                            >
                              Clear
                            </Button>
                          )}
                        </div>
                      )}

                      {tracker.kind === 'number' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center border border-[var(--border-strong)] bg-[var(--bg-subtle)]">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={entry ? String(entry.value) : ''}
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (raw === '') {
                                  clearCustomTrackerEntry(tracker.id, activeDate);
                                } else {
                                  const num = Number(raw);
                                  if (Number.isFinite(num) && num >= 0) {
                                    logCustomTrackerEntry(tracker.id, activeDate, num, noteVal);
                                  }
                                }
                              }}
                              placeholder="0"
                              aria-label={`Value for ${tracker.name}`}
                              className="w-28 min-h-[40px] px-3 bg-transparent text-xl text-[var(--text-primary)] tnum"
                            />
                            {tracker.unit && (
                              <span className="px-2.5 text-sm text-[var(--text-muted)] border-l border-[var(--border-rule)]">
                                {tracker.unit}
                              </span>
                            )}
                          </div>
                          {[1, 5, 10].map((step) => (
                            <button
                              key={step}
                              type="button"
                              onClick={() =>
                                logCustomTrackerEntry(
                                  tracker.id,
                                  activeDate,
                                  Math.round((currentVal + step) * 100) / 100,
                                  noteVal
                                )
                              }
                              className="min-h-[40px] px-2.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer tnum"
                            >
                              +{step}
                            </button>
                          ))}
                        </div>
                      )}

                      {tracker.kind === 'rating' && (
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] flex-1 max-w-xs"
                            role="radiogroup"
                            aria-label={`Rating for ${tracker.name}`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => {
                              const active = currentVal === star;
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() =>
                                    logCustomTrackerEntry(tracker.id, activeDate, star, noteVal)
                                  }
                                  className={`min-h-[40px] inline-flex items-center justify-center gap-0.5 text-base tnum cursor-pointer interactive-transition ${
                                    active
                                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                      : currentVal >= star
                                        ? 'bg-[var(--bg-subtle)] text-[var(--accent)]'
                                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                                  }`}
                                >
                                  <Star className="w-3.5 h-3.5" />
                                  <span>{star}</span>
                                </button>
                              );
                            })}
                          </div>
                          {currentVal > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => clearCustomTrackerEntry(tracker.id, activeDate)}
                            >
                              Clear
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Progress Bar when target exists */}
                      {tracker.target && tracker.target > 0 && tracker.kind !== 'boolean' && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                            <span>
                              {currentVal} / {tracker.target}
                              {tracker.unit ? ` ${tracker.unit}` : ''}
                            </span>
                            <span>{pct}%</span>
                          </div>
                          <ProgressBar
                            value={pct}
                            label={`${tracker.name} progress`}
                            accent={tracker.colorKey === 'accent'}
                            showBlocks
                            blockCount={12}
                          />
                        </div>
                      )}

                      {/* Optional daily note */}
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={noteVal}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [noteKey]: e.target.value,
                            }))
                          }
                          onBlur={() => {
                            if (noteVal.trim() || entry) {
                              logCustomTrackerEntry(tracker.id, activeDate, currentVal, noteVal.trim());
                            }
                          }}
                          placeholder="Add optional note for this day..."
                          className="flex-1 min-h-[34px] px-2.5 border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                        />
                      </div>
                    </div>

                    {/* 7-Day Mini History Strip */}
                    <div className="pt-3 border-t border-[var(--border-hairline)]">
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {last7Days.map((dayKey) => {
                          const dEntry = tracker.entriesByDate[dayKey];
                          const val = dEntry?.value ?? 0;
                          const hit =
                            tracker.target && tracker.target > 0
                              ? val >= tracker.target
                              : val > 0;
                          const isSelected = dayKey === activeDate;
                          return (
                            <button
                              key={dayKey}
                              type="button"
                              onClick={() => setActiveDate(dayKey)}
                              title={`${dayKey}: ${val}${tracker.unit ? ` ${tracker.unit}` : ''}`}
                              className={`py-1.5 border text-xs flex flex-col items-center gap-0.5 cursor-pointer interactive-transition ${
                                isSelected
                                  ? 'border-[var(--accent)] bg-[var(--bg-subtle)]'
                                  : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              <span className="text-[10px] text-[var(--text-muted)]">
                                {DAY_SHORT[getWeekdayIndex(dayKey)]}
                              </span>
                              <span
                                className={`font-code text-xs tnum ${
                                  hit
                                    ? 'text-[var(--accent)] font-bold'
                                    : val > 0
                                      ? 'text-[var(--text-primary)]'
                                      : 'text-[var(--text-muted)]'
                                }`}
                              >
                                {tracker.kind === 'boolean'
                                  ? val > 0
                                    ? '█'
                                    : '·'
                                  : val > 0
                                    ? val
                                    : '·'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </TextmodeFrame>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit custom tracker' : 'New custom tracker'}
        subtitle="Track anything you care about with your own unit, goal, and Life Modes."
      >
        <form onSubmit={handleSaveForm} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="trk-name" className="block text-base text-[var(--text-secondary)]">
              Tracker name
            </label>
            <input
              id="trk-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Caffeine cups, Guitar practice, Screen-free evening"
              className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="trk-desc" className="block text-base text-[var(--text-secondary)]">
              Short note (optional)
            </label>
            <input
              id="trk-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why you track this or your personal rule"
              className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-base text-[var(--text-secondary)]">Tracker Type</span>
            <div className="grid grid-cols-2 gap-2">
              {CUSTOM_TRACKER_KINDS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setKind(opt.id)}
                  className={`p-2.5 text-left border cursor-pointer interactive-transition ${
                    kind === opt.id
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <p className="text-base leading-none">{opt.label}</p>
                  <p
                    className={`text-xs mt-1 ${
                      kind === opt.id ? 'opacity-80' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {opt.hint}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {kind !== 'boolean' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="trk-unit" className="block text-base text-[var(--text-secondary)]">
                  Unit (optional)
                </label>
                <input
                  id="trk-unit"
                  type="text"
                  maxLength={16}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="cups, min, km, /5"
                  className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="trk-target"
                  className="block text-base text-[var(--text-secondary)]"
                >
                  Daily target (optional)
                </label>
                <input
                  id="trk-target"
                  type="number"
                  step="any"
                  min={0}
                  max={kind === 'rating' ? 5 : undefined}
                  value={targetStr}
                  onChange={(e) => setTargetStr(e.target.value)}
                  placeholder={kind === 'rating' ? 'e.g., 4' : 'e.g., 30'}
                  className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)] tnum"
                />
              </div>
            </div>
          )}

          {/* Color & Life Modes */}
          <div className="space-y-1.5">
            <span className="block text-base text-[var(--text-secondary)]">Marker Color</span>
            <div className="grid grid-cols-4 gap-2">
              {TRACKER_COLORS.map((col) => (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => setColorKey(col.key)}
                  className={`min-h-[36px] px-2.5 border text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer interactive-transition ${
                    colorKey === col.key
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)]'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 ${col.dotClass}`} />
                  <span>{col.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-base text-[var(--text-secondary)]">Show in Life Modes</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
              {LIFE_MODES.map((m) => {
                const selected = activeModes.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFormMode(m.id)}
                    className={`min-h-[36px] px-2 text-sm cursor-pointer interactive-transition ${
                      selected
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-rule)] flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={!name.trim()}>
              {editing ? 'Save tracker' : 'Create tracker'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
