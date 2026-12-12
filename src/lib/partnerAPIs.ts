import { SEED_PLACES } from '../data/catalog';
import { Place, PlaceCategory } from '../types/voyexa';
import {
  DEC_17_COMMERCIAL_DISCLAIMER,
  getPartnerOptionForCategory,
  isPartnerBookablePlace,
} from './commercialHub';
import { generateSandboxReferenceCode } from './sandboxReservations';

/**
 * Stage 6B — Plug-and-Play Partner API Adapter Architecture (DEC-17 Gated)
 *
 * Switching any vertical from Sandbox simulation to a live commercial provider
 * post-DEC-17 approval requires changing only the single ACTIVE_BOOKING_PROVIDER
 * line (or provider factory registration) and supplying server-side credentials.
 */
export type BookingProvider = 'sandbox' | 'amadeus' | 'bookingcom' | 'viator' | 'ubereats';

export type PaymentProvider = 'sandbox' | 'stripe';

/**
 * Single configuration line controlling the active booking adapter.
 * Permanently locked to 'sandbox' until DEC-17 Owner Approval is granted.
 */
export const ACTIVE_BOOKING_PROVIDER: BookingProvider = 'sandbox';

/**
 * Single configuration line controlling the active payment adapter.
 * Permanently locked to 'sandbox' until DEC-17 Owner Approval is granted.
 */
export const ACTIVE_PAYMENT_PROVIDER: PaymentProvider = 'sandbox';

export interface PartnerSearchParams {
  query?: string;
  destinationId?: string;
  category?: PlaceCategory;
  date?: string;
  partySize?: number;
  maxResults?: number;
}

export interface MockFlightDetails {
  flightNumber: string;
  airline: string;
  originCode: string;
  destinationCode: string;
  departureTime: string;
  arrivalTime: string;
  durationLabel: string;
  cabinClass: string;
  stopsLabel: string;
  simulatedStatus: 'On Time' | 'Boarding' | 'Scheduled';
  gate: string;
}

export interface MockTrainDetails {
  trainNumber: string;
  operator: string;
  originStation: string;
  originCode: string;
  destinationStation: string;
  destinationCode: string;
  departureTime: string;
  arrivalTime: string;
  durationLabel: string;
  coachClass: string;
  stopsLabel: string;
  serviceType: string;
  simulatedStatus: 'On Time' | 'Boarding' | 'Scheduled';
  platform: string;
  isConnectingCorridor?: boolean;
  corridorNote?: string;
}

export interface PartnerSearchResult {
  id: string;
  placeId: string;
  name: string;
  category: PlaceCategory;
  destinationId: string;
  address: string;
  provider: BookingProvider;
  partnerName: string;
  poweredByLabel: string;
  simulatedPriceUsd: number;
  currency: 'USD';
  isSandboxSimulation: boolean;
  flightDetails?: MockFlightDetails;
  trainDetails?: MockTrainDetails;
}

export interface PartnerBookOptions {
  partySize?: number;
  requestedDate?: string;
  tripId?: string;
  specialNotes?: string;
}

export interface PartnerBookingConfirmation {
  bookingId: string;
  referenceCode: string;
  itemId: string;
  itemName: string;
  category: PlaceCategory;
  provider: BookingProvider;
  partnerName: string;
  status: 'Pending Partner Review' | 'Simulated Confirmed';
  simulatedEstimateUsd: number;
  chargedUsd: number;
  commissionPercent: number;
  isSandboxSimulation: boolean;
  dec17Approved: boolean;
  createdAt: string;
  disclaimer: string;
}

export interface PartnerBookingService {
  readonly provider: BookingProvider;
  readonly isLive: boolean;
  search(params: PartnerSearchParams): Promise<PartnerSearchResult[]>;
  book(id: string, options?: PartnerBookOptions): Promise<PartnerBookingConfirmation>;
}

/**
 * Maps a commercial PlaceCategory to its future post-DEC-17 partner provider.
 * Healthcare and public emergency entries are intentionally never mapped.
 */
export function getTargetProductionProviderForCategory(
  category: PlaceCategory
): Exclude<BookingProvider, 'sandbox'> | null {
  if (category === 'Flight' || category === 'Train' || category === 'Transport') return 'amadeus';
  if (category === 'Hotel') return 'bookingcom';
  if (category === 'Restaurant' || category === 'Food Delivery') return 'ubereats';
  if (category === 'Theatre' || category === 'Local Guide' || category === 'Gear Rental') {
    return 'viator';
  }
  return null;
}

const DESTINATION_AIRPORT_MAP: Record<string, { code: string; city: string }> = {
  kyoto: { code: 'KIX', city: 'Kyoto / Kansai' },
  lisbon: { code: 'LIS', city: 'Lisbon' },
  reykjavik: { code: 'KEF', city: 'Reykjavik' },
  'cape-town': { code: 'CPT', city: 'Cape Town' },
  bali: { code: 'DPS', city: 'Bali Denpasar' },
  cusco: { code: 'CUZ', city: 'Cusco' },
  paris: { code: 'CDG', city: 'Paris' },
  tokyo: { code: 'HND', city: 'Tokyo Haneda' },
  queenstown: { code: 'ZQN', city: 'Queenstown' },
  marrakech: { code: 'RAK', city: 'Marrakech' },
  colombo: { code: 'CMB', city: 'Colombo' },
  amalfi: { code: 'NAP', city: 'Naples / Amalfi' },
};

