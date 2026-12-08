import React from 'react';
import { MediaAssetImage } from '../../components/ui/MediaAssetImage';
import type { BookItem } from '../../types/life';

interface BookCoverArtProps {
  book: Pick<BookItem, 'title' | 'author' | 'genre' | 'coverMediaId' | 'status'>;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Displays a book's uploaded compressed cover from IndexedDB, or a crisp editorial
 * placeholder cover with the title, author, and subtle spine rule when no cover is set.
 */
export function BookCoverArt({ book, className = '', size = 'md' }: BookCoverArtProps) {
  const titleSizeClass =
    size === 'lg'
      ? 'text-2xl sm:text-3xl leading-[0.95]'
      : size === 'sm'
        ? 'text-base leading-tight'
        : 'text-xl leading-[0.98]';

  const authorSizeClass =
    size === 'lg' ? 'text-base' : size === 'sm' ? 'text-xs' : 'text-sm';

  const placeholder = (
    <div className="relative w-full h-full bg-[var(--bg-subtle)] text-[var(--text-primary)] flex flex-col justify-between p-3 sm:p-4 select-none overflow-hidden">
      {/* Subtle book spine crease line */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-2.5 w-px bg-[var(--border-rule)]/60"
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-3.5 w-px bg-[var(--border-hairline)]/60"
      />

      <div className="pl-3 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span className="truncate">{book.genre || 'Library'}</span>
        <span
          aria-hidden="true"
          className={`w-2 h-2 shrink-0 ${
            book.status === 'reading'
              ? 'bg-[var(--accent)]'
              : book.status === 'finished'
                ? 'bg-[var(--success)]'
                : 'bg-[var(--border-rule)]'
          }`}
        />
      </div>

      <div className="pl-3 space-y-1.5 my-auto py-2">
        <p className={`${titleSizeClass} text-[var(--text-primary)] line-clamp-4 break-words`}>
          {book.title}
        </p>
        <div className="w-8 h-px bg-[var(--border-strong)]" aria-hidden="true" />
      </div>

      <div className="pl-3 pt-2 border-t border-[var(--border-hairline)]">
        <p className={`${authorSizeClass} text-[var(--text-secondary)] truncate`}>
          {book.author}
        </p>
      </div>
    </div>
  );

  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-subtle)] ${className}`}
    >
      <MediaAssetImage
        mediaId={book.coverMediaId}
        alt={`Cover of ${book.title}`}
        className="w-full h-full object-cover"
        fallback={placeholder}
      />
      {/* Subtle glossy spine highlight over uploaded cover images */}
      {book.coverMediaId && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/35 via-white/10 to-transparent"
        />
      )}
    </div>
  );
}
