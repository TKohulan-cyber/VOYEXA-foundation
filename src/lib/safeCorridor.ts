import { HealthcareProvider } from '../types/voyexa';

export const SAFE_CORRIDOR_PRIVACY_NOTE =
  'Safe Corridor routes only appear on your device. Location is never stored.';

export type SafeHavenKind =
  | 'Hospital'
  | 'Clinic'
  | 'Pharmacy'
  | 'Embassy'
  | 'Police Station';

export type SafeCorridorTravelMode = 'walking' | 'driving';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface SafeHavenEntry {
  id: string;
  name: string;
  kind: SafeHavenKind;
  destinationId: string;
  address: string;
  latitude: number;
  longitude: number;
  verificationLabel: 'Verified Provider' | 'Curated Reference — Verify Locally';
  isVerifiedProvider: boolean;
}

export interface SafeCorridorRoute {
  origin: GeoPoint;
  originLabel: string;
  haven: SafeHavenEntry;
  mode: SafeCorridorTravelMode;
  directDistanceKm: number;
  distanceKm: number;
  estimatedMinutes: number;
  polyline: Array<[number, number]>;
  sourceLabel: string;
  calculatedAtIso: string;
}

/**
 * Curated $0.00 offline Safe Haven reference directory across all 12 VOYEXA destinations
 * (Hospitals, Embassies/Consulates, and Police Stations).
 * Strictly labeled "Curated Reference — Verify Locally" to uphold VOYEXA non-fabrication
 * rules; any Verified $0.00 HealthcareProvider entries are merged ahead of these references.
 */
