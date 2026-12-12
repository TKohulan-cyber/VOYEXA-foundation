import { Destination } from '../types/voyexa';
import { haversineDistanceKm } from './routeOptimizer';

export const FLIGHT_CO2_KG_PER_KM = 0.255;
export const TRAIN_CO2_KG_PER_KM = 0.035;

export const ECO_FOOTPRINT_DISCLAIMER =
  'Estimates only. Based on average emission factors. Not a verified carbon offset calculator.';

export interface DepartureHub {
  label: string;
  aliases: string[];
  latitude: number;
  longitude: number;
}

/**
 * 100% offline coordinate reference dictionary for major global departure cities & airports.
 * Used strictly for local Haversine distance estimation ($0.00 cost, zero external geocoding calls).
 */
export const KNOWN_DEPARTURE_HUBS: DepartureHub[] = [
  { label: 'Colombo (CMB)', aliases: ['colombo', 'cmb', 'sri lanka', 'bandaranaike'], latitude: 6.9271, longitude: 79.8612 },
  { label: 'London (LHR)', aliases: ['london', 'lhr', 'lgw', 'stn', 'uk', 'united kingdom'], latitude: 51.5074, longitude: -0.1278 },
  { label: 'New York (JFK)', aliases: ['new york', 'nyc', 'jfk', 'ewr', 'lga', 'manhattan'], latitude: 40.7128, longitude: -74.006 },
  { label: 'Los Angeles (LAX)', aliases: ['los angeles', 'lax', 'la'], latitude: 34.0522, longitude: -118.2437 },
  { label: 'San Francisco (SFO)', aliases: ['san francisco', 'sfo'], latitude: 37.7749, longitude: -122.4194 },
  { label: 'Chicago (ORD)', aliases: ['chicago', 'ord'], latitude: 41.8781, longitude: -87.6298 },
  { label: 'Miami (MIA)', aliases: ['miami', 'mia'], latitude: 25.7617, longitude: -80.1918 },
  { label: 'Seattle (SEA)', aliases: ['seattle', 'sea'], latitude: 47.6062, longitude: -122.3321 },
  { label: 'Boston (BOS)', aliases: ['boston', 'bos'], latitude: 42.3601, longitude: -71.0589 },
  { label: 'Toronto (YYZ)', aliases: ['toronto', 'yyz'], latitude: 43.6532, longitude: -79.3832 },
  { label: 'Vancouver (YVR)', aliases: ['vancouver', 'yvr'], latitude: 49.2827, longitude: -123.1207 },
  { label: 'Tokyo (HND)', aliases: ['tokyo', 'hnd', 'nrt', 'narita', 'haneda'], latitude: 35.6762, longitude: 139.6503 },
  { label: 'Osaka (KIX)', aliases: ['osaka', 'kix', 'kansai'], latitude: 34.6937, longitude: 135.5023 },
  { label: 'Seoul (ICN)', aliases: ['seoul', 'icn', 'incheon'], latitude: 37.5665, longitude: 126.978 },
  { label: 'Singapore (SIN)', aliases: ['singapore', 'sin', 'changi'], latitude: 1.3521, longitude: 103.8198 },
  { label: 'Bangkok (BKK)', aliases: ['bangkok', 'bkk', 'suvarnabhumi'], latitude: 13.7563, longitude: 100.5018 },
  { label: 'Kuala Lumpur (KUL)', aliases: ['kuala lumpur', 'kul'], latitude: 3.139, longitude: 101.6869 },
  { label: 'Hong Kong (HKG)', aliases: ['hong kong', 'hkg'], latitude: 22.3193, longitude: 114.1694 },
  { label: 'Taipei (TPE)', aliases: ['taipei', 'tpe'], latitude: 25.033, longitude: 121.5654 },
  { label: 'Jakarta (CGK)', aliases: ['jakarta', 'cgk'], latitude: -6.2088, longitude: 106.8456 },
  { label: 'Manila (MNL)', aliases: ['manila', 'mnl'], latitude: 14.5995, longitude: 120.9842 },
  { label: 'Hanoi (HAN)', aliases: ['hanoi', 'han'], latitude: 21.0278, longitude: 105.8342 },
  { label: 'Ho Chi Minh City (SGN)', aliases: ['ho chi minh', 'saigon', 'sgn'], latitude: 10.8231, longitude: 106.6297 },
  { label: 'Mumbai (BOM)', aliases: ['mumbai', 'bom', 'bombay'], latitude: 19.076, longitude: 72.8777 },
  { label: 'New Delhi (DEL)', aliases: ['delhi', 'new delhi', 'del'], latitude: 28.6139, longitude: 77.209 },
  { label: 'Bengaluru (BLR)', aliases: ['bengaluru', 'bangalore', 'blr'], latitude: 12.9716, longitude: 77.5946 },
  { label: 'Chennai (MAA)', aliases: ['chennai', 'maa', 'madras'], latitude: 13.0827, longitude: 80.2707 },
  { label: 'Kathmandu (KTM)', aliases: ['kathmandu', 'ktm'], latitude: 27.7172, longitude: 85.324 },
  { label: 'Dubai (DXB)', aliases: ['dubai', 'dxb'], latitude: 25.2048, longitude: 55.2708 },
  { label: 'Doha (DOH)', aliases: ['doha', 'doh'], latitude: 25.2854, longitude: 51.531 },
  { label: 'Abu Dhabi (AUH)', aliases: ['abu dhabi', 'auh'], latitude: 24.4539, longitude: 54.3773 },
  { label: 'Istanbul (IST)', aliases: ['istanbul', 'ist'], latitude: 41.0082, longitude: 28.9784 },
  { label: 'Paris (CDG)', aliases: ['paris', 'cdg', 'ory'], latitude: 48.8566, longitude: 2.3522 },
  { label: 'Amsterdam (AMS)', aliases: ['amsterdam', 'ams', 'schiphol'], latitude: 52.3676, longitude: 4.9041 },
  { label: 'Frankfurt (FRA)', aliases: ['frankfurt', 'fra'], latitude: 50.1109, longitude: 8.6821 },
  { label: 'Berlin (BER)', aliases: ['berlin', 'ber'], latitude: 52.52, longitude: 13.405 },
  { label: 'Zurich (ZRH)', aliases: ['zurich', 'zürich', 'zrh'], latitude: 47.3769, longitude: 8.5417 },
  { label: 'Rome (FCO)', aliases: ['rome', 'roma', 'fco'], latitude: 41.9028, longitude: 12.4964 },
  { label: 'Milan (MXP)', aliases: ['milan', 'milano', 'mxp'], latitude: 45.4642, longitude: 9.19 },
  { label: 'Madrid (MAD)', aliases: ['madrid', 'mad'], latitude: 40.4168, longitude: -3.7038 },
  { label: 'Barcelona (BCN)', aliases: ['barcelona', 'bcn'], latitude: 41.3874, longitude: 2.1686 },
  { label: 'Lisbon (LIS)', aliases: ['lisbon', 'lisboa', 'lis'], latitude: 38.7223, longitude: -9.1393 },
  { label: 'Athens (ATH)', aliases: ['athens', 'ath'], latitude: 37.9838, longitude: 23.7275 },
  { label: 'Dublin (DUB)', aliases: ['dublin', 'dub'], latitude: 53.3498, longitude: -6.2603 },
  { label: 'Vienna (VIE)', aliases: ['vienna', 'wien', 'vie'], latitude: 48.2082, longitude: 16.3738 },
  { label: 'Prague (PRG)', aliases: ['prague', 'praha', 'prg'], latitude: 50.0755, longitude: 14.4378 },
  { label: 'Warsaw (WAW)', aliases: ['warsaw', 'waw'], latitude: 52.2297, longitude: 21.0122 },
  { label: 'Stockholm (ARN)', aliases: ['stockholm', 'arn'], latitude: 59.3293, longitude: 18.0686 },
  { label: 'Oslo (OSL)', aliases: ['oslo', 'osl'], latitude: 59.9139, longitude: 10.7522 },
  { label: 'Reykjavík (KEF)', aliases: ['reykjavik', 'reykjavík', 'kef'], latitude: 64.1466, longitude: -21.9426 },
  { label: 'Sydney (SYD)', aliases: ['sydney', 'syd'], latitude: -33.8688, longitude: 151.2093 },
  { label: 'Melbourne (MEL)', aliases: ['melbourne', 'mel'], latitude: -37.8136, longitude: 144.9631 },
  { label: 'Auckland (AKL)', aliases: ['auckland', 'akl'], latitude: -36.8485, longitude: 174.7633 },
  { label: 'Cairo (CAI)', aliases: ['cairo', 'cai'], latitude: 30.0444, longitude: 31.2357 },
  { label: 'Nairobi (NBO)', aliases: ['nairobi', 'nbo'], latitude: -1.2921, longitude: 36.8219 },
  { label: 'Johannesburg (JNB)', aliases: ['johannesburg', 'jnb'], latitude: -26.2041, longitude: 28.0473 },
  { label: 'Cape Town (CPT)', aliases: ['cape town', 'cpt'], latitude: -33.9249, longitude: 18.4241 },
  { label: 'São Paulo (GRU)', aliases: ['sao paulo', 'são paulo', 'gru'], latitude: -23.5505, longitude: -46.6333 },
  { label: 'Buenos Aires (EZE)', aliases: ['buenos aires', 'eze'], latitude: -34.6037, longitude: -58.3816 },
  { label: 'Mexico City (MEX)', aliases: ['mexico city', 'cdmx', 'mex'], latitude: 19.4326, longitude: -99.1332 },
  { label: 'Lima (LIM)', aliases: ['lima', 'lim'], latitude: -12.0464, longitude: -77.0428 },
];

