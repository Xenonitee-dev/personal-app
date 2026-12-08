import type { Transition, Variants } from 'motion/react';

/**
 * Exact unified motion tokens from extension.textmode.art:
 * --tm-ease-out: cubic-bezier(0.22, 1, 0.36, 1)
 * --tm-duration-fast: 0.12s
 * --tm-duration-state: 0.18s
 * --tm-duration-section: 0.28s
 */
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const DURATION_FAST = 0.12;
export const DURATION_BASE = 0.18;
export const DURATION_SECTION = 0.28;

export const TRANSITION_FAST: Transition = {
  duration: DURATION_FAST,
  ease: MOTION_EASE,
};

export const TRANSITION_BASE: Transition = {
  duration: DURATION_BASE,
  ease: MOTION_EASE,
};

export const TRANSITION_SECTION: Transition = {
  duration: DURATION_SECTION,
  ease: MOTION_EASE,
};

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: TRANSITION_SECTION },
  exit: { opacity: 0, y: -6, transition: TRANSITION_FAST },
};

export const modalBackdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: TRANSITION_BASE },
  exit: { opacity: 0, transition: TRANSITION_FAST },
};

export const modalPanelVariants: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1, transition: TRANSITION_BASE },
  exit: { opacity: 0, y: 8, scale: 0.985, transition: TRANSITION_FAST },
};

export const listItemVariants: Variants = {
  initial: { opacity: 0, x: -4 },
  animate: { opacity: 1, x: 0, transition: TRANSITION_FAST },
  exit: { opacity: 0, x: 4, transition: TRANSITION_FAST },
};

export const TAP_PRESS = { scale: 0.97 };
