import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  Clock,
  Info,
  ShieldCheck,
  Ticket,
  TrainFront,
} from 'lucide-react';
import { downloadTransitTicketICS } from '../lib/calendarExport';
import { getSimulatedTrainsForDestination } from '../lib/partnerAPIs';
import { SandboxReservation, Trip } from '../types/voyexa';

export type SimulatedTrainStatus = 'On Time' | 'Boarding' | 'Scheduled';

export const SIMULATED_TRAIN_TRACKER_LABEL =
  'Simulated Train Data (Sandbox Only - DEC-17)';

interface SimulatedTrainTrackerCardProps {
  trip: Trip;
  reservations: SandboxReservation[];
  onSearchTrains?: () => void;
  onToast?: (message: string) => void;
}

interface TrackedTrainViewModel {
  id: string;
  trainNumber: string;
  operator: string;
  serviceType: string;
  coachClass: string;
  originStation: string;
  originCode: string;
  destinationStation: string;
  destinationCode: string;
  departureTime: string;
  arrivalTime: string;
  durationLabel: string;
  platform: string;
  defaultStatus: SimulatedTrainStatus;
  sourceNote: string;
  requestedDate: string;
  referenceCode?: string;
  linkedReservation?: SandboxReservation;
  isConnectingCorridor?: boolean;
  corridorNote?: string;
}

const STATUS_OPTIONS: SimulatedTrainStatus[] = ['On Time', 'Boarding', 'Scheduled'];

function statusToneClasses(status: SimulatedTrainStatus): string {
  if (status === 'On Time') {
    return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-300';
  }
  if (status === 'Boarding') {
    return 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:border-violet-400/50 dark:bg-violet-400/20 dark:text-violet-300';
  }
  return 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300';
}

function statusDotClasses(status: SimulatedTrainStatus): string {
  if (status === 'On Time') return 'bg-emerald-500 dark:bg-emerald-400';
  if (status === 'Boarding') return 'bg-violet-600 dark:bg-violet-400';
  return 'bg-amber-500 dark:bg-amber-400';
}

