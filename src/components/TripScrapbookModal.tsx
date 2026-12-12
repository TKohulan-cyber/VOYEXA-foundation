import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Images, ShieldCheck, Sparkles, X } from 'lucide-react';
import { downloadCanvasImage } from '../lib/travelDna';
import {
  buildTripScrapbookModel,
  renderTripScrapbookDataUrl,
  SCRAPBOOK_CANVAS_HEIGHT,
  SCRAPBOOK_CANVAS_WIDTH,
  ScrapbookLayoutMode,
} from '../lib/tripScrapbook';
import { Destination, JournalEntry, Trip } from '../types/voyexa';

interface TripScrapbookModalProps {
  isOpen: boolean;
  trip: Trip;
  destination: Destination | null;
  destinationName: string;
  entries: JournalEntry[];
  onClose: () => void;
  onToast: (message: string) => void;
}

const LAYOUT_LABELS: Record<ScrapbookLayoutMode, string> = {
  'quad-scrapbook': '2 × 2 Quad Scrapbook',
  'triptych-asymmetric': 'Asymmetric Triptych',
  'duo-split': 'Duo Split + Keepsake Banner',
  'hero-single': 'Hero Frame + Destination Stamps',
  'editorial-placeholder': 'Royal Editorial Keepsake',
};

export const TripScrapbookModal: React.FC<TripScrapbookModalProps> = ({
  isOpen,
  trip,
  destination,
  destinationName,
  entries,
  onClose,
  onToast,
}) => {
  const [scrapbookUrl, setScrapbookUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const model = useMemo(
    () => buildTripScrapbookModel(trip, destination, destinationName, entries),
    [trip, destination, destinationName, entries]
  );

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setRendering(true);
    setRenderError(null);
    setDownloaded(false);

    const frameId = window.requestAnimationFrame(() => {
      if (!active) return;
      renderTripScrapbookDataUrl(model)
        .then((dataUrl) => {
          if (active) setScrapbookUrl(dataUrl);
        })
        .catch(() => {
          if (active) {
            setRenderError('Unable to generate the scrapbook collage in this browser.');
          }
        })
        .finally(() => {
          if (active) setRendering(false);
        });
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
    };
  }, [isOpen, model]);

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
    if (!scrapbookUrl) return;
    downloadCanvasImage(scrapbookUrl, model.filename);
    setDownloaded(true);
    onToast(`Downloaded scrapbook collage "${model.filename}".`);
  };

  return (
    <div
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/75 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voyexa-trip-scrapbook-title"
    >
      <div className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 text-[#0B1F3B] shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95 dark:text-[#F5F7FA]">
        {/* Header */}
        <div className="voyexa-royal-hero-card flex items-center justify-between border-b border-white/10 px-5 py-4 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF] ring-1 ring-[#00D4FF]/30">
              <Images className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="voyexa-trip-scrapbook-title"
                className="font-display truncate text-sm font-bold tracking-wide text-white"
              >
                Trip Scrapbook Collage
              </h2>
              <p className="truncate font-mono text-[11px] tabular-nums text-slate-300">
                {SCRAPBOOK_CANVAS_WIDTH} × {SCRAPBOOK_CANVAS_HEIGHT} PNG · {LAYOUT_LABELS[model.layout]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trip scrapbook preview"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Canvas Preview */}
        <div className="flex-1 overflow-y-auto bg-[#F5F7FA] p-5 dark:bg-[#08172E] sm:p-6">
          {rendering && (
            <div
              className="mx-auto flex aspect-[4/5] w-full max-w-[360px] flex-col justify-between rounded-2xl border border-slate-200/70 bg-white/80 p-6 dark:border-[#1E3A63] dark:bg-[#112A4D]"
              role="status"
              aria-label="Generating scrapbook collage"
            >
              <div className="voyexa-shimmer h-16 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <div className="voyexa-shimmer h-28 w-full rounded-xl" />
                <div className="voyexa-shimmer h-28 w-full rounded-xl" />
                <div className="voyexa-shimmer h-28 w-full rounded-xl" />
                <div className="voyexa-shimmer h-28 w-full rounded-xl" />
              </div>
              <div className="voyexa-shimmer h-4 w-48 rounded-lg" />
            </div>
          )}

          {!rendering && renderError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200">
              {renderError}
            </div>
          )}

          {!rendering && scrapbookUrl && (
            <div className="mx-auto max-w-[360px]">
              <img
                src={scrapbookUrl}
                alt={`VOYEXA scrapbook collage for ${model.tripName}`}
                referrerPolicy="no-referrer"
                className="w-full rounded-2xl border border-slate-200/80 shadow-[0_20px_50px_-15px_rgba(11,31,59,0.45)] dark:border-[#1E3A63]"
              />
              <p className="mt-3 text-center text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-[#0B1F3B] dark:text-white">
                  {model.destinationName}
                </span>
                {' · '}
                <span className="font-mono tabular-nums">{model.photoCount}/4 EXIF-stripped photos</span>
                {' · '}
                <span>{model.dateRange}</span>
              </p>
              <p className="mt-1.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                <span>Only GPS- &amp; EXIF-stripped journal photos are included</span>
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
              disabled={!scrapbookUrl || rendering}
              onClick={handleDownload}
              className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#132E54] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              {downloaded ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  <span>Saved Scrapbook</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  <span>Download Scrapbook</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
