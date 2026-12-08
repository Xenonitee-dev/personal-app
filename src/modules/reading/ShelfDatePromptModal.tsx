import React, { useEffect, useState } from 'react';
import { BookCheck, BookOpen } from 'lucide-react';
import type { BookItem } from '../../types/life';
import { getTodayKey } from '../../storage/localStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface ShelfDatePromptModalProps {
  open: boolean;
  book: BookItem | null;
  targetStatus: 'reading' | 'finished';
  onClose: () => void;
  onConfirm: (dateKey: string) => void;
}

/**
 * Prompts the user for the editable start date (when moving to Reading)
 * or finish date (when marking Finished — automatically sets pages read to total pages).
 */
export function ShelfDatePromptModal({
  open,
  book,
  targetStatus,
  onClose,
  onConfirm,
}: ShelfDatePromptModalProps) {
  const [dateKey, setDateKey] = useState(getTodayKey());

  useEffect(() => {
    if (!open || !book) return;
    if (targetStatus === 'reading') {
      setDateKey(book.dateStarted || getTodayKey());
    } else {
      setDateKey(book.dateFinished || getTodayKey());
    }
  }, [open, book, targetStatus]);

  if (!book) return null;

  const isFinishing = targetStatus === 'finished';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isFinishing ? 'Mark Book as Finished' : 'Start Reading Book'}
      subtitle={
        isFinishing
          ? `Confirm finish date for "${book.title}". Pages read will be set to ${book.totalPages}.`
          : `Confirm start date for "${book.title}".`
      }
      maxWidthClass="max-w-md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(dateKey || getTodayKey());
          onClose();
        }}
        className="space-y-4"
      >
        <div>
          <label className="block text-base text-[var(--text-secondary)] mb-1.5">
            {isFinishing ? 'Finish date' : 'Start date'}
          </label>
          <input
            type="date"
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value)}
            required
            className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
          />
        </div>

        <div className="p-3 surface-subtle text-base text-[var(--text-secondary)] flex items-center gap-2.5">
          {isFinishing ? (
            <BookCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
          ) : (
            <BookOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
          )}
          <span>
            {isFinishing
              ? `Will set progress to ${book.totalPages}/${book.totalPages} pages (100%).`
              : `Moves "${book.title}" to your Reading shelf.`}
          </span>
        </div>

        <div className="pt-2 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" size="md">
            {isFinishing ? 'Mark finished' : 'Start reading'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
