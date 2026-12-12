import { Place, PlaceCategory, SandboxReservation } from '../types/voyexa';
import { generateSandboxReferenceCode, getDefaultReservationTime } from './sandboxReservations';

export const DEC_17_COMMERCIAL_DISCLAIMER =
  'Simulated Revenue. Production Payment Integration requires DEC-17 Owner Approval.';

export const AFFILIATE_COMMISSION_DISCLOSURE =
  'VOYEXA earns a small affiliate commission from our partners at no extra cost to you. DEC-17: Simulated only.';

export const BOOKING_SIMULATED_TOAST =
  'Booking simulated! $0.00 charged to you. (Revenue simulation only.)';

export const PRO_SUBSCRIPTION_DISCLAIMER =
  'Subscription simulation only. No real payment will be processed until DEC-17 is approved.';

export const VOYEXA_PRO_TIER_STORAGE_KEY = 'voyexa_pro_tier_simulation_v1';

export type VoyexaSubscriptionTier = 'free' | 'pro';

export const VOYEXA_PRO_FEATURES: readonly string[] = [
  'Unlimited AI Itineraries',
  'Encrypted Legacy Vault',
  'Advanced Receipt Scanning',
  'Priority Support',
];

export const VOYEXA_FREE_CORE_GUARANTEES: readonly string[] = [
  '$0.00 Healthcare Discovery & Non-EHR Appointment Requests',
  '$0.00 Public Emergency Information & Zero-GPS Safety Check-In',
  '$0.00 Traveller Social Network (Zero Ads or Paid Placements)',
];

/**
 * All commercial non-healthcare service categories eligible for the
 * Stage 6A Partner Booking simulation modal.
 */
export const PARTNER_BOOKABLE_CATEGORIES: readonly PlaceCategory[] = [
  'Hotel',
  'Restaurant',
  'Local Guide',
  'Transport',
  'Flight',
  'Train',
  'Theatre',
  'Food Delivery',
  'Gear Rental',
];

const HEALTHCARE_EXCLUSION_PATTERN =
  /\b(hospital|clinic|medical|healthcare|pharmacy|urgent care|emergency room|emergency|ambulance|police|fire station|coastguard|doctor|er)\b/i;

/**
 * Strictly guards against showing commercial booking buttons on any healthcare,
 * medical, clinic, public emergency, or non-commercial heritage landmark entry.
 */
export function isPartnerBookablePlace(
  place: Pick<Place, 'category' | 'name' | 'description'>
): boolean {
  if (!PARTNER_BOOKABLE_CATEGORIES.includes(place.category)) {
    return false;
  }
  const text = `${place.name} ${place.description ?? ''}`;
  if (HEALTHCARE_EXCLUSION_PATTERN.test(text)) {
    return false;
  }
  return true;
}

export interface PartnerProviderOption {
  id: 'booking_com' | 'viator' | 'uber_eats' | 'expedia';
  name: string;
  poweredByLabel: string;
  shortCode: string;
  verticalLabel: string;
  mockBasePriceUsd: number;
  illustrativeAffiliateNote: string;
}

export const MOCK_PARTNER_CATALOG: Record<PartnerProviderOption['id'], PartnerProviderOption> = {
  booking_com: {
    id: 'booking_com',
    name: 'Booking.com',
    poweredByLabel: 'Powered by Booking.com',
    shortCode: 'B.',
    verticalLabel: 'Stays & Boutique Accommodation',
    mockBasePriceUsd: 165,
    illustrativeAffiliateNote: 'Simulated affiliate referral · $0.00 charged to traveller',
  },
  viator: {
    id: 'viator',
    name: 'Viator',
    poweredByLabel: 'Powered by Viator',
    shortCode: 'VT',
    verticalLabel: 'Local Guides, Theatre & Curated Tours',
    mockBasePriceUsd: 74,
    illustrativeAffiliateNote: 'Simulated experience referral · $0.00 charged to traveller',
  },
  uber_eats: {
    id: 'uber_eats',
    name: 'Uber Eats',
    poweredByLabel: 'Powered by Uber Eats',
    shortCode: 'UE',
    verticalLabel: 'Restaurants & Local Food Delivery',
    mockBasePriceUsd: 38,
    illustrativeAffiliateNote: 'Simulated dining & delivery referral · $0.00 charged to traveller',
  },
  expedia: {
    id: 'expedia',
    name: 'Expedia',
    poweredByLabel: 'Powered by Expedia',
    shortCode: 'EX',
    verticalLabel: 'Flights, Rail & Vehicle Transport',
    mockBasePriceUsd: 195,
    illustrativeAffiliateNote: 'Simulated flight & mobility referral · $0.00 charged to traveller',
  },
};

