import React from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Clock,
  ConciergeBell,
  MapPin,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import {
  downloadTransitTicketICS,
  downloadTransitTicketsBundleICS,
  isTrainOrBusReservation,
} from '../lib/calendarExport';
import { DEC_17_COMMERCIAL_DISCLAIMER } from '../lib/commercialHub';
import {
  SANDBOX_RESERVATION_DISCLAIMER,
  SANDBOX_RESERVATION_STATUS_BADGE,
} from '../lib/sandboxReservations';
import { FlightPriceWatch } from '../lib/flightPriceWatcher';
import { FxRatesSnapshot, Place, SandboxReservation, Trip } from '../types/voyexa';
import { FlightPriceWatcherCard } from './FlightPriceWatcherCard';
import { SimulatedFlightTrackerCard } from './SimulatedFlightTrackerCard';
import { SimulatedTrainTrackerCard } from './SimulatedTrainTrackerCard';

interface TripReservationsPanelProps {
  trip: Trip;
  reservations: SandboxReservation[];
  bookablePlaces?: Place[];
  flightWatches?: FlightPriceWatch[];
  fxRates?: FxRatesSnapshot;
  displayCurrency?: string;
  onUpdateFlightWatches?: (nextWatches: FlightPriceWatch[]) => void;
  onBookWatchedFlight?: (watch: FlightPriceWatch) => void;
  onToast?: (message: string) => void;
  onOpenPartnerBooking?: (place: Place) => void;
  onDeleteReservation: (reservationId: string) => void;
}

