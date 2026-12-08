import React, { useMemo, useState } from 'react';
import { Layers, Plus, Trash2, Zap } from 'lucide-react';
import {
  CALENDAR_CATEGORIES,
  type CalendarCategory,
  type DayTemplateBlock,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatLongDate,
  getBlocksForDate,
  timeToMinutes,
} from '../../storage/localStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { CATEGORY_STYLES } from './calendarHelpers';

interface DayTemplatesModalProps {
  open: boolean;
  onClose: () => void;
  targetDateKey: string;
  onApplied?: (message: string) => void;
}

export function DayTemplatesModal({
  open,
  onClose,
  targetDateKey,
  onApplied,
}: DayTemplatesModalProps) {
  const { data, saveDayTemplate, deleteDayTemplate, applyDayTemplate } = useLifeStore();

  const [applyMode, setApplyMode] = useState<'append' | 'replace'>('append');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);

  // Builder form state
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [draftBlocks, setDraftBlocks] = useState<DayTemplateBlock[]>([]);
  const [newRowTitle, setNewRowTitle] = useState('');
  const [newRowStart, setNewRowStart] = useState('09:00');
  const [newRowEnd, setNewRowEnd] = useState('10:00');
  const [newRowCat, setNewRowCat] = useState<CalendarCategory>('projects');
  const [builderError, setBuilderError] = useState<string | null>(null);

  const selectedDayBlocks = useMemo(
    () => getBlocksForDate(data.timeBlocks, targetDateKey),
    [data.timeBlocks, targetDateKey]
  );

  const openSnapshotBuilder = () => {
    setDraftBlocks(
      selectedDayBlocks.map((b) => ({
        title: b.title,
        startTime: b.startTime,
        endTime: b.endTime,
        category: b.category,
        note: b.note,
      }))
    );
    setTemplateName('');
    setTemplateDesc('');
    setBuilderError(null);
    setShowBuilder(true);
  };

  const handleAddDraftRow = () => {
    const trimmed = newRowTitle.trim();
    if (!trimmed) {
      setBuilderError('Enter a block title to add.');
      return;
    }
    if (timeToMinutes(newRowEnd) <= timeToMinutes(newRowStart)) {
      setBuilderError('End time must be after start time.');
      return;
    }
    setDraftBlocks((prev) =>
      [
        ...prev,
        {
          title: trimmed,
          startTime: newRowStart,
          endTime: newRowEnd,
          category: newRowCat,
          note: '',
        },
      ].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
    );
    setNewRowTitle('');
    setBuilderError(null);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = templateName.trim();
    if (!trimmedName) {
      setBuilderError('Name your day template.');
      return;
    }
    if (draftBlocks.length === 0) {
      setBuilderError('Include at least one time block in the template.');
      return;
    }
    saveDayTemplate({
      name: trimmedName,
      description:
        templateDesc.trim() || `${draftBlocks.length} scheduled blocks saved for reuse.`,
      blocks: draftBlocks,
    });
    setShowBuilder(false);
    setTemplateName('');
    setTemplateDesc('');
    setDraftBlocks([]);
    setBuilderError(null);
    onApplied?.(`Saved template "${trimmedName}".`);
  };

  const handleApply = (templateId: string, name: string) => {
    const count = applyDayTemplate(templateId, targetDateKey, applyMode);
    if (count > 0) {
      onApplied?.(
        `Applied "${name}" (${count} block${count === 1 ? '' : 's'}) to ${formatLongDate(
          targetDateKey
        )}.`
      );
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setConfirmDeleteId(null);
        setShowBuilder(false);
        onClose();
      }}
      title="Day Templates"
      subtitle={`Target day: ${formatLongDate(targetDateKey)}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Apply Mode Switcher + Snapshot CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-rule)]">
          <div className="space-y-1">
            <span className="block text-base text-[var(--text-muted)]">When applying</span>
            <div
              className="inline-grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
              role="group"
              aria-label="Template apply mode"
            >
              <button
                type="button"
                aria-pressed={applyMode === 'append'}
                onClick={() => setApplyMode('append')}
                className={`min-h-[38px] px-3 text-base leading-none cursor-pointer interactive-transition ${
                  applyMode === 'append'
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                Append blocks
              </button>
              <button
                type="button"
                aria-pressed={applyMode === 'replace'}
                onClick={() => setApplyMode('replace')}
                className={`min-h-[38px] px-3 text-base leading-none cursor-pointer interactive-transition ${
                  applyMode === 'replace'
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                Replace single blocks
              </button>
            </div>
          </div>

          <Button
            variant={showBuilder ? 'ghost' : 'secondary'}
            size="sm"
            onClick={() => (showBuilder ? setShowBuilder(false) : openSnapshotBuilder())}
          >
            <Layers className="w-4 h-4" />
            <span>
              {showBuilder
                ? 'Close builder'
                : selectedDayBlocks.length > 0
                  ? `Save day (${selectedDayBlocks.length})`
                  : 'New template'}
            </span>
          </Button>
        </div>

        {/* Save Current Day / Custom Template Builder */}
        {showBuilder && (
          <form
            onSubmit={handleSaveTemplate}
            className="p-4 surface-subtle space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl text-[var(--text-primary)] leading-none">
                Save Day Template
              </h3>
              <span className="text-base text-[var(--text-muted)] tnum">
                {draftBlocks.length} block{draftBlocks.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="tpl-name"
                  className="block text-base text-[var(--text-secondary)]"
                >
                  Template Name
                </label>
                <input
                  id="tpl-name"
                  type="text"
                  autoFocus
                  value={templateName}
                  onChange={(e) => {
                    setTemplateName(e.target.value);
                    if (builderError) setBuilderError(null);
                  }}
                  placeholder="e.g., Maker Weekday, Travel Day"
                  className="w-full min-h-[42px] px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="tpl-desc"
                  className="block text-base text-[var(--text-secondary)]"
                >
                  Short Note
                </label>
                <input
                  id="tpl-desc"
                  type="text"
                  value={templateDesc}
                  onChange={(e) => setTemplateDesc(e.target.value)}
                  placeholder="When should you use this template?"
                  className="w-full min-h-[42px] px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            {/* Draft block list */}
            {draftBlocks.length > 0 && (
              <div className="border border-[var(--border-rule)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                {draftBlocks.map((b, idx) => {
                  const style = CATEGORY_STYLES[b.category];
                  return (
                    <div
                      key={`${b.startTime}-${b.title}-${idx}`}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-base"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`w-2.5 h-2.5 shrink-0 ${style.swatchBg}`}
                        />
                        <span className="text-[var(--text-muted)] tnum shrink-0">
                          {b.startTime}–{b.endTime}
                        </span>
                        <span className="text-[var(--text-primary)] truncate">{b.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftBlocks((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${b.title} from template`}
                        className="text-base text-[var(--text-muted)] hover:text-[var(--accent)] px-1.5 cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add block row to template */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
              <input
                type="text"
                value={newRowTitle}
                onChange={(e) => setNewRowTitle(e.target.value)}
                placeholder="Add block to template..."
                aria-label="New template block title"
                className="sm:col-span-4 min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <input
                type="time"
                value={newRowStart}
                onChange={(e) => setNewRowStart(e.target.value)}
                aria-label="New template block start time"
                className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
              <input
                type="time"
                value={newRowEnd}
                onChange={(e) => setNewRowEnd(e.target.value)}
                aria-label="New template block end time"
                className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
              <select
                value={newRowCat}
                onChange={(e) => setNewRowCat(e.target.value as CalendarCategory)}
                aria-label="New template block category"
                className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              >
                {CALENDAR_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleAddDraftRow}
                className="sm:col-span-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </Button>
            </div>

            {builderError && (
              <p
                role="alert"
                className="text-base text-[var(--accent-fg)] bg-[var(--accent)] px-3 py-1.5"
              >
                {builderError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" onClick={() => setShowBuilder(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Save template
              </Button>
            </div>
          </form>
        )}

        {/* Saved Templates List */}
        {data.dayTemplates.length === 0 ? (
          <div className="p-6 border border-[var(--border-rule)] text-center space-y-2">
            <p className="text-xl text-[var(--text-primary)]">No saved day templates yet.</p>
            <p className="text-base text-[var(--text-muted)]">
              Save your current schedule as a reusable blueprint to populate future days in one tap.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.dayTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="border border-[var(--border-strong)] bg-[var(--bg-surface)]"
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[var(--border-hairline)]">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <h3 className="text-2xl leading-none text-[var(--text-primary)]">
                        {tpl.name}
                      </h3>
                      <span className="text-base text-[var(--text-muted)] tnum">
                        · {tpl.blocks.length} block{tpl.blocks.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    {tpl.description && (
                      <p className="text-base text-[var(--text-muted)] mt-1 leading-snug">
                        {tpl.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleApply(tpl.id, tpl.name)}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Apply</span>
                    </Button>

                    {confirmDeleteId === tpl.id ? (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            deleteDayTemplate(tpl.id);
                            setConfirmDeleteId(null);
                          }}
                        >
                          Confirm
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete template ${tpl.name}`}
                        onClick={() => setConfirmDeleteId(tpl.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Compact block preview */}
                <div className="px-4 py-2.5 divide-y divide-[var(--border-hairline)]">
                  {tpl.blocks.map((b, i) => {
                    const style = CATEGORY_STYLES[b.category];
                    return (
                      <div
                        key={`${tpl.id}-${i}`}
                        className="py-1.5 flex items-center justify-between gap-3 text-base"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-2.5 h-2.5 shrink-0 ${style.swatchBg}`}
                          />
                          <span className="text-[var(--text-muted)] tnum shrink-0">
                            {b.startTime}–{b.endTime}
                          </span>
                          <span className="text-[var(--text-primary)] truncate">{b.title}</span>
                        </div>
                        <span className="text-sm text-[var(--text-muted)] shrink-0">
                          {style.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
