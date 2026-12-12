import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  Hourglass,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  addDaysToIsoDate,
  createSealedTimeCapsule,
  formatCapsuleDate,
  getDaysUntilUnlock,
  getMinUnlockDate,
  isTimeCapsuleUnlocked,
  unsealTimeCapsule,
} from '../lib/timeCapsule';
import { TimeCapsule, Trip } from '../types/voyexa';

interface TravelTimeCapsuleSectionProps {
  trip: Trip;
  destinationName: string;
  capsules: TimeCapsule[];
  isOnline: boolean;
  isCloudSignedIn: boolean;
  onSaveCapsule: (capsule: TimeCapsule) => void;
  onDeleteCapsule: (capsuleId: string) => void;
  onToast: (message: string) => void;
}

export const TravelTimeCapsuleSection: React.FC<TravelTimeCapsuleSectionProps> = ({
  trip,
  destinationName,
  capsules,
  isOnline,
  isCloudSignedIn,
  onSaveCapsule,
  onDeleteCapsule,
  onToast,
}) => {
  const minUnlockDate = useMemo(() => getMinUnlockDate(trip.returnDate), [trip.returnDate]);
  const defaultUnlockDate = useMemo(
    () => addDaysToIsoDate(trip.returnDate, 30),
    [trip.returnDate]
  );

  const [title, setTitle] = useState('');
  const [unlockDate, setUnlockDate] = useState(defaultUnlockDate);
  const [message, setMessage] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [sealing, setSealing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Per-capsule unlock passphrase inputs, decrypted plaintext (in-memory only), and errors
  const [unlockInputs, setUnlockInputs] = useState<Record<string, string>>({});
  const [unlockedMessages, setUnlockedMessages] = useState<Record<string, string>>({});
  const [unlockErrors, setUnlockErrors] = useState<Record<string, string>>({});
  const [unlockBusyId, setUnlockBusyId] = useState<string | null>(null);

  const tripCapsules = useMemo(
    () =>
      capsules
        .filter((c) => c.tripId === trip.id)
        .sort((a, b) => a.unlockDate.localeCompare(b.unlockDate)),
    [capsules, trip.id]
  );

  const handleApplyPreset = (daysAfterReturn: number) => {
    setUnlockDate(addDaysToIsoDate(trip.returnDate, daysAfterReturn));
    setFormError(null);
  };

  const handleSealCapsule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSealing(true);
    try {
      const sealed = await createSealedTimeCapsule({
        tripId: trip.id,
        tripReturnDate: trip.returnDate,
        title,
        message,
        unlockDate,
        passphrase,
        pendingCloudSync: isCloudSignedIn && !isOnline,
      });
      onSaveCapsule(sealed);
      setTitle('');
      setMessage('');
      setPassphrase('');
      setUnlockDate(defaultUnlockDate);
      onToast(
        `Time capsule encrypted (AES-GCM-256) and sealed until ${formatCapsuleDate(
          sealed.unlockDate
        )}.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to seal your time capsule.');
    } finally {
      setSealing(false);
    }
  };

  const handleUnlockCapsule = async (capsule: TimeCapsule) => {
    const pass = unlockInputs[capsule.id] ?? '';
    setUnlockErrors((prev) => {
      const next = { ...prev };
      delete next[capsule.id];
      return next;
    });
    if (!pass.trim()) {
      setUnlockErrors((prev) => ({
        ...prev,
        [capsule.id]: 'Enter the passphrase you used when sealing this time capsule.',
      }));
      return;
    }

    setUnlockBusyId(capsule.id);
    try {
      const plaintext = await unsealTimeCapsule(capsule, pass);
      setUnlockedMessages((prev) => ({ ...prev, [capsule.id]: plaintext }));
      setUnlockInputs((prev) => ({ ...prev, [capsule.id]: '' }));
      onToast(`Memory Unlocked — "${capsule.title}" decrypted locally.`);
    } catch (err) {
      setUnlockErrors((prev) => ({
        ...prev,
        [capsule.id]:
          err instanceof Error
            ? err.message
            : 'Incorrect passphrase or corrupted time capsule ciphertext.',
      }));
    } finally {
      setUnlockBusyId(null);
    }
  };

  const handleReSealView = (capsuleId: string) => {
    setUnlockedMessages((prev) => {
      const next = { ...prev };
      delete next[capsuleId];
      return next;
    });
  };

  return (
    <section
      aria-label="Travel Time Capsule"
      className="space-y-5 border-t border-slate-200/80 pt-8 dark:border-[#1E3A63]"
    >
      {/* Royal Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#00D4FF]/25 bg-gradient-to-br from-[#0B1F3B] via-[#0E274A] to-[#08162B] p-6 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#00D4FF]/15 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#00D4FF]">
              <Hourglass className="h-3.5 w-3.5" />
              The Travel Time Capsule · AES-GCM-256 Sealed
            </p>
            <h3 className="mt-1.5 font-display text-xl font-extrabold tracking-tight text-white">
              Write a Sealed Letter to Your Future Self
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Capture how {destinationName} felt today and lock it until after your return (
              <span className="font-mono font-semibold text-[#00D4FF]">{trip.returnDate}</span>
              ). Your message is encrypted locally via Web Crypto AES-GCM-256 before saving—zero
              plaintext is ever written to IndexedDB or Firestore.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs text-slate-200">
            {isCloudSignedIn && isOnline ? (
              <>
                <Cloud className="h-4 w-4 text-[#00D4FF]" />
                <span>Ciphertext synced privately</span>
              </>
            ) : (
              <>
                <CloudOff className="h-4 w-4 text-slate-300" />
                <span>Offline IndexedDB vault</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Seal New Time Capsule Form */}
        <form
          onSubmit={handleSealCapsule}
          className="voyexa-royal-card rounded-2xl p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <Lock className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Seal a New Time Capsule
            </h4>
            <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              $0.00 · Zero Plaintext
            </span>
          </div>

          <div className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="capsule-title"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Capsule Title
              </label>
              <input
                id="capsule-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g., Remember that sunset in ${destinationName}`}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>

            <div>
              <label
                htmlFor="capsule-unlock-date"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Unlock Date (Strictly after return: {trip.returnDate})
              </label>
              <input
                id="capsule-unlock-date"
                type="date"
                required
                min={minUnlockDate}
                value={unlockDate}
                onChange={(e) => {
                  setUnlockDate(e.target.value);
                  setFormError(null);
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  { label: '+1 Month', days: 30 },
                  { label: '+6 Months', days: 180 },
                  { label: '+1 Year', days: 365 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleApplyPreset(preset.days)}
                    className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="capsule-message"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Message to Your Future Self
              </label>
              <textarea
                id="capsule-message"
                rows={4}
                required
                maxLength={5000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Dear future me, remember the smell of rain, the quiet street we found, and what you hope to carry home..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
              <p className="mt-1 text-right font-mono text-[11px] tabular-nums text-slate-400">
                {message.length}/5000
              </p>
            </div>

            <div>
              <label
                htmlFor="capsule-passphrase"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Encryption Passphrase (min 4 characters)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  id="capsule-passphrase"
                  type={showPassphrase ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Create a passphrase to unlock later..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassphrase((v) => !v)}
                  aria-label={showPassphrase ? 'Hide passphrase' : 'Show passphrase'}
                  className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-[#F5F7FA] text-slate-600 transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300 dark:hover:bg-[#183864]"
                >
                  {showPassphrase ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                Your passphrase never leaves this device. Save it safely to unseal after{' '}
                {formatCapsuleDate(unlockDate)}.
              </p>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={sealing}
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              <Lock className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              {sealing ? 'Encrypting & Sealing...' : 'Lock & Seal Time Capsule'}
            </button>
          </div>
        </form>

        {/* Right: Sealed & Unlockable Time Capsules */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-[#1E3A63] dark:bg-[#112A4D]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <Hourglass className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Sealed Time Capsules ({tripCapsules.length})
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Immutable once sealed · Web Crypto PBKDF2 + AES-GCM
            </span>
          </div>

          {tripCapsules.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white/80 px-6 py-12 text-center backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/80">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF]">
                <Hourglass className="h-6 w-6" />
              </div>
              <h4 className="mt-4 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                No Time Capsules Sealed for This Trip Yet
              </h4>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Write a quiet reflection during your journey and choose a future date after{' '}
                <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#00D4FF]">
                  {trip.returnDate}
                </span>{' '}
                to unlock it like a royal heirloom.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {tripCapsules.map((capsule) => {
                const isReady = isTimeCapsuleUnlocked(capsule.unlockDate);
                const daysRemaining = getDaysUntilUnlock(capsule.unlockDate);
                const formattedUnlock = formatCapsuleDate(capsule.unlockDate);
                const decryptedBody = unlockedMessages[capsule.id];
                const capsuleError = unlockErrors[capsule.id];

                if (!isReady) {
                  // Royal Glassmorphic Locked State
                  return (
                    <article
                      key={capsule.id}
                      className="relative overflow-hidden rounded-2xl border border-[#00D4FF]/25 bg-white/75 p-6 shadow-md backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#0B1F3B]/80"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-[#00D4FF]/10 blur-2xl"
                      />
                      <div className="relative flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-sm dark:bg-[#112A4D] dark:ring-1 dark:ring-[#00D4FF]/35">
                            <Lock className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="break-words font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              {capsule.title}
                            </h4>
                            <p className="mt-1 text-sm font-medium text-[#0284C7] dark:text-[#00D4FF]">
                              Your time capsule is sealed until {formattedUnlock}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                                <Calendar className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                                {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} remaining
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">AES-GCM-256 Sealed</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {capsule.pendingCloudSync
                                  ? 'Pending cloud sync'
                                  : isCloudSignedIn
                                  ? 'Ciphertext synced'
                                  : 'Stored offline'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteCapsule(capsule.id)}
                          aria-label={`Delete sealed time capsule ${capsule.title}`}
                          className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200 text-red-600 transition-all hover:bg-red-50 active:scale-95 dark:border-[#1E3A63] dark:text-red-300 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="relative mt-4 rounded-xl border border-slate-200/70 bg-[#F5F7FA]/80 px-4 py-3 dark:border-[#1E3A63] dark:bg-[#08162B]/80">
                        <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Encrypted Ciphertext: {capsule.ciphertextBase64.slice(0, 56)}…
                        </p>
                      </div>
                    </article>
                  );
                }

                // Ready to Unlock OR Already Unlocked with "Memory Unlocked" Animation
                return (
                  <article
                    key={capsule.id}
                    className={`relative overflow-hidden rounded-2xl border p-6 shadow-md backdrop-blur-md ${
                      decryptedBody
                        ? 'voyexa-memory-unlocked border-[#00D4FF]/60 bg-gradient-to-br from-white via-[#F5F7FA] to-[#E6FAFF] dark:from-[#0E2444] dark:via-[#0B1F3B] dark:to-[#08223A]'
                        : 'border-emerald-300/60 bg-white/85 dark:border-emerald-500/35 dark:bg-[#112A4D]/85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                            decryptedBody
                              ? 'bg-[#00D4FF] text-[#0B1F3B]'
                              : 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#0B1F3B]'
                          }`}
                        >
                          {decryptedBody ? (
                            <Sparkles className="h-5 w-5" />
                          ) : (
                            <Unlock className="h-5 w-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                            {decryptedBody ? 'Memory Unlocked' : 'Ready to Unseal'}
                          </p>
                          <h4 className="mt-0.5 break-words font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {capsule.title}
                          </h4>
                          <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                            Unlock date reached: {formattedUnlock}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {decryptedBody && (
                          <button
                            type="button"
                            onClick={() => handleReSealView(capsule.id)}
                            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                          >
                            <Lock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                            Re-Seal View
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            handleReSealView(capsule.id);
                            onDeleteCapsule(capsule.id);
                          }}
                          aria-label={`Delete time capsule ${capsule.title}`}
                          className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 text-red-600 transition-all hover:bg-red-50 active:scale-95 dark:border-[#1E3A63] dark:text-red-300 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {decryptedBody ? (
                      <div className="mt-4 rounded-xl border border-[#00D4FF]/30 bg-white/90 p-5 shadow-inner dark:border-[#00D4FF]/25 dark:bg-[#0B1F3B]/90">
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {decryptedBody}
                        </p>
                        <p className="mt-4 border-t border-slate-100 pt-2.5 font-mono text-[11px] text-slate-500 dark:border-[#1E3A63] dark:text-slate-400">
                          Decrypted locally in browser memory · Sealed on{' '}
                          {new Date(capsule.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <div className="relative flex-1">
                            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              type="password"
                              value={unlockInputs[capsule.id] ?? ''}
                              onChange={(e) =>
                                setUnlockInputs((prev) => ({
                                  ...prev,
                                  [capsule.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void handleUnlockCapsule(capsule);
                                }
                              }}
                              aria-label={`Passphrase to unlock ${capsule.title}`}
                              placeholder="Enter capsule passphrase to unlock..."
                              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#0B1F3B] focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={unlockBusyId === capsule.id}
                            onClick={() => void handleUnlockCapsule(capsule)}
                            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                          >
                            <Sparkles className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                            {unlockBusyId === capsule.id ? 'Decrypting...' : 'Unlock Memory'}
                          </button>
                        </div>
                        {capsuleError && (
                          <p
                            role="alert"
                            className="rounded-xl bg-red-50 p-2.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300"
                          >
                            {capsuleError}
                          </p>
                        )}
                      </div>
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
