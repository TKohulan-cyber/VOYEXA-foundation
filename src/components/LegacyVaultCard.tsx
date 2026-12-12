import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Clock,
  FileText,
  Heading2,
  KeyRound,
  List,
  Lock,
  Quote,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  buildFutureYearDateKey,
  createEncryptedLegacyEntry,
  decryptLegacyEntry,
  getLegacyLockCountdownLabel,
  getTodayIsoDateKey,
  isLegacyEntryTimeLocked,
  LEGACY_VAULT_SIGNATURE_NOTE,
  LegacyEntryDecryptedPayload,
} from '../lib/legacyVault';
import { sanitizeImageFile } from '../lib/mediaSanitizer';
import { LegacyVaultEntry } from '../types/voyexa';

interface LegacyVaultCardProps {
  entries: LegacyVaultEntry[];
  onAddEntry: (entry: LegacyVaultEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onToast: (message: string) => void;
}

/**
 * Safely renders structured plain-text formatting lines (## headings, > quotes, - bullets, --- dividers)
 * using escaped React elements only — zero raw HTML injection.
 */
function renderSafeRichText(body: string): React.ReactNode {
  const lines = body.split(/\r?\n/);
  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }
        if (trimmed === '---') {
          return <hr key={idx} className="my-2 border-slate-200 dark:border-[#1E3A63]" />;
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h5
              key={idx}
              className="pt-1 font-display text-base font-bold text-[#0B1F3B] dark:text-[#00D4FF]"
            >
              {trimmed.slice(3)}
            </h5>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/8 px-3.5 py-2 italic text-[#0B1F3B] dark:border-[#00D4FF]/30 dark:bg-[#00D4FF]/10 dark:text-slate-100"
            >
              {trimmed.slice(2)}
            </blockquote>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00D4FF]" />
              <span>{trimmed.slice(2)}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {rawLine}
          </p>
        );
      })}
    </div>
  );
}

