import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Laptop,
  Map as MapIcon,
  PlugZap,
  Volume1,
  Wifi,
} from 'lucide-react';
import {
  NOMAD_CHECKIN_OFFLINE_LABEL,
  NOMAD_SPOTS,
} from '../data/nomadSpots';
import { Destination, NomadCheckInRecord, NomadSpot } from '../types/voyexa';

interface NomadHubExploreCardProps {
  destinations: Destination[];
  selectedDestinationId?: string | null;
  checkIns: Record<string, NomadCheckInRecord>;
  onToggleCheckIn: (spot: NomadSpot) => void;
  onOpenNomadHubOnMap: (destinationId?: string) => void;
}

export const NomadHubExploreCard: React.FC<NomadHubExploreCardProps> = ({
  destinations,
  selectedDestinationId = null,
  checkIns,
  onToggleCheckIn,
  onOpenNomadHubOnMap,
}) => {
  const [filterDestId, setFilterDestId] = useState<string>(
    selectedDestinationId || destinations[0]?.id || 'kyoto'
  );

  const activeDestId = selectedDestinationId || filterDestId;
  const activeDest = useMemo(
    () => destinations.find((d) => d.id === activeDestId) ?? destinations[0],
    [destinations, activeDestId]
  );

  const visibleSpots = useMemo(
    () => NOMAD_SPOTS.filter((spot) => spot.destinationId === activeDestId),
    [activeDestId]
  );

  const checkedInCount = Object.keys(checkIns).length;

  return (
    <section
      aria-label="Nomad Hub Remote Workspaces"
      className="voyexa-royal-card overflow-hidden rounded-2xl border border-[#00D4FF]/35 bg-gradient-to-br from-[#0B1F3B]/95 via-[#0E284D]/95 to-[#0B1F3B] p-6 text-[#F5F7FA] shadow-xl backdrop-blur-md"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#00D4FF]">
              <Laptop className="h-3.5 w-3.5" />
              Nomad Hub · Digital Nomad Workspace
            </span>
            <span className="inline-flex items-center rounded-full border border-[#00D4FF]/35 bg-[#00D4FF]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#00D4FF]">
              {NOMAD_CHECKIN_OFFLINE_LABEL}
            </span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-extrabold tracking-tight text-white">
            Work-Ready Spaces in {activeDest?.name ?? 'Your Destination'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Curated offline co-working spaces, quiet cafés, and libraries with Wi-Fi ratings, noise levels, and power outlet access. Your check-ins stay local on this device ({checkedInCount} active).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!selectedDestinationId && (
            <select
              aria-label="Choose destination for Nomad Hub"
              value={filterDestId}
              onChange={(e) => setFilterDestId(e.target.value)}
              className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md focus:border-[#00D4FF] focus:outline-none"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#0B1F3B] text-white">
                  {d.name}, {d.country}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => onOpenNomadHubOnMap(activeDestId)}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
          >
            <MapIcon className="h-4 w-4" />
            Open Nomad Hub Map
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {visibleSpots.map((spot) => {
          const checkIn = checkIns[spot.id];
          const isCheckedIn = Boolean(checkIn);
          return (
            <article
              key={spot.id}
              className={`flex flex-col justify-between rounded-xl border p-4 backdrop-blur-md transition-all ${
                isCheckedIn
                  ? 'border-[#00D4FF]/65 bg-[#00D4FF]/12 shadow-md'
                  : 'border-white/12 bg-white/6 hover:border-[#00D4FF]/35'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#00D4FF]">
                    {spot.spotType}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums text-emerald-300">
                    <Wifi className="h-3 w-3" />
                    {spot.wifiLabel}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-sm font-bold text-white">
                  {spot.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {spot.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-200">
                  <span className="inline-flex items-center gap-1">
                    <Volume1 className="h-3.5 w-3.5 text-[#00D4FF]" />
                    Noise: <strong>{spot.noiseLevel}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <PlugZap className="h-3.5 w-3.5 text-[#00D4FF]" />
                    Power: <strong>{spot.powerOutlets}</strong>
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                {isCheckedIn && (
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#00D4FF]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      I&apos;m working here · {NOMAD_CHECKIN_OFFLINE_LABEL}
                    </span>
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onToggleCheckIn(spot)}
                  aria-pressed={isCheckedIn}
                  className={`voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                    isCheckedIn
                      ? 'border border-[#00D4FF]/60 bg-[#00D4FF] text-[#0B1F3B] hover:bg-[#38E1FF]'
                      : 'border border-white/20 bg-white/10 text-white hover:border-[#00D4FF]/55 hover:bg-white/15'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isCheckedIn ? "Checked In (I'm working here)" : 'Check In'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
