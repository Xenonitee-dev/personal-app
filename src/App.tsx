/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { AppTab, CaptureKind } from './types/life';
import { LifeStoreProvider, useLifeStore } from './state/LifeStoreContext';
import { Navigation } from './components/layout/Navigation';
import { WallpaperBackdrop } from './components/layout/WallpaperBackdrop';
import { LockScreenOverlay } from './components/layout/LockScreenOverlay';
import { DashboardView } from './modules/dashboard/DashboardView';
import { GoalsView } from './modules/goals/GoalsView';
import { HabitsView } from './modules/habits/HabitsView';
import { JournalView } from './modules/journal/JournalView';
import { InboxView } from './modules/inbox/InboxView';
import { CalendarView } from './modules/calendar/CalendarView';
import { FinanceView } from './modules/finance/FinanceView';
import { HealthView } from './modules/health/HealthView';
import { ReadingView } from './modules/reading/ReadingView';
import { SkillsView } from './modules/skills/SkillsView';
import { ProjectsView } from './modules/projects/ProjectsView';
import { ReviewView } from './modules/review/ReviewView';
import { LifeAdminView } from './modules/lifeAdmin/LifeAdminView';
import { SettingsView } from './modules/settings/SettingsView';
import { QuickCaptureFab } from './modules/inbox/QuickCaptureFab';
import { QuickCaptureModal } from './modules/inbox/QuickCaptureModal';
import { DataModal } from './modules/settings/DataModal';
import { pageVariants } from './design/motion';

function AnointedShell() {
  const { data } = useLifeStore();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [quickCaptureKind, setQuickCaptureKind] = useState<CaptureKind>('thought');
  const [lockScreenOpen, setLockScreenOpen] = useState(false);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openQuickCapture = (kind: CaptureKind = 'thought') => {
    setQuickCaptureKind(kind);
    setQuickCaptureOpen(true);
  };

  // Match animation feel to active Website Style (Classic / Glass / Textmode)
  const styleBase = data.appearance.styleDesignBase;
  const styleTransition =
    styleBase === 'glass'
      ? { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const }
      : styleBase === 'textmode'
        ? { duration: 0.14, ease: [0.2, 0.9, 0.3, 1] as const }
        : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <MotionConfig reducedMotion="user" transition={styleTransition}>
      <div className="relative min-h-dvh text-[var(--text-primary)]">
        <WallpaperBackdrop activeTab={activeTab} lockScreenOpen={lockScreenOpen} />

        <Navigation
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenDataModal={() => setDataModalOpen(true)}
          onOpenLockScreen={() => setLockScreenOpen(true)}
        />

        <main className="relative z-10 md:pl-64 pb-32 md:pb-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                {activeTab === 'dashboard' && (
                  <DashboardView
                    onNavigateToHabits={() => handleSelectTab('habits')}
                    onNavigateToGoals={() => handleSelectTab('goals')}
                    onNavigateToReading={() => handleSelectTab('reading')}
                    onNavigateToSkills={() => handleSelectTab('skills')}
                  />
                )}
                {activeTab === 'goals' && <GoalsView />}
                {activeTab === 'habits' && <HabitsView />}
                {activeTab === 'journal' && <JournalView />}
                {activeTab === 'inbox' && (
                  <InboxView
                    onOpenQuickCapture={(kind) => openQuickCapture(kind ?? 'thought')}
                    onNavigateTab={handleSelectTab}
                  />
                )}
                {activeTab === 'calendar' && <CalendarView />}
                {activeTab === 'finance' && (
                  <FinanceView
                    onNavigateCalendar={() => handleSelectTab('calendar')}
                    onOpenSettings={() => handleSelectTab('settings')}
                  />
                )}
                {activeTab === 'health' && (
                  <HealthView
                    onNavigateCalendar={() => handleSelectTab('calendar')}
                  />
                )}
                {activeTab === 'reading' && (
                  <ReadingView
                    onNavigateCalendar={() => handleSelectTab('calendar')}
                  />
                )}
                {activeTab === 'skills' && <SkillsView />}
                {activeTab === 'projects' && (
                  <ProjectsView
                    onNavigateCalendar={() => handleSelectTab('calendar')}
                  />
                )}
                {activeTab === 'review' && (
                  <ReviewView onNavigateTab={handleSelectTab} />
                )}
                {activeTab === 'life-admin' && (
                  <LifeAdminView
                    onNavigateCalendar={() => handleSelectTab('calendar')}
                  />
                )}
                {activeTab === 'settings' && (
                  <SettingsView onOpenLockScreen={() => setLockScreenOpen(true)} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        {/* Floating "+" Quick Capture available on every page */}
        <QuickCaptureFab
          open={quickCaptureOpen}
          onClick={() => {
            if (quickCaptureOpen) {
              setQuickCaptureOpen(false);
            } else {
              openQuickCapture('thought');
            }
          }}
        />

        <QuickCaptureModal
          open={quickCaptureOpen}
          onClose={() => setQuickCaptureOpen(false)}
          onNavigateTab={handleSelectTab}
          initialKind={quickCaptureKind}
        />

        <DataModal open={dataModalOpen} onClose={() => setDataModalOpen(false)} />

        <LockScreenOverlay open={lockScreenOpen} onUnlock={() => setLockScreenOpen(false)} />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <LifeStoreProvider>
      <AnointedShell />
    </LifeStoreProvider>
  );
}
