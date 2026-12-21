export type NavSection =
  | 'home'
  | 'explore'
  | 'map'
  | 'trips'
  | 'community'
  | 'health'
  | 'profile';

export type AccountExperienceMode =
  | 'audience_traveller'
  | 'business_provider'
  | 'healthcare_requester';

export type SupportedLanguage = 'en' | 'es' | 'fr' | 'ja' | 'si' | 'ta';

export type RegionName = 'Asia' | 'Europe' | 'Africa' | 'Americas' | 'Oceania';

export type DestinationCategory =
  | 'Beaches & Islands'
  | 'Mountains & Nature'
  | 'History & Culture'
  | 'Food'
  | 'Adventure'
  | 'Family';

export type PlaceCategory =
  | 'Attraction'
  | 'Hidden Gem'
  | 'Hotel'
  | 'Restaurant'
  | 'Food Delivery'
  | 'Gear Rental'
  | 'Transport'
  | 'Local Guide'
  | 'Flight'
  | 'Train'
  | 'Theatre';

export type TransitHubKind = 'Airport' | 'Railway Station' | 'Bus Station';

export interface TransitHub {
  id: string;
  destinationId: string;
  name: string;
  hubType: TransitHubKind;
  code: string;
  address: string;
  latitude: number;
  longitude: number;
  operatorLabel: string;
  connectivityNote: string;
  openingHours: string;
  website: string;
  serviceCoverage: 'Direct Local Service' | 'Regional Connecting Hub';
}

export type InfoSource = 'Verified' | 'Partner-provided' | 'Community' | 'Editorial' | 'AI Suggestion';

export interface HeritageTimelineEvent {
  era: string;
  period: string;
  summary: string;
}

export interface HeritageSnapshot {
  era: string;
  context: string;
  heritageScore: 1 | 2 | 3 | 4 | 5;
  timeline: HeritageTimelineEvent[];
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  region: RegionName;
  summary: string;
  coverImage?: string;
  visualPalette: [string, string, string];
  categories: DestinationCategory[];
  bestSeason: string;
  latitude: number;
  longitude: number;
  trending: boolean;
  defaultCurrency: string;
  savedCount: number;
  ecoScore?: 1 | 2 | 3 | 4 | 5;
  ecoTransitNote?: string;
  heritageSnapshot?: HeritageSnapshot;
}

export type TravelStyleMode = 'standard' | 'luxury';
export type PlaceLuxuryTier = 'premium' | 'standard';

export interface Place {
  id: string;
  destinationId: string;
  name: string;
  category: PlaceCategory;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  website: string;
  openingHours: string;
  infoSource: InfoSource;
  listingStatus: 'Published' | 'Pending review' | 'Rejected';
  luxuryTier?: PlaceLuxuryTier;
  moods?: ExploreMood[];
  reviewNote?: string;
  ownerId?: string;
  phone?: string;
}

export type MissionPersonaId =
  | 'vacationer'
  | 'adventurer'
  | 'digital_nomad'
  | 'researcher'
  | 'local_explorer'
  | 'crisis_traveler';

export interface UserProfile {
  id: string;
  signedIn: boolean;
  displayName: string;
  username: string;
  bio: string;
  homeCountry: string;
  dob: string; // YYYY-MM-DD (never exposed publicly)
  interests: DestinationCategory[];
  profileVisibility: 'Public' | 'Private';
  activeMode: AccountExperienceMode;
  baseCurrency: string;
  preferredLanguage: SupportedLanguage;
  missionPersona?: MissionPersonaId;
  isMinor?: boolean;
  isVerifiedAdult?: boolean;
  familyRole?: FamilyAccountRole;
  parentEmailVerified?: boolean;
  parentVerifiedEmail?: string;
  linkedParentId?: string;
  linkedFamilyCode?: string;
  generatedTrustedLinkCode?: string;
}

export interface TravellerPersona {
  id: string;
  displayName: string;
  username: string;
  homeCountry: string;
  bio: string;
  dob: string; // Used strictly server-side for child-safety enforcement; never rendered publicly
  followersCount: number;
  isMinor?: boolean;
  roleLabel: 'Traveller' | 'Local Guide' | 'Service Provider';
}

