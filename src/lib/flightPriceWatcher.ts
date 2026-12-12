import { getSimulatedFlightsForDestination } from './partnerAPIs';
import { Trip } from '../types/voyexa';

export const FLIGHT_PRICE_WATCHER_STORAGE_KEY = 'voyexa_flight_price_watchers_v1';

export const FLIGHT_PRICE_WATCHER_DISCLAIMER =
  'Simulated Flight Pricing (Sandbox Only - DEC-17) · No live airline fare feeds or payments connected.';

export interface FlightPricePoint {
  label: string;
  priceUsd: number;
}

export interface FlightPriceWatch {
  id: string;
  tripId: string;
  destinationId: string;
  flightNumber: string;
  airline: string;
  originCode: string;
  destinationCode: string;
  cabinClass: string;
  stopsLabel: string;
  travellers: number;
  baselinePriceUsd: number;
  currentPriceUsd: number;
  thresholdPriceUsd: number;
  priceHistory: FlightPricePoint[];
  active: boolean;
  alertDismissed: boolean;
  lastCheckedAt: string;
}

export interface TriggeredFlightPriceAlert {
  watch: FlightPriceWatch;
  estimatedSavingsUsd: number;
  belowThresholdByUsd: number;
  savingsPercent: number;
  headline: string;
}

export interface FlightSavingsSummary {
  totalBaselineUsd: number;
  totalCurrentUsd: number;
  totalSavingsUsd: number;
  averageSavingsPercent: number;
  lowestCurrentFareUsd: number | null;
  activeWatchCount: number;
  triggeredAlertCount: number;
}

const IATA_CODE_REGEX = /^[A-Z]{3}$/;

export function normalizeAirportCode(code: string): string | null {
  const cleaned = String(code || '').trim().toUpperCase();
  if (!IATA_CODE_REGEX.test(cleaned)) return null;
  return cleaned;
}

export function extractAirportCodeFromText(text: string): string | null {
  const parenMatch = text.match(/\(([A-Z]{3})\)/);
  if (parenMatch) return parenMatch[1];
  const tokenMatch = text.match(/\b([A-Z]{3})\b/);
  return tokenMatch ? tokenMatch[1] : null;
}

function clampPrice(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.max(45, Math.round(value));
}

export const HISTORICAL_TREND_DAYS = 30;

export interface ThirtyDayTrendMetrics {
  low30dUsd: number;
  high30dUsd: number;
  average30dUsd: number;
  change30dUsd: number;
  change30dPercent: number;
  trendDirection: 'down' | 'up' | 'flat';
}

function buildDeterministicHistory(
  baselinePriceUsd: number,
  currentPriceUsd: number,
  seedOffset: number
): FlightPricePoint[] {
  const history: FlightPricePoint[] = [];
  const totalDays = HISTORICAL_TREND_DAYS;

  for (let i = 0; i < totalDays - 1; i++) {
    const daysAgo = totalDays - 1 - i;
    const progress = i / (totalDays - 1);
    const interpolated = baselinePriceUsd + (currentPriceUsd - baselinePriceUsd) * progress;
    const weeklyCycle = Math.sin((i + seedOffset) * 0.72) * 0.045;
    const microWave = Math.cos((i * 1.35 + seedOffset * 0.5)) * 0.025;
    const midTripBump = Math.sin(progress * Math.PI) * 0.03;
    const simulated = clampPrice(interpolated * (1 + weeklyCycle + microWave + midTripBump));

    const label =
      daysAgo === 1
        ? 'Yesterday'
        : daysAgo === totalDays - 1
          ? '30d ago'
          : `${daysAgo}d ago`;

    history.push({ label, priceUsd: simulated });
  }

  history.push({ label: 'Today', priceUsd: clampPrice(currentPriceUsd) });
  return history;
}

/**
 * Ensures any watch (including legacy 7-day entries persisted in localStorage)
 * always exposes a complete 30-day historical price series ending at currentPriceUsd.
 */
export function ensureThirtyDayHistory(watch: FlightPriceWatch): FlightPricePoint[] {
  if (Array.isArray(watch.priceHistory) && watch.priceHistory.length >= HISTORICAL_TREND_DAYS) {
    return watch.priceHistory.slice(-HISTORICAL_TREND_DAYS);
  }
  const seed =
    (watch.originCode.charCodeAt(0) || 65) +
    (watch.destinationCode.charCodeAt(0) || 75) +
    watch.flightNumber.length * 7;
  return buildDeterministicHistory(watch.baselinePriceUsd, watch.currentPriceUsd, seed);
}

