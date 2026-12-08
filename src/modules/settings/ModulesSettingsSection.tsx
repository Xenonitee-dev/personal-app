import React from 'react';
import { motion } from 'motion/react';
import {
  Eye,
  EyeOff,
  Focus,
  HeartHandshake,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  LIFE_MODES,
  MODULE_DEFINITIONS,
  getModuleLabel,
  isModuleEnabled,
} from '../../storage/personalizationStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface ModulesSettingsSectionProps {
  onFeedback: (message: string) => void;
}

export function ModulesSettingsSection({ onFeedback }: ModulesSettingsSectionProps) {
  const {
    data,
    setLifeMode,
    setMinimalMode,
    setGentleStreaksSettings,
    updateModulePreference,
    resetModulePreferences,
  } = useLifeStore();

  const cfg = data.workspaceConfig;
  const enabledCount = MODULE_DEFINITIONS.filter((m) => isModuleEnabled(cfg, m.id)).length;
  const renamedCount = MODULE_DEFINITIONS.filter(
    (m) => Boolean(cfg.modules[m.id]?.customLabel?.trim())
  ).length;
  const hasModuleCustomizations =
    enabledCount !== MODULE_DEFINITIONS.length || renamedCount > 0;

  return (
    <>
      {/* SECTION 06: LIFE MODES, MINIMAL MODE & GENTLE STREAKS */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-5">
        <SectionHeader
          index="06"
          title="Life Modes, Minimal Mode & Gentle Streaks"
          meta="Adapt reminders, habits, and streak pacing to your current season"
        />

        {/* Life Mode Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base text-[var(--text-secondary)]">Active Life Mode</span>
            <span className="text-sm text-[var(--accent)] font-code">
              {LIFE_MODES.find((m) => m.id === cfg.lifeMode)?.label} Mode
            </span>
          </div>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
            role="radiogroup"
            aria-label="Active Life Mode"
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
                  onClick={() => {
                    setLifeMode(mode.id);
                    onFeedback(`Switched to ${mode.label} mode.`);
                  }}
                  className={`relative p-3.5 text-left border cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg leading-none">{mode.label}</span>
                    <span
                      className={`text-xs font-code px-1.5 py-0.5 border ${
                        active
                          ? 'border-current/40 opacity-90'
                          : 'border-[var(--border-rule)] text-[var(--text-muted)]'
                      }`}
                    >
                      {mode.shortLabel}
                    </span>
                  </div>
                  <p
                    className={`text-sm mt-1.5 leading-snug ${
                      active ? 'opacity-85' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {mode.description}
                  </p>
                  {mode.protectsStreaks && (
                    <p
                      className={`text-xs mt-2 inline-flex items-center gap-1 ${
                        active ? 'opacity-90' : 'text-[var(--accent)]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Auto-protects habit streaks</span>
                    </p>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Minimal Mode & Gentle Streaks Toggles */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-4 border-t border-[var(--border-hairline)]">
          {/* Minimal Mode */}
          <div className="p-3.5 border border-[var(--border-rule)] surface-subtle flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg leading-none text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <Focus className="w-4 h-4 text-[var(--accent)]" />
                  <span>Minimal Mode</span>
                </p>
                <p className="text-sm text-[var(--text-muted)] mt-1 leading-snug">
                  Focuses the screen on today&apos;s essentials only: Top 3 Priorities, active
                  habits, check-in, and reminders due today.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={cfg.minimalMode}
                aria-label="Toggle Minimal Mode"
                onClick={() => {
                  const next = !cfg.minimalMode;
                  setMinimalMode(next);
                  onFeedback(next ? 'Minimal Mode enabled.' : 'Minimal Mode disabled.');
                }}
                className={`shrink-0 min-h-[36px] px-3 border text-sm cursor-pointer interactive-transition ${
                  cfg.minimalMode
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                }`}
              >
                {cfg.minimalMode ? 'Active' : 'Off'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <span className="text-xs text-[var(--text-muted)]">
                Exit anytime with one click at the top of the Minimal view.
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setMinimalMode(!cfg.minimalMode)}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{cfg.minimalMode ? 'Exit Minimal' : 'Enter Minimal'}</span>
              </Button>
            </div>
          </div>

          {/* Gentle Streaks */}
          <div className="p-3.5 border border-[var(--border-rule)] surface-subtle flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg leading-none text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-[var(--accent)]" />
                  <span>Gentle Streaks</span>
                </p>
                <p className="text-sm text-[var(--text-muted)] mt-1 leading-snug">
                  Allow rest days and streak freezes so planned breaks, Vacation, or Recovery days
                  preserve momentum instead of resetting to zero.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={cfg.gentleStreaksEnabled}
                aria-label="Toggle Gentle Streaks"
                onClick={() => {
                  const next = !cfg.gentleStreaksEnabled;
                  setGentleStreaksSettings({ enabled: next });
                  onFeedback(
                    next ? 'Gentle Streaks enabled.' : 'Gentle Streaks switched to strict mode.'
                  );
                }}
                className={`shrink-0 min-h-[36px] px-3 border text-sm cursor-pointer interactive-transition ${
                  cfg.gentleStreaksEnabled
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                }`}
              >
                {cfg.gentleStreaksEnabled ? 'Enabled' : 'Strict'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <span className="text-sm text-[var(--text-secondary)]">
                Default freezes per month
              </span>
              <div className="inline-flex items-center border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                <button
                  type="button"
                  aria-label="Decrease monthly streak freezes"
                  disabled={!cfg.gentleStreaksEnabled || cfg.defaultFreezesPerMonth <= 0}
                  onClick={() =>
                    setGentleStreaksSettings({
                      defaultFreezesPerMonth: Math.max(0, cfg.defaultFreezesPerMonth - 1),
                    })
                  }
                  className="min-h-[34px] w-9 inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="min-w-[54px] text-center text-base text-[var(--text-primary)] tnum border-x border-[var(--border-rule)] px-2">
                  {cfg.defaultFreezesPerMonth}d
                </span>
                <button
                  type="button"
                  aria-label="Increase monthly streak freezes"
                  disabled={!cfg.gentleStreaksEnabled || cfg.defaultFreezesPerMonth >= 10}
                  onClick={() =>
                    setGentleStreaksSettings({
                      defaultFreezesPerMonth: Math.min(10, cfg.defaultFreezesPerMonth + 1),
                    })
                  }
                  className="min-h-[34px] w-9 inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </TextmodeFrame>

      {/* SECTION 07: MODULES VISIBILITY & RENAMING */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="07"
          title="Modules & Custom Names"
          meta={`${enabledCount}/${MODULE_DEFINITIONS.length} visible · Changes update sidebar & mobile nav immediately`}
          action={
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasModuleCustomizations}
              onClick={() => {
                resetModulePreferences();
                onFeedback('All modules restored to default visibility and names.');
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset modules</span>
            </Button>
          }
        />

        <p className="text-sm text-[var(--text-muted)]">
          Turn off any module you don&apos;t use right now (your saved records remain intact) or
          give modules your own names. Dashboard and Settings stay pinned on.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {MODULE_DEFINITIONS.map((def) => {
            const enabled = isModuleEnabled(cfg, def.id);
            const customValue = cfg.modules[def.id]?.customLabel ?? '';
            const activeDisplay = getModuleLabel(cfg, def.id);
            return (
              <div
                key={def.id}
                className={`p-3 border flex flex-col gap-2.5 interactive-transition ${
                  enabled
                    ? 'border-[var(--border-rule)] bg-[var(--bg-surface)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-lg leading-none text-[var(--text-primary)] truncate">
                        {activeDisplay}
                      </span>
                      {customValue.trim() && (
                        <span className="text-xs text-[var(--text-muted)] truncate">
                          ({def.defaultLabel})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-snug">
                      {def.description}
                    </p>
                  </div>

                  {def.locked ? (
                    <span className="shrink-0 px-2 py-1 border border-[var(--border-rule)] text-xs text-[var(--text-muted)] inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span>Core</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${def.defaultLabel} module`}
                      onClick={() => {
                        updateModulePreference(def.id, { enabled: !enabled });
                        onFeedback(
                          !enabled
                            ? `${activeDisplay} enabled in navigation.`
                            : `${activeDisplay} hidden from navigation.`
                        );
                      }}
                      className={`shrink-0 min-h-[34px] px-2.5 border text-sm inline-flex items-center gap-1.5 cursor-pointer interactive-transition ${
                        enabled
                          ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{enabled ? 'Shown' : 'Hidden'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={customValue}
                    maxLength={32}
                    onChange={(e) =>
                      updateModulePreference(def.id, { customLabel: e.target.value })
                    }
                    placeholder={`Rename "${def.defaultLabel}"...`}
                    aria-label={`Custom name for ${def.defaultLabel}`}
                    className="flex-1 min-w-0 min-h-[34px] px-2.5 border border-[var(--border-rule)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                  {customValue.length > 0 && (
                    <button
                      type="button"
                      onClick={() => updateModulePreference(def.id, { customLabel: '' })}
                      aria-label={`Reset name for ${def.defaultLabel}`}
                      title="Restore default name"
                      className="min-h-[34px] w-9 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </TextmodeFrame>
    </>
  );
}