export const TripReservationsPanel: React.FC<TripReservationsPanelProps> = ({
  trip,
  reservations,
  bookablePlaces = [],
  flightWatches,
  fxRates,
  displayCurrency = 'USD',
  onUpdateFlightWatches,
  onBookWatchedFlight,
  onToast,
  onOpenPartnerBooking,
  onDeleteReservation,
}) => {
  const tripReservations = reservations
    .filter((r) => r.tripId === trip.id)
    .sort((a, b) => a.requestedDate.localeCompare(b.requestedDate));

  const transitTicketReservations = tripReservations.filter((r) =>
    isTrainOrBusReservation(r)
  );

  return (
    <div className="space-y-5">
      {/* DEC-17 Governance Banner */}
      <div className="voyexa-royal-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Concierge Reservation Simulator (DEC-17 · 0% Commission)
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {SANDBOX_RESERVATION_DISCLAIMER} {DEC_17_COMMERCIAL_DISCLAIMER}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {transitTicketReservations.length > 0 && (
            <button
              type="button"
              onClick={() => {
                downloadTransitTicketsBundleICS(transitTicketReservations, trip.name);
                onToast?.(
                  `Exported ${transitTicketReservations.length} train & bus ${
                    transitTicketReservations.length === 1 ? 'ticket' : 'tickets'
                  } as .ics for offline calendar viewing.`
                );
              }}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Export Train &amp; Bus (.ics)
            </button>
          )}
          <span className="font-mono text-xs font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
            {tripReservations.length}{' '}
            {tripReservations.length === 1 ? 'Sandbox Request' : 'Sandbox Requests'}
          </span>
        </div>
      </div>

      {/* Stage 6D: Simulated Flight Status Tracker (DEC-17 Sandbox Only) */}
      <SimulatedFlightTrackerCard trip={trip} reservations={tripReservations} />

      {/* Simulated Rail & Train Status Tracker (DEC-17 Sandbox Only) */}
      <SimulatedTrainTrackerCard
        trip={trip}
        reservations={tripReservations}
        onToast={onToast}
        onSearchTrains={
          onOpenPartnerBooking
            ? () => {
                const existingTrainPlace = bookablePlaces.find(
                  (p) => p.destinationId === trip.destinationId && p.category === 'Train'
                );
                onOpenPartnerBooking(
                  existingTrainPlace ?? {
                    id: `train-search-${trip.destinationId}`,
                    destinationId: trip.destinationId,
                    name: `${trip.name} Rail & Train Tickets`,
                    category: 'Train',
                    description: 'Simulated sandbox rail timetable and ticket search (DEC-17).',
                    address: `${trip.name} Central Railway Terminal`,
                    latitude: 0,
                    longitude: 0,
                    website: 'https://www.expedia.com/',
                    openingHours: 'Daily 05:30–23:30',
                    infoSource: 'Partner-provided',
                    listingStatus: 'Published',
                  }
                );
              }
            : undefined
        }
      />

      {/* Flight Price Watcher & Estimated Savings Alerts (DEC-17 Sandbox Only) */}
      {flightWatches && fxRates && onUpdateFlightWatches && (
        <FlightPriceWatcherCard
          trip={trip}
          watches={flightWatches}
          fxRates={fxRates}
          displayCurrency={displayCurrency}
          onUpdateWatches={onUpdateFlightWatches}
          onBookWatchedFlight={onBookWatchedFlight}
          onToast={onToast}
        />
      )}

      {tripReservations.length === 0 ? (
        <div className="voyexa-royal-card rounded-2xl px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF]">
            <ConciergeBell className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            No Sandbox Reservation Requests for {trip.name} yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Browse flights, trains, hotels, restaurants, or local guides in <strong>Explore</strong> or tap a pin on the <strong>Global Map</strong>, then choose <strong>Request Reservation</strong> or <strong>Book Now</strong> to preview a boarding-pass ticket here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {tripReservations.map((res) => (
            <article
              key={res.id}
              className="overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-white shadow-lg dark:border-[#1E3A63] dark:bg-[#112A4D]"
            >
              {/* Boarding Pass Top Stub (Deep Royal Navy) */}
              <div className="relative bg-[#0B1F3B] px-5 py-4 text-white">
                <div className="absolute inset-x-0 top-0 h-1 bg-[#00D4FF]" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
                      {res.ticketType === 'Sandbox Booking Confirmation'
                        ? 'VOYEXA · SANDBOX BOOKING CONFIRMATION'
                        : 'VOYEXA · SANDBOX RESERVATION REQUEST'}
                    </p>
                    <p className="mt-1 font-mono text-xs font-semibold text-slate-300">
                      REF: {res.referenceCode} · {res.placeCategory.toUpperCase()}
                      {res.poweredByLabel ? ` · ${res.poweredByLabel}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#00D4FF]">
                    {res.ticketType === 'Sandbox Booking Confirmation'
                      ? 'Confirmed (Sandbox · $0.00)'
                      : SANDBOX_RESERVATION_STATUS_BADGE}
                  </span>
                </div>
              </div>

              {/* Perforated Boarding-Pass Divider */}
              <div className="relative flex items-center bg-white dark:bg-[#112A4D]">
                <span className="-ml-3 h-6 w-6 rounded-full border border-slate-200 bg-[#F5F7FA] dark:border-[#1E3A63] dark:bg-[#0B1F3B]" />
                <div className="mx-2 flex-1 border-t-2 border-dashed border-slate-200 dark:border-[#1E3A63]" />
                <span className="-mr-3 h-6 w-6 rounded-full border border-slate-200 bg-[#F5F7FA] dark:border-[#1E3A63] dark:bg-[#0B1F3B]" />
              </div>

              {/* Ticket Body */}
              <div className="space-y-4 px-5 pb-5 pt-3">
                <div>
                  <h4 className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {res.placeName}
                  </h4>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                    {res.address}
                  </p>
                </div>

                {/* Boarding Pass Telemetry Cells */}
                <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
                  <div>
                    <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Calendar className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                      Date
                    </p>
                    <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {res.requestedDate}
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Clock className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                      Time
                    </p>
                    <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {res.requestedTime}
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Users className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                      Party
                    </p>
                    <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {res.partySize} {res.partySize === 1 ? 'guest' : 'guests'}
                    </p>
                  </div>
                </div>

                {res.specialNotes && (
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">Note:</span>{' '}
                    {res.specialNotes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-[#1E3A63]">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {SANDBOX_RESERVATION_DISCLAIMER}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {isTrainOrBusReservation(res) && (
                      <button
                        type="button"
                        onClick={() => {
                          downloadTransitTicketICS(res, { tripName: trip.name });
                          onToast?.(
                            `${res.placeCategory === 'Train' ? 'Train' : 'Bus / transit'} ticket .ics downloaded for offline calendar viewing.`
                          );
                        }}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#0284C7]/40 bg-[#00D4FF]/12 px-3 py-2 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/25 active:scale-95 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Export .ics
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteReservation(res.id)}
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:border-red-500/40 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Withdraw
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Quick Partner Bookings Shelf for this Trip's Destination (Non-Healthcare Only) */}
      {bookablePlaces.length > 0 && onOpenPartnerBooking && (
        <section
          aria-label="Simulate Partner Bookings for this Trip"
          className="voyexa-royal-card rounded-2xl p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-[#1E3A63]">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                VOYEXA Commercial Hub · Destination Partners
              </p>
              <h3 className="mt-0.5 font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Book Non-Healthcare Partner Services for {trip.name}
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              $0.00 Charged · Sandbox Only
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bookablePlaces.slice(0, 6).map((place) => (
              <div
                key={place.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
              >
                <div>
                  <p className="text-[11px] font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                    {place.category}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {place.name}
                  </p>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                    {place.address}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPartnerBooking(place)}
                  className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
                >
                  <Ticket className="h-3.5 w-3.5" />
                  Book Now
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
