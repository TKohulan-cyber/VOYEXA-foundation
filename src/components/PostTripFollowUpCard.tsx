import React from 'react';
import { CalendarCheck2, PenSquare, Sparkles, X } from 'lucide-react';
import { PostTripFollowUpMatch } from '../lib/postTripFollowUp';

interface PostTripFollowUpCardProps {
  match: PostTripFollowUpMatch;
  onViewTripWrapped?: () => void;
  onWriteReview: () => void;
  onDismiss: (tripId: string) => void;
}

export const PostTripFollowUpCard: React.FC<PostTripFollowUpCardProps> = ({
  match,
  onViewTripWrapped,
  onWriteReview,
  onDismiss,
}) => {
  const { trip, daysSinceReturn, destinationName } = match;
  const daysLabel = daysSinceReturn === 1 ? '1 day ago' : `${daysSinceReturn} days ago`;

  return (
    <section
      aria-label={`Welcome back from ${destinationName}`}
      className="relative overflow-hidden rounded-2xl border border-[#00D4FF]/40 bg-gradient-to-br from-[#0B1F3B]/95 via-[#112A4D]/95 to-[#0D2545]/95 p-6 text-[#F5F7FA] shadow-xl backdrop-blur-md sm:p-7"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1 pr-10 lg:pr-4">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
            <CalendarCheck2 className="h-3.5 w-3.5" />
            <span className="tabular-nums">Welcome Back · Returned {daysLabel}</span>
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Welcome back from {destinationName}!
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">
            Hope <span className="font-semibold text-white">{trip.name}</span> (
            <span className="font-mono text-xs tabular-nums text-[#00D4FF]">
              {trip.departureDate} → {trip.returnDate}
            </span>
            ) brought unforgettable moments. Relive your highlights or share your hidden gems with
            the VOYEXA community.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onViewTripWrapped && (
            <button
              type="button"
              onClick={onViewTripWrapped}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              View Your Trip Wrapped
            </button>
          )}
          <button
            type="button"
            onClick={onWriteReview}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20 active:scale-95"
          >
            <PenSquare className="h-4 w-4 text-[#00D4FF]" />
            Write a Review
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(trip.id)}
        aria-label="Dismiss welcome back card"
        title="Dismiss welcome back card"
        className="voyexa-tap absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-95"
      >
        <X className="h-5 w-5" />
      </button>
    </section>
  );
};
