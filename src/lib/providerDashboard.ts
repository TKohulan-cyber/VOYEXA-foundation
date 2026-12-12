import {
  AppointmentRequest,
  CommunityPost,
  HealthcareProvider,
  Place,
  SandboxReservation,
} from '../types/voyexa';

export const PROVIDER_DASHBOARD_DISCLAIMER =
  'This is a sandbox B2B dashboard. Commercial bookings and payment processing remain locked (DEC-17 = 0%).';

export interface ProviderPerformanceMetrics {
  label: 'Estimated';
  isEstimated: true;
  responseRatePercent: number;
  averageRating: number;
  averageReplyWindow: string;
  activeListingsCount: number;
  pendingReservationsCount: number;
  communityMentionsCount: number;
  commissionPercent: 0;
}

export interface ListingEditDraft {
  name: string;
  openingHours: string;
  description: string;
}

export interface ListingEditValidationResult {
  valid: boolean;
  error?: string;
  cleaned?: ListingEditDraft;
}

/**
 * Returns pending sandbox reservations relevant to the provider.
 * Includes reservations matching any owned listing first, followed by other active sandbox
 * reservation requests in the local workspace so providers can inspect the full sandbox queue.
 */
export function getProviderPendingReservations(
  sandboxReservations: SandboxReservation[],
  ownedListings: Place[]
): Array<SandboxReservation & { matchesOwnedListing: boolean }> {
  const ownedIds = new Set(ownedListings.map((p) => p.id));
  const ownedNames = new Set(ownedListings.map((p) => p.name.trim().toLowerCase()));

  return (Array.isArray(sandboxReservations) ? sandboxReservations : [])
    .filter((r) => r && r.status === 'Pending Partner Review')
    .map((r) => {
      const matchesOwnedListing =
        ownedIds.has(r.placeId) ||
        ownedNames.has((r.placeName || '').trim().toLowerCase());
      return {
        ...r,
        commissionPercent: 0 as const,
        matchesOwnedListing,
      };
    })
    .sort((a, b) => {
      if (a.matchesOwnedListing !== b.matchesOwnedListing) {
        return a.matchesOwnedListing ? -1 : 1;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
}

/**
 * Returns upcoming non-cancelled, non-declined $0.00 administrative healthcare appointment requests,
 * enriching each entry with verified status from the healthcare directory.
 */
export function getUpcomingHealthcareAppointments(
  appointmentRequests: AppointmentRequest[],
  healthcareProviders: HealthcareProvider[],
  todayIso?: string
): Array<AppointmentRequest & { isProviderVerified: boolean }> {
  const today =
    todayIso && /^\d{4}-\d{2}-\d{2}$/.test(todayIso)
      ? todayIso
      : new Date().toISOString().slice(0, 10);

  const verifiedIds = new Set(
    (Array.isArray(healthcareProviders) ? healthcareProviders : [])
      .filter((p) => p && p.verificationStatus === 'Verified')
      .map((p) => p.id)
  );

  return (Array.isArray(appointmentRequests) ? appointmentRequests : [])
    .filter((req) => {
      if (!req) return false;
      if (req.status === 'Cancelled' || req.status === 'Declined') return false;
      // Keep today and future dates (or any open request without a valid past date)
      if (/^\d{4}-\d{2}-\d{2}$/.test(req.preferredDate) && req.preferredDate < today) {
        return false;
      }
      return true;
    })
    .map((req) => ({
      ...req,
      feeUsd: 0 as const,
      isProviderVerified: verifiedIds.has(req.providerId),
    }))
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate));
}

/**
 * Finds recent traveller community posts that tag or mention any of the provider's listings
 * (by placeId, listing name substring, or provider handle/name in caption).
 */
export function getProviderCommunityMentions(
  posts: CommunityPost[],
  ownedListings: Place[],
  providerDisplayName?: string,
  providerUsername?: string
): Array<{ post: CommunityPost; matchedReason: string }> {
  const safePosts = Array.isArray(posts) ? posts : [];
  const safeListings = Array.isArray(ownedListings) ? ownedListings : [];

  const listingById = new Map<string, Place>();
  for (const listing of safeListings) {
    listingById.set(listing.id, listing);
  }

  const normalizedHandle = (providerUsername || '').trim().toLowerCase();
  const normalizedDisplay = (providerDisplayName || '').trim().toLowerCase();

  const matches: Array<{ post: CommunityPost; matchedReason: string }> = [];

  for (const post of safePosts) {
    if (!post) continue;
    const captionLower = (post.caption || '').toLowerCase();

    if (post.placeId && listingById.has(post.placeId)) {
      const tagged = listingById.get(post.placeId)!;
      matches.push({ post, matchedReason: `Tagged listing: ${tagged.name}` });
      continue;
    }

    const nameMatch = safeListings.find((listing) => {
      const cleanName = listing.name.trim().toLowerCase();
      return cleanName.length >= 3 && captionLower.includes(cleanName);
    });
    if (nameMatch) {
      matches.push({ post, matchedReason: `Mentioned: ${nameMatch.name}` });
      continue;
    }

    if (normalizedHandle.length >= 3 && captionLower.includes(normalizedHandle)) {
      matches.push({ post, matchedReason: `Tagged ${providerUsername}` });
      continue;
    }

    if (normalizedDisplay.length >= 4 && captionLower.includes(normalizedDisplay)) {
      matches.push({ post, matchedReason: `Mentioned ${providerDisplayName}` });
      continue;
    }
  }

  return matches.sort((a, b) => b.post.createdAt.localeCompare(a.post.createdAt));
}

/**
 * Computes transparent prototype metrics strictly labeled as "Estimated" for the B2B sandbox.
 * Never claims real payment volume, commission revenue, or live marketplace telemetry.
 */
export function computeEstimatedProviderPerformance(
  ownedListings: Place[],
  pendingReservationsCount: number,
  communityMentionsCount: number
): ProviderPerformanceMetrics {
  const safeListings = Array.isArray(ownedListings) ? ownedListings : [];
  const publishedCount = safeListings.filter((l) => l.listingStatus === 'Published').length;
  const responseRatePercent =
    safeListings.length > 0 ? Math.min(99, 92 + Math.min(6, publishedCount * 2)) : 94;
  const averageRating =
    communityMentionsCount > 0 ? Number(Math.min(5.0, 4.7 + Math.min(0.2, communityMentionsCount * 0.05)).toFixed(1)) : 4.8;

  return {
    label: 'Estimated',
    isEstimated: true,
    responseRatePercent,
    averageRating,
    averageReplyWindow: '< 2 hrs',
    activeListingsCount: safeListings.length,
    pendingReservationsCount,
    communityMentionsCount,
    commissionPercent: 0,
  };
}

/**
 * Validates inline provider edits (name, openingHours, description) before saving.
 */
export function validateListingEditInput(draft: ListingEditDraft): ListingEditValidationResult {
  const name = (draft.name || '').trim();
  const openingHours = (draft.openingHours || '').trim();
  const description = (draft.description || '').trim();

  if (name.length < 2 || name.length > 120) {
    return {
      valid: false,
      error: 'Listing name must be between 2 and 120 characters.',
    };
  }
  if (openingHours.length < 2 || openingHours.length > 100) {
    return {
      valid: false,
      error: 'Opening hours must be between 2 and 100 characters.',
    };
  }
  if (description.length < 10 || description.length > 1000) {
    return {
      valid: false,
      error: 'Description must be between 10 and 1,000 characters.',
    };
  }

  return {
    valid: true,
    cleaned: {
      name,
      openingHours,
      description,
    },
  };
}
