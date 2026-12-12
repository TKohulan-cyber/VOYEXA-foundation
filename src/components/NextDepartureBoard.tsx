import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, Compass, MapPin, PlaneTakeoff, Users } from 'lucide-react';
import {
  computeTripCountdown,
  formatLocalCalendarDate,
  padCountdownUnit,
  selectNextUpcomingTrip,
} from '../lib/tripCountdown';
import { Destination, Trip } from '../types/voyexa';

interface NextDepartureBoardProps {
  trips: Trip[];
  destinations: Destination[];
  onOpenTrip: (tripId: string) => void;
  onPlanTrip: () => void;
}

export const NextDepartureBoard: React.FC<NextDepartureBoardProps> = ({
  trips,
  destinations,
  onOpenTrip,
  onPlanTrip,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  // Dynamically refresh the departure board every minute and clean up strictly on unmount
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const upcomingTrip = useMemo(() => selectNextUpcomingTrip(trips, now), [trips, now]);

  const upcomingDestination = useMemo(
    () =>
      upcomingTrip
        ? destinations.find((d) => d.id === upcomingTrip.destinationId) ?? null
        : null,
    [destinations, upcomingTrip]
  );

  const countdown = useMemo(
    () => (upcomingTrip ? computeTripCountdown(upcomingTrip.departureDate, now) : null),
    [upcomingTrip, now]
  );

  if (!upcomingTrip || !countdown) {
    return (
      <section
        aria-label="Next Departure"
        className="voyexa-royal-hero-card relative overflow-hidden rounded-2xl border border-[#00D4FF]/20 px-6 py-6 text-[#F5F7FA] shadow-lg sm:px-8"
      >
        <div className="relative z-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#00D4FF]/60"
              />
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00D4FF]">
                Next Departure · Departure Board
              </p>
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
              Your departure board is ready for takeoff
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              No upcoming departures are scheduled yet. Plan your next journey to activate a live local-time countdown to boarding day.
            </p>
          </div>

          <button
            type="button"
            onClick={onPlanTrip}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
          >
            <Compass className="h-4 w-4" />
            Plan Your Next Trip
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    );
  }

  const destinationLabel = upcomingDestination
    ? `${upcomingDestination.name}, ${upcomingDestination.country}`
    : upcomingTrip.destinationId;

  return (
    <section
      aria-label="Next Departure"
      className="voyexa-royal-hero-card relative overflow-hidden rounded-2xl border border-[#00D4FF]/25 px-6 py-6 text-[#F5F7FA] shadow-xl sm:px-8"
    >
      <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        {/* Left: Trip Identity & Schedule Metadata */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D4FF] opacity-65 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00D4FF]" />
            </span>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00D4FF]">
              Next Departure · Live Countdown
            </p>
            <span className="font-mono text-[11px] text-slate-400">
              · {countdown.localTimezoneLabel}
            </span>
          </div>

          <div className="min-w-0">
            <h2
              title={upcomingTrip.name}
              className="truncate font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
            >
              {upcomingTrip.name}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-200">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                {destinationLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                {formatLocalCalendarDate(upcomingTrip.departureDate)} —{' '}
                {formatLocalCalendarDate(upcomingTrip.returnDate)}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                <Users className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                {upcomingTrip.travellers}{' '}
                {upcomingTrip.travellers === 1 ? 'traveller' : 'travellers'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Digital Departure Board Readout + Open Trip CTA */}
        <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
          <div
            aria-live="polite"
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#061326]/70 px-4 py-3 backdrop-blur-md sm:gap-3 sm:px-5"
          >
            <div className="min-w-[60px] text-center">
              <p className="font-mono text-3xl font-extrabold leading-none tracking-tight tabular-nums text-[#00D4FF] sm:text-4xl">
                {padCountdownUnit(countdown.days)}
              </p>
              <p className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">
                Days
              </p>
            </div>

            <span
              aria-hidden="true"
              className="pb-4 font-mono text-2xl font-bold text-[#00D4FF]/55"
            >
              :
            </span>

            <div className="min-w-[54px] text-center">
              <p className="font-mono text-3xl font-extrabold leading-none tracking-tight tabular-nums text-[#00D4FF] sm:text-4xl">
                {padCountdownUnit(countdown.hours)}
              </p>
              <p className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">
                Hours
              </p>
            </div>

            <span
              aria-hidden="true"
              className="pb-4 font-mono text-2xl font-bold text-[#00D4FF]/55"
            >
              :
            </span>

            <div className="min-w-[54px] text-center">
              <p className="font-mono text-3xl font-extrabold leading-none tracking-tight tabular-nums text-[#00D4FF] sm:text-4xl">
                {padCountdownUnit(countdown.minutes)}
              </p>
              <p className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">
                Mins
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenTrip(upcomingTrip.id)}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-3 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
          >
            <PlaneTakeoff className="h-4 w-4" />
            Open Trip
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
