import React, { useMemo, useState } from 'react';
import {
  Compass,
  Drama,
  Eye,
  Info,
  MapPin,
  Plus,
  Store,
  Sun,
  Trees,
  Waves,
} from 'lucide-react';
import {
  findLastVisitedStop,
  formatFreeTimeDistance,
  getFreeTimeSpotDistanceKm,
  getFreeTimeSpotsForDestination,
} from '../data/freeTimeSpots';
import {
  Destination,
  FreeTimeSpot,
  FreeTimeSpotCategory,
  ItineraryItem,
  Place,
  Trip,
} from '../types/voyexa';

export type FreeTimeFilterKey =
  | 'all'
  | 'slow_time'
  | FreeTimeSpotCategory;

export interface FreeTimeFilterChip {
  key: FreeTimeFilterKey;
  label: string;
}

export const FREE_TIME_FILTER_CHIPS: FreeTimeFilterChip[] = [
  { key: 'all', label: 'All' },
  { key: 'Park & Garden', label: 'Parks & Gardens' },
  { key: 'Town & Village Life', label: 'Town & Village Life' },
  { key: 'Rest & Shade', label: 'Rest & Shade' },
  { key: 'Viewpoint', label: 'Viewpoints' },
  { key: 'Waterfront', label: 'Waterfront' },
  { key: 'Theatre & Performance', label: 'Theatres & Culture' },
  { key: 'slow_time', label: 'Slow Time (Parks + Theatres)' },
];

interface FreeTimeExplorerCardProps {
  trip: Trip;
  destination: Destination | null;
  places: Place[];
  itineraryItems: ItineraryItem[];
  activeDay: number;
  tripDaysCount: number;
  onAddSpotToDay: (spot: FreeTimeSpot, dayNumber: number) => void;
  onShowSpotOnMap: (destinationId: string, spotId: string) => void;
}

function getCategoryIcon(category: FreeTimeSpotCategory) {
  switch (category) {
    case 'Park & Garden':
      return Trees;
    case 'Town & Village Life':
      return Store;
    case 'Rest & Shade':
      return Sun;
    case 'Viewpoint':
      return Eye;
    case 'Waterfront':
      return Waves;
    case 'Theatre & Performance':
      return Drama;
  }
}

export function filterFreeTimeSpots(
  spots: FreeTimeSpot[],
  filter: FreeTimeFilterKey
): FreeTimeSpot[] {
  if (filter === 'all') return spots;
  if (filter === 'slow_time') {
    return spots.filter(
      (s) => s.category === 'Park & Garden' || s.category === 'Theatre & Performance'
    );
  }
  return spots.filter((s) => s.category === filter);
}