export interface Trip {
  id: string;
  name: string;
  startingLocation: string;
  destinationId: string;
  departureDate: string;
  returnDate: string;
  travellers: number;
  purpose: 'Leisure' | 'Adventure' | 'Family' | 'Workation' | 'Solo';
  budgetTier: 'Budget' | 'Moderate' | 'Luxury';
  budgetLimit: number;
  currency: string;
  interests: DestinationCategory[];
  notes: string;
  createdAt: string;
  // Stage 3B Shared Group Trip collaboration fields
  isShared?: boolean;
  ownerId?: string;
  ownerName?: string;
  memberUids?: string[];
  memberNames?: string[];
  inviteCode?: string;
  inviteEnabled?: boolean;
  containsMinor?: boolean;
  containsAdult?: boolean;
}

export interface ItineraryItem {
  id: string;
  tripId: string;
  placeId?: string;
  title: string;
  itemType: 'Attraction' | 'Meal' | 'Accommodation' | 'Transport' | 'Activity' | 'Note';
  dayNumber: number;
  sortOrder: number;
  startTime: string;
  notes: string;
  latitude?: number;
  longitude?: number;
  source?: InfoSource;
  addedByUid?: string;
  addedByName?: string;
  visited?: boolean;
}

export interface Expense {
  id: string;
  tripId: string;
  title: string;
  category: 'Accommodation' | 'Food & Dining' | 'Transport' | 'Activities' | 'Gear & Shopping' | 'Other';
  amountOriginal: number;
  currencyOriginal: string;
  amountConverted: number;
  currencyBase: string;
  fxRateUsed: number;
  fxTimestamp: string;
  date: string;
  notes?: string;
  paidByUid?: string;
  paidByName?: string;
}

export interface VaultDocument {
  id: string;
  tripId?: string;
  title: string;
  category: 'Ticket' | 'Booking' | 'Identity Note' | 'Insurance' | 'Travel Photo';
  createdAt: string;
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  mimeType: string;
}

export type PackingCategory = 'Clothing' | 'Gear' | 'Documents' | 'Toiletries' | 'Essentials';

export interface PackingItem {
  id: string;
  tripId: string;
  category: PackingCategory;
  name: string;
  quantity: number;
  note?: string;
  packed: boolean;
  source: 'AI Suggestion' | 'Manual';
}

export interface PackingListMeta {
  summary: string;
  disclaimer: string;
  generatedAt: string;
  weatherSummary?: string;
  source: 'AI Suggestion';
}

export type JournalMood = 'Inspired' | 'Relaxed' | 'Adventurous' | 'Grateful' | 'Reflective';

export type ResearchEra = 'Ancient' | 'Medieval' | 'Early Modern' | 'Modern';

export interface ResearchNoteMetadata {
  siteName: string;
  era: ResearchEra;
  sourceReference: string;
  tags: string[];
}

export interface EncryptedResearchEnvelope {
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
}

export interface JournalEntry {
  id: string;
  tripId: string;
  ownerId?: string;
  title: string;
  body: string;
  entryDate: string; // YYYY-MM-DD
  locationNote?: string;
  mood?: JournalMood;
  photos: string[]; // EXIF/GPS-stripped canvas-re-encoded data URLs stored locally in IndexedDB
  photoCount: number;
  createdAt: string;
  updatedAt: string;
  pendingCloudSync?: boolean;
  // Stage 4I: Researcher's Notebook (encrypted client-side with AES-GCM before Firestore sync)
  isResearchNote?: boolean;
  researchMetadata?: ResearchNoteMetadata;
  researchEncrypted?: boolean;
  encryptedResearchPayload?: EncryptedResearchEnvelope;
  isLockedResearchNote?: boolean;
}

export type NomadSpotType = 'Co-working Space' | 'Quiet Cafe' | 'Library';
export type NomadNoiseLevel = 'Quiet' | 'Moderate';
export type NomadPowerAvailability = 'Yes' | 'Limited' | 'No';

export interface NomadSpot {
  id: string;
  destinationId: string;
  name: string;
  spotType: NomadSpotType;
  address: string;
  latitude: number;
  longitude: number;
  wifiRating: number;
  wifiLabel: string; // e.g., "4.8★ Fast Wi-Fi"
  noiseLevel: NomadNoiseLevel;
  powerOutlets: NomadPowerAvailability;
  description: string;
}