export function getSimulatedFlightsForDestination(
  destinationId: string,
  partySize = 1
): PartnerSearchResult[] {
  const safeParty = Math.max(1, Math.min(20, Math.round(partySize || 1)));
  const destInfo = DESTINATION_AIRPORT_MAP[destinationId] ?? {
    code: destinationId.slice(0, 3).toUpperCase() || 'INT',
    city: destinationId,
  };

  const templates: Array<{
    suffix: string;
    flightNumber: string;
    airline: string;
    originCode: string;
    departureTime: string;
    arrivalTime: string;
    durationLabel: string;
    cabinClass: string;
    stopsLabel: string;
    basePriceUsd: number;
    simulatedStatus: 'On Time' | 'Boarding' | 'Scheduled';
    gate: string;
  }> = [
    {
      suffix: 'direct-morning',
      flightNumber: `VX-${104 + (destInfo.code.charCodeAt(0) % 700)}`,
      airline: 'VOYEXA Partner Air (Simulated)',
      originCode: 'LHR',
      departureTime: '08:40',
      arrivalTime: '17:25',
      durationLabel: '8h 45m',
      cabinClass: 'Economy Flex',
      stopsLabel: 'Nonstop',
      basePriceUsd: 420,
      simulatedStatus: 'On Time',
      gate: 'B14',
    },
    {
      suffix: 'express-afternoon',
      flightNumber: `AP-${312 + (destInfo.code.charCodeAt(1) % 500)}`,
      airline: 'SkyBridge International (Simulated)',
      originCode: 'JFK',
      departureTime: '13:15',
      arrivalTime: '23:05',
      durationLabel: '9h 50m',
      cabinClass: 'Premium Cabin',
      stopsLabel: '1 Stop',
      basePriceUsd: 565,
      simulatedStatus: 'Boarding',
      gate: 'A08',
    },
    {
      suffix: 'redeye-saver',
      flightNumber: `GL-${620 + (destInfo.code.charCodeAt(2) % 300)}`,
      airline: 'Global Horizon Airlines (Simulated)',
      originCode: 'SIN',
      departureTime: '21:50',
      arrivalTime: '06:10+1',
      durationLabel: '8h 20m',
      cabinClass: 'Economy Saver',
      stopsLabel: 'Nonstop',
      basePriceUsd: 345,
      simulatedStatus: 'Scheduled',
      gate: 'C22',
    },
  ];

  return templates.map((tpl) => ({
    id: `sbx-flight-${destinationId}-${tpl.suffix}`,
    placeId: `sbx-flight-${destinationId}-${tpl.suffix}`,
    name: `${tpl.airline} · ${tpl.flightNumber} (${tpl.originCode} → ${destInfo.code})`,
    category: 'Flight',
    destinationId,
    address: `${tpl.originCode} → ${destInfo.code} (${destInfo.city})`,
    provider: 'sandbox',
    partnerName: 'Expedia',
    poweredByLabel: 'Powered by Expedia',
    simulatedPriceUsd: tpl.basePriceUsd * safeParty,
    currency: 'USD',
    isSandboxSimulation: true,
    flightDetails: {
      flightNumber: tpl.flightNumber,
      airline: tpl.airline,
      originCode: tpl.originCode,
      destinationCode: destInfo.code,
      departureTime: tpl.departureTime,
      arrivalTime: tpl.arrivalTime,
      durationLabel: tpl.durationLabel,
      cabinClass: tpl.cabinClass,
      stopsLabel: tpl.stopsLabel,
      simulatedStatus: tpl.simulatedStatus,
      gate: tpl.gate,
    },
  }));
}

interface DestinationRailCorridorConfig {
  destinationStation: string;
  destinationCode: string;
  city: string;
  isConnectingCorridor?: boolean;
  corridorNote?: string;
  routes: Array<{
    suffix: string;
    trainNumber: string;
    operator: string;
    originStation: string;
    originCode: string;
    departureTime: string;
    arrivalTime: string;
    durationLabel: string;
    coachClass: string;
    stopsLabel: string;
    serviceType: string;
    basePriceUsd: number;
    simulatedStatus: 'On Time' | 'Boarding' | 'Scheduled';
    platform: string;
  }>;
}