/**
 * Computes 30-day low, average, high, and net change metrics for a route's historical price trend.
 */
export function getThirtyDayTrendMetrics(
  priceHistory: FlightPricePoint[]
): ThirtyDayTrendMetrics {
  if (!Array.isArray(priceHistory) || priceHistory.length === 0) {
    return {
      low30dUsd: 0,
      high30dUsd: 0,
      average30dUsd: 0,
      change30dUsd: 0,
      change30dPercent: 0,
      trendDirection: 'flat',
    };
  }

  const prices = priceHistory.map((pt) => pt.priceUsd);
  const low30dUsd = Math.min(...prices);
  const high30dUsd = Math.max(...prices);
  const sum = prices.reduce((acc, p) => acc + p, 0);
  const average30dUsd = Math.round(sum / prices.length);
  const first = prices[0];
  const latest = prices[prices.length - 1];
  const change30dUsd = Math.round(latest - first);
  const change30dPercent = first > 0 ? Math.round((change30dUsd / first) * 100) : 0;
  const trendDirection: 'down' | 'up' | 'flat' =
    change30dUsd < 0 ? 'down' : change30dUsd > 0 ? 'up' : 'flat';

  return {
    low30dUsd,
    high30dUsd,
    average30dUsd,
    change30dUsd,
    change30dPercent,
    trendDirection,
  };
}

export interface AlternateAirlineComparison {
  alternateAirline: string;
  alternateFlightNumber: string;
  alternateRouteLabel: string;
  currentPriceUsd: number;
  priceDeltaUsd: number;
  priceHistory: FlightPricePoint[];
}

const FALLBACK_ALTERNATE_CARRIERS: ReadonlyArray<{ airline: string; prefix: string }> = [
  { airline: 'SkyBridge International (Simulated)', prefix: 'SB' },
  { airline: 'Global Horizon Air (Simulated)', prefix: 'GH' },
  { airline: 'Pacific Meridian Airways (Simulated)', prefix: 'PM' },
];

/**
 * Returns a 30-day historical price series for an alternate airline to compare
 * side-by-side against the primary watched route. Prefers another active/watched
 * carrier in the same trip when available, and deterministically synthesizes an
 * alternate sandbox carrier on the same route when only one route is watched.
 */
export function getAlternateAirlineComparison(
  primaryWatch: FlightPriceWatch,
  allWatches: FlightPriceWatch[] = []
): AlternateAirlineComparison {
  const primaryHistory = ensureThirtyDayHistory(primaryWatch);
  const peers = allWatches
    .filter((w) => w.id !== primaryWatch.id)
    .sort((a, b) => a.currentPriceUsd - b.currentPriceUsd);

  if (peers.length > 0) {
    const peer = peers[0];
    const peerHistory = ensureThirtyDayHistory(peer);
    const alignedHistory: FlightPricePoint[] = primaryHistory.map((pt, idx) => ({
      label: pt.label,
      priceUsd: peerHistory[idx]?.priceUsd ?? peer.currentPriceUsd,
    }));

    return {
      alternateAirline: peer.airline,
      alternateFlightNumber: peer.flightNumber,
      alternateRouteLabel: `${peer.originCode} → ${peer.destinationCode}`,
      currentPriceUsd: peer.currentPriceUsd,
      priceDeltaUsd: Math.round(primaryWatch.currentPriceUsd - peer.currentPriceUsd),
      priceHistory: alignedHistory,
    };
  }

  const seed =
    (primaryWatch.originCode.charCodeAt(0) || 65) +
    (primaryWatch.destinationCode.charCodeAt(0) || 75) +
    primaryWatch.flightNumber.length * 11;
  const fallback =
    FALLBACK_ALTERNATE_CARRIERS.find(
      (c) => c.airline.toLowerCase() !== primaryWatch.airline.toLowerCase()
    ) ?? FALLBACK_ALTERNATE_CARRIERS[0];

  const altBaseline = clampPrice(primaryWatch.baselinePriceUsd * 1.04);
  const altCurrent = clampPrice(primaryWatch.currentPriceUsd * 1.07);
  const rawAltHistory = buildDeterministicHistory(altBaseline, altCurrent, seed + 19);
  const alignedHistory: FlightPricePoint[] = primaryHistory.map((pt, idx) => ({
    label: pt.label,
    priceUsd: rawAltHistory[idx]?.priceUsd ?? altCurrent,
  }));

  return {
    alternateAirline: fallback.airline,
    alternateFlightNumber: `${fallback.prefix}-${320 + (seed % 500)}`,
    alternateRouteLabel: `${primaryWatch.originCode} → ${primaryWatch.destinationCode}`,
    currentPriceUsd: altCurrent,
    priceDeltaUsd: Math.round(primaryWatch.currentPriceUsd - altCurrent),
    priceHistory: alignedHistory,
  };
}

