import React from 'react';
import { motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface QuickCaptureFabProps {
  open: boolean;
  onClick: () => void;
}

/**
 * Floating "+" Quick Capture action button rendered on every page.
 * Styled to match ANOINTED's sharp 0px textmode.art button polarity and unified motion curve.
 */
export function QuickCaptureFab({ open, onClick }: QuickCaptureFabProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={open ? 'Close quick capture' : 'Quick capture a thought, expense, idea, or task'}
      aria-expanded={open}
      whileTap={TAP_PRESS}
      transition={TRANSITION_FAST}
      className="fixed bottom-[74px] right-4 md:bottom-7 md:right-7 z-35 w-[52px] h-[52px] flex items-center justify-center bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] shadow-[4px_4px_0px_0px_var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] hover:border-[var(--accent)] cursor-pointer interactive-transition"
    >
      <motion.span
        initial={false}
        animate={{ rotate: open ? 45 : 0 }}
        transition={TRANSITION_FAST}
        className="flex items-center justify-center"
      >
        <Plus className="w-6 h-6 stroke-[2]" />
      </motion.span>
    </motion.button>
  );
}
