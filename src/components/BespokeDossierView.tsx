import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  Crown,
  Eye,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildLocalEyesContext,
  buildLocalEyesPrompt,
  getDestinationDossier,
  LOCAL_EYES_NON_FABRICATION_DISCLAIMER,
  parseLocalEyesTips,
} from '../data/bespokeDossiers';
import { Destination, ExploreMood, Place } from '../types/voyexa';
import { DestinationVisual } from './DestinationVisual';

interface BespokeDossierViewProps {
  destination: Destination;
  destinationPlaces: Place[];
  isOnline: boolean;
  onSelectPlace: (place: Place) => void;
  onExploreMoodInPlaces: (mood: ExploreMood) => void;
  onPlanTrip: () => void;
  onToast?: (message: string) => void;
}

export const BespokeDossierView: React.FC<BespokeDossierViewProps> = ({
  destination,
  destinationPlaces,
  isOnline,
  onSelectPlace,
  onExploreMoodInPlaces,
  onPlanTrip,
  onToast,
}) => {
  const dossier = useMemo(() => getDestinationDossier(destination), [destination]);

  // Ephemeral AI "Local Eyes" state — strictly in-memory, never saved to IndexedDB or Firestore
  const [localEyesLoading, setLocalEyesLoading] = useState(false);
  const [localEyesReply, setLocalEyesReply] = useState<string | null>(null);
  const [localEyesError, setLocalEyesError] = useState<string | null>(null);

  // Clear ephemeral tips whenever switching destinations
  useEffect(() => {
    setLocalEyesReply(null);
    setLocalEyesError(null);
    setLocalEyesLoading(false);
  }, [destination.id]);

  const parsedLocalEyesTips = useMemo(
    () => (localEyesReply ? parseLocalEyesTips(localEyesReply) : []),
    [localEyesReply]
  );

  const placeById = useMemo(
    () => new Map(destinationPlaces.map((p) => [p.id, p])),
    [destinationPlaces]
  );

  const handleAskLocalEyes = async () => {
    setLocalEyesError(null);
    if (!isOnline) {
      const offlineMsg =
        'You are currently offline. Connect to ask VOYEXA AI for ephemeral Local Eyes tips — your curated editorial dossier above works 100% offline.';
      setLocalEyesError(offlineMsg);
      onToast?.(offlineMsg);
      return;
    }

    setLocalEyesLoading(true);
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: buildLocalEyesPrompt(destination),
          context: buildLocalEyesContext(destination),
          mode: 'general',
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };
      if (!response.ok || !data.reply) {
        throw new Error(
          data.error || 'VOYEXA AI Local Eyes service is temporarily unavailable.'
        );
      }
      setLocalEyesReply(data.reply);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to fetch AI Local Eyes tips right now.';
      setLocalEyesError(msg);
    } finally {
      setLocalEyesLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Editorial Cover & Welcome to [City] */}
      <article className="voyexa-spring-hover overflow-hidden rounded-3xl border border-slate-200/85 bg-white/90 shadow-lg backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#112A4D]/90">
        <div className="grid lg:grid-cols-12">
          <div className="relative min-h-[260px] lg:col-span-5 lg:min-h-[360px]">
            <DestinationVisual
              destination={destination}
              className="h-full w-full"
              scrim
              showCoordinates
            />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00D4FF]">
                VOYEXA Bespoke Dossier · Offline Edition
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold tracking-tight">
                {destination.name}, {destination.country}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0284C7] dark:text-[#00D4FF]">
                Editorial Briefing · $0.00 Curated Guide
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-3xl">
                {dossier.welcomeHeadline}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-200 sm:text-base">
                {dossier.welcomeIntro}
              </p>
            </div>

            {/* Best For & Best Time */}
            <div className="mt-6 grid gap-4 border-t border-slate-200/80 pt-6 dark:border-[#1E3A63] sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                  <Compass className="h-3.5 w-3.5" />
                  Best For
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-[#0B1F3B] dark:text-slate-200">
                  {dossier.bestFor.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00D4FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                  <Calendar className="h-3.5 w-3.5" />
                  Best Time
                </p>
                <p className="mt-2 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {dossier.bestTimeHeadline}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {dossier.bestTimeDetail}
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* 2. Neighbourhoods to Know */}
      <section className="voyexa-royal-card rounded-3xl border border-slate-200/85 bg-white/85 p-6 shadow-sm backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#112A4D]/85 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0284C7] dark:text-[#00D4FF]">
              District Character &amp; Atmosphere
            </p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Neighbourhoods to Know
            </h3>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {dossier.neighbourhoods.length} curated districts
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dossier.neighbourhoods.map((hood) => (
            <div
              key={hood.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/85 p-5 transition hover:border-[#00D4FF]/50 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {hood.name}
                  </h4>
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                </div>
                <p className="mt-1.5 text-xs font-semibold italic text-[#0284C7] dark:text-[#00D4FF]">
                  {hood.name}: {hood.vibe}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {hood.highlight}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Signature Experiences */}
      <section className="voyexa-royal-card rounded-3xl border border-slate-200/85 bg-white/85 p-6 shadow-sm backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#112A4D]/85 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0284C7] dark:text-[#00D4FF]">
              Curated Editorial Moments
            </p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Signature Experiences
            </h3>
          </div>
          <button
            type="button"
            onClick={onPlanTrip}
            className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2 text-xs font-bold text-[#0B1F3B] transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
          >
            Build an Itinerary Around These
            <ArrowRight className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {dossier.signatureExperiences.map((exp, idx) => (
            <div
              key={exp.title}
              className="flex gap-4 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/85 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] font-mono text-sm font-extrabold tabular-nums text-[#00D4FF] shadow-sm dark:bg-[#00D4FF]/15">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {exp.title}
                  </h4>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                    {exp.timing}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                  {exp.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Where We'd Book — Structured by Mood */}
      {dossier.whereWedBook.length > 0 && (
        <section className="rounded-3xl border border-amber-400/45 bg-gradient-to-br from-amber-50/70 via-white/90 to-[#F5F7FA]/90 p-6 shadow-md backdrop-blur-xl dark:border-amber-400/35 dark:from-amber-950/25 dark:via-[#112A4D]/90 dark:to-[#0B1F3B]/90 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
                <Crown className="h-3.5 w-3.5" />
                Curated by Mood · Editorial Shortlist
              </p>
              <h3 className="mt-1 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Where We&apos;d Book
              </h3>
            </div>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Editorial picks · 0% commission · Not sponsored
            </span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {dossier.whereWedBook.map((pick, idx) => {
              const linkedPlace = pick.placeId ? placeById.get(pick.placeId) : undefined;
              return (
                <div
                  key={`${pick.mood}-${pick.venueName}-${idx}`}
                  className="flex flex-col justify-between rounded-2xl border border-amber-300/45 bg-white/90 p-5 shadow-sm dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
                >
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      {pick.label}
                    </p>
                    <h4 className="mt-1 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {pick.venueName}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {pick.editorialNote}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 dark:border-[#1E3A63]">
                    {linkedPlace && (
                      <button
                        type="button"
                        onClick={() => onSelectPlace(linkedPlace)}
                        className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                      >
                        Inspect Place
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onExploreMoodInPlaces(pick.mood)}
                      className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    >
                      More for {pick.mood}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. AI "Local Eyes" Insider Tips (Ephemeral · Non-Fabricated) */}
      <section className="rounded-3xl border border-[#00D4FF]/35 bg-gradient-to-br from-[#071529] via-[#0B1F3B] to-[#112A4D] p-6 text-white shadow-xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
                AI Suggestion · Ephemeral · Not Saved
              </p>
              <h3 className="mt-0.5 font-display text-xl font-extrabold text-[#F5F7FA]">
                AI &ldquo;Local Eyes&rdquo; Insider Tips
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Receive 3 ephemeral insider perspectives on hidden escapes, daily local rhythms, and
                quiet visiting windows for {destination.name} — without fabricated venues or prices.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={localEyesLoading}
            onClick={() => void handleAskLocalEyes()}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition hover:bg-[#38E1FF] active:scale-95 disabled:opacity-60"
          >
            {localEyesReply ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {localEyesLoading
              ? 'Consulting Local Eyes...'
              : localEyesReply
              ? 'Refresh Local Eyes Tips'
              : 'Ask VOYEXA AI for Local Eyes Tips'}
          </button>
        </div>

        {localEyesError && (
          <div className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-950/40 px-4 py-3 text-xs text-amber-200">
            {localEyesError}
          </div>
        )}

        {localEyesReply && (
          <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#00D4FF]" />
                <h4 className="font-display text-sm font-bold tracking-wide text-[#00D4FF]">
                  AI Suggestion: Local Eyes
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setLocalEyesReply(null)}
                aria-label="Dismiss ephemeral Local Eyes tips"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {parsedLocalEyesTips.length > 0 ? (
              <ol className="mt-4 space-y-3">
                {parsedLocalEyesTips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0B1F3B]/65 p-4 text-sm leading-relaxed text-slate-100"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#00D4FF]/20 font-mono text-xs font-extrabold tabular-nums text-[#00D4FF]">
                      0{idx + 1}
                    </span>
                    <p className="whitespace-pre-wrap">{tip}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
                {localEyesReply}
              </p>
            )}

            <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-300">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
              <span>{LOCAL_EYES_NON_FABRICATION_DISCLAIMER}</span>
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
