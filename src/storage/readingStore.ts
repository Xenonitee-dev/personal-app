import type {
  BookItem,
  BookPageLog,
  BookTakeaway,
  KnowledgeItem,
  ReadingData,
} from '../types/life';
import { getTodayKey, parseDateKey, shiftDateKey } from './localStore';

export function getBookProgressPercent(book: Pick<BookItem, 'totalPages' | 'pagesRead' | 'status'>): number {
  if (book.status === 'finished') return 100;
  if (!book.totalPages || book.totalPages <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100)));
}

/**
 * Returns inclusive calendar days taken to read a book.
 * If finished, calculates dateStarted -> dateFinished (min 1).
 * If currently reading, calculates dateStarted -> referenceDateKey (min 1).
 */
export function getBookDaysToRead(
  book: Pick<BookItem, 'dateStarted' | 'dateFinished' | 'status'>,
  referenceDateKey: string = getTodayKey()
): number | null {
  if (!book.dateStarted) return null;
  const endKey =
    book.status === 'finished' && book.dateFinished ? book.dateFinished : referenceDateKey;
  const start = parseDateKey(book.dateStarted);
  const end = parseDateKey(endKey);
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  return Math.max(1, diffDays + 1);
}

/**
 * Recomputes a book's pagesRead from its pagesLog entries.
 * Respects both explicit stoppedOnPage entries and incremental pagesRead deltas.
 */
export function recomputeBookPagesRead(
  logs: BookPageLog[],
  totalPages: number,
  fallbackCurrent = 0
): number {
  if (logs.length === 0) return Math.max(0, Math.min(totalPages || fallbackCurrent, fallbackCurrent));
  const sorted = [...logs].sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
  );
  let maxStopped = 0;
  let runningTotal = 0;
  for (const entry of sorted) {
    runningTotal += Math.max(0, entry.pagesRead);
    if (entry.stoppedOnPage !== null && entry.stoppedOnPage > maxStopped) {
      maxStopped = entry.stoppedOnPage;
    }
  }
  const computed = Math.max(runningTotal, maxStopped);
  return totalPages > 0 ? Math.min(totalPages, computed) : computed;
}

export interface ReadingStats {
  totalBooks: number;
  toReadCount: number;
  readingCount: number;
  finishedCount: number;
  finishedThisYear: number;
  pagesReadThisYear: number;
  currentStreak: number;
  todayPagesRead: number;
}

export function getAllReadingLogs(books: BookItem[]): (BookPageLog & { bookId: string; bookTitle: string })[] {
  const list: (BookPageLog & { bookId: string; bookTitle: string })[] = [];
  for (const book of books) {
    for (const entry of book.pagesLog) {
      list.push({ ...entry, bookId: book.id, bookTitle: book.title });
    }
  }
  return list;
}

