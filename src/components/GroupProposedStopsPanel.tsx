import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Plus,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Vote,
} from 'lucide-react';
import {
  ItineraryItem,
  Place,
  ProposedStop,
  ProposedStopCategory,
  Trip,
} from '../types/voyexa';

interface GroupProposedStopsPanelProps {
  trip: Trip;
  totalDays: number;
  currentUserId: string;
  currentUserName: string;
  destinationPlaces: Place[];
  proposedStops: ProposedStop[];
  onProposeStop: (
    trip: Trip,
    input: {
      title: string;
      category: ProposedStopCategory;
      dayNumber: number;
      notes: string;
      placeId?: string;
    }
  ) => Promise<void> | void;
  onVoteStop: (
    trip: Trip,
    stop: ProposedStop,
    voteType: 'up' | 'down'
  ) => Promise<void> | void;
  onDeleteProposedStop: (tripId: string, stopId: string) => Promise<void> | void;
  onPromoteToItinerary: (item: ItineraryItem) => void;
}

const CATEGORIES: ProposedStopCategory[] = [
  'Attraction',
  'Meal',
  'Accommodation',
  'Transport',
  'Activity',
  'Hidden Gem',
];

export const GroupProposedStopsPanel: React.FC<GroupProposedStopsPanelProps> = ({
  trip,
  totalDays,
  currentUserId,
  destinationPlaces,
  proposedStops,
  onProposeStop,
  onVoteStop,
  onDeleteProposedStop,
  onPromoteToItinerary,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProposedStopCategory>('Attraction');
  const [dayNumber, setDayNumber] = useState<number>(1);
  const [notes, setNotes] = useState('');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [promotedIds, setPromotedIds] = useState<Record<string, boolean>>({});

  const isTripOwner = trip.ownerId === currentUserId;

  const sortedStops = useMemo(() => {
    return [...proposedStops]
      .filter((s) => s.tripId === trip.id)
      .sort((a, b) => {
        const scoreA = a.upvoterUids.length - a.downvoterUids.length;
        const scoreB = b.upvoterUids.length - b.downvoterUids.length;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [proposedStops, trip.id]);

  const handleQuickPickPlace = (placeId: string) => {
    setSelectedPlaceId(placeId);
    const place = destinationPlaces.find((p) => p.id === placeId);
    if (!place) return;
    setTitle(place.name);
    if (place.category === 'Restaurant' || place.category === 'Food Delivery') {
      setCategory('Meal');
    } else if (place.category === 'Hotel') {
      setCategory('Accommodation');
    } else if (place.category === 'Transport') {
      setCategory('Transport');
    } else {
      setCategory('Attraction');
    }
    setNotes(place.description.slice(0, 180));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    try {
      await onProposeStop(trip, {
        title: cleaned,
        category,
        dayNumber: Math.max(1, Math.min(totalDays, dayNumber)),
        notes: notes.trim(),
        placeId: selectedPlaceId || undefined,
      });
      setTitle('');
      setNotes('');
      setSelectedPlaceId('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (stop: ProposedStop, voteType: 'up' | 'down') => {
    if (votingId === stop.id) return;
    setVotingId(stop.id);
    try {
      await onVoteStop(trip, stop, voteType);
    } finally {
      setVotingId(null);
    }
  };

  const handlePromote = (stop: ProposedStop) => {
    const place = destinationPlaces.find(
      (p) => p.name.toLowerCase() === stop.title.toLowerCase()
    );
    const mappedType: ItineraryItem['itemType'] =
      stop.category === 'Hidden Gem' ? 'Attraction' : stop.category;
    const item: ItineraryItem = {
      id: `itin-vote-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      tripId: trip.id,
      placeId: place?.id,
      title: stop.title,
      itemType: mappedType,
      dayNumber: Math.max(1, Math.min(totalDays, stop.dayNumber)),
      sortOrder: 99,
      startTime: '11:00',
      notes: stop.notes
        ? `${stop.notes} (Group voted: +${stop.upvoterUids.length} / -${stop.downvoterUids.length})`
        : `Approved by group vote (+${stop.upvoterUids.length} / -${stop.downvoterUids.length}).`,
      latitude: place?.latitude,
      longitude: place?.longitude,
      source: 'Community',
    };
    onPromoteToItinerary(item);
    setPromotedIds((prev) => ({ ...prev, [stop.id]: true }));
  };

  return (
    <div className="lg:col-span-12 rounded-3xl border border-white/60 bg-white/85 p-5 shadow-md shadow-[#0B1F3B]/5 backdrop-blur-md dark:border-slate-700/70 dark:bg-[#0B1F3B]/80 dark:shadow-black/30 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] shadow-sm dark:bg-[#00D4FF]/15">
            <Vote className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-lg">
                Proposed Stops &amp; Group Voting
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#00D4FF]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#0B1F3B] dark:text-[#00D4FF]">
                {sortedStops.length} {sortedStops.length === 1 ? 'Proposal' : 'Proposals'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Suggest new places for the group to upvote or downvote in real time via Firestore. Highest-voted ideas rise to the top.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          {trip.containsMinor
            ? 'Minor Peer-Only Voting (<18)'
            : 'Adult-Only Voting (18+)'}
        </span>
      </div>

      {/* Suggest a Stop Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-5 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 dark:border-slate-700/80 dark:bg-[#112A4D]/60"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1F3B] dark:text-[#00D4FF]">
            <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" />
            Propose a New Stop
          </span>
          {destinationPlaces.length > 0 && (
            <select
              aria-label="Quick-pick a destination place"
              value={selectedPlaceId}
              onChange={(e) => handleQuickPickPlace(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0B1F3B] outline-none focus:border-[#00D4FF] dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-slate-100"
            >
              <option value="">Quick-pick from catalog places...</option>
              {destinationPlaces.slice(0, 12).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.category})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label
              htmlFor="proposed-stop-title"
              className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              Place or activity name
            </label>
            <input
              id="proposed-stop-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Sunset matcha tasting in Uji"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3B] outline-none focus:border-[#00D4FF] dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-white dark:placeholder-slate-400"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="proposed-stop-category"
              className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              Category
            </label>
            <select
              id="proposed-stop-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ProposedStopCategory)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0B1F3B] outline-none focus:border-[#00D4FF] dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="proposed-stop-day"
              className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              Target Day
            </label>
            <select
              id="proposed-stop-day"
              value={dayNumber}
              onChange={(e) => setDayNumber(Number(e.target.value))}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm tabular-nums text-[#0B1F3B] outline-none focus:border-[#00D4FF] dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-white"
            >
              {Array.from({ length: Math.max(1, totalDays) }, (_, idx) => idx + 1).map((d) => (
                <option key={d} value={d}>
                  Day {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={!title.trim() || submitting}
              className="voyexa-tap inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#13325C] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DFFF]"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Adding...' : 'Propose'}
            </button>
          </div>

          <div className="sm:col-span-12">
            <label
              htmlFor="proposed-stop-notes"
              className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              Why should the group go? (Optional)
            </label>
            <input
              id="proposed-stop-notes"
              type="text"
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Great for sunset photos, near the train station, vegetarian options..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-[#0B1F3B] outline-none focus:border-[#00D4FF] dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-white dark:placeholder-slate-400"
            />
          </div>
        </div>
      </form>

      {/* Proposed Stops List */}
      <div className="mt-5 space-y-3">
        {sortedStops.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/80 bg-[#F5F7FA]/60 px-5 py-8 text-center dark:border-slate-700 dark:bg-[#0B1F3B]/50">
            <Vote className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
            <p className="mt-2 text-sm font-semibold text-[#0B1F3B] dark:text-slate-200">
              No proposed stops yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Propose your first stop above so everyone in this shared trip can vote on it.
            </p>
          </div>
        ) : (
          sortedStops.map((stop) => {
            const hasUpvoted = stop.upvoterUids.includes(currentUserId);
            const hasDownvoted = stop.downvoterUids.includes(currentUserId);
            const upCount = stop.upvoterUids.length;
            const downCount = stop.downvoterUids.length;
            const netScore = upCount - downCount;
            const canDelete = isTripOwner || stop.proposedByUid === currentUserId;
            const isPromoted = Boolean(promotedIds[stop.id]);

            return (
              <article
                key={stop.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm transition hover:border-[#00D4FF]/50 dark:border-slate-700/80 dark:bg-[#112A4D]/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#0B1F3B] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tabular-nums text-[#00D4FF] dark:bg-[#00D4FF]/20">
                      Day {stop.dayNumber}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {stop.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                        netScore > 0
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : netScore < 0
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-200/70 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Score {netScore > 0 ? `+${netScore}` : netScore}
                    </span>
                  </div>

                  <h4 className="mt-1.5 font-heading text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {stop.title}
                  </h4>

                  {stop.notes && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {stop.notes}
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Suggested by{' '}
                    <span className="font-semibold text-[#0B1F3B] dark:text-slate-200">
                      {stop.proposedByName}
                    </span>
                  </p>
                </div>

                {/* Voting & Actions */}
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <button
                    type="button"
                    disabled={votingId === stop.id}
                    onClick={() => void handleVote(stop, 'up')}
                    aria-pressed={hasUpvoted}
                    aria-label={`Upvote ${stop.title} (${upCount} upvotes)`}
                    className={`voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-xs font-bold tabular-nums transition active:scale-95 ${
                      hasUpvoted
                        ? 'border-[#00D4FF] bg-[#00D4FF]/20 text-[#0B1F3B] shadow-sm dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        : 'border-slate-200 bg-[#F5F7FA] text-slate-700 hover:border-[#00D4FF]/60 hover:text-[#0B1F3B] dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-slate-200'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    <span>{upCount}</span>
                  </button>

                  <button
                    type="button"
                    disabled={votingId === stop.id}
                    onClick={() => void handleVote(stop, 'down')}
                    aria-pressed={hasDownvoted}
                    aria-label={`Downvote ${stop.title} (${downCount} downvotes)`}
                    className={`voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-xs font-bold tabular-nums transition active:scale-95 ${
                      hasDownvoted
                        ? 'border-rose-500 bg-rose-500/15 text-rose-700 shadow-sm dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-200'
                        : 'border-slate-200 bg-[#F5F7FA] text-slate-700 hover:border-rose-400/60 hover:text-rose-700 dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-slate-200'
                    }`}
                  >
                    <ThumbsDown className="h-4 w-4" />
                    <span>{downCount}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isPromoted}
                    onClick={() => handlePromote(stop)}
                    className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#0B1F3B]/15 bg-[#0B1F3B] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#13325C] active:scale-95 disabled:opacity-60 dark:border-[#00D4FF]/30 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    <span>{isPromoted ? 'Added' : `Add to Day ${stop.dayNumber}`}</span>
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void onDeleteProposedStop(trip.id, stop.id)}
                      aria-label={`Delete proposal ${stop.title}`}
                      className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-300 hover:text-rose-600 active:scale-95 dark:border-slate-700 dark:bg-[#0B1F3B] dark:text-slate-400 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