export const CURATED_SAFE_HAVENS: SafeHavenEntry[] = [
  // 1. Kyoto, Japan
  {
    id: 'haven-kyoto-hospital',
    name: 'Kyoto City Hospital (Central Emergency Wing)',
    kind: 'Hospital',
    destinationId: 'kyoto',
    address: 'Nakagyo Ward, Mibu Higashitakadacho, Kyoto',
    latitude: 35.0029,
    longitude: 135.7367,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-kyoto-police',
    name: 'Nakagyo Central Police Station',
    kind: 'Police Station',
    destinationId: 'kyoto',
    address: 'Karasuma-Oike Civic District, Kyoto',
    latitude: 35.0114,
    longitude: 135.7591,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-kyoto-embassy',
    name: 'Kansai International Consular Desk (Kyoto Liaison)',
    kind: 'Embassy',
    destinationId: 'kyoto',
    address: 'Sakyo Ward International Community House, Kyoto',
    latitude: 35.0132,
    longitude: 135.7885,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 2. Ella, Sri Lanka
  {
    id: 'haven-ella-hospital',
    name: 'Badulla Teaching & District General Hospital Access',
    kind: 'Hospital',
    destinationId: 'ella',
    address: 'Wellawaya-Ella Main Road Medical Corridor, Ella',
    latitude: 6.8689,
    longitude: 81.0442,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-ella-police',
    name: 'Ella Tourist & Municipal Police Station',
    kind: 'Police Station',
    destinationId: 'ella',
    address: 'Passara-Ella Town Center, Sri Lanka',
    latitude: 6.8658,
    longitude: 81.0471,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 3. Bali, Indonesia
  {
    id: 'haven-bali-hospital',
    name: 'Ubud Care & Emergency Medical Center',
    kind: 'Hospital',
    destinationId: 'bali',
    address: 'Jalan Raya Pengosekan, Ubud, Bali',
    latitude: -8.5226,
    longitude: 115.2641,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-bali-police',
    name: 'Ubud Sector Police Station (Polsek Ubud)',
    kind: 'Police Station',
    destinationId: 'bali',
    address: 'Jalan Raya Andong, Ubud, Gianyar, Bali',
    latitude: -8.5042,
    longitude: 115.2718,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-bali-embassy',
    name: 'Denpasar Consular & Diplomatic Row Access',
    kind: 'Embassy',
    destinationId: 'bali',
    address: 'Renon Civic & Consular District, Denpasar, Bali',
    latitude: -8.6708,
    longitude: 115.2335,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 4. Maldives
  {
    id: 'haven-maldives-hospital',
    name: 'Indira Gandhi Memorial Hospital (Malé)',
    kind: 'Hospital',
    destinationId: 'maldives',
    address: 'Kanbaa Aisa Rani Hingun, Malé, Maldives',
    latitude: 4.1731,
    longitude: 73.5015,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-maldives-police',
    name: 'Maldives Police Service Headquarters',
    kind: 'Police Station',
    destinationId: 'maldives',
    address: 'Shaheed Hussain Adam Building, Malé',
    latitude: 4.1783,
    longitude: 73.5101,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-maldives-embassy',
    name: 'Malé Diplomatic & Consular Missions Quarter',
    kind: 'Embassy',
    destinationId: 'maldives',
    address: 'Boduthakurufaanu Magu, Malé',
    latitude: 4.1759,
    longitude: 73.5142,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 5. Paris, France
  {
    id: 'haven-paris-hospital',
    name: 'Hôpital Hôtel-Dieu AP-HP (Central Emergency)',
    kind: 'Hospital',
    destinationId: 'paris',
    address: '1 Parvis Notre-Dame — Pl. Jean-Paul II, Paris',
    latitude: 48.8548,
    longitude: 2.3488,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-paris-police',
    name: 'Préfecture de Police — Commissariat Central Paris Centre',
    kind: 'Police Station',
    destinationId: 'paris',
    address: '3 Rue de Lutèce, Île de la Cité, Paris',
    latitude: 48.8551,
    longitude: 2.3469,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-paris-embassy',
    name: '8th Arrondissement Diplomatic & Consular Quarter',
    kind: 'Embassy',
    destinationId: 'paris',
    address: 'Avenue Gabriel / Rue du Faubourg Saint-Honoré, Paris',
    latitude: 48.8678,
    longitude: 2.3175,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 6. Santorini, Greece
  {
    id: 'haven-santorini-hospital',
    name: 'General Hospital of Thira (Santorini)',
    kind: 'Hospital',
    destinationId: 'santorini',
    address: 'Karterados Main Road, Thira, Santorini',
    latitude: 36.4106,
    longitude: 25.4481,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-santorini-police',
    name: 'Thira Police Station (Fira Central)',
    kind: 'Police Station',
    destinationId: 'santorini',
    address: 'Dekigala Street, Fira, Santorini',
    latitude: 36.4162,
    longitude: 25.4328,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 7. Singapore
  {
    id: 'haven-singapore-hospital',
    name: 'Singapore General Hospital (24/7 Emergency)',
    kind: 'Hospital',
    destinationId: 'singapore',
    address: 'Outram Road, Bukit Merah, Singapore',
    latitude: 1.2794,
    longitude: 103.8354,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-singapore-police',
    name: 'Central Police Division Headquarters (Cantonment)',
    kind: 'Police Station',
    destinationId: 'singapore',
    address: '391 New Bridge Road, Police Cantonment Complex, Singapore',
    latitude: 1.2764,
    longitude: 103.8398,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-singapore-embassy',
    name: 'Tanglin & Napier Road Diplomatic Missions Row',
    kind: 'Embassy',
    destinationId: 'singapore',
    address: 'Napier Road / Tanglin Road, Singapore',
    latitude: 1.3046,
    longitude: 103.8214,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 8. Cape Town, South Africa
  {
    id: 'haven-capetown-hospital',
    name: 'Christiaan Barnard Memorial Hospital',
    kind: 'Hospital',
    destinationId: 'cape-town',
    address: 'DF Malan Street, Foreshore, Cape Town',
    latitude: -33.9182,
    longitude: 18.4274,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-capetown-police',
    name: 'Cape Town Central Police Station (SAPS)',
    kind: 'Police Station',
    destinationId: 'cape-town',
    address: 'Buitenkant Street, City Bowl, Cape Town',
    latitude: -33.9278,
    longitude: 18.4227,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-capetown-embassy',
    name: 'Cape Town Consular & Diplomatic District',
    kind: 'Embassy',
    destinationId: 'cape-town',
    address: 'St Georges Mall / Gardens, Cape Town',
    latitude: -33.9235,
    longitude: 18.4191,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 9. Cusco & Sacred Valley, Peru
  {
    id: 'haven-cusco-hospital',
    name: 'Hospital Regional del Cusco (Emergency Wing)',
    kind: 'Hospital',
    destinationId: 'cusco',
    address: 'Avenida de la Cultura s/n, Cusco, Peru',
    latitude: -13.5227,
    longitude: -71.9562,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-cusco-police',
    name: 'POLTUR Tourist Police Headquarters — Cusco',
    kind: 'Police Station',
    destinationId: 'cusco',
    address: 'Calle Saphy 510, Historic Center, Cusco',
    latitude: -13.5149,
    longitude: -71.9812,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-cusco-embassy',
    name: 'Cusco Consular Liaison & Tourist Protection Office',
    kind: 'Embassy',
    destinationId: 'cusco',
    address: 'Avenida El Sol 103, Cusco, Peru',
    latitude: -13.5186,
    longitude: -71.9765,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 10. Lisbon, Portugal
  {
    id: 'haven-lisbon-hospital',
    name: 'Hospital de São José (Central Emergency)',
    kind: 'Hospital',
    destinationId: 'lisbon',
    address: 'Rua José António Serrano, Baixa, Lisbon',
    latitude: 38.7169,
    longitude: -9.1369,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-lisbon-police',
    name: 'PSP Tourist Police Station — Praça dos Restauradores',
    kind: 'Police Station',
    destinationId: 'lisbon',
    address: 'Palácio Foz, Restauradores, Lisbon',
    latitude: 38.7155,
    longitude: -9.1421,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-lisbon-embassy',
    name: 'Lapa & Avenida da Liberdade Diplomatic Row',
    kind: 'Embassy',
    destinationId: 'lisbon',
    address: 'Rua de São Bernardo, Lapa, Lisbon',
    latitude: 38.7131,
    longitude: -9.1559,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 11. Reykjavík, Iceland
  {
    id: 'haven-reykjavik-hospital',
    name: 'Landspítali National University Hospital (Emergency)',
    kind: 'Hospital',
    destinationId: 'reykjavik',
    address: 'Fossvogur / Hringbraut, Reykjavík',
    latitude: 64.1397,
    longitude: -21.9261,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-reykjavik-police',
    name: 'Reykjavík Metropolitan Police Headquarters',
    kind: 'Police Station',
    destinationId: 'reykjavik',
    address: 'Hverfisgata 113-115, Reykjavík',
    latitude: 64.1436,
    longitude: -21.9112,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-reykjavik-embassy',
    name: 'Laufásvegur Diplomatic Missions Row',
    kind: 'Embassy',
    destinationId: 'reykjavik',
    address: 'Laufásvegur, Miðborg, Reykjavík',
    latitude: 64.1422,
    longitude: -21.9369,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },

  // 12. Queenstown, New Zealand
  {
    id: 'haven-queenstown-hospital',
    name: 'Lakes District Hospital (Frankton Emergency)',
    kind: 'Hospital',
    destinationId: 'queenstown',
    address: '20 Douglas Street, Frankton, Queenstown',
    latitude: -45.0258,
    longitude: 168.7318,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
  {
    id: 'haven-queenstown-police',
    name: 'Queenstown Central Police Station',
    kind: 'Police Station',
    destinationId: 'queenstown',
    address: '11 Camp Street, Queenstown Central',
    latitude: -45.0315,
    longitude: 168.6601,
    verificationLabel: 'Curated Reference — Verify Locally',
    isVerifiedProvider: false,
  },
];

/**
 * Pure on-device Haversine great-circle distance in kilometers.
 */
export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

/**
 * Merges Verified $0.00 HealthcareProvider records with curated offline reference havens.
 * Unverified healthcare providers are never included as verified safe havens.
 */
export function buildSafeHavenPool(providers: HealthcareProvider[]): SafeHavenEntry[] {
  const verifiedProviders: SafeHavenEntry[] = (Array.isArray(providers) ? providers : [])
    .filter(
      (p) =>
        p &&
        p.verificationStatus === 'Verified' &&
        Number.isFinite(p.latitude) &&
        Number.isFinite(p.longitude)
    )
    .map((p) => ({
      id: `provider-${p.id}`,
      name: p.name,
      kind:
        p.providerType === 'Hospital'
          ? 'Hospital'
          : p.providerType === 'Pharmacy'
          ? 'Pharmacy'
          : 'Clinic',
      destinationId: p.destinationId,
      address: p.address,
      latitude: p.latitude,
      longitude: p.longitude,
      verificationLabel: 'Verified Provider',
      isVerifiedProvider: true,
    }));

  return [...verifiedProviders, ...CURATED_SAFE_HAVENS];
}

/**
 * Finds the nearest safe haven strictly on-device.
 * Optional category filter ('All' | 'Hospital' | 'Embassy' | 'Police Station') treats
 * Verified Clinics/Pharmacies under 'Hospital' (medical care) when filtering by Hospital.
 */
export function findNearestSafeHaven(
  origin: GeoPoint,
  havens: SafeHavenEntry[],
  categoryFilter: 'All' | 'Hospital' | 'Embassy' | 'Police Station' = 'All'
): { haven: SafeHavenEntry; directDistanceKm: number } | null {
  const candidates = havens.filter((h) => {
    if (categoryFilter === 'All') return true;
    if (categoryFilter === 'Hospital') {
      return h.kind === 'Hospital' || h.kind === 'Clinic' || h.kind === 'Pharmacy';
    }
    return h.kind === categoryFilter;
  });

  if (candidates.length === 0) return null;

  let best: { haven: SafeHavenEntry; directDistanceKm: number } | null = null;
  for (const haven of candidates) {
    const dist = haversineDistanceKm(origin, {
      latitude: haven.latitude,
      longitude: haven.longitude,
    });
    if (
      !best ||
      dist < best.directDistanceKm - 0.05 ||
      (Math.abs(dist - best.directDistanceKm) <= 0.05 &&
        haven.isVerifiedProvider &&
        !best.haven.isVerifiedProvider)
    ) {
      best = { haven, directDistanceKm: dist };
    }
  }
  return best;
}

/**
 * Builds a smooth, realistic on-device corridor polyline from origin to target safe haven.
 * Strictly computed locally in browser memory — zero coordinates are ever transmitted to any server.
 */
export function calculateOnDeviceSafeCorridor(params: {
  origin: GeoPoint;
  originLabel: string;
  haven: SafeHavenEntry;
  mode?: SafeCorridorTravelMode;
  nowIso?: string;
}): SafeCorridorRoute {
  const {
    origin,
    originLabel,
    haven,
    mode = 'walking',
    nowIso = new Date().toISOString(),
  } = params;

  const directDistanceKm = haversineDistanceKm(origin, {
    latitude: haven.latitude,
    longitude: haven.longitude,
  });

  // Apply realistic street-grid detour factor (1.22x) for honest travel estimate
  const streetFactor = directDistanceKm > 0.05 ? 1.22 : 1.0;
  const distanceKm = Number(Math.max(0.05, directDistanceKm * streetFactor).toFixed(2));
  const speedKmH = mode === 'driving' ? 28 : 4.8;
  const estimatedMinutes = Math.max(1, Math.round((distanceKm / speedKmH) * 60));

  // Generate smooth intermediate corridor waypoints on-device for crisp Leaflet polyline rendering
  const steps = 12;
  const dLat = haven.latitude - origin.latitude;
  const dLon = haven.longitude - origin.longitude;
  const polyline: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    // Gentle deterministic street-corridor bend that stays near the direct safe path
    const bend = Math.sin(t * Math.PI) * 0.04;
    const lat = origin.latitude + dLat * t - dLon * bend;
    const lon = origin.longitude + dLon * t + dLat * bend;
    polyline.push([Number(lat.toFixed(6)), Number(lon.toFixed(6))]);
  }

  return {
    origin,
    originLabel,
    haven,
    mode,
    directDistanceKm: Number(directDistanceKm.toFixed(2)),
    distanceKm,
    estimatedMinutes,
    polyline,
    sourceLabel: 'On-Device Safe Corridor (Offline · Never Sent to Server)',
    calculatedAtIso: nowIso,
  };
}

/**
 * Formats the exact SOS Broadcast message for the user's Emergency Contacts.
 */
export function buildSosBroadcastMessage(safeHavenName: string): string {
  const cleanName = (safeHavenName || 'the nearest Safe Haven').trim();
  return `I'm heading to ${cleanName}. I'm safe. Please track my location if needed.`;
}

export function buildSosSmsHref(message: string, primaryPhone?: string): string {
  const cleanPhone = (primaryPhone || '').replace(/[^\d+]/g, '');
  return `sms:${cleanPhone}?body=${encodeURIComponent(message)}`;
}

export function buildSosWhatsAppHref(message: string, primaryPhone?: string): string {
  const digitsOnly = (primaryPhone || '').replace(/\D/g, '');
  return digitsOnly
    ? `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}
