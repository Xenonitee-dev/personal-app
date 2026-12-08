import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  BookCheck,
  BookOpen,
  Calendar,
  Check,
  Edit3,
  Plus,
  Quote as QuoteIcon,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BOOK_STATUS_OPTIONS,
  type BookItem,
  type BookNote,
  type BookPageLog,
  type BookQuote,
  type BookStatus,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { getBookDaysToRead, getBookProgressPercent } from '../../storage/readingStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { MOTION_EASE, TAP_PRESS, TRANSITION_BASE, TRANSITION_FAST } from '../../design/motion';
import { BookCoverArt } from './BookCoverArt';
import { StarRating } from './StarRating';
import { RichNoteEditor, RichNoteRenderer } from './RichNoteEditor';
import { PagesBarChart } from './PagesBarChart';

type DetailTab = 'pages' | 'notes' | 'quotes' | 'apply';

interface BookDetailViewProps {
  book: BookItem;
  hideCoverWhileAnimating: boolean;
  celebrateFinish: boolean;
  onDismissCelebration: () => void;
  onBack: (coverRect: { top: number; left: number; width: number; height: number } | null) => void;
  onRequestEdit: (book: BookItem) => void;
  onRequestDelete: (book: BookItem) => void;
  onRequestShelfChange: (book: BookItem, nextStatus: BookStatus) => void;
  onNavigateCalendar?: () => void;
  onFeedback: (msg: string) => void;
}

