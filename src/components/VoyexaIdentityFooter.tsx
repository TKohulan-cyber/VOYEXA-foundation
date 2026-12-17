import React, { useState } from 'react';
import { Check, Compass, Download, FileCode2, HeartPulse, ShieldCheck, WifiOff } from 'lucide-react';
import {
  downloadCodebaseAuditBundle,
  downloadFullTransparencyBlueprint,
} from '../lib/blueprintDownload';
import {
  getMissionPersona,
  VOYEXA_IDENTITY_SUBTITLE,
  VOYEXA_IDENTITY_TAGLINE,
} from '../lib/missionPersonas';
import { MissionPersonaId } from '../types/voyexa';

interface VoyexaIdentityFooterProps {
  missionPersona?: MissionPersonaId;
  onChangeMission?: () => void;
  onOpenWaitlist?: () => void;
  compact?: boolean;
}

export const VoyexaIdentityFooter: React.FC<VoyexaIdentityFooterProps> = ({
  missionPersona,
  onChangeMission,
  onOpenWaitlist,
  compact = false,
}) => {
  const activePersona = getMissionPersona(missionPersona);
  const [downloadedBlueprint, setDownloadedBlueprint] = useState(false);
  const [downloadedScope, setDownloadedScope] = useState<'changed' | 'all' | null>(null);

  const handleDownloadBlueprint = async () => {
    const ok = await downloadFullTransparencyBlueprint();
    if (ok) {
      setDownloadedBlueprint(true);
      window.setTimeout(() => setDownloadedBlueprint(false), 2600);
    }
  };

  const handleDownloadAuditBundle = async (scope: 'changed' | 'all') => {
    const ok = await downloadCodebaseAuditBundle(scope);
    if (ok) {
      setDownloadedScope(scope);
      window.setTimeout(() => setDownloadedScope(null), 2600);
    }
  };

  return (
    <footer
      aria-label="About VOYEXA"
      className={
        compact
          ? 'mt-12 border-t border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#07152A]/85'
          : 'voyexa-royal-hero-card relative overflow-hidden rounded-2xl border border-white/15 p-6 text-[#F5F7FA] shadow-lg sm:p-8'
      }
    >
      <div
        className={
          compact
            ? 'mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center lg:px-8'
            : 'relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center'
        }
      >
        <div className="max-w-2xl">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                compact
                  ? 'bg-[#0B1F3B] text-[#00D4FF]'
                  : 'border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]'
              }`}
            >
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p
                className={`font-display text-sm font-extrabold tracking-wider ${
                  compact ? 'text-[#0B1F3B] dark:text-[#F5F7FA]' : 'text-white'
                }`}
              >
                VOYEXA
              </p>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                One World. One Platform. Endless Possibilities.
              </p>
            </div>
          </div>

          <h2
            className={`mt-3 font-display text-lg font-extrabold tracking-tight sm:text-xl ${
              compact ? 'text-[#0B1F3B] dark:text-[#F5F7FA]' : 'text-white'
            }`}
          >
            {VOYEXA_IDENTITY_TAGLINE}
          </h2>
          <p
            className={`mt-1.5 text-xs leading-relaxed sm:text-sm ${
              compact ? 'text-slate-600 dark:text-slate-300' : 'text-[#F5F7FA]/80'
            }`}
          >
            {VOYEXA_IDENTITY_SUBTITLE}
          </p>

          <div
            className={`mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs ${
              compact ? 'text-slate-500 dark:text-slate-400' : 'text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <HeartPulse className="h-3.5 w-3.5 text-[#00D4FF]" />
              $0.00 Core Care Always
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00D4FF]" />
              A travel community safe for families
            </span>
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5 text-[#00D4FF]" />
              Offline-First Privacy
            </span>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2.5 md:items-end">
          <span
            className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
              compact ? 'text-slate-500 dark:text-slate-400' : 'text-[#00D4FF]'
            }`}
          >
            Active Mission: {activePersona.title}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadBlueprint}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                compact
                  ? 'border-slate-200 bg-white text-[#0B1F3B] hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#00D4FF]'
                  : 'border-[#00D4FF]/35 bg-white/10 text-[#F5F7FA] hover:bg-white/15'
              }`}
            >
              {downloadedBlueprint ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#00D4FF]" />
                  Blueprint Downloaded
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 text-[#00D4FF]" />
                  Download Blueprint (.md)
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadAuditBundle('changed')}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                compact
                  ? 'border-slate-200 bg-white text-[#0B1F3B] hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#00D4FF]'
                  : 'border-[#00D4FF]/35 bg-white/10 text-[#F5F7FA] hover:bg-white/15'
              }`}
            >
              {downloadedScope === 'changed' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#00D4FF]" />
                  5 Changed Files Saved
                </>
              ) : (
                <>
                  <FileCode2 className="h-3.5 w-3.5 text-[#00D4FF]" />
                  5 Changed Files (.md)
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadAuditBundle('all')}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                compact
                  ? 'border-slate-200 bg-white text-[#0B1F3B] hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#00D4FF]'
                  : 'border-[#00D4FF]/35 bg-white/10 text-[#F5F7FA] hover:bg-white/15'
              }`}
            >
              {downloadedScope === 'all' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#00D4FF]" />
                  Full Codebase Saved
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 text-[#00D4FF]" />
                  Full Codebase (.md)
                </>
              )}
            </button>
            {onOpenWaitlist && (
              <a
                href="/waitlist"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenWaitlist();
                }}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                  compact
                    ? 'border-slate-200 bg-white text-[#0B1F3B] hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#00D4FF]'
                    : 'border-[#00D4FF]/35 bg-white/10 text-[#00D4FF] hover:bg-white/15'
                }`}
              >
                Founding 100 Waitlist
              </a>
            )}
            {onChangeMission && (
              <button
                type="button"
                onClick={onChangeMission}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
                  compact
                    ? 'bg-[#0B1F3B] text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]'
                    : 'bg-[#00D4FF] text-[#0B1F3B] shadow-md hover:bg-[#38E1FF]'
                }`}
              >
                <Compass className="h-4 w-4" />
                Change Mission
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