export const FreeTimeExplorerCard: React.FC<FreeTimeExplorerCardProps> = ({
  trip,
  destination,
  places,
  itineraryItems,
  activeDay,
  tripDaysCount,
  onAddSpotToDay,
  onShowSpotOnMap,
}) => {
  const [activeFilter, setActiveFilter] = useState<FreeTimeFilterKey>('all');
  const targetDay = Math.max(1, Math.min(Math.max(1, tripDaysCount), activeDay || 1));

  const destinationSpots = useMemo(
    () => getFreeTimeSpotsForDestination(trip.destinationId),
    [trip.destinationId]
  );

  const lastVisitedOrigin = useMemo(
    () => findLastVisitedStop(itineraryItems, places),
    [itineraryItems, places]
  );

  const distanceOrigin = useMemo(() => {
    if (lastVisitedOrigin) {
      return {
        latitude: lastVisitedOrigin.latitude,
        longitude: lastVisitedOrigin.longitude,
        label: `from ${lastVisitedOrigin.item.title}`,
      };
    }
    if (destination) {
      return {
        latitude: destination.latitude,
        longitude: destination.longitude,
        label: `from ${destination.name} center`,
      };
    }
    return null;
  }, [lastVisitedOrigin, destination]);

  const filteredSpots = useMemo(() => {
    const subset = filterFreeTimeSpots(destinationSpots, activeFilter);
    if (!distanceOrigin) {
      return subset.map((spot) => ({ spot, distanceKm: null as number | null }));
    }
    return subset
      .map((spot) => ({
        spot,
        distanceKm: getFreeTimeSpotDistanceKm(spot, distanceOrigin),
      }))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }, [destinationSpots, activeFilter, distanceOrigin]);

  const alreadyAddedTitles = useMemo(() => {
    return new Set(
      itineraryItems
        .filter((item) => item.dayNumber === targetDay)
        .map((item) => item.title.trim().toLowerCase())
    );
  }, [itineraryItems, targetDay]);

  return (
    <section
      aria-label="Free Time Explorer"
      className="rounded-2xl border border-[#00D4FF]/25 bg-white/85 p-5 shadow-sm backdrop-blur-md dark:border-[#00D4FF]/25 dark:bg-[#0D2240]/85 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-[#1E3A63] sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]">
              <Compass className="h-4 w-4" />
            </span>
            <h3 className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
              You have free time — explore nearby
            </h3>
          </div>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Unhurried places to linger in {destination?.name ?? 'your destination'} when you finish
            planned stops early. 100% offline using catalog coordinates (no live GPS tracking).
          </p>
        </div>

        <span className="inline-flex shrink-0 self-start items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#00D4FF]">
          <Info className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
          Editorial · Offline
        </span>
      </div>

      {/* Reference origin indicator */}
      {distanceOrigin && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
          <span>
            Straight-line distance {lastVisitedOrigin ? 'from last visited stop' : 'from catalog reference'}:{' '}
            <strong className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {distanceOrigin.label}
            </strong>
          </span>
        </p>
      )}

      {/* Filter Chips */}
      <div
        role="group"
        aria-label="Filter free time spots"
        className="mt-4 flex flex-wrap gap-2"
      >
        {FREE_TIME_FILTER_CHIPS.map((chip) => {
          const isSelected = activeFilter === chip.key;
          const isSlowQuickChip = chip.key === 'slow_time';
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => setActiveFilter(chip.key)}
              aria-pressed={isSelected}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors motion-safe:active:scale-95 ${
                isSelected
                  ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white shadow-xs dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : isSlowQuickChip
                  ? 'border-[#00D4FF]/55 bg-[#00D4FF]/10 text-[#0B1F3B] hover:bg-[#00D4FF]/20 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/12 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/22'
                  : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-slate-100 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-slate-200 dark:hover:bg-[#183864]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Results */}
      {filteredSpots.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-[#F5F7FA]/80 p-6 text-center dark:border-[#1E3A63] dark:bg-[#0B1F3B]/60">
          <p className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            No editorial spots in this category yet
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            We only list real, verified-by-catalog places for {destination?.name ?? 'this destination'}.
            Try switching back to All or another slow-time category.
          </p>
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="voyexa-tap mt-4 inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#132E54] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
          >
            Show All Spots ({destinationSpots.length})
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {filteredSpots.map(({ spot, distanceKm }) => {
            const CategoryIcon = getCategoryIcon(spot.category);
            const isTheatre = spot.category === 'Theatre & Performance';
            const isAddedToday = alreadyAddedTitles.has(spot.name.trim().toLowerCase());

            return (
              <article
                key={spot.id}
                className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-[#F5F7FA]/90 p-4 backdrop-blur-sm transition-colors dark:border-[#1E3A63] dark:bg-[#0B1F3B]/85"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isTheatre
                            ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300'
                            : 'bg-[#00D4FF]/15 text-[#0284C7] dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]'
                        }`}
                      >
                        <CategoryIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h4 className="break-words font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {spot.name}
                        </h4>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          <span>{spot.category}</span>
                          {distanceKm !== null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-semibold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                                {formatFreeTimeDistance(distanceKm)} away
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300">
                      {spot.infoSource}
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {spot.editorialNote}
                  </p>

                  <p className="mt-2.5 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D]/70 dark:text-slate-300">
                    <strong className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      Quiet tip:
                    </strong>{' '}
                    {spot.quietTip}
                  </p>

                  {isTheatre && spot.bookingHint && (
                    <p className="mt-2.5 rounded-xl border border-amber-400/45 bg-amber-50/90 px-3 py-2 text-[11px] font-medium leading-relaxed text-amber-900 dark:border-amber-400/35 dark:bg-amber-950/40 dark:text-amber-200">
                      {spot.bookingHint}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
                  <button
                    type="button"
                    onClick={() => onShowSpotOnMap(spot.destinationId, spot.id)}
                    className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3B] transition-colors hover:bg-slate-50 motion-safe:active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Show on Map
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddSpotToDay(spot, targetDay)}
                    disabled={isAddedToday}
                    className={`voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors motion-safe:active:scale-95 ${
                      isAddedToday
                        ? 'cursor-default border border-emerald-500/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-950/40 dark:text-emerald-200'
                        : 'bg-[#0B1F3B] text-white hover:bg-[#132E54] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {isAddedToday ? `Added to Day ${targetDay}` : `Add to Day ${targetDay}`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
