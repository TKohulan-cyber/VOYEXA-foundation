import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Compass,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import cuscoImg from '../assets/images/dest_cusco_andes_1795292061946.jpg';
import ellaImg from '../assets/images/dest_ella_srilanka_1795292061862.jpg';
import kyotoImg from '../assets/images/dest_kyoto_autumn_1795292059027.jpg';
import santoriniImg from '../assets/images/dest_santorini_coast_1795292061434.jpg';
import maldivesImg from '../assets/images/hero_maldives_lagoon_1795292061068.jpg';
import {
  buildCollectionTripPrompt,
  EDITORIAL_COLLECTION_HERO_KEYS,
  EDITORIAL_COLLECTIONS,
} from '../data/editorialCollections';
import { EditorialCollection } from '../types/voyexa';

const BUNDLED_IMAGE_MAP: Record<string, string> = {
  [EDITORIAL_COLLECTION_HERO_KEYS.santorini]: santoriniImg,
  [EDITORIAL_COLLECTION_HERO_KEYS.kyoto]: kyotoImg,
  [EDITORIAL_COLLECTION_HERO_KEYS.ella]: ellaImg,
  [EDITORIAL_COLLECTION_HERO_KEYS.cusco]: cuscoImg,
  [EDITORIAL_COLLECTION_HERO_KEYS.maldives]: maldivesImg,
};

function resolveCollectionImage(key: string): string {
  return BUNDLED_IMAGE_MAP[key] ?? maldivesImg;
}

interface EditorialCollectionsSectionProps {
  onGenerateCollectionTrip?: (prompt: string) => void;
  onSelectDestination?: (destinationId: string) => void;
}

