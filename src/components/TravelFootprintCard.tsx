import React, { useMemo, useState } from 'react';
import { Leaf, Plane, Sparkles, TrainFront } from 'lucide-react';
import {
  buildGreenerAlternativesPrompt,
  calculateTripCarbonFootprint,
  FLIGHT_CO2_KG_PER_KM,
  KNOWN_DEPARTURE_HUBS,
  TRAIN_CO2_KG_PER_KM,
} from '../lib/ecoFootprint';
import { Destination, Trip } from '../types/voyexa';

interface TravelFootprintCardProps {
  trip: Trip;
  destination?: Destination | null;
  destinations: Destination[];
  onOpenAiConcierge?: (prefill?: string) => void;
}

export const TravelFootprintCard: React.FC<TravelFootprintCardProps> = ({
  trip,
  destination,
  destinations,
  onOpenAiConcierge,
}) => {
  const [fallbackOrigin, setFallbackOrigin] = useState<string>('');
  const [roundTrip, setRoundTrip] = useState<boolean>(false);

  const effectiveOrigin = fallbackOrigin || trip.startingLocation;

  const estimate = useMemo(
    () =>
      calculateTripCarbonFootprint({
        startingLocation: effectiveOrigin,
        destination,
        travellers: trip.travellers,
        destinations,
      }),
    [effectiveOrigin, destination, trip.travellers, destinations]
  );

  const displayedFlightKg = useMemo(() => {
    if (!estimate.available || estimate.flightCo2Kg === null || estimate.roundTripFlightCo2Kg === null) {
      return null;
    }
    return roundTrip ? estimate.roundTripFlightCo2Kg : estimate.flightCo2Kg;
  }, [estimate, roundTrip]);

  const displayedTrainKg = useMemo(() => {
    if (!estimate.available || estimate.trainCo2Kg === null || estimate.roundTripTrainCo2Kg === null) {
      return null;
    }
    return roundTrip ? estimate.roundTripTrainCo2Kg : estimate.trainCo2Kg;
  }, [estimate, roundTrip]);

  const trainBarWidthPct = useMemo(() => {
    if (!displayedFlightKg || !displayedTrainKg || displayedFlightKg <= 0) return 14;
    return Math.max(8, Math.min(100, Math.round((displayedTrainKg / displayedFlightKg) * 100)));
  }, [displayedFlightKg, displayedTrainKg]);

  const handleOpenGreenerAlternatives = () => {
    const prompt = buildGreenerAlternativesPrompt({
      tripName: trip.name,
      originLabel: estimate.originLabel,
      destinationName: destination ? `${destination.name}, ${destination.country}` : 'my destination',
      distanceKm: estimate.distanceKm,
    });
    onOpenAiConcierge?.(prompt);
  };

  return (
    <section
      aria-label="Travel Footprint and Carbon Estimate"
      className="voyexa-royal-card rounded-2xl p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <Leaf className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Travel Footprint
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Offline Haversine distance &amp; average CO₂ comparison
          </p>
        </div>

        {estimate.available && (
          <button
            type="button"
            onClick={() => setRoundTrip((prev) => !prev)}
            className="voyexa-tap min-h-[44px] shrink-0 touch-manipulation rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-3 py-1.5 font-mono text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#00D4FF] dark:hover:border-[#00D4FF]"
          >
            {roundTrip ? 'Round-Trip' : 'One-Way'}
          </button>
        )}
      </div>

      {estimate.available && displayedFlightKg !== null && displayedTrainKg !== null && estimate.distanceKm !== null ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-200/75 bg-[#F5F7FA] px-4 py-3 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {estimate.originLabel} → {estimate.destinationLabel}
              </p>
              <span className="font-mono text-xs font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                {(roundTrip ? estimate.distanceKm * 2 : estimate.distanceKm).toLocaleString()} km
              </span>
            </div>
            {destination?.ecoScore && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Leaf
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        idx < (destination.ecoScore ?? 0)
                          ? 'fill-emerald-500 text-emerald-600 dark:fill-emerald-400 dark:text-emerald-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  ))}
                </span>
                <span className="font-semibold">Destination Eco-Score {destination.ecoScore}/5</span>
              </div>
            )}
          </div>

          {/* Flight vs. Train Comparison Bars */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  <Plane className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Flight ({FLIGHT_CO2_KG_PER_KM} kg/km)
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {displayedFlightKg.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg CO₂
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0E2444]">
                <div className="h-full w-full rounded-full bg-amber-500/85 dark:bg-amber-400" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  <TrainFront className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Train ({TRAIN_CO2_KG_PER_KM} kg/km)
                </span>
                <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {displayedTrainKg.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg CO₂
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0E2444]">
                <div
                  className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400"
                  style={{ width: `${trainBarWidthPct}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">
            Choosing rail where available can save an estimated{' '}
            <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {((displayedFlightKg - displayedTrainKg) || 0).toLocaleString(undefined, {
                maximumFractionDigits: 1,
              })}{' '}
              kg CO₂
            </span>{' '}
            ({estimate.savingsPercent}% lower per passenger).
            {trip.travellers > 1 && (
              <span className="block pt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                Group of {trip.travellers}: ~
                {(displayedFlightKg * trip.travellers).toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}{' '}
                kg (flight) vs ~
                {(displayedTrainKg * trip.travellers).toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}{' '}
                kg (train)
              </span>
            )}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {estimate.missingReason}
          </p>
          <div>
            <label
              htmlFor="footprint-hub-picker"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Preview from a nearby hub (offline)
            </label>
            <select
              id="footprint-hub-picker"
              value={fallbackOrigin}
              onChange={(e) => setFallbackOrigin(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            >
              <option value="">Select a major departure hub...</option>
              {KNOWN_DEPARTURE_HUBS.map((hub) => (
                <option key={hub.label} value={hub.label}>
                  {hub.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="mt-4">
        <button
          type="button"
          onClick={handleOpenGreenerAlternatives}
          className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-900 transition-all hover:bg-emerald-500/18 active:scale-95 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300 dark:hover:bg-emerald-400/20"
        >
          <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          Greener Alternatives (AI Suggestion)
        </button>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {estimate.disclaimer}
      </p>
    </section>
  );
};