export interface ResolvedCoordinates {
  label: string;
  latitude: number;
  longitude: number;
}

export interface TripCarbonFootprintEstimate {
  available: boolean;
  originLabel: string;
  destinationLabel: string;
  travellers: number;
  distanceKm: number | null;
  flightCo2Kg: number | null;
  trainCo2Kg: number | null;
  roundTripFlightCo2Kg: number | null;
  roundTripTrainCo2Kg: number | null;
  savingsKg: number | null;
  savingsPercent: number | null;
  disclaimer: string;
  missingReason?: string;
}

function normalizeLocationText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Resolves a trip's starting location text to offline coordinates.
 * Supports:
 *  - Raw "lat, lon" strings (e.g. "6.9271, 79.8612")
 *  - Catalog destinations (name or country)
 *  - Known major global departure cities / IATA codes
 * Returns null gracefully when unrecognized (never fabricates coordinates).
 */
export function resolveStartingLocationCoordinates(
  startingLocation: string | undefined | null,
  destinations: Destination[] = []
): ResolvedCoordinates | null {
  if (!startingLocation || typeof startingLocation !== 'string') return null;
  const raw = startingLocation.trim();
  if (!raw) return null;

  // 1. Direct coordinate pair "lat, lon"
  const coordMatch = raw.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (coordMatch) {
    const lat = Number.parseFloat(coordMatch[1]);
    const lon = Number.parseFloat(coordMatch[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      lat >= -90 &&
      lat <= 90 &&
      lon >= -180 &&
      lon <= 180
    ) {
      return { label: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, latitude: lat, longitude: lon };
    }
  }

  const normalized = normalizeLocationText(raw);
  const tokens = normalized.split(/[^a-z0-9]+/).filter(Boolean);

  // 2. Check major global departure hubs
  for (const hub of KNOWN_DEPARTURE_HUBS) {
    for (const alias of hub.aliases) {
      const normAlias = normalizeLocationText(alias);
      if (normAlias.length <= 3) {
        if (tokens.includes(normAlias)) {
          return { label: hub.label, latitude: hub.latitude, longitude: hub.longitude };
        }
      } else if (normalized.includes(normAlias)) {
        return { label: hub.label, latitude: hub.latitude, longitude: hub.longitude };
      }
    }
  }

  // 3. Check editorial destinations
  for (const dest of destinations) {
    const normName = normalizeLocationText(dest.name);
    const normCountry = normalizeLocationText(dest.country);
    if (normalized.includes(normName) || (normCountry.length > 3 && normalized.includes(normCountry))) {
      if (Number.isFinite(dest.latitude) && Number.isFinite(dest.longitude)) {
        return {
          label: `${dest.name}, ${dest.country}`,
          latitude: dest.latitude,
          longitude: dest.longitude,
        };
      }
    }
  }

  return null;
}

/**
 * Calculates estimated one-way and round-trip CO2 footprint (kg) for Flight vs. Train
 * using the Haversine great-circle distance and fixed average emission factors:
 * - Flight: distanceKm * 0.255 kg CO2 / passenger-km
 * - Train:  distanceKm * 0.035 kg CO2 / passenger-km
 */
export function calculateTripCarbonFootprint(params: {
  startingLocation?: string | null;
  destination?: Pick<Destination, 'name' | 'country' | 'latitude' | 'longitude'> | null;
  travellers?: number;
  destinations?: Destination[];
}): TripCarbonFootprintEstimate {
  const safeTravellers =
    Number.isFinite(params.travellers) && (params.travellers ?? 1) >= 1
      ? Math.round(params.travellers ?? 1)
      : 1;
  const originText = (params.startingLocation || '').trim();
  const destLabel = params.destination
    ? `${params.destination.name}, ${params.destination.country}`
    : 'Destination';

  if (
    !params.destination ||
    !Number.isFinite(params.destination.latitude) ||
    !Number.isFinite(params.destination.longitude)
  ) {
    return {
      available: false,
      originLabel: originText || 'Unknown origin',
      destinationLabel: destLabel,
      travellers: safeTravellers,
      distanceKm: null,
      flightCo2Kg: null,
      trainCo2Kg: null,
      roundTripFlightCo2Kg: null,
      roundTripTrainCo2Kg: null,
      savingsKg: null,
      savingsPercent: null,
      disclaimer: ECO_FOOTPRINT_DISCLAIMER,
      missingReason: 'Destination coordinates are unavailable for offline distance calculation.',
    };
  }

  const origin = resolveStartingLocationCoordinates(originText, params.destinations ?? []);
  if (!origin) {
    return {
      available: false,
      originLabel: originText || 'Not specified',
      destinationLabel: destLabel,
      travellers: safeTravellers,
      distanceKm: null,
      flightCo2Kg: null,
      trainCo2Kg: null,
      roundTripFlightCo2Kg: null,
      roundTripTrainCo2Kg: null,
      savingsKg: null,
      savingsPercent: null,
      disclaimer: ECO_FOOTPRINT_DISCLAIMER,
      missingReason: originText
        ? `Could not match "${originText}" in VOYEXA’s offline city index. Select a nearby departure hub below to preview an estimate.`
        : 'Add a starting city (or select a nearby departure hub below) to calculate your estimated travel footprint.',
    };
  }

  const rawDistanceKm = haversineDistanceKm(
    origin.latitude,
    origin.longitude,
    params.destination.latitude,
    params.destination.longitude
  );

  if (!Number.isFinite(rawDistanceKm) || rawDistanceKm < 0) {
    return {
      available: false,
      originLabel: origin.label,
      destinationLabel: destLabel,
      travellers: safeTravellers,
      distanceKm: null,
      flightCo2Kg: null,
      trainCo2Kg: null,
      roundTripFlightCo2Kg: null,
      roundTripTrainCo2Kg: null,
      savingsKg: null,
      savingsPercent: null,
      disclaimer: ECO_FOOTPRINT_DISCLAIMER,
      missingReason: 'Unable to compute great-circle distance for these coordinates.',
    };
  }

  const distanceKm = Math.round(rawDistanceKm);
  const flightCo2Kg = Number((rawDistanceKm * FLIGHT_CO2_KG_PER_KM).toFixed(1));
  const trainCo2Kg = Number((rawDistanceKm * TRAIN_CO2_KG_PER_KM).toFixed(1));
  const roundTripFlightCo2Kg = Number((flightCo2Kg * 2).toFixed(1));
  const roundTripTrainCo2Kg = Number((trainCo2Kg * 2).toFixed(1));
  const savingsKg = Number(Math.max(0, flightCo2Kg - trainCo2Kg).toFixed(1));
  const savingsPercent =
    flightCo2Kg > 0 ? Math.round(((flightCo2Kg - trainCo2Kg) / flightCo2Kg) * 100) : 0;

  return {
    available: true,
    originLabel: origin.label,
    destinationLabel: destLabel,
    travellers: safeTravellers,
    distanceKm,
    flightCo2Kg,
    trainCo2Kg,
    roundTripFlightCo2Kg,
    roundTripTrainCo2Kg,
    savingsKg,
    savingsPercent,
    disclaimer: ECO_FOOTPRINT_DISCLAIMER,
  };
}

export function buildGreenerAlternativesPrompt(params: {
  tripName: string;
  originLabel: string;
  destinationName: string;
  distanceKm: number | null;
}): string {
  const distSnippet =
    params.distanceKm !== null ? ` (~${params.distanceKm.toLocaleString()} km one-way)` : '';
  return `Suggest greener, lower-carbon travel alternatives (such as rail corridors, regional buses, ferries, or low-impact local transit on arrival) for my trip "${params.tripName}" from ${params.originLabel} to ${params.destinationName}${distSnippet}. Please label suggestions clearly and do not fabricate ticket prices or live schedules.`;
}
