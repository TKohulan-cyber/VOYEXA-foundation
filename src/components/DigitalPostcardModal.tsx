import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Stamp,
  X,
} from 'lucide-react';
import {
  buildDigitalPostcardModel,
  renderDigitalPostcardPng,
} from '../lib/digitalPostcard';
import { Destination } from '../types/voyexa';

interface DigitalPostcardModalProps {
  isOpen: boolean;
  onClose: () => void;
  destinations: Destination[];
  initialDestinationId?: string;
  defaultSenderName: string;
  onToast?: (message: string) => void;
}

export const DigitalPostcardModal: React.FC<DigitalPostcardModalProps> = ({
  isOpen,
  onClose,
  destinations,
  initialDestinationId,
  defaultSenderName,
  onToast,
}) => {
  const [selectedDestId, setSelectedDestId] = useState(
    initialDestinationId || destinations[0]?.id || 'kyoto'
  );
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState(defaultSenderName || 'A VOYEXA Traveller');
  const [message, setMessage] = useState(
    'Wish you were here! Exploring quiet alleys, local markets, and golden-hour views—saving all my favorite spots for our next adventure.'
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    if (initialDestinationId) {
      setSelectedDestId(initialDestinationId);
    }
  }, [initialDestinationId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeDestination = useMemo(
    () => destinations.find((d) => d.id === selectedDestId) ?? destinations[0],
    [destinations, selectedDestId]
  );

  const model = useMemo(() => {
    if (!activeDestination) return null;
    return buildDigitalPostcardModel({
      destination: activeDestination,
      message,
      senderName,
      recipientName,
    });
  }, [activeDestination, message, senderName, recipientName]);

  useEffect(() => {
    if (!isOpen || !model) return;
    let cancelled = false;
    setRendering(true);
    setRenderError(null);
    setDownloaded(false);

    const timer = window.setTimeout(() => {
      void renderDigitalPostcardPng(model)
        .then((png) => {
          if (!cancelled) {
            setPreviewUrl(png);
            setRendering(false);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setRenderError(
              err instanceof Error ? err.message : 'Unable to render digital postcard.'
            );
            setRendering(false);
          }
        });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, model]);

  if (!isOpen || !model) return null;

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = model.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloaded(true);
    onToast?.(`Downloaded ${model.destinationName} vintage postcard (${model.filename}).`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-postcard-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-enter relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/30 bg-white/95 shadow-2xl backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Modal Header */}
        <div className="voyexa-royal-hero-card flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5 text-[#F5F7FA]">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
              <Stamp className="h-3.5 w-3.5 text-amber-300" />
              100% Offline HTML Canvas · $0.00 Digital Postcard Studio
            </p>
            <h2
              id="digital-postcard-title"
              className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FA]"
            >
              Send a Digital Travel Postcard
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Digital Postcard Studio"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:border-[#00D4FF]/60 hover:text-[#00D4FF] active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Studio Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
          {/* Live Vintage Canvas Preview */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#F5F7FA] p-3 shadow-inner dark:border-[#1E3A63] dark:bg-[#112A4D]">
              {rendering && !previewUrl ? (
                <div className="voyexa-shimmer aspect-[1400/960] w-full rounded-xl bg-slate-200 dark:bg-[#183864]" />
              ) : renderError ? (
                <div className="flex aspect-[1400/960] items-center justify-center rounded-xl p-6 text-center text-sm text-red-600 dark:text-red-300">
                  {renderError}
                </div>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Vintage VOYEXA postcard from ${model.destinationName}, ${model.country}`}
                  className={`aspect-[1400/960] w-full rounded-xl object-contain shadow-md transition-opacity duration-200 ${
                    rendering ? 'opacity-70' : 'opacity-100'
                  }`}
                />
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <MapPin className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                1400×960 PNG · VOYEXA Airmail Stamp Included
              </span>
              <span className="font-sans">
                Ready for WhatsApp, Instagram, or AirDrop
              </span>
            </div>
          </div>

          {/* Postcard Editor Controls */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="postcard-destination"
                  className="mb-1.5 block font-sans text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300"
                >
                  Select Destination (12 Editorial Guides)
                </label>
                <select
                  id="postcard-destination"
                  value={selectedDestId}
                  onChange={(e) => setSelectedDestId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 font-sans text-sm font-medium text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                >
                  {destinations.map((dest) => (
                    <option key={dest.id} value={dest.id}>
                      {dest.name}, {dest.country} ({dest.region})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="postcard-recipient"
                    className="mb-1.5 block font-sans text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300"
                  >
                    To (Optional)
                  </label>
                  <input
                    id="postcard-recipient"
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Friend or family name"
                    maxLength={48}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 font-sans text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="postcard-sender"
                    className="mb-1.5 block font-sans text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300"
                  >
                    Signed By
                  </label>
                  <input
                    id="postcard-sender"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your name"
                    maxLength={48}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 font-sans text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="postcard-message"
                    className="font-sans text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300"
                  >
                    Short Postcard Note
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">
                    {message.length} / 220
                  </span>
                </div>
                <textarea
                  id="postcard-message"
                  rows={4}
                  maxLength={220}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a warm travel note from this destination..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 font-sans text-sm leading-relaxed text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-[#1E3A63]">
              <button
                type="button"
                data-testid="download-postcard-btn"
                disabled={!previewUrl || rendering}
                onClick={handleDownload}
                className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-3 font-display text-sm font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
              >
                {downloaded ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                    Postcard Saved! Download Again
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                    Download Postcard
                  </>
                )}
              </button>
              <p className="flex items-center justify-center gap-1.5 font-sans text-[11px] text-slate-500 dark:text-slate-400">
                <Mail className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                Generated locally on your device — zero cloud uploads or tracking.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
