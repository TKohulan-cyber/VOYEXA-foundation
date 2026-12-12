import React, { useEffect, useMemo, useState } from 'react';
import { BookMarked, CheckCircle2, Download, Globe2, Stamp } from 'lucide-react';
import { downloadCanvasImage } from '../lib/travelDna';
import {
  computeVirtualPassport,
  PASSPORT_CANVAS_HEIGHT,
  PASSPORT_CANVAS_WIDTH,
  renderPassportPageCanvasDataUrl,
} from '../lib/virtualPassport';
import { Destination, Trip, UserProfile } from '../types/voyexa';

interface VirtualPassportSectionProps {
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  onToast: (message: string) => void;
}

export const VirtualPassportSection: React.FC<VirtualPassportSectionProps> = ({
  profile,
  trips,
  destinations,
  onToast,
}) => {
  const [passportUrl, setPassportUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const passportModel = useMemo(
    () =>
      computeVirtualPassport({
        profile,
        trips,
        destinations,
      }),
    [profile, trips, destinations]
  );

  useEffect(() => {
    let active = true;
    setRendering(true);
    setRenderError(null);
    setDownloaded(false);

    const frameId = window.requestAnimationFrame(() => {
      if (!active) return;
      renderPassportPageCanvasDataUrl(passportModel)
        .then((dataUrl) => {
          if (active) setPassportUrl(dataUrl);
        })
        .catch(() => {
          if (active) {
            setRenderError('Unable to render your Virtual Passport page in this browser.');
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
  }, [passportModel]);

  const handleDownload = () => {
    if (!passportUrl) return;
    downloadCanvasImage(passportUrl, passportModel.filename);
    setDownloaded(true);
    onToast(`Downloaded passport page "${passportModel.filename}".`);
  };

  return (
    <section
      aria-labelledby="voyexa-passport-heading"
      className="voyexa-royal-card overflow-hidden rounded-2xl p-6 sm:p-7"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-[#1E3A63]">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            <BookMarked className="h-3.5 w-3.5" />
            Your Passport · {passportModel.passportNumber}
          </p>
          <h2
            id="voyexa-passport-heading"
            className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]"
          >
            Virtual Passport &amp; Stamps
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Every completed journey in VOYEXA automatically mints a vintage destination stamp on your
            personal archival passport page—rendered 100% offline at $0.00 cost.
          </p>
        </div>

        <button
          type="button"
          disabled={!passportUrl || rendering}
          onClick={handleDownload}
          className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#132E54] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
        >
          {downloaded ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              <span>Passport Saved</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              <span>Download Passport Page</span>
            </>
          )}
        </button>
      </div>

      {/* Main Layout: Vintage Canvas Passport Page + Glassmorphic Stamp Grid */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Live 1200x1500 Passport Canvas Preview */}
        <div className="lg:col-span-5">
          {rendering && (
            <div
              role="status"
              aria-label="Rendering Virtual Passport page"
              className="mx-auto flex aspect-[4/5] w-full max-w-[340px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-6 shadow-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]"
            >
              <div className="voyexa-shimmer h-16 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <div className="voyexa-shimmer h-24 w-full rounded-xl" />
                <div className="voyexa-shimmer h-24 w-full rounded-xl" />
                <div className="voyexa-shimmer h-24 w-full rounded-xl" />
                <div className="voyexa-shimmer h-24 w-full rounded-xl" />
              </div>
              <div className="voyexa-shimmer h-4 w-44 rounded-lg" />
            </div>
          )}

          {!rendering && renderError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200">
              {renderError}
            </div>
          )}

          {!rendering && passportUrl && (
            <div className="mx-auto max-w-[340px]">
              <img
                src={passportUrl}
                alt={`VOYEXA Virtual Passport page for ${passportModel.holderName}`}
                referrerPolicy="no-referrer"
                className="w-full rounded-2xl border border-slate-200/80 shadow-[0_22px_50px_-16px_rgba(11,31,59,0.4)] dark:border-[#1E3A63]"
              />
              <p className="mt-2.5 text-center font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {PASSPORT_CANVAS_WIDTH} × {PASSPORT_CANVAS_HEIGHT} PNG · 100% Offline
              </p>
            </div>
          )}
        </div>

        {/* Right: Earned Stamps Glassmorphic Grid */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
              <Stamp className="h-3.5 w-3.5" />
              Earned Entry Stamps ({passportModel.totalStamps})
            </p>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {passportModel.uniqueCountriesCount}{' '}
              {passportModel.uniqueCountriesCount === 1 ? 'country' : 'countries'} stamped
            </span>
          </div>

          {passportModel.stamps.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 p-6 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF]">
                  <Globe2 className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    No Past Trips Stamped Yet
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    When a trip’s return date passes in <strong>My Trips</strong>, VOYEXA
                    automatically issues a vintage country stamp here and adds it to your
                    downloadable passport page.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {passportModel.stamps.map((stamp) => (
                <article
                  key={stamp.id}
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur-md transition-colors hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80 dark:hover:border-[#00D4FF]/55"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                        {stamp.countryCode} · ENTRY · {stamp.year}
                      </p>
                      <h3 className="mt-1 truncate font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {stamp.stampLabel}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                        {stamp.tripName} · {stamp.region}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#0B1F3B]/40 bg-[#F5F7FA] font-mono text-xs font-extrabold text-[#0B1F3B] dark:border-[#00D4FF]/50 dark:bg-[#112A4D] dark:text-[#00D4FF]"
                    >
                      {stamp.countryCode}
                    </span>
                  </div>
                  <p className="mt-3 border-t border-slate-200/70 pt-2 font-mono text-[11px] tabular-nums text-slate-500 dark:border-[#1E3A63] dark:text-slate-400">
                    {stamp.departureDate} → {stamp.returnDate}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
