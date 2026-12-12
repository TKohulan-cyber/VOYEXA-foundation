import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  ShieldCheck,
} from 'lucide-react';
import { getSimulatedFlightsForDestination } from '../lib/partnerAPIs';
import { SandboxReservation, Trip } from '../types/voyexa';

export type SimulatedFlightStatus = 'On Time' | 'Boarding' | 'Scheduled';

export const SIMULATED_FLIGHT_TRACKER_LABEL =
  'Simulated Flight Data (Sandbox Only - DEC-17)';

interface SimulatedFlightTrackerCardProps {
  trip: Trip;
  reservations: SandboxReservation[];
}

interface TrackedFlightViewModel {
  id: string;
  flightNumber: string;
  airline: string;
  originCode: string;
  destinationCode: string;
  departureTime: string;
  arrivalTime: string;
  durationLabel: string;
  gate: string;
  defaultStatus: SimulatedFlightStatus;
  sourceNote: string;
  referenceCode?: string;
}

const STATUS_OPTIONS: SimulatedFlightStatus[] = ['On Time', 'Boarding', 'Scheduled'];

function statusToneClasses(status: SimulatedFlightStatus): string {
  if (status === 'On Time') {
    return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-300';
  }
  if (status === 'Boarding') {
    return 'border-[#0284C7]/40 bg-[#00D4FF]/15 text-[#0284C7] dark:border-[#00D4FF]/50 dark:bg-[#00D4FF]/20 dark:text-[#00D4FF]';
  }
  return 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300';
}

function statusDotClasses(status: SimulatedFlightStatus): string {
  if (status === 'On Time') return 'bg-emerald-500 dark:bg-emerald-400';
  if (status === 'Boarding') return 'bg-[#0284C7] dark:bg-[#00D4FF]';
  return 'bg-amber-500 dark:bg-amber-400';
}

