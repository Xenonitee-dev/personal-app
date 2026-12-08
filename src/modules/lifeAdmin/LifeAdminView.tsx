import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Compass,
  FileText,
  Gift,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import type { LifeAdminSubTab } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import {
  getLifeAdminEventsForDate,
  shiftAdminDate,
} from '../../storage/lifeAdminStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST, pageVariants } from '../../design/motion';
import { DocumentsSection } from './DocumentsSection';
import { DeadlinesSection } from './DeadlinesSection';
import { MaintenanceSection } from './MaintenanceSection';
import { WishListSection } from './WishListSection';
import { RelationshipsSection } from './RelationshipsSection';
import { TravelBucketSection } from './TravelBucketSection';
import { InvestmentsSection } from './InvestmentsSection';
import { SpiritualPracticeSection } from './SpiritualPracticeSection';

interface LifeAdminViewProps {
  onNavigateCalendar: () => void;
}

const SUB_TABS: {
  id: LifeAdminSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'deadlines', label: 'Insurance & Tax', icon: ShieldAlert },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'wishlist', label: 'Wish List', icon: Gift },
  { id: 'relationships', label: 'People', icon: Users },
  { id: 'travel', label: 'Travel & Bucket', icon: Compass },
  { id: 'investments', label: 'Investments', icon: TrendingUp },
  { id: 'spiritual', label: 'Spiritual', icon: Sparkles },
];

export function LifeAdminView({ onNavigateCalendar }: LifeAdminViewProps) {
  const { data } = useLifeStore();
  const [activeSubTab, setActiveSubTab] = useState<LifeAdminSubTab>('documents');
  const today = getTodayKey();

  const counts = useMemo(() => {
    const la = data.lifeAdmin;
    return {
      documents: la.documents.length,
      deadlines: la.deadlines.length,
      maintenance: la.maintenance.length,
      wishlist: la.wishList.filter((w) => !w.purchased).length,
      relationships: la.relationships.length,
      travel: la.travelBucket.filter((t) => t.status !== 'completed').length,
      investments: la.investments.length,
      spiritual: la.spiritualPractices.length,
    };
  }, [data.lifeAdmin]);

  // Count Life Admin reminders across the next 14 days for the hero banner cue
  const upcoming14d = useMemo(() => {
    let total = 0;
    for (let i = 0; i < 14; i++) {
      const dk = shiftAdminDate(today, i);
      total += getLifeAdminEventsForDate(data.lifeAdmin, dk).length;
    }
    return total;
  }, [data.lifeAdmin, today]);

  const activeMeta = SUB_TABS.find((t) => t.id === activeSubTab);

  return (
    <div className="space-y-5">
      <AsciiHeroBanner
        kicker="LIFE ADMIN // 13"
        title="Life"
        italicSuffix={activeMeta?.label ?? 'Admin'}
        intensity={Math.min(1, Math.max(0.35, upcoming14d / 12))}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base text-[var(--text-secondary)] tnum mr-1">
              {upcoming14d} reminder{upcoming14d === 1 ? '' : 's'} in next 14d
            </span>
            <Button variant="primary" size="md" onClick={onNavigateCalendar}>
              <Calendar className="w-4 h-4" />
              <span>View on Calendar</span>
            </Button>
          </div>
        }
      />

      {/* 8-Tab Sub-Navigation Rail */}
      <TextmodeFrame className="p-2.5 sm:p-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Life Admin sections"
        >
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            const count = counts[tab.id];
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[38px] px-3 text-base leading-none border inline-flex items-center gap-1.5 cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                <span
                  className={`text-sm tnum ${
                    active ? 'opacity-80' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {count}
                </span>
              </motion.button>
            );
          })}
        </div>
      </TextmodeFrame>

      {/* Active Sub-Section */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeSubTab}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {activeSubTab === 'documents' && (
            <DocumentsSection onNavigateCalendar={onNavigateCalendar} />
          )}
          {activeSubTab === 'deadlines' && (
            <DeadlinesSection onNavigateCalendar={onNavigateCalendar} />
          )}
          {activeSubTab === 'maintenance' && (
            <MaintenanceSection onNavigateCalendar={onNavigateCalendar} />
          )}
          {activeSubTab === 'wishlist' && (
            <WishListSection onNavigateCalendar={onNavigateCalendar} />
          )}
          {activeSubTab === 'relationships' && (
            <RelationshipsSection onNavigateCalendar={onNavigateCalendar} />
          )}
          {activeSubTab === 'travel' && (
            <TravelBucketSection onNavigateCalendar={onNavigateCalendar} />
          )}
          {activeSubTab === 'investments' && (
            <InvestmentsSection onNavigateCalendar={onNavigateCalendar} />
          )}
          {activeSubTab === 'spiritual' && (
            <SpiritualPracticeSection onNavigateCalendar={onNavigateCalendar} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
