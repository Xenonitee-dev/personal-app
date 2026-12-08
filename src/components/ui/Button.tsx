import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'icon';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: React.ReactNode;
}

/**
 * Exact extension.textmode.art button polarity:
 * primary starts inverted (bone on ink / ink on bone) and flips on hover in 0.12s;
 * secondary starts outlined and inverts solid on hover in 0.12s;
 * accent highlights high-signal primary module actions using the signal accent token.
 */
const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]',
  accent:
    'bg-[var(--accent)] text-[var(--accent-fg)] border border-[var(--accent)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] hover:border-[var(--border-strong)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] hover:border-[var(--border-strong)]',
  danger:
    'bg-transparent text-[var(--accent)] border border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3 py-1.5 text-base leading-none gap-1.5',
  md: 'min-h-[44px] px-4 py-2 text-lg leading-none gap-2',
  icon: 'min-h-[40px] min-w-[40px] p-2 justify-center',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      className = '',
      disabled,
      type = 'button',
      children,
      ...rest
    },
    ref
  ) => {
    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={disabled}
        whileTap={disabled ? undefined : TAP_PRESS}
        transition={TRANSITION_FAST}
        className={`inline-flex items-center justify-center rounded-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition disabled:opacity-35 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...rest}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