const DESTINATION_RAIL_MAP: Record<string, DestinationRailCorridorConfig> = {
  kyoto: {
    destinationStation: 'Kyoto Station',
    destinationCode: 'KYT',
    city: 'Kyoto',
    routes: [
      {
        suffix: 'nozomi-morning',
        trainNumber: 'NOZ-21',
        operator: 'JR Tokaido Shinkansen (Simulated)',
        originStation: 'Tokyo Station',
        originCode: 'TYO',
        departureTime: '08:00',
        arrivalTime: '10:11',
        durationLabel: '2h 11m',
        coachClass: 'Reserved Standard',
        stopsLabel: 'Express · 3 Stops',
        serviceType: 'High-Speed Bullet Train',
        basePriceUsd: 94,
        simulatedStatus: 'On Time',
        platform: 'Platform 14',
      },
      {
        suffix: 'haruka-airport-rail',
        trainNumber: 'HRK-18',
        operator: 'JR West Haruka Limited Express (Simulated)',
        originStation: 'Kansai Airport Station',
        originCode: 'KIX',
        departureTime: '11:14',
        arrivalTime: '12:34',
        durationLabel: '1h 20m',
        coachClass: 'Green Car',
        stopsLabel: 'Direct · 2 Stops',
        serviceType: 'Airport Express Rail',
        basePriceUsd: 28,
        simulatedStatus: 'Boarding',
        platform: 'Platform 30',
      },
      {
        suffix: 'hikari-afternoon',
        trainNumber: 'HIK-511',
        operator: 'JR Tokaido Shinkansen (Simulated)',
        originStation: 'Shin-Osaka Station',
        originCode: 'OSA',
        departureTime: '15:18',
        arrivalTime: '15:32',
        durationLabel: '0h 14m',
        coachClass: 'Reserved Standard',
        stopsLabel: 'Nonstop',
        serviceType: 'High-Speed Bullet Train',
        basePriceUsd: 22,
        simulatedStatus: 'Scheduled',
        platform: 'Platform 12',
      },
    ],
  },
  ella: {
    destinationStation: 'Ella Railway Station',
    destinationCode: 'ELL',
    city: 'Ella',
    routes: [
      {
        suffix: 'udarata-menike',
        trainNumber: 'SLR-1015',
        operator: 'Sri Lanka Railways Udarata Menike (Simulated)',
        originStation: 'Kandy Station',
        originCode: 'KDY',
        departureTime: '08:47',
        arrivalTime: '15:12',
        durationLabel: '6h 25m',
        coachClass: 'First Class Observation',
        stopsLabel: 'Scenic Highland Line',
        serviceType: 'Scenic Mountain Rail',
        basePriceUsd: 16,
        simulatedStatus: 'On Time',
        platform: 'Platform 2',
      },
      {
        suffix: 'podi-menike-express',
        trainNumber: 'SLR-1005',
        operator: 'Sri Lanka Railways Podi Menike (Simulated)',
        originStation: 'Colombo Fort',
        originCode: 'CMB',
        departureTime: '05:55',
        arrivalTime: '15:20',
        durationLabel: '9h 25m',
        coachClass: '2nd Class Reserved',
        stopsLabel: 'Main Line Express',
        serviceType: 'Intercity Highland Rail',
        basePriceUsd: 14,
        simulatedStatus: 'Boarding',
        platform: 'Platform 1',
      },
      {
        suffix: 'ella-odyssey-scenic',
        trainNumber: 'ODY-1041',
        operator: 'Ella Odyssey Scenic Train (Simulated)',
        originStation: 'Nanu Oya Station',
        originCode: 'NOA',
        departureTime: '12:30',
        arrivalTime: '15:15',
        durationLabel: '2h 45m',
        coachClass: 'Panoramic Reserved',
        stopsLabel: 'Nine Arches Viewpoint Stop',
        serviceType: 'Scenic Tourist Express',
        basePriceUsd: 24,
        simulatedStatus: 'Scheduled',
        platform: 'Platform 1',
      },
    ],
  },
  paris: {
    destinationStation: 'Paris Gare de Lyon',
    destinationCode: 'PLY',
    city: 'Paris',
    routes: [
      {
        suffix: 'tgv-lyon-express',
        trainNumber: 'TGV-6608',
        operator: 'SNCF TGV INOUI (Simulated)',
        originStation: 'Lyon Part-Dieu',
        originCode: 'LYD',
        departureTime: '08:04',
        arrivalTime: '10:01',
        durationLabel: '1h 57m',
        coachClass: '1st Class Comfort',
        stopsLabel: 'Nonstop High-Speed',
        serviceType: 'High-Speed Rail',
        basePriceUsd: 78,
        simulatedStatus: 'On Time',
        platform: 'Hall 1 · Track G',
      },
      {
        suffix: 'eurostar-london',
        trainNumber: 'EST-9014',
        operator: 'Eurostar International (Simulated)',
        originStation: 'London St Pancras',
        originCode: 'STP',
        departureTime: '09:31',
        arrivalTime: '12:47',
        durationLabel: '2h 16m',
        coachClass: 'Standard Premier',
        stopsLabel: 'Direct Channel Tunnel',
        serviceType: 'International High-Speed',
        basePriceUsd: 118,
        simulatedStatus: 'Boarding',
        platform: 'Gare du Nord · Track 5',
      },
      {
        suffix: 'lyria-geneva',
        trainNumber: 'LYR-9764',
        operator: 'TGV Lyria (Simulated)',
        originStation: 'Geneva Cornavin',
        originCode: 'GVA',
        departureTime: '14:29',
        arrivalTime: '17:42',
        durationLabel: '3h 13m',
        coachClass: 'Standard Reserved',
        stopsLabel: '2 Stops',
        serviceType: 'Cross-Border High-Speed',
        basePriceUsd: 89,
        simulatedStatus: 'Scheduled',
        platform: 'Hall 2 · Track K',
      },
    ],
  },
  lisbon: {
    destinationStation: 'Lisboa Gare do Oriente',
    destinationCode: 'ORI',
    city: 'Lisbon',
    routes: [
      {
        suffix: 'alfa-pendular-porto',
        trainNumber: 'AP-122',
        operator: 'CP Alfa Pendular (Simulated)',
        originStation: 'Porto Campanhã',
        originCode: 'OPO',
        departureTime: '08:47',
        arrivalTime: '11:36',
        durationLabel: '2h 49m',
        coachClass: 'Conforto 1st Class',
        stopsLabel: 'Express · 3 Stops',
        serviceType: 'High-Speed Tilting Rail',
        basePriceUsd: 46,
        simulatedStatus: 'On Time',
        platform: 'Platform 3',
      },
      {
        suffix: 'intercidades-faro',
        trainNumber: 'IC-572',
        operator: 'CP Intercidades (Simulated)',
        originStation: 'Faro Station (Algarve)',
        originCode: 'FAO',
        departureTime: '10:35',
        arrivalTime: '14:04',
        durationLabel: '3h 29m',
        coachClass: 'Turística 2nd Class',
        stopsLabel: 'Intercity · 5 Stops',
        serviceType: 'Intercity Rail',
        basePriceUsd: 32,
        simulatedStatus: 'Boarding',
        platform: 'Platform 5',
      },
      {
        suffix: 'regional-coimbra',
        trainNumber: 'IC-514',
        operator: 'CP Intercidades (Simulated)',
        originStation: 'Coimbra-B Station',
        originCode: 'CBP',
        departureTime: '16:12',
        arrivalTime: '18:05',
        durationLabel: '1h 53m',
        coachClass: 'Turística 2nd Class',
        stopsLabel: 'Direct · 2 Stops',
        serviceType: 'Intercity Rail',
        basePriceUsd: 26,
        simulatedStatus: 'Scheduled',
        platform: 'Platform 4',
      },
    ],
  },
  cusco: {
    destinationStation: 'Cusco San Pedro / Poroy Station',
    destinationCode: 'CUZ',
    city: 'Cusco',
    routes: [
      {
        suffix: 'vistadome-machupicchu',
        trainNumber: 'PR-303',
        operator: 'PeruRail Vistadome (Simulated)',
        originStation: 'Ollantaytambo Station',
        originCode: 'OLL',
        departureTime: '08:22',
        arrivalTime: '10:18',
        durationLabel: '1h 56m',
        coachClass: 'Panoramic Observation',
        stopsLabel: 'Sacred Valley Scenic',
        serviceType: 'Andean Panoramic Rail',
        basePriceUsd: 88,
        simulatedStatus: 'On Time',
        platform: 'Track 1',
      },
      {
        suffix: 'expedition-valley',
        trainNumber: 'IR-42',
        operator: 'Inca Rail Voyager (Simulated)',
        originStation: 'Machu Picchu Pueblo',
        originCode: 'MAPI',
        departureTime: '14:30',
        arrivalTime: '18:05',
        durationLabel: '3h 35m',
        coachClass: 'Standard Scenic',
        stopsLabel: '1 Stop (Ollantaytambo)',
        serviceType: 'Highland Scenic Rail',
        basePriceUsd: 68,
        simulatedStatus: 'Boarding',
        platform: 'Track 2',
      },
      {
        suffix: 'titicaca-andean',
        trainNumber: 'PR-201',
        operator: 'PeruRail Titicaca Line (Simulated)',
        originStation: 'Puno Station',
        originCode: 'PUN',
        departureTime: '07:50',
        arrivalTime: '18:10',
        durationLabel: '10h 20m',
        coachClass: 'Observatory Dining',
        stopsLabel: 'La Raya Pass Scenic',
        serviceType: 'Trans-Andean Rail',
        basePriceUsd: 165,
        simulatedStatus: 'Scheduled',
        platform: 'Wanchaq Platform 1',
      },
    ],
  },
  'cape-town': {
    destinationStation: 'Cape Town Central Station',
    destinationCode: 'CPT',
    city: 'Cape Town',
    routes: [
      {
        suffix: 'southern-coastal',
        trainNumber: 'MR-014',
        operator: 'Cape Town Southern Line Rail (Simulated)',
        originStation: 'Simon’s Town Station',
        originCode: 'SMT',
        departureTime: '08:15',
        arrivalTime: '09:18',
        durationLabel: '1h 03m',
        coachClass: 'MetroPlus Reserved',
        stopsLabel: 'False Bay Coastal Line',
        serviceType: 'Coastal Commuter Rail',
        basePriceUsd: 8,
        simulatedStatus: 'On Time',
        platform: 'Platform 6',
      },
      {
        suffix: 'winelands-express',
        trainNumber: 'CW-204',
        operator: 'Cape Winelands Heritage Rail (Simulated)',
        originStation: 'Stellenbosch Station',
        originCode: 'STB',
        departureTime: '10:40',
        arrivalTime: '11:55',
        durationLabel: '1h 15m',
        coachClass: 'First Class Lounge',
        stopsLabel: 'Scenic Regional',
        serviceType: 'Regional Rail',
        basePriceUsd: 24,
        simulatedStatus: 'Boarding',
        platform: 'Platform 9',
      },
      {
        suffix: 'blue-corridor-intercity',
        trainNumber: 'SM-710',
        operator: 'South Africa Intercity Rail (Simulated)',
        originStation: 'Worcester Station',
        originCode: 'WRC',
        departureTime: '14:10',
        arrivalTime: '16:45',
        durationLabel: '2h 35m',
        coachClass: 'Premier Seated',
        stopsLabel: 'Hex River Corridor',
        serviceType: 'Intercity Rail',
        basePriceUsd: 35,
        simulatedStatus: 'Scheduled',
        platform: 'Platform 18',
      },
    ],
  },
  singapore: {
    destinationStation: 'Woodlands Train Checkpoint',
    destinationCode: 'WTC',
    city: 'Singapore',
    routes: [
      {
        suffix: 'tebrau-morning',
        trainNumber: 'KTM-61',
        operator: 'KTM Shuttle Tebrau (Simulated)',
        originStation: 'JB Sentral (Johor Bahru)',
        originCode: 'JBS',
        departureTime: '08:45',
        arrivalTime: '08:50',
        durationLabel: '0h 05m',
        coachClass: 'Standard Reserved',
        stopsLabel: 'Nonstop Cross-Border',
        serviceType: 'Cross-Border Rail Shuttle',
        basePriceUsd: 6,
        simulatedStatus: 'On Time',
        platform: 'Gate 1',
      },
      {
        suffix: 'ets-kl-link',
        trainNumber: 'ETS-9173',
        operator: 'KTM ETS + Tebrau Rail Link (Simulated)',
        originStation: 'KL Sentral',
        originCode: 'KLS',
        departureTime: '09:30',
        arrivalTime: '14:15',
        durationLabel: '4h 45m',
        coachClass: 'Business Class',
        stopsLabel: '1 Transfer (JB Sentral)',
        serviceType: 'Intercity Express Rail',
        basePriceUsd: 34,
        simulatedStatus: 'Boarding',
        platform: 'Gate 2',
      },
      {
        suffix: 'tebrau-evening',
        trainNumber: 'KTM-77',
        operator: 'KTM Shuttle Tebrau (Simulated)',
        originStation: 'JB Sentral (Johor Bahru)',
        originCode: 'JBS',
        departureTime: '18:15',
        arrivalTime: '18:20',
        durationLabel: '0h 05m',
        coachClass: 'Standard Reserved',
        stopsLabel: 'Nonstop Cross-Border',
        serviceType: 'Cross-Border Rail Shuttle',
        basePriceUsd: 6,
        simulatedStatus: 'Scheduled',
        platform: 'Gate 1',
      },
    ],
  },
  santorini: {
    destinationStation: 'Piraeus Rail + Santorini Ferry Link',
    destinationCode: 'PIR',
    city: 'Santorini (via Athens/Piraeus Rail + Ferry)',
    isConnectingCorridor: true,
    corridorNote:
      'Santorini is an Aegean island with no local railway. Rail tickets connect via Athens/Piraeus rail terminals plus island ferry.',
    routes: [
      {
        suffix: 'athens-piraeus-link',
        trainNumber: 'HT-IC51',
        operator: 'Hellenic Train + Ferry Corridor (Simulated)',
        originStation: 'Thessaloniki Station',
        originCode: 'SKG',
        departureTime: '07:08',
        arrivalTime: '11:35',
        durationLabel: '4h 27m',
        coachClass: 'First Class Rail',
        stopsLabel: 'To Athens/Piraeus Port',
        serviceType: 'Mainland Rail + Ferry Link',
        basePriceUsd: 54,
        simulatedStatus: 'On Time',
        platform: 'Athens Track 3',
      },
      {
        suffix: 'airport-piraeus-suburban',
        trainNumber: 'PRO-121',
        operator: 'Proastiakos Suburban Rail (Simulated)',
        originStation: 'Athens Airport Station',
        originCode: 'ATH',
        departureTime: '10:09',
        arrivalTime: '11:12',
        durationLabel: '1h 03m',
        coachClass: 'Standard Rail',
        stopsLabel: 'Direct to Piraeus Ferry Port',
        serviceType: 'Port Connector Rail',
        basePriceUsd: 12,
        simulatedStatus: 'Scheduled',
        platform: 'Platform 2',
      },
    ],
  },
  bali: {
    destinationStation: 'Ketapang Rail + Bali Ferry Link',
    destinationCode: 'KTG',
    city: 'Bali (via Java Rail + Gilimanuk Ferry)',
    isConnectingCorridor: true,
    corridorNote:
      'Bali currently has no island passenger railway. Travellers combine Indonesian KAI Java trains to Ketapang with the Bali Strait ferry.',
    routes: [
      {
        suffix: 'sritanjung-java-link',
        trainNumber: 'KAI-242',
        operator: 'KAI Mutiara Timur (Simulated)',
        originStation: 'Surabaya Gubeng',
        originCode: 'SGU',
        departureTime: '08:55',
        arrivalTime: '15:10',
        durationLabel: '6h 15m',
        coachClass: 'Eksekutif Reserved',
        stopsLabel: 'To Ketapang Ferry Pier',
        serviceType: 'Java Rail + Ferry Link',
        basePriceUsd: 26,
        simulatedStatus: 'On Time',
        platform: 'Platform 3',
      },
      {
        suffix: 'wijayakusuma-night',
        trainNumber: 'KAI-118',
        operator: 'KAI Wijayakusuma (Simulated)',
        originStation: 'Yogyakarta Tugu',
        originCode: 'YK',
        departureTime: '18:20',
        arrivalTime: '06:35+1',
        durationLabel: '12h 15m',
        coachClass: 'Eksekutif Sleeper Seat',
        stopsLabel: 'To Ketapang Ferry Pier',
        serviceType: 'Overnight Rail + Ferry Link',
        basePriceUsd: 38,
        simulatedStatus: 'Scheduled',
        platform: 'Platform 4',
      },
    ],
  },
  maldives: {
    destinationStation: 'Regional Rail + Inter-Atoll Ferry Note',
    destinationCode: 'MLE',
    city: 'Malé Atolls (Ferry & Air Hub)',
    isConnectingCorridor: true,
    corridorNote:
      'The Maldives archipelago has no passenger railway. Inter-island transit runs via MTCC RTL ferries, speedboats, and domestic flights.',
    routes: [
      {
        suffix: 'colombo-gateway-rail',
        trainNumber: 'SLR-8050',
        operator: 'Regional Connector Rail (Simulated)',
        originStation: 'Galle Station (Sri Lanka Hub)',
        originCode: 'GLE',
        departureTime: '07:15',
        arrivalTime: '09:35',
        durationLabel: '2h 20m',
        coachClass: '1st Class Coastal',
        stopsLabel: 'To Colombo Air Gateway',
        serviceType: 'Regional Hub Rail Link',
        basePriceUsd: 12,
        simulatedStatus: 'Scheduled',
        platform: 'Platform 1',
      },
    ],
  },
  reykjavik: {
    destinationStation: 'BSÍ Coach Hub (No Railway in Iceland)',
    destinationCode: 'BSI',
    city: 'Reykjavík (Coach & Air Corridor)',
    isConnectingCorridor: true,
    corridorNote:
      'Iceland has no public passenger railway. Airport-to-city transit runs via Flybus / Airport Direct coaches into BSÍ Bus Terminal.',
    routes: [
      {
        suffix: 'flybus-kef-bsi',
        trainNumber: 'BUS-KEF1',
        operator: 'Reykjavík Airport Express Coach (Simulated)',
        originStation: 'Keflavík Airport (KEF)',
        originCode: 'KEF',
        departureTime: '08:30',
        arrivalTime: '09:15',
        durationLabel: '0h 45m',
        coachClass: 'Express Coach (No Rail)',
        stopsLabel: 'Nonstop to BSÍ Terminal',
        serviceType: 'Airport Express Coach',
        basePriceUsd: 32,
        simulatedStatus: 'On Time',
        platform: 'Arrivals Bay 2',
      },
    ],
  },
  queenstown: {
    destinationStation: 'South Island Rail + Alpine Coach Link',
    destinationCode: 'ZQN',
    city: 'Queenstown (via TranzAlpine Rail + Coach)',
    isConnectingCorridor: true,
    corridorNote:
      'Queenstown has no direct railway station; travellers pair the scenic TranzAlpine train (Christchurch–Greymouth) with West Coast coaches.',
    routes: [
      {
        suffix: 'tranzalpine-scenic',
        trainNumber: 'GRJ-803',
        operator: 'Great Journeys NZ TranzAlpine (Simulated)',
        originStation: 'Christchurch Station',
        originCode: 'CHC',
        departureTime: '08:15',
        arrivalTime: '13:05',
        durationLabel: '4h 50m',
        coachClass: 'Scenic Plus',
        stopsLabel: 'Arthur’s Pass · Coach onward to ZQN',
        serviceType: 'Scenic Rail + Coach Link',
        basePriceUsd: 155,
        simulatedStatus: 'On Time',
        platform: 'Platform 1',
      },
    ],
  },
};

