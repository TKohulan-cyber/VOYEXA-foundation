import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, IdCard, QrCode, ShieldCheck, X } from 'lucide-react';
import {
  buildTravelIdCardModel,
  renderTravelIdCardCanvasDataUrl,
  TRAVEL_ID_CANVAS_HEIGHT,
  TRAVEL_ID_CANVAS_WIDTH,
} from '../lib/travelIdCard';
import { loadVibeQuizAnswers } from '../lib/vibeQuiz';
import { Destination, EmergencyContact, Trip, UserProfile } from '../types/voyexa';

interface TravelIdCardModalProps {
  isOpen: boolean;
  profile: UserProfile;
  authPhotoUrl?: string | null;
  trips: Trip[];
  destinations: Destination[];
  emergencyContacts: EmergencyContact[];
  onClose: () => void;
  onToast: (message: string) => void;
}

export const TravelIdCardModal: React.FC<TravelIdCardModalProps> = ({
  isOpen,
  profile,
  authPhotoUrl = null,
  trips,
  destinations,
  emergencyContacts,
  onClose,
  onToast,
}) => {
  const [cardDataUrl, setCardDataUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  const model = useMemo(() => {
    const vibeAnswers = loadVibeQuizAnswers();
    return buildTravelIdCardModel({
      profile,
      authPhotoUrl,
      trips,
      destinations,
      vibeAnswers,
      emergencyContacts,
    });
  }, [profile, authPhotoUrl, trips, destinations, emergencyContacts]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setRendering(true);
    setRenderError(null);

    const frameId = window.requestAnimationFrame(() => {
      renderTravelIdCardCanvasDataUrl(model)
        .then((url) => {
          if (!cancelled) setCardDataUrl(url);
        })
        .catch(() => {
          if (!cancelled) {
            setRenderError('Could not render your Digital Travel ID Card on this browser.');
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
    if (!cardDataUrl) return;
    const anchor = document.createElement('a');
    anchor.href = cardDataUrl;
    anchor.download = model.filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    onToast(`Downloaded "${model.filename}" — save it to your phone’s photo library for offline access.`);
  }, [cardDataUrl, model.filename, onToast]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Digital Travel ID Card"
      onClick={onClose}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF]">
              <IdCard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                VOYEXA · {TRAVEL_ID_CANVAS_WIDTH} × {TRAVEL_ID_CANVAS_HEIGHT} Offline PNG
              </p>
              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                Premium Digital Travel ID Card
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Digital Travel ID Card"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-3 dark:border-[#1E3A63] dark:bg-[#112A4D]/70">
            {renderError ? (
              <p className="rounded-xl bg-red-50 p-4 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {renderError}
              </p>
            ) : !cardDataUrl || rendering ? (
              <div className="voyexa-shimmer aspect-[9/5] w-full rounded-xl" />
            ) : (
              <img
                src={cardDataUrl}
                alt={`VOYEXA Digital Travel ID Card for ${model.displayName}`}
                className="aspect-[9/5] w-full rounded-xl object-contain shadow-md"
              />
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-3.5 text-xs leading-relaxed text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D]/60 dark:text-slate-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <span>
                <strong>Privacy-Minimized · Non-EHR:</strong> Only your Display Name, Avatar, Travel DNA badge, and offline Emergency Contact are rendered. Date of birth, email address, and clinical records are never included.
              </span>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/8 p-3.5 text-xs leading-relaxed text-[#0B1F3B] dark:border-[#00D4FF]/30 dark:bg-[#00D4FF]/10 dark:text-slate-200">
              <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <span>
                <strong>{model.qrLabel}:</strong> Embedded offline QR encodes only your name, emergency contact name &amp; phone, and &ldquo;{model.qrPayload.note}&rdquo;. Included automatically in the downloaded PNG.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {model.hasEmergencyContact
                ? `Emergency Contact: ${model.emergencyContactName}`
                : 'Tip: Add an offline Emergency Contact in Health & Safety -> Emergency & SOS Hub.'}
            </p>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!cardDataUrl || rendering}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Download Travel ID
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
