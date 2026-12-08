import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Quote, Search, Star } from 'lucide-react';
import type { BookItem, BookQuote } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';

interface FavoriteQuotesPanelProps {
  onOpenBook: (book: BookItem) => void;
}

export function FavoriteQuotesPanel({ onOpenBook }: FavoriteQuotesPanelProps) {
  const { data, toggleQuoteFavorite } = useLifeStore();
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(true);

  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: { book: BookItem; quote: BookQuote }[] = [];
    for (const book of data.reading.books) {
      for (const quote of book.quotes) {
        if (onlyFavorites && !quote.favorite) continue;
        if (
          q &&
          !quote.text.toLowerCase().includes(q) &&
          !quote.comment.toLowerCase().includes(q) &&
          !book.title.toLowerCase().includes(q) &&
          !book.author.toLowerCase().includes(q)
        ) {
          continue;
        }
        list.push({ book, quote });
      }
    }
    return list.sort((a, b) => b.quote.createdAt.localeCompare(a.quote.createdAt));
  }, [data.reading.books, search, onlyFavorites]);

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quotes, comments, book titles, or authors..."
            className="w-full min-h-[42px] pl-9 pr-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div
          className="inline-grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] shrink-0"
          role="tablist"
          aria-label="Quote filter"
        >
          <button
            type="button"
            role="tab"
            aria-selected={onlyFavorites}
            onClick={() => setOnlyFavorites(true)}
            className={`min-h-[42px] px-3.5 text-base whitespace-nowrap cursor-pointer interactive-transition ${
              onlyFavorites
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            Favorites
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!onlyFavorites}
            onClick={() => setOnlyFavorites(false)}
            className={`min-h-[42px] px-3.5 text-base whitespace-nowrap cursor-pointer interactive-transition ${
              !onlyFavorites
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            All quotes
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[var(--border-rule)] space-y-2">
          <Quote className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
          <p className="text-lg text-[var(--text-secondary)]">
            {onlyFavorites
              ? 'No favorite quotes yet. Star quotes inside any book to collect them here.'
              : 'No quotes match your search.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map(({ book, quote }) => (
            <article
              key={quote.id}
              className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <blockquote className="text-xl italic text-[var(--text-primary)] leading-snug">
                    “{quote.text}”
                  </blockquote>
                  <button
                    type="button"
                    onClick={() => toggleQuoteFavorite(book.id, quote.id)}
                    aria-label={quote.favorite ? 'Unstar quote' : 'Star quote'}
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        quote.favorite
                          ? 'fill-[var(--accent)] text-[var(--accent)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    />
                  </button>
                </div>
                {quote.comment && (
                  <p className="text-base text-[var(--text-secondary)]">{quote.comment}</p>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-base text-[var(--text-primary)] truncate">{book.title}</p>
                  <p className="text-sm text-[var(--text-muted)] truncate tnum">
                    {book.author}
                    {quote.pageNumber !== null ? ` · p. ${quote.pageNumber}` : ''}
                    {` · ${formatShortDate(quote.date)}`}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onOpenBook(book)}>
                  <span>Open</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </TextmodeFrame>
  );
}
