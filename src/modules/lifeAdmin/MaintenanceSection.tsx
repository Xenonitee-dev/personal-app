import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { AssetCategory, AssetMaintenanceItem } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { formatMoney } from '../../storage/financeStore';
import { ASSET_CATEGORIES, daysBetweenDates } from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface MaintenanceSectionProps {
  onNavigateCalendar: () => void;
}

const EMPTY_FORM = {
  name: '',
  assetType: 'home' as AssetCategory,
  brandModel: '',
  purchaseDate: '',
  purchasePrice: '',
  warrantyExpiryDate: '',
  nextServiceDate: '',
  serviceIntervalMonths: '6',
  lastServicedDate: '',
  serviceNotes: '',
  showOnCalendar: true,
};

export function MaintenanceSection({ onNavigateCalendar }: MaintenanceSectionProps) {
  const {
    data,
    addMaintenanceItem,
    updateMaintenanceItem,
    markAssetServicedToday,
    deleteMaintenanceItem,
    restoreMaintenanceItem,
  } = useLifeStore();

  const today = getTodayKey();
  const currency = data.finance.currency;

  const [assetFilter, setAssetFilter] = useState<AssetCategory | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AssetMaintenanceItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletedItem, setDeletedItem] = useState<AssetMaintenanceItem | null>(null);
  const [serviceToast, setServiceToast] = useState<string | null>(null);

  const stats = useMemo(() => {
    let serviceDueSoon = 0;
    let activeWarranties = 0;
    for (const m of data.lifeAdmin.maintenance) {
      if (m.nextServiceDate && daysBetweenDates(today, m.nextServiceDate) <= 30) {
        serviceDueSoon += 1;
      }
      if (m.warrantyExpiryDate && daysBetweenDates(today, m.warrantyExpiryDate) >= 0) {
        activeWarranties += 1;
      }
    }
    return {
      total: data.lifeAdmin.maintenance.length,
      serviceDueSoon,
      activeWarranties,
    };
  }, [data.lifeAdmin.maintenance, today]);

  const filtered = useMemo(() => {
    return [...data.lifeAdmin.maintenance]
      .filter((m) => assetFilter === 'all' || m.assetType === assetFilter)
      .sort((a, b) => {
        if (a.nextServiceDate && b.nextServiceDate) {
          return a.nextServiceDate.localeCompare(b.nextServiceDate);
        }
        if (a.nextServiceDate) return -1;
        if (b.nextServiceDate) return 1;
        return a.name.localeCompare(b.name);
      });
  }, [data.lifeAdmin.maintenance, assetFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item: AssetMaintenanceItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      assetType: item.assetType,
      brandModel: item.brandModel,
      purchaseDate: item.purchaseDate,
      purchasePrice: item.purchasePrice !== null ? String(item.purchasePrice) : '',
      warrantyExpiryDate: item.warrantyExpiryDate,
      nextServiceDate: item.nextServiceDate,
      serviceIntervalMonths:
        item.serviceIntervalMonths !== null ? String(item.serviceIntervalMonths) : '',
      lastServicedDate: item.lastServicedDate,
      serviceNotes: item.serviceNotes,
      showOnCalendar: item.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      name: form.name,
      assetType: form.assetType,
      brandModel: form.brandModel,
      purchaseDate: form.purchaseDate,
      purchasePrice:
        form.purchasePrice.trim() === '' ? null : Math.max(0, Number(form.purchasePrice) || 0),
      warrantyExpiryDate: form.warrantyExpiryDate,
      nextServiceDate: form.nextServiceDate,
      serviceIntervalMonths:
        form.serviceIntervalMonths.trim() === ''
          ? null
          : Math.max(1, Math.round(Number(form.serviceIntervalMonths) || 1)),
      lastServicedDate: form.lastServicedDate,
      serviceNotes: form.serviceNotes,
      showOnCalendar: form.showOnCalendar,
    };
    if (editing) {
      updateMaintenanceItem(editing.id, payload);
    } else {
      addMaintenanceItem(payload);
    }
    setModalOpen(false);
  };

  const handleServicedToday = (item: AssetMaintenanceItem) => {
    markAssetServicedToday(item.id);
    setServiceToast(
      item.serviceIntervalMonths
        ? `Logged service for "${item.name}" and scheduled next service in ${item.serviceIntervalMonths} months.`
        : `Logged service for "${item.name}" today.`
    );
    window.setTimeout(() => setServiceToast(null), 4000);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Tracked Assets
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.total}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Home, vehicles, electronics & gear
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Service Due (30d)
          </p>
          <p
            className={`text-3xl tnum mt-1 ${
              stats.serviceDueSoon > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.serviceDueSoon}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Scheduled upkeep coming up
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Active Warranties
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {stats.activeWarranties}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Still covered under warranty
          </p>
        </div>
      </TextmodeFrame>

      {/* Feedback / Undo */}
      <AnimatePresence>
        {(deletedItem || serviceToast) && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-3"
          >
            <span className="text-base">
              {deletedItem ? `Deleted "${deletedItem.name}".` : serviceToast}
            </span>
            <div className="flex items-center gap-2">
              {deletedItem && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    restoreMaintenanceItem(deletedItem);
                    setDeletedItem(null);
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </Button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDeletedItem(null);
                  setServiceToast(null);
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
          index="03"
          title="Maintenance & Warranties"
          meta="Service dates and warranty expiries appear on your Calendar"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </Button>
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add asset</span>
              </Button>
            </div>
          }
        />

        {/* Asset Category Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={TAP_PRESS}
            transition={TRANSITION_FAST}
            onClick={() => setAssetFilter('all')}
            className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
              assetFilter === 'all'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            All ({data.lifeAdmin.maintenance.length})
          </motion.button>
          {ASSET_CATEGORIES.map((c) => {
            const active = assetFilter === c.id;
            return (
              <motion.button
                key={c.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setAssetFilter(c.id)}
                className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {c.label}
              </motion.button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
            <Wrench className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xl text-[var(--text-primary)]">No assets tracked in this category</p>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Log home appliances, car servicing schedules, laptops, and warranty end dates.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add asset</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {filtered.map((item) => {
              const typeLabel =
                ASSET_CATEGORIES.find((c) => c.id === item.assetType)?.label ?? item.assetType;
              const serviceDays = item.nextServiceDate
                ? daysBetweenDates(today, item.nextServiceDate)
                : null;
              const warrantyDays = item.warrantyExpiryDate
                ? daysBetweenDates(today, item.warrantyExpiryDate)
                : null;

              return (
                <motion.li
                  key={item.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  className="py-3.5 flex flex-col lg:flex-row lg:items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-base leading-none">
                      <span className="text-xl text-[var(--text-primary)]">{item.name}</span>
                      <span className="text-[var(--text-muted)]">· {typeLabel}</span>
                      {item.brandModel && (
                        <span className="text-[var(--text-secondary)]">· {item.brandModel}</span>
                      )}
                    </div>

                    <p className="text-base text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2 tnum">
                      {item.nextServiceDate ? (
                        <span
                          className={
                            serviceDays !== null && serviceDays <= 14
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-primary)]'
                          }
                        >
                          Next service: {formatShortDate(item.nextServiceDate)} (
                          {serviceDays === 0
                            ? 'today'
                            : serviceDays !== null && serviceDays < 0
                            ? `${Math.abs(serviceDays)}d overdue`
                            : `in ${serviceDays}d`}
                          )
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">No service scheduled</span>
                      )}
                      {item.serviceIntervalMonths && (
                        <span className="text-[var(--text-muted)]">
                          · Every {item.serviceIntervalMonths} mo
                        </span>
                      )}
                      {item.warrantyExpiryDate && (
                        <span
                          className={
                            warrantyDays !== null && warrantyDays < 0
                              ? 'text-[var(--text-muted)]'
                              : warrantyDays !== null && warrantyDays <= 45
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-secondary)]'
                          }
                        >
                          · Warranty:{' '}
                          {warrantyDays !== null && warrantyDays < 0
                            ? `Ended ${formatShortDate(item.warrantyExpiryDate)}`
                            : `Until ${formatShortDate(item.warrantyExpiryDate)} (${warrantyDays}d)`}
                        </span>
                      )}
                    </p>

                    <p className="text-sm text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 tnum">
                      {item.purchaseDate && (
                        <span>Purchased {formatShortDate(item.purchaseDate)}</span>
                      )}
                      {item.purchasePrice !== null && (
                        <span>· {formatMoney(item.purchasePrice, currency)}</span>
                      )}
                      {item.lastServicedDate && (
                        <span>· Last serviced {formatShortDate(item.lastServicedDate)}</span>
                      )}
                      {item.showOnCalendar && <span>· On Calendar</span>}
                    </p>

                    {item.serviceNotes && (
                      <p className="text-base text-[var(--text-muted)] leading-snug">
                        {item.serviceNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleServicedToday(item)}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Serviced Today</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        deleteMaintenanceItem(item.id);
                        setDeletedItem(item);
                      }}
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
        title={editing ? 'Edit Asset & Maintenance' : 'Add Home / Car / Belonging'}
        subtitle="Track servicing intervals and warranty coverage."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Asset Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g., Split-Type AC, Daily Car, MacBook Pro"
                className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                value={form.assetType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, assetType: e.target.value as AssetCategory }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {ASSET_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Brand & Model
              </label>
              <input
                type="text"
                value={form.brandModel}
                onChange={(e) => setForm((f) => ({ ...f, brandModel: e.target.value }))}
                placeholder="e.g., Daikin Inverter 1.5HP"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Purchase Price ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.purchasePrice}
                onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                placeholder="Optional"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                value={form.purchaseDate}
                onChange={(e) => setForm((f) => ({ ...f, purchaseDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Warranty Expiry Date
              </label>
              <input
                type="date"
                value={form.warrantyExpiryDate}
                onChange={(e) => setForm((f) => ({ ...f, warrantyExpiryDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Next Service Date
              </label>
              <input
                type="date"
                value={form.nextServiceDate}
                onChange={(e) => setForm((f) => ({ ...f, nextServiceDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Interval (Months)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={form.serviceIntervalMonths}
                onChange={(e) =>
                  setForm((f) => ({ ...f, serviceIntervalMonths: e.target.value }))
                }
                placeholder="e.g., 6"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Last Serviced
              </label>
              <input
                type="date"
                value={form.lastServicedDate}
                onChange={(e) => setForm((f) => ({ ...f, lastServicedDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Service Notes & Contact
            </label>
            <textarea
              rows={2}
              value={form.serviceNotes}
              onChange={(e) => setForm((f) => ({ ...f, serviceNotes: e.target.value }))}
              placeholder="Technician contact, oil grade, serial number, receipt info..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={form.showOnCalendar}
              onChange={() => setForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))}
              ariaLabel="Show service and warranty dates on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show service due date & warranty expiry on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Asset'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
