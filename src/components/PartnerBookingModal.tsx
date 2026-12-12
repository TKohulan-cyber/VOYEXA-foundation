import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CalendarPlus,
  Clock,
  CreditCard,
  MapPin,
  Plane,
  Search,
  ShieldCheck,
  Ticket,
  TrainFront,
  Users,
  X,
} from 'lucide-react';
import { downloadTransitTicketICS } from '../lib/calendarExport';
import {
  AFFILIATE_COMMISSION_DISCLOSURE,
  createPartnerBookingConfirmation,
  DEC_17_COMMERCIAL_DISCLAIMER,
  getPartnerOptionForCategory,
  MOCK_PARTNER_CATALOG,
  PartnerProviderOption,
} from '../lib/commercialHub';
import {
  ACTIVE_BOOKING_PROVIDER,
  getPartnerBookingService,
  PartnerSearchResult,
} from '../lib/partnerAPIs';
import { getDefaultReservationTime } from '../lib/sandboxReservations';
import { Place, SandboxReservation, Trip } from '../types/voyexa';
import { MockStripeCheckoutModal } from './MockStripeCheckoutModal';

interface PartnerBookingModalProps {
  place: Place | null;
  trips: Trip[];
  defaultTripId?: string;
  onConfirmBooking: (reservation: SandboxReservation) => void;
  onClose: () => void;
}

const PARTNER_OPTIONS: PartnerProviderOption[] = [
  MOCK_PARTNER_CATALOG.booking_com,
  MOCK_PARTNER_CATALOG.viator,
  MOCK_PARTNER_CATALOG.uber_eats,
  MOCK_PARTNER_CATALOG.expedia,
];

