import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const GLYPH_POOL = '.:-=+*#%@';

interface ScrambleTextProps {
  text: string;
  /** Re-runs a crisp 180ms glyph decode when text changes */
  triggerOnChange?: boolean;
  /** Runs a fast decode sweep on hover */
  scrambleOnHover?: boolean;
  className?: string;
}

/**
 * Crisp textmode character-ramp decode animation (180ms max) synced to Monograph's
 * unified motion budget. Automatically static when reduced motion is preferred.
 */
export function ScrambleText({
  text,
  triggerOnChange = true,
  scrambleOnHover = false,
  className = '',
}: ScrambleTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const [rendered, setRendered] = useState(text);
  const rafRef = useRef<number>(0);

  const runDecode = useCallback(
    (target: string) => {
      if (prefersReducedMotion || !target) {
        setRendered(target);
        return;
      }

      cancelAnimationFrame(rafRef.current);
      const durationMs = 190;
      const start = performance.now();

      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs);
        // Cubic ease-out matching [0.16, 1, 0.3, 1] feel
        const eased = 1 - Math.pow(1 - progress, 3);
        const revealCount = Math.floor(eased * target.length);

        let out = '';
        for (let i = 0; i < target.length; i += 1) {
          const ch = target[i];
          if (ch === ' ' || i < revealCount) {
            out += ch;
          } else {
            const seed = (i * 7 + Math.floor(now / 28)) % GLYPH_POOL.length;
            out += GLYPH_POOL[seed];
          }
        }
        setRendered(out);

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          setRendered(target);
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [prefersReducedMotion]
  );

  useEffect(() => {
    if (triggerOnChange) {
      runDecode(text);
    } else {
      setRendered(text);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [text, triggerOnChange, runDecode]);

  return (
    <span
      onMouseEnter={scrambleOnHover ? () => runDecode(text) : undefined}
      className={className}
    >
      {rendered}
    </span>
  );
}
