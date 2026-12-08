import React from 'react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { resolveAccentTokens } from '../../storage/appearanceStore';
import { TextmodePatternCanvas } from './TextmodePatternCanvas';

interface PatternEmptyStateProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Empty state container that subtly renders the user's configured Textmode pattern
 * behind empty lists when "Use subtle pattern in empty states" is enabled in Settings.
 */
export function PatternEmptyState({ children, className = '' }: PatternEmptyStateProps) {
  const { data, theme } = useLifeStore();
  const showPattern = data.appearance.usePatternInEmptyStates;
  const accentTokens = resolveAccentTokens(data.appearance, theme);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {showPattern && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
        >
          <TextmodePatternCanvas
            config={data.appearance.pattern}
            theme={theme}
            accentHex={accentTokens.accent}
            performanceMode="low"
            overrideReduceMotion={data.appearance.overrideReduceMotion}
            transparentBg
            thumbnail
          />
        </div>
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
