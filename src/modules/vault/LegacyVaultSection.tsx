import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Download,
  FileKey2,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { generateId, getTodayKey } from '../../storage/localStore';
import {
  LEGACY_CATEGORIES,
  createEmptyLegacyPayload,
  encryptLegacyPayload,
  setupLegacyVaultPassphrase,
  unlockLegacyVault,
} from '../../storage/personalizationStore';
import type {
  LegacyCategory,
  LegacyContact,
  LegacyEntry,
  LegacyVaultPayload,
} from '../../types/life';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { MOTION_EASE } from '../../design/motion';

export function LegacyVaultSection() {
  const { data, saveLegacyVaultState, resetLegacyVaultState } = useLifeStore();
  const vault = data.legacyVault;

  // Unlocked data and passphrase live strictly in React memory (never persisted in plaintext)
  const [unlockedPayload, setUnlockedPayload] = useState<LegacyVaultPayload | null>(null);
  const [sessionPassphrase, setSessionPassphrase] = useState<string>('');

  // First-run setup form
  const [setupPass, setSetupPass] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupHint, setSetupHint] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Unlock form
  const [unlockPass, setUnlockPass] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [confirmResetVault, setConfirmResetVault] = useState(false);

  // Unlocked state controls
  const [categoryFilter, setCategoryFilter] = useState<'all' | LegacyCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modals
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<LegacyContact | null>(null);
  const [cName, setCName] = useState('');
  const [cRelation, setCRelation] = useState('');
  const [cRole, setCRole] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cNotes, setCNotes] = useState('');

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<LegacyEntry | null>(null);
  const [eTitle, setETitle] = useState('');
  const [eCategory, setECategory] = useState<LegacyCategory>('emergency');
  const [eLocation, setELocation] = useState('');
  const [eDetails, setEDetails] = useState('');

  const [changePassModalOpen, setChangePassModalOpen] = useState(false);
  const [newPass, setNewPass] = useState('');
  const [newPassConfirm, setNewPassConfirm] = useState('');
  const [newPassHint, setNewPassHint] = useState('');
  const [changePassError, setChangePassError] = useState<string | null>(null);

  // Auto-lock on unmount to clear memory
  useEffect(() => {
    return () => {
      setUnlockedPayload(null);
      setSessionPassphrase('');
    };
  }, []);

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  const persistEncryptedPayload = async (nextPayload: LegacyVaultPayload, passphrase: string) => {
    if (!vault.saltB64 || !vault.verifierB64) return;
    setBusy(true);
    try {
      const updated = await encryptLegacyPayload(
        { ...nextPayload, updatedAt: new Date().toISOString() },
        passphrase,
        vault
      );
      saveLegacyVaultState(updated);
      setUnlockedPayload(nextPayload);
    } finally {
      setBusy(false);
    }
  };

  // --- SETUP ---
  const handleSetupVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    if (setupPass.trim().length < 4) {
      setSetupError('Choose a passphrase or PIN with at least 4 characters.');
      return;
    }
    if (setupPass !== setupConfirm) {
      setSetupError('Passphrases do not match.');
      return;
    }
    setBusy(true);
    try {
      const initialPayload = createEmptyLegacyPayload();
      const nextState = await setupLegacyVaultPassphrase(setupPass, setupHint, initialPayload);
      saveLegacyVaultState(nextState);
      setUnlockedPayload(initialPayload);
      setSessionPassphrase(setupPass);
      setMessageDraft(initialPayload.messageToTrustedPerson);
      setSetupPass('');
      setSetupConfirm('');
      setSetupHint('');
      flash('Legacy Vault encrypted and unlocked.');
    } catch {
      setSetupError('Could not initialize encrypted vault in this browser.');
    } finally {
      setBusy(false);
    }
  };

  // --- UNLOCK ---
  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    if (!unlockPass) {
      setUnlockError('Enter your passphrase to unlock.');
      return;
    }
    setBusy(true);
    try {
      const payload = await unlockLegacyVault(unlockPass, vault);
      if (!payload) {
        setUnlockError('Incorrect passphrase. Please try again.');
        return;
      }
      setUnlockedPayload(payload);
      setSessionPassphrase(unlockPass);
      setMessageDraft(payload.messageToTrustedPerson);
      setUnlockPass('');
    } catch {
      setUnlockError('Unable to decrypt vault with that passphrase.');
    } finally {
      setBusy(false);
    }
  };

  const handleLockVault = () => {
    setUnlockedPayload(null);
    setSessionPassphrase('');
    setUnlockPass('');
    setUnlockError(null);
  };

  // --- CONTACTS CRUD ---
  const openAddContact = () => {
    setEditingContact(null);
    setCName('');
    setCRelation('');
    setCRole('');
    setCPhone('');
    setCEmail('');
    setCNotes('');
    setContactModalOpen(true);
  };

  const openEditContact = (contact: LegacyContact) => {
    setEditingContact(contact);
    setCName(contact.name);
    setCRelation(contact.relation);
    setCRole(contact.role);
    setCPhone(contact.phone);
    setCEmail(contact.email);
    setCNotes(contact.notes);
    setContactModalOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockedPayload || !cName.trim()) return;
    const contact: LegacyContact = {
      id: editingContact?.id ?? generateId('lgc'),
      name: cName.trim(),
      relation: cRelation.trim(),
      role: cRole.trim(),
      phone: cPhone.trim(),
      email: cEmail.trim(),
      notes: cNotes.trim(),
    };
    const nextContacts = editingContact
      ? unlockedPayload.trustedContacts.map((c) => (c.id === contact.id ? contact : c))
      : [contact, ...unlockedPayload.trustedContacts];
    await persistEncryptedPayload(
      { ...unlockedPayload, trustedContacts: nextContacts },
      sessionPassphrase
    );
    setContactModalOpen(false);
    flash(editingContact ? 'Trusted contact updated.' : 'Trusted contact added.');
  };

  const handleDeleteContact = async (id: string) => {
    if (!unlockedPayload) return;
    await persistEncryptedPayload(
      {
        ...unlockedPayload,
        trustedContacts: unlockedPayload.trustedContacts.filter((c) => c.id !== id),
      },
      sessionPassphrase
    );
    flash('Trusted contact removed.');
  };

  // --- ENTRIES CRUD ---
  const openAddEntry = () => {
    setEditingEntry(null);
    setETitle('');
    setECategory('emergency');
    setELocation('');
    setEDetails('');
    setEntryModalOpen(true);
  };

  const openEditEntry = (entry: LegacyEntry) => {
    setEditingEntry(entry);
    setETitle(entry.title);
    setECategory(entry.category);
    setELocation(entry.location);
    setEDetails(entry.details);
    setEntryModalOpen(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockedPayload || !eTitle.trim()) return;
    const entry: LegacyEntry = {
      id: editingEntry?.id ?? generateId('lge'),
      category: eCategory,
      title: eTitle.trim(),
      location: eLocation.trim(),
      details: eDetails.trim(),
      updatedAt: getTodayKey(),
    };
    const nextEntries = editingEntry
      ? unlockedPayload.entries.map((item) => (item.id === entry.id ? entry : item))
      : [entry, ...unlockedPayload.entries];
    await persistEncryptedPayload(
      { ...unlockedPayload, entries: nextEntries },
      sessionPassphrase
    );
    setEntryModalOpen(false);
    flash(editingEntry ? 'Legacy record updated.' : 'Legacy record encrypted & saved.');
  };

  const handleDeleteEntry = async (id: string) => {
    if (!unlockedPayload) return;
    await persistEncryptedPayload(
      {
        ...unlockedPayload,
        entries: unlockedPayload.entries.filter((item) => item.id !== id),
      },
      sessionPassphrase
    );
    flash('Legacy record removed.');
  };

  // --- SAVE MESSAGE ---
  const handleSaveMessage = async () => {
    if (!unlockedPayload) return;
    await persistEncryptedPayload(
      { ...unlockedPayload, messageToTrustedPerson: messageDraft.trim() },
      sessionPassphrase
    );
    flash('Message to trusted person saved & encrypted.');
  };

  // --- CHANGE PASSPHRASE ---
  const handleChangePassphrase = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePassError(null);
    if (!unlockedPayload) return;
    if (newPass.trim().length < 4) {
      setChangePassError('New passphrase must be at least 4 characters.');
      return;
    }
    if (newPass !== newPassConfirm) {
      setChangePassError('Passphrases do not match.');
      return;
    }
    setBusy(true);
    try {
      const nextState = await setupLegacyVaultPassphrase(newPass, newPassHint, unlockedPayload);
      saveLegacyVaultState(nextState);
      setSessionPassphrase(newPass);
      setNewPass('');
      setNewPassConfirm('');
      setNewPassHint('');
      setChangePassModalOpen(false);
      flash('Vault passphrase updated and re-encrypted.');
    } catch {
      setChangePassError('Could not update passphrase.');
    } finally {
      setBusy(false);
    }
  };

  // --- DOWNLOAD EMERGENCY BRIEF (.TXT) ---
  const handleDownloadBrief = () => {
    if (!unlockedPayload) return;
    const lines: string[] = [
      'ANOINTED — TRUSTED PERSON EMERGENCY & LEGACY BRIEF',
      `Exported: ${getTodayKey()}`,
      '============================================================',
      '',
    ];
    if (unlockedPayload.messageToTrustedPerson) {
      lines.push('NOTE TO TRUSTED PERSON', '----------------------', unlockedPayload.messageToTrustedPerson, '');
    }
    lines.push('TRUSTED CONTACTS', '----------------');
    if (unlockedPayload.trustedContacts.length === 0) {
      lines.push('(None listed)');
    } else {
      unlockedPayload.trustedContacts.forEach((c) => {
        lines.push(`• ${c.name}${c.relation ? ` (${c.relation})` : ''}${c.role ? ` — ${c.role}` : ''}`);
        if (c.phone) lines.push(`  Phone: ${c.phone}`);
        if (c.email) lines.push(`  Email: ${c.email}`);
        if (c.notes) lines.push(`  Notes: ${c.notes}`);
      });
    }
    lines.push('', 'KEY INFORMATION RECORDS', '-----------------------');
    if (unlockedPayload.entries.length === 0) {
      lines.push('(None listed)');
    } else {
      unlockedPayload.entries.forEach((item) => {
        const catLabel =
          LEGACY_CATEGORIES.find((c) => c.id === item.category)?.label ?? item.category;
        lines.push(`[${catLabel}] ${item.title}`);
        if (item.location) lines.push(`  Location / Access: ${item.location}`);
        if (item.details) lines.push(`  Details: ${item.details}`);
        lines.push('');
      });
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `legacy-emergency-brief-${getTodayKey()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flash('Emergency brief downloaded (.txt).');
  };

  const filteredEntries = useMemo(() => {
    if (!unlockedPayload) return [];
    const q = searchQuery.trim().toLowerCase();
    return unlockedPayload.entries.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q)
      );
    });
  }, [unlockedPayload, categoryFilter, searchQuery]);

  // === STATE 1: FIRST-RUN PASSPHRASE SETUP ===
  if (!vault.isConfigured) {
    return (
      <TextmodeFrame className="p-5 sm:p-6 max-w-xl mx-auto space-y-5">
        <div className="flex items-start gap-3">
          <Shield className="w-6 h-6 text-[var(--accent)] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-2xl leading-none text-[var(--text-primary)]">
              Set Up Protected Legacy Vault
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">
              Store critical emergency contacts, legal &amp; estate locations, medical wishes, and
              account access notes for a trusted person. All records are encrypted locally with your
              passphrase before saving.
            </p>
          </div>
        </div>

        <form onSubmit={handleSetupVault} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="vault-setup-pass" className="block text-base text-[var(--text-secondary)]">
              Create vault passphrase or PIN
            </label>
            <input
              id="vault-setup-pass"
              type="password"
              required
              minLength={4}
              autoComplete="new-password"
              value={setupPass}
              onChange={(e) => setSetupPass(e.target.value)}
              placeholder="At least 4 characters"
              className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="vault-setup-confirm"
              className="block text-base text-[var(--text-secondary)]"
            >
              Confirm passphrase
            </label>
            <input
              id="vault-setup-confirm"
              type="password"
              required
              minLength={4}
              autoComplete="new-password"
              value={setupConfirm}
              onChange={(e) => setSetupConfirm(e.target.value)}
              placeholder="Re-enter passphrase"
              className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="vault-setup-hint" className="block text-base text-[var(--text-secondary)]">
              Passphrase hint (optional)
            </label>
            <input
              id="vault-setup-hint"
              type="text"
              maxLength={80}
              value={setupHint}
              onChange={(e) => setSetupHint(e.target.value)}
              placeholder="A reminder only you or your trusted person would recognize"
              className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>

          {setupError && (
            <p className="text-sm text-[var(--accent)] font-medium" role="alert">
              {setupError}
            </p>
          )}

          <Button type="submit" variant="accent" size="md" disabled={busy} className="w-full">
            <Lock className="w-4 h-4" />
            <span>{busy ? 'Encrypting vault...' : 'Create encrypted Legacy Vault'}</span>
          </Button>
        </form>
      </TextmodeFrame>
    );
  }

  // === STATE 2: LOCKED VAULT ===
  if (!unlockedPayload) {
    return (
      <TextmodeFrame className="p-5 sm:p-6 max-w-xl mx-auto space-y-5">
        <div className="flex items-start gap-3">
          <Lock className="w-6 h-6 text-[var(--accent)] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-2xl leading-none text-[var(--text-primary)]">
              Legacy Vault is Locked
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1.5">
              Enter your vault passphrase to decrypt and view your trusted-person information.
            </p>
            {vault.hint && (
              <p className="text-xs font-code text-[var(--text-secondary)] mt-2 px-2.5 py-1 border border-[var(--border-rule)] bg-[var(--bg-subtle)] inline-block">
                Hint: {vault.hint}
              </p>
            )}
          </div>
        </div>

        <form onSubmit={handleUnlockVault} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="vault-unlock-pass" className="block text-base text-[var(--text-secondary)]">
              Passphrase
            </label>
            <input
              id="vault-unlock-pass"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              value={unlockPass}
              onChange={(e) => setUnlockPass(e.target.value)}
              placeholder="Enter passphrase to unlock..."
              className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>

          {unlockError && (
            <p className="text-sm text-[var(--accent)]" role="alert">
              {unlockError}
            </p>
          )}

          <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full">
            <Unlock className="w-4 h-4" />
            <span>{busy ? 'Decrypting...' : 'Unlock Legacy Vault'}</span>
          </Button>
        </form>

        <div className="pt-4 border-t border-[var(--border-hairline)]">
          {confirmResetVault ? (
            <div className="p-3 border border-[var(--accent)] bg-[var(--bg-subtle)] space-y-2">
              <p className="text-sm text-[var(--text-primary)] inline-flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>
                  Resetting permanently erases all encrypted records in the Legacy Vault so you can
                  create a new passphrase.
                </span>
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    resetLegacyVaultState();
                    setConfirmResetVault(false);
                    setUnlockPass('');
                    setUnlockError(null);
                  }}
                >
                  Confirm permanent reset
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmResetVault(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetVault(true)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] underline cursor-pointer"
            >
              Forgot passphrase? Reset vault
            </button>
          )}
        </div>
      </TextmodeFrame>
    );
  }

  // === STATE 3: UNLOCKED VAULT (IN MEMORY ONLY) ===
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: MOTION_EASE }}
      className="space-y-6"
    >
      {/* Unlocked Security Bar */}
      <TextmodeFrame className="p-4 border-[var(--accent)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Unlock className="w-5 h-5 text-[var(--accent)] shrink-0" />
          <div>
            <p className="text-lg leading-none text-[var(--text-primary)]">
              Legacy Vault Unlocked
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Encrypted locally at rest · Auto-locks when you leave or click Lock
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleDownloadBrief}>
            <Download className="w-3.5 h-3.5" />
            <span>Export brief (.txt)</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setNewPass('');
              setNewPassConfirm('');
              setNewPassHint(vault.hint);
              setChangePassError(null);
              setChangePassModalOpen(true);
            }}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Change passphrase</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleLockVault}>
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Vault</span>
          </Button>
        </div>
      </TextmodeFrame>

      {feedback && (
        <div className="px-3.5 py-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm text-[var(--accent)]">
          {feedback}
        </div>
      )}

      {/* 01. MESSAGE TO TRUSTED PERSON */}
      <TextmodeFrame className="p-5 space-y-3">
        <SectionHeader
          index="01"
          title="Message to Trusted Person"
          meta="First-read orientation note if someone ever needs to step in for you"
        />
        <textarea
          rows={3}
          value={messageDraft}
          onChange={(e) => setMessageDraft(e.target.value)}
          placeholder="Start here: explain where physical binders/keys are kept, who to call first, and anything comforting you want them to know..."
          className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
        />
        <div className="flex justify-end">
          <Button variant="primary" size="sm" disabled={busy} onClick={handleSaveMessage}>
            Save &amp; encrypt note
          </Button>
        </div>
      </TextmodeFrame>

      {/* 02. TRUSTED CONTACTS */}
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="02"
          title="Trusted Contacts"
          meta={`${unlockedPayload.trustedContacts.length} designated`}
          action={
            <Button variant="primary" size="sm" onClick={openAddContact}>
              <Plus className="w-3.5 h-3.5" />
              <span>Add contact</span>
            </Button>
          }
        />

        {unlockedPayload.trustedContacts.length === 0 ? (
          <p className="text-base text-[var(--text-muted)] py-2">
            Add your emergency contact, executor, spouse, sibling, or trusted friend.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unlockedPayload.trustedContacts.map((contact) => (
              <div
                key={contact.id}
                className="p-3.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xl leading-none text-[var(--text-primary)] inline-flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span className="truncate">{contact.name}</span>
                      </p>
                      <p className="text-sm text-[var(--text-muted)] mt-1">
                        {[contact.relation, contact.role].filter(Boolean).join(' · ') || 'Trusted person'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditContact(contact)}
                        aria-label={`Edit ${contact.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteContact(contact.id)}
                        aria-label={`Delete ${contact.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  {(contact.phone || contact.email) && (
                    <p className="text-sm text-[var(--text-secondary)] mt-2 tnum">
                      {[contact.phone, contact.email].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {contact.notes && (
                    <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-snug">
                      {contact.notes}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </TextmodeFrame>

      {/* 03. KEY INFORMATION RECORDS */}
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="03"
          title="Key Information Records"
          meta={`${unlockedPayload.entries.length} encrypted records`}
          action={
            <Button variant="accent" size="sm" onClick={openAddEntry}>
              <Plus className="w-3.5 h-3.5" />
              <span>Add record</span>
            </Button>
          }
        />

        {/* Category Filter + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center overflow-x-auto border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] max-w-full bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[34px] px-3 text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              All
            </button>
            {LEGACY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`min-h-[34px] px-3 text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search records..."
              className="w-full min-h-[34px] pl-8 pr-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
            <p className="text-base text-[var(--text-secondary)]">
              {unlockedPayload.entries.length === 0
                ? 'No key information records stored yet.'
                : 'No records match your filter.'}
            </p>
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={openAddEntry}>
                <FileKey2 className="w-4 h-4" />
                <span>Add first record</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredEntries.map((entry) => {
              const catLabel =
                LEGACY_CATEGORIES.find((c) => c.id === entry.category)?.label ?? entry.category;
              return (
                <div
                  key={entry.id}
                  className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-code uppercase text-[var(--accent)]">
                        {catLabel}
                      </span>
                      <h4 className="text-xl leading-tight text-[var(--text-primary)] mt-0.5">
                        {entry.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditEntry(entry)}
                        aria-label={`Edit ${entry.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteEntry(entry.id)}
                        aria-label={`Delete ${entry.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  {entry.location && (
                    <p className="text-sm text-[var(--text-secondary)]">
                      <span className="text-[var(--text-muted)]">Location / Access: </span>
                      {entry.location}
                    </p>
                  )}
                  {entry.details && (
                    <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed border-t border-[var(--border-hairline)] pt-2">
                      {entry.details}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </TextmodeFrame>

      {/* CONTACT MODAL */}
      <Modal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        title={editingContact ? 'Edit trusted contact' : 'Add trusted contact'}
      >
        <form onSubmit={handleSaveContact} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="lgc-name" className="block text-sm text-[var(--text-secondary)]">
                Full name
              </label>
              <input
                id="lgc-name"
                type="text"
                required
                autoFocus
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="lgc-rel" className="block text-sm text-[var(--text-secondary)]">
                Relationship
              </label>
              <input
                id="lgc-rel"
                type="text"
                value={cRelation}
                onChange={(e) => setCRelation(e.target.value)}
                placeholder="Spouse, Sibling, Attorney..."
                className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="lgc-role" className="block text-sm text-[var(--text-secondary)]">
              Role
            </label>
            <input
              id="lgc-role"
              type="text"
              value={cRole}
              onChange={(e) => setCRole(e.target.value)}
              placeholder="Emergency Contact, Executor, Healthcare Proxy..."
              className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="lgc-phone" className="block text-sm text-[var(--text-secondary)]">
                Phone
              </label>
              <input
                id="lgc-phone"
                type="tel"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="lgc-email" className="block text-sm text-[var(--text-secondary)]">
                Email
              </label>
              <input
                id="lgc-email"
                type="email"
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="lgc-notes" className="block text-sm text-[var(--text-secondary)]">
              Notes
            </label>
            <textarea
              id="lgc-notes"
              rows={2}
              value={cNotes}
              onChange={(e) => setCNotes(e.target.value)}
              placeholder="What they know or have keys/copies for..."
              className="w-full p-2.5 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setContactModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={busy || !cName.trim()}>
              Save contact
            </Button>
          </div>
        </form>
      </Modal>

      {/* RECORD MODAL */}
      <Modal
        open={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title={editingEntry ? 'Edit legacy record' : 'Add legacy record'}
        subtitle="Encrypted locally before saving."
      >
        <form onSubmit={handleSaveEntry} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="lge-title" className="block text-sm text-[var(--text-secondary)]">
              Title
            </label>
            <input
              id="lge-title"
              type="text"
              required
              autoFocus
              value={eTitle}
              onChange={(e) => setETitle(e.target.value)}
              placeholder="e.g., Password Manager Emergency Kit, Will & Trust Folder"
              className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="lge-cat" className="block text-sm text-[var(--text-secondary)]">
              Category
            </label>
            <select
              id="lge-cat"
              value={eCategory}
              onChange={(e) => setECategory(e.target.value as LegacyCategory)}
              className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            >
              {LEGACY_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="lge-loc" className="block text-sm text-[var(--text-secondary)]">
              Where it is kept / how to access
            </label>
            <input
              id="lge-loc"
              type="text"
              value={eLocation}
              onChange={(e) => setELocation(e.target.value)}
              placeholder="e.g., Fireproof safe top shelf, 1Password Recovery Sheet"
              className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="lge-details" className="block text-sm text-[var(--text-secondary)]">
              Important instructions &amp; details
            </label>
            <textarea
              id="lge-details"
              rows={4}
              value={eDetails}
              onChange={(e) => setEDetails(e.target.value)}
              placeholder="Policy numbers, institutions, steps to follow, or wishes..."
              className="w-full p-2.5 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setEntryModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" size="md" disabled={busy || !eTitle.trim()}>
              Encrypt &amp; save
            </Button>
          </div>
        </form>
      </Modal>

      {/* CHANGE PASSPHRASE MODAL */}
      <Modal
        open={changePassModalOpen}
        onClose={() => setChangePassModalOpen(false)}
        title="Change vault passphrase"
        subtitle="Your records will be immediately re-encrypted with the new passphrase."
      >
        <form onSubmit={handleChangePassphrase} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="vault-new-pass" className="block text-sm text-[var(--text-secondary)]">
              New passphrase
            </label>
            <input
              id="vault-new-pass"
              type="password"
              required
              minLength={4}
              autoComplete="new-password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full min-h-[40px] px-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="vault-new-confirm"
              className="block text-sm text-[var(--text-secondary)]"
            >
              Confirm new passphrase
            </label>
            <input
              id="vault-new-confirm"
              type="password"
              required
              minLength={4}
              autoComplete="new-password"
              value={newPassConfirm}
              onChange={(e) => setNewPassConfirm(e.target.value)}
              className="w-full min-h-[40px] px-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="vault-new-hint" className="block text-sm text-[var(--text-secondary)]">
              Hint (optional)
            </label>
            <input
              id="vault-new-hint"
              type="text"
              maxLength={80}
              value={newPassHint}
              onChange={(e) => setNewPassHint(e.target.value)}
              className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-base text-[var(--text-primary)]"
            />
          </div>
          {changePassError && (
            <p className="text-sm text-[var(--accent)]" role="alert">
              {changePassError}
            </p>
          )}
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setChangePassModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={busy}>
              Update passphrase
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
