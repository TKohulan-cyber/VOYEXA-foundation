import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Globe2, MapPin, Sparkles, X } from 'lucide-react';
import {
  computeTravelWallModel,
  renderTravelWallCanvas,
  TRAVEL_WALL_HEIGHT,
  TRAVEL_WALL_WIDTH,
} from '../lib/travelWall';
import { Destination, Trip, UserProfile } from '../types/voyexa';

interface TravelWallCardProps {
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  currentUserId?: string | null;
  onToast: (message: string) => void;
}

export const TravelWallCard: React.FC<TravelWallCardProps> = ({
  profile,
  trips,
  destinations,
  currentUserId = null,
  onToast,
}) => {
  const [wallOpen, setWallOpen] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const model = useMemo(
    () =>
      computeTravelWallModel({
        trips,
        destinations,
        travellerName: profile.displayName,
        travellerHandle: profile.username,
        currentUserId,
      }),
    [trips, destinations, profile.displayName, profile.username, currentUserId]
  );

  // Render 1200x900 Travel Wall asynchronously via requestAnimationFrame when opened
  useEffect(() => {
    if (!wallOpen || !canvasRef.current || model.pins.length === 0) return;
    const cancel = renderTravelWallCanvas(canvasRef.current, model);
    return cancel;
  }, [wallOpen, model]);

  const handleDownloadWall = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      onToast('Open Your Travel Wall first to render the 1200×900 heatmap.');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `voyexa-travel-wall-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onToast('Downloaded Your Travel Wall (1200×900 PNG) — ready to share!');
    } catch {
      onToast('Unable to export Travel Wall image in this browser.');
    }
  };

  return (
    <section
      aria-label="Your Travel Wall Photo Heatmap"
      className="voyexa-royal-card rounded-2xl p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-[0_0_16px_rgba(0,212,255,0.3)]">
            <Globe2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
              1200×900 Offline World Heatmap · $0.00 Local Canvas
            </p>
            <h3 className="mt-0.5 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Your Travel Wall
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Visualizes every country and region from your own VOYEXA trips with glowing Electric
              Cyan pins scaled by days spent there.
            </p>
            {model.pins.length > 0 && (
              <p className="mt-1.5 font-mono text-xs tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                {model.totalCountries} {model.totalCountries === 1 ? 'country' : 'countries'} ·{' '}
                {model.pins.length} {model.pins.length === 1 ? 'destination' : 'destinations'} ·{' '}
                {model.totalDays} {model.totalDays === 1 ? 'day' : 'days'} logged
              </p>
            )}
          </div>
        </div>

        {model.pins.length > 0 && (
          <button
            type="button"
            onClick={() => setWallOpen((prev) => !prev)}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
          >
            <Sparkles className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
            {wallOpen ? 'Hide Travel Wall' : 'Generate Travel Wall'}
          </button>
        )}
      </div>

      {/* Graceful Empty State when user has no recorded trips */}
      {model.pins.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-[#F5F7FA]/85 px-5 py-7 text-center dark:border-[#1E3A63] dark:bg-[#0B1F3B]/65">
          <MapPin className="mx-auto h-6 w-6 text-[#0284C7] dark:text-[#00D4FF]" />
          <p className="mt-2 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Your Travel Wall is waiting for your first journey
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Create a trip in My Trips to light up glowing cyan pins across your personal 1200×900
            world heatmap.
          </p>
        </div>
      ) : (
        wallOpen && (
          <div className="mt-5 space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-[#00D4FF]/30 bg-[#07152B] shadow-lg">
              <canvas
                ref={canvasRef}
                width={TRAVEL_WALL_WIDTH}
                height={TRAVEL_WALL_HEIGHT}
                aria-label="Your VOYEXA Travel Wall 1200x900 World Heatmap"
                className="block h-auto w-full"
              />
            </div>

            {/* Pin Legend & Actions */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                {model.pins.slice(0, 6).map((pin) => (
                  <span key={pin.destinationId} className="font-mono tabular-nums">
                    <strong className="text-[#0B1F3B] dark:text-[#F5F7FA]">{pin.name}</strong> ({pin.country}) · {pin.totalDays}d
                  </span>
                ))}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWallOpen(false)}
                  aria-label="Close Travel Wall preview"
                  className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300 dark:hover:bg-[#183864]"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDownloadWall}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                >
                  <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  Download Travel Wall
                </button>
              </div>
            </div>
          </div>
        )
      )}
    </section>
  );
};