export function getPartnerOptionForCategory(category: PlaceCategory): PartnerProviderOption {
  if (category === 'Hotel') return MOCK_PARTNER_CATALOG.booking_com;
  if (category === 'Flight' || category === 'Train' || category === 'Transport') {
    return MOCK_PARTNER_CATALOG.expedia;
  }
  if (category === 'Restaurant' || category === 'Food Delivery') {
    return MOCK_PARTNER_CATALOG.uber_eats;
  }
  return MOCK_PARTNER_CATALOG.viator;
}

export interface CreatePartnerBookingInput {
  tripId: string;
  place: Place;
  requestedDate: string;
  requestedTime: string;
  partySize: number;
  partnerId?: PartnerProviderOption['id'];
  specialNotes?: string;
}

/**
 * Generates an offline Sandbox Booking Confirmation ticket stored in the Trip's
 * Reservations tab. Strictly charges $0.00 and maintains 0% active commission
 * until DEC-17 Owner Approval is granted.
 */
export function createPartnerBookingConfirmation(
  input: CreatePartnerBookingInput
): SandboxReservation {
  const safePartySize = Math.max(1, Math.min(20, Math.round(input.partySize || 1)));
  const partner = input.partnerId
    ? MOCK_PARTNER_CATALOG[input.partnerId]
    : getPartnerOptionForCategory(input.place.category);
  const simulatedTotalUsd = partner.mockBasePriceUsd * safePartySize;

  return {
    id: `sbx-partner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tripId: input.tripId,
    placeId: input.place.id,
    placeName: input.place.name,
    placeCategory: input.place.category,
    destinationId: input.place.destinationId,
    address: input.place.address,
    requestedDate: input.requestedDate,
    requestedTime: input.requestedTime || getDefaultReservationTime(input.place.category),
    partySize: safePartySize,
    specialNotes: input.specialNotes?.trim() || undefined,
    status: 'Pending Partner Review',
    commissionPercent: 0,
    isSandboxSimulation: true,
    referenceCode: generateSandboxReferenceCode(),
    createdAt: new Date().toISOString(),
    partnerName: partner.name,
    poweredByLabel: partner.poweredByLabel,
    ticketType: 'Sandbox Booking Confirmation',
    simulatedTotalUsd,
  };
}

export interface PartnerMonetizationMetrics {
  listingsCount: number;
  monthlySaasFeeUsd: number;
  bookingRequestsCount: number;
  estimatedEarningsUsd: number;
  activePlanName: string;
  isSimulationOnly: true;
}

export interface PartnerSaasPlanOption {
  id: 'starter' | 'growth' | 'concierge';
  name: string;
  monthlyFeeUsd: number;
  includedListings: string;
  highlights: string[];
}

export const PARTNER_SAAS_PLANS: readonly PartnerSaasPlanOption[] = [
  {
    id: 'starter',
    name: 'Partner Starter (Simulated)',
    monthlyFeeUsd: 19,
    includedListings: 'Up to 5 commercial listings',
    highlights: [
      'Direct sandbox booking request queue',
      'Estimated traveller analytics',
      'Standard partner listing placement',
    ],
  },
  {
    id: 'growth',
    name: 'Partner Growth (Simulated)',
    monthlyFeeUsd: 49,
    includedListings: 'Up to 20 commercial listings',
    highlights: [
      'Multi-language storefront translation',
      'Priority partner onboarding review',
      'Seasonal demand forecasting preview',
    ],
  },
  {
    id: 'concierge',
    name: 'Enterprise Concierge (Simulated)',
    monthlyFeeUsd: 129,
    includedListings: 'Unlimited commercial listings',
    highlights: [
      'Dedicated partner account desk',
      'API reservation sync readiness (post DEC-17)',
      'Custom multi-property analytics',
    ],
  },
];

export function computePartnerMonetizationMetrics(
  customPlaces: Place[],
  sandboxReservations: SandboxReservation[],
  selectedPlanId: PartnerSaasPlanOption['id'] = 'starter'
): PartnerMonetizationMetrics {
  const plan = PARTNER_SAAS_PLANS.find((p) => p.id === selectedPlanId) ?? PARTNER_SAAS_PLANS[0];
  const listingsCount = Math.max(2, customPlaces.length);
  const bookingRequestsCount = Math.max(5, sandboxReservations.length);
  const extraSimulatedRequests = Math.max(0, sandboxReservations.length - 5);
  const estimatedEarningsUsd = 95 + extraSimulatedRequests * 19;

  return {
    listingsCount,
    monthlySaasFeeUsd: plan.monthlyFeeUsd,
    bookingRequestsCount,
    estimatedEarningsUsd,
    activePlanName: plan.name,
    isSimulationOnly: true,
  };
}

export function readSimulatedProTier(): VoyexaSubscriptionTier {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'free';
    const raw = window.localStorage.getItem(VOYEXA_PRO_TIER_STORAGE_KEY);
    return raw === 'pro' ? 'pro' : 'free';
  } catch {
    return 'free';
  }
}

export function persistSimulatedProTier(tier: VoyexaSubscriptionTier): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(VOYEXA_PRO_TIER_STORAGE_KEY, tier);
    }
  } catch {
    // Ignore storage quota or private-mode exceptions
  }
}

export interface RevenueBreakdownPoint {
  month: string;
  monthlySaasFeesUsd: number;
  estimatedAffiliateCommissionsUsd: number;
  bookingRequests: number;
  projectedTotalUsd: number;
}

const SIMULATION_MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/**
 * Generates a deterministic 6-month simulated revenue breakdown comparing
 * Monthly SaaS Fees vs. Estimated Affiliate Commissions (100% offline sandbox).
 */
export function buildSimulatedRevenueSeries(
  metrics: PartnerMonetizationMetrics
): RevenueBreakdownPoint[] {
  const baseSaas = metrics.monthlySaasFeeUsd;
  const baseCommissions = Math.max(35, Math.round(metrics.estimatedEarningsUsd * 0.55));
  const multipliers = [0.68, 0.78, 0.85, 0.94, 1.05, 1.18];

  return SIMULATION_MONTHS.map((month, idx) => {
    const scale = multipliers[idx] ?? 1;
    const monthlySaasFeesUsd = baseSaas;
    const estimatedAffiliateCommissionsUsd = Math.round(baseCommissions * scale);
    const bookingRequests = Math.max(2, Math.round(metrics.bookingRequestsCount * scale));
    return {
      month,
      monthlySaasFeesUsd,
      estimatedAffiliateCommissionsUsd,
      bookingRequests,
      projectedTotalUsd: monthlySaasFeesUsd + estimatedAffiliateCommissionsUsd,
    };
  });
}

function escapeCsvCell(raw: string | number): string {
  const str = String(raw);
  // Neutralize spreadsheet formula injection characters
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Builds a RFC-4180 CSV export of simulated partner SaaS & affiliate data.
 * Clearly marks all figures as DEC-17 sandbox simulations ($0.00 live charge).
 */
export function buildSimulatedCommissionsCsv(
  series: readonly RevenueBreakdownPoint[],
  metrics: PartnerMonetizationMetrics
): string {
  const header = [
    'Month',
    'Active Plan',
    'Active Listings',
    'Booking Requests (Simulated)',
    'Monthly SaaS Fees USD (Simulated)',
    'Estimated Affiliate Commissions USD (Simulated)',
    'Projected Total USD (Simulated)',
    'Live Real Charge USD',
    'Governance Status',
  ];

  const rows = series.map((point) => [
    point.month,
    metrics.activePlanName,
    metrics.listingsCount,
    point.bookingRequests,
    point.monthlySaasFeesUsd,
    point.estimatedAffiliateCommissionsUsd,
    point.projectedTotalUsd,
    '0.00',
    'SIMULATED ONLY - DEC-17 PENDING',
  ]);

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function downloadSimulatedCommissionsCsv(
  series: readonly RevenueBreakdownPoint[],
  metrics: PartnerMonetizationMetrics
): string {
  const csvContent = buildSimulatedCommissionsCsv(series, metrics);
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'voyexa-simulated-revenue-commissions.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return csvContent;
}