export function BookDetailView({
  book,
  hideCoverWhileAnimating,
  celebrateFinish,
  onDismissCelebration,
  onBack,
  onRequestEdit,
  onRequestDelete,
  onRequestShelfChange,
  onNavigateCalendar,
  onFeedback,
}: BookDetailViewProps) {
  const {
    data,
    setBookRating,
    logBookPages,
    updateBookPageLog,
    deleteBookPageLog,
    addBookNote,
    updateBookNote,
    deleteBookNote,
    addBookQuote,
    updateBookQuote,
    toggleQuoteFavorite,
    deleteBookQuote,
    addBookTakeaway,
    toggleBookTakeaway,
    updateBookTakeaway,
    deleteBookTakeaway,
  } = useLifeStore();

  const prefersReduced = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DetailTab>('pages');

  // --- Pages Log form ---
  const [logDate, setLogDate] = useState(getTodayKey());
  const [logMode, setLogMode] = useState<'pages' | 'stopped'>('pages');
  const [logValue, setLogValue] = useState(String(data.reading.dailyPageGoal || 25));
  const [logNote, setLogNote] = useState('');
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editLogDraft, setEditLogDraft] = useState<{
    date: string;
    pagesRead: string;
    stoppedOnPage: string;
    note: string;
  }>({ date: '', pagesRead: '', stoppedOnPage: '', note: '' });

  // --- Notes state ---
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [notePage, setNotePage] = useState('');
  const [noteDate, setNoteDate] = useState(getTodayKey());
  const [noteTagsInput, setNoteTagsInput] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const [noteSort, setNoteSort] = useState<'newest' | 'oldest' | 'page' | 'title'>('newest');

  // --- Quotes state ---
  const [quoteText, setQuoteText] = useState('');
  const [quotePage, setQuotePage] = useState('');
  const [quoteComment, setQuoteComment] = useState('');
  const [quoteFav, setQuoteFav] = useState(true);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);

  // --- To Apply state ---
  const [applyText, setApplyText] = useState('');
  const [applyDueDate, setApplyDueDate] = useState('');
  const [editingTakeawayId, setEditingTakeawayId] = useState<string | null>(null);
  const [editTakeawayText, setEditTakeawayText] = useState('');
  const [editTakeawayDue, setEditTakeawayDue] = useState('');

  const pct = getBookProgressPercent(book);
  const pagesLeft = Math.max(0, book.totalPages - book.pagesRead);
  const daysToRead = getBookDaysToRead(book);

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    const list = book.notes.filter((n) => {
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (noteSort === 'oldest') return a.date.localeCompare(b.date);
      if (noteSort === 'page') return (a.pageNumber ?? 99999) - (b.pageNumber ?? 99999);
      if (noteSort === 'title') return a.title.localeCompare(b.title);
      return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    });
  }, [book.notes, noteSearch, noteSort]);

  const sortedLogs = useMemo(
    () =>
      [...book.pagesLog].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      ),
    [book.pagesLog]
  );

  const handleBackClick = () => {
    const coverEl = document.querySelector(`[data-book-detail-cover="${book.id}"]`);
    if (coverEl) {
      const r = coverEl.getBoundingClientRect();
      onBack({ top: r.top, left: r.left, width: r.width, height: r.height });
    } else {
      onBack(null);
    }
  };

  // --- Handlers ---
  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.round(Number(logValue) || 0);
    if (val <= 0) return;
    if (logMode === 'stopped' && val <= book.pagesRead) {
      onFeedback(`Stopped page must exceed current page (${book.pagesRead}).`);
      return;
    }
    const created = logBookPages(book.id, {
      date: logDate || getTodayKey(),
      mode: logMode,
      value: val,
      note: logNote,
    });
    if (created) {
      setLogNote('');
      onFeedback(`Logged ${created.pagesRead} pages.`);
    }
  };

  const startEditLog = (entry: BookPageLog) => {
    setEditingLogId(entry.id);
    setEditLogDraft({
      date: entry.date,
      pagesRead: String(entry.pagesRead),
      stoppedOnPage: entry.stoppedOnPage !== null ? String(entry.stoppedOnPage) : '',
      note: entry.note,
    });
  };

  const saveEditLog = (logId: string) => {
    updateBookPageLog(book.id, logId, {
      date: editLogDraft.date || getTodayKey(),
      pagesRead: Math.max(1, Math.round(Number(editLogDraft.pagesRead) || 1)),
      stoppedOnPage: editLogDraft.stoppedOnPage.trim()
        ? Math.max(0, Math.round(Number(editLogDraft.stoppedOnPage)))
        : null,
      note: editLogDraft.note,
    });
    setEditingLogId(null);
    onFeedback('Updated page log entry.');
  };

  const openNewNote = () => {
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteContent('');
    setNotePage(book.pagesRead > 0 ? String(book.pagesRead) : '');
    setNoteDate(getTodayKey());
    setNoteTagsInput('');
    setNoteFormOpen(true);
  };

  const openEditNote = (note: BookNote) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNotePage(note.pageNumber !== null ? String(note.pageNumber) : '');
    setNoteDate(note.date);
    setNoteTagsInput(note.tags.join(', '));
    setNoteFormOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteContent.trim()) return;
    const tags = noteTagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const pageNum = notePage.trim() ? Number(notePage) : null;
    if (editingNoteId) {
      updateBookNote(book.id, editingNoteId, {
        title: noteTitle,
        content: noteContent,
        pageNumber: pageNum,
        date: noteDate,
        tags,
      });
      onFeedback('Updated note.');
    } else {
      addBookNote(book.id, {
        title: noteTitle,
        content: noteContent,
        pageNumber: pageNum,
        date: noteDate,
        tags,
      });
      onFeedback('Saved new note.');
    }
    setNoteFormOpen(false);
    setEditingNoteId(null);
  };

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteText.trim()) return;
    const pageNum = quotePage.trim() ? Number(quotePage) : null;
    if (editingQuoteId) {
      updateBookQuote(book.id, editingQuoteId, {
        text: quoteText,
        pageNumber: pageNum,
        comment: quoteComment,
        favorite: quoteFav,
      });
      setEditingQuoteId(null);
      onFeedback('Updated quote.');
    } else {
      addBookQuote(book.id, {
        text: quoteText,
        pageNumber: pageNum,
        comment: quoteComment,
        favorite: quoteFav,
      });
      onFeedback('Saved quote.');
    }
    setQuoteText('');
    setQuotePage('');
    setQuoteComment('');
    setQuoteFav(true);
  };

  const startEditQuote = (q: BookQuote) => {
    setEditingQuoteId(q.id);
    setQuoteText(q.text);
    setQuotePage(q.pageNumber !== null ? String(q.pageNumber) : '');
    setQuoteComment(q.comment);
    setQuoteFav(q.favorite);
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyText.trim()) return;
    addBookTakeaway(book.id, {
      text: applyText,
      dueDate: applyDueDate || null,
    });
    setApplyText('');
    setApplyDueDate('');
    onFeedback(
      applyDueDate
        ? 'Added takeaway and scheduled it on Calendar.'
        : 'Added takeaway to "To apply".'
    );
  };

  const stagger = (step: number) =>
    prefersReduced
      ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.16 } } }
      : {
          initial: { opacity: 0, y: 12 },
          animate: {
            opacity: 1,
            y: 0,
            transition: {
              duration: 0.26,
              delay: 0.14 + step * 0.06,
              ease: MOTION_EASE,
            },
          },
        };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="md" onClick={handleBackClick}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back to library</span>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="md" onClick={() => onRequestEdit(book)}>
            <Edit3 className="w-4 h-4" />
            <span>Edit book</span>
          </Button>
          <Button variant="danger" size="md" onClick={() => onRequestDelete(book)}>
            <Trash2 className="w-4 h-4" />
            <span>Delete book</span>
          </Button>
        </div>
      </div>

      {/* Finished Book Celebration Banner */}
      <AnimatePresence>
        {celebrateFinish && (
          <motion.div
            role="status"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: TRANSITION_BASE }}
            exit={{ opacity: 0, y: -6, transition: TRANSITION_FAST }}
            className="p-4 sm:p-5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] relative overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm text-[var(--accent)] tracking-[0.04em]">
                  BOOK COMPLETED · 100%
                </p>
                <h2 className="text-2xl sm:text-3xl leading-none">
                  Finished “{book.title}”
                </h2>
                <p className="text-base opacity-85 tnum">
                  {book.totalPages} pages complete
                  {daysToRead !== null ? ` · Read in ${daysToRead} day${daysToRead === 1 ? '' : 's'}` : ''}
                  . Rate it or capture your top takeaways below.
                </p>
              </div>
              <button
                type="button"
                onClick={onDismissCelebration}
                aria-label="Dismiss celebration"
                className="p-1.5 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* Cohesive geometric celebration rule sweep */}
            {!prefersReduced && (
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.55, ease: MOTION_EASE }}
                className="origin-left h-1 bg-[var(--accent)] mt-3"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Book Hero Card */}
      <TextmodeFrame className="p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Shared-Element Target Cover Slot */}
          <div className="md:col-span-4 lg:col-span-3">
            <div
              data-book-detail-cover={book.id}
              className={`max-w-[210px] mx-auto md:max-w-none transition-opacity duration-100 ${
                hideCoverWhileAnimating ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <BookCoverArt book={book} size="lg" />
            </div>
          </div>

          {/* Title, Author, Status, Rating, Progress, Dates */}
          <div className="md:col-span-8 lg:col-span-9 space-y-5 min-w-0">
            <motion.div {...stagger(0)} className="space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-[var(--text-muted)]">
                <span>{book.genre}</span>
                <span aria-hidden="true">·</span>
                <span className="tnum">{book.totalPages} pages</span>
              </div>
              <h1 className="text-3xl sm:text-4xl leading-[0.95] text-[var(--text-primary)] tracking-[-0.02em] text-balance">
                {book.title}
              </h1>
              <p className="text-xl text-[var(--text-secondary)]">{book.author}</p>
            </motion.div>

            {/* Shelf Switcher + Interactive Rating */}
            <motion.div
              {...stagger(1)}
              className="flex flex-wrap items-center justify-between gap-3 pt-1"
            >
              <div
                className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
                role="group"
                aria-label="Change book shelf"
              >
                {BOOK_STATUS_OPTIONS.map((opt) => {
                  const active = book.status === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileTap={TAP_PRESS}
                      transition={TRANSITION_FAST}
                      aria-pressed={active}
                      onClick={() => {
                        if (!active) onRequestShelfChange(book, opt.id);
                      }}
                      className={`min-h-[40px] px-3.5 text-base leading-none whitespace-nowrap cursor-pointer interactive-transition ${
                        active
                          ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {opt.label}
                    </motion.button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-base text-[var(--text-muted)]">Rating</span>
                <StarRating
                  value={book.rating}
                  onChange={(r) => {
                    setBookRating(book.id, r);
                    onFeedback(r > 0 ? `Rated ${r}/5 stars.` : 'Cleared rating.');
                  }}
                  size="md"
                />
              </div>
            </motion.div>

            {/* Progress Bar + Page Counters */}
            <motion.div {...stagger(2)} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-lg text-[var(--text-primary)] tnum">
                  {book.pagesRead} / {book.totalPages} pages read
                </span>
                <span className="text-base text-[var(--text-muted)] tnum">
                  {pagesLeft === 0 ? 'Complete' : `${pagesLeft} pages left`} ·{' '}
                  <span className="text-[var(--accent)]">{pct}%</span>
                </span>
              </div>
              <ProgressBar
                value={pct}
                label={`${book.title} reading progress`}
                accent={book.status === 'reading' || pct >= 100}
                showBlocks
                blockCount={16}
              />
            </motion.div>

            {/* Important Dates Strip */}
            <motion.div
              {...stagger(3)}
              className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-rule)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)] bg-[var(--bg-subtle)]/40"
            >
              <div className="p-3">
                <p className="text-sm text-[var(--text-muted)]">Date added</p>
                <p className="text-lg text-[var(--text-primary)] tnum mt-0.5">
                  {formatShortDate(book.dateAdded)}
                </p>
              </div>
              <div className="p-3">
                <p className="text-sm text-[var(--text-muted)]">Date started</p>
                <p className="text-lg text-[var(--text-primary)] tnum mt-0.5">
                  {book.dateStarted ? formatShortDate(book.dateStarted) : '—'}
                </p>
              </div>
              <div className="p-3">
                <p className="text-sm text-[var(--text-muted)]">Date finished</p>
                <p className="text-lg text-[var(--text-primary)] tnum mt-0.5">
                  {book.dateFinished ? formatShortDate(book.dateFinished) : '—'}
                </p>
              </div>
              <div className="p-3">
                <p className="text-sm text-[var(--text-muted)]">Days to read</p>
                <p className="text-lg text-[var(--accent)] tnum mt-0.5">
                  {daysToRead !== null
                    ? `${daysToRead} day${daysToRead === 1 ? '' : 's'}`
                    : '—'}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </TextmodeFrame>

      {/* Book Content Tabs: Pages Log · Notes · Quotes · To Apply */}
      <motion.div {...stagger(4)} className="space-y-4">
        <div
          className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)]"
          role="tablist"
          aria-label="Book sections"
        >
          {(
            [
              { id: 'pages', label: 'Pages Log', count: book.pagesLog.length },
              { id: 'notes', label: 'Notes', count: book.notes.length },
              { id: 'quotes', label: 'Quotes', count: book.quotes.length },
              { id: 'apply', label: 'To Apply', count: book.toApply.length },
            ] as { id: DetailTab; label: string; count: number }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[46px] px-4 text-lg leading-none flex items-center justify-between gap-2 whitespace-nowrap cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-base tnum ${active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
                  {tab.count}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* TAB 1: PAGES LOG */}
        {activeTab === 'pages' && (
          <div className="space-y-4">
            <TextmodeFrame className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xl text-[var(--text-primary)]">Record Reading Session</h3>
                <div className="inline-flex border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                  <button
                    type="button"
                    onClick={() => {
                      setLogMode('pages');
                      setLogValue(String(data.reading.dailyPageGoal || 25));
                    }}
                    className={`min-h-[34px] px-3 text-sm cursor-pointer interactive-transition ${
                      logMode === 'pages'
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    Pages read
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLogMode('stopped');
                      setLogValue(
                        String(Math.min(book.totalPages, book.pagesRead + 20))
                      );
                    }}
                    className={`min-h-[34px] px-3 text-sm cursor-pointer interactive-transition ${
                      logMode === 'stopped'
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    Stopped on page
                  </button>
                </div>
              </div>

              <form onSubmit={handleLogSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  aria-label="Reading date"
                  className="sm:col-span-3 min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                />
                <input
                  type="number"
                  min={1}
                  max={book.totalPages}
                  value={logValue}
                  onChange={(e) => setLogValue(e.target.value)}
                  aria-label={logMode === 'pages' ? 'Pages read' : 'Stopped on page'}
                  placeholder={logMode === 'pages' ? 'Pages' : 'Page #'}
                  className="sm:col-span-2 min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
                />
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="Optional note (e.g., Chapter 6)"
                  className="sm:col-span-5 min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <Button type="submit" variant="accent" size="md" className="sm:col-span-2 w-full">
                  <Plus className="w-4 h-4" />
                  <span>Log</span>
                </Button>
              </form>

              <PagesBarChart
                logs={book.pagesLog}
                dailyGoal={data.reading.dailyPageGoal}
                title="Pages logged for this book (14 days)"
              />

              {/* History List */}
              <div className="space-y-2">
                <h4 className="text-lg text-[var(--text-secondary)]">
                  Entry History ({sortedLogs.length})
                </h4>
                {sortedLogs.length === 0 ? (
                  <p className="text-base text-[var(--text-muted)] py-4 text-center border border-dashed border-[var(--border-rule)]">
                    No reading sessions logged for this book yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-rule)]">
                    {sortedLogs.map((entry) => {
                      const isEditing = editingLogId === entry.id;
                      return (
                        <li key={entry.id} className="py-3">
                          {isEditing ? (
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <input
                                type="date"
                                value={editLogDraft.date}
                                onChange={(e) =>
                                  setEditLogDraft((d) => ({ ...d, date: e.target.value }))
                                }
                                className="sm:col-span-3 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base tnum"
                              />
                              <input
                                type="number"
                                min={1}
                                value={editLogDraft.pagesRead}
                                onChange={(e) =>
                                  setEditLogDraft((d) => ({ ...d, pagesRead: e.target.value }))
                                }
                                placeholder="Pages"
                                className="sm:col-span-2 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base tnum"
                              />
                              <input
                                type="number"
                                min={0}
                                value={editLogDraft.stoppedOnPage}
                                onChange={(e) =>
                                  setEditLogDraft((d) => ({ ...d, stoppedOnPage: e.target.value }))
                                }
                                placeholder="At p."
                                className="sm:col-span-2 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base tnum"
                              />
                              <input
                                type="text"
                                value={editLogDraft.note}
                                onChange={(e) =>
                                  setEditLogDraft((d) => ({ ...d, note: e.target.value }))
                                }
                                placeholder="Note"
                                className="sm:col-span-3 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base"
                              />
                              <div className="sm:col-span-2 flex items-center justify-end gap-1">
                                <Button
                                  variant="accent"
                                  size="icon"
                                  onClick={() => saveEditLog(entry.id)}
                                  aria-label="Save page log"
                                >
                                  <Check className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setEditingLogId(null)}
                                  aria-label="Cancel edit"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 text-lg leading-tight">
                                  <span className="text-[var(--text-primary)] tnum">
                                    +{entry.pagesRead} pages
                                  </span>
                                  {entry.stoppedOnPage !== null && (
                                    <span className="text-sm text-[var(--text-muted)] tnum">
                                      · stopped p. {entry.stoppedOnPage}
                                    </span>
                                  )}
                                  <span className="text-sm text-[var(--text-muted)] tnum">
                                    · {formatShortDate(entry.date)}
                                  </span>
                                </div>
                                {entry.note && (
                                  <p className="text-base text-[var(--text-secondary)] mt-0.5">
                                    {entry.note}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => startEditLog(entry)}
                                  aria-label="Edit page log"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    deleteBookPageLog(book.id, entry.id);
                                    onFeedback('Deleted page log entry.');
                                  }}
                                  aria-label="Delete page log"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </TextmodeFrame>
          </div>
        )}

        {/* TAB 2: NOTES */}
        {activeTab === 'notes' && (
          <TextmodeFrame className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Search notes or tags..."
                    className="w-full min-h-[40px] pl-9 pr-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
                <select
                  value={noteSort}
                  onChange={(e) =>
                    setNoteSort(e.target.value as 'newest' | 'oldest' | 'page' | 'title')
                  }
                  aria-label="Sort notes"
                  className="min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="page">By page #</option>
                  <option value="title">By title</option>
                </select>
              </div>
              <Button
                variant="accent"
                size="md"
                onClick={noteFormOpen ? () => setNoteFormOpen(false) : openNewNote}
              >
                <Plus className="w-4 h-4" />
                <span>{noteFormOpen ? 'Close editor' : 'New note'}</span>
              </Button>
            </div>

            <AnimatePresence initial={false}>
              {noteFormOpen && (
                <motion.form
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0, transition: TRANSITION_BASE }}
                  exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
                  onSubmit={handleSaveNote}
                  className="p-4 border border-[var(--border-strong)] bg-[var(--bg-subtle)]/40 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder="Note title (e.g., Chapter 4 — Synthesis)"
                      required
                      className="sm:col-span-6 min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)]"
                    />
                    <input
                      type="number"
                      min={1}
                      value={notePage}
                      onChange={(e) => setNotePage(e.target.value)}
                      placeholder="Page # (opt.)"
                      className="sm:col-span-3 min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                    />
                    <input
                      type="date"
                      value={noteDate}
                      onChange={(e) => setNoteDate(e.target.value)}
                      className="sm:col-span-3 min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                    />
                  </div>

                  <RichNoteEditor value={noteContent} onChange={setNoteContent} />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <input
                      type="text"
                      value={noteTagsInput}
                      onChange={(e) => setNoteTagsInput(e.target.value)}
                      placeholder="Tags separated by commas (e.g., craft, systems, design)"
                      className="flex-1 min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="md"
                        onClick={() => {
                          setNoteFormOpen(false);
                          setEditingNoteId(null);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" variant="accent" size="md">
                        {editingNoteId ? 'Update note' : 'Save note'}
                      </Button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {filteredNotes.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[var(--border-rule)] space-y-2">
                <BookOpen className="w-5 h-5 mx-auto text-[var(--text-muted)]" />
                <p className="text-lg text-[var(--text-secondary)]">
                  {book.notes.length === 0
                    ? 'No notes written for this book yet.'
                    : 'No notes match your search.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredNotes.map((note) => (
                  <article
                    key={note.id}
                    className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-xl text-[var(--text-primary)] leading-tight">
                          {note.title}
                        </h4>
                        <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
                          {formatShortDate(note.date)}
                          {note.pageNumber !== null ? ` · p. ${note.pageNumber}` : ''}
                          {note.tags.length > 0
                            ? ` · ${note.tags.map((t) => `#${t}`).join(' ')}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditNote(note)}
                          aria-label={`Edit note ${note.title}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            deleteBookNote(book.id, note.id);
                            onFeedback('Deleted note.');
                          }}
                          aria-label={`Delete note ${note.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                        </Button>
                      </div>
                    </div>
                    <RichNoteRenderer content={note.content} />
                  </article>
                ))}
              </div>
            )}
          </TextmodeFrame>
        )}

        {/* TAB 3: QUOTES */}
        {activeTab === 'quotes' && (
          <TextmodeFrame className="p-5 space-y-4">
            <form
              onSubmit={handleQuoteSubmit}
              className="p-4 border border-[var(--border-strong)] bg-[var(--bg-subtle)]/40 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg text-[var(--text-primary)]">
                  {editingQuoteId ? 'Edit Quote' : 'Save a Quote'}
                </h3>
                <button
                  type="button"
                  onClick={() => setQuoteFav((v) => !v)}
                  aria-pressed={quoteFav}
                  className="min-h-[34px] px-2.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] inline-flex items-center gap-1.5 text-base cursor-pointer interactive-transition"
                >
                  <Star
                    className={`w-4 h-4 ${
                      quoteFav
                        ? 'fill-[var(--accent)] text-[var(--accent)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span>{quoteFav ? 'Favorited' : 'Mark favorite'}</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Paste or type a passage worth keeping..."
                required
                className="w-full p-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="number"
                  min={1}
                  value={quotePage}
                  onChange={(e) => setQuotePage(e.target.value)}
                  placeholder="Page #"
                  className="sm:col-span-2 min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base tnum"
                />
                <input
                  type="text"
                  value={quoteComment}
                  onChange={(e) => setQuoteComment(e.target.value)}
                  placeholder="Optional reflection or context..."
                  className="sm:col-span-7 min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base"
                />
                <div className="sm:col-span-3 flex items-center justify-end gap-1.5">
                  {editingQuoteId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="md"
                      onClick={() => {
                        setEditingQuoteId(null);
                        setQuoteText('');
                        setQuotePage('');
                        setQuoteComment('');
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button type="submit" variant="accent" size="md" className="w-full">
                    {editingQuoteId ? 'Update' : 'Save quote'}
                  </Button>
                </div>
              </div>
            </form>

            {book.quotes.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[var(--border-rule)] space-y-2">
                <QuoteIcon className="w-5 h-5 mx-auto text-[var(--text-muted)]" />
                <p className="text-lg text-[var(--text-secondary)]">
                  No quotes saved from this book yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {book.quotes.map((q) => (
                  <article
                    key={q.id}
                    className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <blockquote className="text-xl italic text-[var(--text-primary)] leading-snug">
                        “{q.text}”
                      </blockquote>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleQuoteFavorite(book.id, q.id)}
                          aria-label={q.favorite ? 'Remove from favorite quotes' : 'Favorite quote'}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              q.favorite
                                ? 'fill-[var(--accent)] text-[var(--accent)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          />
                        </button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditQuote(q)}
                          aria-label="Edit quote"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            deleteBookQuote(book.id, q.id);
                            onFeedback('Deleted quote.');
                          }}
                          aria-label="Delete quote"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                        </Button>
                      </div>
                    </div>
                    {q.comment && (
                      <p className="text-base text-[var(--text-secondary)]">{q.comment}</p>
                    )}
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      {q.pageNumber !== null ? `p. ${q.pageNumber}` : 'No page #'} ·{' '}
                      {formatShortDate(q.date)}
                      {q.favorite ? ' · Favorite' : ''}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </TextmodeFrame>
        )}

        {/* TAB 4: TO APPLY */}
        {activeTab === 'apply' && (
          <TextmodeFrame className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xl text-[var(--text-primary)]">Takeaways to Apply</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  Set an optional due date to show an actionable takeaway on your Calendar.
                </p>
              </div>
              {onNavigateCalendar && (
                <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Open Calendar</span>
                </Button>
              )}
            </div>

            <form onSubmit={handleApplySubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={applyText}
                onChange={(e) => setApplyText(e.target.value)}
                placeholder="What concrete habit, experiment, or change will you apply?"
                required
                className="sm:col-span-7 min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <input
                type="date"
                value={applyDueDate}
                onChange={(e) => setApplyDueDate(e.target.value)}
                aria-label="Optional due date for Calendar"
                className="sm:col-span-3 min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
              <Button type="submit" variant="accent" size="md" className="sm:col-span-2 w-full">
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </Button>
            </form>

            {book.toApply.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[var(--border-rule)] space-y-2">
                <BookCheck className="w-5 h-5 mx-auto text-[var(--text-muted)]" />
                <p className="text-lg text-[var(--text-secondary)]">
                  No action takeaways listed yet.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-rule)]">
                {book.toApply.map((item) => {
                  const isEditing = editingTakeawayId === item.id;
                  return (
                    <li key={item.id} className="py-3">
                      {isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={editTakeawayText}
                            onChange={(e) => setEditTakeawayText(e.target.value)}
                            className="sm:col-span-7 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base"
                          />
                          <input
                            type="date"
                            value={editTakeawayDue}
                            onChange={(e) => setEditTakeawayDue(e.target.value)}
                            className="sm:col-span-3 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base tnum"
                          />
                          <div className="sm:col-span-2 flex items-center justify-end gap-1">
                            <Button
                              variant="accent"
                              size="icon"
                              onClick={() => {
                                updateBookTakeaway(book.id, item.id, {
                                  text: editTakeawayText,
                                  dueDate: editTakeawayDue || null,
                                });
                                setEditingTakeawayId(null);
                                onFeedback('Updated takeaway.');
                              }}
                              aria-label="Save takeaway"
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditingTakeawayId(null)}
                              aria-label="Cancel edit"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <Checkbox
                              checked={item.completed}
                              onChange={() => toggleBookTakeaway(book.id, item.id)}
                              ariaLabel={`Mark takeaway "${item.text}" ${
                                item.completed ? 'incomplete' : 'done'
                              }`}
                              accent
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-lg leading-snug ${
                                  item.completed
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.text}
                              </p>
                              <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
                                {item.dueDate
                                  ? `Due ${formatShortDate(item.dueDate)} · Synced to Calendar`
                                  : 'No due date'}
                                {item.completed && item.completedAt
                                  ? ` · Done ${formatShortDate(item.completedAt)}`
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingTakeawayId(item.id);
                                setEditTakeawayText(item.text);
                                setEditTakeawayDue(item.dueDate ?? '');
                              }}
                              aria-label="Edit takeaway"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                deleteBookTakeaway(book.id, item.id);
                                onFeedback('Removed takeaway.');
                              }}
                              aria-label="Delete takeaway"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </TextmodeFrame>
        )}
      </motion.div>
    </div>
  );
}
