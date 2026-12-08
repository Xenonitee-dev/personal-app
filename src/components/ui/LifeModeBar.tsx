import React from 'react';
import { motion } from 'motion/react';
import { Focus, ShieldCheck } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { LIFE_MODES } from '../../storage/personalizationStore';
import { TextmodeFrame } from '../textmode/TextmodeFrame';
import { Button } from './Button';
import { MOTION_EASE, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface LifeModeBarProps {
  compact?: boolean;
  showMinimalToggle?: boolean;
}

export function LifeModeBar({
  compact = false,
  showMinimalToggle = true,
}: LifeModeBarProps) {
  const { data, setLifeMode, setMinimalMode } = useLifeStore();
  const cfg = data.workspaceConfig;
  const activeMeta = LIFE_MODES.find((m) => m.id === cfg.lifeMode) ?? LIFE_MODES[0];

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <div
          className="inline-flex items-center border border-[var(--border-strong)] bg-[var(--bg-surface)] divide-x divide-[var(--border-rule)]"
          role="radiogroup"
          aria-label="Life Mode"
        >
          {LIFE_MODES.map((mode) => {
            const active = cfg.lifeMode === mode.id;
            return (
              <motion.button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setLifeMode(mode.id)}
                className={`relative min-h-[34px] px-2.5 text-sm leading-none cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {mode.label}
              </motion.button>
            );
          })}
        </div>
        {showMinimalToggle && (
          <Button
            variant={cfg.minimalMode ? 'accent' : 'secondary'}
            size="sm"
            onClick={() => setMinimalMode(!cfg.minimalMode)}
            className="min-h-[34px]"
          >
            <Focus className="w-3.5 h-3.5" />
            <span>{cfg.minimalMode ? 'Exit Minimal' : 'Minimal Mode'}</span>
          </Button>
        )}
      </div>
    );
  }

  return (
    <TextmodeFrame className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 min-w-0">
        <span className="text-sm font-code text-[var(--text-muted)] uppercase shrink-0">
          Mode
        </span>
        <div
          className="relative inline-grid grid-cols-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] divide-x divide-[var(--border-rule)]"
          role="radiogroup"
          aria-label="Active Life Mode"
        >
          {LIFE_MODES.map((mode) => {
            const active = cfg.lifeMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setLifeMode(mode.id)}
                className={`relative min-h-[36px] px-3 text-base leading-none cursor-pointer interactive-transition ${
                  active
                    ? 'text-[var(--invert-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="life-mode-active-pill"
                    transition={{ duration: 0.22, ease: MOTION_EASE }}
                    className="absolute inset-0 bg-[var(--invert-bg)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{mode.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-sm text-[var(--text-muted)] leading-snug inline-flex items-center gap-1.5 min-w-0">
          {activeMeta.protectsStreaks && (
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
          )}
          <span className="truncate">{activeMeta.description}</span>
        </p>
      </div>

      {showMinimalToggle && (
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant={cfg.minimalMode ? 'accent' : 'secondary'}
            size="sm"
            onClick={() => setMinimalMode(!cfg.minimalMode)}
          >
            <Focus className="w-3.5 h-3.5" />
            <span>{cfg.minimalMode ? 'Exit Minimal Mode' : 'Minimal Mode'}</span>
          </Button>
        </div>
      )}
    </TextmodeFrame>
  );
}
