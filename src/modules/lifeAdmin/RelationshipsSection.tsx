import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cake,
  Calendar,
  Gift,
  Heart,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { RelationshipGroup, RelationshipPerson } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import {
  RELATIONSHIP_GROUPS,
  daysBetweenDates,
  daysUntilAnnualDate,
} from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface RelationshipsSectionProps {
  onNavigateCalendar: () => void;
}

const EMPTY_FORM = {
  name: '',
  relation: 'Family' as RelationshipGroup,
  birthday: '',
  anniversary: '',
  anniversaryLabel: '',
  checkInFrequencyDays: '14',
  lastCheckInDate: '',
  nextCheckInDate: '',
  notes: '',
  showOnCalendar: true,
};

export function RelationshipsSection({ onNavigateCalendar }: RelationshipsSectionProps) {
  const {
    data,
    addRelationshipPerson,
    updateRelationshipPerson,
    logRelationshipCheckIn,
    addPersonGiftIdea,
    togglePersonGiftIdea,
    deletePersonGiftIdea,
    deleteRelationshipPerson,
    restoreRelationshipPerson,
  } = useLifeStore();

  const today = getTodayKey();
  const [groupFilter, setGroupFilter] = useState<RelationshipGroup | 'all'>('all');
  const [query, setQuery] = useState('');
  const [giftDrafts, setGiftDrafts] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RelationshipPerson | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletedPerson, setDeletedPerson] = useState<RelationshipPerson | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const stats = useMemo(() => {
    let upcomingMilestones = 0;
    let checkInsDue = 0;
    let openGifts = 0;
    for (const p of data.lifeAdmin.relationships) {
      const bDays = p.birthday ? daysUntilAnnualDate(p.birthday, today) : null;
      const aDays = p.anniversary ? daysUntilAnnualDate(p.anniversary, today) : null;
      if ((bDays !== null && bDays <= 30) || (aDays !== null && aDays <= 30)) {
        upcomingMilestones += 1;
      }
      if (p.nextCheckInDate && daysBetweenDates(today, p.nextCheckInDate) <= 0) {
        checkInsDue += 1;
      }
      openGifts += p.giftIdeas.filter((g) => !g.bought).length;
    }
    return {
      total: data.lifeAdmin.relationships.length,
      upcomingMilestones,
      checkInsDue,
      openGifts,
    };
  }, [data.lifeAdmin.relationships, today]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.lifeAdmin.relationships]
      .filter((p) => {
        if (groupFilter !== 'all' && p.relation !== groupFilter) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.relation.toLowerCase().includes(q) ||
          p.notes.toLowerCase().includes(q) ||
          p.giftIdeas.some((g) => g.text.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const aDue = a.nextCheckInDate ? daysBetweenDates(today, a.nextCheckInDate) : 9999;
        const bDue = b.nextCheckInDate ? daysBetweenDates(today, b.nextCheckInDate) : 9999;
        if (aDue !== bDue) return aDue - bDue;
        return a.name.localeCompare(b.name);
      });
  }, [data.lifeAdmin.relationships, groupFilter, query, today]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: RelationshipPerson) => {
    setEditing(p);
    setForm({
      name: p.name,
      relation: p.relation,
      birthday: p.birthday,
      anniversary: p.anniversary,
      anniversaryLabel: p.anniversaryLabel,
      checkInFrequencyDays:
        p.checkInFrequencyDays !== null ? String(p.checkInFrequencyDays) : '',
      lastCheckInDate: p.lastCheckInDate,
      nextCheckInDate: p.nextCheckInDate,
      notes: p.notes,
      showOnCalendar: p.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      name: form.name,
      relation: form.relation,
      birthday: form.birthday,
      anniversary: form.anniversary,
      anniversaryLabel: form.anniversaryLabel,
      checkInFrequencyDays:
        form.checkInFrequencyDays.trim() === ''
          ? null
          : Math.max(1, Math.round(Number(form.checkInFrequencyDays) || 14)),
      lastCheckInDate: form.lastCheckInDate,
      nextCheckInDate: form.nextCheckInDate,
      notes: form.notes,
      showOnCalendar: form.showOnCalendar,
    };
    if (editing) {
      updateRelationshipPerson(editing.id, payload);
    } else {
      addRelationshipPerson(payload);
    }
    setModalOpen(false);
  };

  const handleCheckIn = (person: RelationshipPerson) => {
    logRelationshipCheckIn(person.id, today);
    setToast(
      person.checkInFrequencyDays
        ? `Logged check-in with ${person.name}. Next reminder in ${person.checkInFrequencyDays} days.`
        : `Logged check-in with ${person.name} today.`
    );
    window.setTimeout(() => setToast(null), 4000);
  };

  const handleAddGift = (e: React.FormEvent, personId: string) => {
    e.preventDefault();
    const text = (giftDrafts[personId] ?? '').trim();
    if (!text) return;
    addPersonGiftIdea(personId, text);
    setGiftDrafts((prev) => ({ ...prev, [personId]: '' }));
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            People
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.total}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Family, friends & mentors
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Check-Ins Due
          </p>
          <p
            className={`text-3xl tnum mt-1 ${
              stats.checkInsDue > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.checkInsDue}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Due today or overdue
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Upcoming (30d)
          </p>
          <p
            className={`text-3xl tnum mt-1 ${
              stats.upcomingMilestones > 0
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.upcomingMilestones}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Birthdays & anniversaries
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Saved Gift Ideas
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.openGifts}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Ready for next occasion
          </p>
        </div>
      </TextmodeFrame>

      {/* Undo / Toast Banner */}
      <AnimatePresence>
        {(deletedPerson || toast) && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-3"
          >
            <span className="text-base">
              {deletedPerson ? `Removed ${deletedPerson.name}.` : toast}
            </span>
            <div className="flex items-center gap-2">
              {deletedPerson && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    restoreRelationshipPerson(deletedPerson);
                    setDeletedPerson(null);
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </Button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDeletedPerson(null);
                  setToast(null);
                }}
                className="text-sm underline cursor-pointer px-1"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main List */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="05"
          title="Relationships & Family"
          meta="Birthdays, anniversaries, and check-in reminders appear on your Calendar"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </Button>
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add person</span>
              </Button>
            </div>
          }
        />

        {/* Group Filter + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', ...RELATIONSHIP_GROUPS] as const).map((grp) => {
              const active = groupFilter === grp;
              return (
                <motion.button
                  key={grp}
                  type="button"
                  whileTap={TAP_PRESS}
                  transition={TRANSITION_FAST}
                  onClick={() => setGroupFilter(grp)}
                  className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {grp === 'all' ? 'All' : grp}
                </motion.button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, notes, gifts..."
              aria-label="Search people"
              className="w-full min-h-[38px] pl-9 pr-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
            <Users className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xl text-[var(--text-primary)]">No people in this view yet</p>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Remember birthdays, anniversaries, check-in cadence, and thoughtful gift ideas.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add someone</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((person) => {
              const bDays = person.birthday
                ? daysUntilAnnualDate(person.birthday, today)
                : null;
              const aDays = person.anniversary
                ? daysUntilAnnualDate(person.anniversary, today)
                : null;
              const checkInDays = person.nextCheckInDate
                ? daysBetweenDates(today, person.nextCheckInDate)
                : null;
              const checkInUrgent = checkInDays !== null && checkInDays <= 0;

              return (
                <motion.div
                  key={person.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  className="border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <h3 className="text-2xl leading-tight text-[var(--text-primary)]">
                            {person.name}
                          </h3>
                          <span className="text-base text-[var(--text-muted)]">
                            · {person.relation}
                          </span>
                        </div>
                        {person.nextCheckInDate && (
                          <p
                            className={`text-sm tnum mt-0.5 ${
                              checkInUrgent
                                ? 'text-[var(--accent)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            Check-in:{' '}
                            {checkInDays === 0
                              ? 'Due today'
                              : checkInDays !== null && checkInDays < 0
                              ? `${Math.abs(checkInDays)}d overdue`
                              : `In ${checkInDays}d (${formatShortDate(person.nextCheckInDate)})`}
                            {person.checkInFrequencyDays
                              ? ` · every ${person.checkInFrequencyDays}d`
                              : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openEdit(person)}
                          aria-label={`Edit ${person.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            deleteRelationshipPerson(person.id);
                            setDeletedPerson(person);
                          }}
                          aria-label={`Delete ${person.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Important Dates */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-[var(--text-secondary)] tnum">
                      {person.birthday && (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            bDays !== null && bDays <= 14 ? 'text-[var(--accent)]' : ''
                          }`}
                        >
                          <Cake className="w-3.5 h-3.5" />
                          <span>
                            {formatShortDate(person.birthday)}
                            {bDays === 0
                              ? ' (Today!)'
                              : bDays !== null
                              ? ` (in ${bDays}d)`
                              : ''}
                          </span>
                        </span>
                      )}
                      {person.anniversary && (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            aDays !== null && aDays <= 14 ? 'text-[var(--accent)]' : ''
                          }`}
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>
                            {person.anniversaryLabel || 'Anniversary'}:{' '}
                            {formatShortDate(person.anniversary)}
                            {aDays === 0
                              ? ' (Today!)'
                              : aDays !== null
                              ? ` (in ${aDays}d)`
                              : ''}
                          </span>
                        </span>
                      )}
                    </div>

                    {person.notes && (
                      <p className="text-base text-[var(--text-muted)] leading-snug">
                        {person.notes}
                      </p>
                    )}

                    {/* Gift Ideas Checklist */}
                    <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
                      <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em] inline-flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5" />
                        <span>Gift Ideas ({person.giftIdeas.length})</span>
                      </p>
                      {person.giftIdeas.length > 0 && (
                        <ul className="space-y-1.5">
                          {person.giftIdeas.map((g) => (
                            <li
                              key={g.id}
                              className="flex items-center justify-between gap-2 text-base"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Checkbox
                                  checked={g.bought}
                                  onChange={() => togglePersonGiftIdea(person.id, g.id)}
                                  ariaLabel={`Toggle gift idea ${g.text}`}
                                  accent
                                />
                                <span
                                  className={`truncate ${
                                    g.bought
                                      ? 'line-through text-[var(--text-muted)]'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {g.text}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => deletePersonGiftIdea(person.id, g.id)}
                                aria-label={`Remove gift idea ${g.text}`}
                                className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <form
                        onSubmit={(e) => handleAddGift(e, person.id)}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={giftDrafts[person.id] ?? ''}
                          onChange={(e) =>
                            setGiftDrafts((prev) => ({ ...prev, [person.id]: e.target.value }))
                          }
                          placeholder="Add gift idea..."
                          aria-label={`Add gift idea for ${person.name}`}
                          className="flex-1 min-h-[34px] px-2.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                        />
                        <Button type="submit" variant="secondary" size="sm">
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </Button>
                      </form>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-[var(--text-muted)] tnum">
                      {person.lastCheckInDate
                        ? `Last check-in: ${formatShortDate(person.lastCheckInDate)}`
                        : 'No check-in logged yet'}
                    </span>
                    <Button
                      variant={checkInUrgent ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => handleCheckIn(person)}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Log Check-In Today</span>
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </TextmodeFrame>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Person'}
        subtitle="Track birthdays, anniversaries, check-in cadence, and personal notes."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g., Mom, Alex, Coach Ben"
                className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Relationship
              </label>
              <select
                value={form.relation}
                onChange={(e) =>
                  setForm((f) => ({ ...f, relation: e.target.value as RelationshipGroup }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {RELATIONSHIP_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Birthday
              </label>
              <input
                type="date"
                value={form.birthday}
                onChange={(e) => setForm((f) => ({ ...f, birthday: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Anniversary / Special Date
              </label>
              <input
                type="date"
                value={form.anniversary}
                onChange={(e) => setForm((f) => ({ ...f, anniversary: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Anniversary Label
            </label>
            <input
              type="text"
              value={form.anniversaryLabel}
              onChange={(e) => setForm((f) => ({ ...f, anniversaryLabel: e.target.value }))}
              placeholder="e.g., Wedding Anniversary, Friendship Day"
              className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Check-In Every (Days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={form.checkInFrequencyDays}
                onChange={(e) =>
                  setForm((f) => ({ ...f, checkInFrequencyDays: e.target.value }))
                }
                placeholder="e.g., 14"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Next Check-In
              </label>
              <input
                type="date"
                value={form.nextCheckInDate}
                onChange={(e) => setForm((f) => ({ ...f, nextCheckInDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Last Check-In
              </label>
              <input
                type="date"
                value={form.lastCheckInDate}
                onChange={(e) => setForm((f) => ({ ...f, lastCheckInDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Favorites, sizes, coffee order, topics to ask about..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={form.showOnCalendar}
              onChange={() => setForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))}
              ariaLabel="Show birthdays, anniversaries, and check-ins on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show birthdays, anniversaries & check-ins on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Person'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
