import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  EyeOff,
  MapPin,
  Phone,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  buildSafetyCheckInMessage,
  formatSafetyCheckInTimestamp,
  SAFETY_CHECKIN_PRIVACY_NOTICE,
} from '../lib/safetyCheckIn';
import { STEALTH_LOCATION_BLOCKED_NOTICE } from '../lib/stealthMode';
import { Destination, EmergencyContact, UserProfile } from '../types/voyexa';

interface SafetyCheckInModalProps {
  isOpen: boolean;
  profile: UserProfile;
  destinations: Destination[];
  emergencyContacts: EmergencyContact[];
  defaultDestination?: string;
  stealthMode?: boolean;
  onLogCheckIn: (destinationLabel: string) => void;
  onClose: () => void;
  onToast: (message: string) => void;
}

export const SafetyCheckInModal: React.FC<SafetyCheckInModalProps> = ({
  isOpen,
  profile,
  destinations,
  emergencyContacts,
  defaultDestination = '',
  stealthMode = false,
  onLogCheckIn,
  onClose,
  onToast,
}) => {
  const initialDest =
    defaultDestination ||
    (destinations[0] ? `${destinations[0].name}, ${destinations[0].country}` : 'Kyoto, Japan');

  const [destinationInput, setDestinationInput] = useState<string>(initialDest);
  const [liveTime, setLiveTime] = useState<Date>(() => new Date());
  const [ephemeralCoordsText, setEphemeralCoordsText] = useState<string | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [copiedFeedback, setCopiedFeedback] = useState<boolean>(false);

  // Live clock updating every second while modal is open (cleans up on unmount)
  useEffect(() => {
    if (!isOpen) return;
    setLiveTime(new Date());
    const intervalId = window.setInterval(() => {
      setLiveTime(new Date());
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [isOpen]);

  // Reset ephemeral location whenever modal closes or Stealth Mode turns on
  useEffect(() => {
    if (!isOpen || stealthMode) {
      setEphemeralCoordsText(null);
      setLocationError(null);
      if (!isOpen) setCopiedFeedback(false);
    }
  }, [isOpen, stealthMode]);

  const liveTimestampLabel = useMemo(() => formatSafetyCheckInTimestamp(liveTime), [liveTime]);

  const formattedMessage = useMemo(
    () =>
      buildSafetyCheckInMessage({
        destination: destinationInput,
        timestampLabel: liveTimestampLabel,
        travellerName: profile.displayName,
        ephemeralLocationNote: ephemeralCoordsText,
      }),
    [destinationInput, liveTimestampLabel, profile.displayName, ephemeralCoordsText]
  );

  if (!isOpen) return null;

  const handleAttachOneTimeLocation = () => {
    if (stealthMode) {
      setLocationError(STEALTH_LOCATION_BLOCKED_NOTICE);
      return;
    }
    setLocationError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolocation is unavailable in this browser. Your check-in message still works without it.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        // Stored strictly in transient component state for outbound message preview ONLY
        setEphemeralCoordsText(`${lat}, ${lon}`);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError('Location permission denied. Your check-in message remains ready without coordinates.');
        } else {
          setLocationError('Unable to read GPS signal right now. You can send your destination check-in as-is.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const handleCopyMessage = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(formattedMessage);
      }
      setCopiedFeedback(true);
      onLogCheckIn(destinationInput);
      onToast('Safety check-in copied & logged (destination + timestamp only, zero GPS saved).');
      window.setTimeout(() => setCopiedFeedback(false), 2200);
    } catch {
      onLogCheckIn(destinationInput);
      onToast('Check-in logged. Select and copy the message preview above to send.');
    }
  };

  const handleShareMessage = async () => {
    const canNativeShare =
      typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    if (canNativeShare) {
      try {
        await navigator.share({
          title: 'VOYEXA Safety Check-In',
          text: formattedMessage,
        });
        onLogCheckIn(destinationInput);
        onToast('Safety check-in shared & logged (destination + timestamp only, zero GPS saved).');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    // Graceful offline/desktop clipboard fallback
    await handleCopyMessage();
  };

  const smsHref = `sms:?body=${encodeURIComponent(formattedMessage)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="I'm Safe Safety Check-In"
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/70 p-4 backdrop-blur-md"
    >
      <div className="voyexa-modal-panel max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#00D4FF]/30 bg-white/95 p-6 shadow-2xl backdrop-blur-md dark:border-[#00D4FF]/35 dark:bg-[#112A4D]/95">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-[0_0_18px_rgba(0,212,255,0.45)]">
              <ShieldCheck className="h-6 w-6 drop-shadow-[0_0_8px_rgba(0,212,255,0.75)]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                I’m Safe — Safety Check-In
              </h2>
              <p className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                Live Time: {liveTimestampLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close safety check-in modal"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1F3B] active:scale-95 dark:hover:bg-[#183864] dark:hover:text-[#F5F7FA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Destination Input + Quick Picker */}
          <div className="space-y-2">
            <label
              htmlFor="safety-checkin-destination"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Destination / City
            </label>
            <input
              id="safety-checkin-destination"
              type="text"
              maxLength={120}
              value={destinationInput}
              onChange={(e) => setDestinationInput(e.target.value)}
              placeholder="e.g., Kyoto, Japan"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            />
            <div className="flex flex-wrap gap-1.5">
              {destinations.slice(0, 6).map((d) => {
                const label = `${d.name}, ${d.country}`;
                const selected = destinationInput === label;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDestinationInput(label)}
                    className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                      selected
                        ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0284C7] dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-slate-200 dark:hover:border-[#00D4FF]'
                    }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional One-Time Ephemeral Location (NEVER stored in DB) */}
          <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {stealthMode ? (
                    <EyeOff className="h-3.5 w-3.5 text-[#00D4FF]" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                  )}
                  Optional Live Location (One-Time Only)
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {stealthMode ? STEALTH_LOCATION_BLOCKED_NOTICE : SAFETY_CHECKIN_PRIVACY_NOTICE}
                </p>
              </div>
              {stealthMode ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="inline-flex min-h-[44px] shrink-0 cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-300/60 bg-slate-100/70 px-3.5 py-2 text-xs font-semibold text-slate-500 dark:border-[#1E3A63] dark:bg-[#112A4D]/70 dark:text-slate-400"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  GPS Disabled (Stealth)
                </button>
              ) : ephemeralCoordsText ? (
                <button
                  type="button"
                  onClick={() => setEphemeralCoordsText(null)}
                  className="voyexa-tap min-h-[44px] shrink-0 touch-manipulation rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200"
                >
                  Remove GPS
                </button>
              ) : (
                <button
                  type="button"
                  disabled={locating}
                  onClick={handleAttachOneTimeLocation}
                  className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl border border-[#0284C7]/40 bg-[#00D4FF]/12 px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/20 active:scale-95 disabled:opacity-50 dark:border-[#00D4FF]/45 dark:text-[#00D4FF]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {locating ? 'Locating...' : 'Include One-Time Location'}
                </button>
              )}
            </div>
            {ephemeralCoordsText && (
              <p className="mt-2 font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                Attached to preview only (never persisted): {ephemeralCoordsText}
              </p>
            )}
            {locationError && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{locationError}</p>
            )}
          </div>

          {/* Saved Emergency Contacts Reference */}
          <div className="rounded-xl border border-slate-200/80 bg-white/80 p-4 dark:border-[#1E3A63] dark:bg-[#0E2444]/80">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <Phone className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Saved Emergency Contacts ({emergencyContacts.length})
            </p>
            {emergencyContacts.length === 0 ? (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                No personal contacts added yet. You can still copy or share this check-in with anyone, or add contacts in the Emergency Hub.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {emergencyContacts.map((contact) => (
                  <li
                    key={contact.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200"
                  >
                    <span className="font-semibold">
                      {contact.name}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        ({contact.relationship})
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {contact.phone}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Formatted Message Preview */}
          <div className="rounded-xl border border-[#0284C7]/35 bg-[#0B1F3B] p-4 text-white dark:border-[#00D4FF]/40">
            <p className="font-mono text-[11px] font-semibold text-[#00D4FF]">
              Message Preview
            </p>
            <p
              data-testid="safety-checkin-preview"
              className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#F5F7FA]"
            >
              {formattedMessage}
            </p>
          </div>

          {/* Primary Actions: Copy & Share */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleCopyMessage()}
              className="voyexa-tap inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2.5 text-sm font-semibold text-[#0B1F3B] transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
            >
              {copiedFeedback ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Copied &amp; Logged
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Copy Message
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleShareMessage()}
              className="voyexa-tap inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Share2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Share via WhatsApp/SMS
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Check-in history stores only timestamp &amp; destination (last 5).</span>
            <a
              href={smsHref}
              onClick={() => onLogCheckIn(destinationInput)}
              className="font-semibold text-[#0284C7] underline-offset-2 hover:underline dark:text-[#00D4FF]"
            >
              Open SMS App
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
