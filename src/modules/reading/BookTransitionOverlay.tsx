import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BookItem } from '../../types/life';
import { MOTION_EASE } from '../../design/motion';
import { BookCoverArt } from './BookCoverArt';

export interface BookTransitionRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface BookTransitionState {
  book: BookItem;
  direction: 'open' | 'close';
  fromRect: BookTransitionRect;
  toRect: BookTransitionRect | null;
}

interface BookTransitionOverlayProps {
  transition: BookTransitionState | null;
  onComplete: () => void;
}

/**
 * Shared-element book-cover lift + book-flip transition overlay.
 * - Opening: cover lifts from its shelf position, flips open with subtle 3D perspective
 *   and cream inner-page edge reveal, and glides smoothly into the Book Detail cover slot (~480ms).
 * - Closing ("Back to library"): plays the exact animation in reverse back to the shelf card (~420ms).
 * - Never blocks interaction (pointer-events-none) and collapses immediately when Reduce Motion is enabled.
 */
export function BookTransitionOverlay({
  transition,
  onComplete,
}: BookTransitionOverlayProps) {
  const prefersReduced = useReducedMotion();
  const [targetRect, setTargetRect] = useState<BookTransitionRect | null>(
    transition?.toRect ?? null
  );

  useEffect(() => {
    if (!transition) return;
    if (prefersReduced) {
      onComplete();
      return;
    }

    // Measure destination cover element on next paint frame if not yet captured
    let raf1 = 0;
    let raf2 = 0;
    const selector =
      transition.direction === 'open'
        ? `[data-book-detail-cover="${transition.book.id}"]`
        : `[data-book-shelf-cover="${transition.book.id}"]`;

    const measure = () => {
      const el = document.querySelector(selector);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) {
          setTargetRect({
            top: r.top,
            left: r.left,
            width: r.width,
            height: r.height,
          });
          return;
        }
      }
      // Graceful fallback if shelf card is scrolled out of view
      setTargetRect(transition.fromRect);
    };

    if (transition.toRect) {
      setTargetRect(transition.toRect);
    } else {
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(measure);
      });
    }

    const totalMs = transition.direction === 'open' ? 500 : 440;
    const doneTimer = window.setTimeout(onComplete, totalMs);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(doneTimer);
    };
  }, [transition, prefersReduced, onComplete]);

  if (!transition || prefersReduced) return null;

  const dest = targetRect ?? transition.fromRect;
  const isOpen = transition.direction === 'open';
  const duration = isOpen ? 0.48 : 0.42;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      style={{ perspective: 1200 }}
    >
      {/* Moving shared-element book container */}
      <motion.div
        initial={{
          top: transition.fromRect.top,
          left: transition.fromRect.left,
          width: transition.fromRect.width,
          height: transition.fromRect.height,
          scale: 1,
        }}
        animate={{
          top: dest.top,
          left: dest.left,
          width: dest.width,
          height: dest.height,
          scale: isOpen ? [1, 1.06, 1] : [1, 1.03, 1],
        }}
        transition={{
          duration,
          ease: MOTION_EASE,
        }}
        className="fixed shadow-[var(--shadow-modal)]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Inner paper page layer revealed briefly during the book flip */}
        <motion.div
          initial={{ opacity: isOpen ? 0 : 0.85 }}
          animate={{ opacity: isOpen ? [0, 0.95, 0] : [0.85, 0.5, 0] }}
          transition={{ duration, ease: MOTION_EASE }}
          className="absolute inset-0 bg-[var(--bg-surface)] border border-[var(--border-strong)]"
        >
          <div className="h-full w-full p-3 flex flex-col justify-center gap-2 opacity-40">
            <div className="h-px w-3/4 bg-[var(--border-rule)]" />
            <div className="h-px w-full bg-[var(--border-rule)]" />
            <div className="h-px w-5/6 bg-[var(--border-rule)]" />
            <div className="h-px w-2/3 bg-[var(--border-rule)]" />
          </div>
        </motion.div>

        {/* Front cover swinging around its left spine */}
        <motion.div
          initial={{ rotateY: isOpen ? 0 : -24 }}
          animate={{
            rotateY: isOpen ? [0, -34, 0] : [-24, -8, 0],
          }}
          transition={{
            duration,
            ease: MOTION_EASE,
          }}
          style={{
            transformOrigin: 'left center',
            backfaceVisibility: 'hidden',
          }}
          className="relative w-full h-full"
        >
          <BookCoverArt book={transition.book} size={isOpen ? 'lg' : 'md'} className="h-full" />
        </motion.div>
      </motion.div>
    </div>
  );
}
