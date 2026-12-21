import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Camera,
  Compass,
  Globe,
  HeartPulse,
  Map as MapIcon,
  MapPin,
  Mic,
  MicOff,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { HERO_IMAGE } from '../data/catalog';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { getDictionary, SUPPORTED_LANGUAGES } from '../lib/i18n';
import { sanitizeImageFile } from '../lib/mediaSanitizer';
import {
  CommunityPost,
  CurrencyRateAlert,
  Destination,
  FamilyAccountRole,
  FamilyCircleState,
  FamilyRoomRecord,
  FxRatesSnapshot,
  HealthcareProvider,
  JournalEntry,
  NavSection,
  Place,
  SupportedLanguage,
  Trip,
  UserProfile,
  WeatherSnapshot,
  WeeklyIntelligenceReport,
} from '../types/voyexa';
import { TravelAchievement } from '../lib/achievements';
import { ParsedAiItinerary } from '../lib/aiItineraryParser';
import { computeLocalPulse, findActiveTrip } from '../lib/localPulse';
import { MissionActionId } from '../lib/missionPersonas';
import { findRecentCompletedOwnTrip } from '../lib/postTripFollowUp';
import { BespokeEnquiryCard } from './BespokeEnquiryCard';
import { DestinationVisual } from './DestinationVisual';
import { FamilyCircleCard } from './FamilyCircleCard';
import { LocalPulseCard } from './LocalPulseCard';
import { MissionDashboardSpotlight } from './MissionDashboardSpotlight';
import { NextDepartureBoard } from './NextDepartureBoard';
import { PostTripFollowUpCard } from './PostTripFollowUpCard';
import { QuickCurrencyWidget } from './QuickCurrencyWidget';
import { TravelIntelligenceReportCard } from './TravelIntelligenceReportCard';
import { TravelStatsMemoriesSection } from './TravelStatsMemoriesSection';

interface HomeViewProps {
  profile: UserProfile;
  currentUserId?: string | null;
  destinations: Destination[];
  places: Place[];
  posts: CommunityPost[];
  trips: Trip[];
  dismissedPostTripIds?: string[];
  journalEntries: JournalEntry[];
  achievements?: TravelAchievement[];
  savedPlaceIds: string[];
  healthcareProviders: HealthcareProvider[];
  fxRates: FxRatesSnapshot;
  weatherCache?: Record<string, WeatherSnapshot>;
  stealthMode?: boolean;
  isOnline: boolean;
  onRefreshFx: () => Promise<void> | void;
  currencyAlerts?: CurrencyRateAlert[];
  onSaveCurrencyAlert?: (params: {
    fromCurrency: string;
    toCurrency: string;
    targetRate: number;
    existingId?: string;
    active?: boolean;
  }) => void;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  onNavigate: (section: NavSection) => void;
  onSelectDestination: (destinationId: string) => void;
  onSelectPlace: (place: Place) => void;
  onOpenTrip: (tripId: string) => void;
  onOpenTripFreeTime?: (tripId: string) => void;
  onOpenTripJournal: (tripId?: string) => void;
  onOpenAiConcierge: (prefill?: string) => void;
  onOpenTripWrapped?: () => void;
  onDismissPostTrip?: (tripId: string) => void;
  onWritePostTripReview?: (trip: Trip, destinationName: string) => void;
  onMissionAction?: (actionId: MissionActionId) => void;
  onChangeMission?: () => void;
  onOpenCommunityForDestination?: (destinationId: string) => void;
  intelligenceReport?: WeeklyIntelligenceReport | null;
  onOpenCommunityMissions?: () => void;
  onAddAiTripToMyTrips?: (plan: ParsedAiItinerary) => Promise<void> | void;
  familyCircleState?: FamilyCircleState;
  onGenerateFamilyLinkCode?: () => void;
  onOpenSafeArrival?: (params?: {
    senderId?: string;
    senderName?: string;
    recipientId?: string;
    recipientName?: string;
    trustedLinkId?: string;
  }) => void;
  onOpenFamilyChat?: (room: FamilyRoomRecord) => void;
  onOpenFamilySetup?: () => void;
  onRequestTrustedLink?: (params: {
    requesterName: string;
    linkCode: string;
    relationshipLabel: string;
    targetIsMinor?: boolean;
  }) => void;
  onRespondToTrustedLink?: (linkId: string, decision: 'accepted' | 'declined') => void;
  onSwitchFamilyPreviewRole?: (nextRole: FamilyAccountRole) => void;
  onToast?: (message: string) => void;
}