export function getSimulatedTrainsForDestination(
  destinationId: string,
  partySize = 1
): PartnerSearchResult[] {
  const safeParty = Math.max(1, Math.min(20, Math.round(partySize || 1)));
  const railConfig = DESTINATION_RAIL_MAP[destinationId] ?? {
    destinationStation: `${destinationId.toUpperCase()} Central Station`,
    destinationCode: destinationId.slice(0, 3).toUpperCase() || 'STN',
    city: destinationId,
    routes: [
      {
        suffix: 'intercity-morning',
        trainNumber: 'VX-R108',
        operator: 'VOYEXA Regional Rail (Simulated)',
        originStation: 'Central Gateway Station',
        originCode: 'CEN',
        departureTime: '08:30',
        arrivalTime: '11:15',
        durationLabel: '2h 45m',
        coachClass: 'Reserved Standard',
        stopsLabel: 'Intercity Express',
        serviceType: 'Intercity Rail',
        basePriceUsd: 48,
        simulatedStatus: 'On Time' as const,
        platform: 'Platform 4',
      },
    ],
  };

  return railConfig.routes.map((route) => ({
    id: `sbx-train-${destinationId}-${route.suffix}`,
    placeId: `sbx-train-${destinationId}-${route.suffix}`,
    name: `${route.operator} · ${route.trainNumber} (${route.originCode} → ${railConfig.destinationCode})`,
    category: 'Train',
    destinationId,
    address: `${route.originStation} → ${railConfig.destinationStation} (${railConfig.city})`,
    provider: 'sandbox',
    partnerName: 'Expedia',
    poweredByLabel: 'Powered by Expedia',
    simulatedPriceUsd: route.basePriceUsd * safeParty,
    currency: 'USD',
    isSandboxSimulation: true,
    trainDetails: {
      trainNumber: route.trainNumber,
      operator: route.operator,
      originStation: route.originStation,
      originCode: route.originCode,
      destinationStation: railConfig.destinationStation,
      destinationCode: railConfig.destinationCode,
      departureTime: route.departureTime,
      arrivalTime: route.arrivalTime,
      durationLabel: route.durationLabel,
      coachClass: route.coachClass,
      stopsLabel: route.stopsLabel,
      serviceType: route.serviceType,
      simulatedStatus: route.simulatedStatus,
      platform: route.platform,
      isConnectingCorridor: railConfig.isConnectingCorridor,
      corridorNote: railConfig.corridorNote,
    },
  }));
}