/**
 * Generates deterministic, realistic sandbox flight watches seeded from the
 * trip's destination offers in partnerAPIs.ts so route codes, airlines, and
 * baseline fares stay consistent across the entire VOYEXA Trips workspace.
 */
export function createDefaultFlightWatchesForTrip(
  trip: Trip,
  nowIso: string = new Date().toISOString()
): FlightPriceWatch[] {
  const simulatedOffers = getSimulatedFlightsForDestination(
    trip.destinationId,
    Math.max(1, trip.travellers || 1)
  );
  const tripOriginOverride = extractAirportCodeFromText(trip.startingLocation || '');

  return simulatedOffers.slice(0, 3).map((offer, idx) => {
    const details = offer.flightDetails;
    const baselinePriceUsd = clampPrice(offer.simulatedPriceUsd);
    // First route starts slightly below baseline & threshold so the user immediately sees
    // estimated savings and an actionable drop alert; subsequent routes hover near/above threshold.
    const priceMultiplier = idx === 0 ? 0.86 : idx === 1 ? 0.96 : 1.03;
    const thresholdMultiplier = idx === 0 ? 0.9 : idx === 1 ? 0.91 : 0.92;
    const currentPriceUsd = clampPrice(baselinePriceUsd * priceMultiplier);
    const thresholdPriceUsd = clampPrice(baselinePriceUsd * thresholdMultiplier);
    const originCode = idx === 0 && tripOriginOverride ? tripOriginOverride : details?.originCode ?? 'LHR';
    const destinationCode = details?.destinationCode ?? trip.destinationId.slice(0, 3).toUpperCase();

    return {
      id: `fpw-${trip.id}-${idx + 1}-${details?.flightNumber ?? offer.id}`,
      tripId: trip.id,
      destinationId: trip.destinationId,
      flightNumber: details?.flightNumber ?? `VX-${104 + idx * 111}`,
      airline: details?.airline ?? offer.name,
      originCode,
      destinationCode,
      cabinClass: details?.cabinClass ?? 'Economy Flex',
      stopsLabel: details?.stopsLabel ?? 'Nonstop',
      travellers: Math.max(1, trip.travellers || 1),
      baselinePriceUsd,
      currentPriceUsd,
      thresholdPriceUsd,
      priceHistory: buildDeterministicHistory(baselinePriceUsd, currentPriceUsd, idx * 13 + 3),
      active: true,
      alertDismissed: false,
      lastCheckedAt: nowIso,
    };
  });
}

