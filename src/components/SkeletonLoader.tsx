import React from 'react';

/**
 * Stage 3H Shimmering Skeleton Loaders — replaces harsh spinning loaders with
 * structured navy/slate/cyan pulsing blocks mimicking incoming content shapes.
 */

export const AiChatSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="VOYEXA AI is curating travel suggestions"
    className="max-w-[88%] space-y-2.5 rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 shadow-sm dark:border-[#1E3A63] dark:bg-[#112A4D]"
  >
    <div className="flex items-center gap-2">
      <div className="voyexa-skeleton-cyan h-3 w-28 rounded-full" />
      <div className="voyexa-skeleton h-2.5 w-16 rounded-full" />
    </div>
    <div className="space-y-2 pt-0.5">
      <div className="voyexa-skeleton h-3 w-full rounded-md" />
      <div className="voyexa-skeleton h-3 w-11/12 rounded-md" />
      <div className="voyexa-skeleton h-3 w-3/4 rounded-md" />
    </div>
    <span className="sr-only">VOYEXA AI is curating honest travel suggestions...</span>
  </div>
);

export const PackingListSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Generating AI packing checklist"
    className="mt-4 space-y-3 rounded-xl border border-slate-200/75 bg-[#F5F7FA]/80 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
  >
    <div className="flex items-center justify-between gap-3">
      <div className="voyexa-skeleton-cyan h-3.5 w-44 rounded-md" />
      <div className="voyexa-skeleton h-3 w-20 rounded-md" />
    </div>
    <div className="voyexa-skeleton h-2 w-full rounded-full" />
    <div className="space-y-2.5 pt-2">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex items-center gap-3 py-1">
          <div className="voyexa-skeleton-cyan h-5 w-5 shrink-0 rounded" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="voyexa-skeleton h-3.5 w-2/3 rounded-md" />
            <div className="voyexa-skeleton h-2.5 w-1/2 rounded-md" />
          </div>
        </div>
      ))}
    </div>
    <span className="sr-only">Generating categorized packing suggestions...</span>
  </div>
);

export const ItinerarySkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Curating AI itinerary"
    className="mt-4 space-y-3 rounded-xl border border-slate-200/75 bg-[#F5F7FA]/80 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
  >
    <div className="voyexa-skeleton-cyan h-3.5 w-52 rounded-md" />
    <div className="space-y-3 pt-1">
      {[0, 1, 2].map((stop) => (
        <div key={stop} className="flex items-start gap-3">
          <div className="voyexa-skeleton-cyan mt-0.5 h-5 w-14 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="voyexa-skeleton h-3.5 w-3/4 rounded-md" />
            <div className="voyexa-skeleton h-2.5 w-5/6 rounded-md" />
          </div>
        </div>
      ))}
    </div>
    <span className="sr-only">Curating day-by-day itinerary suggestions...</span>
  </div>
);

export const WeatherSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading live weather conditions"
    className="mt-2 space-y-2"
  >
    <div className="flex items-center gap-2.5">
      <div className="voyexa-skeleton-cyan h-6 w-16 rounded-md" />
      <div className="voyexa-skeleton h-3.5 w-28 rounded-md" />
    </div>
    <div className="voyexa-skeleton h-2.5 w-44 rounded-md" />
    <span className="sr-only">Loading live Open-Meteo weather snapshot...</span>
  </div>
);

export const FxRateSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Refreshing exchange rates"
    className="space-y-2 py-0.5"
  >
    <div className="voyexa-skeleton-cyan h-7 w-40 rounded-md" />
    <div className="voyexa-skeleton h-3 w-32 rounded-md" />
    <span className="sr-only">Refreshing reference currency exchange rates...</span>
  </div>
);

export const CloudSyncSkeleton: React.FC<{ label?: string }> = ({
  label = 'Syncing private workspace with Firestore...',
}) => (
  <div
    role="status"
    aria-live="polite"
    aria-label={label}
    className="flex items-center gap-3.5 rounded-2xl border border-slate-200/75 bg-white/90 p-5 shadow-sm dark:border-[#1E3A63] dark:bg-[#112A4D]"
  >
    <div className="voyexa-skeleton-cyan h-10 w-10 shrink-0 rounded-full" />
    <div className="min-w-0 flex-1 space-y-2">
      <div className="voyexa-skeleton-cyan h-3.5 w-44 rounded-md" />
      <div className="voyexa-skeleton h-3 w-2/3 rounded-md" />
    </div>
    <span className="sr-only">{label}</span>
  </div>
);
