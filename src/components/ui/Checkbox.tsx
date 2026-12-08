import React from 'react';
import { motion } from 'motion/react';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface CheckboxProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  accent?: boolean;
}

export function Checkbox({ checked, onChange, ariaLabel, accent = false }: CheckboxProps) {
  const checkedStyle = accent
    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
    : 'bg-[var(--invert-bg)] border-[var(--border-strong)] text-[var(--invert-fg)]';

  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      whileTap={TAP_PRESS}
      transition={TRANSITION_FAST}
      className="group inline-flex items-center justify-center min-w-[40px] min-h-[40px] -m-2 shrink-0 cursor-pointer focus-visible:outline-none"
    >
      <span
        className={`w-[22px] h-[22px] border text-lg leading-none flex items-center justify-center interactive-transition group-focus-visible:outline-2 group-focus-visible:outline-[var(--border-strong)] group-focus-visible:outline-offset-2 ${
          checked
            ? checkedStyle
            : 'bg-transparent border-[var(--border-strong)] group-hover:bg-[var(--bg-subtle)]'
        }`}
      >
        <motion.span
          initial={false}
          animate={checked ? { scale: 1, opacity: 1 } : { scale: 0.35, opacity: 0 }}
          transition={TRANSITION_FAST}
          aria-hidden="true"
        >
          ×
        </motion.span>
      </span>
    </motion.button>
  );
}
