import React, { useCallback, useEffect, useState } from 'react';
import {
  BookHeart,
  Download,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  renderTripMemoirCanvasDataUrl,
  requestOrFallbackTripMemoir,
  TripMemoirModel,
} from '../lib/tripMemoir';
import { Destination, ItineraryItem, JournalEntry, Trip } from '../types/voyexa';

interface TripMemoirModalProps {
  isOpen: boolean;
  trip: Trip;
  destination?: Destination | null;
  destinationName: string;
  itineraryItems?: ItineraryItem[];
  entries: JournalEntry[];
  isOnline: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}

const CHAPTER_LABELS = ['I · Arrival', 'II · Moments', 'III · Keepsake'] as const;

export const TripMemoirModal: React.FC<TripMemoirModalProps> = ({
  isOpen,
  trip,
  destination = null,
  destinationName,
  itineraryItems = [],
  entries,
  isOnline,
  onClose,
  onToast,
}) => {
  const [memoir, setMemoir] = useState<TripMemoirModel | null>(null);
  const [loadingMemoir, setLoadingMemoir] = useState(false);
  const [canvasDataUrl, setCanvasDataUrl] = useState<string | null>(null);
  const [renderingCanvas, setRenderingCanvas] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [generationCycle, setGenerationCycle] = useState(0);

  // Close cleanly on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Fetch AI Memoir (or fall back 100% offline) when modal opens or Regenerate is tapped
  useEffect(() => {
    if (!isOpen) return;
    if (entries.length === 0) return;

    let cancelled = false;
    setLoadingMemoir(true);
    setRenderError(null);
    setCanvasDataUrl(null);

    requestOrFallbackTripMemoir({
      trip,
      destination,
      destinationName,
      itineraryItems,
      journalEntries: entries,
      isOnline,
    })
      .then((result) => {
        if (!cancelled) {
          setMemoir(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRenderError('Could not compose your trip memoir right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMemoir(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, trip, destination, destinationName, itineraryItems, entries, isOnline, generationCycle]);

  // Render archival Canvas PNG on the next animation frame so the UI stays responsive
  useEffect(() => {
    if (!isOpen || !memoir) return;

    let cancelled = false;
    setRenderingCanvas(true);
    setRenderError(null);

    const frameId = window.requestAnimationFrame(() => {
      renderTripMemoirCanvasDataUrl(memoir)
        .then((url) => {
          if (!cancelled) {
            setCanvasDataUrl(url);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setRenderError('Could not render the downloadable memoir card on this browser.');
          }
        })
        .finally(() => {
          if (!cancelled) {
            setRenderingCanvas(false);
          }
        });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [isOpen, memoir]);

  const handleDownload = useCallback(() => {
    if (!canvasDataUrl || !memoir) return;
    const anchor = document.createElement('a');
    anchor.href = canvasDataUrl;
    anchor.download = memoir.filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    onToast(`Downloaded "${memoir.filename}" to your device.`);
  }, [canvasDataUrl, memoir, onToast]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trip Memoir Keepsake"
      onClick={onClose}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF]">
              <BookHeart className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                VOYEXA · Trip Memoir Edition
              </p>
              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                {memoir?.title ?? `${trip.name} Memoir`}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Trip Memoir"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 lg:grid-cols-12 sm:p-6">
          {/* Left: 3-Paragraph Formatted Memoir */}
          <div className="space-y-5 lg:col-span-7">
            {loadingMemoir || !memoir ? (
              <div className="space-y-4">
                <div className="voyexa-shimmer h-6 w-2/3 rounded-lg" />
                <div className="voyexa-shimmer h-28 w-full rounded-2xl" />
                <div className="voyexa-shimmer h-28 w-full rounded-2xl" />
                <div className="voyexa-shimmer h-24 w-full rounded-2xl" />
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  Weaving your {entries.length} saved journal{' '}
                  {entries.length === 1 ? 'entry' : 'entries'} into a 3-paragraph keepsake…
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
                      {memoir.subtitle}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {memoir.usedOfflineFallback ? (
                        <>
                          <WifiOff className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                          Source: {memoir.source} ($0.00 offline)
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                          Source: {memoir.source}
                          {memoir.model ? ` · ${memoir.model}` : ''}
                        </>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGenerationCycle((c) => c + 1)}
                    disabled={loadingMemoir}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Regenerate
                  </button>
                </div>

                {memoir.fallbackNotice && (
                  <p className="rounded-xl bg-[#00D4FF]/10 px-4 py-2.5 text-xs font-medium text-[#0B1F3B] dark:bg-[#00D4FF]/15 dark:text-[#E2F6FF]">
                    {memoir.fallbackNotice}
                  </p>
                )}

                <div className="space-y-4">
                  {memoir.paragraphs.map((paragraph, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-5 dark:border-[#1E3A63] dark:bg-[#112A4D]/80"
                    >
                      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                        {CHAPTER_LABELS[idx] ?? `Chapter ${idx + 1}`}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-100 sm:text-[15px]">
                        {paragraph}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                  <span>{memoir.disclaimer}</span>
                </p>
              </>
            )}
          </div>

          {/* Right: Archival Shareable Canvas Preview + Download CTA */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/70">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  Archival Keepsake Preview
                </span>
                <span className="font-mono text-[11px] text-slate-400">1080 × 1350 PNG</span>
              </div>

              {renderError ? (
                <p className="rounded-xl bg-red-50 p-4 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {renderError}
                </p>
              ) : !canvasDataUrl || renderingCanvas || loadingMemoir ? (
                <div className="voyexa-shimmer aspect-[4/5] w-full rounded-xl" />
              ) : (
                <img
                  src={canvasDataUrl}
                  alt={`Shareable Trip Memoir card for ${memoir?.tripName ?? trip.name}`}
                  className="aspect-[4/5] w-full rounded-xl border border-slate-200 object-contain shadow-md dark:border-[#1E3A63]"
                />
              )}
            </div>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!canvasDataUrl || loadingMemoir || renderingCanvas}
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-[#14315B] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Download Memoir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