function buildSandboxSearchResult(place: Place, partySize: number): PartnerSearchResult {
  const partner = getPartnerOptionForCategory(place.category);
  const safeParty = Math.max(1, Math.min(20, Math.round(partySize || 1)));
  const destInfo = DESTINATION_AIRPORT_MAP[place.destinationId] ?? {
    code: place.destinationId.slice(0, 3).toUpperCase() || 'INT',
    city: place.destinationId,
  };
  const railDest = DESTINATION_RAIL_MAP[place.destinationId];

  return {
    id: `sbx-offer-${place.id}`,
    placeId: place.id,
    name: place.name,
    category: place.category,
    destinationId: place.destinationId,
    address: place.address,
    provider: 'sandbox',
    partnerName: partner.name,
    poweredByLabel: partner.poweredByLabel,
    simulatedPriceUsd: partner.mockBasePriceUsd * safeParty,
    currency: 'USD',
    isSandboxSimulation: true,
    ...(place.category === 'Flight'
      ? {
          flightDetails: {
            flightNumber: `VX-${218 + (place.id.length * 13) % 600}`,
            airline: `${place.name.split(' ')[0]} Airways (Simulated)`,
            originCode: 'LHR',
            destinationCode: destInfo.code,
            departureTime: '09:30',
            arrivalTime: '18:05',
            durationLabel: '8h 35m',
            cabinClass: 'Economy Flex',
            stopsLabel: 'Nonstop',
            simulatedStatus: 'On Time' as const,
            gate: 'B12',
          },
        }
      : {}),
    ...(place.category === 'Train'
      ? {
          trainDetails: {
            trainNumber: `RL-${140 + (place.id.length * 11) % 500}`,
            operator: `${place.name.split(' ')[0]} Rail Express (Simulated)`,
            originStation: railDest?.routes[0]?.originStation ?? 'Central Gateway Station',
            originCode: railDest?.routes[0]?.originCode ?? 'CEN',
            destinationStation: railDest?.destinationStation ?? place.name,
            destinationCode: railDest?.destinationCode ?? destInfo.code,
            departureTime: '09:00',
            arrivalTime: '11:30',
            durationLabel: '2h 30m',
            coachClass: 'Reserved Standard',
            stopsLabel: 'Intercity Express',
            serviceType: 'Intercity Rail',
            simulatedStatus: 'On Time' as const,
            platform: 'Platform 3',
          },
        }
      : {}),
  };
}

