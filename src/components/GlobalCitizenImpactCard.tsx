import React, { useMemo, useState } from 'react';
import {
  Award,
  Compass,
  Download,
  Eye,
  HeartPulse,
  Leaf,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  buildImpactCertificateFilename,
  computeGlobalCitizenImpact,
  downloadImpactCertificatePng,
  IMPACT_CERTIFICATE_HEIGHT,
  IMPACT_CERTIFICATE_WIDTH,
  renderImpactCertificateDataUrl,
} from '../lib/globalCitizenImpact';
import {
  AppointmentRequest,
  CommunityPost,
  Destination,
  GlobalMission,
  JournalEntry,
  SandboxReservation,
  Trip,
  UserProfile,
} from '../types/voyexa';

interface GlobalCitizenImpactCardProps {
  profile: UserProfile;
  currentUserId?: string | null;
  trips: Trip[];
  destinations: Destination[];
  sandboxReservations: SandboxReservation[];
  appointmentRequests: AppointmentRequest[];
  posts: CommunityPost[];
  journalEntries: JournalEntry[];
  missions: GlobalMission[];
  onToast: (message: string) => void;
}

const RING_RADIUS = 70;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const GlobalCitizenImpactCard: React.FC<GlobalCitizenImpactCardProps> = ({
  profile,
  currentUserId = null,
  trips,
  destinations,
  sandboxReservations,
  appointmentRequests,
  posts,
  journalEntries,
  missions,
  onToast,
}) => {
  const [rendering, setRendering] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  const impact = useMemo(
    () =>
      computeGlobalCitizenImpact({
        profile,
        currentUserId,
        trips,
        destinations,
        sandboxReservations,
        appointmentRequests,
        posts,
        journalEntries,
        missions,
      }),
    [
      profile,
      currentUserId,
      trips,
      destinations,
      sandboxReservations,
      appointmentRequests,
      posts,
      journalEntries,
      missions,
    ]
  );

  const scoreRatio = Math.max(0.02, Math.min(1, impact.globalCitizenScore / 1000));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - scoreRatio);

  const handleDownloadCertificate = async () => {
    setRendering(true);
    try {
      const dataUrl = await renderImpactCertificateDataUrl(impact);
      setPreviewDataUrl(dataUrl);
      const filename = buildImpactCertificateFilename(impact.travellerName);
      downloadImpactCertificatePng(dataUrl, filename);
      onToast(
        `Downloaded Global Citizen Certificate (${IMPACT_CERTIFICATE_WIDTH}×${IMPACT_CERTIFICATE_HEIGHT} PNG).`
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to generate Global Citizen Certificate.'
      );
    } finally {
      setRendering(false);
    }
  };

  const handleTogglePreview = async () => {
    if (previewDataUrl) {
      setPreviewDataUrl(null);
      return;
    }
    setRendering(true);
    try {
      const dataUrl = await renderImpactCertificateDataUrl(impact);
      setPreviewDataUrl(dataUrl);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to preview Global Citizen Certificate.'
      );
    } finally {
      setRendering(false);
    }
  };

  return (
    <section className="voyexa-royal-card rounded-2xl border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#112A4D]/85">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-md dark:bg-[#00D4FF]/15">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
              Global Citizen Impact Dashboard · 100% Offline Client Record
            </p>
            <h3 className="mt-0.5 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Global Citizen Scorecard
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Aggregated strictly from your local travel activity — zero external APIs, zero
              tracking, and $0.00 cost.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={rendering}
            onClick={() => void handleTogglePreview()}
            className="voyexa-tap inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2.5 text-xs font-semibold text-[#0B1F3B] transition hover:border-[#00D4FF] active:scale-95 disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
          >
            {previewDataUrl ? <X className="h-4 w-4" /> : <Eye className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />}
            {previewDataUrl ? 'Hide Preview' : 'Preview'}
          </button>
          <button
            type="button"
            disabled={rendering}
            onClick={() => void handleDownloadCertificate()}
            className="voyexa-tap inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
          >
            <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
            {rendering ? 'Rendering 1080×1350...' : 'Download Impact Certificate'}
          </button>
        </div>
      </div>

      {/* Main Meter + 4 Metrics Grid */}
      <div className="mt-6 grid items-center gap-6 lg:grid-cols-12">
        {/* Smooth Animated SVG Impact Meter */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#00D4FF]/25 bg-gradient-to-br from-[#071529] via-[#0B1F3B] to-[#112A4D] p-6 text-center text-white shadow-md lg:col-span-4">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg
              viewBox="0 0 168 168"
              className="h-44 w-44 -rotate-90"
              role="img"
              aria-label={`Global Citizen Score ${impact.globalCitizenScore} out of 1000`}
            >
              <defs>
                <linearGradient id="voyexaImpactGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00D4FF" />
                  <stop offset="100%" stopColor="#D4AF37" />
                </linearGradient>
              </defs>
              <circle
                cx="84"
                cy="84"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="12"
              />
              <circle
                cx="84"
                cy="84"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#voyexaImpactGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-4xl font-extrabold tabular-nums text-white">
                {impact.globalCitizenScore}
              </span>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
                / 1000 Score
              </span>
            </div>
          </div>

          <p className="mt-3 font-display text-base font-bold text-[#F5F7FA]">
            {impact.tierLabel}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-300">
            {impact.travellerName} · {impact.travellerHandle}
          </p>
        </div>

        {/* 4 Impact Metric Tiles */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Local Guides Supported
              </span>
              <Compass className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {impact.localGuidesSupported}
            </p>
            <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              +{impact.breakdown.guidesPoints} / 250 pts · Sandbox partner bookings
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Est. CO₂ Offset (Eco-Score)
              </span>
              <Leaf className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {impact.co2OffsetKg.toLocaleString()} kg
            </p>
            <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              +{impact.breakdown.ecoPoints} / 250 pts · Rail vs flight estimate
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                $0.00 Healthcare Requests
              </span>
              <HeartPulse className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {impact.freeHealthcareRequestsCount}
            </p>
            <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              +{impact.breakdown.healthcarePoints} / 200 pts · Always $0.00 non-EHR
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Community Contributions
              </span>
              <Users className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {impact.communityContributionsCount}
            </p>
            <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              +{impact.breakdown.communityPoints} / 300 pts · Posts, journals &amp; missions
            </p>
          </div>
        </div>
      </div>

      {/* Honest Eco-Score & Privacy Note */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 px-4 py-3 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/60 dark:text-slate-300">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
        <p className="leading-relaxed">
          {impact.ecoDisclaimer} Certificate exports render at{' '}
          <span className="font-mono tabular-nums">
            {IMPACT_CERTIFICATE_WIDTH}×{IMPACT_CERTIFICATE_HEIGHT}
          </span>{' '}
          locally via non-blocking Canvas frames.
        </p>
      </div>

      {/* Optional Live Certificate Preview */}
      {previewDataUrl && (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-[#00D4FF]/30 bg-[#071529] p-5">
          <img
            src={previewDataUrl}
            alt={`Global Citizen Certificate for ${impact.travellerName}, Score ${impact.globalCitizenScore}/1000`}
            className="max-h-[460px] w-auto rounded-xl border border-white/10 shadow-2xl"
          />
        </div>
      )}
    </section>
  );
};
