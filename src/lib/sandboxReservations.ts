import { Place, PlaceCategory, SandboxReservation } from '../types/voyexa';

export const SANDBOX_RESERVATION_DISCLAIMER =
  'No payment or confirmed booking is made. Sandbox simulation only.';

export const SANDBOX_RESERVATION_STATUS_BADGE = 'Pending Review (Sandbox)';

export const RESERVABLE_PROVIDER_CATEGORIES: PlaceCategory[] = [
  'Hotel',
  'Restaurant',
  'Local Guide',
];

export function isReservableServiceProvider(place: Pick<Place, 'category'>): boolean {
  return RESERVABLE_PROVIDER_CATEGORIES.includes(place.category);
}

export function getDefaultReservationTime(category: PlaceCategory): string {
  if (category === 'Hotel') return '15:00';
  if (category === 'Local Guide') return '09:30';
  if (category === 'Train') return '09:00';
  if (category === 'Flight') return '08:40';
  return '19:00';
}

export function generateSandboxReferenceCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `VYX-SBX-${suffix}`;
}

export interface CreateSandboxReservationInput {
  tripId: string;
  place: Place;
  requestedDate: string;
  requestedTime: string;
  partySize: number;
  specialNotes?: string;
}

/**
 * Builds a DEC-17 compliant, 0%-commission Sandbox Reservation Request.
 * Strictly offline ($0.00) — never processes payments or creates live partner bookings.
 */
export function createSandboxReservation(
  input: CreateSandboxReservationInput
): SandboxReservation {
  const safePartySize = Math.max(1, Math.min(20, Math.round(input.partySize || 1)));
  return {
    id: `sbx-res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
  };
}