/**
 * Offline 100% Sandbox implementation of PartnerBookingService.
 * Uses curated offline catalog entries, strictly excludes healthcare & public
 * emergency items, and guarantees $0.00 real charges and 0% commission.
 */
export class SandboxPartnerBookingService implements PartnerBookingService {
  public readonly provider: BookingProvider = 'sandbox';
  public readonly isLive = false;

  private readonly catalog: readonly Place[];

  constructor(catalog: readonly Place[] = SEED_PLACES) {
    this.catalog = catalog;
  }

  async search(params: PartnerSearchParams = {}): Promise<PartnerSearchResult[]> {
    const normalizedQuery = params.query?.trim().toLowerCase() ?? '';
    const partySize = Math.max(1, Math.min(20, Math.round(params.partySize ?? 1)));
    const maxResults = Math.max(1, Math.min(50, Math.round(params.maxResults ?? 20)));

    if (params.category === 'Flight') {
      const targetDest = params.destinationId || 'kyoto';
      const catalogFlights = this.catalog
        .filter((place) => {
          if (!isPartnerBookablePlace(place) || place.category !== 'Flight') return false;
          if (params.destinationId && place.destinationId !== params.destinationId) return false;
          return true;
        })
        .map((place) => buildSandboxSearchResult(place, partySize));

      const syntheticFlights = getSimulatedFlightsForDestination(targetDest, partySize);
      const combined = [...syntheticFlights, ...catalogFlights].filter((item) => {
        if (!normalizedQuery) return true;
        const haystack =
          `${item.name} ${item.address} ${item.flightDetails?.airline ?? ''} ${item.flightDetails?.flightNumber ?? ''} ${item.flightDetails?.originCode ?? ''} ${item.flightDetails?.destinationCode ?? ''}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      });

      return combined.slice(0, maxResults);
    }

    if (params.category === 'Train') {
      const targetDest = params.destinationId || 'kyoto';
      const catalogTrains = this.catalog
        .filter((place) => {
          if (!isPartnerBookablePlace(place) || place.category !== 'Train') return false;
          if (params.destinationId && place.destinationId !== params.destinationId) return false;
          return true;
        })
        .map((place) => buildSandboxSearchResult(place, partySize));

      const syntheticTrains = getSimulatedTrainsForDestination(targetDest, partySize);
      const combined = [...syntheticTrains, ...catalogTrains].filter((item) => {
        if (!normalizedQuery) return true;
        const haystack =
          `${item.name} ${item.address} ${item.trainDetails?.operator ?? ''} ${item.trainDetails?.trainNumber ?? ''} ${item.trainDetails?.originStation ?? ''} ${item.trainDetails?.originCode ?? ''} ${item.trainDetails?.destinationStation ?? ''} ${item.trainDetails?.destinationCode ?? ''}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      });

      return combined.slice(0, maxResults);
    }

    const matches = this.catalog.filter((place) => {
      if (!isPartnerBookablePlace(place)) return false;
      if (params.destinationId && place.destinationId !== params.destinationId) return false;
      if (params.category && place.category !== params.category) return false;
      if (normalizedQuery) {
        const haystack = `${place.name} ${place.description} ${place.category} ${place.address}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    return matches.slice(0, maxResults).map((place) => buildSandboxSearchResult(place, partySize));
  }

  async book(id: string, options: PartnerBookOptions = {}): Promise<PartnerBookingConfirmation> {
    const partySize = Math.max(1, Math.min(20, Math.round(options.partySize ?? 1)));

    // Support booking synthetic sandbox flight offers returned by search({ category: 'Flight' })
    if (id.startsWith('sbx-flight-')) {
      const destKey =
        Object.keys(DESTINATION_AIRPORT_MAP).find((key) => id.includes(`-${key}-`)) ?? 'kyoto';
      const matchingFlight = getSimulatedFlightsForDestination(destKey, partySize).find(
        (f) => f.id === id
      );
      if (matchingFlight) {
        return {
          bookingId: `sbx-bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          referenceCode: generateSandboxReferenceCode(),
          itemId: matchingFlight.id,
          itemName: matchingFlight.name,
          category: 'Flight',
          provider: 'sandbox',
          partnerName: matchingFlight.partnerName,
          status: 'Pending Partner Review',
          simulatedEstimateUsd: matchingFlight.simulatedPriceUsd,
          chargedUsd: 0,
          commissionPercent: 0,
          isSandboxSimulation: true,
          dec17Approved: false,
          createdAt: new Date().toISOString(),
          disclaimer: DEC_17_COMMERCIAL_DISCLAIMER,
        };
      }
    }

    // Support booking synthetic sandbox train offers returned by search({ category: 'Train' })
    if (id.startsWith('sbx-train-')) {
      const destKey =
        Object.keys(DESTINATION_RAIL_MAP).find((key) => id.includes(`-${key}-`)) ?? 'kyoto';
      const matchingTrain = getSimulatedTrainsForDestination(destKey, partySize).find(
        (t) => t.id === id
      );
      if (matchingTrain) {
        return {
          bookingId: `sbx-bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          referenceCode: generateSandboxReferenceCode(),
          itemId: matchingTrain.id,
          itemName: matchingTrain.name,
          category: 'Train',
          provider: 'sandbox',
          partnerName: matchingTrain.partnerName,
          status: 'Pending Partner Review',
          simulatedEstimateUsd: matchingTrain.simulatedPriceUsd,
          chargedUsd: 0,
          commissionPercent: 0,
          isSandboxSimulation: true,
          dec17Approved: false,
          createdAt: new Date().toISOString(),
          disclaimer: DEC_17_COMMERCIAL_DISCLAIMER,
        };
      }
    }

    const normalizedId = id.replace(/^sbx-offer-/, '');
    const place = this.catalog.find((item) => item.id === normalizedId || item.id === id);

    if (!place) {
      throw new Error(`Sandbox item "${id}" was not found in the offline commercial catalog.`);
    }

    if (!isPartnerBookablePlace(place)) {
      throw new Error(
        `Blocked by VOYEXA Core Care Policy: "${place.name}" is a protected non-commercial or healthcare/emergency entry and cannot be monetized.`
      );
    }

    const partner = getPartnerOptionForCategory(place.category);

    return {
      bookingId: `sbx-bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      referenceCode: generateSandboxReferenceCode(),
      itemId: place.id,
      itemName: place.name,
      category: place.category,
      provider: 'sandbox',
      partnerName: partner.name,
      status: 'Pending Partner Review',
      simulatedEstimateUsd: partner.mockBasePriceUsd * partySize,
      chargedUsd: 0,
      commissionPercent: 0,
      isSandboxSimulation: true,
      dec17Approved: false,
      createdAt: new Date().toISOString(),
      disclaimer: DEC_17_COMMERCIAL_DISCLAIMER,
    };
  }
}

/**
 * Fail-closed adapter stub for external commercial providers prior to DEC-17 approval.
 * Guarantees zero accidental outbound network calls or billing before authorization.
 */
function createDEC17LockedAdapter(
  provider: Exclude<BookingProvider, 'sandbox'>,
  displayName: string
): PartnerBookingService {
  const lockedMessage = `${displayName} (${provider}) API is NOT CONNECTED in Sandbox. Production integration requires DEC-17 Owner Approval and server-side proxy credentials.`;

  return {
    provider,
    isLive: false,
    async search(): Promise<PartnerSearchResult[]> {
      throw new Error(lockedMessage);
    },
    async book(): Promise<PartnerBookingConfirmation> {
      throw new Error(lockedMessage);
    },
  };
}

const ADAPTER_REGISTRY: Record<BookingProvider, PartnerBookingService> = {
  sandbox: new SandboxPartnerBookingService(),
  amadeus: createDEC17LockedAdapter('amadeus', 'Amadeus Flights'),
  bookingcom: createDEC17LockedAdapter('bookingcom', 'Booking.com Hotels'),
  viator: createDEC17LockedAdapter('viator', 'Viator Theatre & Experiences'),
  ubereats: createDEC17LockedAdapter('ubereats', 'Uber Eats Food Delivery'),
};

/**
 * Single plug-and-play entry point for partner search and booking adapters.
 */
export function getPartnerBookingService(
  provider: BookingProvider = ACTIVE_BOOKING_PROVIDER
): PartnerBookingService {
  return ADAPTER_REGISTRY[provider] ?? ADAPTER_REGISTRY.sandbox;
}

export type ConnectedServiceStatusCategory =
  | 'live_free'
  | 'live_paid'
  | 'sandbox_dec17'
  | 'not_connected_dec17';

export interface ConnectedServiceEntry {
  id: string;
  label: string;
  statusLabel: string;
  statusCategory: ConnectedServiceStatusCategory;
  endpointOrAdapter: string;
  notes: string;
}

export const CONNECTED_SERVICES_DISCLAIMER =
  'This dashboard is for governance transparency. No external commercial APIs are connected in the sandbox.';

export const CONNECTED_SERVICES_REGISTRY: readonly ConnectedServiceEntry[] = [
  {
    id: 'weather-open-meteo',
    label: 'Weather (Open-Meteo)',
    statusLabel: 'LIVE (FREE)',
    statusCategory: 'live_free',
    endpointOrAdapter: 'GET /api/weather',
    notes: 'Public Open-Meteo proxy with Zod lat/lon validation; zero API key required.',
  },
  {
    id: 'fx-frankfurter',
    label: 'FX (Frankfurter)',
    statusLabel: 'LIVE (FREE)',
    statusCategory: 'live_free',
    endpointOrAdapter: 'GET /api/fx',
    notes: 'Free Frankfurter currency proxy with automatic offline snapshot fallback.',
  },
  {
    id: 'maps-carto-nominatim-osrm',
    label: 'Maps (CARTO/Nominatim/OSRM)',
    statusLabel: 'LIVE (FREE)',
    statusCategory: 'live_free',
    endpointOrAdapter: 'CARTO tiles · GET /api/map/geocode · /api/map/route',
    notes: 'CARTO Voyager & Dark Matter tiles with Nominatim geocoding, OSRM routing, and Haversine fallback.',
  },
  {
    id: 'ai-gemini-3-1',
    label: 'AI (Gemini 3.1)',
    statusLabel: 'LIVE (PAID, server-side)',
    statusCategory: 'live_paid',
    endpointOrAdapter: 'POST /api/ai/* (12 server-side routes)',
    notes: 'Server-only @google/genai (gemini-3.1-flash-lite with gemini-3.8-flash fallback); zero client key exposure.',
  },
  {
    id: 'flights-amadeus',
    label: 'Flights (Amadeus)',
    statusLabel: 'SANDBOX ONLY (NOT CONNECTED - DEC-17)',
    statusCategory: 'sandbox_dec17',
    endpointOrAdapter: 'PartnerAPI adapter: amadeus -> sandbox',
    notes: 'Plug-and-play adapter ready in src/lib/partnerAPIs.ts; live calls blocked until DEC-17 approval.',
  },
  {
    id: 'hotels-booking-com',
    label: 'Hotels (Booking.com)',
    statusLabel: 'SANDBOX ONLY (NOT CONNECTED - DEC-17)',
    statusCategory: 'sandbox_dec17',
    endpointOrAdapter: 'PartnerAPI adapter: bookingcom -> sandbox',
    notes: 'Plug-and-play adapter ready in src/lib/partnerAPIs.ts; live calls blocked until DEC-17 approval.',
  },
  {
    id: 'food-delivery-uber-eats',
    label: 'Food Delivery (Uber Eats)',
    statusLabel: 'SANDBOX ONLY (NOT CONNECTED - DEC-17)',
    statusCategory: 'sandbox_dec17',
    endpointOrAdapter: 'PartnerAPI adapter: ubereats -> sandbox',
    notes: 'Plug-and-play adapter ready in src/lib/partnerAPIs.ts; live calls blocked until DEC-17 approval.',
  },
  {
    id: 'theatre-viator',
    label: 'Theatre (Viator)',
    statusLabel: 'SANDBOX ONLY (NOT CONNECTED - DEC-17)',
    statusCategory: 'sandbox_dec17',
    endpointOrAdapter: 'PartnerAPI adapter: viator -> sandbox',
    notes: 'Plug-and-play adapter ready in src/lib/partnerAPIs.ts; live calls blocked until DEC-17 approval.',
  },
  {
    id: 'payments-stripe',
    label: 'Payments (Stripe)',
    statusLabel: 'NOT CONNECTED - DEC-17',
    statusCategory: 'not_connected_dec17',
    endpointOrAdapter: 'PaymentProvider: sandbox (zero Stripe SDK installed)',
    notes: 'Mock checkout UI only; zero real charges, zero commission, zero payment SDK until DEC-17 approval.',
  },
];