export const SimulatedFlightTrackerCard: React.FC<SimulatedFlightTrackerCardProps> = ({
  trip,
  reservations,
}) => {
  const simulatedFlights = useMemo(
    () => getSimulatedFlightsForDestination(trip.destinationId, trip.travellers),
    [trip.destinationId, trip.travellers]
  );

  const trackedFlights = useMemo<TrackedFlightViewModel[]>(() => {
    const bookedFlightReservations = reservations.filter(
      (res) => res.tripId === trip.id && res.placeCategory === 'Flight'
    );

    const primaryMock = simulatedFlights[0]?.flightDetails;

    if (bookedFlightReservations.length > 0) {
      return bookedFlightReservations.map((res, idx) => {
        const matchedMock =
          simulatedFlights[idx % Math.max(1, simulatedFlights.length)]?.flightDetails ??
          primaryMock;
        const flightNumberMatch = res.placeName.match(/\b([A-Z]{2}\s?\d{2,4})\b/);
        const routeMatch = res.placeName.match(/\b([A-Z]{3})\s*(?:->|→|-)\s*([A-Z]{3})\b/);

        return {
          id: res.id,
          flightNumber: flightNumberMatch?.[1] ?? matchedMock?.flightNumber ?? 'VX 104',
          airline: res.poweredByLabel
            ? `${res.placeName} (${res.poweredByLabel})`
            : matchedMock?.airline ?? 'VOYEXA Sandbox Air',
          originCode: routeMatch?.[1] ?? matchedMock?.originCode ?? 'LHR',
          destinationCode: routeMatch?.[2] ?? matchedMock?.destinationCode ?? 'INT',
          departureTime: res.requestedTime || matchedMock?.departureTime || '08:30',
          arrivalTime: matchedMock?.arrivalTime ?? '16:45',
          durationLabel: matchedMock?.durationLabel ?? '8h 15m',
          gate: matchedMock?.gate ?? 'B14',
          defaultStatus: matchedMock?.simulatedStatus ?? 'On Time',
          sourceNote: `Linked to Sandbox Flight Ticket · ${res.requestedDate}`,
          referenceCode: res.referenceCode,
        };
      });
    }

    if (!primaryMock) return [];

    return [
      {
        id: `preview-${trip.id}-${primaryMock.flightNumber}`,
        flightNumber: primaryMock.flightNumber,
        airline: primaryMock.airline,
        originCode: primaryMock.originCode,
        destinationCode: primaryMock.destinationCode,
        departureTime: primaryMock.departureTime,
        arrivalTime: primaryMock.arrivalTime,
        durationLabel: primaryMock.durationLabel,
        gate: primaryMock.gate,
        defaultStatus: primaryMock.simulatedStatus,
        sourceNote: `Sandbox Flight Preview for ${trip.name} · ${trip.departureDate}`,
      },
    ];
  }, [reservations, simulatedFlights, trip.id, trip.name, trip.departureDate]);

  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, SimulatedFlightStatus>
  >({});

  if (trackedFlights.length === 0) return null;

  return (
    <section
      aria-label="Simulated Flight Status Tracker"
      className="relative overflow-hidden rounded-3xl border border-[#00D4FF]/35 bg-white/85 p-5 shadow-[0_14px_38px_-14px_rgba(11,31,59,0.22)] backdrop-blur-xl dark:border-[#00D4FF]/30 dark:bg-[#112A4D]/85 dark:shadow-[0_16px_42px_-14px_rgba(0,0,0,0.65)] sm:p-6"
    >
      {/* Top accent line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B1F3B] via-[#00D4FF] to-[#0B1F3B]"
      />

      {/* Header & Mandatory DEC-17 Non-Fabrication Notice */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-[#1E3A63]">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] ring-1 ring-[#00D4FF]/35">
            <Plane className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
              Flight Tracker
            </p>
            <h3 className="mt-0.5 font-display text-base font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-lg">
              {trip.name} Flight Status Preview
            </h3>
          </div>
        </div>

        <div
          role="note"
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-1.5 font-mono text-[11px] font-bold text-amber-900 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
          <span>{SIMULATED_FLIGHT_TRACKER_LABEL}</span>
        </div>
      </div>

      {/* Tracked Flight Cards */}
      <div className="mt-4 space-y-4">
        {trackedFlights.map((flight) => {
          const activeStatus = statusOverrides[flight.id] ?? flight.defaultStatus;

          return (
            <article
              key={flight.id}
              className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/85 sm:p-5"
            >
              {/* Top Row: Flight Number + Airline + Live-Style Simulated Status */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-extrabold tracking-wider text-[#0B1F3B] dark:text-[#00D4FF]">
                      {flight.flightNumber}
                    </span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {flight.airline}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {flight.sourceNote}
                    {flight.referenceCode ? ` · REF ${flight.referenceCode}` : ''}
                  </p>
                </div>

                <span
                  data-testid="simulated-flight-status"
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider ${statusToneClasses(
                    activeStatus
                  )}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${statusDotClasses(activeStatus)}`}
                  />
                  {activeStatus}
                </span>
              </div>

              {/* Origin -> Destination Route Telemetry */}
              <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-slate-200/75 bg-white/90 px-4 py-3.5 dark:border-[#1E3A63] dark:bg-[#112A4D]/90">
                <div>
                  <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <PlaneTakeoff className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                    Origin
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {flight.originCode}
                  </p>
                  <p className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-300">
                    {flight.departureTime}
                  </p>
                </div>

                <div className="flex flex-col items-center text-center">
                  <div className="flex items-center gap-1.5 text-[#0284C7] dark:text-[#00D4FF]">
                    <span className="hidden h-px w-6 bg-[#00D4FF]/50 sm:inline-block" />
                    <ArrowRight className="h-4 w-4" />
                    <span className="hidden h-px w-6 bg-[#00D4FF]/50 sm:inline-block" />
                  </div>
                  <p className="mt-1 flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" />
                    {flight.durationLabel}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Gate {flight.gate}
                  </p>
                </div>

                <div className="text-right">
                  <p className="flex items-center justify-end gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Destination
                    <PlaneLanding className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {flight.destinationCode}
                  </p>
                  <p className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-300">
                    {flight.arrivalTime}
                  </p>
                </div>
              </div>

              {/* Offline Sandbox Status Preview Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                  Offline preview only — no live aviation feed connected until DEC-17 approval.
                </p>
                <div
                  role="group"
                  aria-label={`Preview simulated status for ${flight.flightNumber}`}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {STATUS_OPTIONS.map((statusOpt) => {
                    const selected = activeStatus === statusOpt;
                    return (
                      <button
                        key={statusOpt}
                        type="button"
                        onClick={() =>
                          setStatusOverrides((prev) => ({
                            ...prev,
                            [flight.id]: statusOpt,
                          }))
                        }
                        aria-pressed={selected}
                        className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition-all active:scale-95 ${
                          selected
                            ? 'border-[#0B1F3B] bg-[#0B1F3B] text-[#00D4FF] dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                            : 'border-slate-200/80 bg-white text-slate-600 hover:border-[#0284C7]/50 hover:text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300 dark:hover:border-[#00D4FF]/50 dark:hover:text-[#F5F7FA]'
                        }`}
                      >
                        {statusOpt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
