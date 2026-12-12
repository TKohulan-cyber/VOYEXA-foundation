import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Layers, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  buildTravelStoryModel,
  renderTravelStoryCanvasDataUrl,
} from '../lib/travelStory';
import { Destination, JournalEntry, Trip } from '../types/voyexa';

interface TravelStoryModalProps {
  isOpen: boolean;
  trip: Trip;
  destination?: Destination | null;
  destinationName: string;
  entries: JournalEntry[];
  onClose: () => void;
  onToast: (message: string) => void;
}

export const TravelStoryModal: React.FC<TravelStoryModalProps> = ({
  isOpen,
  trip,
  destination = null,
  destinationName,
  entries,
  onClose,
  onToast,
}) => {
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState<number | null>(0);
  const [storyDataUrl, setStoryDataUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  const model = useMemo(
    () =>
      buildTravelStoryModel(
        trip,
        destination,
        destinationName,
        entries,
        selectedPhotoIdx
      ),
    [trip, destination, destinationName, entries, selectedPhotoIdx]
  );

  // Reset photo choice when modal opens with a fresh trip or entries set
  useEffect(() => {
    if (!isOpen) return;
    setSelectedPhotoIdx(model.availablePhotos.length > 0 ? 0 : null);
  }, [isOpen, trip.id, model.availablePhotos.length]);

  // Escape-to-close keyboard handling
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Render 1080×1920 vertical PNG on next animation frame to keep UI responsive
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setRendering(true);
    setRenderError(null);

    const frameId = window.requestAnimationFrame(() => {
      renderTravelStoryCanvasDataUrl(model)
        .then((url) => {
          if (!cancelled) setStoryDataUrl(url);
        })
        .catch(() => {
          if (!cancelled) {
            setRenderError('Could not render the Travel Story on this browser.');
          }
        })
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [isOpen, model]);

  const handleDownload = useCallback(() => {
    if (!storyDataUrl) return;
    const anchor = document.createElement('a');
    anchor.href = storyDataUrl;
    anchor.download = model.filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    onToast(`Downloaded "${model.filename}" — ready for Instagram & WhatsApp Stories.`);
  }, [storyDataUrl, model.filename, onToast]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Travel Story Generator"
      onClick={onClose}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF]">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                VOYEXA · 9:16 Travel Story
              </p>
              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                {model.destinationName} Story Card
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Travel Story"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 md:grid-cols-12 sm:p-6">
          {/* Left: Vertical 9:16 Story Preview */}
          <div className="flex flex-col items-center justify-center md:col-span-6">
            <div className="w-full max-w-[290px] rounded-2xl border border-slate-200 bg-[#F5F7FA] p-3 shadow-inner dark:border-[#1E3A63] dark:bg-[#112A4D]/70">
              {renderError ? (
                <p className="rounded-xl bg-red-50 p-4 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {renderError}
                </p>
              ) : !storyDataUrl || rendering ? (
                <div className="voyexa-shimmer aspect-[9/16] w-full rounded-xl" />
              ) : (
                <img
                  src={storyDataUrl}
                  alt={`Vertical Travel Story for ${model.destinationName}`}
                  className="aspect-[9/16] w-full rounded-xl object-contain shadow-md"
                />
              )}
            </div>
          </div>

          {/* Right: Story Controls, Backdrop Picker, and Download CTA */}
          <div className="flex flex-col justify-between gap-5 md:col-span-6">
            <div className="space-y-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
                  1080 × 1920 Vertical PNG · $0.00 Offline
                </p>
                <h4 className="mt-1 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {model.destinationName}
                  {model.country ? `, ${model.country}` : ''}
                </h4>
                <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {model.dateRange}
                </p>
              </div>

              {/* Photo / Royal Gradient Selector */}
              <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/70">
                <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  Story Backdrop ({model.availablePhotos.length} EXIF-free{' '}
                  {model.availablePhotos.length === 1 ? 'photo' : 'photos'})
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {model.availablePhotos.map((photo, idx) => (
                    <button
                      key={`${photo.entryDate}-${idx}`}
                      type="button"
                      onClick={() => setSelectedPhotoIdx(idx)}
                      className={`voyexa-tap relative min-h-[44px] min-w-[44px] overflow-hidden rounded-xl border-2 transition-all active:scale-95 ${
                        selectedPhotoIdx === idx
                          ? 'border-[#00D4FF] ring-2 ring-[#00D4FF]/30'
                          : 'border-slate-200 opacity-80 hover:opacity-100 dark:border-[#1E3A63]'
                      }`}
                      aria-label={`Use journal photo ${idx + 1}: ${photo.entryTitle}`}
                    >
                      <img
                        src={photo.src}
                        alt={photo.entryTitle}
                        className="h-12 w-12 object-cover"
                      />
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setSelectedPhotoIdx(null)}
                    className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                      selectedPhotoIdx === null
                        ? 'border-[#00D4FF] bg-[#0B1F3B] text-[#00D4FF]'
                        : 'border-slate-200 bg-white text-[#0B1F3B] hover:bg-slate-50 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-200'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" />
                    Royal Gradient
                  </button>
                </div>

                {model.availablePhotos.length === 0 && (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    No journal photos added yet — using VOYEXA’s signature Navy &amp; Cyan destination backdrop. Add photos to any journal entry anytime to feature them here.
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs leading-relaxed text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D]/60 dark:text-slate-300">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                <span>
                  EXIF &amp; GPS metadata are stripped locally before rendering. Your story image is generated on-device with zero uploads.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!storyDataUrl || rendering}
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-[#14315B] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Download Story
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
