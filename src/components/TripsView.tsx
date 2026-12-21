import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BellRing,
  BookOpen,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  Camera,
  Check,
  CheckSquare,
  Compass,
  ConciergeBell,
  Copy,
  Download,
  FileKey2,
  Globe2,
  Headphones,
  KeyRound,
  Lock,
  LogOut,
  Luggage,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Route,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  TrendingDown,
  Unlock,
  Upload,
  UserMinus,
  UserPlus,
  Users,
  Volume2,
  Wallet,
  X,
} from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../data/catalog';
import { isPartnerBookablePlace } from '../lib/commercialHub';
import { speakLocalPhrase } from '../lib/culturalConcierge';
import { downloadICS, generateTripICS } from '../lib/calendarExport';
import {
  createEncryptedBackupBundle,
  decryptText,
  encryptText,
  restoreEncryptedBackupBundle,
} from '../lib/crypto';
import { JoinSharedTripResult } from '../lib/firestoreSync';
import {
  OSM_ATTRIBUTION,
  OSM_STANDARD_TILE_TEMPLATE,
  resolveEffectiveMapTheme,
} from '../lib/mapLocalization';
import { ThemeMode } from '../lib/theme';
import { sanitizeImageFile } from '../lib/mediaSanitizer';
import {
  normalizeScannedCurrency,
  RECEIPT_SCAN_FALLBACK_TOAST,
  ScannedReceiptData,
  scanReceiptImage,
} from '../lib/receiptScanner';
import { optimizeDayRoute } from '../lib/routeOptimizer';
import { DecryptedResearchContent } from '../lib/researchNotebook';
import { calculateAge, getTripDurationDays } from '../lib/storage';
import { ExpenseCategoryBreakdownCard } from './ExpenseCategoryBreakdownCard';
import { FreeTimeExplorerCard } from './FreeTimeExplorerCard';
import { ItineraryPrintExportModal } from './ItineraryPrintExportModal';
import { TripPosterModal } from './TripPosterModal';
import {
  CurrencyRateAlert,
  Destination,
  DestinationCategory,
  Expense,
  FreeTimeSpot,
  FxRatesSnapshot,
  ItineraryItem,
  JournalEntry,
  LegacyVaultEntry,
  PackingCategory,
  PackingItem,
  PackingListMeta,
  Place,
  PreDepartureTask,
  ProposedStop,
  ProposedStopCategory,
  PublicTravellerCard,
  SandboxReservation,
  SavedCultureCheatSheet,
  TimeCapsule,
  Trip,
  UserProfile,
  VaultDocument,
  WeatherSnapshot,
} from '../types/voyexa';
import {
  AUDIO_GUIDE_UNSUPPORTED_TOAST,
  AudioGuideScript,
  AudioGuideStatus,
  buildDayAudioScript,
  isAudioGuideSupported,
  pauseAudioGuideSpeech,
  resumeAudioGuideSpeech,
  speakAudioGuideScript,
  stopAudioGuideSpeech,
} from '../lib/audioGuide';
import { evaluateDayWeatherAlert } from '../lib/weatherAlerts';
import {
  calculateFlightSavingsSummary,
  createDefaultFlightWatchesForTrip,
  evaluateFlightPriceAlerts,
  FlightPriceWatch,
  loadStoredFlightWatches,
  saveStoredFlightWatches,
} from '../lib/flightPriceWatcher';
import { AudioGuidePlayer } from './AudioGuidePlayer';
import { GroupDebtSettlementCard } from './GroupDebtSettlementCard';
import { LegacyVaultCard } from './LegacyVaultCard';
import {
  PreDepartureChecklistPanel,
  PreDepartureProgressRing,
} from './PreDepartureChecklistCard';
import { TripPackingPanel } from './TripPackingPanel';
import { TripJournalPanel } from './TripJournalPanel';
import { TripReservationsPanel } from './TripReservationsPanel';
import { GroupProposedStopsPanel } from './GroupProposedStopsPanel';
import { QuickCurrencyWidget } from './QuickCurrencyWidget';
import { TravelFootprintCard } from './TravelFootprintCard';
import { SmartWeatherRescheduleModal } from './SmartWeatherRescheduleModal';
import { FxRateSkeleton, ItinerarySkeleton } from './SkeletonLoader';

interface TripsViewProps {
  profile: UserProfile;
  theme?: ThemeMode;
  stealthMode?: boolean;
  currentUserId: string | null;
  isCloudSignedIn: boolean;
  publicProfiles: PublicTravellerCard[];
  destinations: Destination[];
  places: Place[];
  trips: Trip[];
  itineraryItems: ItineraryItem[];
  expenses: Expense[];
  packingItems: PackingItem[];
  packingMetaByTrip: Record<string, PackingListMeta>;
  journalEntries: JournalEntry[];
  timeCapsules?: TimeCapsule[];
  vaultDocs: VaultDocument[];
  cultureCheatSheets?: SavedCultureCheatSheet[];
  savedPlaceIds: string[];
  fxRates: FxRatesSnapshot;
  currencyAlerts?: CurrencyRateAlert[];
  onSaveCurrencyAlert?: (params: {
    fromCurrency: string;
    toCurrency: string;
    targetRate: number;
    existingId?: string;
    active?: boolean;
  }) => void;
  weatherCache: Record<string, WeatherSnapshot>;
  isOnline: boolean;
  selectedTripId: string | null;
  initialWorkspaceTab?:
    | 'itinerary'
    | 'free_time'
    | 'checklist'
    | 'budget'
    | 'journal'
    | 'reservations'
    | 'group'
    | 'vault'
    | null;
  onClearInitialWorkspaceTab?: () => void;
  prefillDestinationId: string | null;
  onClearPrefillDestination: () => void;
  onSelectTrip: (tripId: string | null) => void;
  onCreateTrip: (trip: Trip) => void;
  onDeleteTrip: (tripId: string) => void;
  onConvertTripToShared: (trip: Trip) => Promise<void>;
  onJoinSharedTripByCode: (inviteCode: string) => Promise<JoinSharedTripResult>;
  onAddTripCollaborator: (trip: Trip, peer: PublicTravellerCard) => Promise<void>;
  onRemoveTripCollaborator: (trip: Trip, targetUid: string) => Promise<void>;
  onLeaveSharedTrip: (trip: Trip) => Promise<void>;
  onToggleSharedTripInvite: (trip: Trip, enabled: boolean) => Promise<void>;
  onRotateSharedTripInviteCode: (trip: Trip) => Promise<void>;
  proposedStops?: ProposedStop[];
  onProposeSharedStop?: (
    trip: Trip,
    input: {
      title: string;
      category: ProposedStopCategory;
      dayNumber: number;
      notes: string;
      placeId?: string;
    }
  ) => Promise<void> | void;
  onVoteSharedStop?: (
    trip: Trip,
    stop: ProposedStop,
    voteType: 'up' | 'down'
  ) => Promise<void> | void;
  onDeleteProposedStop?: (tripId: string, stopId: string) => Promise<void> | void;
  onAddItineraryItem: (item: ItineraryItem) => void;
  onBulkAddItineraryItems: (items: ItineraryItem[]) => void;
  onMoveItineraryItem: (itemId: string, direction: 'up' | 'down') => void;
  onReorderDayItems?: (
    tripId: string,
    dayNumber: number,
    orderedItems: ItineraryItem[]
  ) => Promise<void> | void;
  onApplyRescheduledItems?: (
    tripId: string,
    updatedItems: ItineraryItem[]
  ) => Promise<void> | void;
  onChangeItemDay: (itemId: string, newDay: number) => void;
  onToggleItineraryItemVisited?: (itemId: string) => void;
  onShowFreeTimeOnMap?: (destinationId: string, spotId?: string) => void;
  onDeleteItineraryItem: (itemId: string) => void;
  onAddExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
  onReplaceTripPackingList: (tripId: string, items: PackingItem[], meta: PackingListMeta) => void;
  onTogglePackingItem: (itemId: string) => void;
  onAddPackingItem: (item: PackingItem) => void;
  onDeletePackingItem: (itemId: string) => void;
  onBulkTogglePackingItems: (tripId: string, packed: boolean) => void;
  onSaveJournalEntry: (entry: JournalEntry, isEdit: boolean) => void;
  onUnlockResearchEntry?: (entryId: string, decrypted: DecryptedResearchContent) => void;
  onDeleteJournalEntry: (entryId: string) => void;
  onSaveTimeCapsule?: (capsule: TimeCapsule) => void;
  onDeleteTimeCapsule?: (capsuleId: string) => void;
  onRefreshFx: (baseCurrency: string) => Promise<void>;
  onAddVaultDoc: (doc: VaultDocument) => void;
  onDeleteVaultDoc: (docId: string) => void;
  legacyVaultEntries?: LegacyVaultEntry[];
  onAddLegacyVaultEntry?: (entry: LegacyVaultEntry) => void;
  onDeleteLegacyVaultEntry?: (entryId: string) => void;
  onDeleteCultureCheatSheet?: (sheetId: string) => void;
  onExportEncryptedBackup: () => unknown;
  onRestoreEncryptedBackup: (data: unknown) => void;
  sandboxReservations?: SandboxReservation[];
  onOpenPartnerBooking?: (place: Place, tripId?: string) => void;
  onDeleteSandboxReservation?: (reservationId: string) => void;
  preDepartureTasks?: PreDepartureTask[];
  onTogglePreDepartureTask?: (taskId: string) => void;
  onAddPreDepartureTask?: (tripId: string, title: string) => void;
  onDeletePreDepartureTask?: (taskId: string) => void;
  onSeedPreDepartureTasks?: (tripId: string) => void;
  onClearPreDepartureTasks?: (tripId: string) => void;
  onResetPreDepartureTasks?: (tripId: string) => void;
  onOpenAiConcierge?: (prefill?: string) => void;
  onOpenTripWrapped?: () => void;
  onToast: (message: string) => void;
}

const INTEREST_OPTIONS: DestinationCategory[] = [
  'Beaches & Islands',
  'Mountains & Nature',
  'History & Culture',
  'Food',
  'Adventure',
  'Family',
];

function convertCurrency(
  amount: number,
  from: string,
  to: string,
  fx: FxRatesSnapshot
): { converted: number; rate: number } {
  if (from === to) return { converted: amount, rate: 1 };
  const fromRate = fx.rates[from] ?? 1;
  const toRate = fx.rates[to] ?? 1;
  const rate = toRate / fromRate;
  return { converted: amount * rate, rate };
}