export interface NomadCheckInRecord {
  spotId: string;
  destinationId: string;
  checkedInAt: string;
  statusMessage: string;
}

export type FreeTimeSpotCategory =
  | 'Park & Garden'
  | 'Town & Village Life'
  | 'Rest & Shade'
  | 'Viewpoint'
  | 'Waterfront'
  | 'Theatre & Performance';

export interface FreeTimeSpot {
  id: string;
  destinationId: string;
  name: string;
  category: FreeTimeSpotCategory;
  latitude: number;
  longitude: number;
  editorialNote: string;
  quietTip: string;
  infoSource: 'Editorial';
  bookingHint?: string;
}

export interface TimeCapsule {
  id: string;
  tripId: string;
  ownerId?: string;
  title: string;
  unlockDate: string; // YYYY-MM-DD strictly after trip.returnDate
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  encrypted: true;
  createdAt: string;
  updatedAt: string;
  pendingCloudSync?: boolean;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorLocation: string;
  caption: string;
  photos: string[];
  destinationId: string;
  placeId?: string;
  isHiddenGem?: boolean;
  likes: number;
  likedByMe?: boolean;
  reported: boolean;
  createdAt: string;
  comments: PostComment[];
}

export interface EncryptedMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  ciphertextBase64: string;
  ivBase64: string;
  saltBase64: string;
  encrypted: boolean;
  createdAt: string;
}

export interface PublicTravellerCard {
  uid: string;
  displayName: string;
  username: string;
  bio: string;
  roleLabel: 'Traveller' | 'Local Guide' | 'Service Provider';
  isMinor: boolean;
  isPublic: boolean;
}

export interface MessageRoom {
  id: string;
  name: string;
  roomType: 'group' | 'direct' | 'provider';
  participantIds: string[];
  participantNames: string[];
  participantDobs: string[]; // Checked server-side only; never exposed publicly
  tripId?: string;
  isCloudRoom?: boolean;
  messages: EncryptedMessage[];
}

export interface HealthcareProvider {
  id: string;
  name: string;
  providerType: 'Hospital' | 'Clinic' | 'Pharmacy' | 'Urgent Care';
  destinationId: string;
  address: string;
  phone: string;
  website: string;
  specialties: string[];
  latitude: number;
  longitude: number;
  verificationStatus: 'Verified' | 'Unverified';
  verificationAuthority?: string;
  verificationNotes?: string;
  verifiedAt?: string;
  acceptsRequests: boolean;
  isSandboxEntry?: boolean;
}

export interface AppointmentRequest {
  id: string;
  ownerId?: string;
  providerId: string;
  providerName: string;
  requesterName: string;
  contactPhone: string;
  preferredDate: string;
  preferredTime: 'Morning' | 'Afternoon' | 'Evening';
  visitType: 'General Consultation' | 'Follow-up' | 'Travel Vaccination' | 'Administrative Inquiry';
  status: 'Requested' | 'Confirmed by provider' | 'Declined' | 'Cancelled';
  statusNote?: string;
  reviewedAt?: string;
  feeUsd: 0;
  requestedAt: string;
  isLegacyPrivateDoc?: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
}

export interface EmergencyCountryMatrixEntry {
  country: string;
  authority: string;
  police: string;
  ambulance: string;
  fire: string;
  coastguard: string;
  verificationStatus: 'NOT VERIFIED';
  notes: string;
}

export interface WeatherSnapshot {
  destinationId: string;
  temperatureC: number | null;
  weatherCode: number | null;
  windKmh: number | null;
  source: string;
  fetchedAt: string;
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    weather_code?: number[];
  } | null;
}

export interface FxRatesSnapshot {
  base: string;
  date: string;
  rates: Record<string, number>;
  fetchedAt: string;
  source: string;
  isLive: boolean;
}

export interface OfflineAreaSnapshot {
  id: string;
  destinationId: string;
  destinationName: string;
  savedAt: string;
  placeCount: number;
  zoomBoundsLabel: string;
}