export function createFlightPriceWatch(params: {
  tripId: string;
  destinationId: string;
  originCode: string;
  destinationCode: string;
  airline: string;
  flightNumber?: string;
  cabinClass?: string;
  stopsLabel?: string;
  travellers?: number;
  baselinePriceUsd: number;
  thresholdPriceUsd: number;
  currentPriceUsd?: number;
  nowIso?: string;
}): { ok: true; watch: FlightPriceWatch } | { ok: false; error: string } {
  const origin = normalizeAirportCode(params.originCode);
  const destination = normalizeAirportCode(params.destinationCode);

  if (!origin || !destination) {
    return {
      ok: false,
      error: 'Please enter valid 3-letter airport codes (for example, LHR and KIX).',
    };
  }
  if (origin === destination) {
    return {
      ok: false,
      error: 'Origin and destination airport codes must be different.',
    };
  }

  const airline = String(params.airline || '').trim();
  if (airline.length < 2) {
    return { ok: false, error: 'Please enter an airline or route label.' };
  }

  const baseline = Number(params.baselinePriceUsd);
  const threshold = Number(params.thresholdPriceUsd);
  const current =
    params.currentPriceUsd !== undefined ? Number(params.currentPriceUsd) : baseline;

  if (!Number.isFinite(baseline) || baseline < 50 || baseline > 50000) {
    return { ok: false, error: 'Baseline ticket price must be between $50 and $50,000.' };
  }
  if (!Number.isFinite(threshold) || threshold < 45 || threshold > 50000) {
    return { ok: false, error: 'Target alert threshold must be between $45 and $50,000.' };
  }
  if (!Number.isFinite(current) || current < 45 || current > 50000) {
    return { ok: false, error: 'Current ticket price must be between $45 and $50,000.' };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const safeBaseline = clampPrice(baseline);
  const safeCurrent = clampPrice(current);
  const safeThreshold = clampPrice(threshold);
  const normalizedFlightNumber =
    String(params.flightNumber || '')
      .trim()
      .toUpperCase() || `VX-${Math.floor(200 + (origin.charCodeAt(0) + destination.charCodeAt(0)) % 700)}`;

  const watch: FlightPriceWatch = {
    id: `fpw-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tripId: params.tripId,
    destinationId: params.destinationId,
    flightNumber: normalizedFlightNumber,
    airline: airline.includes('(Simulated)') ? airline : `${airline} (Simulated)`,
    originCode: origin,
    destinationCode: destination,
    cabinClass: String(params.cabinClass || 'Economy Flex').trim() || 'Economy Flex',
    stopsLabel: String(params.stopsLabel || 'Nonstop').trim() || 'Nonstop',
    travellers: Math.max(1, Math.min(20, Math.round(params.travellers ?? 1))),
    baselinePriceUsd: safeBaseline,
    currentPriceUsd: safeCurrent,
    thresholdPriceUsd: safeThreshold,
    priceHistory: buildDeterministicHistory(safeBaseline, safeCurrent, origin.charCodeAt(0)),
    active: true,
    alertDismissed: false,
    lastCheckedAt: nowIso,
  };

  return { ok: true, watch };
}

/**
 * Computes estimated savings for a single watched flight against its baseline fare.
 */
export function getWatchSavingsMetrics(watch: FlightPriceWatch): {
  estimatedSavingsUsd: number;
  savingsPercent: number;
  belowThresholdByUsd: number;
  aboveThresholdByUsd: number;
  isBelowThreshold: boolean;
} {
  const estimatedSavingsUsd = Math.max(0, Math.round(watch.baselinePriceUsd - watch.currentPriceUsd));
  const savingsPercent =
    watch.baselinePriceUsd > 0
      ? Math.round((estimatedSavingsUsd / watch.baselinePriceUsd) * 100)
      : 0;
  const isBelowThreshold = watch.currentPriceUsd <= watch.thresholdPriceUsd;
  const belowThresholdByUsd = isBelowThreshold
    ? Math.max(0, Math.round(watch.thresholdPriceUsd - watch.currentPriceUsd))
    : 0;
  const aboveThresholdByUsd = isBelowThreshold
    ? 0
    : Math.max(0, Math.round(watch.currentPriceUsd - watch.thresholdPriceUsd));

  return {
    estimatedSavingsUsd,
    savingsPercent,
    belowThresholdByUsd,
    aboveThresholdByUsd,
    isBelowThreshold,
  };
}

/**
 * Evaluates all active watches and returns triggered price-drop alerts whenever
 * a flight's current ticket price drops to or below its configured threshold.
 */
export function evaluateFlightPriceAlerts(
  watches: FlightPriceWatch[]
): TriggeredFlightPriceAlert[] {
  if (!Array.isArray(watches) || watches.length === 0) return [];

  const alerts: TriggeredFlightPriceAlert[] = [];

  for (const watch of watches) {
    if (!watch || !watch.active) continue;
    if (!Number.isFinite(watch.currentPriceUsd) || !Number.isFinite(watch.thresholdPriceUsd)) {
      continue;
    }

    const metrics = getWatchSavingsMetrics(watch);
    if (!metrics.isBelowThreshold) continue;

    const savingsSuffix =
      metrics.estimatedSavingsUsd > 0
        ? ` — est. $${metrics.estimatedSavingsUsd.toLocaleString()} saved (${metrics.savingsPercent}%)`
        : ' — at or below your target fare';

    alerts.push({
      watch,
      estimatedSavingsUsd: metrics.estimatedSavingsUsd,
      belowThresholdByUsd: metrics.belowThresholdByUsd,
      savingsPercent: metrics.savingsPercent,
      headline: `Price Drop Alert: ${watch.flightNumber} (${watch.originCode} → ${watch.destinationCode}) is $${watch.currentPriceUsd.toLocaleString()}${savingsSuffix}`,
    });
  }

  return alerts.sort((a, b) => b.estimatedSavingsUsd - a.estimatedSavingsUsd);
}

/**
 * Aggregates estimated flight savings and alert telemetry across a trip's watched routes.
 */
export function calculateFlightSavingsSummary(
  watches: FlightPriceWatch[]
): FlightSavingsSummary {
  if (!Array.isArray(watches) || watches.length === 0) {
    return {
      totalBaselineUsd: 0,
      totalCurrentUsd: 0,
      totalSavingsUsd: 0,
      averageSavingsPercent: 0,
      lowestCurrentFareUsd: null,
      activeWatchCount: 0,
      triggeredAlertCount: 0,
    };
  }

  const activeWatches = watches.filter((w) => w.active);
  const pool = activeWatches.length > 0 ? activeWatches : watches;

  let totalBaselineUsd = 0;
  let totalCurrentUsd = 0;
  let totalSavingsUsd = 0;
  let lowestCurrentFareUsd: number | null = null;

  for (const watch of pool) {
    totalBaselineUsd += watch.baselinePriceUsd;
    totalCurrentUsd += watch.currentPriceUsd;
    totalSavingsUsd += Math.max(0, watch.baselinePriceUsd - watch.currentPriceUsd);
    if (lowestCurrentFareUsd === null || watch.currentPriceUsd < lowestCurrentFareUsd) {
      lowestCurrentFareUsd = watch.currentPriceUsd;
    }
  }

  const averageSavingsPercent =
    totalBaselineUsd > 0 ? Math.round((totalSavingsUsd / totalBaselineUsd) * 100) : 0;
  const triggeredAlertCount = evaluateFlightPriceAlerts(watches).length;

  return {
    totalBaselineUsd: Math.round(totalBaselineUsd),
    totalCurrentUsd: Math.round(totalCurrentUsd),
    totalSavingsUsd: Math.round(totalSavingsUsd),
    averageSavingsPercent,
    lowestCurrentFareUsd,
    activeWatchCount: activeWatches.length,
    triggeredAlertCount,
  };
}

/**
 * Simulates an offline sandbox fare check across watched routes.
 * - mode 'auto': applies bounded realistic fare movements (-7% to +4%).
 * - mode 'drop': simulates a verified sandbox fare drop below threshold on active routes
 *   so users can immediately test alert banners, toast notifications, and savings deltas.
 */
export function simulateMarketPriceRefresh(
  watches: FlightPriceWatch[],
  mode: 'auto' | 'drop' = 'auto',
  nowIso: string = new Date().toISOString(),
  stepSeed = 1
): { updatedWatches: FlightPriceWatch[]; newlyTriggered: TriggeredFlightPriceAlert[] } {
  const previouslyTriggeredIds = new Set(
    evaluateFlightPriceAlerts(watches).map((alert) => alert.watch.id)
  );

  const updatedWatches = watches.map((watch, idx) => {
    if (!watch.active) return watch;

    let nextPriceUsd: number;
    if (mode === 'drop') {
      const targetDip = Math.max(12, Math.round(watch.thresholdPriceUsd * (0.04 + (idx % 3) * 0.025)));
      nextPriceUsd = clampPrice(Math.min(watch.currentPriceUsd - 15, watch.thresholdPriceUsd - targetDip));
    } else {
      const cycle = [-0.06, -0.03, 0.03, -0.05, 0.02, -0.04];
      const deltaRatio = cycle[(idx + stepSeed) % cycle.length];
      const rawNext = watch.currentPriceUsd * (1 + deltaRatio);
      const minFloor = Math.max(45, Math.round(watch.baselinePriceUsd * 0.68));
      const maxCeiling = Math.round(watch.baselinePriceUsd * 1.15);
      nextPriceUsd = clampPrice(Math.min(maxCeiling, Math.max(minFloor, rawNext)));
    }

    const baseHistory = ensureThirtyDayHistory(watch);
    const shiftedHistory = baseHistory.slice(-(HISTORICAL_TREND_DAYS - 1));
    const nextHistory = [
      ...shiftedHistory.map((pt, i) => {
        const daysAgo = HISTORICAL_TREND_DAYS - 1 - i;
        return {
          ...pt,
          label:
            daysAgo === 1
              ? 'Yesterday'
              : daysAgo === HISTORICAL_TREND_DAYS - 1
                ? '30d ago'
                : `${daysAgo}d ago`,
        };
      }),
      { label: 'Today', priceUsd: nextPriceUsd },
    ];

    const droppedBelowThreshold = nextPriceUsd <= watch.thresholdPriceUsd;

    return {
      ...watch,
      currentPriceUsd: nextPriceUsd,
      priceHistory: nextHistory,
      alertDismissed: droppedBelowThreshold ? false : watch.alertDismissed,
      lastCheckedAt: nowIso,
    };
  });

  const allTriggered = evaluateFlightPriceAlerts(updatedWatches);
  const newlyTriggered = allTriggered.filter(
    (alert) => mode === 'drop' || !previouslyTriggeredIds.has(alert.watch.id)
  );

  return { updatedWatches, newlyTriggered };
}

export function loadStoredFlightWatches(): Record<string, FlightPriceWatch[]> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(FLIGHT_PRICE_WATCHER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, FlightPriceWatch[]>;
  } catch {
    return {};
  }
}

export function saveStoredFlightWatches(byTrip: Record<string, FlightPriceWatch[]>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FLIGHT_PRICE_WATCHER_STORAGE_KEY, JSON.stringify(byTrip));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  const sanitized =
    typeof value === 'string' && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export interface FlightPriceCsvExportParams {
  tripName: string;
  watch: FlightPriceWatch;
  allWatches?: FlightPriceWatch[];
  includeAlternate?: boolean;
  currency?: string;
  convertUsd?: (usd: number) => number;
}

export interface FlightPriceCsvExportResult {
  csv: string;
  filename: string;
  rowCount: number;
}

/**
 * Builds an RFC 4180 spreadsheet-safe CSV containing the full 30-day historical
 * simulated price series for the selected flight route (plus optional alternate
 * airline comparison columns when comparison mode is enabled).
 */
export function buildFlightPriceHistoryCsv(
  params: FlightPriceCsvExportParams
): FlightPriceCsvExportResult {
  const {
    tripName,
    watch,
    allWatches = [],
    includeAlternate = false,
    currency = 'USD',
    convertUsd = (usd: number) => Math.round(usd),
  } = params;

  const history = ensureThirtyDayHistory(watch);
  const alternate = includeAlternate
    ? getAlternateAirlineComparison(watch, allWatches)
    : null;
  const routeLabel = `${watch.originCode}-${watch.destinationCode}`;
  const targetConverted = Math.round(convertUsd(watch.thresholdPriceUsd));
  const baselineConverted = Math.round(convertUsd(watch.baselinePriceUsd));

  const headers = [
    'Day_Index',
    'Day_Label',
    'Trip_Name',
    'Airline',
    'Flight_Number',
    'Route',
    'Cabin_Class',
    'Travellers',
    'Currency',
    'Simulated_Fare',
    'Target_Threshold',
    'Baseline_Fare',
    'Est_Savings_Vs_Baseline',
    'Below_Threshold',
    ...(alternate
      ? [
          'Alternate_Airline',
          'Alternate_Flight',
          'Alternate_Simulated_Fare',
          'Spread_Vs_Alternate',
        ]
      : []),
    'Governance_Note',
  ];

  const rows = history.map((pt, idx) => {
    const fareConverted = Math.round(convertUsd(pt.priceUsd));
    const estSavings = Math.max(0, baselineConverted - fareConverted);
    const belowThreshold = fareConverted <= targetConverted;
    const altFareUsd = alternate?.priceHistory[idx]?.priceUsd;
    const altConverted =
      alternate && typeof altFareUsd === 'number' ? Math.round(convertUsd(altFareUsd)) : null;

    const cells: Array<string | number | boolean> = [
      idx + 1,
      pt.label,
      tripName,
      watch.airline,
      watch.flightNumber,
      routeLabel,
      watch.cabinClass,
      watch.travellers,
      currency,
      fareConverted,
      targetConverted,
      baselineConverted,
      estSavings,
      belowThreshold ? 'Yes' : 'No',
      ...(alternate && altConverted !== null
        ? [
            alternate.alternateAirline,
            alternate.alternateFlightNumber,
            altConverted,
            fareConverted - altConverted,
          ]
        : []),
      'DEC-17 Simulated Sandbox Only ($0.00 Charged)',
    ];

    return cells.map(escapeCsvCell).join(',');
  });

  const slug = `${watch.originCode}-${watch.destinationCode}-${watch.flightNumber}`
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return {
    csv: [headers.join(','), ...rows].join('\n'),
    filename: `voyexa-flight-trend-${slug}-30d.csv`,
    rowCount: rows.length,
  };
}

/**
 * Triggers a 100% client-side offline CSV file download for spreadsheet analysis.
 */
export function downloadFlightPriceHistoryCsv(
  params: FlightPriceCsvExportParams
): FlightPriceCsvExportResult {
  const result = buildFlightPriceHistoryCsv(params);
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([result.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', result.filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
  return result;
}