export const SimulatedTrainTrackerCard: React.FC<SimulatedTrainTrackerCardProps> = ({
  trip,
  reservations,
  onSearchTrains,
  onToast,
}) => {
  const simulatedTrains = useMemo(
    () => getSimulatedTrainsForDestination(trip.destinationId, trip.travellers),
    [trip.destinationId, trip.travellers]
  );

  const trackedTrains = useMemo<TrackedTrainViewModel[]>(() => {
    const bookedTrainReservations = reservations.filter(
      (res) => res.tripId === trip.id && res.placeCategory === 'Train'
    );

    const primaryMock = simulatedTrains[0]?.trainDetails;

    if (bookedTrainReservations.length > 0) {
      return bookedTrainReservations.map((res, idx) => {
        const matchedMock =
          simulatedTrains[idx % Math.max(1, simulatedTrains.length)]?.trainDetails ??
          primaryMock;
        const routeMatch = res.placeName.match(/\b([A-Z]{2,4})\s*(?:->|→|-)\s*([A-Z]{2,4})\b/);

        return {
          id: res.id,
          trainNumber: matchedMock?.trainNumber ?? 'RAIL 204',
          operator: res.poweredByLabel
            ? `${res.placeName} (${res.poweredByLabel})`
            : matchedMock?.operator ?? 'VOYEXA Sandbox Rail',
          serviceType: matchedMock?.serviceType ?? 'Express Rail',
          coachClass: matchedMock?.coachClass ?? 'Standard Reserved',
          originStation: matchedMock?.originStation ?? 'Origin Rail Terminal',
          originCode: routeMatch?.[1] ?? matchedMock?.originCode ?? 'ORG',
          destinationStation: matchedMock?.destinationStation ?? 'Destination Rail Terminal',
          destinationCode: routeMatch?.[2] ?? matchedMock?.destinationCode ?? 'DST',
          departureTime: res.requestedTime || matchedMock?.departureTime || '09:00',
          arrivalTime: matchedMock?.arrivalTime ?? '11:45',
          durationLabel: matchedMock?.durationLabel ?? '2h 45m',
          platform: matchedMock?.platform ?? 'Track 4',
          defaultStatus: matchedMock?.simulatedStatus ?? 'On Time',
          sourceNote: `Linked to Sandbox Train Ticket · ${res.requestedDate}`,
          requestedDate: res.requestedDate,
          referenceCode: res.referenceCode,
          linkedReservation: res,
          isConnectingCorridor: matchedMock?.isConnectingCorridor,
          corridorNote: matchedMock?.corridorNote,
        };
      });
    }

    if (!primaryMock) return [];

    return [
      {
        id: `preview-train-${trip.id}-${primaryMock.trainNumber}`,
        trainNumber: primaryMock.trainNumber,
        operator: primaryMock.operator,
        serviceType: primaryMock.serviceType,
        coachClass: primaryMock.coachClass,
        originStation: primaryMock.originStation,
        originCode: primaryMock.originCode,
        destinationStation: primaryMock.destinationStation,
        destinationCode: primaryMock.destinationCode,
        departureTime: primaryMock.departureTime,
        arrivalTime: primaryMock.arrivalTime,
        durationLabel: primaryMock.durationLabel,
        platform: primaryMock.platform,
        defaultStatus: primaryMock.simulatedStatus,
        sourceNote: `Sandbox Rail Preview for ${trip.name} · ${trip.departureDate}`,
        requestedDate: trip.departureDate,
        isConnectingCorridor: primaryMock.isConnectingCorridor,
        corridorNote: primaryMock.corridorNote,
      },
    ];
  }, [reservations, simulatedTrains, trip.id, trip.name, trip.departureDate]);

  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, SimulatedTrainStatus>
  >({});

  if (trackedTrains.length === 0) return null;

  return (
    <section
      aria-label="Simulated Train Status Tracker"
      className="relative overflow-hidden rounded-3xl border border-violet-500/30 bg-white/85 p-5 shadow-[0_14px_38px_-14px_rgba(11,31,59,0.22)] backdrop-blur-xl dark:border-violet-400/30 dark:bg-[#112A4D]/85 dark:shadow-[0_16px_42px_-14px_rgba(0,0,0,0.65)] sm:p-6"
    >
      {/* Top accent line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B1F3B] via-[#7C3AED] to-[#00D4FF]"
      />

      {/* Header & Mandatory DEC-17 Non-Fabrication Notice */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-[#1E3A63]">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] ring-1 ring-violet-400/40">
            <TrainFront className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-violet-700 dark:text-violet-300">
              Rail &amp; Train Tracker
            </p>
            <h3 className="mt-0.5 font-display text-base font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-lg">
              {trip.name} Train Schedule &amp; Ticket Preview
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="note"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-1.5 font-mono text-[11px] font-bold text-amber-900 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
            <span>{SIMULATED_TRAIN_TRACKER_LABEL}</span>
          </div>

          {onSearchTrains && (
            <button
              type="button"
              onClick={onSearchTrains}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#00D4FF] px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
            >
              <Ticket className="h-3.5 w-3.5" />
              Search Train Tickets
            </button>
          )}
        </div>
      </div>

      {/* Tracked Train Cards */}
      <div className="mt-4 space-y-4">
        {trackedTrains.map((train) => {
          const activeStatus = statusOverrides[train.id] ?? train.defaultStatus;

          return (
            <article
              key={train.id}
              className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/85 sm:p-5"
            >
              {/* Top Row: Train Number + Operator + Service/Class + Status */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-extrabold tracking-wider text-[#0B1F3B] dark:text-[#00D4FF]">
                      {train.trainNumber}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {train.operator}
                    </span>
                    <span className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:border-violet-400/30 dark:bg-violet-400/15 dark:text-violet-300">
                      {train.serviceType} · {train.coachClass}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {train.sourceNote}
                    {train.referenceCode ? ` · REF ${train.referenceCode}` : ''}
                  </p>
                </div>

                <span
                  data-testid="simulated-train-status"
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

              {/* Honest Connecting Corridor Notice (Island / Non-Rail Regions) */}
              {train.isConnectingCorridor && train.corridorNote && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-900 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-200">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-300" />
                  <span>{train.corridorNote}</span>
                </div>
              )}

              {/* Origin -> Destination Rail Route Telemetry */}
              <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-slate-200/75 bg-white/90 px-4 py-3.5 dark:border-[#1E3A63] dark:bg-[#112A4D]/90">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <TrainFront className="h-3 w-3 text-violet-600 dark:text-violet-300" />
                    Departure Station
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {train.originCode}
                  </p>
                  <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                    {train.originStation}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-300">
                    {train.departureTime}
                  </p>
                </div>

                <div className="flex flex-col items-center text-center">
                  <div className="flex items-center gap-1.5 text-violet-600 dark:text-violet-300">
                    <span className="hidden h-px w-6 bg-violet-400/60 sm:inline-block" />
                    <ArrowRight className="h-4 w-4" />
                    <span className="hidden h-px w-6 bg-violet-400/60 sm:inline-block" />
                  </div>
                  <p className="mt-1 flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" />
                    {train.durationLabel}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Platform {train.platform}
                  </p>
                </div>

                <div className="min-w-0 text-right">
                  <p className="flex items-center justify-end gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Arrival Station
                    <TrainFront className="h-3 w-3 text-violet-600 dark:text-violet-300" />
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {train.destinationCode}
                  </p>
                  <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                    {train.destinationStation}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-300">
                    {train.arrivalTime}
                  </p>
                </div>
              </div>

              {/* Offline Sandbox Status Preview Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" />
                  Offline preview only — no live rail feed connected until DEC-17 approval.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const ticketRecord: SandboxReservation = train.linkedReservation ?? {
                        id: train.id,
                        tripId: trip.id,
                        placeId: train.id,
                        placeName: `${train.operator} · ${train.trainNumber} (${train.originCode} → ${train.destinationCode})`,
                        placeCategory: 'Train',
                        destinationId: trip.destinationId,
                        address: `${train.originStation} → ${train.destinationStation}`,
                        requestedDate: train.requestedDate,
                        requestedTime: train.departureTime,
                        partySize: trip.travellers,
                        specialNotes: `${train.serviceType} · ${train.coachClass} · Platform ${train.platform} · Simulated Status: ${activeStatus}`,
                        status: 'Pending Partner Review',
                        commissionPercent: 0,
                        isSandboxSimulation: true,
                        referenceCode: train.referenceCode ?? `PREVIEW-${train.trainNumber.replace(/\s+/g, '')}`,
                        createdAt: new Date().toISOString(),
                      };
                      downloadTransitTicketICS(ticketRecord, {
                        tripName: trip.name,
                        arrivalTime: train.arrivalTime,
                        durationLabel: train.durationLabel,
                        platform: train.platform,
                        operator: train.operator,
                        coachClass: train.coachClass,
                      });
                      onToast?.(`Train ${train.trainNumber} calendar (.ics) downloaded for offline viewing.`);
                    }}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#0284C7]/40 bg-[#00D4FF]/12 px-3 py-1.5 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/25 active:scale-95 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Export .ics
                  </button>

                  <div
                    role="group"
                    aria-label={`Preview simulated status for ${train.trainNumber}`}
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
                              [train.id]: statusOpt,
                            }))
                          }
                          aria-pressed={selected}
                          className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition-all active:scale-95 ${
                            selected
                              ? 'border-[#0B1F3B] bg-[#0B1F3B] text-[#00D4FF] dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                              : 'border-slate-200/80 bg-white text-slate-600 hover:border-violet-500/50 hover:text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300 dark:hover:border-violet-400/50 dark:hover:text-[#F5F7FA]'
                          }`}
                        >
                          {statusOpt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