interface VisualSearchResult {
  summary: string;
  primaryQuery: string;
  keywords: string[];
  matchedDestinations: string[];
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  currentUserId = null,
  destinations,
  places,
  posts,
  trips,
  dismissedPostTripIds = [],
  journalEntries,
  achievements = [],
  savedPlaceIds,
  healthcareProviders,
  fxRates,
  weatherCache = {},
  stealthMode = false,
  isOnline,
  onRefreshFx,
  currencyAlerts = [],
  onSaveCurrencyAlert,
  onChangeLanguage,
  onNavigate,
  onSelectDestination,
  onSelectPlace,
  onOpenTrip,
  onOpenTripFreeTime,
  onOpenTripJournal,
  onOpenAiConcierge,
  onOpenTripWrapped,
  onDismissPostTrip,
  onWritePostTripReview,
  onMissionAction,
  onChangeMission,
  onOpenCommunityForDestination,
  intelligenceReport = null,
  onOpenCommunityMissions,
  onAddAiTripToMyTrips,
  familyCircleState,
  onGenerateFamilyLinkCode,
  onOpenSafeArrival,
  onOpenFamilyChat,
  onOpenFamilySetup,
  onRequestTrustedLink,
  onRespondToTrustedLink,
  onSwitchFamilyPreviewRole,
  onToast,
}) => {
  const dict = getDictionary(profile.preferredLanguage);
  const [query, setQuery] = useState('');
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [visualResult, setVisualResult] = useState<VisualSearchResult | null>(null);

  const activeTripPulse = useMemo(() => {
    const activeTrip = findActiveTrip(trips);
    if (!activeTrip) return null;
    const dest = destinations.find((d) => d.id === activeTrip.destinationId);
    const cachedWeather = weatherCache[activeTrip.destinationId] ?? null;
    return computeLocalPulse({
      trip: activeTrip,
      destination: dest,
      weather: cachedWeather,
    });
  }, [trips, destinations, weatherCache]);

  const recentCompletedTrip = useMemo(
    () =>
      findRecentCompletedOwnTrip({
        trips,
        destinations,
        currentUserId: currentUserId ?? profile.id,
        dismissedTripIds: dismissedPostTripIds,
      }),
    [trips, destinations, currentUserId, profile.id, dismissedPostTripIds]
  );

  const { isListening, voiceError, startListening, clearVoiceError } = useVoiceSearch(
    profile.preferredLanguage,
    (transcript) => {
      setQuery(transcript);
    },
    {
      onUnsupported: (msg) => {
        onToast?.(msg);
      },
    }
  );

  const handleVisualSearchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setImageError(null);
    setVisualResult(null);

    if (!isOnline) {
      setImageError('Visual search requires an internet connection. Offline text search still works.');
      return;
    }

    setImageLoading(true);
    try {
      const sanitizedDataUrl = await sanitizeImageFile(file);
      const res = await fetch('/api/ai/image-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          imageDataUrl: sanitizedDataUrl,
          language: profile.preferredLanguage,
          catalogDestinations: destinations.map((d) => `${d.name}, ${d.country}`),
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      if (!contentType.includes('application/json')) {
        throw new Error(`Visual search endpoint returned a non-JSON response (HTTP ${res.status}).`);
      }
      const data = JSON.parse(rawText);
      if (!res.ok) {
        throw new Error(data.error || 'VOYEXA AI visual search is temporarily unavailable.');
      }
      setVisualResult({
        summary: data.summary || '',
        primaryQuery: data.primaryQuery || '',
        keywords: data.keywords || [],
        matchedDestinations: data.matchedDestinations || [],
      });
      if (data.primaryQuery) {
        setQuery(data.primaryQuery);
      }
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to analyze uploaded image.');
    } finally {
      setImageLoading(false);
    }
  };

  const trimmedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return null;
    const matchedDestinations = destinations.filter(
      (d) =>
        d.name.toLowerCase().includes(trimmedQuery) ||
        d.country.toLowerCase().includes(trimmedQuery) ||
        d.region.toLowerCase().includes(trimmedQuery) ||
        d.categories.some((c) => c.toLowerCase().includes(trimmedQuery))
    );
    const matchedPlaces = places.filter(
      (p) =>
        p.listingStatus === 'Published' &&
        (p.name.toLowerCase().includes(trimmedQuery) ||
          p.category.toLowerCase().includes(trimmedQuery) ||
          p.description.toLowerCase().includes(trimmedQuery) ||
          p.address.toLowerCase().includes(trimmedQuery))
    );
    const matchedPosts = posts.filter(
      (post) =>
        post.caption.toLowerCase().includes(trimmedQuery) ||
        post.authorName.toLowerCase().includes(trimmedQuery) ||
        post.authorLocation.toLowerCase().includes(trimmedQuery)
    );
    const matchedHealth = healthcareProviders.filter(
      (h) =>
        h.name.toLowerCase().includes(trimmedQuery) ||
        h.providerType.toLowerCase().includes(trimmedQuery) ||
        h.specialties.some((s) => s.toLowerCase().includes(trimmedQuery))
    );
    return {
      destinations: matchedDestinations.slice(0, 4),
      places: matchedPlaces.slice(0, 6),
      posts: matchedPosts.slice(0, 3),
      health: matchedHealth.slice(0, 3),
      total:
        matchedDestinations.length +
        matchedPlaces.length +
        matchedPosts.length +
        matchedHealth.length,
    };
  }, [trimmedQuery, destinations, places, posts, healthcareProviders]);

  const trendingDestinations = useMemo(
    () => destinations.filter((d) => d.trending).slice(0, 6),
    [destinations]
  );

  const savedPlaces = useMemo(
    () => places.filter((p) => savedPlaceIds.includes(p.id)).slice(0, 4),
    [places, savedPlaceIds]
  );

  const nextTrip = trips[0];
  const nextTripDest = destinations.find((d) => d.id === nextTrip?.destinationId);

  return (
    <div className="space-y-12 pb-12">
      {/* Editorial Hero Section */}
      <section className="relative overflow-hidden bg-[#0B1F3B] text-white">
        <img
          src={HERO_IMAGE}
          alt="Sunrise lagoon horizon across the Indian Ocean"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1F3B]/70 via-[#0B1F3B]/60 to-[#0B1F3B]/92" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#00D4FF]">
                {dict.tagline}
              </p>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                <Globe className="h-3.5 w-3.5 text-[#00D4FF]" />
                <select
                  aria-label="Interface language"
                  value={profile.preferredLanguage}
                  onChange={(e) => onChangeLanguage(e.target.value as SupportedLanguage)}
                  className="bg-transparent text-xs font-semibold text-white focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {lang.nativeLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {dict.hero.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {dict.hero.subtitle}
            </p>

            {/* Universal Search Bar (Text + Voice + EXIF-Stripped Visual Search) */}
            <div className="relative mt-8 max-w-2xl">
              <div className="flex items-center rounded-xl bg-white dark:bg-[#112A4D] p-1.5 shadow-lg ring-1 ring-white/20">
                <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    clearVoiceError();
                  }}
                  placeholder={dict.hero.searchPlaceholder}
                  aria-label="Universal VOYEXA search"
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA] placeholder:text-slate-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setVisualResult(null);
                    }}
                    aria-label="Clear search"
                    className="mr-0.5 rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864] hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}

                {/* Voice Search Button */}
                <button
                  type="button"
                  onClick={startListening}
                  aria-pressed={isListening}
                  title={isListening ? 'Listening... Tap to stop' : dict.hero.voiceLabel}
                  aria-label={isListening ? 'Listening... Tap to stop' : dict.hero.voiceLabel}
                  className={`mr-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl transition-all active:scale-95 ${
                    isListening
                      ? 'bg-[#00D4FF]/20 text-[#0B1F3B] ring-2 ring-[#00D4FF] animate-pulse motion-reduce:animate-none dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864] hover:text-[#0B1F3B] dark:hover:text-[#F5F7FA]'
                  }`}
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>

                {/* Visual Image Search Button (Auto EXIF/GPS Stripping) */}
                <label
                  title={dict.hero.imageSearchLabel}
                  className="mr-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-[#183864] hover:text-[#0B1F3B] dark:hover:text-[#F5F7FA]"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleVisualSearchUpload}
                    disabled={imageLoading}
                    aria-label={dict.hero.imageSearchLabel}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    trimmedQuery
                      ? onOpenAiConcierge(`Help me discover travel tips for: ${query}`)
                      : onNavigate('explore')
                  }
                  className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#143058] active:scale-95"
                >
                  <Sparkles className="h-4 w-4 text-[#00D4FF]" />
                  <span className="hidden sm:inline">
                    {trimmedQuery ? dict.hero.askAi : dict.hero.exploreBtn}
                  </span>
                </button>
              </div>

              {/* Voice / Visual Status Disclosures */}
              {(isListening || imageLoading || voiceError || imageError) && (
                <div className="mt-2 rounded-xl border border-[#00D4FF]/30 bg-[#0B1F3B]/90 px-3.5 py-2.5 text-xs text-slate-100 backdrop-blur-md">
                  {isListening && (
                    <span className="inline-flex items-center gap-2 font-semibold text-[#00D4FF]">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D4FF] opacity-75 motion-reduce:animate-none" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00D4FF]" />
                      </span>
                      <span>
                        Listening... Microphone listens locally for your query only and never stores recordings.
                      </span>
                    </span>
                  )}
                  {imageLoading && (
                    <span>
                      {dict.hero.imageAnalyzing} Photo EXIF & GPS metadata stripped before visual matching.
                    </span>
                  )}
                  {voiceError && <span className="text-amber-300">{voiceError}</span>}
                  {imageError && <span className="text-amber-300">{imageError}</span>}
                </div>
              )}

              {/* Visual Search AI Suggestion Card */}
              {visualResult && (
                <div className="mt-2 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4 text-[#0B1F3B] dark:text-[#F5F7FA] shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                        Visual Search · AI Suggestion (EXIF Stripped)
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                        {visualResult.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVisualResult(null)}
                      aria-label="Dismiss visual search summary"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {visualResult.keywords.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {visualResult.keywords.map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => setQuery(kw)}
                          className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-2.5 py-1 text-xs font-medium text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-100 dark:hover:bg-[#183864]"
                        >
                          {kw}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Instant Unified Search Dropdown */}
              {searchResults && (
                <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[420px] overflow-y-auto rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4 text-[#0B1F3B] dark:text-[#F5F7FA] shadow-xl">
                  {searchResults.total === 0 ? (
                    <div className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                      <p>No direct catalog matches for “{query}”.</p>
                      <button
                        type="button"
                        onClick={() => onOpenAiConcierge(`Suggest places and travel advice for ${query}`)}
                        className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] dark:text-[#00D4FF] hover:underline"
                      >
                        <Sparkles className="h-4 w-4" />
                        Ask VOYEXA AI Companion
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {searchResults.destinations.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Destinations
                          </p>
                          <div className="space-y-1">
                            {searchResults.destinations.map((dest) => (
                              <button
                                key={dest.id}
                                type="button"
                                onClick={() => {
                                  setQuery('');
                                  onSelectDestination(dest.id);
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-[#183864]"
                              >
                                <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                  {dest.name}, {dest.country}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {dest.region} · {dest.bestSeason}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {searchResults.places.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Places & Local Services
                          </p>
                          <div className="space-y-1">
                            {searchResults.places.map((place) => (
                              <button
                                key={place.id}
                                type="button"
                                onClick={() => {
                                  setQuery('');
                                  onSelectPlace(place);
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-[#183864]"
                              >
                                <div>
                                  <p className="font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">{place.name}</p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {place.category} · {place.infoSource}
                                  </p>
                                </div>
                                <ArrowRight className="h-4 w-4 text-slate-400" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {searchResults.posts.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Traveller Stories
                          </p>
                          <div className="space-y-1">
                            {searchResults.posts.map((post) => (
                              <button
                                key={post.id}
                                type="button"
                                onClick={() => {
                                  setQuery('');
                                  onNavigate('community');
                                }}
                                className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-[#183864]"
                              >
                                <p className="font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">
                                  {post.authorName} · {post.authorLocation}
                                </p>
                                <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{post.caption}</p>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {searchResults.health.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Healthcare Providers ($0.00 Discovery)
                          </p>
                          {searchResults.health.map((h) => (
                            <button
                              key={h.id}
                              type="button"
                              onClick={() => {
                                setQuery('');
                                onNavigate('health');
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-[#183864]"
                            >
                              <span className="font-medium">{h.name}</span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">{h.providerType}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
              >
                <MapIcon className="h-4 w-4" />
                {dict.hero.openMapCta}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('trips')}
                className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20 active:scale-95"
              >
                <Calendar className="h-4 w-4 text-[#00D4FF]" />
                {dict.hero.planTripCta}
              </button>
              {trips.length > 0 && onOpenTripWrapped && (
                <button
                  type="button"
                  onClick={onOpenTripWrapped}
                  className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#00D4FF]/50 bg-[#0B1F3B]/75 px-5 py-2.5 text-sm font-semibold text-[#F5F7FA] shadow-md backdrop-blur-md transition-all hover:border-[#00D4FF] hover:bg-[#0B1F3B]/90 active:scale-95"
                >
                  <Sparkles className="h-4 w-4 text-[#00D4FF]" />
                  View Your Trip Wrapped
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        {/* Trusted Circle & Safe Arrival System (Mutual Consent · Zero Continuous GPS · 100% Offline) */}
        {familyCircleState &&
          onGenerateFamilyLinkCode &&
          onOpenSafeArrival &&
          onOpenFamilyChat &&
          onOpenFamilySetup && (
            <FamilyCircleCard
              familyState={familyCircleState}
              profileDisplayName={profile.displayName}
              currentUserId={currentUserId ?? profile.id}
              compact
              onGenerateNewLinkCode={onGenerateFamilyLinkCode}
              onOpenSafeArrival={onOpenSafeArrival}
              onOpenFamilyChat={onOpenFamilyChat}
              onOpenFamilySetup={onOpenFamilySetup}
              onRequestTrustedLink={onRequestTrustedLink}
              onRespondToTrustedLink={onRespondToTrustedLink}
              onSwitchPreviewRole={onSwitchFamilyPreviewRole}
            />
          )}

        {/* Stage 4O: "Tell Us Where to Begin" Bespoke Enquiry AI Concierge (First-Time Users) */}
        {trips.length === 0 && (
          <BespokeEnquiryCard
            profile={profile}
            destinations={destinations}
            places={places}
            isOnline={isOnline}
            onSaveAiTrip={onAddAiTripToMyTrips}
            onToast={onToast}
          />
        )}

        {/* Stage 4D: Smart Post-Trip Follow-Up (strictly scoped to user's own trips completed within 30 days) */}
        {recentCompletedTrip && (
          <PostTripFollowUpCard
            match={recentCompletedTrip}
            onViewTripWrapped={onOpenTripWrapped}
            onWriteReview={() => {
              if (onWritePostTripReview) {
                onWritePostTripReview(
                  recentCompletedTrip.trip,
                  recentCompletedTrip.destinationName
                );
              } else {
                onNavigate('community');
              }
            }}
            onDismiss={(tripId) => onDismissPostTrip?.(tripId)}
          />
        )}

        {/* Stage 4H: Local Pulse (Active Trip Estimated Vibe — 100% Offline) */}
        {activeTripPulse && (
          <LocalPulseCard
            pulse={activeTripPulse}
            stealthMode={stealthMode}
            onExploreCommunityDestination={(destId) => {
              if (onOpenCommunityForDestination) {
                onOpenCommunityForDestination(destId);
              } else {
                onNavigate('community');
              }
            }}
          />
        )}

        {/* Stage 4L: Your Weekly Intelligence Report (signed-in users with >= 1 trip, refreshed daily in IndexedDB) */}
        {profile.signedIn && trips.length >= 1 && intelligenceReport && (
          <TravelIntelligenceReportCard
            report={intelligenceReport}
            places={places}
            onOpenTrip={onOpenTrip}
            onSelectPlace={onSelectPlace}
            onOpenMissionsBoard={() => {
              if (onOpenCommunityMissions) {
                onOpenCommunityMissions();
              } else {
                onNavigate('community');
              }
            }}
            onGetAiRecommendations={(prompt) => onOpenAiConcierge(prompt)}
          />
        )}

        {/* Stage 4G: Dynamic Mission Workspace Spotlight (Personalized to User Mission Persona) */}
        <MissionDashboardSpotlight
          missionPersona={profile.missionPersona}
          onAction={(actionId) => {
            if (actionId === 'currency_converter') {
              const el = document.getElementById('voyexa-quick-currency-widget');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
              }
            }
            if (actionId === 'wifi_spots') {
              const el = document.getElementById('voyexa-wifi-spots-widget');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
              return;
            }
            onMissionAction?.(actionId);
          }}
          onChangeMission={() => onChangeMission?.()}
        />

        {/* Stage 3S: Live Trip Countdown & Digital Departure Board */}
        <NextDepartureBoard
          trips={trips}
          destinations={destinations}
          onOpenTrip={onOpenTrip}
          onPlanTrip={() => onNavigate('trips')}
        />

        {/* Continuity & Quick Travel Tools Strip: Active Trip Workspace + Saved Places + Quick Currency Converter */}
        <section className={`grid gap-6 ${profile.signedIn ? 'lg:grid-cols-3' : 'lg:grid-cols-12'}`}>
          {profile.signedIn && (
            <div className="voyexa-royal-hero-card voyexa-spring-hover relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 text-[#F5F7FA]">
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                    {dict.home.activeTripEyebrow} · Boarding Pass
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('trips')}
                    className="voyexa-tap min-h-[36px] rounded-lg px-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-[#00D4FF] active:scale-95"
                  >
                    {dict.home.allTrips} ({trips.length})
                  </button>
                </div>

                {nextTrip ? (
                  <div className="mt-4 space-y-4">
                    <div className="min-w-0">
                      <h2
                        title={nextTrip.name}
                        className="truncate font-display text-2xl font-extrabold tracking-tight text-white"
                      >
                        {nextTrip.name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-sm font-medium text-slate-200">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                        <span className="truncate">
                          {nextTripDest
                            ? `${nextTripDest.name}, ${nextTripDest.country}`
                            : nextTrip.startingLocation}
                        </span>
                      </p>
                    </div>

                    {/* Perforated Boarding-Pass Rail */}
                    <div className="grid grid-cols-2 gap-3 border-t border-dashed border-white/15 pt-4">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                          Schedule
                        </p>
                        <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-[#F5F7FA]">
                          {nextTrip.departureDate}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-slate-300">
                          → {nextTrip.returnDate}
                        </p>
                      </div>
                      <div className="border-l border-white/10 pl-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                          Budget Cap
                        </p>
                        <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#00D4FF]">
                          {nextTrip.currency} {nextTrip.budgetLimit.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-slate-300">{nextTrip.budgetTier}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-sm leading-relaxed text-slate-200">
                    No trips scheduled yet. Create your first offline itinerary boarding pass.
                  </p>
                )}
              </div>

              <div className="relative z-10 mt-6 space-y-2">
                {nextTrip ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenTrip(nextTrip.id)}
                      className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
                    >
                      Open Planner
                      <ArrowRight className="h-4 w-4 text-[#0B1F3B]" />
                    </button>
                    {onOpenTripFreeTime && (
                      <button
                        type="button"
                        onClick={() => onOpenTripFreeTime(nextTrip.id)}
                        className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl border border-[#00D4FF]/40 bg-white/10 px-4 py-2 text-xs font-semibold text-[#F5F7FA] backdrop-blur-md transition-colors hover:bg-white/18 motion-safe:active:scale-95"
                      >
                        <Compass className="h-3.5 w-3.5 text-[#00D4FF]" />
                        Free Time Explorer
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('trips')}
                    className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
                  >
                    Create Trip
                  </button>
                )}
              </div>
            </div>
          )}

          <div
            className={`voyexa-royal-card rounded-2xl p-6 ${
              profile.signedIn ? '' : 'lg:col-span-7'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Saved Places ({savedPlaceIds.length})
              </p>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="voyexa-tap text-sm font-semibold text-[#0284C7] hover:underline active:scale-95 dark:text-[#00D4FF]"
              >
                View on map
              </button>
            </div>
            {savedPlaces.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed text-slate-500 dark:text-slate-300">
                Save attractions, restaurants, or hidden gems while exploring to access them offline.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                {savedPlaces.map((place) => (
                  <li key={place.id} className="py-2">
                    <button
                      type="button"
                      onClick={() => onSelectPlace(place)}
                      className="voyexa-tap flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg px-1.5 text-left text-sm transition-colors hover:bg-slate-50 hover:text-[#0284C7] active:scale-[0.98] dark:hover:bg-[#183864]/60 dark:hover:text-[#00D4FF]"
                    >
                      <span className="min-w-0 flex-1 truncate font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {place.name}
                      </span>
                      <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                        {place.category}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div id="voyexa-quick-currency-widget" className={profile.signedIn ? '' : 'lg:col-span-5'}>
            <QuickCurrencyWidget
              fxRates={fxRates}
              defaultFromCurrency={profile.baseCurrency}
              isOnline={isOnline}
              onRefreshFx={onRefreshFx}
              currencyAlerts={currencyAlerts}
              onSaveCurrencyAlert={onSaveCurrencyAlert}
            />
          </div>
        </section>

        {/* Stage 3F & 3K: Your Travel Footprint Stats Card, Recent Achievements & Latest Journal Memory Widget */}
        <TravelStatsMemoriesSection
          signedIn={profile.signedIn}
          trips={trips}
          destinations={destinations}
          journalEntries={journalEntries}
          achievements={achievements}
          onOpenTripJournal={onOpenTripJournal}
          onNavigateToTrips={() => onNavigate('trips')}
          onOpenAchievements={() => onNavigate('profile')}
        />

        {/* Trending Destinations */}
        <section>
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                {dict.home.curatedEyebrow}
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-3xl">
                {dict.home.trendingTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0B1F3B] hover:text-[#0284C7] active:scale-95 dark:text-[#F5F7FA] dark:hover:text-[#00D4FF]"
            >
              {dict.home.browseAll} ({destinations.length})
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trendingDestinations.map((dest) => (
              <article
                key={dest.id}
                onClick={() => onSelectDestination(dest.id)}
                className="voyexa-royal-card voyexa-spring-hover voyexa-tap group cursor-pointer overflow-hidden rounded-2xl active:scale-[0.98]"
              >
                <DestinationVisual destination={dest} className="h-48 w-full" showCoordinates />
                <div className="p-6">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] group-hover:text-[#0284C7] dark:text-[#F5F7FA] dark:group-hover:text-[#00D4FF]">
                      {dest.name}
                    </h3>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {dest.country}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {dest.region} · Best {dest.bestSeason} · {dest.defaultCurrency}
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {dest.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Latest Traveller Stories */}
        <section>
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                {dict.home.communityEyebrow}
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-3xl">
                {dict.home.recentStoriesTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('community')}
              className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0B1F3B] hover:text-[#0284C7] active:scale-95 dark:text-[#F5F7FA] dark:hover:text-[#00D4FF]"
            >
              {dict.home.openCommunity}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {posts.slice(0, 2).map((post) => (
              <article
                key={post.id}
                onClick={() => onNavigate('community')}
                className="voyexa-royal-card voyexa-tap flex cursor-pointer flex-col overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:flex-row"
              >
                {post.photos[0] && (
                  <img
                    src={post.photos[0]}
                    alt={post.authorLocation}
                    referrerPolicy="no-referrer"
                    className="h-48 w-full object-cover sm:h-auto sm:w-44 sm:shrink-0"
                  />
                )}
                <div className="flex min-w-0 flex-1 flex-col justify-between p-6">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {post.authorName}
                      </span>{' '}
                      {post.authorHandle} · {post.authorLocation}
                      {post.isHiddenGem ? ' · Hidden Gem' : ''}
                    </p>
                    <p className="mt-2.5 line-clamp-3 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {post.caption}
                    </p>
                  </div>
                  <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {post.likes} likes · {post.comments.length} comments
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Permanent VOYEXA Platform Principles Strip */}
        <section className="voyexa-royal-card rounded-2xl p-6 sm:p-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex gap-3.5">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <div>
                <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  A travel community safe for families
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Connecting with fellow travellers is always free. Shared photos automatically strip
                  GPS data, and built-in family safeguards keep younger travellers protected.
                </p>
              </div>
            </div>
            <div className="flex gap-3.5">
              <HeartPulse className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <div>
                <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  $0.00 core care. Always.
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Find independently verified clinics and request visits with zero VOYEXA fees, zero
                  medical-record storage, and honest local emergency status everywhere you go.
                </p>
              </div>
            </div>
            <div className="flex gap-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <div>
                <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  Ready offline, wherever you roam
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Your plans, multi-currency budgets, encrypted vault notes, and saved map areas
                  stay right in your pocket even when roaming signal disappears.
                </p>
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-[#1E3A63] dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Bookmark className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Information sources (`Editorial`, `Community`, `Partner-provided`, `Verified`, `AI Suggestion`) are always shown explicitly.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('health')}
              className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-[#0B1F3B] hover:text-[#0284C7] active:scale-95 dark:text-[#F5F7FA] dark:hover:text-[#00D4FF]"
            >
              <MapPin className="h-3.5 w-3.5" />
              View Health & Emergency Hub
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
