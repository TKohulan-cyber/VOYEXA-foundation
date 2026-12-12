import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  ConciergeBell,
  MapPin,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  createSandboxReservation,
  getDefaultReservationTime,
  SANDBOX_RESERVATION_DISCLAIMER,
} from '../lib/sandboxReservations';
import { Place, SandboxReservation, Trip } from '../types/voyexa';

interface SandboxReservationModalProps {
  place: Place | null;
  trips: Trip[];
  onSubmit: (reservation: SandboxReservation) => void;
  onClose: () => void;
}

export const SandboxReservationModal: React.FC<SandboxReservationModalProps> = ({
  place,
  trips,
  onSubmit,
  onClose,
}) => {
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  const [requestedDate, setRequestedDate] = useState<string>('');
  const [requestedTime, setRequestedTime] = useState<string>('19:00');
  const [partySize, setPartySize] = useState<number>(2);
  const [specialNotes, setSpecialNotes] = useState<string>('');

  // Sync smart defaults whenever a new provider place is opened
  useEffect(() => {
    if (!place) return;
    const matchingTrip =
      trips.find((t) => t.destinationId === place.destinationId) ?? trips[0] ?? null;
    setSelectedTripId(matchingTrip?.id ?? '');
    setRequestedDate(
      matchingTrip?.departureDate ?? new Date().toISOString().slice(0, 10)
    );
    setRequestedTime(getDefaultReservationTime(place.category));
    setPartySize(matchingTrip?.travellers ?? 2);
    setSpecialNotes('');
  }, [place, trips]);

  // Escape-to-close
  useEffect(() => {
    if (!place) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [place, onClose]);

  if (!place) return null;

  const handleTripChange = (nextTripId: string) => {
    setSelectedTripId(nextTripId);
    const chosen = trips.find((t) => t.id === nextTripId);
    if (chosen) {
      setRequestedDate(chosen.departureDate);
      setPartySize(chosen.travellers);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTripId || !requestedDate) return;

    const reservation = createSandboxReservation({
      tripId: selectedTripId,
      place,
      requestedDate,
      requestedTime,
      partySize,
      specialNotes,
    });
    onSubmit(reservation);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sandbox Reservation Request"
      onClick={onClose}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF]">
              <ConciergeBell className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                DEC-17 (0% Commission) · Release 5 Preview
              </p>
              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                Sandbox Reservation Request
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sandbox Reservation Request"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Provider Identity Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/80">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
              {place.category}
            </p>
            <h4 className="mt-0.5 font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {place.name}
            </h4>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              {place.address}
            </p>
          </div>

          {/* Mandatory DEC-17 Governance Disclosure */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <div>
              <p className="font-bold">{SANDBOX_RESERVATION_DISCLAIMER}</p>
              <p className="mt-0.5 opacity-90">
                Your request is saved locally as Pending Partner Review inside your Trip Workspace to preview the future concierge workflow at $0.00 cost.
              </p>
            </div>
          </div>

          {trips.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300">
              Create a trip in <strong>My Trips</strong> first so we can attach your Sandbox Reservation Request to your Trip Workspace.
            </div>
          ) : (
            <>
              <div>
                <label
                  htmlFor="sbx-res-trip"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Select Trip Workspace
                </label>
                <select
                  id="sbx-res-trip"
                  required
                  value={selectedTripId}
                  onChange={(e) => handleTripChange(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                >
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.departureDate} — {t.returnDate})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="sbx-res-date"
                    className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Date
                  </label>
                  <input
                    id="sbx-res-date"
                    type="date"
                    required
                    value={requestedDate}
                    onChange={(e) => setRequestedDate(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sbx-res-time"
                    className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Time
                  </label>
                  <input
                    id="sbx-res-time"
                    type="time"
                    required
                    value={requestedTime}
                    onChange={(e) => setRequestedTime(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sbx-res-party"
                    className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    <Users className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Party Size
                  </label>
                  <input
                    id="sbx-res-party"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={partySize}
                    onChange={(e) => setPartySize(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="sbx-res-notes"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Preferences (Optional · Non-binding)
                </label>
                <input
                  id="sbx-res-notes"
                  type="text"
                  maxLength={140}
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder="e.g., Quiet table, vegetarian preference, morning departure"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                />
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-[#1E3A63]">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0284C7] dark:text-[#00D4FF]">
              <ShieldCheck className="h-4 w-4" />
              Commission: 0% · $0.00 Sandbox
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#112A4D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={trips.length === 0 || !selectedTripId}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
              >
                <ConciergeBell className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                Save Sandbox Request
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