export const TripsView: React.FC<TripsViewProps> = ({
  profile,
  theme = 'light',
  stealthMode = false,
  currentUserId,
  isCloudSignedIn,
  publicProfiles,
  destinations,
  places,
  trips,
  itineraryItems,
  expenses,
  packingItems,
  packingMetaByTrip,
  journalEntries,
  timeCapsules = [],
  vaultDocs,
  legacyVaultEntries = [],
  cultureCheatSheets = [],
  savedPlaceIds,
  fxRates,
  currencyAlerts = [],
  onSaveCurrencyAlert,
  weatherCache,
  isOnline,
  selectedTripId,
  initialWorkspaceTab,
  onClearInitialWorkspaceTab,
  prefillDestinationId,
  onClearPrefillDestination,
  onSelectTrip,
  onCreateTrip,
  onDeleteTrip,
  onConvertTripToShared,
  onJoinSharedTripByCode,
  onAddTripCollaborator,
  onRemoveTripCollaborator,
  onLeaveSharedTrip,
  onToggleSharedTripInvite,
  onRotateSharedTripInviteCode,
  proposedStops = [],
  onProposeSharedStop,
  onVoteSharedStop,
  onDeleteProposedStop,
  onAddItineraryItem,
  onBulkAddItineraryItems,
  onMoveItineraryItem,
  onReorderDayItems,
  onApplyRescheduledItems,
  onChangeItemDay,
  onToggleItineraryItemVisited,
  onShowFreeTimeOnMap,
  onDeleteItineraryItem,
  onAddExpense,
  onDeleteExpense,
  onReplaceTripPackingList,
  onTogglePackingItem,
  onAddPackingItem,
  onDeletePackingItem,
  onBulkTogglePackingItems,
  onSaveJournalEntry,
  onUnlockResearchEntry,
  onDeleteJournalEntry,
  onSaveTimeCapsule,
  onDeleteTimeCapsule,
  onRefreshFx,
  onAddVaultDoc,
  onDeleteVaultDoc,
  onAddLegacyVaultEntry,
  onDeleteLegacyVaultEntry,
  onDeleteCultureCheatSheet,
  onExportEncryptedBackup,
  onRestoreEncryptedBackup,
  sandboxReservations = [],
  onOpenPartnerBooking,
  onDeleteSandboxReservation,
  preDepartureTasks = [],
  onTogglePreDepartureTask,
  onAddPreDepartureTask,
  onDeletePreDepartureTask,
  onSeedPreDepartureTasks,
  onClearPreDepartureTasks,
  onResetPreDepartureTasks,
  onOpenAiConcierge,
  onOpenTripWrapped,
  onToast,
}) => {
  const [tripBucket, setTripBucket] = useState<'upcoming' | 'ongoing' | 'past'>('upcoming');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [collabBusy, setCollabBusy] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<
    | 'itinerary'
    | 'free_time'
    | 'checklist'
    | 'budget'
    | 'journal'
    | 'reservations'
    | 'group'
    | 'vault'
  >('itinerary');
  const [recentlyVisitedPrompt, setRecentlyVisitedPrompt] = useState<{
    tripId: string;
    stopName: string;
  } | null>(null);
  const [activeDay, setActiveDay] = useState(1);
  const [posterOpen, setPosterOpen] = useState(false);
  const [printExportOpen, setPrintExportOpen] = useState(false);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);

  // Create Trip Form
  const [tripName, setTripName] = useState('');
  const [startingLocation, setStartingLocation] = useState('Colombo (CMB)');
  const [destId, setDestId] = useState(prefillDestinationId || 'kyoto');
  const [departureDate, setDepartureDate] = useState('2026-12-18');
  const [returnDate, setReturnDate] = useState('2026-12-22');
  const [travellers, setTravellers] = useState(2);
  const [purpose, setPurpose] = useState<Trip['purpose']>('Leisure');
  const [budgetTier, setBudgetTier] = useState<Trip['budgetTier']>('Moderate');
  const [budgetLimit, setBudgetLimit] = useState(1200);
  const [tripCurrency, setTripCurrency] = useState('USD');
  const [tripInterests, setTripInterests] = useState<DestinationCategory[]>(['History & Culture', 'Food']);
  const [tripNotes, setTripNotes] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Add Itinerary Stop Form
  const [stopTitle, setStopTitle] = useState('');
  const [stopType, setStopType] = useState<ItineraryItem['itemType']>('Attraction');
  const [stopTime, setStopTime] = useState('10:00');
  const [stopNotes, setStopNotes] = useState('');
  const [quickPlaceId, setQuickPlaceId] = useState('');

  // AI Curated Itinerary & Packing Generation
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [packingLoading, setPackingLoading] = useState(false);
  const [packingError, setPackingError] = useState<string | null>(null);

  // Stage 3N: Offline Smart Route Optimizer state
  const [optimizingRoute, setOptimizingRoute] = useState(false);
  const [lastRouteSummary, setLastRouteSummary] = useState<{
    tripId: string;
    dayNumber: number;
    savedKm: number;
    totalKm: number;
  } | null>(null);

  // Stage 3Q: Offline AI Audio Guide state
  const [audioGuideScript, setAudioGuideScript] = useState<AudioGuideScript | null>(null);
  const [audioGuideStatus, setAudioGuideStatus] = useState<AudioGuideStatus>('idle');

  useEffect(() => {
    return () => {
      stopAudioGuideSpeech();
    };
  }, []);

  const startNarrationForScript = (script: AudioGuideScript) => {
    if (!isAudioGuideSupported()) {
      onToast(AUDIO_GUIDE_UNSUPPORTED_TOAST);
      return;
    }
    setAudioGuideScript(script);
    setAudioGuideStatus('speaking');
    const result = speakAudioGuideScript(script, {
      onStart: () => setAudioGuideStatus('speaking'),
      onEnd: () => setAudioGuideStatus('idle'),
      onError: () => {
        setAudioGuideStatus('idle');
        onToast('Audio guide playback stopped unexpectedly.');
      },
    });
    if (!result.ok) {
      setAudioGuideStatus('idle');
      onToast(result.error || AUDIO_GUIDE_UNSUPPORTED_TOAST);
    }
  };

  const handlePlayDayAudioGuide = () => {
    if (!activeTrip) return;
    if (!isAudioGuideSupported()) {
      onToast(AUDIO_GUIDE_UNSUPPORTED_TOAST);
      return;
    }
    const destinationLabel = activeDestination?.name ?? activeTrip.destinationId;
    const script = buildDayAudioScript({
      dayNumber: activeDay,
      destinationName: destinationLabel,
      items: dayItems,
    });
    startNarrationForScript(script);
  };

  const handleAudioGuidePlayResume = () => {
    if (!audioGuideScript) return;
    if (audioGuideStatus === 'paused') {
      const resumed = resumeAudioGuideSpeech();
      if (resumed) {
        setAudioGuideStatus('speaking');
        return;
      }
    }
    startNarrationForScript(audioGuideScript);
  };

  const handleAudioGuidePause = () => {
    if (pauseAudioGuideSpeech()) {
      setAudioGuideStatus('paused');
    }
  };

  const handleAudioGuideStop = () => {
    stopAudioGuideSpeech();
    setAudioGuideStatus('idle');
  };

  const handleAudioGuideClose = () => {
    stopAudioGuideSpeech();
    setAudioGuideStatus('idle');
    setAudioGuideScript(null);
  };

  // Budget & FX Form
  const expenseTitleInputRef = useRef<HTMLInputElement | null>(null);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<Expense['category']>('Food & Dining');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState('JPY');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [receiptScanning, setReceiptScanning] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [scannedReceiptMeta, setScannedReceiptMeta] = useState<ScannedReceiptData | null>(null);
  const [receiptNotice, setReceiptNotice] = useState<string | null>(null);
  const [fxRefreshing, setFxRefreshing] = useState(false);

  // Encrypted Vault State
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [vaultTitle, setVaultTitle] = useState('');
  const [vaultCategory, setVaultCategory] = useState<VaultDocument['category']>('Ticket');
  const [vaultSecretText, setVaultSecretText] = useState('');
  const [vaultPhotoData, setVaultPhotoData] = useState<string | null>(null);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, { text: string; mime: string }>>({});
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultBusy, setVaultBusy] = useState(false);

  // Open Create Trip automatically if triggered from Explore
  useEffect(() => {
    if (prefillDestinationId) {
      const dest = destinations.find((d) => d.id === prefillDestinationId);
      setDestId(prefillDestinationId);
      if (dest) {
        setTripName(`${dest.name} Curated Journey`);
        setExpCurrency(dest.defaultCurrency);
      }
      setCreateOpen(true);
      onClearPrefillDestination();
    }
  }, [prefillDestinationId, destinations, onClearPrefillDestination]);

  // Deep-link directly into a requested workspace sub-tab (e.g., Travel Journal from Home Latest Memory widget)
  useEffect(() => {
    if (initialWorkspaceTab) {
      setWorkspaceTab(initialWorkspaceTab);
      onClearInitialWorkspaceTab?.();
    }
  }, [initialWorkspaceTab, onClearInitialWorkspaceTab]);

  const activeTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) ?? trips[0] ?? null,
    [trips, selectedTripId]
  );

  const activeDestination = useMemo(
    () => destinations.find((d) => d.id === activeTrip?.destinationId) ?? null,
    [destinations, activeTrip]
  );

  // Trip-scoped Flight Price Watcher state (offline localStorage, DEC-17 sandbox only)
  const [flightWatchesByTrip, setFlightWatchesByTrip] = useState<
    Record<string, FlightPriceWatch[]>
  >(() => loadStoredFlightWatches());

  const activeTripFlightWatches = useMemo(() => {
    if (!activeTrip) return [];
    const existing = flightWatchesByTrip[activeTrip.id];
    if (Array.isArray(existing)) return existing;
    return createDefaultFlightWatchesForTrip(activeTrip);
  }, [activeTrip, flightWatchesByTrip]);

  const activeTripFlightAlerts = useMemo(
    () => evaluateFlightPriceAlerts(activeTripFlightWatches),
    [activeTripFlightWatches]
  );

  const activeTripFlightSavings = useMemo(
    () => calculateFlightSavingsSummary(activeTripFlightWatches),
    [activeTripFlightWatches]
  );

  const visibleFlightDropAlert = useMemo(
    () => activeTripFlightAlerts.find((a) => !a.watch.alertDismissed) ?? null,
    [activeTripFlightAlerts]
  );

  const handleUpdateActiveTripFlightWatches = (nextWatches: FlightPriceWatch[]) => {
    if (!activeTrip) return;
    setFlightWatchesByTrip((prev) => {
      const updated = { ...prev, [activeTrip.id]: nextWatches };
      saveStoredFlightWatches(updated);
      return updated;
    });
  };

  const handleBookWatchedFlight = (watch: FlightPriceWatch) => {
    if (!activeTrip || !onOpenPartnerBooking) return;
    const syntheticFlightPlace: Place = {
      id: `watched-flight-${watch.flightNumber.toLowerCase()}`,
      destinationId: activeTrip.destinationId,
      name: `${watch.airline.replace(' (Simulated)', '')} · ${watch.flightNumber} (${watch.originCode} → ${watch.destinationCode})`,
      category: 'Flight',
      description: `Sandbox watched flight route (${watch.cabinClass}, ${watch.stopsLabel}) — simulated fare $${watch.currentPriceUsd.toLocaleString()} USD for ${watch.travellers} ${watch.travellers === 1 ? 'traveller' : 'travellers'}.`,
      address: `${watch.originCode} → ${watch.destinationCode}`,
      latitude: activeDestination?.latitude ?? 35.0116,
      longitude: activeDestination?.longitude ?? 135.7681,
      website: '',
      openingHours: 'Scheduled Departure (Simulated Sandbox)',
      infoSource: 'Partner-provided',
      listingStatus: 'Published',
    };
    onOpenPartnerBooking(syntheticFlightPlace, activeTrip.id);
  };

  useEffect(() => {
    if (activeDestination) {
      setExpCurrency(activeDestination.defaultCurrency);
    }
    setActiveDay(1);
    setAiSummary(null);
    setAiError(null);
    setPackingError(null);
  }, [activeTrip?.id, activeDestination]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const categorizedTrips = useMemo(() => {
    return trips.filter((t) => {
      if (tripBucket === 'past') return t.returnDate < todayIso;
      if (tripBucket === 'ongoing') return t.departureDate <= todayIso && t.returnDate >= todayIso;
      return t.departureDate > todayIso;
    });
  }, [trips, tripBucket, todayIso]);

  const activeTripItems = useMemo(() => {
    if (!activeTrip) return [];
    return itineraryItems
      .filter((i) => i.tripId === activeTrip.id)
      .sort((a, b) => (a.dayNumber !== b.dayNumber ? a.dayNumber - b.dayNumber : a.sortOrder - b.sortOrder));
  }, [itineraryItems, activeTrip]);

  const dayItems = useMemo(
    () => activeTripItems.filter((i) => i.dayNumber === activeDay),
    [activeTripItems, activeDay]
  );

  const tripExpenses = useMemo(
    () => (activeTrip ? expenses.filter((e) => e.tripId === activeTrip.id) : []),
    [expenses, activeTrip]
  );

  const activeTripPackingItems = useMemo(
    () => (activeTrip ? packingItems.filter((item) => item.tripId === activeTrip.id) : []),
    [packingItems, activeTrip]
  );

  const activeTripJournalCount = useMemo(
    () => (activeTrip ? journalEntries.filter((e) => e.tripId === activeTrip.id).length : 0),
    [journalEntries, activeTrip]
  );

  const activeDestinationWeather = activeTrip
    ? weatherCache[activeTrip.destinationId]
    : undefined;

  const dayWeatherAlert = useMemo(() => {
    if (!activeTrip) return null;
    return evaluateDayWeatherAlert({
      weather: activeDestinationWeather,
      dayNumber: activeDay,
      destinationName: activeDestination?.name ?? activeTrip.destinationId,
      dayItems,
    });
  }, [activeTrip, activeDestinationWeather, activeDay, activeDestination, dayItems]);

  const totalSpentBase = useMemo(
    () => tripExpenses.reduce((sum, e) => sum + e.amountConverted, 0),
    [tripExpenses]
  );

  const monthlyInsights = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      const month = e.date.slice(0, 7);
      map[month] = (map[month] ?? 0) + e.amountConverted;
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [expenses]);

  const userAge = calculateAge(profile.dob);
  const userIsMinor = userAge !== null && userAge < 18;

  const isActiveTripOwner = Boolean(
    activeTrip && (!activeTrip.isShared || !currentUserId || activeTrip.ownerId === currentUserId)
  );

  const activeTripReservationsCount = useMemo(
    () =>
      activeTrip
        ? sandboxReservations.filter((r) => r.tripId === activeTrip.id).length
        : 0,
    [activeTrip, sandboxReservations]
  );

  const activeTripChecklistTasks = useMemo(
    () =>
      activeTrip ? preDepartureTasks.filter((t) => t.tripId === activeTrip.id) : [],
    [activeTrip, preDepartureTasks]
  );

  const activeTripChecklistCompleted = useMemo(
    () => activeTripChecklistTasks.filter((t) => t.completed).length,
    [activeTripChecklistTasks]
  );

  const payerBreakdown = useMemo(() => {
    if (!activeTrip?.isShared) return [];
    const totals = new Map<string, number>();
    (activeTrip.memberNames ?? []).forEach((name) => totals.set(name, 0));
    tripExpenses.forEach((exp) => {
      const key = exp.paidByName || activeTrip.ownerName || 'Collaborator';
      totals.set(key, (totals.get(key) ?? 0) + exp.amountConverted);
    });
    return Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
  }, [activeTrip, tripExpenses]);

  const invitableAdultPeers = useMemo(() => {
    if (!activeTrip?.isShared || userIsMinor || activeTrip.containsMinor) return [];
    const existingIds = new Set(activeTrip.memberUids ?? []);
    return publicProfiles.filter(
      (p) => !p.isMinor && p.isPublic && p.uid !== currentUserId && !existingIds.has(p.uid)
    );
  }, [activeTrip, publicProfiles, currentUserId, userIsMinor]);

  const handleJoinTripSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    if (!joinCodeInput.trim()) {
      setJoinError('Enter an invite code shared by your group organizer.');
      return;
    }
    setJoinBusy(true);
    try {
      const result = await onJoinSharedTripByCode(joinCodeInput.trim());
      if (!result.ok) {
        setJoinError(result.error || 'Could not join shared trip.');
        return;
      }
      setJoinCodeInput('');
      setJoinOpen(false);
      if (result.tripId) {
        onSelectTrip(result.tripId);
        setWorkspaceTab('itinerary');
      }
    } finally {
      setJoinBusy(false);
    }
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedInvite(true);
      onToast(`Copied invite code ${code}. Share only with trusted co-travellers.`);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      onToast(`Invite code: ${code}`);
    }
  };

  const handleCreateTripSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!tripName.trim()) {
      setCreateError('Please enter a trip name.');
      return;
    }
    if (returnDate < departureDate) {
      setCreateError('Return date must be on or after the departure date.');
      return;
    }
    const newTrip: Trip = {
      id: `trip-${Date.now()}`,
      name: tripName.trim(),
      startingLocation: startingLocation.trim() || 'Home Airport',
      destinationId: destId,
      departureDate,
      returnDate,
      travellers: Math.max(1, travellers),
      purpose,
      budgetTier,
      budgetLimit: Math.max(50, Number(budgetLimit) || 500),
      currency: tripCurrency,
      interests: tripInterests,
      notes: tripNotes.trim(),
      createdAt: new Date().toISOString(),
    };
    onCreateTrip(newTrip);
    onSelectTrip(newTrip.id);
    setCreateOpen(false);
    setTripName('');
    setTripNotes('');
  };

  const handleAddStopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip) return;

    const chosenPlace = places.find((p) => p.id === quickPlaceId);
    const title = stopTitle.trim() || chosenPlace?.name || '';
    if (!title) return;

    const newItem: ItineraryItem = {
      id: `itin-${Date.now()}`,
      tripId: activeTrip.id,
      placeId: chosenPlace?.id,
      title,
      itemType: stopType,
      dayNumber: activeDay,
      sortOrder: dayItems.length,
      startTime: stopTime,
      notes: stopNotes.trim() || chosenPlace?.description.slice(0, 140) || '',
      latitude: chosenPlace?.latitude ?? activeDestination?.latitude,
      longitude: chosenPlace?.longitude ?? activeDestination?.longitude,
      source: chosenPlace?.infoSource ?? 'Community',
    };
    onAddItineraryItem(newItem);
    setStopTitle('');
    setStopNotes('');
    setQuickPlaceId('');
  };

  const handleGenerateAiItinerary = async () => {
    if (!activeTrip || !activeDestination) return;
    if (!isOnline) {
      setAiError('You are offline. Connect to generate an AI curated itinerary, or add stops manually.');
      return;
    }
    setAiLoading(true);
    setAiError(null);

    const days = Math.min(7, getTripDurationDays(activeTrip.departureDate, activeTrip.returnDate));
    const knownPlaces = places
      .filter((p) => p.destinationId === activeDestination.id && p.listingStatus === 'Published')
      .map((p) => p.name);

    try {
      const res = await fetch('/api/ai/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          destinationName: activeDestination.name,
          country: activeDestination.country,
          days,
          interests: activeTrip.interests,
          budgetTier: activeTrip.budgetTier,
          currency: activeTrip.currency,
          knownPlaces,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      if (!contentType.includes('application/json')) {
        throw new Error(`AI itinerary endpoint returned a non-JSON response (HTTP ${res.status}).`);
      }
      const data = JSON.parse(rawText);
      if (!res.ok) {
        throw new Error(data.error || 'VOYEXA AI itinerary planning is temporarily unavailable.');
      }

      const matchedPlaces = places.filter((p) => p.destinationId === activeDestination.id);
      const generatedItems: ItineraryItem[] = (data.items || []).map(
        (
          raw: { dayNumber: number; startTime: string; title: string; itemType: string; notes: string },
          idx: number
        ) => {
          const match = matchedPlaces.find((p) =>
            raw.title.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
          );
          const validTypes: ItineraryItem['itemType'][] = [
            'Attraction',
            'Meal',
            'Accommodation',
            'Transport',
            'Activity',
            'Note',
          ];
          const safeType = validTypes.includes(raw.itemType as ItineraryItem['itemType'])
            ? (raw.itemType as ItineraryItem['itemType'])
            : 'Activity';

          return {
            id: `itin-ai-${Date.now()}-${idx}`,
            tripId: activeTrip.id,
            placeId: match?.id,
            title: raw.title,
            itemType: safeType,
            dayNumber: Math.max(1, Math.min(days, Number(raw.dayNumber) || 1)),
            sortOrder: activeTripItems.length + idx,
            startTime: raw.startTime || '09:30',
            notes: raw.notes || '',
            latitude: match?.latitude ?? activeDestination.latitude + (idx % 3) * 0.004,
            longitude: match?.longitude ?? activeDestination.longitude + (idx % 2) * 0.004,
            source: 'AI Suggestion',
          };
        }
      );

      onBulkAddItineraryItems(generatedItems);
      setAiSummary(data.summary || 'AI-suggested stops added to your trip schedule.');
      onToast(`Added ${generatedItems.length} AI-suggested stops (marked AI Suggestion).`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate itinerary right now.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateAiPackingList = async () => {
    if (!activeTrip || !activeDestination) return;
    if (!isOnline) {
      setPackingError(
        'You are offline. Connect to generate an AI packing list, or add and check off items manually offline.'
      );
      return;
    }
    setPackingLoading(true);
    setPackingError(null);

    const days = getTripDurationDays(activeTrip.departureDate, activeTrip.returnDate);

    try {
      const res = await fetch('/api/ai/packing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          destinationName: activeDestination.name,
          country: activeDestination.country,
          departureDate: activeTrip.departureDate,
          returnDate: activeTrip.returnDate,
          days,
          purpose: activeTrip.purpose,
          travellers: activeTrip.travellers,
          interests: activeTrip.interests,
          weather: activeDestinationWeather ?? null,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      if (!contentType.includes('application/json')) {
        throw new Error(`AI packing endpoint returned a non-JSON response (HTTP ${res.status}).`);
      }
      const data = JSON.parse(rawText);
      if (!res.ok) {
        throw new Error(data.error || 'VOYEXA AI packing assistant is temporarily unavailable.');
      }

      const validCats: PackingCategory[] = [
        'Clothing',
        'Gear',
        'Documents',
        'Toiletries',
        'Essentials',
      ];
      const existingPackedByName = new Map(
        activeTripPackingItems.map((i) => [i.name.toLowerCase(), i.packed])
      );
      const manualItems = activeTripPackingItems.filter((i) => i.source === 'Manual');

      const generatedItems: PackingItem[] = (Array.isArray(data.items) ? data.items : []).map(
        (
          raw: { category?: string; name?: string; quantity?: number; note?: string },
          idx: number
        ) => {
          const safeCat = validCats.includes(raw.category as PackingCategory)
            ? (raw.category as PackingCategory)
            : 'Essentials';
          const name = String(raw.name || 'Travel item').trim();
          return {
            id: `pack-ai-${Date.now()}-${idx}`,
            tripId: activeTrip.id,
            category: safeCat,
            name,
            quantity: Math.max(1, Math.min(20, Math.round(Number(raw.quantity) || 1))),
            note: raw.note ? String(raw.note).trim() : undefined,
            packed: existingPackedByName.get(name.toLowerCase()) ?? false,
            source: 'AI Suggestion',
          };
        }
      );

      const meta: PackingListMeta = {
        summary:
          typeof data.summary === 'string' && data.summary.trim()
            ? data.summary.trim()
            : `Categorized packing checklist for ${activeDestination.name}.`,
        disclaimer:
          typeof data.disclaimer === 'string' && data.disclaimer.trim()
            ? data.disclaimer.trim()
            : 'AI Suggestion only — verify local customs, airline baggage rules, and specific gear requirements.',
        generatedAt: data.generatedAt || new Date().toISOString(),
        weatherSummary:
          activeDestinationWeather && typeof activeDestinationWeather.temperatureC === 'number'
            ? `${Math.round(activeDestinationWeather.temperatureC)}°C (${activeDestinationWeather.source})`
            : undefined,
        source: 'AI Suggestion',
      };

      onReplaceTripPackingList(activeTrip.id, [...generatedItems, ...manualItems], meta);
      onToast(
        `Generated ${generatedItems.length} AI packing items (marked AI Suggestion & saved offline).`
      );
    } catch (err) {
      setPackingError(
        err instanceof Error ? err.message : 'Unable to generate packing list right now.'
      );
    } finally {
      setPackingLoading(false);
    }
  };

  const handleExportIcs = () => {
    if (!activeTrip) return;
    const ics = generateTripICS(activeTrip, activeTripItems, activeDestination ?? undefined);
    downloadICS(activeTrip.name, ics);
    onToast('Calendar .ics file downloaded — import into Google Calendar, Apple Calendar, or Outlook.');
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip) return;
    const amountNum = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(amountNum) || amountNum <= 0) return;

    const { converted, rate } = convertCurrency(amountNum, expCurrency, activeTrip.currency, fxRates);

    onAddExpense({
      id: `exp-${Date.now()}`,
      tripId: activeTrip.id,
      title: expTitle.trim(),
      category: expCategory,
      amountOriginal: amountNum,
      currencyOriginal: expCurrency,
      amountConverted: Number(converted.toFixed(2)),
      currencyBase: activeTrip.currency,
      fxRateUsed: Number(rate.toFixed(6)),
      fxTimestamp: fxRates.isLive ? fxRates.date : 'Offline reference baseline',
      date: expDate,
    });
    setExpTitle('');
    setExpAmount('');
    setReceiptModalOpen(false);
    setScannedReceiptMeta(null);
    setReceiptNotice(null);
  };

  const handleReceiptPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeTrip) return;

    setReceiptNotice(null);
    if (!isOnline) {
      onToast(RECEIPT_SCAN_FALLBACK_TOAST);
      setReceiptNotice('Offline mode active — enter your receipt expense manually below.');
      return;
    }

    setReceiptScanning(true);
    try {
      const outcome = await scanReceiptImage({ file, isOnline });
      if (!outcome.ok || !outcome.data) {
        onToast(RECEIPT_SCAN_FALLBACK_TOAST);
        if (outcome.data?.unreadableReason) {
          setReceiptNotice(outcome.data.unreadableReason);
        }
        return;
      }

      const scanned = outcome.data;
      setExpTitle(scanned.merchantName || 'Scanned Receipt Expense');
      setExpCategory(scanned.mappedCategory);
      setExpAmount(scanned.amount !== null ? String(scanned.amount) : '');
      setExpCurrency(
        normalizeScannedCurrency(scanned.currency, SUPPORTED_CURRENCIES, activeTrip.currency)
      );
      if (scanned.date) {
        setExpDate(scanned.date);
      }
      setScannedReceiptMeta(scanned);
      setReceiptModalOpen(true);
    } finally {
      setReceiptScanning(false);
    }
  };

  const handleVaultPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVaultError(null);
    try {
      const sanitized = await sanitizeImageFile(file);
      setVaultPhotoData(sanitized);
      setVaultCategory('Travel Photo');
      if (!vaultTitle) setVaultTitle(file.name.replace(/\.[^.]+$/, ''));
      onToast('Photo sanitized (EXIF & GPS stripped) and ready for AES-GCM encryption.');
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleSaveVaultDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setVaultError(null);
    if (!vaultPassphrase || vaultPassphrase.length < 4) {
      setVaultError('Enter a vault passphrase (at least 4 characters) to encrypt locally.');
      return;
    }
    const contentToEncrypt = vaultPhotoData || vaultSecretText.trim();
    if (!vaultTitle.trim() || !contentToEncrypt) {
      setVaultError('Provide a document title and either text details or a photo.');
      return;
    }

    setVaultBusy(true);
    try {
      const encrypted = await encryptText(contentToEncrypt, vaultPassphrase);
      onAddVaultDoc({
        id: `vault-${Date.now()}`,
        tripId: activeTrip?.id,
        title: vaultTitle.trim(),
        category: vaultCategory,
        createdAt: new Date().toISOString(),
        saltBase64: encrypted.saltBase64,
        ivBase64: encrypted.ivBase64,
        ciphertextBase64: encrypted.ciphertextBase64,
        mimeType: vaultPhotoData ? 'image/jpeg' : 'text/plain',
      });
      setVaultTitle('');
      setVaultSecretText('');
      setVaultPhotoData(null);
      onToast('Document encrypted with AES-GCM-256 and saved locally.');
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Encryption failed.');
    } finally {
      setVaultBusy(false);
    }
  };

  const handleDecryptDoc = async (doc: VaultDocument) => {
    setVaultError(null);
    if (!vaultPassphrase) {
      setVaultError('Enter your vault passphrase above to decrypt this document.');
      return;
    }
    try {
      const plaintext = await decryptText(
        {
          saltBase64: doc.saltBase64,
          ivBase64: doc.ivBase64,
          ciphertextBase64: doc.ciphertextBase64,
        },
        vaultPassphrase
      );
      setDecryptedMap((prev) => ({
        ...prev,
        [doc.id]: { text: plaintext, mime: doc.mimeType },
      }));
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Incorrect passphrase.');
    }
  };

  const handleExportEncryptedBackup = async () => {
    setVaultError(null);
    if (!vaultPassphrase || vaultPassphrase.length < 4) {
      setVaultError('Enter a passphrase (4+ chars) to encrypt your cross-device backup bundle.');
      return;
    }
    try {
      const bundle = await createEncryptedBackupBundle(onExportEncryptedBackup(), vaultPassphrase);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `voyexa-encrypted-backup-${new Date().toISOString().slice(0, 10)}.voyexa.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast('Encrypted .voyexa.json backup exported for cross-device transfer.');
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Backup export failed.');
    }
  };

  const handleImportEncryptedBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVaultError(null);
    if (!vaultPassphrase || vaultPassphrase.length < 4) {
      setVaultError('Enter the passphrase used when exporting the backup before importing.');
      return;
    }
    try {
      const text = await file.text();
      const restored = await restoreEncryptedBackupBundle(text, vaultPassphrase);
      onRestoreEncryptedBackup(restored);
      onToast('Encrypted VOYEXA backup decrypted and restored.');
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Could not decrypt backup file.');
    }
  };

  const tripDaysCount = activeTrip
    ? getTripDurationDays(activeTrip.departureDate, activeTrip.returnDate)
    : 1;

  const destinationQuickPlaces = useMemo(() => {
    if (!activeTrip) return [];
    const list = places.filter(
      (p) =>
        p.listingStatus === 'Published' &&
        (p.destinationId === activeTrip.destinationId || savedPlaceIds.includes(p.id))
    );
    return list;
  }, [places, activeTrip, savedPlaceIds]);

  const budgetPercent =
    activeTrip && activeTrip.budgetLimit > 0
      ? Math.min(100, Math.round((totalSpentBase / activeTrip.budgetLimit) * 100))
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            Offline-First Travel Workspace
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
            My Trips, Budgets & Vault
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Curate day-by-day itineraries, convert expenses across currencies, export `.ics` calendars, and encrypt documents locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {trips.length > 0 && onOpenTripWrapped && (
            <button
              type="button"
              onClick={onOpenTripWrapped}
              className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0284C7]/40 bg-[#00D4FF]/12 px-4 py-2.5 text-sm font-semibold text-[#0B1F3B] backdrop-blur-md shadow-sm transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
            >
              <Sparkles className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              View Your Trip Wrapped
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setJoinError(null);
              setJoinOpen(true);
            }}
            className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300/80 dark:border-[#274878] bg-white dark:bg-[#112A4D] px-4 py-2.5 text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] shadow-sm transition-all hover:bg-slate-50 active:scale-95 dark:hover:bg-[#183864]"
          >
            <KeyRound className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Join Group Trip
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
          >
            <Plus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
            Create New Trip
          </button>
        </div>
      </div>

      {/* Trip Selector Strip */}
      <div className="voyexa-royal-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E3A63] pb-3">
          <div className="flex items-center gap-1.5">
            {(['upcoming', 'ongoing', 'past'] as const).map((bucket) => (
              <button
                key={bucket}
                type="button"
                onClick={() => setTripBucket(bucket)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  tripBucket === bucket
                    ? 'bg-[#0B1F3B] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                {bucket}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {trips.length} total trip{trips.length === 1 ? '' : 's'} stored offline
          </span>
        </div>

        {trips.length > 0 && categorizedTrips.length === 0 && (
          <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
            No {tripBucket} trips right now — showing your saved trips below.
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2.5">
          {(categorizedTrips.length > 0 ? categorizedTrips : trips).map((t) => {
            const dest = destinations.find((d) => d.id === t.destinationId);
            const selected = activeTrip?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                title={t.name}
                onClick={() => onSelectTrip(t.id)}
                className={`flex max-w-full flex-col rounded-xl border px-4 py-2.5 text-left transition-colors sm:max-w-[290px] ${
                  selected
                    ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white'
                    : 'border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] text-[#0B1F3B] dark:text-[#F5F7FA] hover:border-[#0B1F3B]/40'
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold">
                  <span className="truncate">{t.name}</span>
                  {t.isShared && (
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        selected
                          ? 'bg-[#00D4FF]/20 text-[#00D4FF]'
                          : 'bg-sky-100 text-[#0284C7]'
                      }`}
                    >
                      <Users className="h-2.5 w-2.5" />
                      {t.memberUids?.length ?? 1}
                    </span>
                  )}
                </span>
                <span
                  className={`truncate font-mono text-[11px] ${
                    selected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {dest?.name ?? t.destinationId} · {t.departureDate} → {t.returnDate}
                </span>
              </button>
            );
          })}
          {trips.length === 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your offline trip shelf is currently empty.
            </p>
          )}
        </div>
      </div>

      {/* Rich 0-Trips Empty State */}
      {!activeTrip && (
        <section
          aria-label="Empty Trips Guide"
          className="voyexa-royal-card rounded-2xl px-6 py-12 text-center sm:px-10"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] shadow-md">
            <Calendar className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Ready to plan your next journey?
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Create your first trip to organize day-by-day stops on the map, track multi-currency expenses offline, export `.ics` calendars, store AES-GCM encrypted travel documents, or co-edit live with friends.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
            >
              <Plus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Create Your First Trip
            </button>
            <button
              type="button"
              onClick={() => {
                setJoinError(null);
                setJoinOpen(true);
              }}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-300/80 dark:border-[#274878] bg-white dark:bg-[#112A4D] px-5 py-2.5 text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] shadow-sm transition-all hover:bg-slate-50 active:scale-95 dark:hover:bg-[#183864]"
            >
              <KeyRound className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Join with Invite Code
            </button>
          </div>
        </section>
      )}

      {/* Active Trip Workspace */}
      {activeTrip && (
        <div className="space-y-6">
          {/* Trip Summary & Sub-Tab Controls */}
          <div className="voyexa-royal-card rounded-2xl p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                    {activeDestination ? `${activeDestination.name}, ${activeDestination.country}` : activeTrip.destinationId}{' '}
                    · {activeTrip.purpose} · {activeTrip.budgetTier}
                  </p>
                  {activeTrip.isShared && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 dark:bg-[#0E2444] px-2 py-0.5 text-[11px] font-semibold text-[#0284C7]">
                      <Users className="h-3 w-3" />
                      Shared Live · {activeTrip.memberUids?.length ?? 1} Collaborator
                      {(activeTrip.memberUids?.length ?? 1) === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <h2
                  title={activeTrip.name}
                  className="mt-0.5 line-clamp-2 break-words font-display text-2xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  {activeTrip.name}
                </h2>
                <p className="mt-1 break-words font-mono text-xs text-slate-500 dark:text-slate-400">
                  From {activeTrip.startingLocation} · {activeTrip.departureDate} to {activeTrip.returnDate} ({tripDaysCount} days) · {activeTrip.travellers} traveller{activeTrip.travellers > 1 ? 's' : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPosterOpen(true)}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                >
                  <Share2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  Share Trip
                </button>
                <button
                  type="button"
                  onClick={() => setPrintExportOpen(true)}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#0284C7]/35 bg-[#00D4FF]/12 px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] shadow-xs transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                >
                  <Printer className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Print / PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportIcs}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A63] px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] transition-all hover:bg-slate-50 active:scale-95 dark:hover:bg-[#183864]"
                >
                  <CalendarCheck2 className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Export .ics Calendar
                </button>
                {isActiveTripOwner ? (
                  <button
                    type="button"
                    onClick={() => onDeleteTrip(activeTrip.id)}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-500/40 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300 transition-all hover:bg-red-50 active:scale-95 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={collabBusy}
                    onClick={async () => {
                      setCollabBusy(true);
                      try {
                        await onLeaveSharedTrip(activeTrip);
                      } finally {
                        setCollabBusy(false);
                      }
                    }}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 transition-all hover:bg-amber-50 active:scale-95 disabled:opacity-60"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Leave Trip
                  </button>
                )}
              </div>
            </div>

            {/* Stage 3W: Glassmorphic Pre-Departure Progress Ring */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <PreDepartureProgressRing
                tasks={activeTripChecklistTasks}
                onClick={() => setWorkspaceTab('checklist')}
              />
            </div>

            {/* Workspace Sub-Tabs */}
            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 dark:border-[#1E3A63] pt-4">
              <button
                type="button"
                onClick={() => setWorkspaceTab('itinerary')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'itinerary'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <Calendar className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Itinerary &amp; Map ({activeTripItems.length})
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('free_time')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'free_time'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <Compass className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Free Time
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('checklist')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'checklist'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <CheckSquare className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Checklist ({activeTripChecklistCompleted}/{activeTripChecklistTasks.length})
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('budget')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'budget'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <Wallet className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Budget &amp; FX
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('journal')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'journal'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <BookOpen className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Travel Journal ({activeTripJournalCount})
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('reservations')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'reservations'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <ConciergeBell className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Reservations ({activeTripReservationsCount})
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('group')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'group'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <Users className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Group &amp; Co-Editing
                {activeTrip.isShared ? ` (${activeTrip.memberUids?.length ?? 1})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('vault')}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  workspaceTab === 'vault'
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <Lock className="h-4 w-4 text-[#00D4FF] dark:text-current" />
                Encrypted Vault ({vaultDocs.length})
              </button>
            </div>
          </div>

          {/* Workspace-wide Flight Price Drop Alert Banner (when not already viewing Reservations) */}
          {visibleFlightDropAlert && workspaceTab !== 'reservations' && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-50/90 px-4 py-3 dark:border-emerald-400/35 dark:bg-emerald-950/35"
            >
              <div className="flex items-start gap-2.5">
                <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                <div className="text-xs">
                  <p className="font-bold text-emerald-950 dark:text-emerald-100">
                    Flight Price Drop Alert · {visibleFlightDropAlert.watch.flightNumber} (
                    {visibleFlightDropAlert.watch.originCode} →{' '}
                    {visibleFlightDropAlert.watch.destinationCode})
                  </p>
                  <p className="mt-0.5 text-emerald-900/90 dark:text-emerald-200/90">
                    Simulated fare dropped to{' '}
                    <span className="font-mono font-bold tabular-nums">
                      USD {visibleFlightDropAlert.watch.currentPriceUsd.toLocaleString()}
                    </span>{' '}
                    (below USD {visibleFlightDropAlert.watch.thresholdPriceUsd.toLocaleString()}{' '}
                    target) · Est. trip flight savings{' '}
                    <span className="font-mono font-bold tabular-nums">
                      USD {activeTripFlightSavings.totalSavingsUsd.toLocaleString()}
                    </span>
                    .
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenPartnerBooking && (
                  <button
                    type="button"
                    data-testid="workspace-flight-drop-quick-book"
                    onClick={() => handleBookWatchedFlight(visibleFlightDropAlert.watch)}
                    className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-800 active:scale-95 dark:bg-emerald-400 dark:text-[#0B1F3B] dark:hover:bg-emerald-300"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    Quick Book
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('reservations')}
                  className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-700/35 bg-white/80 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100/80 active:scale-95 dark:border-emerald-400/35 dark:bg-[#0B1F3B]/70 dark:text-emerald-200 dark:hover:bg-emerald-950/60"
                >
                  <TrendingDown className="h-3.5 w-3.5" />
                  Open Price Watcher
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateActiveTripFlightWatches(
                      activeTripFlightWatches.map((w) =>
                        w.id === visibleFlightDropAlert.watch.id
                          ? { ...w, alertDismissed: true }
                          : w
                      )
                    )
                  }
                  aria-label="Dismiss flight price drop banner"
                  className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-emerald-500/30 text-emerald-800 hover:bg-emerald-500/15 dark:text-emerald-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* SUB-TAB 1: ITINERARY, PACKING ASSISTANT & DAY MAP */}
          {workspaceTab === 'itinerary' && (
            <div className="space-y-5">
              {recentlyVisitedPrompt && recentlyVisitedPrompt.tripId === activeTrip.id && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00D4FF]/45 bg-[#00D4FF]/10 px-4 py-3.5 backdrop-blur-md dark:border-[#00D4FF]/40 dark:bg-[#0D274A]/85"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                    <p className="text-xs leading-relaxed text-[#0B1F3B] dark:text-[#F5F7FA]">
                      Finished <strong>{recentlyVisitedPrompt.stopName}</strong>? You have free
                      time — explore nearby parks, town squares, shaded rest spots, or a local
                      theatre.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceTab('free_time');
                        setRecentlyVisitedPrompt(null);
                      }}
                      className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#132E54] motion-safe:active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Open Free Time Explorer
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecentlyVisitedPrompt(null)}
                      aria-label="Dismiss free time suggestion"
                      className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-[#00D4FF]/35 text-[#0B1F3B] transition-colors hover:bg-[#00D4FF]/15 dark:text-[#00D4FF]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
              <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                {/* AI Curated Itinerary & Packing Assistant Banner */}
                <div className="voyexa-royal-card rounded-2xl p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                        <Sparkles className="h-3.5 w-3.5" />
                        VOYEXA AI Trip Assistant
                      </p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        Generate personalized daily stops or a weather-aware packing checklist for your {activeTrip.budgetTier.toLowerCase()} trip. All outputs are clearly labeled AI Suggestion.
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleGenerateAiItinerary}
                        disabled={aiLoading}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                      >
                        <Sparkles className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                        {aiLoading ? 'Curating Itinerary...' : 'Generate AI Itinerary'}
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerateAiPackingList}
                        disabled={packingLoading}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-300/80 dark:border-[#274878] bg-white dark:bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] whitespace-nowrap shrink-0 shadow-sm transition-all hover:bg-slate-50 active:scale-95 dark:hover:bg-[#183864] disabled:opacity-60"
                      >
                        <Luggage className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                        {packingLoading ? 'Building List...' : 'Generate Packing List'}
                      </button>
                    </div>
                  </div>
                  {aiLoading && <ItinerarySkeleton />}
                  {!aiLoading && aiSummary && (
                    <p className="mt-3 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3.5 text-xs leading-relaxed text-[#0B1F3B] dark:text-[#F5F7FA]">
                      <span className="font-semibold">AI Suggestion Overview:</span> {aiSummary}
                    </p>
                  )}
                  {aiError && (
                    <p className="mt-3 rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                      {aiError}
                    </p>
                  )}
                </div>

                {/* Interactive Offline Packing Checklist */}
                <TripPackingPanel
                  tripId={activeTrip.id}
                  destinationName={activeDestination?.name ?? activeTrip.destinationId}
                  items={activeTripPackingItems}
                  meta={packingMetaByTrip[activeTrip.id]}
                  weather={activeDestinationWeather}
                  loading={packingLoading}
                  error={packingError}
                  onGeneratePackingList={handleGenerateAiPackingList}
                  onToggleItem={onTogglePackingItem}
                  onAddManualItem={onAddPackingItem}
                  onDeleteItem={onDeletePackingItem}
                  onClearPackedToggle={(packed) => onBulkTogglePackingItems(activeTrip.id, packed)}
                />

                {/* Day Selector Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  {Array.from({ length: tripDaysCount }, (_, idx) => idx + 1).map((dayNum) => {
                    const count = activeTripItems.filter((i) => i.dayNumber === dayNum).length;
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() => setActiveDay(dayNum)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                          activeDay === dayNum
                            ? 'bg-[#0B1F3B] text-white'
                            : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864]'
                        }`}
                      >
                        Day {dayNum} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Day Stops List */}
                <div className="voyexa-royal-card rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        Day {activeDay} Schedule
                      </h3>
                      {lastRouteSummary &&
                        lastRouteSummary.tripId === activeTrip.id &&
                        lastRouteSummary.dayNumber === activeDay && (
                          <p className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                            Offline loop: {lastRouteSummary.totalKm.toFixed(1)} km
                            {lastRouteSummary.savedKm > 0
                              ? ` · Saved ${lastRouteSummary.savedKm.toFixed(1)} km`
                              : ' · Already optimal order'}
                          </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePlayDayAudioGuide}
                        aria-label={`Play audio guide for Day ${activeDay}`}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#0B1F3B]/90 px-4 py-2 text-xs font-bold text-white shadow-xs backdrop-blur-md transition-all hover:bg-[#132E54] active:scale-95 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                      >
                        <Headphones className="h-4 w-4 text-[#00D4FF]" />
                        <span>Play Audio Guide</span>
                      </button>

                      {onReorderDayItems && (
                        <button
                          type="button"
                          disabled={dayItems.length < 2 || optimizingRoute}
                          onClick={async () => {
                            if (!activeTrip || dayItems.length < 2 || optimizingRoute) return;
                            setOptimizingRoute(true);
                            try {
                              await new Promise((resolve) => window.setTimeout(resolve, 320));
                              const result = optimizeDayRoute(dayItems, places);
                              if (result.geocodedCount < 2) {
                                onToast(
                                  'Add at least 2 mapped destination places to optimize this day’s route.'
                                );
                                return;
                              }
                              await onReorderDayItems(
                                activeTrip.id,
                                activeDay,
                                result.orderedItems
                              );
                              setLastRouteSummary({
                                tripId: activeTrip.id,
                                dayNumber: activeDay,
                                savedKm: result.savedKm,
                                totalKm: result.optimizedDistanceKm,
                              });
                              onToast('Route optimized to save travel time!');
                            } finally {
                              setOptimizingRoute(false);
                            }
                          }}
                          aria-label={`Optimize route for Day ${activeDay}`}
                          className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-4 py-2 text-xs font-bold text-[#0B1F3B] shadow-xs backdrop-blur-md transition-all hover:bg-[#00D4FF]/22 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                        >
                          <Route className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                          <span>
                            {optimizingRoute ? 'Calculating optimal route...' : 'Optimize Route'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stage 3R: Smart Weather Itinerary Alert (Offline-Safe Cached Weather) */}
                  {dayWeatherAlert && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3.5 text-amber-950 backdrop-blur-md dark:border-amber-400/40 dark:bg-amber-950/45 dark:text-amber-100"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-snug text-amber-950 dark:text-amber-100">
                            ⚠️ {dayWeatherAlert.headline}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-200/85">
                            {dayWeatherAlert.detail} · Cached weather ({dayWeatherAlert.source})
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {onApplyRescheduledItems && activeTrip && (
                          <button
                            type="button"
                            onClick={() => setRescheduleModalOpen(true)}
                            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl border border-[#00D4FF]/55 bg-[#00D4FF]/18 px-4 py-2 text-xs font-bold text-[#0B1F3B] shadow-xs backdrop-blur-md transition-all hover:bg-[#00D4FF]/28 active:scale-95 dark:border-[#00D4FF]/50 dark:bg-[#00D4FF]/20 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/30"
                          >
                            <CalendarClock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                            Smart Reschedule
                          </button>
                        )}
                        {onOpenAiConcierge && (
                          <button
                            type="button"
                            onClick={() => onOpenAiConcierge(dayWeatherAlert.indoorSwapPrompt)}
                            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#132E54] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                            Suggest Indoor Swaps
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {optimizingRoute && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="mt-3 overflow-hidden rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/10 px-4 py-3 dark:bg-[#0D274A]/90"
                    >
                      <p className="text-xs font-semibold text-[#0B1F3B] dark:text-[#00D4FF]">
                        Calculating optimal route... (100% offline Haversine distance sorting)
                      </p>
                      <div className="voyexa-shimmer mt-2 h-1.5 w-full rounded-full" />
                    </div>
                  )}

                  {dayItems.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                      No stops scheduled for Day {activeDay} yet. Add a place below or run the AI Curated Planner.
                    </p>
                  ) : (
                    <ol className="mt-4 space-y-3">
                      {dayItems.map((item, idx) => (
                        <li
                          key={item.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 sm:flex-row sm:items-start"
                        >
                          <div className="flex min-w-0 flex-1 gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B1F3B] font-mono text-xs font-bold text-[#00D4FF]">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="break-words font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {item.title}
                              </p>
                              <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                                <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                  {item.startTime}
                                </span>{' '}
                                · {item.itemType}
                                {item.source ? ` · Source: ${item.source}` : ''}
                                {activeTrip.isShared && item.addedByName
                                  ? ` · Added by ${item.addedByName}`
                                  : ''}
                              </p>
                              {item.notes && (
                                <p className="mt-1.5 break-words text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                  {item.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1">
                            {(() => {
                              const linkedPlace =
                                (item.placeId
                                  ? places.find((p) => p.id === item.placeId)
                                  : places.find(
                                      (p) =>
                                        p.destinationId === activeTrip.destinationId &&
                                        p.name.toLowerCase() === item.title.toLowerCase()
                                    )) ?? null;
                              if (
                                !linkedPlace ||
                                !isPartnerBookablePlace(linkedPlace) ||
                                !onOpenPartnerBooking
                              ) {
                                return null;
                              }
                              return (
                                <button
                                  type="button"
                                  onClick={() => onOpenPartnerBooking(linkedPlace, activeTrip.id)}
                                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1 rounded-lg bg-[#00D4FF] px-2.5 py-1.5 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#38E1FF] active:scale-95"
                                >
                                  <Ticket className="h-3.5 w-3.5" />
                                  Book Now
                                </button>
                              );
                            })()}
                            {onToggleItineraryItemVisited && (
                              <button
                                type="button"
                                onClick={() => {
                                  const willBeVisited = !item.visited;
                                  onToggleItineraryItemVisited(item.id);
                                  if (willBeVisited) {
                                    setRecentlyVisitedPrompt({
                                      tripId: activeTrip.id,
                                      stopName: item.title,
                                    });
                                  } else if (recentlyVisitedPrompt?.stopName === item.title) {
                                    setRecentlyVisitedPrompt(null);
                                  }
                                }}
                                aria-pressed={Boolean(item.visited)}
                                aria-label={
                                  item.visited
                                    ? `Mark ${item.title} as not visited`
                                    : `Mark ${item.title} as visited`
                                }
                                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors motion-safe:active:scale-95 ${
                                  item.visited
                                    ? 'border-[#00D4FF]/65 bg-[#00D4FF]/18 text-[#0B1F3B] dark:border-[#00D4FF]/65 dark:bg-[#00D4FF]/20 dark:text-[#00D4FF]'
                                    : 'border-slate-200/90 bg-white/80 text-slate-600 hover:bg-slate-100 dark:border-[#1E3A63] dark:bg-[#112A4D]/80 dark:text-slate-300 dark:hover:bg-[#183864]'
                                }`}
                              >
                                <Check
                                  className={`h-3.5 w-3.5 ${
                                    item.visited
                                      ? 'text-[#0284C7] dark:text-[#00D4FF]'
                                      : 'text-slate-400'
                                  }`}
                                />
                                <span>{item.visited ? 'Visited' : 'Mark Visited'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onMoveItineraryItem(item.id, 'up')}
                              disabled={idx === 0}
                              aria-label="Move stop up"
                              className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864] disabled:opacity-35"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveItineraryItem(item.id, 'down')}
                              disabled={idx === dayItems.length - 1}
                              aria-label="Move stop down"
                              className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864] disabled:opacity-35"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <select
                              aria-label="Move stop to another day"
                              value={item.dayNumber}
                              onChange={(e) => onChangeItemDay(item.id, Number(e.target.value))}
                              className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2 py-1 text-xs font-medium text-[#0B1F3B] dark:text-[#F5F7FA]"
                            >
                              {Array.from({ length: tripDaysCount }, (_, i) => i + 1).map((d) => (
                                <option key={d} value={d}>
                                  D{d}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onDeleteItineraryItem(item.id)}
                              aria-label="Remove stop"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}

                  {/* Add Manual / Saved Stop Form */}
                  <form
                    onSubmit={handleAddStopSubmit}
                    className="mt-5 space-y-3 border-t border-slate-200 dark:border-[#1E3A63] pt-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Add Stop to Day {activeDay}
                      </p>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        Offline Haversine sorting uses catalog coordinates ($0)
                      </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <select
                        value={quickPlaceId}
                        onChange={(e) => {
                          setQuickPlaceId(e.target.value);
                          const p = destinationQuickPlaces.find((x) => x.id === e.target.value);
                          if (p) setStopTitle(p.name);
                        }}
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                      >
                        <option value="">Pick saved or destination place (optional)</option>
                        {destinationQuickPlaces.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.category})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={stopTitle}
                        onChange={(e) => setStopTitle(e.target.value)}
                        placeholder="Stop title or custom note"
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <select
                        value={stopType}
                        onChange={(e) => setStopType(e.target.value as ItineraryItem['itemType'])}
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                      >
                        <option value="Attraction">Attraction</option>
                        <option value="Meal">Meal</option>
                        <option value="Accommodation">Accommodation</option>
                        <option value="Transport">Transport</option>
                        <option value="Activity">Activity</option>
                        <option value="Note">Note</option>
                      </select>
                      <input
                        type="time"
                        value={stopTime}
                        onChange={(e) => setStopTime(e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143058]"
                      >
                        Add to Day {activeDay}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={stopNotes}
                      onChange={(e) => setStopNotes(e.target.value)}
                      placeholder="Optional practical notes (transit tip, opening reminder...)"
                      className="w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </form>
                </div>
              </div>

              {/* Adjacent Day Route Map */}
              <div className="lg:col-span-5">
                <div className="sticky top-20 overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D]">
                  <div className="border-b border-slate-100 dark:border-[#1E3A63] px-4 py-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                      <MapPin className="h-3.5 w-3.5" />
                      Day {activeDay} Route Map
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Numbered markers connect in itinerary order.
                    </p>
                  </div>
                  <TripDayMiniMap
                    items={dayItems}
                    fallbackLat={activeDestination?.latitude ?? 35.0116}
                    fallbackLon={activeDestination?.longitude ?? 135.7681}
                    preferredLanguage={profile.preferredLanguage}
                    theme={theme}
                    stealthMode={stealthMode}
                  />
                </div>
              </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 1B: FREE TIME EXPLORER (100% OFFLINE EDITORIAL) */}
          {workspaceTab === 'free_time' && (
            <FreeTimeExplorerCard
              trip={activeTrip}
              destination={activeDestination}
              places={places}
              itineraryItems={activeTripItems}
              activeDay={activeDay}
              tripDaysCount={tripDaysCount}
              onAddSpotToDay={(spot: FreeTimeSpot, dayNumber: number) => {
                const existingCount = activeTripItems.filter(
                  (i) => i.dayNumber === dayNumber
                ).length;
                const newItem: ItineraryItem = {
                  id: `itm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  tripId: activeTrip.id,
                  title: spot.name,
                  itemType: spot.category === 'Theatre & Performance' ? 'Activity' : 'Attraction',
                  dayNumber,
                  sortOrder: existingCount,
                  startTime: spot.category === 'Theatre & Performance' ? '18:30' : '15:00',
                  notes: spot.bookingHint
                    ? `${spot.editorialNote} ${spot.bookingHint}`
                    : `${spot.editorialNote} Quiet tip: ${spot.quietTip}`,
                  latitude: spot.latitude,
                  longitude: spot.longitude,
                  source: 'Editorial',
                };
                onAddItineraryItem(newItem);
                onToast(`Added ${spot.name} to Day ${dayNumber} (Editorial · offline).`);
              }}
              onShowSpotOnMap={(destinationId, spotId) => {
                if (onShowFreeTimeOnMap) {
                  onShowFreeTimeOnMap(destinationId, spotId);
                } else {
                  onToast('Open the Global Map and toggle "Free Time Spots" to inspect this pin.');
                }
              }}
            />
          )}

          {/* SUB-TAB 3: TRAVEL JOURNAL (DURING TRAVELLING) */}
          {workspaceTab === 'journal' && (
            <TripJournalPanel
              trip={activeTrip}
              destination={activeDestination}
              destinationName={activeDestination?.name ?? activeTrip.destinationId}
              itineraryItems={activeTripItems}
              weatherSnapshot={weatherCache[activeTrip.destinationId] ?? null}
              preferredLanguage={profile.preferredLanguage}
              entries={journalEntries}
              timeCapsules={timeCapsules}
              missionPersona={profile.missionPersona}
              isOnline={isOnline}
              isCloudSignedIn={isCloudSignedIn}
              onSaveEntry={onSaveJournalEntry}
              onUnlockResearchEntry={onUnlockResearchEntry}
              onDeleteEntry={onDeleteJournalEntry}
              onSaveTimeCapsule={onSaveTimeCapsule}
              onDeleteTimeCapsule={onDeleteTimeCapsule}
              onToast={onToast}
            />
          )}

          {/* SUB-TAB 2: MULTI-CURRENCY BUDGET & FX */}
          {workspaceTab === 'budget' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                {/* Budget Cap Overview */}
                <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Destination Spending Progress
                      </p>
                      <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {activeTrip.currency} {totalSpentBase.toFixed(2)}{' '}
                        <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                          / {activeTrip.budgetLimit.toLocaleString()} cap
                        </span>
                      </p>
                    </div>
                    <span
                      className={`font-mono text-sm font-bold ${
                        totalSpentBase > activeTrip.budgetLimit ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {budgetPercent}% used
                    </span>
                  </div>
                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0E2444]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        totalSpentBase > activeTrip.budgetLimit ? 'bg-red-500' : 'bg-[#0284C7]'
                      }`}
                      style={{ width: `${budgetPercent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Remaining budget:{' '}
                    <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {activeTrip.currency}{' '}
                      {(activeTrip.budgetLimit - totalSpentBase).toFixed(2)}
                    </span>
                  </p>

                  {/* Estimated Flight Savings Summary Row */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3.5 dark:border-[#1E3A63]">
                    <div>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Flight Price Watcher · Est. Savings (Sandbox)
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                        USD {activeTripFlightSavings.totalSavingsUsd.toLocaleString()} saved ·{' '}
                        {activeTripFlightSavings.triggeredAlertCount} of{' '}
                        {activeTripFlightSavings.activeWatchCount} alerts below threshold
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('reservations')}
                      className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#0284C7]/35 bg-[#00D4FF]/10 px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-colors hover:bg-[#00D4FF]/20 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]"
                    >
                      <TrendingDown className="h-3.5 w-3.5" />
                      Manage Fare Alerts
                    </button>
                  </div>
                </div>

                {/* Log Multi-Currency Expense */}
                <form
                  onSubmit={handleAddExpenseSubmit}
                  className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6"
                >
                  <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Log Expense (Auto-Converts to {activeTrip.currency})
                  </h3>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <input
                      ref={expenseTitleInputRef}
                      type="text"
                      required
                      value={expTitle}
                      onChange={(e) => setExpTitle(e.target.value)}
                      placeholder="Expense description (e.g., Shinkansen ticket)"
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as Expense['category'])}
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    >
                      <option value="Accommodation">Accommodation</option>
                      <option value="Food & Dining">Food & Dining</option>
                      <option value="Transport">Transport</option>
                      <option value="Activities">Activities</option>
                      <option value="Gear & Shopping">Gear & Shopping</option>
                      <option value="Other">Other</option>
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={expAmount}
                        onChange={(e) => setExpAmount(e.target.value)}
                        placeholder="Amount"
                        className="w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                      />
                      <select
                        value={expCurrency}
                        onChange={(e) => setExpCurrency(e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-2.5 font-mono text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
                      >
                        {SUPPORTED_CURRENCIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      FX Source: {fxRates.source} ({fxRates.date})
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={receiptScanning}
                        onClick={() => receiptInputRef.current?.click()}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-[#0284C7]/40 bg-[#00D4FF]/12 px-4 py-2 text-sm font-semibold text-[#0B1F3B] backdrop-blur-md transition-all hover:bg-[#00D4FF]/22 active:scale-95 disabled:opacity-60 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                      >
                        <Camera className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                        {receiptScanning ? 'Scanning Receipt...' : 'Scan Receipt'}
                      </button>
                      <input
                        ref={receiptInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        onChange={handleReceiptPhotoSelect}
                        className="hidden"
                      />
                      <button
                        type="submit"
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                      >
                        Add Expense
                      </button>
                    </div>
                  </div>

                  {receiptScanning && (
                    <div
                      aria-live="polite"
                      className="mt-3 space-y-2 rounded-xl border border-[#0284C7]/25 bg-[#F5F7FA]/85 p-3.5 backdrop-blur-md dark:border-[#00D4FF]/25 dark:bg-[#0B1F3B]/75"
                    >
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                        Stripping EXIF &amp; scanning receipt total...
                      </p>
                      <div className="voyexa-skeleton h-4 w-full rounded-lg" />
                      <div className="voyexa-skeleton h-4 w-2/3 rounded-lg" />
                    </div>
                  )}

                  {receiptNotice && !receiptScanning && (
                    <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-amber-300/70 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
                      <span>{receiptNotice}</span>
                      <button
                        type="button"
                        onClick={() => setReceiptNotice(null)}
                        aria-label="Dismiss receipt notice"
                        className="shrink-0 text-amber-700 hover:text-amber-950 dark:text-amber-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </form>

                {/* Expense Ledger */}
                <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                  <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Recorded Expenses ({tripExpenses.length})
                  </h3>
                  {tripExpenses.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No expenses logged for this trip yet.</p>
                  ) : (
                    <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                      {tripExpenses.map((exp) => (
                        <div key={exp.id} className="flex items-center justify-between gap-4 py-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]" title={exp.title}>
                              {exp.title}
                            </p>
                            <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                              {exp.category} · {exp.date} · Original{' '}
                              <span className="font-mono">
                                {exp.currencyOriginal} {exp.amountOriginal.toLocaleString()}
                              </span>
                              {activeTrip.isShared && exp.paidByName
                                ? ` · Paid by ${exp.paidByName}`
                                : ''}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className="font-mono text-sm font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                              {exp.currencyBase} {exp.amountConverted.toFixed(2)}
                            </span>
                            {(!activeTrip.isShared ||
                              isActiveTripOwner ||
                              !exp.paidByUid ||
                              exp.paidByUid === currentUserId) && (
                              <button
                                type="button"
                                onClick={() => onDeleteExpense(exp.id)}
                                aria-label="Delete expense"
                                className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Full Quick Currency Converter & Carbon Footprint */}
              <div className="space-y-6 lg:col-span-5">
                {fxRefreshing && (
                  <div className="voyexa-royal-card rounded-2xl p-4">
                    <FxRateSkeleton />
                  </div>
                )}
                <QuickCurrencyWidget
                  idPrefix="budget-fx"
                  fxRates={fxRates}
                  defaultFromCurrency={profile.baseCurrency || activeTrip.currency}
                  defaultToCurrency={
                    activeTrip.currency !== (profile.baseCurrency || activeTrip.currency)
                      ? activeTrip.currency
                      : undefined
                  }
                  isOnline={isOnline}
                  onRefreshFx={async () => {
                    setFxRefreshing(true);
                    try {
                      await onRefreshFx('USD');
                    } finally {
                      setFxRefreshing(false);
                    }
                  }}
                  currencyAlerts={currencyAlerts}
                  onSaveCurrencyAlert={onSaveCurrencyAlert}
                />

                {/* Stage 4A: Offline Travel Footprint & Carbon Comparison Card */}
                <TravelFootprintCard
                  trip={activeTrip}
                  destination={activeDestination}
                  destinations={destinations}
                  onOpenAiConcierge={onOpenAiConcierge}
                />

                <ExpenseCategoryBreakdownCard
                  currency={activeTrip.currency}
                  budgetLimit={activeTrip.budgetLimit}
                  tripExpenses={tripExpenses}
                  onFocusLogExpense={() => {
                    expenseTitleInputRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                    expenseTitleInputRef.current?.focus();
                  }}
                >
                  {activeTrip.isShared && payerBreakdown.length > 0 && (
                    <div className="mt-5 border-t border-slate-100 dark:border-[#1E3A63] pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                        Shared Group Split Summary
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">
                        Even split ({activeTrip.memberUids?.length ?? 1} collaborator
                        {(activeTrip.memberUids?.length ?? 1) === 1 ? '' : 's'}):{' '}
                        <span className="font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {activeTrip.currency}{' '}
                          {(
                            totalSpentBase / Math.max(1, activeTrip.memberUids?.length ?? 1)
                          ).toFixed(2)}{' '}
                          / person
                        </span>
                      </p>
                      <div className="mt-2.5 space-y-1.5">
                        {payerBreakdown.map(([memberName, paidAmt]) => (
                          <div
                            key={memberName}
                            className="flex justify-between text-xs text-slate-700 dark:text-slate-200"
                          >
                            <span className="truncate pr-2">{memberName}</span>
                            <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              Paid {activeTrip.currency} {paidAmt.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setWorkspaceTab('group')}
                        className="voyexa-tap mt-3 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-3 py-2 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:text-[#00D4FF]"
                      >
                        Open Settle Up Dashboard
                      </button>
                    </div>
                  )}

                  {monthlyInsights.length > 0 && (
                    <div className="mt-5 border-t border-slate-100 dark:border-[#1E3A63] pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Monthly Travel Spend
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {monthlyInsights.map(([month, total]) => (
                          <div key={month} className="flex justify-between font-mono text-xs text-slate-700 dark:text-slate-200">
                            <span>{month}</span>
                            <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              {activeTrip.currency} {total.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </ExpenseCategoryBreakdownCard>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: SHARED GROUP TRIPS & REAL-TIME CO-EDITING */}
          {workspaceTab === 'group' && (
            <div className="grid gap-6 lg:grid-cols-12">
              {!activeTrip.isShared ? (
                <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6 lg:col-span-8">
                  <div className="flex items-start gap-3">
                    <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                        Real-Time Group Collaboration
                      </p>
                      <h3 className="mt-0.5 font-display text-xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        Convert “{activeTrip.name}” into a Shared Group Trip
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        Enable real-time itinerary stop co-editing and shared multi-currency expense tracking with invited co-travellers. All existing stops ({activeTripItems.length}) and expenses ({tripExpenses.length}) will sync automatically inside a participant-private cloud room.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4">
                      <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">Participant-Private Rules</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        Only active trip members can read or edit stops and expenses. Invite codes cannot be scraped or listed publicly, and owners can lock or rotate codes anytime.
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4">
                      <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">Minor-Safe Cohort Isolation</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        Enforced directly in Firestore security rules: adult (18+) and minor (&lt;18) accounts remain strictly separated with zero opt-in bypass.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={!isCloudSignedIn || !isOnline || collabBusy}
                      onClick={async () => {
                        setCollabBusy(true);
                        try {
                          await onConvertTripToShared(activeTrip);
                        } finally {
                          setCollabBusy(false);
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143058] disabled:opacity-50"
                    >
                      <Users className="h-4 w-4 text-[#00D4FF]" />
                      {collabBusy ? 'Enabling Group Sync...' : 'Enable Group Co-Editing'}
                    </button>
                    {!isCloudSignedIn && (
                      <p className="text-xs font-medium text-amber-800">
                        Sign in with Google from Profile to enable cloud group co-editing.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-5 lg:col-span-6">
                    {/* Private Invite Code Card */}
                    <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                            Secret Group Invite Code
                          </p>
                          <h3 className="mt-0.5 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            Invite Co-Travellers
                          </h3>
                        </div>
                        <span
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                            activeTrip.containsMinor
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {activeTrip.containsMinor ? 'Minor Peer-Only (<18)' : 'Adult-Only (18+)'}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-4 py-3">
                        <div>
                          <p className="font-mono text-lg font-bold tracking-wider text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {activeTrip.inviteCode || 'VYX-ACTIVE'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {activeTrip.inviteEnabled
                              ? 'Invites open — verified same-cohort users can join with this code'
                              : 'Invites locked — no new collaborators can join'}
                          </p>
                        </div>
                        {activeTrip.inviteCode && (
                          <button
                            type="button"
                            onClick={() => handleCopyInviteCode(activeTrip.inviteCode!)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#143058]"
                          >
                            {copiedInvite ? (
                              <Check className="h-3.5 w-3.5 text-[#00D4FF]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#00D4FF]" />
                            )}
                            {copiedInvite ? 'Copied' : 'Copy Code'}
                          </button>
                        )}
                      </div>

                      {isActiveTripOwner && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={collabBusy}
                            onClick={async () => {
                              setCollabBusy(true);
                              try {
                                await onToggleSharedTripInvite(
                                  activeTrip,
                                  !activeTrip.inviteEnabled
                                );
                              } finally {
                                setCollabBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864] disabled:opacity-50"
                          >
                            {activeTrip.inviteEnabled ? (
                              <>
                                <Lock className="h-3.5 w-3.5 text-amber-600" />
                                Lock Invites
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                                Re-Open Invites
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={collabBusy}
                            onClick={async () => {
                              setCollabBusy(true);
                              try {
                                await onRotateSharedTripInviteCode(activeTrip);
                              } finally {
                                setCollabBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864] disabled:opacity-50"
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                            Rotate Code
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Active Collaborators List */}
                    <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                      <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        Active Collaborators ({activeTrip.memberUids?.length ?? 1} / 20)
                      </h3>
                      <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                        {(activeTrip.memberUids ?? []).map((uid, idx) => {
                          const memberName = activeTrip.memberNames?.[idx] ?? 'Collaborator';
                          const isOwnerRow = uid === activeTrip.ownerId;
                          const isMe = uid === currentUserId;
                          return (
                            <div
                              key={uid}
                              className="flex items-center justify-between gap-3 py-3"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                  {memberName} {isMe ? '(You)' : ''}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {isOwnerRow
                                    ? 'Trip Owner · Full invite & collaborator controls'
                                    : 'Co-Editor · Real-time stops & expense sync'}
                                </p>
                              </div>
                              {isActiveTripOwner && !isOwnerRow && (
                                <button
                                  type="button"
                                  disabled={collabBusy}
                                  onClick={async () => {
                                    setCollabBusy(true);
                                    try {
                                      await onRemoveTripCollaborator(activeTrip, uid);
                                    } finally {
                                      setCollabBusy(false);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-500/40 px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 disabled:opacity-50"
                                >
                                  <UserMinus className="h-3.5 w-3.5" />
                                  Remove
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Live Directory Direct Invite & Child-Safety Notice */}
                  <div className="space-y-5 lg:col-span-6">
                    {userIsMinor || activeTrip.containsMinor ? (
                      <div className="rounded-2xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 p-6">
                        <div className="flex items-start gap-3">
                          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                          <div>
                            <h3 className="font-display text-base font-bold text-amber-950">
                              Minor-Safe Group Collaboration Active
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
                              Under VOYEXA Permanent Child-Safety Rule #7, under-18 group trips are strictly limited to peer minor accounts. Public adult traveller discovery is disabled, and Firestore security rules automatically reject any adult attempt to join this trip.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : isActiveTripOwner ? (
                      <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                        <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          <UserPlus className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                          Quick-Add Verified Adult Travellers
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          Add public adult (18+) VOYEXA travellers directly. Database rules independently verify same-cohort eligibility before granting access.
                        </p>

                        {invitableAdultPeers.length === 0 ? (
                          <p className="mt-4 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 text-xs text-slate-600 dark:text-slate-300">
                            No additional public adult travellers are online to quick-add yet. Share your secret invite code on the left so co-travellers can join directly.
                          </p>
                        ) : (
                          <div className="mt-4 space-y-2.5">
                            {invitableAdultPeers.slice(0, 8).map((peer) => (
                              <div
                                key={peer.uid}
                                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                    {peer.displayName}
                                  </p>
                                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                    {peer.username} · {peer.roleLabel}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={collabBusy}
                                  onClick={async () => {
                                    setCollabBusy(true);
                                    try {
                                      await onAddTripCollaborator(activeTrip, peer);
                                    } finally {
                                      setCollabBusy(false);
                                    }
                                  }}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0B1F3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#143058] disabled:opacity-50"
                                >
                                  <UserPlus className="h-3.5 w-3.5 text-[#00D4FF]" />
                                  Add
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                        <div className="flex items-start gap-3">
                          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                          <div>
                            <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              Live Co-Editing Active
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                              Any itinerary stops you add, reorder, or move—and any multi-currency expenses you log—sync in real time to all {activeTrip.memberUids?.length ?? 1} group members.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Stage 3Q: Offline Group Debt Settlement ("Settle Up") */}
                  <GroupDebtSettlementCard
                    trip={activeTrip}
                    expenses={tripExpenses}
                    fxRates={fxRates}
                    fallbackMemberName={profile.displayName}
                    onJumpToBudget={() => setWorkspaceTab('budget')}
                    onToast={onToast}
                  />

                  {/* Stage 3M: Real-Time Proposed Stops & Group Voting */}
                  {onProposeSharedStop && onVoteSharedStop && onDeleteProposedStop && (
                    <GroupProposedStopsPanel
                      trip={activeTrip}
                      totalDays={Math.max(
                        1,
                        Math.round(
                          (new Date(activeTrip.returnDate).getTime() -
                            new Date(activeTrip.departureDate).getTime()) /
                            (1000 * 60 * 60 * 24)
                        ) + 1
                      )}
                      currentUserId={currentUserId || profile.id}
                      currentUserName={profile.displayName}
                      destinationPlaces={places.filter(
                        (p) => p.destinationId === activeTrip.destinationId
                      )}
                      proposedStops={proposedStops}
                      onProposeStop={onProposeSharedStop}
                      onVoteStop={onVoteSharedStop}
                      onDeleteProposedStop={onDeleteProposedStop}
                      onPromoteToItinerary={onAddItineraryItem}
                    />
                  )}
                </>
              )}
            </div>
          )}

          {/* SUB-TAB 1B: SMART PRE-DEPARTURE CHECKLIST */}
          {workspaceTab === 'checklist' && (
            <PreDepartureChecklistPanel
              trip={activeTrip}
              tasks={preDepartureTasks}
              isCloudSignedIn={isCloudSignedIn}
              onToggleTask={(taskId) => onTogglePreDepartureTask?.(taskId)}
              onAddTask={(tripId, title) => onAddPreDepartureTask?.(tripId, title)}
              onDeleteTask={(taskId) => onDeletePreDepartureTask?.(taskId)}
              onSeedDefaultTasks={(tripId) => onSeedPreDepartureTasks?.(tripId)}
              onClearTasks={(tripId) => onClearPreDepartureTasks?.(tripId)}
              onResetTasks={(tripId) => onResetPreDepartureTasks?.(tripId)}
            />
          )}

          {/* SUB-TAB 4: CONCIERGE SANDBOX RESERVATIONS (DEC-17 · 0% COMMISSION) */}
          {workspaceTab === 'reservations' && (
            <TripReservationsPanel
              trip={activeTrip}
              reservations={sandboxReservations}
              bookablePlaces={places.filter(
                (p) =>
                  p.destinationId === activeTrip.destinationId &&
                  p.listingStatus === 'Published' &&
                  isPartnerBookablePlace(p)
              )}
              flightWatches={activeTripFlightWatches}
              fxRates={fxRates}
              displayCurrency={profile.baseCurrency || activeTrip.currency || 'USD'}
              onUpdateFlightWatches={handleUpdateActiveTripFlightWatches}
              onBookWatchedFlight={
                onOpenPartnerBooking ? handleBookWatchedFlight : undefined
              }
              onToast={onToast}
              onOpenPartnerBooking={
                onOpenPartnerBooking
                  ? (place) => onOpenPartnerBooking(place, activeTrip.id)
                  : undefined
              }
              onDeleteReservation={(reservationId) =>
                onDeleteSandboxReservation?.(reservationId)
              }
            />
          )}

          {/* SUB-TAB 5: ENCRYPTED TRAVEL VAULT & PORTABLE BACKUP */}
          {workspaceTab === 'vault' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-6">
                <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        Local AES-GCM-256 Travel Vault
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        Documents and travel photos are encrypted in your browser using Web Crypto PBKDF2 + AES-GCM before saving to IndexedDB. Your passphrase never leaves your device.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Vault & Backup Passphrase
                    </label>
                    <input
                      type="password"
                      value={vaultPassphrase}
                      onChange={(e) => setVaultPassphrase(e.target.value)}
                      placeholder="Enter passphrase to encrypt, decrypt, or export..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>

                  {vaultError && (
                    <p className="mt-3 rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                      {vaultError}
                    </p>
                  )}

                  <form onSubmit={handleSaveVaultDoc} className="mt-5 space-y-3 border-t border-slate-100 dark:border-[#1E3A63] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Add Encrypted Document or Memory Photo
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={vaultTitle}
                        onChange={(e) => setVaultTitle(e.target.value)}
                        placeholder="Title (e.g., Flight e-Ticket, Insurance Policy)"
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                      />
                      <select
                        value={vaultCategory}
                        onChange={(e) => setVaultCategory(e.target.value as VaultDocument['category'])}
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                      >
                        <option value="Ticket">Ticket</option>
                        <option value="Booking">Booking Confirmation</option>
                        <option value="Insurance">Travel Insurance</option>
                        <option value="Identity Note">Identity Reference Note</option>
                        <option value="Travel Photo">Protected Travel Photo</option>
                      </select>
                    </div>
                    <textarea
                      rows={3}
                      value={vaultSecretText}
                      onChange={(e) => setVaultSecretText(e.target.value)}
                      placeholder="Paste confirmation reference, emergency policy details, or private note..."
                      className="w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]">
                        <Upload className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        {vaultPhotoData ? 'EXIF-Stripped Photo Ready' : 'Attach Photo (Auto EXIF-Strip)'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleVaultPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={vaultBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058] disabled:opacity-60"
                      >
                        <Lock className="h-3.5 w-3.5 text-[#00D4FF]" />
                        {vaultBusy ? 'Encrypting...' : 'Encrypt & Store Locally'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Portable Encrypted Cross-Device Backup */}
                <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    <FileKey2 className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                    Portable Encrypted Cross-Device Sync (.voyexa.json)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Export all trips, itineraries, budgets, saved places, and encrypted vault items into a single password-encrypted bundle you can safely store in your preferred cloud drive or import on another device.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportEncryptedBackup}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#00D4FF]" />
                      Export Encrypted Backup
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-4 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]">
                      <Upload className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                      Import Encrypted Backup
                      <input
                        type="file"
                        accept=".json,.voyexa.json"
                        onChange={handleImportEncryptedBackup}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Stored Encrypted Vault Documents */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6 lg:col-span-6">
                <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  Stored Encrypted Documents ({vaultDocs.length})
                </h3>
                {vaultDocs.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                    No encrypted items stored yet. Enter a passphrase on the left to encrypt tickets, bookings, insurance notes, or sanitized travel photos.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {vaultDocs.map((doc) => {
                      const unlocked = decryptedMap[doc.id];
                      return (
                        <div
                          key={doc.id}
                          className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{doc.title}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {doc.category} · AES-GCM-256 · {new Date(doc.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {unlocked ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDecryptedMap((prev) => {
                                      const next = { ...prev };
                                      delete next[doc.id];
                                      return next;
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
                                >
                                  <Lock className="h-3 w-3" />
                                  Lock
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleDecryptDoc(doc)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3B] px-2.5 py-1 text-xs font-semibold text-white"
                                >
                                  <Unlock className="h-3 w-3 text-[#00D4FF]" />
                                  Decrypt
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteVaultDoc(doc.id)}
                                aria-label="Delete encrypted document"
                                className="rounded p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {unlocked ? (
                            <div className="mt-3 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-3">
                              {unlocked.mime.startsWith('image/') ? (
                                <img
                                  src={unlocked.text}
                                  alt={doc.title}
                                  className="max-h-56 rounded-lg object-contain"
                                />
                              ) : (
                                <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#0B1F3B] dark:text-[#F5F7FA]">
                                  {unlocked.text}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="mt-2 truncate font-mono text-[11px] text-slate-400">
                              Ciphertext: {doc.ciphertextBase64.slice(0, 48)}...
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Stage 4K: Saved Offline Culture Cheat Sheets in Trip Vault */}
              <div className="voyexa-royal-card rounded-2xl border border-[#00D4FF]/25 bg-white/85 p-6 backdrop-blur-md dark:border-[#00D4FF]/20 dark:bg-[#112A4D]/85 lg:col-span-12">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] dark:bg-[#00D4FF]/15">
                      <Globe2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        Offline Culture Coach Cheat Sheets
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        Saved offline in IndexedDB for zero-cost reading without internet access.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#00D4FF]/15 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                    {cultureCheatSheets.length} saved
                  </span>
                </div>

                {cultureCheatSheets.length === 0 ? (
                  <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500 dark:border-[#1E3A63] dark:text-slate-400">
                    No cultural cheat sheets saved yet. Open any destination in Explore and click{' '}
                    <strong>Culture Coach → Add to Trip Vault</strong> to keep greetings, tipping
                    rules, do&apos;s &amp; don&apos;ts, and local phrases ready offline.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {[...cultureCheatSheets]
                      .sort((a, b) => {
                        const aMatch =
                          a.tripId === activeTrip.id || a.destinationId === activeTrip.destinationId
                            ? 1
                            : 0;
                        const bMatch =
                          b.tripId === activeTrip.id || b.destinationId === activeTrip.destinationId
                            ? 1
                            : 0;
                        return bMatch - aMatch;
                      })
                      .map((sheet) => {
                        const matchesCurrentTrip =
                          sheet.tripId === activeTrip.id ||
                          sheet.destinationId === activeTrip.destinationId;
                        return (
                          <div
                            key={sheet.id}
                            className={`rounded-xl border p-4 ${
                              matchesCurrentTrip
                                ? 'border-[#00D4FF]/50 bg-[#F5F7FA]/90 dark:border-[#00D4FF]/40 dark:bg-[#0B1F3B]/80'
                                : 'border-slate-200 bg-[#F5F7FA] dark:border-[#1E3A63] dark:bg-[#0E2444]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                    {sheet.destinationName}, {sheet.country}
                                  </p>
                                  <span className="rounded-md bg-[#00D4FF]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0284C7] dark:text-[#00D4FF]">
                                    {sheet.source}
                                  </span>
                                  {matchesCurrentTrip && (
                                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                      This Trip
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                                  Saved {new Date(sheet.savedAt).toLocaleDateString()}
                                </p>
                              </div>
                              {onDeleteCultureCheatSheet && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteCultureCheatSheet(sheet.id)}
                                  aria-label={`Remove ${sheet.destinationName} cultural cheat sheet`}
                                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 active:scale-95 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>

                            <div className="mt-3 space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
                              <div>
                                <p className="font-semibold text-[#0B1F3B] dark:text-[#00D4FF]">
                                  Greetings &amp; Etiquette
                                </p>
                                <ul className="mt-1 space-y-1 leading-relaxed">
                                  {sheet.greetingsAndEtiquette.slice(0, 3).map((item, idx) => (
                                    <li key={idx}>• {item}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <p className="font-semibold text-[#0B1F3B] dark:text-[#00D4FF]">
                                  Tipping Rules
                                </p>
                                <ul className="mt-1 space-y-1 leading-relaxed">
                                  {sheet.tippingRules.slice(0, 2).map((item, idx) => (
                                    <li key={idx}>• {item}</li>
                                  ))}
                                </ul>
                              </div>
                              <div className="grid gap-2 sm:grid-cols-2">
                                <div className="rounded-lg bg-emerald-500/10 p-2.5">
                                  <p className="font-bold text-emerald-800 dark:text-emerald-300">
                                    Do&apos;s
                                  </p>
                                  <ul className="mt-1 space-y-1">
                                    {sheet.dos.slice(0, 3).map((item, idx) => (
                                      <li key={idx}>• {item}</li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="rounded-lg bg-rose-500/10 p-2.5">
                                  <p className="font-bold text-rose-800 dark:text-rose-300">
                                    Don&apos;ts
                                  </p>
                                  <ul className="mt-1 space-y-1">
                                    {sheet.donts.slice(0, 3).map((item, idx) => (
                                      <li key={idx}>• {item}</li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                              {sheet.localPhrases.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {sheet.localPhrases.slice(0, 4).map((p, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => {
                                        const res = speakLocalPhrase(p.phrase, p.lang || 'en-US');
                                        if (!res.ok) {
                                          onToast(
                                            res.error ||
                                              'Voice playback not supported on this browser.'
                                          );
                                        }
                                      }}
                                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#0B1F3B] transition hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                                    >
                                      <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                                      <span>
                                        {p.phrase}{' '}
                                        <span className="font-normal text-slate-500 dark:text-slate-300">
                                          ({p.meaning})
                                        </span>
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Stage 4M: Travel Legacy Vault (AES-GCM-256 Generational Memories) */}
              <div className="lg:col-span-12">
                <LegacyVaultCard
                  entries={legacyVaultEntries}
                  onAddEntry={(entry) => onAddLegacyVaultEntry?.(entry)}
                  onDeleteEntry={(entryId) => onDeleteLegacyVaultEntry?.(entryId)}
                  onToast={onToast}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Trip Modal */}
      {createOpen && (
        <div className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/65 p-4 backdrop-blur-md">
          <div className="voyexa-modal-panel max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200/80 dark:border-[#1E3A63] bg-white/95 dark:bg-[#112A4D]/95 p-6 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">Create a New Trip</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close create trip form"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTripSubmit} className="mt-5 space-y-4">
              {createError && (
                <p className="rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                  {createError}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Trip Name
                </label>
                <input
                  type="text"
                  required
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  placeholder="e.g., Spring Highland Loop in Ella"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Starting Location
                  </label>
                  <input
                    type="text"
                    value={startingLocation}
                    onChange={(e) => setStartingLocation(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Destination
                  </label>
                  <select
                    value={destId}
                    onChange={(e) => setDestId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}, {d.country}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Departure Date
                  </label>
                  <input
                    type="date"
                    required
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Return Date
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Travellers
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={travellers}
                    onChange={(e) => setTravellers(Number(e.target.value) || 1)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Budget Tier
                  </label>
                  <select
                    value={budgetTier}
                    onChange={(e) => setBudgetTier(e.target.value as Trip['budgetTier'])}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    <option value="Budget">Budget</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Luxury">Luxury</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cap Amount
                  </label>
                  <input
                    type="number"
                    min={50}
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(Number(e.target.value) || 500)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Currency
                  </label>
                  <select
                    value={tripCurrency}
                    onChange={(e) => setTripCurrency(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-2 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Interests (guides AI itinerary suggestions)
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {INTEREST_OPTIONS.map((interest) => {
                    const active = tripInterests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() =>
                          setTripInterests((prev) =>
                            active ? prev.filter((x) => x !== interest) : [...prev, interest]
                          )
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#0284C7] text-white'
                            : 'border border-slate-200 dark:border-[#1E3A63] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864]'
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Purpose
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value as Trip['purpose'])}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    <option value="Leisure">Leisure</option>
                    <option value="Adventure">Adventure</option>
                    <option value="Family">Family</option>
                    <option value="Workation">Workation</option>
                    <option value="Solo">Solo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Trip Notes
                  </label>
                  <input
                    type="text"
                    value={tripNotes}
                    onChange={(e) => setTripNotes(e.target.value)}
                    placeholder="Optional packing or pacing reminder"
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B1F3B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#143058]"
                >
                  Create Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Shared Group Trip Modal */}
      {joinOpen && (
        <div className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/65 p-4 backdrop-blur-md">
          <div className="voyexa-modal-panel w-full max-w-md rounded-2xl border border-slate-200/80 dark:border-[#1E3A63] bg-white/95 dark:bg-[#112A4D]/95 p-6 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                <KeyRound className="h-5 w-5 text-[#0284C7] dark:text-[#00D4FF]" />
                Join a Shared Group Trip
              </h2>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                aria-label="Close join group trip dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Enter the private invite code shared by your group organizer (for example,{' '}
              <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">VYX-7K4M-9P2Q</span>). Adult
              and minor cohorts are verified automatically before access is granted.
            </p>

            {!isCloudSignedIn && (
              <p className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 p-3 text-xs font-medium text-amber-800 dark:text-amber-300">
                Sign in with Google from the Profile tab first to join a cloud-synced group trip.
              </p>
            )}

            {joinError && (
              <p className="mt-3 rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                {joinError}
              </p>
            )}

            <form onSubmit={handleJoinTripSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Group Invite Code
                </label>
                <input
                  type="text"
                  required
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="VYX-XXXX-XXXX"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2.5 font-mono text-sm uppercase tracking-wider text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setJoinOpen(false)}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isCloudSignedIn || !isOnline || joinBusy}
                  className="rounded-lg bg-[#0B1F3B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#143058] disabled:opacity-50"
                >
                  {joinBusy ? 'Verifying...' : 'Join Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTrip && (
        <TripPosterModal
          isOpen={posterOpen}
          trip={activeTrip}
          destination={activeDestination}
          itineraryItems={activeTripItems}
          onClose={() => setPosterOpen(false)}
          onToast={onToast}
        />
      )}

      {activeTrip && (
        <ItineraryPrintExportModal
          isOpen={printExportOpen}
          trip={activeTrip}
          destination={activeDestination}
          itineraryItems={activeTripItems}
          places={places}
          expenses={expenses}
          packingItems={activeTripPackingItems}
          reservations={sandboxReservations}
          onClose={() => setPrintExportOpen(false)}
          onToast={onToast}
        />
      )}

      {activeTrip && dayWeatherAlert && onApplyRescheduledItems && (
        <SmartWeatherRescheduleModal
          isOpen={rescheduleModalOpen}
          tripId={activeTrip.id}
          destinationName={activeDestination?.name ?? activeTrip.destinationId}
          rainyDayNumber={activeDay}
          totalTripDays={tripDaysCount}
          weatherAlert={dayWeatherAlert}
          weatherSnapshot={activeDestinationWeather}
          allTripItems={activeTripItems}
          places={places}
          isOnline={isOnline}
          onApplyRescheduledItems={onApplyRescheduledItems}
          onClose={() => setRescheduleModalOpen(false)}
          onToast={onToast}
        />
      )}

      {activeTrip && receiptModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Expense from Scanned Receipt"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071426]/80 p-4 backdrop-blur-md"
        >
          <form
            onSubmit={handleAddExpenseSubmit}
            className="w-full max-w-lg rounded-3xl border border-white/15 bg-white/95 p-6 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                  AI Suggestion · EXIF Stripped
                </p>
                <h3 className="mt-1 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  Add Expense — Verify Receipt
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {scannedReceiptMeta?.disclaimer ??
                    'Review or edit the extracted merchant, total, currency, and category before saving.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModalOpen(false)}
                aria-label="Close scanned receipt modal"
                className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-[#183864] dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="scanned-exp-merchant"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Merchant / Expense Description
                </label>
                <input
                  id="scanned-exp-merchant"
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="scanned-exp-amount"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Amount
                  </label>
                  <input
                    id="scanned-exp-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="scanned-exp-currency"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Currency
                  </label>
                  <select
                    id="scanned-exp-currency"
                    value={expCurrency}
                    onChange={(e) => setExpCurrency(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="scanned-exp-category"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Category
                  </label>
                  <select
                    id="scanned-exp-category"
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as Expense['category'])}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  >
                    <option value="Accommodation">Accommodation</option>
                    <option value="Food & Dining">Food &amp; Dining</option>
                    <option value="Transport">Transport</option>
                    <option value="Activities">Activities</option>
                    <option value="Gear & Shopping">Gear &amp; Shopping</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="scanned-exp-date"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Date
                  </label>
                  <input
                    id="scanned-exp-date"
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReceiptModalOpen(false)}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:bg-[#183864]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2 text-sm font-bold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
              >
                Save Verified Expense
              </button>
            </div>
          </form>
        </div>
      )}

      <AudioGuidePlayer
        script={audioGuideScript}
        status={audioGuideStatus}
        onPlayResume={handleAudioGuidePlayResume}
        onPause={handleAudioGuidePause}
        onStop={handleAudioGuideStop}
        onClose={handleAudioGuideClose}
      />
    </div>
  );
};

interface TripDayMiniMapProps {
  items: ItineraryItem[];
  fallbackLat: number;
  fallbackLon: number;
  preferredLanguage?: string;
  theme?: ThemeMode;
  stealthMode?: boolean;
}

const TripDayMiniMap: React.FC<TripDayMiniMapProps> = ({
  items,
  fallbackLat,
  fallbackLon,
  theme = 'light',
  stealthMode = false,
}) => {
  const effectiveMapTheme = resolveEffectiveMapTheme(theme, stealthMode);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [fallbackLat, fallbackLon],
      zoom: 12,
      maxZoom: 19,
      zoomControl: true,
    });
    L.tileLayer(OSM_STANDARD_TILE_TEMPLATE, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [fallbackLat, fallbackLon]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const coords: Array<[number, number]> = [];
    items.forEach((item, idx) => {
      if (item.latitude === undefined || item.longitude === undefined) return;
      coords.push([item.latitude, item.longitude]);
      const icon = L.divIcon({
        className: 'voyexa-day-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:#0B1F3B;color:#00D4FF;border:2px solid #FFFFFF;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;box-shadow:0 2px 5px rgba(0,0,0,0.3);">${idx + 1}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      L.marker([item.latitude, item.longitude], { icon })
        .bindTooltip(`#${idx + 1} ${item.title}`, { direction: 'top' })
        .addTo(group);
    });

    if (coords.length >= 2) {
      const poly = L.polyline(coords, { color: '#0284C7', weight: 3, dashArray: '6 5' }).addTo(group);
      map.fitBounds(poly.getBounds(), { padding: [36, 36], maxZoom: 14 });
    } else if (coords.length === 1) {
      map.setView(coords[0], 13);
    } else {
      map.setView([fallbackLat, fallbackLon], 11);
    }
  }, [items, fallbackLat, fallbackLon]);

  return (
    <div
      ref={containerRef}
      className={`h-[360px] w-full ${effectiveMapTheme === 'dark' ? 'voyexa-map-dark' : ''}`}
    />
  );
};