export const EditorialCollectionsSection: React.FC<EditorialCollectionsSectionProps> = ({
  onGenerateCollectionTrip,
  onSelectDestination,
}) => {
  const [activeCollection, setActiveCollection] = useState<EditorialCollection | null>(null);

  useEffect(() => {
    if (!activeCollection) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveCollection(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCollection]);

  const handleGenerateTrip = (collection: EditorialCollection) => {
    const prompt = buildCollectionTripPrompt(collection);
    setActiveCollection(null);
    onGenerateCollectionTrip?.(prompt);
  };

  return (
    <section aria-label="VOYEXA Editorial Collections" className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
            VOYEXA Editorial Engine · 100% Offline · $0.00
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
            Curated Collections
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Luxury travel journalism made actionable—open any editorial collection to inspect the route and generate a bespoke trip with VOYEXA AI.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
          {EDITORIAL_COLLECTIONS.length} Offline Editions
        </span>
      </div>

      {/* 5-Card Luxury Editorial Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
        {EDITORIAL_COLLECTIONS.map((collection, index) => {
          // First 2 collections span 3 cols each (featured duo); next 3 span 2 cols each on lg
          const spanClass = index < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
          const imgSrc = resolveCollectionImage(collection.heroImage);
          return (
            <article
              key={collection.id}
              className={`${spanClass} group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#0B1F3B] shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#00D4FF]/60 hover:shadow-xl dark:border-[#1E3A63]`}
            >
              <button
                type="button"
                onClick={() => setActiveCollection(collection)}
                className="voyexa-tap relative flex h-full min-h-[270px] w-full flex-col justify-between overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] active:scale-[0.985]"
              >
                <img
                  src={imgSrc}
                  alt={collection.title}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07152B] via-[#0B1F3B]/65 to-[#0B1F3B]/25" />

                {/* Top Editorial Eyebrow */}
                <div className="relative z-10 flex items-center justify-between gap-2 p-5">
                  <span className="rounded-lg border border-white/20 bg-[#0B1F3B]/65 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#00D4FF] backdrop-blur-md">
                    {collection.eyebrow}
                  </span>
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[10px] font-semibold tabular-nums text-[#F5F7FA] backdrop-blur-md">
                    {collection.stops.length} Destinations
                  </span>
                </div>

                {/* Bottom Luxury Title + Subtitle */}
                <div className="relative z-10 space-y-2.5 p-5 pt-10">
                  <h3 className="font-display text-xl font-extrabold leading-tight tracking-tight text-white group-hover:text-[#00D4FF] transition-colors">
                    {collection.title}
                  </h3>
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {collection.subtitle}
                  </p>
                  <div className="flex items-center justify-between pt-2 text-xs font-semibold text-[#00D4FF]">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5" />
                      Read Collection
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </button>
            </article>
          );
        })}
      </div>

      {/* Full-Screen Glassmorphic Collection Detail Modal */}
      {activeCollection && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeCollection.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061224]/80 p-0 backdrop-blur-xl sm:p-6"
        >
          <div className="relative flex h-full max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden border border-[#00D4FF]/25 bg-[#F5F7FA]/95 shadow-2xl backdrop-blur-xl sm:rounded-3xl dark:bg-[#0B1F3B]/95">
            {/* Sticky Glass Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/80 px-5 py-3.5 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/85">
              <div className="min-w-0">
                <p className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                  {activeCollection.eyebrow} · {activeCollection.curatedTag} · Offline Edition
                </p>
                <p className="truncate font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {activeCollection.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCollection(null)}
                aria-label="Close collection detail"
                className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0B1F3B] transition hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Editorial Body */}
            <div className="flex-1 overflow-y-auto">
              {/* Hero Banner */}
              <div className="relative h-64 w-full overflow-hidden sm:h-80">
                <img
                  src={resolveCollectionImage(activeCollection.heroImage)}
                  alt={activeCollection.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07152B] via-[#0B1F3B]/55 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                    {activeCollection.stops.length} Curated Destinations · Suggested Pace:{' '}
                    <span className="tabular-nums">{activeCollection.recommendedDays}</span> Days
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {activeCollection.title}
                  </h2>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200">
                    {activeCollection.editorialIntro}
                  </p>
                </div>
              </div>

              {/* Destination Editorial Cards */}
              <div className="space-y-6 p-5 sm:p-8">
                <div className="grid gap-5 md:grid-cols-2">
                  {activeCollection.stops.map((stop, idx) => (
                    <article
                      key={stop.id}
                      className="voyexa-royal-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/90"
                    >
                      <div className="relative h-44 w-full overflow-hidden">
                        <img
                          src={resolveCollectionImage(stop.image)}
                          alt={`${stop.name}, ${stop.country}`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3B]/85 via-[#0B1F3B]/20 to-transparent" />
                        <div className="absolute left-4 top-4 rounded-lg bg-[#0B1F3B]/80 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-[#00D4FF] backdrop-blur-md">
                          0{idx + 1}
                        </div>
                        <div className="absolute inset-x-4 bottom-3">
                          <h3 className="font-display text-lg font-extrabold text-white">
                            {stop.name}
                          </h3>
                          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                            <MapPin className="h-3.5 w-3.5 text-[#00D4FF]" />
                            {stop.country} · {stop.regionLabel}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3 p-5">
                        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                          {stop.editorialCaption}
                        </p>
                        <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-3 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
                            Signature Moment
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#0B1F3B] dark:text-slate-200">
                            {stop.signatureMoment}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Calendar className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                            Best Window: {stop.bestSeason}
                          </span>
                          {stop.destinationId && onSelectDestination && (
                            <button
                              type="button"
                              onClick={() => {
                                const destId = stop.destinationId!;
                                setActiveCollection(null);
                                onSelectDestination(destId);
                              }}
                              className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#0284C7] transition hover:bg-[#00D4FF]/10 active:scale-95 dark:text-[#00D4FF]"
                            >
                              <Compass className="h-3.5 w-3.5" />
                              Open Dossier
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                <p className="text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  100% Curated Offline Editorial · $0.00 Access · Zero Sponsored Placements
                </p>
              </div>
            </div>

            {/* Sticky Footer Action Bar */}
            <div className="flex flex-col justify-between gap-3 border-t border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:px-8 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  Turn this editorial into a bespoke multi-stop itinerary
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sends this collection to VOYEXA AI Companion to draft a day-by-day plan you can save directly to My Trips.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveCollection(null)}
                  className="voyexa-tap inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:text-slate-200 dark:hover:bg-[#183864]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateTrip(activeCollection)}
                  className="voyexa-tap inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                >
                  <Sparkles className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  Generate This Trip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
