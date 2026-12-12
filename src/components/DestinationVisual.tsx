import React from 'react';
import { Destination } from '../types/voyexa';

interface DestinationVisualProps {
  destination: Destination;
  className?: string;
  showCoordinates?: boolean;
  scrim?: boolean;
}

export const DestinationVisual: React.FC<DestinationVisualProps> = ({
  destination,
  className = 'h-48 w-full',
  showCoordinates = false,
  scrim = false,
}) => {
  const [c1, c2, c3] = destination.visualPalette;
  const latLabel = `${Math.abs(destination.latitude).toFixed(2)}°${destination.latitude >= 0 ? 'N' : 'S'}`;
  const lonLabel = `${Math.abs(destination.longitude).toFixed(2)}°${destination.longitude >= 0 ? 'E' : 'W'}`;

  if (destination.coverImage) {
    return (
      <div className={`relative overflow-hidden bg-[#0B1F3B] ${className}`}>
        <img
          src={destination.coverImage}
          alt={`${destination.name}, ${destination.country}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {scrim && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1F3B]/80 via-[#0B1F3B]/25 to-transparent" />
        )}
        {showCoordinates && (
          <span className="pointer-events-none absolute right-3 top-3 font-mono text-[11px] tracking-wider text-white/85 drop-shadow">
            {latLabel} · {lonLabel}
          </span>
        )}
      </div>
    );
  }

  // Bespoke editorial cartographic canvas for destinations without bundled photography
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${c1} 0%, ${c2} 58%, ${c3} 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 400 260"
        preserveAspectRatio="none"
      >
        <path
          d="M-20 190 Q 90 120, 200 175 T 420 140"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
        <path
          d="M-20 225 Q 110 155, 220 205 T 420 175"
          fill="none"
          stroke="#00D4FF"
          strokeWidth="1"
        />
        <path
          d="M-20 150 Q 80 85, 195 135 T 420 100"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.8"
          strokeDasharray="4 6"
        />
        <circle cx="320" cy="70" r="46" fill="none" stroke="#FFFFFF" strokeWidth="0.8" />
        <circle cx="320" cy="70" r="24" fill="none" stroke="#00D4FF" strokeWidth="0.8" />
      </svg>
      <div className="absolute inset-0 flex flex-col justify-between p-4 text-white">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
          <span>{destination.region}</span>
          <span className="font-mono">
            {latLabel} · {lonLabel}
          </span>
        </div>
        <div>
          <p className="font-display text-lg font-bold tracking-tight text-white/95">
            {destination.name}
          </p>
          <p className="text-xs text-white/75">{destination.country}</p>
        </div>
      </div>
      {scrim && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1F3B]/65 via-transparent to-transparent" />
      )}
    </div>
  );
};
