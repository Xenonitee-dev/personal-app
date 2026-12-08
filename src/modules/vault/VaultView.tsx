import React, { useState } from 'react';
import { Calendar, Mail, Shield } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { Button } from '../../components/ui/Button';
import { FutureLettersSection } from './FutureLettersSection';
import { LegacyVaultSection } from './LegacyVaultSection';

interface VaultViewProps {
  onNavigateToCalendar?: () => void;
}

export function VaultView({ onNavigateToCalendar }: VaultViewProps) {
  const { data } = useLifeStore();
  const [tab, setTab] = useState<'letters' | 'legacy'>('letters');

  const today = getTodayKey();
  const readyCount = data.futureLetters.filter(
    (l) => !l.openedAt && l.unlockDate <= today
  ).length;
  const sealedCount = data.futureLetters.filter(
    (l) => !l.openedAt && l.unlockDate > today
  ).length;

  return (
    <div className="space-y-6">
      <AsciiHeroBanner
        kicker={`Time Capsules & Trusted Info · ${readyCount} ready · ${sealedCount} sealed`}
        title="Letters"
        italicSuffix="& Legacy Vault"
        intensity={readyCount > 0 ? 0.75 : 0.4}
        rightSlot={
          onNavigateToCalendar ? (
            <Button variant="secondary" size="md" onClick={onNavigateToCalendar}>
              <Calendar className="w-4 h-4" />
              <span>Unlock Calendar</span>
            </Button>
          ) : undefined
        }
      />

      {/* Section Switcher */}
      <div
        className="inline-grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)] max-w-full"
        role="tablist"
        aria-label="Letters and Legacy sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'letters'}
          onClick={() => setTab('letters')}
          className={`min-h-[42px] px-4 text-base sm:text-lg inline-flex items-center justify-center gap-2 cursor-pointer interactive-transition ${
            tab === 'letters'
              ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Mail className="w-4 h-4 shrink-0" />
          <span>01. Future Letters</span>
          {readyCount > 0 && (
            <span className="font-code text-xs px-1.5 py-0.5 bg-[var(--accent)] text-[var(--accent-fg)] tnum">
              {readyCount}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'legacy'}
          onClick={() => setTab('legacy')}
          className={`min-h-[42px] px-4 text-base sm:text-lg inline-flex items-center justify-center gap-2 cursor-pointer interactive-transition ${
            tab === 'legacy'
              ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0" />
          <span>02. Legacy Vault</span>
        </button>
      </div>

      {tab === 'letters' ? <FutureLettersSection /> : <LegacyVaultSection />}
    </div>
  );
}
