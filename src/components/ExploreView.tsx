import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CalendarPlus,
  Clock,
  CloudSun,
  Compass,
  ConciergeBell,
  Crown,
  ExternalLink,
  Globe2,
  Info,
  Landmark,
  Leaf,
  Map as MapIcon,
  MapPin,
  Mic,
  MicOff,
  Plus,
  Search,
  Sparkles,
  Star,
  Ticket,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import {
  destinationMatchesMood,
  EXPLORE_MOODS,
  filterPlacesByMood,
  getMoodsForPlace,
  MOOD_SUBTITLES,
} from '../data/bespokeDossiers';
import { getOfflineCulturalGuide, speakLocalPhrase } from '../lib/culturalConcierge';
import {
  buildHeritageThenAndNowPrompt,
  formatHeritageScoreLabel,
  HERITAGE_NON_FABRICATION_NOTICE,
} from '../lib/historicalHeritage';
import { getDictionary } from '../lib/i18n';
import {
  filterAndSortPlacesForTravelStyle,
  isPremiumPlace,
  LUXURY_MODE_TOAST,
  rankDestinationsForTravelStyle,
} from '../lib/luxuryMode';
import { isPartnerBookablePlace } from '../lib/commercialHub';
import { isReservableServiceProvider } from '../lib/sandboxReservations';
import {
  CommunityPost,
  Destination,
  DestinationCategory,
  ExploreMood,
  MissionPersonaId,
  NomadCheckInRecord,
  NomadSpot,
  Place,
  PlaceCategory,
  RegionName,
  SavedCultureCheatSheet,
  SupportedLanguage,
  TravelStyleMode,
  Trip,
  WeatherSnapshot,
} from '../types/voyexa';
import { BespokeDossierView } from './BespokeDossierView';
import { CultureCoachModal } from './CultureCoachModal';
import { DestinationVisual } from './DestinationVisual';
import { EditorialCollectionsSection } from './EditorialCollectionsSection';
import { NomadHubExploreCard } from './NomadHubExploreCard';
import { PartnerHotelSearchPanel } from './PartnerHotelSearchPanel';
import { WeatherSkeleton } from './SkeletonLoader';
import { VibeQuizModal } from './VibeQuizModal';

interface ExploreViewProps {
  destinations: Destination[];
  places: Place[];
  posts: CommunityPost[];
  trips: Trip[];
  savedPlaceIds: string[];
  selectedDestinationId: string | null;
  selectedPlace: Place | null;
  weatherCache: Record<string, WeatherSnapshot>;
  isOnline: boolean;
  preferredLanguage: SupportedLanguage;
  travelStyleMode?: TravelStyleMode;
  onChangeTravelStyleMode?: (mode: TravelStyleMode) => void;
  onSelectDestination: (id: string | null) => void;
  onSelectPlace: (place: Place | null) => void;
  onToggleSavePlace: (placeId: string) => void;
  onAddPlaceToTrip: (place: Place, tripId: string, dayNumber: number) => void;
  onViewDestinationOnMap: (destinationId: string) => void;
  onShowHeritageOnMap?: (destinationId: string) => void;
  onPlanTripForDestination: (destinationId: string) => void;
  onWeatherFetched: (snapshot: WeatherSnapshot) => void;
  onOpenCulturalConcierge?: (destination: Destination, prefill?: string) => void;
  onAskHeritageAi?: (prompt: string) => void;
  onGenerateCollectionTrip?: (prompt: string) => void;
  onOpenSandboxReservation?: (place: Place) => void;
  onOpenPartnerBooking?: (place: Place) => void;
  missionPersona?: MissionPersonaId;
  nomadCheckIns?: Record<string, NomadCheckInRecord>;
  onToggleNomadCheckIn?: (spot: NomadSpot) => void;
  onOpenNomadHubOnMap?: (destinationId?: string) => void;
  cultureCheatSheets?: SavedCultureCheatSheet[];
  onSaveCultureCheatSheet?: (sheet: SavedCultureCheatSheet) => void;
  onToast?: (message: string) => void;
}

const REGIONS: Array<'All' | RegionName> = ['All', 'Asia', 'Europe', 'Africa', 'Americas', 'Oceania'];
const CATEGORIES: Array<'All' | DestinationCategory> = [
  'All',
  'Beaches & Islands',
  'Mountains & Nature',
  'History & Culture',
  'Food',
  'Adventure',
  'Family',
];

const PLACE_GROUPS: Array<{ title: string; categories: PlaceCategory[] }> = [
  { title: 'Attractions & Landmarks', categories: ['Attraction'] },
  { title: 'Hidden Local Gems', categories: ['Hidden Gem'] },
  { title: 'Dining & Local Food Delivery', categories: ['Restaurant', 'Food Delivery'] },
  { title: 'Stays & Accommodation', categories: ['Hotel'] },
  { title: 'Flights, Trains & Transport', categories: ['Flight', 'Train', 'Transport'] },
  { title: 'Theatre, Local Guides & Gear', categories: ['Theatre', 'Local Guide', 'Gear Rental'] },
];

