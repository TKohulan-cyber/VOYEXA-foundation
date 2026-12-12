import React, { useEffect, useState } from 'react';
import {
  Building2,
  CreditCard,
  MapPin,
  Search,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { DEC_17_COMMERCIAL_DISCLAIMER } from '../lib/commercialHub';
import {
  ACTIVE_BOOKING_PROVIDER,
  getPartnerBookingService,
  PartnerSearchResult,
} from '../lib/partnerAPIs';
import { Destination, Place } from '../types/voyexa';
import { MockStripeCheckoutModal } from './MockStripeCheckoutModal';

interface PartnerHotelSearchPanelProps {
  destinations: Destination[];
  places: Place[];
  defaultDestinationId?: string;
  onOpenPartnerBooking?: (place: Place) => void;
  onToast?: (message: string) => void;
}

/**
 * Stage 6C — Interactive Mock Hotel Search Results powered by the Stage 6B
 * PartnerBookingService plug-and-play adapter (100% offline sandbox).
 */
export const PartnerHotelSearchPanel: React.FC<PartnerHotelSearchPanelProps> = ({
  destinations,
  places,
  defaultDestinationId,
  onOpenPartnerBooking,
  onToast,
}) => {
  const [destinationId, setDestinationId] = useState<string>(defaultDestinationId ?? '');
  const [query, setQuery] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [results, setResults] = useState<PartnerSearchResult[]>([]);
  const [checkoutTarget, setCheckoutTarget] = useState<PartnerSearchResult | null>(null);

  useEffect(() => {
    let active = true;
    const service = getPartnerBookingService(ACTIVE_BOOKING_PROVIDER);
    void service
      .search({
        category: 'Hotel',
        destinationId: destinationId || undefined,
        query: query || undefined,
        partySize,
        maxResults: 6,
      })
      .then((found) => {
        if (active) setResults(found);
      });
    return () => {
      active = false;
    };
  }, [destinationId, query, partySize]);

  const handleBookResult = (item: PartnerSearchResult) => {
    const matchedPlace = places.find((p) => p.id === item.placeId);
    if (matchedPlace && onOpenPartnerBooking) {
      onOpenPartnerBooking(matchedPlace);
      return;
    }
    setCheckoutTarget(item);
  };

  return (
    <section
      aria-label="Partner Hotel Search (Sandbox)"
      className="voyexa-royal-card space-y-4 rounded-2xl border border-white/60 bg-white/85 p-5 shadow-md shadow-[#0B1F3B]/5 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/85 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
            PartnerAPI Adapter · Powered by Booking.com (Sandbox)
          </p>
          <h2 className="mt-0.5 flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <Building2 className="h-5 w-5 text-[#0284C7] dark:text-[#00D4FF]" />
            Interactive Partner Hotel Search
          </h2>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-300">
          Adapter: <strong className="text-[#0B1F3B] dark:text-[#00D4FF]">{ACTIVE_BOOKING_PROVIDER}</strong> ·{' '}
          <strong className="tabular-nums">{results.length}</strong> stays
        </span>
      </div>

      {/* Search Controls */}
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Search sandbox partner hotels"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ryokans, boutique hotels, wards..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] py-2 pr-3.5 pl-10 text-sm text-[#0B1F3B] placeholder:text-slate-400 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
          />
        </div>

        <div className="md:col-span-4">
          <select
            aria-label="Filter partner hotels by destination"
            value={destinationId}
            onChange={(e) => setDestinationId(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
          >
            <option value="">All Curated Destinations</option>
            {destinations.map((dest) => (
              <option key={dest.id} value={dest.id}>
                {dest.name}, {dest.country}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 md:col-span-3">
          <label
            htmlFor="hotel-search-guests"
            className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-300"
          >
            <Users className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            Guests
          </label>
          <input
            id="hotel-search-guests"
            type="number"
            min={1}
            max={8}
            value={partySize}
            onChange={(e) => setPartySize(Math.max(1, Math.min(8, Number(e.target.value) || 1)))}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
          />
        </div>
      </div>

      {/* Results List */}
      {results.length === 0 ? (
        <p className="rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-4 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300">
          No offline sandbox hotels matched that filter. Try clearing the search box or switching
          destinations.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {results.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 transition-all hover:border-[#00D4FF]/55 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/85"
            >
              <div className="space-y-1">
                <p className="font-mono text-[11px] font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                  {item.poweredByLabel}
                </p>
                <h3 className="font-display text-sm font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {item.name}
                </h3>
                <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                  <span className="truncate">{item.address}</span>
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-base font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                    ${item.simulatedPriceUsd}
                    <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                      {' '}
                      est. ({partySize} {partySize === 1 ? 'guest' : 'guests'})
                    </span>
                  </span>
                  <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    $0.00 live
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBookResult(item)}
                    className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3 py-2 text-xs font-bold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                  >
                    <Ticket className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                    Book Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutTarget(item)}
                    aria-label={`Mock Stripe Checkout for ${item.name}`}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  >
                    <CreditCard className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Checkout
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
        {DEC_17_COMMERCIAL_DISCLAIMER}
      </p>

      <MockStripeCheckoutModal
        isOpen={Boolean(checkoutTarget)}
        title={checkoutTarget ? `Checkout · ${checkoutTarget.name}` : 'Mock Stripe Checkout'}
        itemLabel={
          checkoutTarget
            ? `${checkoutTarget.name} (${checkoutTarget.poweredByLabel})`
            : 'Partner Stay'
        }
        simulatedAmountUsd={checkoutTarget?.simulatedPriceUsd ?? 0}
        billingCycleLabel={`${partySize} ${partySize === 1 ? 'guest' : 'guests'} · simulated stay`}
        onConfirmSimulatedPayment={() => {
          if (!checkoutTarget) return;
          const adapter = getPartnerBookingService(ACTIVE_BOOKING_PROVIDER);
          void adapter.book(checkoutTarget.id, { partySize }).then((confirmation) => {
            onToast?.(
              `Mock Stripe Checkout complete (${confirmation.referenceCode}) — $0.00 charged. DEC-17 sandbox only.`
            );
            setCheckoutTarget(null);
          });
        }}
        onClose={() => setCheckoutTarget(null)}
      />
    </section>
  );
};