export const LegacyVaultCard: React.FC<LegacyVaultCardProps> = ({
  entries,
  onAddEntry,
  onDeleteEntry,
  onToast,
}) => {
  const todayKey = useMemo(() => getTodayIsoDateKey(), []);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [passphrase, setPassphrase] = useState('');
  const [title, setTitle] = useState('');
  const [entryDate, setEntryDate] = useState(todayKey);
  const [body, setBody] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [enableLegacyLock, setEnableLegacyLock] = useState(false);
  const [unlockDate, setUnlockDate] = useState(() => buildFutureYearDateKey(5));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [decryptedEntries, setDecryptedEntries] = useState<
    Record<string, LegacyEntryDecryptedPayload>
  >({});

  const sortedEntries = useMemo(
    () =>
      [...entries].sort((a, b) => {
        if (b.entryDate !== a.entryDate) return b.entryDate.localeCompare(a.entryDate);
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [entries]
  );

  const timeLockedCount = useMemo(
    () => entries.filter((e) => isLegacyEntryTimeLocked(e, todayKey)).length,
    [entries, todayKey]
  );

  const insertFormatSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const before = body.slice(0, start);
    const after = body.slice(end);
    const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
    const insertion = `${needsLeadingNewline ? '\n' : ''}${snippet}`;
    const nextValue = `${before}${insertion}${after}`;
    setBody(nextValue);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorPos = before.length + insertion.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const sanitized = await sanitizeImageFile(file);
      setPhotoDataUrl(sanitized);
      onToast('Photo EXIF & GPS metadata stripped and staged for AES-GCM-256 encryption.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sanitize image.');
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const created = await createEncryptedLegacyEntry({
        title,
        entryDate,
        body,
        photoDataUrl,
        unlockDate: enableLegacyLock ? unlockDate : undefined,
        passphrase,
        todayDateKey: todayKey,
      });
      onAddEntry(created);
      setTitle('');
      setBody('');
      setPhotoDataUrl(undefined);
      setEnableLegacyLock(false);
      onToast(
        created.unlockDate
          ? `Legacy Time Capsule sealed with AES-GCM-256 until ${created.unlockDate}.`
          : 'Legacy memory encrypted with AES-GCM-256 and stored privately offline.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to seal legacy entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDecrypt = async (entry: LegacyVaultEntry) => {
    setErrorMsg(null);
    if (isLegacyEntryTimeLocked(entry, todayKey)) {
      setErrorMsg(
        `Legacy Lock active: this Time Capsule remains sealed until ${entry.unlockDate}.`
      );
      return;
    }
    if (!passphrase || passphrase.length < 4) {
      setErrorMsg('Enter your Legacy Vault passphrase above to unlock this entry.');
      return;
    }
    try {
      const payload = await decryptLegacyEntry(entry, passphrase, todayKey);
      setDecryptedEntries((prev) => ({ ...prev, [entry.id]: payload }));
      onToast(`Unlocked "${entry.title}" in memory.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Incorrect passphrase — AES-GCM-256 decryption failed.'
      );
    }
  };

  const handleLockEntry = (entryId: string) => {
    setDecryptedEntries((prev) => {
      const next = { ...prev };
      delete next[entryId];
      return next;
    });
  };

  return (
    <section className="voyexa-royal-card rounded-2xl border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#112A4D]/85">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-md dark:bg-[#00D4FF]/15">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
              AES-GCM-256 · Zero Plaintext · Generational Archive
            </p>
            <h3 className="mt-0.5 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Travel Legacy Vault
            </h3>
            <p className="mt-1 text-xs italic text-slate-600 dark:text-slate-300">
              {LEGACY_VAULT_SIGNATURE_NOTE}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-3 py-2 text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-[#F5F7FA]">
            <span className="font-bold text-[#0284C7] dark:text-[#00D4FF]">{entries.length}</span>{' '}
            {entries.length === 1 ? 'Entry' : 'Entries'}
          </div>
          {timeLockedCount > 0 && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-50/80 px-3 py-2 text-amber-800 dark:bg-amber-950/35 dark:text-amber-300">
              <span className="font-bold">{timeLockedCount}</span> Sealed
            </div>
          )}
        </div>
      </div>

      {/* Vault Passphrase Bar */}
      <div className="mt-5 rounded-xl border border-[#00D4FF]/30 bg-[#F5F7FA]/90 p-4 dark:border-[#00D4FF]/25 dark:bg-[#0B1F3B]/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <KeyRound className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
            <span>Local Encryption Passphrase (never leaves your device)</span>
          </div>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            PBKDF2-SHA256 · 150k rounds
          </span>
        </div>
        <input
          type="password"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          placeholder="Enter passphrase to encrypt new letters or unlock timeline entries"
          aria-label="Legacy Vault encryption passphrase"
          className="mt-2.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3B] placeholder:text-slate-400 focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
        />
      </div>

      {errorMsg && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Dismiss error"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-rose-500 hover:bg-rose-100 active:scale-95 dark:hover:bg-rose-900/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Composer + Timeline Split Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Composer */}
        <form
          onSubmit={handleCreateEntry}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/65 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            <h4 className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Compose Generational Memory
            </h4>
          </div>

          <div>
            <label
              htmlFor="legacy-entry-title"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Legacy Entry Title
            </label>
            <input
              id="legacy-entry-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A Letter to My Future Grandchildren"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
            />
          </div>

          <div>
            <label
              htmlFor="legacy-entry-date"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Memory Date
            </label>
            <input
              id="legacy-entry-date"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="legacy-entry-body"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Letter &amp; Reflections (Encrypted)
              </label>
              <span className="font-mono text-[10px] tabular-nums text-slate-400">
                {body.length} / 20,000
              </span>
            </div>

            {/* Safe Rich Formatting Toolbar */}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => insertFormatSnippet('## Chapter Title')}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200"
              >
                <Heading2 className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                Heading
              </button>
              <button
                type="button"
                onClick={() => insertFormatSnippet('> A memory worth keeping forever...')}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200"
              >
                <Quote className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                Quote
              </button>
              <button
                type="button"
                onClick={() => insertFormatSnippet('- Moment to remember: ')}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200"
              >
                <List className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                Bullet
              </button>
            </div>

            <textarea
              ref={textareaRef}
              id="legacy-entry-body"
              rows={5}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the story of where you stood, who you met, and what you want future generations to feel..."
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
            />
          </div>

          {/* Optional EXIF-Stripped Photo */}
          <div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            {photoDataUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-[#00D4FF]/40 bg-[#0B1F3B]">
                <img
                  src={photoDataUrl}
                  alt="Sanitized legacy memory preview"
                  className="h-36 w-full object-cover"
                />
                <div className="flex items-center justify-between bg-[#0B1F3B]/90 px-3 py-2 text-[11px] text-[#00D4FF]">
                  <span>EXIF &amp; GPS Stripped · Ready to Encrypt</span>
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(undefined)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 active:scale-95"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/80 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-[#00D4FF] hover:text-[#0B1F3B] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D]/70 dark:text-slate-300 dark:hover:text-[#00D4FF]"
              >
                <Camera className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                Attach Optional Photo (EXIF-Stripped &amp; Encrypted)
              </button>
            )}
          </div>

          {/* Legacy Lock (Time Capsule) */}
          <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3.5 dark:border-[#1E3A63] dark:bg-[#112A4D]/80">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-amber-500" />
                <div>
                  <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Legacy Lock (Time Capsule)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Seal this letter so it cannot be unlocked until a future year.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={enableLegacyLock}
                onChange={(e) => setEnableLegacyLock(e.target.checked)}
                className="h-5 w-5 accent-[#00D4FF]"
              />
            </label>

            {enableLegacyLock && (
              <div className="mt-3 space-y-2.5 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
                <div className="flex flex-wrap gap-1.5">
                  {[1, 5, 10, 20].map((years) => (
                    <button
                      key={years}
                      type="button"
                      onClick={() => setUnlockDate(buildFutureYearDateKey(years))}
                      className="min-h-[44px] rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-[#0B1F3B] transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                    >
                      +{years} Yr{years === 1 ? '' : 's'}
                    </button>
                  ))}
                </div>
                <div>
                  <label
                    htmlFor="legacy-unlock-date"
                    className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Unlock Date
                  </label>
                  <input
                    id="legacy-unlock-date"
                    type="date"
                    min={buildFutureYearDateKey(0)}
                    value={unlockDate}
                    onChange={(e) => setUnlockDate(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="voyexa-tap inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
          >
            <ShieldCheck className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
            {saving
              ? 'Encrypting with AES-GCM-256...'
              : enableLegacyLock
              ? 'Seal Legacy Time Capsule'
              : 'Encrypt & Save to Legacy Vault'}
          </button>
        </form>

        {/* Glassmorphic Timeline */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Generational Memory Timeline
            </h4>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Stored locally in IndexedDB · $0.00
            </span>
          </div>

          {sortedEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300/90 bg-[#F5F7FA]/70 p-8 text-center dark:border-[#1E3A63] dark:bg-[#0B1F3B]/45">
              <FileText className="mx-auto h-8 w-8 text-[#0284C7] dark:text-[#00D4FF]" />
              <p className="mt-3 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Your Legacy Timeline is Ready
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Write a letter to your future self or loved ones, attach an EXIF-stripped photo, and
                optionally seal it with a multi-year Legacy Lock.
              </p>
            </div>
          ) : (
            <div className="relative space-y-4 pl-6">
              <div
                aria-hidden="true"
                className="absolute bottom-3 left-2.5 top-3 w-0.5 bg-gradient-to-b from-[#00D4FF] via-[#0284C7]/40 to-transparent"
              />

              {sortedEntries.map((entry) => {
                const timeLocked = isLegacyEntryTimeLocked(entry, todayKey);
                const decrypted = decryptedEntries[entry.id];

                return (
                  <article
                    key={entry.id}
                    className="relative rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-sm backdrop-blur-md transition dark:border-[#1E3A63] dark:bg-[#0E2444]/85"
                  >
                    {/* Timeline Node Dot */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] top-6 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#0B1F3B] ${
                        timeLocked
                          ? 'bg-amber-400'
                          : decrypted
                          ? 'bg-emerald-400'
                          : 'bg-[#00D4FF]'
                      }`}
                    />

                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                            <Calendar className="h-3.5 w-3.5" />
                            {entry.entryDate}
                          </span>
                          <span>·</span>
                          <span>AES-GCM-256</span>
                          {entry.hasPhoto && (
                            <>
                              <span>·</span>
                              <span>Protected Photo</span>
                            </>
                          )}
                        </div>
                        <h5 className="mt-1 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {entry.title}
                        </h5>
                        {entry.unlockDate && (
                          <p
                            className={`mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tabular-nums ${
                              timeLocked
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            <Clock className="h-3.5 w-3.5" />
                            {getLegacyLockCountdownLabel(entry.unlockDate, todayKey)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {decrypted ? (
                          <button
                            type="button"
                            onClick={() => handleLockEntry(entry.id)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                          >
                            <Lock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                            Lock
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={timeLocked}
                            onClick={() => void handleDecrypt(entry)}
                            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                              timeLocked
                                ? 'cursor-not-allowed border border-amber-300/60 bg-amber-50 text-amber-800 opacity-80 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-300'
                                : 'bg-[#0B1F3B] text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]'
                            }`}
                          >
                            {timeLocked ? (
                              <>
                                <Clock className="h-3.5 w-3.5" />
                                Sealed
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                Unlock
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            handleLockEntry(entry.id);
                            onDeleteEntry(entry.id);
                          }}
                          aria-label={`Delete legacy entry ${entry.title}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {decrypted ? (
                      <div className="mt-4 space-y-3 rounded-xl border border-[#00D4FF]/30 bg-[#F5F7FA]/90 p-4 dark:border-[#00D4FF]/25 dark:bg-[#0B1F3B]/80">
                        {renderSafeRichText(decrypted.body)}
                        {decrypted.photoDataUrl && (
                          <img
                            src={decrypted.photoDataUrl}
                            alt={`Decrypted legacy memory: ${entry.title}`}
                            className="max-h-72 w-full rounded-xl object-cover shadow-sm"
                          />
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {timeLocked
                          ? `Encrypted Time Capsule · Unlocks on ${entry.unlockDate} with your passphrase.`
                          : `Ciphertext sealed locally (${entry.ciphertextBase64.slice(0, 18)}…). Enter passphrase above to read.`}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
