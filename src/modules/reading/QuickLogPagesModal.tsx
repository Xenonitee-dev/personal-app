import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { getBookProgressPercent } from '../../storage/readingStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface QuickLogPagesModalProps {
  open: boolean;
  initialBookId?: string | null;
  onClose: () => void;
  onLogged?: (message: string) => void;
}

export function QuickLogPagesModal({
  open,
  initialBookId = null,
  onClose,
  onLogged,
}: QuickLogPagesModalProps) {
  const { data, logBookPages } = useLifeStore();

  const candidateBooks = useMemo(() => {
    const reading = data.reading.books.filter((b) => b.status === 'reading');
    const toRead = data.reading.books.filter((b) => b.status === 'to-read');
    const finished = data.reading.books.filter((b) => b.status === 'finished');
    return [...reading, ...toRead, ...finished];
  }, [data.reading.books]);

  const [bookId, setBookId] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayKey());
  const [mode, setMode] = useState<'pages' | 'stopped'>('pages');
  const [value, setValue] = useState<string>('20');
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const defaultId =
      (initialBookId && candidateBooks.some((b) => b.id === initialBookId)
        ? initialBookId
        : candidateBooks[0]?.id) ?? '';
    setBookId(defaultId);
    setDate(getTodayKey());
    setMode('pages');
    setValue(String(data.reading.dailyPageGoal || 25));
    setNote('');
    setError(null);
  }, [open, initialBookId, candidateBooks, data.reading.dailyPageGoal]);

  const selectedBook = candidateBooks.find((b) => b.id === bookId) ?? null;

  useEffect(() => {
    if (!selectedBook) return;
    if (mode === 'stopped') {
      const suggested = Math.min(
        selectedBook.totalPages,
        selectedBook.pagesRead + (data.reading.dailyPageGoal || 20)
      );
      setValue(String(suggested));
    }
  }, [mode, selectedBook?.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBook) {
      setError('Add a book to your library first before logging pages.');
      return;
    }
    const num = Math.round(Number(value) || 0);
    if (num <= 0) {
      setError('Enter a page count greater than 0.');
      return;
    }
    if (mode === 'stopped' && num <= selectedBook.pagesRead) {
      setError(
        `Stopped page must be higher than your current page (${selectedBook.pagesRead}), or switch to "Pages read".`
      );
      return;
    }

    const logged = logBookPages(selectedBook.id, {
      date: date || getTodayKey(),
      mode,
      value: num,
      note,
    });

    if (logged) {
      onLogged?.(
        `Logged ${logged.pagesRead} pages in "${selectedBook.title}"${
          logged.stoppedOnPage ? ` (p. ${logged.stoppedOnPage})` : ''
        }.`
      );
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Daily Pages"
      subtitle="Record pages read or the page you stopped on. Book progress updates automatically."
      maxWidthClass="max-w-md"
    >
      {candidateBooks.length === 0 ? (
        <div className="py-6 text-center space-y-3">
          <BookOpen className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
          <p className="text-lg text-[var(--text-secondary)]">
            Your library has no books yet. Add a book in the Reading module first.
          </p>
          <Button variant="secondary" size="md" onClick={onClose}>
            Close
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Book
            </label>
            <select
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)]"
            >
              {candidateBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.pagesRead}/{b.totalPages}p)
                </option>
              ))}
            </select>
            {selectedBook && (
              <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
                Currently at p. {selectedBook.pagesRead} of {selectedBook.totalPages} (
                {getBookProgressPercent(selectedBook)}%)
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                {mode === 'pages' ? 'Pages read' : 'Stopped on page'}
              </label>
              <input
                type="number"
                min={1}
                max={selectedBook?.totalPages || 9999}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div
            className="grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Page entry mode"
          >
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'pages'}
              onClick={() => setMode('pages')}
              className={`min-h-[38px] text-base cursor-pointer interactive-transition ${
                mode === 'pages'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              Pages read (+)
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'stopped'}
              onClick={() => setMode('stopped')}
              className={`min-h-[38px] text-base cursor-pointer interactive-transition ${
                mode === 'stopped'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              Stopped on page
            </button>
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Chapter 4 before sleep"
              className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {error && (
            <p role="alert" className="text-base text-[var(--accent)]">
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" size="md">
              Save pages
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