function buildWatchedFlightOfferFromPlace(place: Place): PartnerSearchResult | null {
  if (!place.id.startsWith('watched-flight-')) return null;

  const flightMatch = place.name.match(/·\s*([A-Z0-9-]{3,10})\s*\(/i);
  const routeMatch = place.address.match(/([A-Z]{3})\s*(?:→|->|-)\s*([A-Z]{3})/);
  const fareMatch = place.description.match(/\$([\d,]+)\s*USD/i);
  const cabinStopsMatch = place.description.match(/\(([^,()]+),\s*([^()]+)\)/);

  const flightNumber = flightMatch?.[1]?.toUpperCase() ?? 'VX-104';
  const airlineBase = place.name.split('·')[0]?.trim() || 'VOYEXA Partner Air';
  const originCode = routeMatch?.[1] ?? 'LHR';
  const destinationCode = routeMatch?.[2] ?? place.destinationId.slice(0, 3).toUpperCase();
  const parsedFare = fareMatch ? Number(fareMatch[1].replace(/,/g, '')) : 365;
  const simulatedPriceUsd = Number.isFinite(parsedFare) && parsedFare > 0 ? parsedFare : 365;

  return {
    id: `price-drop-${place.id}`,
    placeId: place.id,
    name: place.name,
    category: 'Flight',
    destinationId: place.destinationId,
    address: `${originCode} → ${destinationCode}`,
    provider: ACTIVE_BOOKING_PROVIDER,
    partnerName: 'Expedia',
    poweredByLabel: 'Powered by Expedia',
    simulatedPriceUsd,
    currency: 'USD',
    isSandboxSimulation: true,
    flightDetails: {
      flightNumber,
      airline: airlineBase.includes('(Simulated)') ? airlineBase : `${airlineBase} (Simulated)`,
      originCode,
      destinationCode,
      departureTime: '08:40',
      arrivalTime: '17:25',
      durationLabel: '8h 45m',
      cabinClass: cabinStopsMatch?.[1]?.trim() || 'Economy Flex',
      stopsLabel: cabinStopsMatch?.[2]?.trim() || 'Nonstop',
      simulatedStatus: 'On Time',
      gate: 'B14',
    },
  };
}

export const PartnerBookingModal: React.FC<PartnerBookingModalProps> = ({
  place,
  trips,
  defaultTripId,
  onConfirmBooking,
  onClose,
}) => {
  const [modalMode, setModalMode] = useState<'booking' | 'flights' | 'trains'>('booking');
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  const [selectedPartnerId, setSelectedPartnerId] =
    useState<PartnerProviderOption['id']>('booking_com');
  const [requestedDate, setRequestedDate] = useState<string>('');
  const [requestedTime, setRequestedTime] = useState<string>('15:00');
  const [partySize, setPartySize] = useState<number>(2);
  const [specialNotes, setSpecialNotes] = useState<string>('');
  const [checkoutModalOpen, setCheckoutModalOpen] = useState<boolean>(false);

  // Stage 6D: Flight & Train Search mode state (via PartnerBookingService sandbox adapter)
  const [flightQuery, setFlightQuery] = useState<string>('');
  const [flightResults, setFlightResults] = useState<PartnerSearchResult[]>([]);
  const [selectedFlightForCheckout, setSelectedFlightForCheckout] =
    useState<PartnerSearchResult | null>(null);
  const [trainQuery, setTrainQuery] = useState<string>('');
  const [trainResults, setTrainResults] = useState<PartnerSearchResult[]>([]);
  const [selectedTrainForCheckout, setSelectedTrainForCheckout] =
    useState<PartnerSearchResult | null>(null);

  useEffect(() => {
    if (!place) return;
    const preferredTrip =
      (defaultTripId ? trips.find((t) => t.id === defaultTripId) : null) ??
      trips.find((t) => t.destinationId === place.destinationId) ??
      trips[0] ??
      null;
    setModalMode(
      place.category === 'Flight'
        ? 'flights'
        : place.category === 'Train'
          ? 'trains'
          : 'booking'
    );
    setSelectedTripId(preferredTrip?.id ?? '');
    setRequestedDate(
      preferredTrip?.departureDate ?? new Date().toISOString().slice(0, 10)
    );
    setRequestedTime(getDefaultReservationTime(place.category));
    setPartySize(preferredTrip?.travellers ?? 2);
    setSelectedPartnerId(getPartnerOptionForCategory(place.category).id);
    setSpecialNotes('');
    setFlightQuery('');
    setSelectedFlightForCheckout(null);
    setTrainQuery('');
    setSelectedTrainForCheckout(null);
  }, [place, trips, defaultTripId]);

  useEffect(() => {
    if (!place || modalMode !== 'flights') return;
    let active = true;
    const adapter = getPartnerBookingService(ACTIVE_BOOKING_PROVIDER);
    void adapter
      .search({
        category: 'Flight',
        destinationId: place.destinationId,
        query: flightQuery || undefined,
        partySize,
        maxResults: 6,
      })
      .then((results) => {
        if (!active) return;
        const watchedOffer = buildWatchedFlightOfferFromPlace(place);
        if (watchedOffer) {
          const queryLower = flightQuery.trim().toLowerCase();
          const offerMatchesQuery =
            !queryLower ||
            `${watchedOffer.name} ${watchedOffer.address} ${watchedOffer.flightDetails?.flightNumber ?? ''}`
              .toLowerCase()
              .includes(queryLower);
          const deduped = results.filter(
            (item) =>
              item.flightDetails?.flightNumber !== watchedOffer.flightDetails?.flightNumber
          );
          setFlightResults(offerMatchesQuery ? [watchedOffer, ...deduped] : deduped);
        } else {
          setFlightResults(results);
        }
      });
    return () => {
      active = false;
    };
  }, [place, modalMode, flightQuery, partySize]);

  useEffect(() => {
    if (!place || modalMode !== 'trains') return;
    let active = true;
    const adapter = getPartnerBookingService(ACTIVE_BOOKING_PROVIDER);
    void adapter
      .search({
        category: 'Train',
        destinationId: place.destinationId,
        query: trainQuery || undefined,
        partySize,
        maxResults: 6,
      })
      .then((results) => {
        if (!active) return;
        setTrainResults(results);
      });
    return () => {
      active = false;
    };
  }, [place, modalMode, trainQuery, partySize]);

  useEffect(() => {
    if (!place) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [place, onClose]);

  if (!place) return null;

  const activePartner = MOCK_PARTNER_CATALOG[selectedPartnerId];
  const simulatedEstimateUsd = activePartner.mockBasePriceUsd * partySize;

  const handleTripChange = (nextTripId: string) => {
    setSelectedTripId(nextTripId);
    const chosen = trips.find((t) => t.id === nextTripId);
    if (chosen) {
      setRequestedDate(chosen.departureDate);
      setPartySize(chosen.travellers);
    }
  };

  const emitSandboxConfirmation = () => {
    if (!selectedTripId || !requestedDate) return;

    if (selectedFlightForCheckout && selectedFlightForCheckout.flightDetails) {
      const fd = selectedFlightForCheckout.flightDetails;
      const flightPlace: Place = {
        ...place,
        id: selectedFlightForCheckout.id,
        name: `${fd.airline} · ${fd.flightNumber} (${fd.originCode} → ${fd.destinationCode})`,
        category: 'Flight',
        address: `${fd.originCode} → ${fd.destinationCode} · ${fd.departureTime} - ${fd.arrivalTime} (${fd.durationLabel})`,
      };
      const confirmation = createPartnerBookingConfirmation({
        tripId: selectedTripId,
        place: flightPlace,
        requestedDate,
        requestedTime: fd.departureTime,
        partySize,
        partnerId: 'expedia',
        specialNotes:
          specialNotes.trim() ||
          `Flight ${fd.flightNumber} · ${fd.cabinClass} · ${fd.stopsLabel} · Simulated Status: ${fd.simulatedStatus}`,
      });
      onConfirmBooking({
        ...confirmation,
        simulatedTotalUsd: selectedFlightForCheckout.simulatedPriceUsd,
      });
      setSelectedFlightForCheckout(null);
      setCheckoutModalOpen(false);
      onClose();
      return;
    }

    if (selectedTrainForCheckout && selectedTrainForCheckout.trainDetails) {
      const td = selectedTrainForCheckout.trainDetails;
      const trainPlace: Place = {
        ...place,
        id: selectedTrainForCheckout.id,
        name: `${td.operator} · ${td.trainNumber} (${td.originCode} → ${td.destinationCode})`,
        category: 'Train',
        address: `${td.originStation} → ${td.destinationStation} · ${td.departureTime} - ${td.arrivalTime} (${td.durationLabel})`,
      };
      const confirmation = createPartnerBookingConfirmation({
        tripId: selectedTripId,
        place: trainPlace,
        requestedDate,
        requestedTime: td.departureTime,
        partySize,
        partnerId: 'expedia',
        specialNotes:
          specialNotes.trim() ||
          `Train ${td.trainNumber} · ${td.serviceType} · ${td.coachClass} · ${td.platform} · Simulated Status: ${td.simulatedStatus}`,
      });
      onConfirmBooking({
        ...confirmation,
        simulatedTotalUsd: selectedTrainForCheckout.simulatedPriceUsd,
      });
      setSelectedTrainForCheckout(null);
      setCheckoutModalOpen(false);
      onClose();
      return;
    }

    const confirmation = createPartnerBookingConfirmation({
      tripId: selectedTripId,
      place,
      requestedDate,
      requestedTime,
      partySize,
      partnerId: selectedPartnerId,
      specialNotes,
    });
    onConfirmBooking(confirmation);
    setCheckoutModalOpen(false);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    emitSandboxConfirmation();
  };

  const handleOpenBookFlightCheckout = (flight: PartnerSearchResult) => {
    setSelectedTrainForCheckout(null);
    setSelectedFlightForCheckout(flight);
    setCheckoutModalOpen(true);
  };

  const handleOpenBookTrainCheckout = (train: PartnerSearchResult) => {
    setSelectedFlightForCheckout(null);
    setSelectedTrainForCheckout(train);
    setCheckoutModalOpen(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Book via VOYEXA Partner"
      onClick={onClose}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/30 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Royal Glassmorphic Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
              {modalMode === 'flights' ? (
                <Plane className="h-5 w-5" />
              ) : modalMode === 'trains' ? (
                <TrainFront className="h-5 w-5" />
              ) : (
                <Ticket className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                VOYEXA Commercial Hub · Revenue Simulation
              </p>
              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                Book via VOYEXA Partner
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Book via VOYEXA Partner"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Mode Switcher: Booking Details vs Flight Search vs Train Search */}
        <div className="border-b border-slate-200/80 bg-[#F5F7FA] px-5 py-2.5 dark:border-[#1E3A63] dark:bg-[#0E2444] sm:px-6">
          <div
            role="tablist"
            aria-label="Partner booking modes"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white p-1 shadow-xs dark:bg-[#0B1F3B]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modalMode === 'booking'}
              onClick={() => {
                setSelectedFlightForCheckout(null);
                setSelectedTrainForCheckout(null);
                setModalMode('booking');
              }}
              className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
                modalMode === 'booking'
                  ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" />
              Partner Booking
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modalMode === 'flights'}
              onClick={() => {
                setSelectedTrainForCheckout(null);
                setModalMode('flights');
              }}
              className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
                modalMode === 'flights'
                  ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Plane className="h-3.5 w-3.5" />
              Flight Search
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modalMode === 'trains'}
              onClick={() => {
                setSelectedFlightForCheckout(null);
                setModalMode('trains');
              }}
              className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
                modalMode === 'trains'
                  ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <TrainFront className="h-3.5 w-3.5" />
              Train Search
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Mandatory DEC-17 Governance Disclaimer */}
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <div>
              <p className="font-bold">{DEC_17_COMMERCIAL_DISCLAIMER}</p>
              <p className="mt-0.5 opacity-90">
                Confirming generates a local Sandbox Booking Confirmation ticket inside your Trip
                Reservations tab. You will be charged $0.00.
              </p>
            </div>
          </div>

          {modalMode === 'flights' ? (
            /* STAGE 6D: FLIGHT SEARCH MODE (via PartnerBookingService sandbox adapter) */
            <div className="space-y-4" aria-label="Flight Search Results">
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="relative sm:col-span-6">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    aria-label="Filter mock flights"
                    value={flightQuery}
                    onChange={(e) => setFlightQuery(e.target.value)}
                    placeholder="Filter airline, airport code (LHR, JFK, SIN)..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-10 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>

                <div className="sm:col-span-4">
                  <select
                    aria-label="Select trip for flight booking"
                    value={selectedTripId}
                    onChange={(e) => handleTripChange(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  >
                    {trips.length === 0 ? (
                      <option value="">Create a trip first</option>
                    ) : (
                      trips.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <input
                    type="number"
                    aria-label="Flight passengers"
                    min={1}
                    max={9}
                    value={partySize}
                    onChange={(e) =>
                      setPartySize(Math.max(1, Math.min(9, Number(e.target.value) || 1)))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {flightResults.map((flight) => {
                  const fd = flight.flightDetails;
                  if (!fd) return null;
                  const isWatchedTargetMatch = flight.id.startsWith('price-drop-watched-flight-');
                  return (
                    <article
                      key={flight.id}
                      className={`rounded-2xl border p-4 transition-colors ${
                        isWatchedTargetMatch
                          ? 'border-emerald-500/45 bg-emerald-50/75 dark:border-emerald-400/45 dark:bg-emerald-950/30'
                          : 'border-slate-200/90 bg-[#F5F7FA]/95 hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#112A4D]/85'
                      }`}
                    >
                      {isWatchedTargetMatch && (
                        <p className="mb-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                          Price Drop Target Reached · Matched from Flight Price Watcher (Sandbox)
                        </p>
                      )}
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-display font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              {fd.airline}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="font-mono font-bold text-[#0284C7] dark:text-[#00D4FF]">
                              {fd.flightNumber}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-300">
                              {fd.cabinClass} · {fd.stopsLabel}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 font-mono text-sm">
                            <div>
                              <span className="font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {fd.departureTime}
                              </span>{' '}
                              <span className="text-xs font-bold text-[#0284C7] dark:text-[#00D4FF]">
                                {fd.originCode}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                              <ArrowRight className="h-3.5 w-3.5 text-[#00D4FF]" />
                              {fd.durationLabel}
                            </span>
                            <div>
                              <span className="font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {fd.arrivalTime}
                              </span>{' '}
                              <span className="text-xs font-bold text-[#0284C7] dark:text-[#00D4FF]">
                                {fd.destinationCode}
                              </span>
                            </div>
                          </div>

                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {flight.poweredByLabel} · Adapter: <span className="font-mono">{flight.provider}</span> · Simulated only
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63] sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                          <div className="sm:text-right">
                            <p className="font-mono text-lg font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                              ${flight.simulatedPriceUsd}
                            </p>
                            <p className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                              $0.00 charged today
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={trips.length === 0 || !selectedTripId}
                            onClick={() => handleOpenBookFlightCheckout(flight)}
                            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                          >
                            <Plane className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                            Book Flight
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : modalMode === 'trains' ? (
            /* TRAIN SEARCH & RAIL TICKETS MODE (via PartnerBookingService sandbox adapter) */
            <div className="space-y-4" aria-label="Train Search Results">
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="relative sm:col-span-6">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    aria-label="Filter mock trains"
                    value={trainQuery}
                    onChange={(e) => setTrainQuery(e.target.value)}
                    placeholder="Filter rail operator, station (Shinkansen, TGV, KYT)..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-10 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>

                <div className="sm:col-span-4">
                  <select
                    aria-label="Select trip for train booking"
                    value={selectedTripId}
                    onChange={(e) => handleTripChange(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  >
                    {trips.length === 0 ? (
                      <option value="">Create a trip first</option>
                    ) : (
                      trips.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <input
                    type="number"
                    aria-label="Train passengers"
                    min={1}
                    max={9}
                    value={partySize}
                    onChange={(e) =>
                      setPartySize(Math.max(1, Math.min(9, Number(e.target.value) || 1)))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>

              {trainResults[0]?.trainDetails?.corridorNote && (
                <p className="rounded-xl border border-sky-300/60 bg-sky-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-[#0B1F3B] dark:border-[#00D4FF]/35 dark:bg-[#112A4D]/80 dark:text-slate-200">
                  {trainResults[0].trainDetails.corridorNote}
                </p>
              )}

              <div className="space-y-3">
                {trainResults.map((train) => {
                  const td = train.trainDetails;
                  if (!td) return null;
                  return (
                    <article
                      key={train.id}
                      className="rounded-2xl border border-slate-200/90 bg-[#F5F7FA]/95 p-4 transition-colors hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#112A4D]/85"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-display font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              {td.operator}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="font-mono font-bold text-indigo-700 dark:text-[#00D4FF]">
                              {td.trainNumber}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-300">
                              {td.serviceType} · {td.coachClass}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 font-mono text-sm">
                            <div>
                              <span className="font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {td.departureTime}
                              </span>{' '}
                              <span className="text-xs font-bold text-indigo-700 dark:text-[#00D4FF]">
                                {td.originCode}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                              <ArrowRight className="h-3.5 w-3.5 text-[#00D4FF]" />
                              {td.durationLabel} · {td.platform}
                            </span>
                            <div>
                              <span className="font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {td.arrivalTime}
                              </span>{' '}
                              <span className="text-xs font-bold text-indigo-700 dark:text-[#00D4FF]">
                                {td.destinationCode}
                              </span>
                            </div>
                          </div>

                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {td.originStation} → {td.destinationStation} · {td.stopsLabel} ·{' '}
                            {train.poweredByLabel} · Simulated only
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63] sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                          <div className="sm:text-right">
                            <p className="font-mono text-lg font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                              ${train.simulatedPriceUsd}
                            </p>
                            <p className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                              $0.00 charged today
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const selectedTrip = trips.find((t) => t.id === selectedTripId);
                                downloadTransitTicketICS(
                                  {
                                    id: train.id,
                                    tripId: selectedTripId || 'preview',
                                    placeId: train.placeId,
                                    placeName: `${td.operator} · ${td.trainNumber} (${td.originCode} → ${td.destinationCode})`,
                                    placeCategory: 'Train',
                                    destinationId: train.destinationId,
                                    address: `${td.originStation} → ${td.destinationStation}`,
                                    requestedDate:
                                      requestedDate || new Date().toISOString().slice(0, 10),
                                    requestedTime: td.departureTime,
                                    partySize,
                                    specialNotes: `${td.serviceType} · ${td.coachClass} · ${td.stopsLabel} · Platform ${td.platform}`,
                                    status: 'Pending Partner Review',
                                    commissionPercent: 0,
                                    isSandboxSimulation: true,
                                    poweredByLabel: train.poweredByLabel,
                                    referenceCode: `RAIL-${td.trainNumber.replace(/\s+/g, '')}`,
                                    createdAt: new Date().toISOString(),
                                  },
                                  {
                                    tripName: selectedTrip?.name,
                                    arrivalTime: td.arrivalTime,
                                    durationLabel: td.durationLabel,
                                    platform: td.platform,
                                    operator: td.operator,
                                    coachClass: td.coachClass,
                                  }
                                );
                              }}
                              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#0284C7]/40 bg-white px-3 py-2 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/15 active:scale-95 dark:border-[#00D4FF]/45 dark:bg-[#0B1F3B] dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/20"
                            >
                              <CalendarPlus className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                              Export .ics
                            </button>
                            <button
                              type="button"
                              disabled={trips.length === 0 || !selectedTripId}
                              onClick={() => handleOpenBookTrainCheckout(train)}
                              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                            >
                              <TrainFront className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                              Book Train
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            /* STANDARD PARTNER BOOKING MODE */
            <>
              {/* Place & Mock Partner Logo */}
              <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/85">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                      {place.category} · Non-Healthcare Commercial Partner
                    </p>
                    <h4 className="mt-0.5 font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {place.name}
                    </h4>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                      {place.address}
                    </p>
                  </div>

                  {/* Mock Partner Logo Mark */}
                  <div className="flex items-center gap-2.5 rounded-xl border border-[#0B1F3B]/15 bg-white px-3 py-2 shadow-sm dark:border-[#00D4FF]/30 dark:bg-[#0B1F3B]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3B] font-display text-xs font-extrabold text-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]">
                      {activePartner.shortCode}
                    </span>
                    <div className="leading-tight">
                      <p className="text-xs font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {activePartner.poweredByLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {activePartner.verticalLabel}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Partner Selector (Segmented Interactive Buttons) */}
                <div className="mt-3 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Simulated Booking Partner
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PARTNER_OPTIONS.map((option) => {
                      const selected = option.id === selectedPartnerId;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setSelectedPartnerId(option.id)}
                          className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                            selected
                              ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white shadow-sm dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-slate-200'
                          }`}
                        >
                          {option.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {trips.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300">
                  Create a trip in <strong>My Trips</strong> first so we can store your Sandbox
                  Booking Confirmation ticket in that trip&apos;s Reservations tab.
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="partner-booking-trip"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Save Confirmation To Trip
                    </label>
                    <select
                      id="partner-booking-trip"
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
                        htmlFor="partner-booking-date"
                        className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        <Calendar className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Date
                      </label>
                      <input
                        id="partner-booking-date"
                        type="date"
                        required
                        value={requestedDate}
                        onChange={(e) => setRequestedDate(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="partner-booking-time"
                        className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        <Clock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Time
                      </label>
                      <input
                        id="partner-booking-time"
                        type="time"
                        required
                        value={requestedTime}
                        onChange={(e) => setRequestedTime(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="partner-booking-party"
                        className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        <Users className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Guests
                      </label>
                      <input
                        id="partner-booking-party"
                        type="number"
                        min={1}
                        max={20}
                        required
                        value={partySize}
                        onChange={(e) =>
                          setPartySize(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                        }
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="partner-booking-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Booking Preferences (Optional)
                    </label>
                    <input
                      id="partner-booking-notes"
                      type="text"
                      maxLength={140}
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                      placeholder="e.g., Late arrival, aisle seat, accessibility request"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    />
                  </div>

                  {/* Simulated Fare Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-4 py-3 text-xs dark:border-[#1E3A63] dark:bg-[#112A4D]/75">
                    <div className="space-y-0.5">
                      <p className="text-slate-500 dark:text-slate-400">
                        Simulated Partner Estimate:{' '}
                        <span className="font-mono font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                          ${simulatedEstimateUsd} USD
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {activePartner.illustrativeAffiliateNote}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Charged Today
                      </p>
                      <p className="font-mono text-base font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                        $0.00
                      </p>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* Bottom Transparent Affiliate Disclosure */}
          <div className="rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/10 p-3.5 text-xs leading-relaxed text-[#0B1F3B] dark:border-[#00D4FF]/30 dark:bg-[#00D4FF]/10 dark:text-[#F5F7FA]">
            <p className="flex items-start gap-2 font-semibold">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <span>{AFFILIATE_COMMISSION_DISCLOSURE}</span>
            </p>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-[#1E3A63]">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0284C7] dark:text-[#00D4FF]">
              <ShieldCheck className="h-4 w-4" />
              $0.00 Charged · Offline Sandbox
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#112A4D]"
              >
                Cancel
              </button>
              {modalMode === 'booking' && (
                <>
                  <button
                    type="button"
                    disabled={trips.length === 0 || !selectedTripId}
                    onClick={() => {
                      setSelectedFlightForCheckout(null);
                      setCheckoutModalOpen(true);
                    }}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#00D4FF]/50 bg-[#00D4FF]/10 px-4 py-2 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/20 active:scale-95 disabled:opacity-50 dark:text-[#00D4FF]"
                  >
                    <CreditCard className="h-4 w-4" />
                    Mock Stripe Checkout
                  </button>
                  <button
                    type="submit"
                    disabled={trips.length === 0 || !selectedTripId}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                  >
                    <Ticket className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                    Confirm Booking
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>

      <MockStripeCheckoutModal
        isOpen={checkoutModalOpen}
        title={
          selectedFlightForCheckout?.flightDetails
            ? `Flight Checkout · ${selectedFlightForCheckout.flightDetails.flightNumber}`
            : selectedTrainForCheckout?.trainDetails
              ? `Train Ticket Checkout · ${selectedTrainForCheckout.trainDetails.trainNumber}`
              : `Partner Checkout · ${activePartner.name}`
        }
        itemLabel={
          selectedFlightForCheckout?.flightDetails
            ? `${selectedFlightForCheckout.flightDetails.airline} (${selectedFlightForCheckout.flightDetails.originCode} → ${selectedFlightForCheckout.flightDetails.destinationCode})`
            : selectedTrainForCheckout?.trainDetails
              ? `${selectedTrainForCheckout.trainDetails.operator} (${selectedTrainForCheckout.trainDetails.originStation} → ${selectedTrainForCheckout.trainDetails.destinationStation})`
              : `${place.name} (${activePartner.poweredByLabel})`
        }
        simulatedAmountUsd={
          selectedFlightForCheckout
            ? selectedFlightForCheckout.simulatedPriceUsd
            : selectedTrainForCheckout
              ? selectedTrainForCheckout.simulatedPriceUsd
              : simulatedEstimateUsd
        }
        billingCycleLabel={
          selectedFlightForCheckout?.flightDetails
            ? `${selectedFlightForCheckout.flightDetails.departureTime}–${selectedFlightForCheckout.flightDetails.arrivalTime} · ${selectedFlightForCheckout.flightDetails.durationLabel}`
            : selectedTrainForCheckout?.trainDetails
              ? `${selectedTrainForCheckout.trainDetails.departureTime}–${selectedTrainForCheckout.trainDetails.arrivalTime} · ${selectedTrainForCheckout.trainDetails.durationLabel} · ${selectedTrainForCheckout.trainDetails.platform}`
              : `${partySize} ${partySize === 1 ? 'guest' : 'guests'} · ${requestedDate}`
        }
        onConfirmSimulatedPayment={emitSandboxConfirmation}
        onClose={() => setCheckoutModalOpen(false)}
      />
    </div>
  );
};
