import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Calendar,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { DocumentCategory, ImportantDocumentItem } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { DOCUMENT_CATEGORIES, daysBetweenDates } from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface DocumentsSectionProps {
  onNavigateCalendar: () => void;
}

type DocFilter = DocumentCategory | 'all' | 'expiring';

const EMPTY_FORM = {
  title: '',
  category: 'Identity' as DocumentCategory,
  documentNumber: '',
  issuer: '',
  issueDate: '',
  expiryDate: '',
  reminderDaysBefore: 60,
  location: '',
  notes: '',
  showOnCalendar: true,
};

export function DocumentsSection({ onNavigateCalendar }: DocumentsSectionProps) {
  const {
    data,
    addDocumentItem,
    updateDocumentItem,
    deleteDocumentItem,
    restoreDocumentItem,
  } = useLifeStore();

  const today = getTodayKey();
  const [filter, setFilter] = useState<DocFilter>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ImportantDocumentItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletedDoc, setDeletedDoc] = useState<ImportantDocumentItem | null>(null);

  const stats = useMemo(() => {
    let expired = 0;
    let expiringSoon = 0;
    for (const d of data.lifeAdmin.documents) {
      if (!d.expiryDate) continue;
      const diff = daysBetweenDates(today, d.expiryDate);
      if (diff < 0) expired += 1;
      else if (diff <= Math.max(90, d.reminderDaysBefore)) expiringSoon += 1;
    }
    return { total: data.lifeAdmin.documents.length, expired, expiringSoon };
  }, [data.lifeAdmin.documents, today]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.lifeAdmin.documents]
      .filter((doc) => {
        if (filter === 'expiring') {
          if (!doc.expiryDate) return false;
          const diff = daysBetweenDates(today, doc.expiryDate);
          if (diff > Math.max(90, doc.reminderDaysBefore)) return false;
        } else if (filter !== 'all' && doc.category !== filter) {
          return false;
        }
        if (!q) return true;
        return (
          doc.title.toLowerCase().includes(q) ||
          doc.documentNumber.toLowerCase().includes(q) ||
          doc.issuer.toLowerCase().includes(q) ||
          doc.location.toLowerCase().includes(q) ||
          doc.notes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.expiryDate && b.expiryDate) return a.expiryDate.localeCompare(b.expiryDate);
        if (a.expiryDate) return -1;
        if (b.expiryDate) return 1;
        return a.title.localeCompare(b.title);
      });
  }, [data.lifeAdmin.documents, filter, query, today]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (doc: ImportantDocumentItem) => {
    setEditing(doc);
    setForm({
      title: doc.title,
      category: doc.category,
      documentNumber: doc.documentNumber,
      issuer: doc.issuer,
      issueDate: doc.issueDate,
      expiryDate: doc.expiryDate,
      reminderDaysBefore: doc.reminderDaysBefore,
      location: doc.location,
      notes: doc.notes,
      showOnCalendar: doc.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editing) {
      updateDocumentItem(editing.id, form);
    } else {
      addDocumentItem(form);
    }
    setModalOpen(false);
  };

  const handleDelete = (doc: ImportantDocumentItem) => {
    deleteDocumentItem(doc.id);
    setDeletedDoc(doc);
  };

  const handleUndo = () => {
    if (!deletedDoc) return;
    restoreDocumentItem(deletedDoc);
    setDeletedDoc(null);
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Documents Vault
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.total}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            IDs, legal, travel & property records
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Expiring Soon
          </p>
          <p
            className={`text-3xl tnum mt-1 ${
              stats.expiringSoon > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.expiringSoon}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Within renewal window or 90 days
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Expired
          </p>
          <p
            className={`text-3xl tnum mt-1 ${
              stats.expired > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.expired}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Requires immediate renewal
          </p>
        </div>
      </TextmodeFrame>

      {/* Undo Banner */}
      <AnimatePresence>
        {deletedDoc && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-3"
          >
            <span className="text-base">Deleted "{deletedDoc.title}".</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleUndo}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </Button>
              <button
                type="button"
                onClick={() => setDeletedDoc(null)}
                className="text-sm underline cursor-pointer px-1"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main List Frame */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="01"
          title="Important Documents"
          meta="Expiry dates & renewal reminders sync automatically to Calendar"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </Button>
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add document</span>
              </Button>
            </div>
          }
        />

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'expiring', ...DOCUMENT_CATEGORIES] as DocFilter[]).map((cat) => {
              const active = filter === cat;
              const label =
                cat === 'all' ? 'All' : cat === 'expiring' ? 'Needs Attention' : cat;
              return (
                <motion.button
                  key={cat}
                  type="button"
                  whileTap={TAP_PRESS}
                  transition={TRANSITION_FAST}
                  onClick={() => setFilter(cat)}
                  className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {label}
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
              placeholder="Search title, issuer, location..."
              aria-label="Search documents"
              className="w-full min-h-[38px] pl-9 pr-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>
        </div>

        {/* Document Rows */}
        {filtered.length === 0 ? (
          <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
            <FileText className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xl text-[var(--text-primary)]">No documents match this view</p>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Track passports, licenses, contracts, titles, and certificates with expiry reminders.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add your first document</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {filtered.map((doc) => {
              const daysLeft = doc.expiryDate
                ? daysBetweenDates(today, doc.expiryDate)
                : null;
              const isExpired = daysLeft !== null && daysLeft < 0;
              const isSoon =
                daysLeft !== null &&
                daysLeft >= 0 &&
                daysLeft <= Math.max(60, doc.reminderDaysBefore);

              let statusText = 'No expiry';
              if (isExpired && daysLeft !== null) {
                statusText = `Expired ${Math.abs(daysLeft)}d ago`;
              } else if (daysLeft === 0) {
                statusText = 'Expires today';
              } else if (daysLeft !== null) {
                statusText = `Expires in ${daysLeft}d (${formatShortDate(doc.expiryDate)})`;
              }

              return (
                <motion.li
                  key={doc.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-base leading-none">
                      <span className="text-[var(--text-primary)] text-xl">{doc.title}</span>
                      <span className="text-[var(--text-muted)]">· {doc.category}</span>
                      <span
                        className={`tnum inline-flex items-center gap-1 ${
                          isExpired || isSoon
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {(isExpired || isSoon) && <AlertTriangle className="w-3.5 h-3.5" />}
                        <span>· {statusText}</span>
                      </span>
                    </div>

                    <p className="text-base text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2">
                      {doc.documentNumber && (
                        <span className="tnum">Ref: {doc.documentNumber}</span>
                      )}
                      {doc.issuer && <span>· Issuer: {doc.issuer}</span>}
                      {doc.location && <span>· Stored: {doc.location}</span>}
                      {doc.expiryDate && doc.reminderDaysBefore > 0 && (
                        <span className="text-[var(--text-muted)] tnum">
                          · Remind {doc.reminderDaysBefore}d prior
                        </span>
                      )}
                      {doc.showOnCalendar && doc.expiryDate && (
                        <span className="text-[var(--text-muted)]">· On Calendar</span>
                      )}
                    </p>

                    {doc.notes && (
                      <p className="text-base text-[var(--text-muted)] leading-snug">
                        {doc.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(doc)}
                      aria-label={`Edit ${doc.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(doc)}
                      aria-label={`Delete ${doc.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </TextmodeFrame>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Document' : 'Add Important Document'}
        subtitle="Track renewal windows and keep storage locations handy."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Document Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Passport, Driver's License, Lease Contract"
              className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value as DocumentCategory }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Document / Ref Number
              </label>
              <input
                type="text"
                value={form.documentNumber}
                onChange={(e) => setForm((f) => ({ ...f, documentNumber: e.target.value }))}
                placeholder="e.g., P-8421-XXXX"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Issuer / Agency
              </label>
              <input
                type="text"
                value={form.issuer}
                onChange={(e) => setForm((f) => ({ ...f, issuer: e.target.value }))}
                placeholder="e.g., DFA, LTO, City Hall"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Storage Location
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g., Fireproof folder + Cloud scan"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Issue Date
              </label>
              <input
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm((f) => ({ ...f, issueDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Remind Days Before
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={form.reminderDaysBefore}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    reminderDaysBefore: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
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
              placeholder="Renewal steps, appointment notes, backup copies..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={form.showOnCalendar}
              onChange={() => setForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))}
              ariaLabel="Show expiry and renewal reminder on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show expiry date & pre-expiry reminder on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Document'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