export interface ModerationAuditEntry {
  id: string;
  timestamp: string;
  category: 'business_review' | 'community_moderation' | 'child_safety' | 'healthcare_verification';
  action: string;
  targetLabel: string;
  notes?: string;
}

export interface InnerCircleMembership {
  subscribed: boolean;
  memberName: string;
  memberHandle: string;
  subscribedAt: string;
}

export type ProposedStopCategory =
  | 'Attraction'
  | 'Meal'
  | 'Accommodation'
  | 'Transport'
  | 'Activity'
  | 'Hidden Gem';

export interface ProposedStop {
  id: string;
  tripId: string;
  title: string;
  category: ProposedStopCategory;
  dayNumber: number;
  notes: string;
  proposedByUid: string;
  proposedByName: string;
  memberUids: string[];
  upvoterUids: string[];
  downvoterUids: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SandboxReservation {
  id: string;
  tripId: string;
  placeId: string;
  placeName: string;
  placeCategory: PlaceCategory;
  destinationId: string;
  address: string;
  requestedDate: string; // YYYY-MM-DD
  requestedTime: string; // HH:MM
  partySize: number;
  specialNotes?: string;
  status: 'Pending Partner Review';
  commissionPercent: 0;
  isSandboxSimulation: true;
  referenceCode: string;
  createdAt: string;
  partnerName?: string;
  poweredByLabel?: string;
  ticketType?: 'Sandbox Booking Confirmation' | 'Sandbox Reservation Request';
  simulatedTotalUsd?: number;
}

export interface PreDepartureTask {
  id: string;
  tripId: string;
  ownerId?: string;
  title: string;
  completed: boolean;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  pendingCloudSync?: boolean;
}

export type RoyalFrameId = 'none' | 'royal-gold' | 'sapphire-cyan' | 'emerald-explorer';

export interface VoyexaCoinEvent {
  amount: number;
  reason: string;
  at: string;
}

export interface VoyexaLoyaltyState {
  coins: number;
  totalEarned: number;
  unlockedFrameIds: RoyalFrameId[];
  equippedFrameId: RoyalFrameId;
  awardedBadgeIds: string[];
  awardedActionIds: string[];
  lastCoinEvent?: VoyexaCoinEvent;
}

export interface VisionLensResult {
  source: 'AI Suggestion';
  detectedLanguage: string;
  itemType: string;
  translatedText: string;
  culturalContext: string;
  printedPriceNote: string | null;
  isMedicalOrHealthLabel: boolean;
  medicalSafetyNotice: string | null;
  disclaimer: string;
  model: string;
  generatedAt: string;
}

export interface CurrencyRateAlert {
  id: string;
  ownerId?: string;
  fromCurrency: string;
  toCurrency: string;
  targetRate: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  pendingCloudSync?: boolean;
}

/**
 * Owner-private Safety Check-In log entry.
 * STRICT PRIVACY INVARIANT: Never stores GPS coordinates (latitude/longitude) or clinical data.
 */
export interface SafetyCheckInRecord {
  id: string;
  ownerId?: string;
  destinationLabel: string;
  checkedInAt: string;
  createdAt: string;
  pendingCloudSync?: boolean;
}

export interface CulturePhrase {
  phrase: string;
  meaning: string;
  pronunciation?: string;
  lang?: string;
}

export interface CultureCheatSheet {
  destinationId: string;
  destinationName: string;
  country: string;
  source: 'AI Suggestion' | 'Offline Reference';
  greetingsAndEtiquette: string[];
  tippingRules: string[];
  dos: string[];
  donts: string[];
  localPhrases: CulturePhrase[];
  disclaimer: string;
  model?: string;
  generatedAt: string;
}

export interface SavedCultureCheatSheet extends CultureCheatSheet {
  id: string;
  tripId?: string;
  savedAt: string;
}

export type MissionPersonaType =
  | 'Hiking buddy'
  | 'Coffee chat'
  | 'Translation help'
  | 'Museum walk'
  | 'Food market tour'
  | 'Coworking sprint';

export type MissionVisibility = 'Public' | 'Connection-Only';

export type MissionAudienceScope = 'adult_only' | 'minor_only';

export interface GlobalMission {
  id: string;
  title: string;
  description: string;
  destinationId: string;
  date: string; // YYYY-MM-DD
  personaType: MissionPersonaType;
  visibility: MissionVisibility;
  audienceScope: MissionAudienceScope;
  creatorId: string;
  creatorName: string;
  creatorHandle: string;
  creatorDob: string; // Used strictly for server/client child-safety checks; never rendered publicly
  reported: boolean;
  reportCount?: number;
  createdAt: string;
}

export interface WeeklyIntelligenceReport {
  generatedDateKey: string; // YYYY-MM-DD (refreshed daily in IndexedDB)
  generatedAt: string;
  focusTripId: string;
  focusDestinationId: string;
  focusDestinationName: string;
  tripCountdown: {
    daysUntil: number;
    status: 'upcoming' | 'ongoing' | 'past';
    headline: string;
    detail: string;
  };
  budgetInsight: {
    spentPercent: number;
    spentAmount: number;
    remainingAmount: number;
    budgetLimit: number;
    currency: string;
    headline: string;
    detail: string;
  };
  dnaInsight: {
    archetypeTitle: string;
    recommendedPlaceIds: string[];
    recommendedPlaceNames: string[];
    headline: string;
  };
  communityInsight: {
    travellerCount: number;
    destinationName: string;
    headline: string;
    detail: string;
  };
  aiRecommendationPrompt: string;
}

export interface LegacyVaultEntry {
  id: string;
  title: string;
  entryDate: string; // YYYY-MM-DD
  unlockDate?: string; // Optional YYYY-MM-DD future Legacy Lock (Time Capsule)
  hasPhoto: boolean;
  encrypted: true;
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  createdAt: string;
  updatedAt: string;
}

export interface GlobalCitizenImpactSummary {
  travellerName: string;
  travellerHandle: string;
  localGuidesSupported: number;
  co2OffsetKg: number;
  freeHealthcareRequestsCount: number;
  communityContributionsCount: number;
  globalCitizenScore: number; // 0-1000
  tierLabel: string;
  breakdown: {
    guidesPoints: number;
    ecoPoints: number;
    healthcarePoints: number;
    communityPoints: number;
  };
  ecoDisclaimer: string;
  generatedAt: string;
}

export type ExploreMood =
  | 'A Celebration'
  | 'Rainy Afternoon'
  | 'Romantic Evening'
  | 'Hidden Escape'
  | 'Sunday Morning';

export interface DossierNeighbourhood {
  name: string;
  vibe: string;
  highlight: string;
}

export interface DossierSignatureExperience {
  title: string;
  timing: string;
  description: string;
}

export interface DossierMoodBookingPick {
  mood: ExploreMood;
  label: string;
  venueName: string;
  placeId?: string;
  editorialNote: string;
}

export interface DestinationDossier {
  destinationId: string;
  welcomeHeadline: string;
  welcomeIntro: string;
  bestFor: string[];
  bestTimeHeadline: string;
  bestTimeDetail: string;
  neighbourhoods: DossierNeighbourhood[];
  signatureExperiences: DossierSignatureExperience[];
  whereWedBook: DossierMoodBookingPick[];
}

export interface EditorialCollectionStop {
  id: string;
  name: string;
  country: string;
  regionLabel: string;
  bestSeason: string;
  image: string;
  editorialCaption: string;
  signatureMoment: string;
  destinationId?: string;
}

export interface EditorialCollection {
  id: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  heroImage: string;
  editorialIntro: string;
  curatedTag: string;
  recommendedDays: number;
  stops: EditorialCollectionStop[];
}

export type JourneyContinentName =
  | 'Asia'
  | 'Europe'
  | 'Africa'
  | 'South America'
  | 'North America'
  | 'Oceania';

export interface JourneyContinentBreakdown {
  continent: JourneyContinentName;
  countriesCount: number;
  tripsCount: number;
  countryNames: string[];
  progressPercent: number;
}

export interface MemberJourneyNextChallenge {
  unlockedBadgeTitle: string | null;
  headline: string;
  detail: string;
  suggestedContinent: JourneyContinentName;
}

export interface MemberJourneySummary {
  totalTrips: number;
  totalCountriesExplored: number;
  totalContinents: number;
  totalDaysTraveled: number;
  continentBreakdown: JourneyContinentBreakdown[];
  nextChallenge: MemberJourneyNextChallenge;
}

export type PlayStoreVerificationSource =
  | 'Play Store Community Share'
  | 'Sandbox Play Webhook'
  | 'Verified Google Play API';

export interface PlayStoreRating {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  starRating: 1 | 2 | 3 | 4 | 5;
  title: string;
  comment: string;
  appVersion: string;
  deviceLabel: string;
  playStoreReviewId: string;
  verificationSource: PlayStoreVerificationSource;
  helpfulCount: number;
  helpfulByMe?: boolean;
  sharedToFeed: boolean;
  reported: boolean;
  createdAt: string;
}

export interface PlayStoreRatingsSummary {
  averageRating: number;
  totalRatings: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export type FamilyAccountRole = 'self' | 'parent' | 'minor' | 'guardian' | 'loved_one';
export type TrustedCircleRole = FamilyAccountRole;

export type TrustedLinkStatus = 'pending' | 'accepted' | 'declined';

export type SafeArrivalPreset =
  | 'Hotel'
  | 'School'
  | 'Tuition'
  | 'Sports Practice'
  | "Friend's House"
  | 'Custom';

export interface FamilyLinkRecord {
  id: string; // Keyed by minorId to enforce single-parent binding
  minorId: string;
  minorName: string;
  parentId: string;
  parentName: string;
  linkCode: string; // e.g., TRU-1234 or legacy FAM-1234
  linkedAt: string;
  active: boolean;
}

/**
 * Mutual-consent Trusted Circle link.
 * Neither party can force-monitor the other: link activates ONLY when
 * status === 'accepted' with both senderConsented and receiverConsented true.
 */
export interface TrustedLinkRecord {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  linkCode: string; // e.g., TRU-1234
  relationshipLabel: string; // e.g., 'Spouse', 'Parent', 'Caregiver', 'Friend', 'Trusted Guardian'
  status: TrustedLinkStatus;
  senderConsented: boolean;
  receiverConsented: boolean;
  senderIsMinor?: boolean;
  receiverIsMinor?: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Strictly non-GPS Safe Arrival Check-In record.
 * Contains ONLY destination name and timestamp — ZERO latitude, longitude, or continuous GPS data.
 */
export interface FamilySafeCheckIn {
  id: string;
  familyLinkId: string;
  trustedLinkId?: string;
  minorId: string; // Check-in sender ID (dual-role: any accepted Trusted Circle member)
  minorName: string; // Check-in sender display name
  parentId: string; // Check-in recipient ID
  recipientName?: string;
  destinationName: string;
  preset: SafeArrivalPreset;
  checkedInAt: string; // ISO timestamp
  createdAt: string;
}
export type TrustedSafeCheckIn = FamilySafeCheckIn;

export interface FamilyChatMessage {
  id: string;
  roomId: string;
  parentId: string;
  minorId: string;
  senderId: string;
  senderName: string;
  senderRole: 'parent' | 'minor';
  text: string;
  createdAt: string;
}

export interface FamilyRoomRecord {
  id: string;
  parentId: string;
  parentName: string;
  minorId: string;
  minorName: string;
  linkCode: string;
  messages: FamilyChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface FamilyCircleState {
  role: FamilyAccountRole;
  isVerifiedAdult: boolean;
  isMinorLocked: boolean;
  parentEmailVerified: boolean;
  parentVerifiedEmail?: string;
  activeLinkCode: string;
  linkedChildren: FamilyLinkRecord[];
  linkedParent: FamilyLinkRecord | null;
  trustedLinks: TrustedLinkRecord[];
  safeCheckIns: FamilySafeCheckIn[];
  familyRooms: FamilyRoomRecord[];
  updatedAt: string;
}
export type TrustedCircleState = FamilyCircleState;

export interface OnboardingFamilySetup {
  role: FamilyAccountRole;
  parentEmail?: string;
  parentEmailVerified?: boolean;
  isVerifiedAdult?: boolean;
  familyLinkCode?: string;
  childDisplayName?: string;
  isMinorAccount?: boolean;
  relationshipLabel?: string;
}


