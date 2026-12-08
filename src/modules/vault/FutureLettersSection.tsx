import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Clock,
  Lock,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatLongDate, getTodayKey, parseDateKey, shiftDateKey } from '../../storage/localStore';
import { MOOD_LABELS, type FutureLetterItem, type MoodLevel } from '../../types/life';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { MOTION_EASE, listItemVariants, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

function daysBetweenKeys(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey).getTime();
  const b = parseDateKey(toKey).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function FutureLettersSection() {
  const {
    data,
    addFutureLetter,
    updateFutureLetter,
    openFutureLetter,
    saveFutureLetterReflection,
    deleteFutureLetter,
    restoreFutureLetter,
  } = useLifeStore();

  const today = getTodayKey();

  const [composeOpen, setComposeOpen] = useState(false);
  const [editing, setEditing] = useState<FutureLetterItem | null>(null);
  const [readingLetterId, setReadingLetterId] = useState<string | null>(null);
  const [justUnsealedId, setJustUnsealedId] = useState<string | null>(null);
  const [confirmEarlyId, setConfirmEarlyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<FutureLetterItem | null>(null);

  // Compose form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [unlockDate, setUnlockDate] = useState(() => shiftDateKey(today, 30));
  const [moodWhenWritten, setMoodWhenWritten] = useState<MoodLevel | null>(4);
  const [showOnCalendar, setShowOnCalendar] = useState(true);

  // Reflection drafts
  const [reflectionDrafts, setReflectionDrafts] = useState<Record<string, string>>({});
  const [savedReflectionId, setSavedReflectionId] = useState<string | null>(null);

  const { readyLetters, sealedLetters, openedLetters } = useMemo(() => {
    const ready: FutureLetterItem[] = [];
    const sealed: FutureLetterItem[] = [];
    const opened: FutureLetterItem[] = [];

    data.futureLetters.forEach((letter) => {
      if (letter.openedAt) {
        opened.push(letter);
      } else if (letter.unlockDate <= today) {
        ready.push(letter);
      } else {
        sealed.push(letter);
      }
    });

    ready.sort((a, b) => a.unlockDate.localeCompare(b.unlockDate));
    sealed.sort((a, b) => a.unlockDate.localeCompare(b.unlockDate));
    opened.sort((a, b) => (b.openedAt || '').localeCompare(a.openedAt || ''));

    return { readyLetters: ready, sealedLetters: sealed, openedLetters: opened };
  }, [data.futureLetters, today]);

  const activeReadingLetter = useMemo(
    () => data.futureLetters.find((l) => l.id === readingLetterId) ?? null,
    [data.futureLetters, readingLetterId]
  );

  const openComposeModal = () => {
    setEditing(null);
    setTitle('');
    setBody('');
    setUnlockDate(shiftDateKey(today, 180));
    setMoodWhenWritten(4);
    setShowOnCalendar(true);
    setComposeOpen(true);
  };

  const openEditModal = (letter: FutureLetterItem) => {
    setEditing(letter);
    setTitle(letter.title);
    setBody(letter.body);
    setUnlockDate(letter.unlockDate);
    setMoodWhenWritten(letter.moodWhenWritten);
    setShowOnCalendar(letter.showOnCalendar);
    setComposeOpen(true);
  };

  const handleSaveCompose = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const payload = {
      title: title.trim(),
      body: body.trim(),
      unlockDate: unlockDate || shiftDateKey(today, 30),
      moodWhenWritten,
      showOnCalendar,
    };
    if (editing) {
      updateFutureLetter(editing.id, payload);
    } else {
      addFutureLetter(payload);
    }
    setComposeOpen(false);
  };

  const handleUnsealLetter = (letter: FutureLetterItem) => {
    openFutureLetter(letter.id);
    setJustUnsealedId(letter.id);
    setReadingLetterId(letter.id);
    setConfirmEarlyId(null);
  };

  const handleDelete = (letter: FutureLetterItem) => {
    deleteFutureLetter(letter.id);
    setDeletedUndo(letter);
    setConfirmDeleteId(null);
    if (readingLetterId === letter.id) setReadingLetterId(null);
  };

  const handleSaveReflection = (letter: FutureLetterItem) => {
    const text =
      letter.id in reflectionDrafts ? reflectionDrafts[letter.id] : letter.reflectionOnOpen;
    saveFutureLetterReflection(letter.id, text.trim());
    setSavedReflectionId(letter.id);
    window.setTimeout(() => setSavedReflectionId(null), 1600);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <TextmodeFrame className="grid grid-cols-3 divide-x divide-[var(--border-rule)]">
        <div className="p-4">
          <span className="text-sm text-[var(--text-muted)]">Ready to Open</span>
          <p className="text-3xl leading-none text-[var(--accent)] tnum mt-1">
            {readyLetters.length}
          </p>
        </div>
        <div className="p-4">
          <span className="text-sm text-[var(--text-muted)]">Sealed & Waiting</span>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1">
            {sealedLetters.length}
          </p>
        </div>
        <div className="p-4">
          <span className="text-sm text-[var(--text-muted)]">Opened Archive</span>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1">
            {openedLetters.length}
          </p>
        </div>
      </TextmodeFrame>

      {/* Undo Banner */}
      <AnimatePresence>
        {deletedUndo && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="p-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-base text-[var(--text-primary)]">
              Deleted letter &ldquo;{deletedUndo.title}&rdquo;.
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  restoreFutureLetter(deletedUndo);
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

      {/* Header + Write Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-[var(--text-muted)]">
          Write time-locked notes to your future self. Unlock dates sync to your Calendar automatically.
        </p>
        <Button variant="accent" size="md" onClick={openComposeModal}>
          <Plus className="w-4 h-4" />
          <span>Write future letter</span>
        </Button>
      </div>

      {/* READY TO OPEN */}
      {readyLetters.length > 0 && (
        <TextmodeFrame className="p-5 border-[var(--accent)] space-y-4">
          <SectionHeader
            index="01"
            title="Ready to Unseal"
            meta={`${readyLetters.length} unlocked`}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {readyLetters.map((letter) => (
              <motion.div
                key={letter.id}
                variants={listItemVariants}
                initial="initial"
                animate="animate"
                className="p-4 border border-[var(--accent)] bg-[var(--bg-subtle)]/70 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-code uppercase text-[var(--accent)] inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ready since {letter.unlockDate}</span>
                    </span>
                    <span className="text-xs text-[var(--text-muted)] tnum">
                      Written {letter.writtenDate}
                    </span>
                  </div>
                  <h3 className="text-2xl leading-tight text-[var(--text-primary)]">
                    {letter.title}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)]">
                    Sealed until you choose to break the wax seal and read it.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  <motion.div whileTap={TAP_PRESS} transition={TRANSITION_FAST}>
                    <Button
                      variant="accent"
                      size="md"
                      onClick={() => handleUnsealLetter(letter)}
                    >
                      <MailOpen className="w-4 h-4" />
                      <span>Break Seal &amp; Read</span>
                    </Button>
                  </motion.div>

                  {confirmDeleteId === letter.id ? (
                    <Button variant="danger" size="sm" onClick={() => handleDelete(letter)}>
                      Confirm delete
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setConfirmDeleteId(letter.id)}
                      aria-label={`Delete "${letter.title}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </TextmodeFrame>
      )}

      {/* SEALED & WAITING */}
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="02"
          title="Sealed Time Capsules"
          meta={`${sealedLetters.length} waiting for unlock date`}
        />

        {sealedLetters.length === 0 ? (
          <PatternEmptyState className="py-8 text-center border border-dashed border-[var(--border-rule)]">
            <p className="text-lg text-[var(--text-secondary)]">
              No sealed letters waiting right now.
            </p>
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={openComposeModal}>
                <Mail className="w-4 h-4" />
                <span>Seal a letter for the future</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sealedLetters.map((letter) => {
              const daysLeft = Math.max(1, daysBetweenKeys(today, letter.unlockDate));
              return (
                <div
                  key={letter.id}
                  className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-code text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                        <Lock className="w-3 h-3" />
                        <span>SEALED</span>
                      </span>
                      <span className="tnum inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Unlocks in {daysLeft}d</span>
                      </span>
                    </div>
                    <h3 className="text-xl leading-tight text-[var(--text-primary)]">
                      {letter.title}
                    </h3>
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Written {letter.writtenDate} · Unlocks {formatLongDate(letter.unlockDate)}
                    </p>
                    <div className="p-2.5 border border-dashed border-[var(--border-rule)] bg-[var(--bg-subtle)]/50 font-code text-xs text-[var(--text-muted)] select-none">
                      ░░░░░░ SEALED CONTENT · HIDDEN UNTIL {letter.unlockDate} ░░░░░░
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center gap-1.5">
                      <Button variant="ghost" size="sm" onClick={() => openEditModal(letter)}>
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </Button>
                      {confirmEarlyId === letter.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleUnsealLetter(letter)}
                          >
                            Yes, open early
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmEarlyId(null)}
                          >
                            Keep sealed
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmEarlyId(letter.id)}
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Open early</span>
                        </Button>
                      )}
                    </div>

                    {confirmDeleteId === letter.id ? (
                      <Button variant="danger" size="sm" onClick={() => handleDelete(letter)}>
                        Confirm
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirmDeleteId(letter.id)}
                        aria-label={`Delete "${letter.title}"`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </TextmodeFrame>

      {/* OPENED ARCHIVE */}
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="03"
          title="Opened Letters Archive"
          meta={`${openedLetters.length} read`}
        />

        {openedLetters.length === 0 ? (
          <p className="text-base text-[var(--text-muted)] py-3">
            Letters you unseal will be preserved here along with your reflections.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {openedLetters.map((letter) => (
              <div
                key={letter.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <MailOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <h4 className="text-xl leading-tight text-[var(--text-primary)] truncate">
                      {letter.title}
                    </h4>
                  </div>
                  <p className="text-sm text-[var(--text-muted)] mt-0.5 tnum">
                    Written {letter.writtenDate} · Opened {letter.openedAt}
                    {letter.moodWhenWritten ? ` · Mood: ${MOOD_LABELS[letter.moodWhenWritten]}` : ''}
                  </p>
                  {letter.reflectionOnOpen && (
                    <p className="text-sm text-[var(--text-secondary)] mt-1 line-clamp-1 italic">
                      Reflection: &ldquo;{letter.reflectionOnOpen}&rdquo;
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setJustUnsealedId(null);
                      setReadingLetterId(letter.id);
                    }}
                  >
                    Read letter
                  </Button>
                  {confirmDeleteId === letter.id ? (
                    <Button variant="danger" size="sm" onClick={() => handleDelete(letter)}>
                      Confirm
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setConfirmDeleteId(letter.id)}
                      aria-label={`Delete "${letter.title}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </TextmodeFrame>

      {/* UNSEAL & READ LETTER MODAL */}
      <Modal
        open={Boolean(activeReadingLetter)}
        onClose={() => setReadingLetterId(null)}
        title={activeReadingLetter?.title ?? 'Letter'}
        subtitle={
          activeReadingLetter
            ? `Written ${formatLongDate(activeReadingLetter.writtenDate)} · Unlocked ${activeReadingLetter.unlockDate}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {activeReadingLetter && (
          <motion.div
            key={activeReadingLetter.id}
            initial={
              justUnsealedId === activeReadingLetter.id
                ? { opacity: 0, y: 18, scale: 0.97 }
                : { opacity: 0 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.35, ease: MOTION_EASE }}
            className="space-y-5"
          >
            {justUnsealedId === activeReadingLetter.id && (
              <div className="px-3 py-2 border border-[var(--accent)] bg-[var(--accent)]/10 text-sm text-[var(--accent)] inline-flex items-center gap-2 w-full">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Seal broken — welcome back to a message from your past self.</span>
              </div>
            )}

            <div className="p-4 sm:p-5 border border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-code text-[var(--text-muted)] pb-2 border-b border-[var(--border-hairline)]">
                <span>FROM: PAST SELF ({activeReadingLetter.writtenDate})</span>
                {activeReadingLetter.moodWhenWritten && (
                  <span>MOOD THEN: {MOOD_LABELS[activeReadingLetter.moodWhenWritten]}</span>
                )}
              </div>
              <div className="text-lg leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
                {activeReadingLetter.body}
              </div>
            </div>

            {/* Reflection upon reading */}
            <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
              <label
                htmlFor="letter-reflection"
                className="block text-base text-[var(--text-secondary)]"
              >
                Reflection upon reading (optional)
              </label>
              <textarea
                id="letter-reflection"
                rows={3}
                value={
                  activeReadingLetter.id in reflectionDrafts
                    ? reflectionDrafts[activeReadingLetter.id]
                    : activeReadingLetter.reflectionOnOpen
                }
                onChange={(e) =>
                  setReflectionDrafts((prev) => ({
                    ...prev,
                    [activeReadingLetter.id]: e.target.value,
                  }))
                }
                placeholder="How does it feel to read this now? What actually happened?"
                className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
              />
              <div className="flex items-center justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setReadingLetterId(null)}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleSaveReflection(activeReadingLetter)}
                >
                  {savedReflectionId === activeReadingLetter.id
                    ? 'Reflection saved'
                    : 'Save reflection'}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </Modal>

      {/* COMPOSE / EDIT MODAL */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title={editing ? 'Edit sealed letter' : 'Write a letter to your future self'}
        subtitle="Seal your thoughts today and choose the date they will unlock."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveCompose} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="ltr-title" className="block text-base text-[var(--text-secondary)]">
              Letter subject
            </label>
            <input
              id="ltr-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Dear Future Me — One Year From Today"
              className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ltr-unlock" className="block text-base text-[var(--text-secondary)]">
              Unlock date
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="ltr-unlock"
                type="date"
                required
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="min-h-[40px] px-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)] tnum"
              />
              {[
                { label: '+1 Month', days: 30 },
                { label: '+6 Months', days: 182 },
                { label: '+1 Year', days: 365 },
                { label: '+5 Years', days: 1825 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setUnlockDate(shiftDateKey(today, preset.days))}
                  className="min-h-[38px] px-2.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="ltr-body" className="block text-base text-[var(--text-secondary)]">
              Your letter
            </label>
            <textarea
              id="ltr-body"
              rows={7}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What matters to you right now? What do you hope you remember when you open this?"
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)] leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="space-y-1">
              <span className="block text-sm text-[var(--text-secondary)]">
                Mood while writing
              </span>
              <div className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setMoodWhenWritten(lvl)}
                    className={`min-h-[36px] text-sm tnum cursor-pointer ${
                      moodWhenWritten === lvl
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-4 sm:pt-5">
              <Checkbox
                checked={showOnCalendar}
                onChange={() => setShowOnCalendar((v) => !v)}
                ariaLabel="Show unlock date on Calendar"
              />
              <span className="text-sm text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Show unlock date on Calendar</span>
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-rule)] flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              size="md"
              disabled={!title.trim() || !body.trim()}
            >
              <Lock className="w-4 h-4" />
              <span>{editing ? 'Update sealed letter' : 'Seal letter'}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
