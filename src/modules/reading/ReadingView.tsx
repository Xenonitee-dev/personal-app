import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BookOpen, BookPlus, RotateCcw, X } from 'lucide-react';
import type { BookItem, BookStatus } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { computeReadingStats } from '../../storage/readingStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, pageVariants } from '../../design/motion';
import { BookLibraryView } from './BookLibraryView';
import { BookDetailView } from './BookDetailView';
import { BookFormModal } from './BookFormModal';
import { ShelfDatePromptModal } from './ShelfDatePromptModal';
import { QuickLogPagesModal } from './QuickLogPagesModal';
import { FavoriteQuotesPanel } from './FavoriteQuotesPanel';
import { KnowledgeLibraryPanel } from './KnowledgeLibraryPanel';
import {
  BookTransitionOverlay,
  type BookTransitionRect,
  type BookTransitionState,
} from './BookTransitionOverlay';

type ReadingSection = 'library' | 'quotes' | 'knowledge';

interface ReadingViewProps {
  onNavigateCalendar?: () => void;
}

export function ReadingView({ onNavigateCalendar }: ReadingViewProps) {
  const { data, moveBookShelf, deleteBook, restoreDeletedBook } = useLifeStore();
  const prefersReduced = useReducedMotion();

  const [section, setSection] = useState<ReadingSection>('library');
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [transition, setTransition] = useState<BookTransitionState | null>(null);

  // Modals & prompts
  const [bookFormOpen, setBookFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookItem | null>(null);
  const [defaultAddStatus, setDefaultAddStatus] = useState<BookStatus>('to-read');
  const [quickLogOpen, setQuickLogOpen] = useState(false);

  const [shelfPrompt, setShelfPrompt] = useState<{
    book: BookItem;
    targetStatus: 'reading' | 'finished';
  } | null>(null);

  const [confirmDeleteBook, setConfirmDeleteBook] = useState<BookItem | null>(null);
  const [undoBook, setUndoBook] = useState<BookItem | null>(null);
  const [celebrateBookId, setCelebrateBookId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeBook = useMemo(
    () => (activeBookId ? data.reading.books.find((b) => b.id === activeBookId) ?? null : null),
    [activeBookId, data.reading.books]
  );

  const stats = useMemo(() => computeReadingStats(data.reading.books), [data.reading.books]);

  const favQuotesCount = useMemo(
    () =>
      data.reading.books.reduce(
        (sum, b) => sum + b.quotes.filter((q) => q.favorite).length,
        0
      ),
    [data.reading.books]
  );

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!undoBook) return;
    const t = window.setTimeout(() => setUndoBook(null), 8000);
    return () => window.clearTimeout(t);
  }, [undoBook]);

  const handleOpenBook = (book: BookItem, coverRect: BookTransitionRect | null) => {
    setSection('library');
    setActiveBookId(book.id);
    if (coverRect && !prefersReduced) {
      setTransition({
        book,
        direction: 'open',
        fromRect: coverRect,
        toRect: null,
      });
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleBackToLibrary = (coverRect: BookTransitionRect | null) => {
    const closingBook = activeBook;
    setActiveBookId(null);
    setCelebrateBookId(null);
    if (closingBook && coverRect && !prefersReduced) {
      setTransition({
        book: closingBook,
        direction: 'close',
        fromRect: coverRect,
        toRect: null,
      });
    }
  };

  const handleRequestShelfMove = (book: BookItem, nextStatus: BookStatus) => {
    if (nextStatus === 'reading' || nextStatus === 'finished') {
      setShelfPrompt({ book, targetStatus: nextStatus });
      return;
    }
    moveBookShelf(book.id, 'to-read');
    setFeedback(`Moved "${book.title}" to To Read.`);
  };

  const handleConfirmShelfDate = (dateKey: string) => {
    if (!shelfPrompt) return;
    const { book, targetStatus } = shelfPrompt;
    if (targetStatus === 'reading') {
      moveBookShelf(book.id, 'reading', { startDate: dateKey });
      setFeedback(`Started "${book.title}" on ${dateKey}.`);
    } else {
      moveBookShelf(book.id, 'finished', { finishDate: dateKey });
      setCelebrateBookId(book.id);
      setFeedback(`Finished "${book.title}" — ${book.totalPages} pages complete!`);
    }
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteBook) return;
    const target = confirmDeleteBook;
    deleteBook(target.id);
    if (activeBookId === target.id) setActiveBookId(null);
    setUndoBook(target);
    setConfirmDeleteBook(null);
    setFeedback(`Deleted "${target.title}".`);
  };

  const bannerIntensity =
    data.reading.dailyPageGoal > 0
      ? Math.max(0.25, Math.min(1, stats.todayPagesRead / data.reading.dailyPageGoal))
      : 0.35;

  return (
    <div className="space-y-5">
      {/* Shared-Element Book Cover Opening & Closing Overlay */}
      <BookTransitionOverlay
        transition={transition}
        onComplete={() => setTransition(null)}
      />

      {/* Unified Hero Header (hidden inside Book Detail so cover owns top focus) */}
      {!activeBook && (
        <>
          <AsciiHeroBanner
            kicker={`LIBRARY · ${stats.todayPagesRead}/${data.reading.dailyPageGoal} PAGES TODAY`}
            title="Reading"
            italicSuffix="& Knowledge"
            intensity={bannerIntensity}
            rightSlot={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setQuickLogOpen(true)}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Log pages</span>
                </Button>
                <Button
                  variant="accent"
                  size="md"
                  onClick={() => {
                    setEditingBook(null);
                    setDefaultAddStatus('to-read');
                    setBookFormOpen(true);
                  }}
                >
                  <BookPlus className="w-4 h-4" />
                  <span>Add book</span>
                </Button>
              </div>
            }
          />

          {/* Top Section Switcher: Book Library · Favorite Quotes · Knowledge Library */}
          <div
            className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)]"
            role="tablist"
            aria-label="Reading and Knowledge sections"
          >
            {(
              [
                { id: 'library', label: 'Book Library', count: data.reading.books.length },
                { id: 'quotes', label: 'Favorite Quotes', count: favQuotesCount },
                {
                  id: 'knowledge',
                  label: 'Knowledge Library',
                  count: data.reading.knowledgeItems.length,
                },
              ] as { id: ReadingSection; label: string; count: number }[]
            ).map((tab) => {
              const active = section === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  whileTap={TAP_PRESS}
                  transition={TRANSITION_FAST}
                  onClick={() => setSection(tab.id)}
                  className={`min-h-[46px] px-3 sm:px-4 text-base sm:text-lg leading-none flex items-center justify-between gap-2 cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={`text-sm sm:text-base tnum shrink-0 ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </>
      )}

      {/* Undo Delete Banner or Live Feedback */}
      <AnimatePresence>
        {(undoBook || feedback) && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-base">{feedback || `Deleted "${undoBook?.title}".`}</span>
            <div className="flex items-center gap-2">
              {undoBook && (
                <button
                  type="button"
                  onClick={() => {
                    restoreDeletedBook(undoBook);
                    setFeedback(`Restored "${undoBook.title}".`);
                    setUndoBook(null);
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
                  setUndoBook(null);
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

      {/* Main Content Area */}
      {activeBook ? (
        <BookDetailView
          book={activeBook}
          hideCoverWhileAnimating={
            Boolean(transition && transition.book.id === activeBook.id)
          }
          celebrateFinish={celebrateBookId === activeBook.id}
          onDismissCelebration={() => setCelebrateBookId(null)}
          onBack={handleBackToLibrary}
          onRequestEdit={(book) => {
            setEditingBook(book);
            setBookFormOpen(true);
          }}
          onRequestDelete={(book) => setConfirmDeleteBook(book)}
          onRequestShelfChange={handleRequestShelfMove}
          onNavigateCalendar={onNavigateCalendar}
          onFeedback={setFeedback}
        />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={section}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {section === 'library' && (
              <BookLibraryView
                hiddenBookId={
                  transition && transition.direction === 'close'
                    ? transition.book.id
                    : null
                }
                onOpenBook={handleOpenBook}
                onAddBook={(status) => {
                  setEditingBook(null);
                  setDefaultAddStatus(status);
                  setBookFormOpen(true);
                }}
                onEditBook={(book) => {
                  setEditingBook(book);
                  setBookFormOpen(true);
                }}
                onRequestDeleteBook={(book) => setConfirmDeleteBook(book)}
                onRequestShelfMove={handleRequestShelfMove}
              />
            )}

            {section === 'quotes' && (
              <FavoriteQuotesPanel onOpenBook={(book) => handleOpenBook(book, null)} />
            )}

            {section === 'knowledge' && (
              <KnowledgeLibraryPanel onFeedback={setFeedback} />
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Modals */}
      <BookFormModal
        open={bookFormOpen}
        editingBook={editingBook}
        defaultStatus={defaultAddStatus}
        onClose={() => setBookFormOpen(false)}
        onRequestDelete={(book) => {
          setBookFormOpen(false);
          setConfirmDeleteBook(book);
        }}
        onSaved={(_book, msg) => setFeedback(msg)}
      />

      <ShelfDatePromptModal
        open={Boolean(shelfPrompt)}
        book={shelfPrompt?.book ?? null}
        targetStatus={shelfPrompt?.targetStatus ?? 'reading'}
        onClose={() => setShelfPrompt(null)}
        onConfirm={handleConfirmShelfDate}
      />

      <QuickLogPagesModal
        open={quickLogOpen}
        initialBookId={activeBook?.id ?? null}
        onClose={() => setQuickLogOpen(false)}
        onLogged={(msg) => setFeedback(msg)}
      />

      {/* Delete Book Confirmation Modal */}
      <Modal
        open={Boolean(confirmDeleteBook)}
        onClose={() => setConfirmDeleteBook(null)}
        title="Delete Book"
        subtitle="You can immediately undo this action from the notification bar."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-lg text-[var(--text-primary)] leading-snug">
            Delete “{confirmDeleteBook?.title}” and its notes, quotes, and reading logs?
          </p>
          <div className="pt-2 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="md"
              onClick={() => setConfirmDeleteBook(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" size="md" onClick={handleConfirmDelete}>
              Delete book
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