export function computeReadingStreakFromLogs(
  logs: Pick<BookPageLog, 'date' | 'pagesRead'>[],
  referenceDateKey: string = getTodayKey()
): number {
  const activeDates = new Set<string>();
  for (const entry of logs) {
    if (entry.pagesRead > 0) {
      activeDates.add(entry.date);
    }
  }
  if (activeDates.size === 0) return 0;

  let cursor = referenceDateKey;
  if (!activeDates.has(cursor)) {
    const yesterday = shiftDateKey(cursor, -1);
    if (!activeDates.has(yesterday)) return 0;
    cursor = yesterday;
  }

  let streak = 0;
  for (let i = 0; i < 365; i += 1) {
    if (activeDates.has(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeReadingStats(
  books: BookItem[],
  referenceDateKey: string = getTodayKey()
): ReadingStats {
  const yearPrefix = `${referenceDateKey.slice(0, 4)}-`;
  let toReadCount = 0;
  let readingCount = 0;
  let finishedCount = 0;
  let finishedThisYear = 0;
  let pagesReadThisYear = 0;
  let todayPagesRead = 0;

  const allLogs: BookPageLog[] = [];

  for (const book of books) {
    if (book.status === 'to-read') toReadCount += 1;
    else if (book.status === 'reading') readingCount += 1;
    else if (book.status === 'finished') {
      finishedCount += 1;
      if (book.dateFinished && book.dateFinished.startsWith(yearPrefix)) {
        finishedThisYear += 1;
      }
    }

    let bookLoggedThisYear = 0;
    for (const log of book.pagesLog) {
      allLogs.push(log);
      if (log.date.startsWith(yearPrefix)) {
        bookLoggedThisYear += Math.max(0, log.pagesRead);
      }
      if (log.date === referenceDateKey) {
        todayPagesRead += Math.max(0, log.pagesRead);
      }
    }
    // If finished this year without daily logs, credit the book's pagesRead
    if (
      bookLoggedThisYear === 0 &&
      book.status === 'finished' &&
      book.dateFinished &&
      book.dateFinished.startsWith(yearPrefix)
    ) {
      pagesReadThisYear += Math.max(0, book.pagesRead || book.totalPages);
    } else {
      pagesReadThisYear += bookLoggedThisYear;
    }
  }

  return {
    totalBooks: books.length,
    toReadCount,
    readingCount,
    finishedCount,
    finishedThisYear,
    pagesReadThisYear,
    currentStreak: computeReadingStreakFromLogs(allLogs, referenceDateKey),
    todayPagesRead,
  };
}

export function getPagesPerDaySeries(
  logs: Pick<BookPageLog, 'date' | 'pagesRead'>[],
  days = 14,
  endDateKey: string = getTodayKey()
): { dateKey: string; pages: number }[] {
  const totals = new Map<string, number>();
  for (const entry of logs) {
    totals.set(entry.date, (totals.get(entry.date) ?? 0) + Math.max(0, entry.pagesRead));
  }
  const result: { dateKey: string; pages: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const dk = shiftDateKey(endDateKey, -i);
    result.push({ dateKey: dk, pages: totals.get(dk) ?? 0 });
  }
  return result;
}

export interface CalendarBookTakeaway {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  takeaway: BookTakeaway;
}

/** Returns all Book "To apply" takeaways whose dueDate matches targetDateKey */
export function getTakeawaysForDate(
  books: BookItem[],
  targetDateKey: string
): CalendarBookTakeaway[] {
  const items: CalendarBookTakeaway[] = [];
  for (const book of books) {
    for (const takeaway of book.toApply) {
      if (takeaway.dueDate && takeaway.dueDate === targetDateKey) {
        items.push({
          bookId: book.id,
          bookTitle: book.title,
          bookAuthor: book.author,
          takeaway,
        });
      }
    }
  }
  return items;
}

export function createEmptyReadingData(): ReadingData {
  return {
    dailyPageGoal: 25,
    books: [],
    knowledgeItems: [],
  };
}

export function createSeedReadingData(today: string = getTodayKey()): ReadingData {
  const d1 = shiftDateKey(today, -1);
  const d2 = shiftDateKey(today, -2);
  const d3 = shiftDateKey(today, -3);
  const d4 = shiftDateKey(today, -4);
  const d8 = shiftDateKey(today, -8);
  const d14 = shiftDateKey(today, -14);
  const d28 = shiftDateKey(today, -28);
  const next2 = shiftDateKey(today, 2);
  const now = new Date().toISOString();

  const books: BookItem[] = [
    {
      id: 'book_1',
      title: 'The Timeless Way of Building',
      author: 'Christopher Alexander',
      totalPages: 552,
      pagesRead: 318,
      genre: 'Design & Craft',
      status: 'reading',
      rating: 5,
      coverMediaId: null,
      dateAdded: d14,
      dateStarted: d8,
      dateFinished: null,
      notes: [
        {
          id: 'bn_1',
          title: 'The Quality Without a Name',
          content:
            '# Core Idea\n\nGreat spaces and software feel **alive, whole, and unforced** because every rule resolves real human tension.\n\n- Notice repeating patterns before inventing abstractions\n- Let structure emerge from real daily use\n\n> A pattern is a solution to a problem in a context.\n\n==Actionable lens: simplify one rough corner every week.==',
          pageNumber: 42,
          date: d3,
          tags: ['craft', 'systems', 'architecture'],
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'bn_2',
          title: 'Incremental Differentiation',
          content:
            'Living structure grows **piece by piece**, never from a rigid blueprint stamped from above.\n\n- Start with a working whole\n- Refine details where friction actually appears',
          pageNumber: 214,
          date: d1,
          tags: ['craft', 'iteration'],
          createdAt: now,
          updatedAt: now,
        },
      ],
      quotes: [
        {
          id: 'bq_1',
          text: 'There is one timeless way of building. It is thousands of years old, and the same today as it has always been.',
          pageNumber: 7,
          comment: 'A reminder that durable principles outlast every short-term trend.',
          favorite: true,
          date: d8,
          createdAt: now,
        },
        {
          id: 'bq_2',
          text: 'To purge ourselves of these illusions, to become free of all the artificial images of order which distort the nature that is in us, we must first learn a discipline which teaches us the true relationship between ourselves and our surroundings.',
          pageNumber: 121,
          comment: 'Apply this to workspace and daily rhythm design.',
          favorite: true,
          date: d2,
          createdAt: now,
        },
      ],
      toApply: [
        {
          id: 'ba_1',
          text: 'Audit my morning desk layout to remove two recurring points of friction',
          completed: false,
          dueDate: today,
          createdAt: now,
        },
        {
          id: 'ba_2',
          text: 'Document 5 personal design patterns I reuse across projects',
          completed: false,
          dueDate: next2,
          createdAt: now,
        },
      ],
      pagesLog: [
        { id: 'pl_1', date: d4, pagesRead: 38, stoppedOnPage: 210, note: 'Quiet evening session', createdAt: now },
        { id: 'pl_2', date: d3, pagesRead: 26, stoppedOnPage: 236, note: 'Ch. 11 notes', createdAt: now },
        { id: 'pl_3', date: d2, pagesRead: 32, stoppedOnPage: 268, note: 'Coffee shop read', createdAt: now },
        { id: 'pl_4', date: d1, pagesRead: 28, stoppedOnPage: 296, note: 'Strong chapter on patterns', createdAt: now },
        { id: 'pl_5', date: today, pagesRead: 22, stoppedOnPage: 318, note: 'Morning 25 min block', createdAt: now },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'book_2',
      title: 'Deep Work',
      author: 'Cal Newport',
      totalPages: 296,
      pagesRead: 296,
      genre: 'Productivity',
      status: 'finished',
      rating: 5,
      coverMediaId: null,
      dateAdded: d28,
      dateStarted: d28,
      dateFinished: d14,
      notes: [
        {
          id: 'bn_3',
          title: 'Shutdown Ritual & Attention Residue',
          content:
            'Every glance at an inbox leaves **attention residue** that degrades focus for 20+ minutes.\n\n- Batch shallow work into one fixed afternoon window\n- Close every workday with an explicit shutdown check',
          pageNumber: 148,
          date: d14,
          tags: ['focus', 'rituals'],
          createdAt: now,
          updatedAt: now,
        },
      ],
      quotes: [
        {
          id: 'bq_3',
          text: 'Clarity about what matters provides clarity about what does not.',
          pageNumber: 155,
          comment: 'Core justification for keeping only Top 3 Priorities each day.',
          favorite: true,
          date: d14,
          createdAt: now,
        },
      ],
      toApply: [
        {
          id: 'ba_3',
          text: 'Protect first 90 minutes of every weekday before checking messages',
          completed: true,
          completedAt: d14,
          dueDate: null,
          createdAt: now,
        },
      ],
      pagesLog: [
        { id: 'pl_6', date: d14, pagesRead: 44, stoppedOnPage: 296, note: 'Finished final chapter', createdAt: now },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'book_3',
      title: 'Meditations',
      author: 'Marcus Aurelius',
      totalPages: 254,
      pagesRead: 92,
      genre: 'Philosophy',
      status: 'reading',
      rating: 5,
      coverMediaId: null,
      dateAdded: d14,
      dateStarted: d4,
      dateFinished: null,
      notes: [],
      quotes: [
        {
          id: 'bq_4',
          text: 'Waste no more time arguing about what a good man should be. Be one.',
          pageNumber: 74,
          comment: 'Read slowly — one short section every morning.',
          favorite: true,
          date: d2,
          createdAt: now,
        },
      ],
      toApply: [
        {
          id: 'ba_4',
          text: 'Write a 2-sentence morning intention before opening work tools',
          completed: false,
          dueDate: today,
          createdAt: now,
        },
      ],
      pagesLog: [
        { id: 'pl_7', date: d1, pagesRead: 12, stoppedOnPage: 92, note: 'Book IV reflections', createdAt: now },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'book_4',
      title: 'The Elements of Typographic Style',
      author: 'Robert Bringhurst',
      totalPages: 382,
      pagesRead: 0,
      genre: 'Design & Craft',
      status: 'to-read',
      rating: 0,
      coverMediaId: null,
      dateAdded: d3,
      dateStarted: null,
      dateFinished: null,
      notes: [],
      quotes: [],
      toApply: [],
      pagesLog: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const knowledgeItems: KnowledgeItem[] = [
    {
      id: 'kn_1',
      title: 'Designing Fluid Interfaces — Spatial Continuity & Springs',
      url: 'https://developer.apple.com/videos/play/wwdc2018/803/',
      type: 'video',
      status: 'done',
      progress: 100,
      notes: 'Interruptible transitions, velocity-preserving gestures, and quiet motion curves.',
      tags: ['motion', 'design', 'ui'],
      thumbnailMediaId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'kn_2',
      title: 'Crafting Interpreters — Scanning, Parsing & Bytecode',
      url: 'https://craftinginterpreters.com/',
      type: 'course',
      status: 'in-progress',
      progress: 45,
      notes: 'Finished Part I tree-walk interpreter chapters. Starting Pratt parsing next.',
      tags: ['engineering', 'compilers'],
      thumbnailMediaId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'kn_3',
      title: 'How to Take Smart Notes — Evergreen Synthesis Guide',
      url: 'https://notes.andymatuschak.org/Evergreen_notes',
      type: 'article',
      status: 'todo',
      progress: 0,
      notes: 'Atomic notes linked by concept rather than book title.',
      tags: ['writing', 'knowledge'],
      thumbnailMediaId: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    dailyPageGoal: 25,
    books,
    knowledgeItems,
  };
}

export function hydrateReadingData(
  raw: Partial<ReadingData> | undefined,
  today: string = getTodayKey()
): ReadingData {
  if (!raw || typeof raw !== 'object') {
    return createSeedReadingData(today);
  }
  const books = Array.isArray(raw.books)
    ? raw.books.map((b) => ({
        ...b,
        totalPages: Math.max(0, Number(b.totalPages) || 0),
        pagesRead: Math.max(0, Number(b.pagesRead) || 0),
        rating: Math.max(0, Math.min(5, Math.round(Number(b.rating) || 0))),
        coverMediaId: b.coverMediaId ?? null,
        dateStarted: b.dateStarted ?? null,
        dateFinished: b.dateFinished ?? null,
        notes: Array.isArray(b.notes) ? b.notes : [],
        quotes: Array.isArray(b.quotes) ? b.quotes : [],
        toApply: Array.isArray(b.toApply) ? b.toApply : [],
        pagesLog: Array.isArray(b.pagesLog) ? b.pagesLog : [],
      }))
    : [];
  const knowledgeItems = Array.isArray(raw.knowledgeItems)
    ? raw.knowledgeItems.map((k) => ({
        ...k,
        progress: Math.max(0, Math.min(100, Math.round(Number(k.progress) || 0))),
        tags: Array.isArray(k.tags) ? k.tags : [],
        thumbnailMediaId: k.thumbnailMediaId ?? null,
      }))
    : [];

  return {
    dailyPageGoal:
      typeof raw.dailyPageGoal === 'number' && raw.dailyPageGoal > 0
        ? Math.round(raw.dailyPageGoal)
        : 25,
    books,
    knowledgeItems,
  };
}
