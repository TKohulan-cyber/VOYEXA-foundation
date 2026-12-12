import React, { useEffect } from 'react';
import { CheckCircle2, Download, MapPin, WifiOff, X } from 'lucide-react';

export const OFFLINE_MAPS_TOOLTIP_STORAGE_KEY = 'voyexa_offline_maps_tooltip_dismissed';

export function hasDismissedOfflineMapsTooltip(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(OFFLINE_MAPS_TOOLTIP_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistOfflineMapsTooltipDismissed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_MAPS_TOOLTIP_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

interface OfflineMapsTooltipProps {
  isOpen: boolean;
  activeDestinationName: string;
  currentLanguageCode: string;
  cachingOffline: boolean;
  onSaveCurrentSector: () => void;
  onDismiss: () => void;
}

export const OfflineMapsTooltip: React.FC<OfflineMapsTooltipProps> = ({
  isOpen,
  activeDestinationName,
  currentLanguageCode,
  cachingOffline,
  onSaveCurrentSector,
  onDismiss,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  return (
    <div
      id="voyexa-offline-maps-tooltip"
      role="dialog"
      aria-label="Offline Maps Onboarding Guide"
      className="voyexa-modal-panel fixed inset-x-4 top-28 z-[1000] rounded-2xl border border-[#00D4FF]/40 bg-[#0B1F3B]/95 p-5 text-[#F5F7FA] shadow-2xl backdrop-blur-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[340px]"
    >
      {/* Subtle Pointer Arrow on Desktop */}
      <div
        aria-hidden="true"
        className="hidden h-3 w-3 rotate-45 border-l border-t border-[#00D4FF]/40 bg-[#0B1F3B] sm:absolute sm:-top-1.5 sm:right-8 sm:block"
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
            <WifiOff className="h-4 w-4" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
              Offline Maps · Quick Guide
            </p>
            <h3 className="font-display text-sm font-extrabold tracking-tight text-white">
              Save Map Sectors Before You Fly
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss Offline Maps tooltip"
          className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
        Keep maps and saved stops ready even with zero roaming data or trail signal:
      </p>

      <ol className="mt-3 space-y-2 text-xs text-slate-200">
        <li className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00D4FF]/20 font-mono text-[10px] font-bold tabular-nums text-[#00D4FF]">
            1
          </span>
          <span>
            <strong className="text-white">Pick your destination</strong> using the city selector above.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00D4FF]/20 font-mono text-[10px] font-bold tabular-nums text-[#00D4FF]">
            2
          </span>
          <span>
            <strong className="text-white">Tap &ldquo;Save Area for Offline&rdquo;</strong> to cache street tiles ({currentLanguageCode.toUpperCase()}) &amp; verified POIs locally.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00D4FF]/20 font-mono text-[10px] font-bold tabular-nums text-[#00D4FF]">
            3
          </span>
          <span>
            <strong className="text-white">Explore offline anytime</strong> — view cached sectors at the bottom of this map.
          </span>
        </li>
      </ol>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={cachingOffline}
          onClick={() => {
            onDismiss();
            onSaveCurrentSector();
          }}
          className="voyexa-tap inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-3.5 py-2 text-xs font-extrabold text-[#0B1F3B] shadow-md transition hover:bg-[#38E1FF] active:scale-95 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="truncate">
            {cachingOffline ? 'Caching...' : `Save ${activeDestinationName}`}
          </span>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="voyexa-tap inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/8 px-3.5 py-2 text-xs font-semibold text-[#F5F7FA] transition hover:bg-white/15 active:scale-95"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-[#00D4FF]" />
          Got it
        </button>
      </div>

      <p className="mt-2.5 flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
        <MapPin className="h-3 w-3 shrink-0 text-[#00D4FF]" />
        100% device-local cache · $0.00 cost · Re-open anytime via ?
      </p>
    </div>
  );
};
