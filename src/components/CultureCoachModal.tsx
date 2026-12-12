import React, { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Globe2,
  Handshake,
  RefreshCw,
  ShieldAlert,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { speakLocalPhrase } from '../lib/culturalConcierge';
import {
  buildOfflineCultureFallback,
  CULTURE_COACH_AI_LABEL,
  CULTURE_COACH_NON_MEDICAL_NOTE,
  createSavedCultureCheatSheet,
  fetchCultureCheatSheet,
  formatCultureCheatSheetText,
} from '../lib/cultureCoach';
import {
  CultureCheatSheet,
  Destination,
  SavedCultureCheatSheet,
  Trip,
} from '../types/voyexa';

interface CultureCoachModalProps {
  open: boolean;
  destination: Destination;
  isOnline: boolean;
  preferredLanguage?: string;
  trips: Trip[];
  savedCheatSheets: SavedCultureCheatSheet[];
  onSaveToTripVault: (sheet: SavedCultureCheatSheet) => void;
  onClose: () => void;
  onToast: (message: string) => void;
}

export const CultureCoachModal: React.FC<CultureCoachModalProps> = ({
  open,
  destination,
  isOnline,
  preferredLanguage = 'en',
  trips,
  savedCheatSheets,
  onSaveToTripVault,
  onClose,
  onToast,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cheatSheet, setCheatSheet] = useState<CultureCheatSheet | null>(null);
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [speakingPhrase, setSpeakingPhrase] = useState<string | null>(null);

  const matchingTrips = trips.filter((t) => t.destinationId === destination.id);
  const alreadySaved = savedCheatSheets.some(
    (s) => s.destinationId === destination.id
  );

  useEffect(() => {
    if (!open) return;
    setSelectedTripId(matchingTrips[0]?.id ?? '');
    setCopied(false);

    const existingSaved = savedCheatSheets.find(
      (s) => s.destinationId === destination.id
    );

    if (!isOnline) {
      setErrorMsg(
        'You are currently offline. Showing your saved or curated $0.00 Offline Reference guide.'
      );
      setCheatSheet(existingSaved ?? buildOfflineCultureFallback(destination));
      setLoading(false);
      return;
    }

    let cancelled = false;
    const loadFromAi = async () => {
      setLoading(true);
      setErrorMsg(null);
      const result = await fetchCultureCheatSheet(destination, preferredLanguage);
      if (cancelled) return;
      if (result.ok) {
        setCheatSheet(result.data);
      } else {
        setErrorMsg(result.error);
        setCheatSheet(existingSaved ?? buildOfflineCultureFallback(destination));
      }
      setLoading(false);
    };

    void loadFromAi();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, destination.id]);

  if (!open) return null;

  const handleRegenerate = async () => {
    if (!isOnline) {
      setErrorMsg('You are offline — showing the curated Offline Reference guide.');
      setCheatSheet(buildOfflineCultureFallback(destination));
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const result = await fetchCultureCheatSheet(destination, preferredLanguage);
    if (result.ok) {
      setCheatSheet(result.data);
      onToast(`Refreshed AI Culture Coach cheat sheet for ${destination.name}.`);
    } else {
      setErrorMsg(result.error);
    }
    setLoading(false);
  };

  const handleSaveToVault = () => {
    if (!cheatSheet) return;
    const saved = createSavedCultureCheatSheet(
      cheatSheet,
      selectedTripId || undefined
    );
    onSaveToTripVault(saved);
    onToast(
      `Saved ${destination.name} Cultural Cheat Sheet to your offline Trip Vault.`
    );
  };

  const handleCopy = async () => {
    if (!cheatSheet) return;
    try {
      await navigator.clipboard.writeText(formatCultureCheatSheetText(cheatSheet));
      setCopied(true);
      onToast('Cultural Cheat Sheet copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      onToast('Unable to copy automatically — please save to your Trip Vault instead.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="culture-coach-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#00D4FF]/35 bg-white/95 shadow-2xl shadow-[#0B1F3B]/40 backdrop-blur-xl dark:border-[#00D4FF]/30 dark:bg-[#0B1F3B]/95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-6 py-4 dark:border-[#1E3A63]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                {cheatSheet?.source === 'Offline Reference'
                  ? 'Offline Reference'
                  : CULTURE_COACH_AI_LABEL}
              </span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span className="text-slate-500 dark:text-slate-300">
                {destination.country} · Non-Medical Travel Etiquette
              </span>
            </div>
            <h2
              id="culture-coach-modal-title"
              className="mt-1 flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]"
            >
              <Globe2 className="h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <span>AI Culture Coach: {destination.name}</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Culture Coach"
            className="voyexa-tap inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#112A4D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-xs text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/35 dark:text-amber-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <p>{errorMsg}</p>
            </div>
          )}

          {loading ? (
            <div className="space-y-4" aria-label="Generating Cultural Cheat Sheet">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Preparing your respectful Cultural Cheat Sheet for {destination.name}…
              </p>
              <div className="h-24 animate-pulse rounded-xl bg-slate-200/70 dark:bg-[#112A4D]" />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="h-28 animate-pulse rounded-xl bg-slate-200/70 dark:bg-[#112A4D]" />
                <div className="h-28 animate-pulse rounded-xl bg-slate-200/70 dark:bg-[#112A4D]" />
              </div>
              <div className="h-24 animate-pulse rounded-xl bg-slate-200/70 dark:bg-[#112A4D]" />
            </div>
          ) : cheatSheet ? (
            <>
              {/* Greetings & Etiquette + Tipping Rules */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/75">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#00D4FF]">
                    <Handshake className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                    Greetings &amp; Etiquette
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {cheatSheet.greetingsAndEtiquette.map((item, idx) => (
                      <li key={`greet-${idx}`} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00D4FF]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/75">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#00D4FF]">
                    <Coins className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                    Tipping Rules
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {cheatSheet.tippingRules.map((item, idx) => (
                      <li key={`tip-${idx}`} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00D4FF]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Do's & Don'ts */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/55 p-4 dark:border-emerald-500/25 dark:bg-emerald-950/25">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-emerald-900 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Do&apos;s
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {cheatSheet.dos.map((item, idx) => (
                      <li key={`do-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-rose-200/80 bg-rose-50/55 p-4 dark:border-rose-500/25 dark:bg-rose-950/25">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-rose-900 dark:text-rose-300">
                    <XCircle className="h-4 w-4 shrink-0" />
                    Don&apos;ts
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {cheatSheet.donts.map((item, idx) => (
                      <li key={`dont-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Local Phrases with $0 Offline Web Speech API Playback */}
              <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/75">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Local Phrases
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tap any phrase to hear pronunciation ($0 browser voice)
                  </span>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {cheatSheet.localPhrases.map((item, idx) => {
                    const isSpeaking = speakingPhrase === item.phrase;
                    return (
                      <button
                        key={`${item.phrase}-${idx}`}
                        type="button"
                        onClick={() => {
                          const res = speakLocalPhrase(item.phrase, item.lang || 'en-US');
                          if (!res.ok) {
                            onToast(res.error || 'Voice playback not supported on this browser.');
                            return;
                          }
                          setSpeakingPhrase(item.phrase);
                          window.setTimeout(() => {
                            setSpeakingPhrase((curr) => (curr === item.phrase ? null : curr));
                          }, 1800);
                        }}
                        className={`voyexa-tap flex min-h-[48px] touch-manipulation items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all active:scale-95 ${
                          isSpeaking
                            ? 'border-[#00D4FF] bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                            : 'border-slate-200 bg-white text-[#0B1F3B] hover:border-[#00D4FF] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]'
                        }`}
                      >
                        <Volume2
                          className={`h-4 w-4 shrink-0 ${
                            isSpeaking
                              ? 'text-[#00D4FF] dark:text-[#0B1F3B]'
                              : 'text-[#0284C7] dark:text-[#00D4FF]'
                          }`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold">
                            {item.phrase} = {item.meaning}
                          </span>
                          {item.pronunciation && (
                            <span
                              className={`block truncate text-[11px] ${
                                isSpeaking
                                  ? 'text-slate-200 dark:text-[#0B1F3B]/80'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.pronunciation}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Trip Link + Governance Non-Fabrication & Non-Medical Footer */}
              {matchingTrips.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3 text-xs dark:border-[#1E3A63] dark:bg-[#112A4D]/60">
                  <label
                    htmlFor="culture-coach-trip-select"
                    className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    Link to Trip Vault:
                  </label>
                  <select
                    id="culture-coach-trip-select"
                    value={selectedTripId}
                    onChange={(e) => setSelectedTripId(e.target.value)}
                    className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    <option value="">General Offline Vault</option>
                    {matchingTrips.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.departureDate})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {cheatSheet.disclaimer || CULTURE_COACH_NON_MEDICAL_NOTE}
              </p>
            </>
          ) : null}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-[#F5F7FA]/80 px-6 py-4 dark:border-[#1E3A63] dark:bg-[#08162C]/90">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading || !cheatSheet}
              onClick={handleSaveToVault}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              {alreadySaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4" />
                  Add to Trip Vault (Update Saved)
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-4 w-4" />
                  Add to Trip Vault
                </>
              )}
            </button>

            <button
              type="button"
              disabled={loading || !cheatSheet}
              onClick={handleCopy}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRegenerate}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF] active:scale-95 disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            Refresh AI
          </button>
        </div>
      </div>
    </div>
  );
};
