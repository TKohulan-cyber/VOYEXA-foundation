import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Share2, Sparkles, X } from 'lucide-react';
import { Destination, ItineraryItem, Trip } from '../types/voyexa';
import {
  buildTripPosterModel,
  downloadPosterDataUrl,
  renderTripPosterDataUrl,
} from '../lib/tripPoster';

interface TripPosterModalProps {
  isOpen: boolean;
  trip: Trip;
  destination: Destination | null;
  itineraryItems: ItineraryItem[];
  onClose: () => void;
  onToast: (message: string) => void;
}

export const TripPosterModal: React.FC<TripPosterModalProps> = ({
  isOpen,
  trip,
  destination,
  itineraryItems,
  onClose,
  onToast,
}) => {
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const posterModel = useMemo(
    () => buildTripPosterModel(trip, destination, itineraryItems),
    [trip, destination, itineraryItems]
  );

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setRendering(true);
    setRenderError(null);
    setDownloaded(false);

    renderTripPosterDataUrl(posterModel)
      .then((dataUrl) => {
        if (active) {
          setPosterUrl(dataUrl);
        }
      })
      .catch(() => {
        if (active) {
          setRenderError('Unable to generate the travel poster in this browser.');
        }
      })
      .finally(() => {
        if (active) {
          setRendering(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isOpen, posterModel]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!posterUrl) return;
    downloadPosterDataUrl(posterUrl, posterModel.filename);
    setDownloaded(true);
    onToast(`Downloaded travel poster "${posterModel.filename}".`);
  };

  return (
    <div
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/75 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voyexa-trip-poster-title"
    >
      <div className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 text-[#0B1F3B] shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95 dark:text-[#F5F7FA]">
        {/* Header */}
        <div className="voyexa-royal-hero-card flex items-center justify-between border-b border-white/10 px-5 py-4 text-white sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF] ring-1 ring-[#00D4FF]/30">
              <Share2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="voyexa-trip-poster-title"
                className="font-display truncate text-sm font-bold tracking-wide text-white"
              >
                Share Trip Poster
              </h2>
              <p className="truncate font-mono text-[11px] tabular-nums text-slate-300">
                1080 × 1350 PNG · 100% Offline Export
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trip poster preview"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Poster Canvas Preview */}
        <div className="flex-1 overflow-y-auto bg-[#F5F7FA] p-5 dark:bg-[#08172E] sm:p-6">
          {rendering && (
            <div
              className="mx-auto flex aspect-[4/5] w-full max-w-[360px] flex-col justify-between rounded-2xl border border-slate-200/70 bg-white/80 p-6 dark:border-[#1E3A63] dark:bg-[#112A4D]"
              role="status"
              aria-label="Generating travel poster"
            >
              <div className="space-y-3">
                <div className="voyexa-shimmer h-5 w-28 rounded-lg" />
                <div className="voyexa-shimmer h-10 w-3/4 rounded-xl" />
                <div className="voyexa-shimmer h-4 w-1/2 rounded-lg" />
              </div>
              <div className="space-y-3">
                <div className="voyexa-shimmer h-14 w-full rounded-xl" />
                <div className="voyexa-shimmer h-14 w-full rounded-xl" />
                <div className="voyexa-shimmer h-14 w-full rounded-xl" />
              </div>
              <div className="voyexa-shimmer h-4 w-44 rounded-lg" />
            </div>
          )}

          {!rendering && renderError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200">
              {renderError}
            </div>
          )}

          {!rendering && posterUrl && (
            <div className="mx-auto max-w-[360px]">
              <img
                src={posterUrl}
                alt={`VOYEXA travel poster for ${posterModel.tripTitle}`}
                referrerPolicy="no-referrer"
                className="w-full rounded-2xl border border-slate-200/80 shadow-[0_20px_50px_-15px_rgba(11,31,59,0.45)] dark:border-[#1E3A63]"
              />
              <p className="mt-3 text-center text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-[#0B1F3B] dark:text-white">
                  {posterModel.destinationName}
                </span>
                {' · '}
                <span>{posterModel.dateRange}</span>
                {' · '}
                <span>Ready for Instagram &amp; WhatsApp</span>
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/90 sm:px-6">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            <span>Rendered locally on your device · $0.00</span>
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-200 dark:hover:bg-[#183864]"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!posterUrl || rendering}
              onClick={handleDownload}
              className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#132E54] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              {downloaded ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  <span>Saved PNG</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  <span>Download Image</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
