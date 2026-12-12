import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Download,
  History,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import {
  buildTravelMemoryTimeline,
  renderTimelinePosterCanvas,
  TIMELINE_POSTER_HEIGHT,
  TIMELINE_POSTER_WIDTH,
} from '../lib/memoryTimeline';
import { Destination, JournalEntry, Trip, UserProfile } from '../types/voyexa';

interface TravelMemoryTimelineCardProps {
  profile: UserProfile;
  trips: Trip[];
  journalEntries: JournalEntry[];
  destinations: Destination[];
  currentUserId?: string | null;
  onToast: (message: string) => void;
}

export const TravelMemoryTimelineCard: React.FC<TravelMemoryTimelineCardProps> = ({
  profile,
  trips,
  journalEntries,
  destinations,
  currentUserId = null,
  onToast,
}) => {
  const [timelineOpen, setTimelineOpen] = useState<boolean>(false);
  const [scope, setScope] = useState<'completed' | 'all'>('completed');
  const [posterBusy, setPosterBusy] = useState<boolean>(false);
  const [posterProgress, setPosterProgress] = useState<number>(0);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string | null>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeCancelRef = useRef<(() => void) | null>(null);

  const model = useMemo(
    () =>
      buildTravelMemoryTimeline({
        trips,
        journalEntries,
        destinations,
        travellerName: profile.displayName,
        travellerHandle: profile.username,
        currentUserId,
      }),
    [
      trips,
      journalEntries,
      destinations,
      profile.displayName,
      profile.username,
      currentUserId,
    ]
  );

  // Default to "all" view if user has trips but none have passed returnDate yet
  const effectiveScope: 'completed' | 'all' =
    scope === 'completed' && model.completedItems.length === 0 && model.allItems.length > 0
      ? 'all'
      : scope;

  const displayedItems =
    effectiveScope === 'completed' ? model.completedItems : model.allItems;

  useEffect(() => {
    return () => {
      activeCancelRef.current?.();
    };
  }, []);

  const handleDownloadPoster = async () => {
    if (displayedItems.length === 0) {
      onToast('Log a trip or journal entry first to generate your 1080×4000 Timeline Poster.');
      return;
    }
    const canvas = hiddenCanvasRef.current;
    if (!canvas) return;

    activeCancelRef.current?.();
    setPosterBusy(true);
    setPosterProgress(5);

    const { promise, cancel } = renderTimelinePosterCanvas(
      canvas,
      displayedItems,
      model,
      (pct) => setPosterProgress(pct)
    );
    activeCancelRef.current = cancel;

    const ok = await promise;
    setPosterBusy(false);
    if (!ok) {
      onToast('Unable to render Timeline Poster on this browser.');
      return;
    }

    try {
      const dataUrl = canvas.toDataURL('image/png');
      setPosterPreviewUrl(dataUrl);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `voyexa-memory-timeline-1080x4000-${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onToast('Downloaded Travel Memory Timeline Poster (1080×4000 PNG) — ready to share!');
    } catch {
      onToast('Poster generated, but browser blocked direct download.');
    }
  };

  return (
    <section
      aria-label="Travel Memory Timeline"
      className="voyexa-royal-card rounded-2xl p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-[0_0_16px_rgba(0,212,255,0.3)]">
            <History className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
              1080×4000 Scrollable Poster · Personal Archive Only
            </p>
            <h3 className="mt-0.5 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Memory Timeline
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Chronological feed of your own trips, daily journal reflections, and EXIF-stripped
              photos — sorted newest first and exportable as a 1080×4000 canvas poster.
            </p>
            {model.allItems.length > 0 && (
              <p className="mt-1.5 font-mono text-xs tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                {model.totalTrips} {model.totalTrips === 1 ? 'trip' : 'trips'} ·{' '}
                {model.totalDays} {model.totalDays === 1 ? 'day' : 'days'} ·{' '}
                {model.totalMemories} {model.totalMemories === 1 ? 'memory' : 'memories'} ·{' '}
                {model.totalPhotos} {model.totalPhotos === 1 ? 'photo' : 'photos'}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTimelineOpen((prev) => !prev)}
          className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
        >
          <History className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
          {timelineOpen ? 'Hide Memory Timeline' : 'Open Memory Timeline'}
        </button>
      </div>

      {/* Off-screen 1080×4000 Canvas rendered via non-blocking requestAnimationFrame */}
      <canvas
        ref={hiddenCanvasRef}
        width={TIMELINE_POSTER_WIDTH}
        height={TIMELINE_POSTER_HEIGHT}
        className="hidden"
        aria-hidden="true"
      />

      {timelineOpen && (
        <div className="mt-5 space-y-5 border-t border-slate-100 pt-5 dark:border-[#1E3A63]">
          {/* Controls Strip */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F5F7FA] p-1 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
              <button
                type="button"
                onClick={() => setScope('completed')}
                className={`voyexa-tap min-h-[44px] touch-manipulation rounded-lg px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                  effectiveScope === 'completed'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Completed Trips ({model.completedItems.length})
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`voyexa-tap min-h-[44px] touch-manipulation rounded-lg px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                  effectiveScope === 'all'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                All Trips ({model.allItems.length})
              </button>
            </div>

            <button
              type="button"
              disabled={posterBusy || displayedItems.length === 0}
              onClick={() => void handleDownloadPoster()}
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl border border-[#0284C7]/45 bg-[#00D4FF]/14 px-4 py-2.5 text-xs font-bold text-[#0B1F3B] shadow-sm backdrop-blur-md transition-all hover:bg-[#00D4FF]/24 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
            >
              <Download className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              {posterBusy
                ? `Rendering 1080×4000 Poster (${posterProgress}%)...`
                : 'Download Timeline Poster'}
            </button>
          </div>

          {displayedItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-[#F5F7FA]/85 px-5 py-8 text-center dark:border-[#1E3A63] dark:bg-[#0B1F3B]/65">
              <BookOpen className="mx-auto h-6 w-6 text-[#0284C7] dark:text-[#00D4FF]" />
              <p className="mt-2 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                No travel memories archived yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Create a trip and add diary entries or EXIF-stripped photos in My Trips to build
                your chronological Memory Timeline.
              </p>
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-8">
              {/* Vertical Electric Cyan Timeline Spine */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-2.5 top-3 w-0.5 bg-gradient-to-b from-[#00D4FF] via-[#0284C7] to-[#00D4FF]/20 sm:left-3.5"
              />

              <ol className="space-y-4">
                {displayedItems.map((item) => (
                  <li key={item.tripId} className="relative">
                    {/* Timeline Node */}
                    <span
                      aria-hidden="true"
                      className="absolute -left-[1.22rem] top-6 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#0B1F3B] bg-[#00D4FF] shadow-[0_0_10px_rgba(0,212,255,0.65)] sm:-left-[1.47rem]"
                    />

                    <article className="rounded-2xl border border-slate-200/90 bg-white/85 p-4 backdrop-blur-md transition-colors hover:border-[#0284C7]/45 dark:border-[#1E3A63] dark:bg-[#0E2444]/85 dark:hover:border-[#00D4FF]/45 sm:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row">
                        {/* Thumbnail Photo or Curated Emoji Emblem */}
                        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-[#0B1F3B] dark:border-[#1E3A63]">
                          {item.thumbnailPhoto ? (
                            <img
                              src={item.thumbnailPhoto}
                              alt={`${item.destinationName} travel memory`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              aria-label={`${item.destinationName} emblem`}
                              className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0B1F3B] to-[#163A6B] text-4xl"
                            >
                              {item.fallbackEmoji}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs font-semibold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                            {item.summaryLine}
                          </p>
                          <h4 className="mt-1 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {item.tripName}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Calendar className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                              {item.departureDate} → {item.returnDate}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                              {item.isCompleted ? 'Completed' : 'Planned / Active'}
                            </span>
                            {item.photoCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                  <ImageIcon className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                                  {item.photoCount} {item.photoCount === 1 ? 'photo' : 'photos'}
                                </span>
                              </>
                            )}
                          </div>

                          <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                            {item.latestEntryTitle && (
                              <strong className="mr-1.5 text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {item.latestEntryTitle}:
                              </strong>
                            )}
                            {item.latestSnippet}
                          </p>
                        </div>
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Scrollable Preview of the Generated 1080x4000 Poster */}
          {posterPreviewUrl && (
            <div className="rounded-2xl border border-[#0284C7]/35 bg-[#07152B] p-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold text-[#00D4FF]">
                  1080×4000 Scrollable Timeline Poster Preview
                </p>
                <button
                  type="button"
                  onClick={() => setPosterPreviewUrl(null)}
                  aria-label="Close poster preview"
                  className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-lg text-slate-300 hover:bg-[#112A4D] hover:text-white active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 max-h-96 overflow-y-auto rounded-xl border border-[#1E3A63] bg-[#061124]">
                <img
                  src={posterPreviewUrl}
                  alt="Generated 1080x4000 VOYEXA Travel Memory Timeline Poster"
                  referrerPolicy="no-referrer"
                  className="block h-auto w-full"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