function describeWeatherCode(code: number | null): string {
  if (code === null) return 'Weather unavailable';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Fog or mist';
  if (code <= 67) return 'Rain showers';
  if (code <= 77) return 'Snowfall';
  if (code <= 82) return 'Heavy showers';
  return 'Thunderstorm conditions';
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  destinations,
  places,
  posts,
  trips,
  savedPlaceIds,
  selectedDestinationId,
  selectedPlace,
  weatherCache,
  isOnline,
  preferredLanguage,
  travelStyleMode = 'standard',
  onChangeTravelStyleMode,
  onSelectDestination,
  onSelectPlace,
  onToggleSavePlace,
  onAddPlaceToTrip,
  onViewDestinationOnMap,
  onShowHeritageOnMap,
  onPlanTripForDestination,
  onWeatherFetched,
  onOpenCulturalConcierge,
  onAskHeritageAi,
  onGenerateCollectionTrip,
  onOpenSandboxReservation,
  onOpenPartnerBooking,
  missionPersona = 'vacationer',
  nomadCheckIns = {},
  onToggleNomadCheckIn,
  onOpenNomadHubOnMap,
  cultureCheatSheets = [],
  onSaveCultureCheatSheet,
  onToast,
}) => {
  const dict = getDictionary(preferredLanguage);
  const isLuxuryMode = travelStyleMode === 'luxury';
  const [regionFilter, setRegionFilter] = useState<'All' | RegionName>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | DestinationCategory>('All');
  const [moodFilter, setMoodFilter] = useState<'All' | ExploreMood>('All');
  const [sortBy, setSortBy] = useState<'trending' | 'saved' | 'alpha'>('trending');
  const [searchText, setSearchText] = useState('');
  const [luxuryOnlyPlaces, setLuxuryOnlyPlaces] = useState(false);
  const { isListening, startListening } = useVoiceSearch(preferredLanguage, (text) =>
    setSearchText(text)
  );
  const [detailTab, setDetailTab] = useState<'dossier' | 'places' | 'heritage' | 'culture' | 'stories'>('dossier');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [speakingPhrase, setSpeakingPhrase] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [cultureCoachOpen, setCultureCoachOpen] = useState(false);

  // Add to trip modal state
  const [tripPickerPlace, setTripPickerPlace] = useState<Place | null>(null);
  const [targetTripId, setTargetTripId] = useState<string>(trips[0]?.id ?? '');
  const [targetDayNumber, setTargetDayNumber] = useState<number>(1);

  // Find Your Vibe offline travel quiz state
  const [vibeQuizOpen, setVibeQuizOpen] = useState<boolean>(false);
  const [vibeMatchIds, setVibeMatchIds] = useState<string[] | null>(null);
  const [vibeMatchLabel, setVibeMatchLabel] = useState<string>('');

  const handleSelectTravelStyle = (nextMode: TravelStyleMode) => {
    if (nextMode === travelStyleMode) return;
    if (nextMode === 'standard') {
      setLuxuryOnlyPlaces(false);
    }
    onChangeTravelStyleMode?.(nextMode);
    if (nextMode === 'luxury') {
      onToast?.(LUXURY_MODE_TOAST);
    } else {
      onToast?.('Switched to Standard Explore view.');
    }
  };

  const selectedDestination = useMemo(
    () => destinations.find((d) => d.id === selectedDestinationId) ?? null,
    [destinations, selectedDestinationId]
  );

  useEffect(() => {
    if (!targetTripId && trips[0]) {
      setTargetTripId(trips[0].id);
    }
  }, [trips, targetTripId]);

  // Fetch live Open-Meteo weather when opening a destination detail page
  useEffect(() => {
    if (!selectedDestination || !isOnline) return;
    let active = true;
    const cached = weatherCache[selectedDestination.id];
    const ageMs = cached ? Date.now() - new Date(cached.fetchedAt).getTime() : Infinity;
    if (ageMs < 1000 * 60 * 20) return; // Fresh within 20 min

    const fetchWeather = async () => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const res = await fetch(
          `/api/weather?lat=${selectedDestination.latitude}&lon=${selectedDestination.longitude}`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Weather feed unavailable');
        if (active) {
          onWeatherFetched({
            destinationId: selectedDestination.id,
            temperatureC: data.temperatureC,
            weatherCode: data.weatherCode,
            windKmh: data.windKmh,
            source: data.source || 'Open-Meteo',
            fetchedAt: data.fetchedAt || new Date().toISOString(),
            daily: data.daily ?? null,
          });
        }
      } catch (err) {
        if (active) {
          setWeatherError(err instanceof Error ? err.message : 'Unable to reach weather service.');
        }
      } finally {
        if (active) setWeatherLoading(false);
      }
    };

    fetchWeather();
    return () => {
      active = false;
    };
  }, [selectedDestination, isOnline, weatherCache, onWeatherFetched]);

  const filteredDestinations = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = destinations.filter((dest) => {
      if (vibeMatchIds && !vibeMatchIds.includes(dest.id)) return false;
      if (regionFilter !== 'All' && dest.region !== regionFilter) return false;
      if (categoryFilter !== 'All' && !dest.categories.includes(categoryFilter)) return false;
      if (moodFilter !== 'All' && !destinationMatchesMood(dest.id, places, moodFilter)) return false;
      if (
        q &&
        !dest.name.toLowerCase().includes(q) &&
        !dest.country.toLowerCase().includes(q) &&
        !dest.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'saved') {
      return [...list].sort((a, b) => b.savedCount - a.savedCount);
    }
    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => Number(b.trending) - Number(a.trending) || b.savedCount - a.savedCount);
  }, [destinations, places, vibeMatchIds, regionFilter, categoryFilter, moodFilter, sortBy, searchText]);

  const rankedDestinationEntries = useMemo(
    () => rankDestinationsForTravelStyle(filteredDestinations, places, travelStyleMode),
    [filteredDestinations, places, travelStyleMode]
  );

  const moodMatchedPlaces = useMemo(() => {
    if (moodFilter === 'All') return [];
    const allowedDestIds = new Set(filteredDestinations.map((d) => d.id));
    const published = places.filter(
      (p) => p.listingStatus === 'Published' && allowedDestIds.has(p.destinationId)
    );
    const moodFiltered = filterPlacesByMood(published, moodFilter);
    return filterAndSortPlacesForTravelStyle(moodFiltered, travelStyleMode, false);
  }, [places, filteredDestinations, moodFilter, travelStyleMode]);

  const allPublishedDestinationPlaces = useMemo(() => {
    if (!selectedDestination) return [];
    return places.filter(
      (p) => p.destinationId === selectedDestination.id && p.listingStatus === 'Published'
    );
  }, [places, selectedDestination]);

  const destinationPlaces = useMemo(() => {
    if (!selectedDestination) return [];
    const moodFiltered = filterPlacesByMood(allPublishedDestinationPlaces, moodFilter);
    return filterAndSortPlacesForTravelStyle(
      moodFiltered,
      travelStyleMode,
      isLuxuryMode && luxuryOnlyPlaces
    );
  }, [
    allPublishedDestinationPlaces,
    selectedDestination,
    moodFilter,
    travelStyleMode,
    isLuxuryMode,
    luxuryOnlyPlaces,
  ]);

  const orderedPlaceGroups = useMemo(() => {
    if (!isLuxuryMode) return PLACE_GROUPS;
    return [
      PLACE_GROUPS[3], // Stays & Accommodation
      PLACE_GROUPS[2], // Dining & Local Food Delivery
      PLACE_GROUPS[4], // Local Guides, Gear Rentals & Transport
      PLACE_GROUPS[0], // Attractions & Landmarks
      PLACE_GROUPS[1], // Hidden Local Gems
    ];
  }, [isLuxuryMode]);

  const destinationStories = useMemo(() => {
    if (!selectedDestination) return [];
    return posts.filter((post) => post.destinationId === selectedDestination.id);
  }, [posts, selectedDestination]);

  const handleConfirmAddToTrip = () => {
    if (!tripPickerPlace || !targetTripId) return;
    onAddPlaceToTrip(tripPickerPlace, targetTripId, targetDayNumber);
    setTripPickerPlace(null);
  };

  const renderTravelStyleToggle = () => (
    <div
      role="group"
      aria-label="Travel Style"
      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/90 p-1 shadow-sm backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/90"
    >
      <span className="hidden pl-2.5 pr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:inline">
        Travel Style
      </span>
      <button
        type="button"
        onClick={() => handleSelectTravelStyle('standard')}
        aria-pressed={!isLuxuryMode}
        className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
          !isLuxuryMode
            ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#183864]'
        }`}
      >
        Standard
      </button>
      <button
        type="button"
        onClick={() => handleSelectTravelStyle('luxury')}
        aria-pressed={isLuxuryMode}
        className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
          isLuxuryMode
            ? 'border border-amber-400/60 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-[#0B1F3B] shadow-sm'
            : 'text-slate-600 hover:bg-amber-50 hover:text-amber-800 dark:text-slate-300 dark:hover:bg-amber-950/30 dark:hover:text-amber-300'
        }`}
      >
        <Crown className="h-3.5 w-3.5" />
        Luxury
      </button>
    </div>
  );

  // Destination Detail Screen
  if (selectedDestination) {
    const weather = weatherCache[selectedDestination.id];
    return (
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectDestination(null)}
            className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-600 transition-colors hover:text-[#0B1F3B] active:scale-95 dark:text-slate-300 dark:hover:text-[#F5F7FA]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Explore Destinations
          </button>
          {renderTravelStyleToggle()}
        </div>

        {/* Destination Hero Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D]">
          <div className="relative h-64 sm:h-80">
            <DestinationVisual destination={selectedDestination} className="h-full w-full" scrim />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                {selectedDestination.region} · {selectedDestination.country}
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                {selectedDestination.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-100 sm:text-base">
                {selectedDestination.summary}
              </p>
            </div>
          </div>

          {/* Metadata & Live Weather Bar */}
          <div className="grid gap-4 border-t border-slate-200 dark:border-[#1E3A63] p-6 md:grid-cols-12 md:items-center">
            <div className="space-y-1 md:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Destination Snapshot
              </p>
              <p className="text-sm text-[#0B1F3B] dark:text-[#F5F7FA]">
                Best season: <span className="font-semibold">{selectedDestination.bestSeason}</span> ·
                Local currency: <span className="font-mono font-semibold">{selectedDestination.defaultCurrency}</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Categories: {selectedDestination.categories.join(' · ')}
              </p>
              {selectedDestination.ecoScore && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-emerald-700 dark:text-emerald-400">
                  <span
                    className="inline-flex items-center gap-0.5"
                    aria-label={`Eco-Score ${selectedDestination.ecoScore} out of 5`}
                  >
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Leaf
                        key={idx}
                        className={`h-3.5 w-3.5 ${
                          idx < (selectedDestination.ecoScore ?? 0)
                            ? 'fill-emerald-500 text-emerald-600 dark:fill-emerald-400 dark:text-emerald-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </span>
                  <span className="font-semibold">
                    Eco-Score {selectedDestination.ecoScore}/5
                  </span>
                  {selectedDestination.ecoTransitNote && (
                    <span className="text-slate-500 dark:text-slate-400">
                      · {selectedDestination.ecoTransitNote}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 md:col-span-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  <CloudSun className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Current Weather
                </span>
                {weatherLoading && (
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                    Updating
                  </span>
                )}
              </div>
              {weatherLoading ? (
                <WeatherSkeleton />
              ) : weather && weather.temperatureC !== null ? (
                <div className="mt-1.5">
                  <p className="font-mono text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {Math.round(weather.temperatureC)}°C{' '}
                    <span className="font-sans text-xs font-medium text-slate-600 dark:text-slate-300">
                      {describeWeatherCode(weather.weatherCode)}
                    </span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Wind className="h-3 w-3" /> {weather.windKmh ?? 0} km/h
                    </span>
                    <span>· {weather.source}</span>
                    <span>· {new Date(weather.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </p>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {weatherError || (!isOnline ? 'Offline — connect to fetch live weather.' : 'Live Open-Meteo conditions unavailable.')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 md:col-span-3 md:justify-end">
              {onOpenCulturalConcierge && (
                <button
                  type="button"
                  onClick={() => onOpenCulturalConcierge(selectedDestination)}
                  className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-3.5 py-2 text-sm font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/20 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                >
                  <Globe2 className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Cultural Concierge
                </button>
              )}
              <button
                type="button"
                onClick={() => onViewDestinationOnMap(selectedDestination.id)}
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3.5 py-2 text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] transition-all hover:bg-slate-50 dark:hover:bg-[#183864] active:scale-95"
              >
                <MapIcon className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                View on Map
              </button>
              <button
                type="button"
                onClick={() => onPlanTripForDestination(selectedDestination.id)}
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
              >
                <CalendarPlus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                Plan a Trip Here
              </button>
            </div>
          </div>
        </div>

        {/* Honest Transit Advisory Notice (No Fabricated Live Feeds) */}
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4 text-sm text-slate-600 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
          <p>
            <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">Transit & Availability Honesty:</span> Live municipal
            transit GTFS-RT alert feeds and live booking inventories are not connected in this Foundation build.
            Always verify train schedules, admission hours, and rates directly through each official provider link below.
          </p>
        </div>

        {/* Sub-Tabs: Bespoke Dossier, Overview & Places, Heritage, Culture Coach, Stories */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-[#1E3A63]">
          <button
            type="button"
            onClick={() => setDetailTab('dossier')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors active:scale-95 ${
              detailTab === 'dossier'
                ? 'border-[#00D4FF] text-[#0B1F3B] dark:border-[#00D4FF] dark:text-[#00D4FF]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0B1F3B] dark:hover:text-[#F5F7FA]'
            }`}
          >
            <BookOpen className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Dossier
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('places')}
            className={`min-h-[44px] border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors active:scale-95 ${
              detailTab === 'places'
                ? 'border-[#0B1F3B] text-[#0B1F3B] dark:border-[#00D4FF] dark:text-[#F5F7FA]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0B1F3B] dark:hover:text-[#F5F7FA]'
            }`}
          >
            Overview &amp; Places (<span className="tabular-nums">{destinationPlaces.length}</span>)
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('heritage')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors active:scale-95 ${
              detailTab === 'heritage'
                ? 'border-amber-500 text-amber-800 dark:border-amber-400 dark:text-amber-300'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-amber-800 dark:hover:text-amber-300'
            }`}
          >
            <Landmark className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Heritage
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('culture')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors active:scale-95 ${
              detailTab === 'culture'
                ? 'border-[#0284C7] text-[#0B1F3B] dark:border-[#00D4FF] dark:text-[#00D4FF]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0B1F3B] dark:hover:text-[#F5F7FA]'
            }`}
          >
            <Globe2 className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Culture Coach
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('stories')}
            className={`min-h-[44px] border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors active:scale-95 ${
              detailTab === 'stories'
                ? 'border-[#0B1F3B] text-[#0B1F3B] dark:border-[#00D4FF] dark:text-[#F5F7FA]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0B1F3B] dark:hover:text-[#F5F7FA]'
            }`}
          >
            Traveller Stories (<span className="tabular-nums">{destinationStories.length}</span>)
          </button>
        </div>

        {detailTab === 'dossier' ? (
          <BespokeDossierView
            destination={selectedDestination}
            destinationPlaces={allPublishedDestinationPlaces}
            isOnline={isOnline}
            onSelectPlace={(place) => onSelectPlace(place)}
            onExploreMoodInPlaces={(mood) => {
              setMoodFilter(mood);
              setDetailTab('places');
            }}
            onPlanTrip={() => onPlanTripForDestination(selectedDestination.id)}
            onToast={onToast}
          />
        ) : detailTab === 'culture' ? (
          <div className="space-y-6">
            {/* Royal Cultural Concierge & Offline Phrasebook Card ($0.00 Web Speech API) */}
            {(() => {
              const guide = getOfflineCulturalGuide(selectedDestination.id);
              return (
                <section className="rounded-2xl border border-white/60 bg-white/85 p-5 shadow-md shadow-[#0B1F3B]/5 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/85">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] dark:bg-[#00D4FF]/15">
                        <Globe2 className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                          Cultural Concierge · {guide.languageLabel} · $0 Offline Audio
                        </p>
                        <h2 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          Local Etiquette &amp; Essential Phrases for {selectedDestination.name}
                        </h2>
                      </div>
                    </div>
                    {onOpenCulturalConcierge && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCulturalConcierge(
                            selectedDestination,
                            `Share essential cultural etiquette, tipping customs, and 4 polite local phrases for ${selectedDestination.name}.`
                          )
                        }
                        className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-bold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
                      >
                        <Globe2 className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                        Ask Cultural Concierge
                      </button>
                    )}
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
                      <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#00D4FF]">
                        Tipping &amp; Respectful Customs
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {guide.tippingNote}
                      </p>
                      <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {guide.etiquetteTips.slice(0, 2).map((tip) => (
                          <li key={tip} className="flex items-start gap-1.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00D4FF]" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        Tap a phrase to hear pronunciation
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {guide.phrases.map((item) => {
                          const isSpeaking = speakingPhrase === item.phrase;
                          return (
                            <button
                              key={item.phrase}
                              type="button"
                              onClick={() => {
                                setSpeechNotice(null);
                                const res = speakLocalPhrase(item.phrase, item.lang);
                                if (!res.ok) {
                                  setSpeechNotice(
                                    res.error || 'Voice pronunciation is unavailable in this browser.'
                                  );
                                  return;
                                }
                                setSpeakingPhrase(item.phrase);
                                window.setTimeout(() => {
                                  setSpeakingPhrase((curr) => (curr === item.phrase ? null : curr));
                                }, 1800);
                              }}
                              aria-label={`Speak phrase ${item.phrase}`}
                              className={`inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all active:scale-95 ${
                                isSpeaking
                                  ? 'border-[#00D4FF] bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                                  : 'border-slate-200/90 bg-white text-[#0B1F3B] hover:border-[#00D4FF] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]'
                              }`}
                            >
                              <Volume2
                                className={`h-4 w-4 shrink-0 ${
                                  isSpeaking
                                    ? 'text-[#00D4FF] dark:text-[#0B1F3B]'
                                    : 'text-[#0284C7] dark:text-[#00D4FF]'
                                }`}
                              />
                              <span className="min-w-0 flex-1 leading-tight">
                                <span className="block truncate text-xs font-bold">{item.phrase}</span>
                                <span
                                  className={`block truncate text-[10px] ${
                                    isSpeaking
                                      ? 'text-slate-200 dark:text-[#0B1F3B]/80'
                                      : 'text-slate-500 dark:text-slate-300'
                                  }`}
                                >
                                  {item.meaning}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {speechNotice && (
                        <p className="mt-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                          {speechNotice}
                        </p>
                      )}
                    </div>
                  </div>
                </section>
              );
            })()}

            {/* Stage 4K: AI Culture Coach Card */}
            {(() => {
              const isSavedInVault = cultureCheatSheets.some(
                (s) => s.destinationId === selectedDestination.id
              );
              return (
                <section className="voyexa-royal-card rounded-2xl border border-[#00D4FF]/30 bg-white/85 p-5 shadow-sm backdrop-blur-md dark:border-[#00D4FF]/25 dark:bg-[#112A4D]/85">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-sm dark:bg-[#00D4FF]/15">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            Culture Coach
                          </h2>
                          <span className="rounded-md bg-[#00D4FF]/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                            AI Suggestion
                          </span>
                          {isSavedInVault && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              <BookmarkCheck className="h-3 w-3" />
                              Saved in Trip Vault
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          Generate a concise cultural cheat sheet for {selectedDestination.name}{' '}
                          covering Greetings &amp; Etiquette, Tipping Rules, Do&apos;s &amp;
                          Don&apos;ts, and tap-to-pronounce Local Phrases, then save it offline to
                          your Trip Vault.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCultureCoachOpen(true)}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#14305A] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                    >
                      <Globe2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                      {isSavedInVault ? 'Open Culture Coach' : 'Generate Cultural Cheat Sheet'}
                    </button>
                  </div>
                </section>
              );
            })()}
          </div>
        ) : detailTab === 'places' ? (
          <div className="space-y-8">
            {/* Curated by Mood Filter Strip for Destination Places */}
            <div className="voyexa-royal-card rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-2 text-xs font-semibold text-slate-400">Curated by Mood</span>
                {(['All', ...EXPLORE_MOODS] as const).map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => setMoodFilter(mood)}
                    className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                      moodFilter === mood
                        ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#183864]'
                    }`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
              {moodFilter !== 'All' && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Showing places curated for <strong className="text-[#0B1F3B] dark:text-[#00D4FF]">{moodFilter}</strong> — {MOOD_SUBTITLES[moodFilter]}.
                </p>
              )}
            </div>

            {isLuxuryMode && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-50/90 via-white to-yellow-50/70 px-5 py-3.5 shadow-sm dark:border-amber-400/40 dark:from-amber-950/35 dark:via-[#112A4D] dark:to-amber-900/20">
                <div className="flex items-center gap-2.5 text-xs text-amber-950 dark:text-amber-100">
                  <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    <strong className="font-bold">Luxury Mode Active:</strong> Highlighting curated
                    premium stays, fine dining, and exclusive guides. Editorial filter only · 0%
                    commission · not sponsored.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLuxuryOnlyPlaces((prev) => !prev)}
                  className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                    luxuryOnlyPlaces
                      ? 'border-amber-500 bg-amber-500 text-[#0B1F3B]'
                      : 'border-amber-400/50 bg-white/80 text-amber-900 hover:bg-amber-100/60 dark:bg-[#0B1F3B]/70 dark:text-amber-200 dark:hover:bg-amber-900/30'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {luxuryOnlyPlaces ? 'Showing Premium Only' : 'Filter: Premium Only'}
                </button>
              </div>
            )}

            {destinationPlaces.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-[#1E3A63] dark:bg-[#112A4D]">
                <p className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  No places match this mood filter in {selectedDestination.name}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMoodFilter('All');
                    setLuxuryOnlyPlaces(false);
                  }}
                  className="mt-3 min-h-[44px] rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
                >
                  Show All Places
                </button>
              </div>
            )}

            {orderedPlaceGroups.map((group) => {
              const items = destinationPlaces.filter((p) => group.categories.includes(p.category));
              if (items.length === 0) return null;
              return (
                <section key={group.title}>
                  <h2 className="font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{group.title}</h2>
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    {items.map((place) => {
                      const isSaved = savedPlaceIds.includes(place.id);
                      const isPremium = isPremiumPlace(place);
                      const highlightLuxury = isLuxuryMode && isPremium;
                      return (
                        <div
                          key={place.id}
                          className={`flex flex-col justify-between rounded-2xl p-6 transition-all ${
                            highlightLuxury
                              ? 'border border-amber-400/60 bg-gradient-to-br from-amber-50/80 via-white to-amber-50/40 shadow-md dark:border-amber-400/45 dark:from-amber-950/30 dark:via-[#112A4D] dark:to-amber-900/20'
                              : 'voyexa-royal-card'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onSelectPlace(place)}
                                    className="text-left font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA] hover:text-[#0284C7] dark:hover:text-[#00D4FF]"
                                  >
                                    {place.name}
                                  </button>
                                  {highlightLuxury && (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-gradient-to-r from-amber-100 via-amber-50 to-yellow-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:border-amber-400/40 dark:from-amber-500/25 dark:via-amber-400/15 dark:to-yellow-500/20 dark:text-amber-200">
                                      <Crown className="h-3 w-3" />
                                      Premium
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {place.category} · Source: {place.infoSource}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onToggleSavePlace(place.id)}
                                aria-label={isSaved ? 'Remove from saved places' : 'Save place'}
                                className={`voyexa-tap inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-2 transition-colors ${
                                  isSaved
                                    ? 'bg-[#0B1F3B] text-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864] hover:text-[#0B1F3B] dark:hover:text-[#F5F7FA]'
                                }`}
                              >
                                <span key={isSaved ? 'saved' : 'unsaved'} className={isSaved ? 'voyexa-pop inline-flex' : 'inline-flex'}>
                                  {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                                </span>
                              </button>
                            </div>
                            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {place.description}
                            </p>
                            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              {place.openingHours} · {place.address}
                            </p>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-[#1E3A63] pt-3">
                            <a
                              href={place.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF] hover:underline"
                            >
                              Official Website
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onSelectPlace(place)}
                                className="min-h-[44px] rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all hover:bg-slate-50 dark:hover:bg-[#183864] active:scale-95"
                              >
                                Details
                              </button>
                              {isPartnerBookablePlace(place) && onOpenPartnerBooking && (
                                <button
                                  type="button"
                                  onClick={() => onOpenPartnerBooking(place)}
                                  title="Book via VOYEXA Partner (Revenue Simulation · $0.00 Charged)"
                                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 py-1.5 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
                                >
                                  <Ticket className="h-3.5 w-3.5" />
                                  Book Now
                                </button>
                              )}
                              {isReservableServiceProvider(place) && onOpenSandboxReservation && (
                                <button
                                  type="button"
                                  onClick={() => onOpenSandboxReservation(place)}
                                  title="Sandbox Reservation Request (DEC-17 · 0% Commission)"
                                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                                >
                                  <ConciergeBell className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                                  Request Reservation
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setTripPickerPlace(place)}
                                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#0B1F3B] px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95"
                              >
                                <Plus className="h-3.5 w-3.5 text-[#00D4FF]" />
                                Add to Trip
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : detailTab === 'heritage' ? (
          <div className="space-y-6">
            {selectedDestination.heritageSnapshot ? (
              <>
                <section className="rounded-2xl border border-amber-400/55 bg-gradient-to-br from-amber-50/85 via-white to-amber-50/35 p-6 shadow-md backdrop-blur-md dark:border-amber-400/40 dark:from-amber-950/30 dark:via-[#112A4D] dark:to-amber-900/20 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300">
                        <BookOpen className="h-3.5 w-3.5" />
                        Historical Heritage Layer · Curated Offline Archive
                      </p>
                      <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {selectedDestination.heritageSnapshot.era}
                      </h2>
                    </div>

                    <div
                      aria-label={`Heritage Score ${selectedDestination.heritageSnapshot.heritageScore} out of 5 stars`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-100 via-amber-50 to-yellow-100 px-3.5 py-2 text-xs font-bold text-amber-950 shadow-sm dark:border-amber-400/40 dark:from-amber-500/25 dark:via-amber-400/15 dark:to-yellow-500/20 dark:text-amber-200"
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < (selectedDestination.heritageSnapshot?.heritageScore ?? 0)
                                ? 'fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        ))}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatHeritageScoreLabel(selectedDestination.heritageSnapshot.heritageScore)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200 sm:text-base">
                    {selectedDestination.heritageSnapshot.context}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onShowHeritageOnMap
                          ? onShowHeritageOnMap(selectedDestination.id)
                          : onViewDestinationOnMap(selectedDestination.id)
                      }
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-amber-500/60 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 px-5 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:brightness-105 active:scale-95"
                    >
                      <MapIcon className="h-4 w-4" />
                      Show on Map
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const prompt = buildHeritageThenAndNowPrompt(selectedDestination);
                        if (onAskHeritageAi) {
                          onAskHeritageAi(prompt);
                        } else if (onOpenCulturalConcierge) {
                          onOpenCulturalConcierge(selectedDestination, prompt);
                        }
                      }}
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                    >
                      <Sparkles className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                      Ask VOYEXA AI: What did this place look like 500 years ago?
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                    Historical Snapshot is curated locally ($0.00 offline). {HERITAGE_NON_FABRICATION_NOTICE}
                  </p>
                </section>

                {/* Vertical Historical Timeline */}
                <section className="voyexa-royal-card rounded-2xl p-6">
                  <h3 className="font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Chronological Eras of {selectedDestination.name}
                  </h3>
                  <ol className="relative mt-5 space-y-4 pl-7">
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3 left-[11px] top-3 w-0.5 rounded-full bg-gradient-to-b from-amber-500 via-amber-400/80 to-[#00D4FF]"
                    />
                    {selectedDestination.heritageSnapshot.timeline.map((step, index) => (
                      <li
                        key={`${step.era}-${index}`}
                        className="relative rounded-xl border border-slate-200/85 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[25px] top-4 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-amber-400 to-amber-600 font-mono text-[10px] font-bold text-[#0B1F3B] shadow-sm dark:border-[#112A4D]"
                        >
                          {index + 1}
                        </span>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {step.era}
                          </h4>
                          <span className="font-mono text-xs font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                            {step.period}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {step.summary}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-400">
                Historical heritage notes for {selectedDestination.name} are not yet available.
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {destinationStories.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No traveller stories tagged to {selectedDestination.name} yet. Share yours in the Community tab.
              </div>
            ) : (
              destinationStories.map((post) => (
                <article key={post.id} className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">{post.authorName}</span> {post.authorHandle} ·{' '}
                    {new Date(post.createdAt).toLocaleDateString()}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{post.caption}</p>
                </article>
              ))
            )}
          </div>
        )}

        {/* Place Detail Modal */}
        {selectedPlace && (
          <PlaceDetailModal
            place={selectedPlace}
            isSaved={savedPlaceIds.includes(selectedPlace.id)}
            isLuxuryMode={isLuxuryMode}
            onClose={() => onSelectPlace(null)}
            onToggleSave={() => onToggleSavePlace(selectedPlace.id)}
            onAddToTrip={() => {
              const p = selectedPlace;
              onSelectPlace(null);
              setTripPickerPlace(p);
            }}
            onBookPartner={
              isPartnerBookablePlace(selectedPlace) && onOpenPartnerBooking
                ? () => {
                    const p = selectedPlace;
                    onSelectPlace(null);
                    onOpenPartnerBooking(p);
                  }
                : undefined
            }
            onRequestReservation={
              isReservableServiceProvider(selectedPlace) && onOpenSandboxReservation
                ? () => {
                    const p = selectedPlace;
                    onSelectPlace(null);
                    onOpenSandboxReservation(p);
                  }
                : undefined
            }
          />
        )}

        {/* Add to Trip Picker Modal */}
        {tripPickerPlace && (
          <AddToTripModal
            place={tripPickerPlace}
            trips={trips}
            targetTripId={targetTripId}
            targetDayNumber={targetDayNumber}
            onChangeTripId={setTargetTripId}
            onChangeDayNumber={setTargetDayNumber}
            onConfirm={handleConfirmAddToTrip}
            onClose={() => setTripPickerPlace(null)}
          />
        )}

        {/* Stage 4K: AI Culture Coach Modal */}
        <CultureCoachModal
          open={cultureCoachOpen}
          destination={selectedDestination}
          isOnline={isOnline}
          preferredLanguage={preferredLanguage}
          trips={trips}
          savedCheatSheets={cultureCheatSheets}
          onSaveToTripVault={(sheet) => onSaveCultureCheatSheet?.(sheet)}
          onClose={() => setCultureCoachOpen(false)}
          onToast={(msg) => onToast?.(msg)}
        />
      </div>
    );
  }

  // Main Explore Directory
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
            {dict.explore.eyebrow}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
            {dict.explore.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{dict.explore.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {renderTravelStyleToggle()}
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={dict.explore.filterPlaceholder}
              className="min-h-[44px] w-56 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-10 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:placeholder:text-slate-400 dark:focus:border-[#00D4FF]"
            />
            <button
              type="button"
              onClick={startListening}
              aria-label={dict.hero.voiceLabel}
              className={`absolute right-1.5 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md p-1.5 ${
                isListening
                  ? 'bg-red-600 text-white'
                  : 'text-slate-400 hover:text-[#0B1F3B] dark:hover:text-[#00D4FF]'
              }`}
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
          </div>
          <select
            aria-label="Sort destinations"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'trending' | 'saved' | 'alpha')}
            className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
          >
            <option value="trending">Sort: Trending</option>
            <option value="saved">Sort: Most Saved</option>
            <option value="alpha">Sort: A–Z</option>
          </select>
        </div>
      </div>

      {isLuxuryMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-50/90 via-white to-yellow-50/70 px-5 py-3 text-xs text-amber-950 shadow-sm dark:border-amber-400/40 dark:from-amber-950/35 dark:via-[#112A4D] dark:to-amber-900/20 dark:text-amber-100">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <span>
              <strong className="font-bold">Luxury Mode:</strong> Promoting destinations with
              curated premium stays, fine dining, and exclusive guides.
            </span>
          </div>
          <span className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
            Editorial catalog filter · 0% commission · Not sponsored
          </span>
        </div>
      )}

      {missionPersona === 'digital_nomad' && onToggleNomadCheckIn && onOpenNomadHubOnMap && (
        <NomadHubExploreCard
          destinations={destinations}
          checkIns={nomadCheckIns}
          onToggleCheckIn={onToggleNomadCheckIn}
          onOpenNomadHubOnMap={onOpenNomadHubOnMap}
        />
      )}

      {/* Stage 4O: VOYEXA Editorial Collections Engine (5 Offline Luxury Editions) */}
      <EditorialCollectionsSection
        onGenerateCollectionTrip={onGenerateCollectionTrip ?? onAskHeritageAi}
        onSelectDestination={(destId) => onSelectDestination(destId)}
      />

      {/* Stage 6C: Interactive Mock Hotel Search powered by PartnerBookingService */}
      <PartnerHotelSearchPanel
        destinations={destinations}
        places={places}
        onOpenPartnerBooking={onOpenPartnerBooking}
        onToast={onToast}
      />

      {/* Prominent "Find Your Vibe" Offline Travel Quiz Card */}
      <section className="voyexa-royal-hero-card voyexa-spring-hover flex flex-col justify-between gap-4 rounded-2xl p-6 text-white sm:flex-row sm:items-center sm:p-7">
        <div className="min-w-0 space-y-1.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#00D4FF]">
            Interactive Offline Travel Match · 3 Quick Questions
          </p>
          <h2 className="font-display text-xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-2xl">
            {vibeMatchIds
              ? `Showing Your Vibe Matches (${filteredDestinations.length})`
              : 'Not sure where to go next? Find Your Vibe'}
          </h2>
          <p className="text-sm text-slate-200">
            {vibeMatchIds
              ? `Matched to: ${vibeMatchLabel}. Tap any destination to explore offline guides or reset to view all ${destinations.length} destinations.`
              : `Answer 3 quick questions on scenery, pace, and budget to match with 1–2 of our ${destinations.length} curated editorial destinations.`}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {vibeMatchIds && (
            <button
              type="button"
              onClick={() => {
                setVibeMatchIds(null);
                setVibeMatchLabel('');
              }}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-white/25 px-4 py-2 text-sm font-semibold text-[#F5F7FA] transition-all hover:bg-white/10 active:scale-95"
            >
              Show All {destinations.length}
            </button>
          )}
          <button
            type="button"
            onClick={() => setVibeQuizOpen(true)}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
          >
            <Compass className="h-4 w-4" />
            {vibeMatchIds ? 'Retake Quiz' : 'Find Your Vibe'}
          </button>
        </div>
      </section>

      {/* Interactive Region, Interest & Curated by Mood Segmented Controls */}
      <div className="voyexa-royal-card space-y-3 rounded-2xl p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-2 text-xs font-semibold text-slate-400">Region</span>
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors active:scale-95 ${
                regionFilter === region
                  ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#183864]'
              }`}
            >
              {region}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-[#1E3A63]">
          <span className="mr-2 text-xs font-semibold text-slate-400">Interest</span>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors active:scale-95 ${
                categoryFilter === category
                  ? 'bg-[#0284C7] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#183864]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-[#1E3A63]">
          <span className="mr-2 text-xs font-semibold text-slate-400">Mood</span>
          {(['All', ...EXPLORE_MOODS] as const).map((mood) => (
            <button
              key={mood}
              type="button"
              onClick={() => setMoodFilter(mood)}
              aria-pressed={moodFilter === mood}
              className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                moodFilter === mood
                  ? 'bg-[#0B1F3B] text-[#00D4FF] shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#183864]'
              }`}
            >
              {mood}
            </button>
          ))}
        </div>
      </div>

      {/* Stage 4N: Curated by Mood Places Showcase when a Mood is active */}
      {moodFilter !== 'All' && moodMatchedPlaces.length > 0 && (
        <section className="voyexa-royal-card rounded-2xl border border-[#00D4FF]/30 bg-white/85 p-5 shadow-sm backdrop-blur-xl dark:border-[#00D4FF]/25 dark:bg-[#112A4D]/85">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                Curated by Mood · Offline Editorial Filter
              </p>
              <h2 className="mt-0.5 font-display text-lg font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                {moodFilter} (<span className="tabular-nums">{moodMatchedPlaces.length}</span> places)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {MOOD_SUBTITLES[moodFilter]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMoodFilter('All')}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-[#00D4FF] hover:text-[#0B1F3B] active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:text-[#00D4FF]"
            >
              Clear Mood
            </button>
          </div>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {moodMatchedPlaces.slice(0, 9).map((place) => {
              const parentDest = destinations.find((d) => d.id === place.destinationId);
              return (
                <div
                  key={place.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 transition hover:border-[#00D4FF]/50 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75"
                >
                  <div>
                    <p className="font-mono text-[11px] font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                      {parentDest ? `${parentDest.name}, ${parentDest.country}` : place.destinationId} · {place.category}
                    </p>
                    <h3 className="mt-1 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {place.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {place.description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 dark:border-[#1E3A63]">
                    <button
                      type="button"
                      onClick={() => onSelectPlace(place)}
                      className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setTripPickerPlace(place)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#0B1F3B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Trip
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Results Grid */}
      {filteredDestinations.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-[#1E3A63] dark:bg-[#112A4D]">
          <p className="font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            No matching destinations
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
            Try clearing your vibe quiz, region, interest, or mood filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setVibeMatchIds(null);
              setVibeMatchLabel('');
              setRegionFilter('All');
              setCategoryFilter('All');
              setMoodFilter('All');
              setSearchText('');
            }}
            className="mt-4 min-h-[44px] rounded-lg bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rankedDestinationEntries.map(({ destination: dest, publishedCount: count, premiumCount }) => {
            const highlightLuxury = isLuxuryMode && premiumCount > 0;
            return (
              <article
                key={dest.id}
                onClick={() => onSelectDestination(dest.id)}
                className={`voyexa-tap group cursor-pointer overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                  highlightLuxury
                    ? 'border border-amber-400/60 bg-gradient-to-br from-amber-50/75 via-white to-amber-50/40 shadow-md dark:border-amber-400/45 dark:from-amber-950/30 dark:via-[#112A4D] dark:to-amber-900/20'
                    : 'voyexa-royal-card'
                }`}
              >
                <div className="relative">
                  <DestinationVisual destination={dest} className="h-44 w-full" showCoordinates />
                  {highlightLuxury && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-amber-300/70 bg-gradient-to-r from-[#0B1F3B]/90 via-[#152D4F]/90 to-amber-950/90 px-2.5 py-1 text-[11px] font-bold text-amber-300 shadow-md backdrop-blur-md">
                      <Crown className="h-3 w-3" />
                      <span className="tabular-nums">Premium · {premiumCount}</span>
                    </span>
                  )}
                </div>
                <div className="p-6">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] group-hover:text-[#0284C7] dark:text-[#F5F7FA] dark:group-hover:text-[#00D4FF]">
                      {dest.name}
                    </h2>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {dest.country}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {dest.region} · Best {dest.bestSeason} · <span className="tabular-nums">{count}</span> places
                  </p>
                  {dest.ecoScore && (
                    <div
                      className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400"
                      title={dest.ecoTransitNote || `Eco-Score ${dest.ecoScore} out of 5`}
                    >
                      <span
                        className="inline-flex items-center gap-0.5"
                        aria-label={`Eco-Score ${dest.ecoScore} out of 5`}
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Leaf
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < (dest.ecoScore ?? 0)
                                ? 'fill-emerald-500 text-emerald-600 dark:fill-emerald-400 dark:text-emerald-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        ))}
                      </span>
                      <span className="font-mono text-[11px] font-semibold tabular-nums">
                        Eco-Score {dest.ecoScore}/5
                      </span>
                    </div>
                  )}
                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {dest.summary}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Find Your Vibe Travel Quiz Modal */}
      {vibeQuizOpen && (
        <VibeQuizModal
          destinations={destinations}
          places={places}
          onClose={() => setVibeQuizOpen(false)}
          onSelectDestination={(destId) => onSelectDestination(destId)}
          onApplyMatchesToGrid={(ids, label) => {
            setRegionFilter('All');
            setCategoryFilter('All');
            setSearchText('');
            setVibeMatchIds(ids);
            setVibeMatchLabel(label);
          }}
        />
      )}

      {/* Place Detail Modal when triggered from Home/Search */}
      {selectedPlace && (
        <PlaceDetailModal
          place={selectedPlace}
          isSaved={savedPlaceIds.includes(selectedPlace.id)}
          isLuxuryMode={isLuxuryMode}
          onClose={() => onSelectPlace(null)}
          onToggleSave={() => onToggleSavePlace(selectedPlace.id)}
          onAddToTrip={() => {
            const p = selectedPlace;
            onSelectPlace(null);
            setTripPickerPlace(p);
          }}
          onBookPartner={
            isPartnerBookablePlace(selectedPlace) && onOpenPartnerBooking
              ? () => {
                  const p = selectedPlace;
                  onSelectPlace(null);
                  onOpenPartnerBooking(p);
                }
              : undefined
          }
          onRequestReservation={
            isReservableServiceProvider(selectedPlace) && onOpenSandboxReservation
              ? () => {
                  const p = selectedPlace;
                  onSelectPlace(null);
                  onOpenSandboxReservation(p);
                }
              : undefined
          }
        />
      )}

      {tripPickerPlace && (
        <AddToTripModal
          place={tripPickerPlace}
          trips={trips}
          targetTripId={targetTripId}
          targetDayNumber={targetDayNumber}
          onChangeTripId={setTargetTripId}
          onChangeDayNumber={setTargetDayNumber}
          onConfirm={handleConfirmAddToTrip}
          onClose={() => setTripPickerPlace(null)}
        />
      )}
    </div>
  );
};

interface PlaceDetailModalProps {
  place: Place;
  isSaved: boolean;
  isLuxuryMode?: boolean;
  onClose: () => void;
  onToggleSave: () => void;
  onAddToTrip: () => void;
  onBookPartner?: () => void;
  onRequestReservation?: () => void;
}

const PlaceDetailModal: React.FC<PlaceDetailModalProps> = ({
  place,
  isSaved,
  isLuxuryMode = false,
  onClose,
  onToggleSave,
  onAddToTrip,
  onBookPartner,
  onRequestReservation,
}) => {
  const showPremiumAccent = isLuxuryMode && isPremiumPlace(place);
  return (
    <div className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/65 p-4 backdrop-blur-md">
      <div
        className={`voyexa-modal-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl backdrop-blur-md ${
          showPremiumAccent
            ? 'border border-amber-400/60 bg-gradient-to-br from-amber-50/95 via-white/95 to-amber-50/90 dark:border-amber-400/50 dark:from-amber-950/90 dark:via-[#112A4D]/95 dark:to-amber-950/85'
            : 'border border-slate-200/80 bg-white/95 dark:border-[#1E3A63] dark:bg-[#112A4D]/95'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                {place.category} · Source: {place.infoSource}
              </p>
              {showPremiumAccent && (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-gradient-to-r from-amber-100 via-amber-50 to-yellow-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:border-amber-400/40 dark:from-amber-500/25 dark:via-amber-400/15 dark:to-yellow-500/20 dark:text-amber-200">
                  <Crown className="h-3 w-3" />
                  Premium
                </span>
              )}
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{place.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close place details"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864] hover:text-slate-700 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{place.description}</p>

        <dl className="mt-5 space-y-2.5 border-y border-slate-100 dark:border-[#1E3A63] py-4 text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Address & Coordinates</dt>
              <dd className="text-[#0B1F3B] dark:text-[#F5F7FA]">
                {place.address}{' '}
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  ({place.latitude.toFixed(4)}, {place.longitude.toFixed(4)})
                </span>
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Typical Opening Hours</dt>
              <dd className="text-[#0B1F3B] dark:text-[#F5F7FA]">{place.openingHours}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Curated Moods</dt>
              <dd className="text-xs font-semibold text-[#0B1F3B] dark:text-[#00D4FF]">
                {getMoodsForPlace(place).join(' · ')}
              </dd>
            </div>
          </div>
        </dl>

        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          VOYEXA displays verified or editorial information and official links only. Bookings and pricing are handled
          directly on the provider’s official website.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <a
            href={place.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3.5 py-2 text-sm font-semibold text-[#0284C7] dark:text-[#00D4FF] hover:bg-slate-50 dark:hover:bg-[#183864]"
          >
            Official Link
            <ExternalLink className="h-4 w-4" />
          </a>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSave}
              className={`voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold active:scale-95 ${
                isSaved
                  ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'border-slate-200 dark:border-[#1E3A63] text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]'
              }`}
            >
              <span key={isSaved ? 'saved' : 'unsaved'} className={isSaved ? 'voyexa-pop inline-flex' : 'inline-flex'}>
                {isSaved ? <BookmarkCheck className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" /> : <Bookmark className="h-4 w-4" />}
              </span>
              {isSaved ? 'Saved' : 'Save'}
            </button>
            {onBookPartner && (
              <button
                type="button"
                onClick={onBookPartner}
                title="Book via VOYEXA Partner (Revenue Simulation · $0.00 Charged)"
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3.5 py-2 text-sm font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
              >
                <Ticket className="h-4 w-4" />
                Book Now
              </button>
            )}
            {onRequestReservation && (
              <button
                type="button"
                onClick={onRequestReservation}
                title="Sandbox Reservation Request (DEC-17 · 0% Commission)"
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border border-[#00D4FF]/45 bg-[#00D4FF]/15 px-3.5 py-2 text-sm font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/25 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]"
              >
                <ConciergeBell className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                Request Reservation
              </button>
            )}
            <button
              type="button"
              onClick={onAddToTrip}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#143058] active:scale-95"
            >
              <Plus className="h-4 w-4 text-[#00D4FF]" />
              Add to Trip
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AddToTripModalProps {
  place: Place;
  trips: Trip[];
  targetTripId: string;
  targetDayNumber: number;
  onChangeTripId: (id: string) => void;
  onChangeDayNumber: (day: number) => void;
  onConfirm: () => void;
  onClose: () => void;
}

const AddToTripModal: React.FC<AddToTripModalProps> = ({
  place,
  trips,
  targetTripId,
  targetDayNumber,
  onChangeTripId,
  onChangeDayNumber,
  onConfirm,
  onClose,
}) => {
  return (
    <div className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/65 p-4 backdrop-blur-md">
      <div className="voyexa-modal-panel w-full max-w-md rounded-2xl border border-slate-200/80 dark:border-[#1E3A63] bg-white/95 dark:bg-[#112A4D]/95 p-6 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">Add Place to Itinerary</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{place.name}</p>

        {trips.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Create a trip first in the My Trips tab to add stops to your day-by-day schedule.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Select Trip
              </label>
              <select
                value={targetTripId}
                onChange={(e) => onChangeTripId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.departureDate})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Trip Day
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={targetDayNumber}
                onChange={(e) => onChangeDayNumber(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="rounded-lg bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143058]"
              >
                Add to Day {targetDayNumber}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
