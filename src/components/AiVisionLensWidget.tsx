import React, { useRef, useState } from 'react';
import {
  Camera,
  Languages,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { sanitizeImageFile } from '../lib/mediaSanitizer';
import {
  requestVisionLensAnalysis,
  VISION_LENS_MEDICAL_DISCLAIMER,
  VISION_LENS_OFFLINE_MESSAGE,
  VISION_LENS_PRIVACY_NOTICE,
} from '../lib/visionLens';
import { SupportedLanguage, VisionLensResult } from '../types/voyexa';

interface AiVisionLensWidgetProps {
  isOnline?: boolean;
  preferredLanguage?: SupportedLanguage;
  onToast?: (message: string) => void;
}

export const AiVisionLensWidget: React.FC<AiVisionLensWidgetProps> = ({
  isOnline = true,
  preferredLanguage = 'en',
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<VisionLensResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setResult(null);

    if (!isOnline) {
      setErrorMessage(VISION_LENS_OFFLINE_MESSAGE);
      onToast?.('AI Vision Lens is offline — reconnect to translate photos.');
      return;
    }

    setAnalyzing(true);
    try {
      // Strictly strip EXIF/GPS metadata on-device before transmitting to server-side Gemini endpoint
      const sanitizedDataUrl = await sanitizeImageFile(file);
      setPreviewUrl(sanitizedDataUrl);

      const response = await requestVisionLensAnalysis({
        imageDataUrl: sanitizedDataUrl,
        targetLanguage: preferredLanguage,
        isOnline,
      });

      if (!response.ok) {
        setErrorMessage(response.error);
        onToast?.(response.offline ? 'AI Vision Lens requires an internet connection.' : response.error);
        return;
      }

      setResult(response.result);
      onToast?.('AI Vision Lens translation ready (AI Suggestion).');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not sanitize or analyze this photo. Please try a JPEG, PNG, or WebP image.';
      setErrorMessage(msg);
      onToast?.(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <article
      aria-label="AI Vision Lens Point and Translate"
      className="voyexa-royal-card voyexa-glass rounded-2xl border border-white/50 p-5 dark:border-[#1E3A63] sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]">
            <Languages className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
              Multimodal Translation · AI Suggestion
            </p>
            <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              AI Vision Lens (Point &amp; Translate)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Snap or upload a street sign, train ticket, or restaurant menu to translate visible
              text and understand local cultural context instantly.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={(e) => void handleFileChange(e)}
            disabled={analyzing}
            className="hidden"
            aria-label="Capture or upload photo for AI Vision Lens"
          />
          <button
            type="button"
            disabled={analyzing || !isOnline}
            onClick={() => fileInputRef.current?.click()}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E0FF]"
          >
            <Camera className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
            {analyzing ? 'Translating Photo...' : 'Capture / Upload Photo'}
          </button>
          {(previewUrl || result || errorMessage) && !analyzing && (
            <button
              type="button"
              onClick={handleReset}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Graceful Offline Fallback */}
      {!isOnline && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
          <span>{VISION_LENS_OFFLINE_MESSAGE}</span>
        </div>
      )}

      {/* Privacy & EXIF Stripping Guarantee */}
      <p className="mt-3 flex items-start gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
        <span>{VISION_LENS_PRIVACY_NOTICE}</span>
      </p>

      {/* Error State */}
      {errorMessage && isOnline && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-xs font-medium text-red-800 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {/* Shimmer Loading State */}
      {analyzing && (
        <div
          aria-live="polite"
          className="mt-4 grid gap-4 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80 md:grid-cols-12"
        >
          {previewUrl && (
            <div className="md:col-span-4">
              <img
                src={previewUrl}
                alt="EXIF-stripped upload preview"
                className="h-44 w-full rounded-xl object-cover"
              />
            </div>
          )}
          <div className={`space-y-3 ${previewUrl ? 'md:col-span-8' : 'md:col-span-12'}`}>
            <div className="voyexa-skeleton-cyan h-4 w-40" />
            <div className="voyexa-skeleton h-5 w-3/4" />
            <div className="voyexa-skeleton h-16 w-full" />
            <div className="voyexa-skeleton h-10 w-5/6" />
          </div>
        </div>
      )}

      {/* Glassmorphic Result Card */}
      {!analyzing && result && (
        <div
          data-testid="vision-lens-result-card"
          className="voyexa-page-enter mt-4 grid gap-4 rounded-2xl border border-[#00D4FF]/35 bg-white/85 p-4 shadow-lg backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#0E2444]/85 md:grid-cols-12"
        >
          {previewUrl && (
            <div className="md:col-span-4">
              <img
                src={previewUrl}
                alt="Analyzed travel photo (EXIF stripped)"
                className="h-48 w-full rounded-xl border border-slate-200/80 object-cover dark:border-[#1E3A63]"
              />
              <p className="mt-1.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                EXIF/GPS stripped locally · {result.model}
              </p>
            </div>
          )}

          <div className={`space-y-3 ${previewUrl ? 'md:col-span-8' : 'md:col-span-12'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5 dark:border-[#1E3A63]">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#0284C7] dark:text-[#00D4FF]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{result.source}</span>
                <span className="text-slate-400">·</span>
                <span className="text-[#0B1F3B] dark:text-[#F5F7FA]">{result.itemType}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Detected: {result.detectedLanguage}
              </span>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Translated Text
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm font-medium leading-relaxed text-[#0B1F3B] dark:text-[#F5F7FA]">
                {result.translatedText}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-3 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                Cultural Context
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {result.culturalContext}
              </p>
            </div>

            {result.printedPriceNote && (
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                <strong>Printed label value:</strong> {result.printedPriceNote}
              </p>
            )}

            {result.isMedicalOrHealthLabel && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                <span>{result.medicalSafetyNotice || VISION_LENS_MEDICAL_DISCLAIMER}</span>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400">{result.disclaimer}</p>
          </div>
        </div>
      )}
    </article>
  );
};
