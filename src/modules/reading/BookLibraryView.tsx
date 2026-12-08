import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookPlus,
  Edit3,
  GripVertical,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BOOK_STATUS_OPTIONS,
  type BookItem,
  type BookStatus,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeReadingStats,
  getBookProgressPercent,
} from '../../storage/readingStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { MOTION_EASE, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';
import { BookCoverArt } from './BookCoverArt';
import { StarRating } from './StarRating';
import type { BookTransitionRect } from './BookTransitionOverlay';

type ShelfTab = 'all' | BookStatus;
type SortKey = 'dateAdded' | 'title' | 'author' | 'rating' | 'progress';

interface BookLibraryViewProps {
  hiddenBookId: string | null;
  onOpenBook: (book: BookItem, coverRect: BookTransitionRect | null) => void;
  onAddBook: (defaultStatus: BookStatus) => void;
  onEditBook: (book: BookItem) => void;
  onRequestDeleteBook: (book: BookItem) => void;
  onRequestShelfMove: (book: BookItem, nextStatus: BookStatus) => void;
}

export function BookLibraryView({
  hiddenBookId,
  onOpenBook,
  onAddBook,
  onEditBook,
  onRequestDeleteBook,
  onRequestShelfMove,
}: BookLibraryViewProps) {
  const { data } = useLifeStore();
  const prefersReduced = useReducedMotion();

  const [shelf, setShelf] = useState<ShelfTab>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('dateAdded');
  const [genreFilter, setGenreFilter] = useState<string>('all');
  const [ratingFilter, setRatingFilter] = useState<number>(0);

  // Desktop drag-and-drop onto shelf tabs
  const [draggingBookId, setDraggingBookId] = useState<string | null>(null);
  const [dragOverShelf, setDragOverShelf] = useState<BookStatus | null>(null);

  const stats = useMemo(() => computeReadingStats(data.reading.books), [data.reading.books]);

  const genres = useMemo(() => {
    const set = new Set<string>();
    data.reading.books.forEach((b) => {
      if (b.genre) set.add(b.genre);
    });
    return Array.from(set).sort();
  }, [data.reading.books]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.reading.books.filter((b) => {
      if (shelf !== 'all' && b.status !== shelf) return false;
      if (genreFilter !== 'all' && b.genre !== genreFilter) return false;
      if (ratingFilter > 0 && b.rating < ratingFilter) return false;
      if (q) {
        const hay = `${b.title} ${b.author} ${b.genre}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'author') return a.author.localeCompare(b.author);
      if (sortBy === 'rating') return b.rating - a.rating || a.title.localeCompare(b.title);
      if (sortBy === 'progress')
        return getBookProgressPercent(b) - getBookProgressPercent(a);
      return b.dateAdded.localeCompare(a.dateAdded) || b.createdAt.localeCompare(a.createdAt);
    });
  }, [data.reading.books, shelf, genreFilter, ratingFilter, search, sortBy]);

  const handleCardOpen = (book: BookItem) => {
    const el = document.querySelector(`[data-book-shelf-cover="${book.id}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      onOpenBook(book, { top: r.top, left: r.left, width: r.width, height: r.height });
    } else {
      onOpenBook(book, null);
    }
  };

  const handleDropOnShelf = (e: React.DragEvent, targetShelf: BookStatus) => {
    e.preventDefault();
    setDragOverShelf(null);
    setDraggingBookId(null);
    const droppedId = e.dataTransfer.getData('text/plain');
    if (!droppedId) return;
    const book = data.reading.books.find((b) => b.id === droppedId);
    if (!book || book.status === targetShelf) return;
    onRequestShelfMove(book, targetShelf);
  };

  const statusLabelMap: Record<BookStatus, string> = {
    'to-read': 'To Read',
    reading: 'Reading',
    finished: 'Finished',
  };

  return (
    <div className="space-y-5">
      {/* Library Stats Strip */}
      <TextmodeFrame className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Total books</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
            {stats.totalBooks}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {stats.readingCount} reading · {stats.toReadCount} queued
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Finished this year</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
            {stats.finishedThisYear}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {stats.finishedCount} finished overall
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Pages read this year</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
            {stats.pagesReadThisYear.toLocaleString()}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {stats.todayPagesRead}/{data.reading.dailyPageGoal}p today
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Current streak</p>
          <p className="text-3xl leading-none text-[var(--accent)] tnum mt-1.5">
            {stats.currentStreak}d
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            {stats.currentStreak > 0 ? 'Consecutive days logged' : 'Log pages to begin'}
          </p>
        </div>
      </TextmodeFrame>

      {/* Shelves (Drag-drop targets on desktop) + Search, Sort & Filters */}
      <TextmodeFrame className="divide-y divide-[var(--border-hairline)]">
        {/* Shelf Tabs Row */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
          role="tablist"
          aria-label="Book shelves"
        >
          {(
            [
              { id: 'all', label: 'All Books', count: stats.totalBooks },
              { id: 'to-read', label: 'To Read', count: stats.toReadCount },
              { id: 'reading', label: 'Reading', count: stats.readingCount },
              { id: 'finished', label: 'Finished', count: stats.finishedCount },
            ] as { id: ShelfTab; label: string; count: number }[]
          ).map((tab) => {
            const active = shelf === tab.id;
            const isDropHighlight = tab.id !== 'all' && dragOverShelf === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setShelf(tab.id)}
                onDragOver={(e) => {
                  if (tab.id === 'all') return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverShelf !== tab.id) setDragOverShelf(tab.id);
                }}
                onDragLeave={() => {
                  if (dragOverShelf === tab.id) setDragOverShelf(null);
                }}
                onDrop={(e) => {
                  if (tab.id !== 'all') handleDropOnShelf(e, tab.id);
                }}
                className={`min-h-[48px] px-4 text-lg leading-none flex items-center justify-between gap-2 cursor-pointer interactive-transition ${
                  isDropHighlight
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span className="whitespace-nowrap">
                  {isDropHighlight ? `Move to ${tab.label}` : tab.label}
                </span>
                <span
                  className={`text-base tnum ${
                    isDropHighlight
                      ? 'text-[var(--accent-fg)]'
                      : active
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-muted)]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Sort + Filter Controls */}
        <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-2.5 bg-[var(--bg-subtle)]/35">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author, or genre..."
              className="w-full min-h-[40px] pl-9 pr-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              aria-label="Filter by genre"
              className="min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            >
              <option value="all">All genres</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(Number(e.target.value))}
              aria-label="Filter by minimum rating"
              className="min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            >
              <option value={0}>Any rating</option>
              <option value={5}>5 stars</option>
              <option value={4}>4+ stars</option>
              <option value={3}>3+ stars</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort books"
              className="min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
            >
              <option value="dateAdded">Sort: Date added</option>
              <option value="title">Sort: Title</option>
              <option value="author">Sort: Author</option>
              <option value="rating">Sort: Rating</option>
              <option value="progress">Sort: Progress</option>
            </select>
          </div>
        </div>
      </TextmodeFrame>

      {/* Subtle desktop drag hint */}
      {data.reading.books.length > 0 && (
        <p className="hidden md:block text-sm text-[var(--text-muted)]">
          Tip: Click any book to open its page, or drag a book card onto a shelf tab above to move it.
        </p>
      )}

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <TextmodeFrame className="p-10 text-center space-y-3">
          <p className="text-xl text-[var(--text-secondary)]">
            {data.reading.books.length === 0
              ? 'Your book library is empty.'
              : 'No books match your current shelf or filter.'}
          </p>
          <div className="flex items-center justify-center gap-2">
            {(search || genreFilter !== 'all' || ratingFilter > 0 || shelf !== 'all') && (
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setSearch('');
                  setGenreFilter('all');
                  setRatingFilter(0);
                  setShelf('all');
                }}
              >
                Reset filters
              </Button>
            )}
            <Button
              variant="accent"
              size="md"
              onClick={() => onAddBook(shelf === 'all' ? 'to-read' : shelf)}
            >
              <BookPlus className="w-4 h-4" />
              <span>Add a book</span>
            </Button>
          </div>
        </TextmodeFrame>
      ) : (
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {filteredBooks.map((book) => {
            const pct = getBookProgressPercent(book);
            const isDragging = draggingBookId === book.id;
            const isHiddenForAnim = hiddenBookId === book.id;

            return (
              <motion.article
                key={book.id}
                layout={!prefersReduced}
                draggable
                onDragStart={(e) => {
                  const de = e as unknown as React.DragEvent;
                  de.dataTransfer.setData('text/plain', book.id);
                  de.dataTransfer.effectAllowed = 'move';
                  setDraggingBookId(book.id);
                }}
                onDragEnd={() => {
                  setDraggingBookId(null);
                  setDragOverShelf(null);
                }}
                className={`border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-col justify-between min-w-0 overflow-hidden transition-opacity ${
                  isDragging ? 'opacity-45' : 'opacity-100'
                }`}
              >
                {/* Clickable Book Cover + Primary Meta (with gentle 3D tilt hover & tactile phone tap) */}
                <motion.button
                  type="button"
                  onClick={() => handleCardOpen(book)}
                  whileHover={
                    prefersReduced
                      ? undefined
                      : {
                          y: -4,
                          rotateY: -5,
                          transition: { duration: 0.18, ease: MOTION_EASE },
                        }
                  }
                  whileTap={prefersReduced ? undefined : TAP_PRESS}
                  className="text-left p-3 pb-2 space-y-2.5 cursor-pointer group focus-visible:outline-2 flex-1 flex flex-col [perspective:900px]"
                >
                  <div
                    data-book-shelf-cover={book.id}
                    className={`w-full transition-shadow duration-150 group-hover:shadow-[6px_6px_0px_0px_var(--border-strong)] ${
                      isHiddenForAnim ? 'opacity-0' : 'opacity-100'
                    }`}
                  >
                    <BookCoverArt book={book} size="md" />
                  </div>

                  <div className="space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg leading-tight text-[var(--text-primary)] line-clamp-2 group-hover:underline">
                        {book.title}
                      </h3>
                      <p className="text-sm text-[var(--text-muted)] truncate mt-0.5">
                        {book.author}
                      </p>
                    </div>

                    <div className="pt-1.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-1 text-xs text-[var(--text-muted)]">
                        <span
                          className={
                            book.status === 'reading'
                              ? 'text-[var(--accent)]'
                              : book.status === 'finished'
                                ? 'text-[var(--success)]'
                                : 'text-[var(--text-muted)]'
                          }
                        >
                          {statusLabelMap[book.status]}
                        </span>
                        <span className="truncate">{book.genre}</span>
                      </div>

                      {book.status === 'reading' && (
                        <div className="space-y-1">
                          <ProgressBar
                            value={pct}
                            label={`${book.title} progress`}
                            accent
                          />
                          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                            <span>
                              {book.pagesRead}/{book.totalPages}p
                            </span>
                            <span className="text-[var(--accent)]">{pct}%</span>
                          </div>
                        </div>
                      )}

                      {book.status === 'finished' && (
                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          <StarRating value={book.rating} size="sm" />
                          <span className="text-xs text-[var(--text-muted)] tnum">
                            {book.rating > 0 ? `${book.rating}/5` : 'Unrated'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.button>

                {/* Card Footer Controls: Move shelf · Edit · Delete */}
                <div className="px-2.5 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0 flex-1">
                      <GripVertical
                        className="hidden md:block w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 cursor-grab"
                        aria-hidden="true"
                      />
                      <select
                        value={book.status}
                        onChange={(e) => {
                          const next = e.target.value as BookStatus;
                          if (next !== book.status) onRequestShelfMove(book, next);
                        }}
                        aria-label={`Move ${book.title} to shelf`}
                        className="min-h-[30px] w-full px-1.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-xs text-[var(--text-primary)] cursor-pointer"
                      >
                        {BOOK_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCardOpen(book)}
                      aria-label={`Open ${book.title}`}
                      className="min-h-[30px] min-w-[30px] flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition shrink-0"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditBook(book)}
                      aria-label={`Edit ${book.title}`}
                      className="min-h-[32px] min-w-0 w-full px-1.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition overflow-hidden"
                    >
                      <Edit3 className="w-3 h-3 shrink-0" />
                      <span className="truncate">Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteBook(book)}
                      aria-label={`Delete ${book.title}`}
                      className="min-h-[32px] min-w-0 w-full px-1.5 border border-[var(--accent)] bg-transparent text-xs text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center justify-center gap-1 cursor-pointer interactive-transition overflow-hidden"
                    >
                      <Trash2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">Delete</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
