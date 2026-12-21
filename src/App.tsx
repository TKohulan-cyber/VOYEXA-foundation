import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { CheckCircle2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { DESTINATIONS, SEED_PLACES, SEED_POSTS } from './data/catalog';
import {
  NOMAD_CHECKIN_OFFLINE_LABEL,
  persistNomadCheckIns,
  toggleNomadCheckInRecord,
} from './data/nomadSpots';
import { useNearMeAlerts } from './hooks/useNearMeAlerts';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { auth, googleAuthProvider, isBootstrapAdminUser } from './lib/firebase';
import {
  addCollaboratorToSharedTrip,
  adminUpdateAppointmentStatusInCloud,
  appendAuditEntryToCloud,
  cancelAppointmentRequestInCloud,
  convertTripToSharedInCloud,
  createAppointmentRequestInCloud,
  createBusinessListingInCloud,
  createCommunityPostInCloud,
  createMessageRoomInCloud,
  createPlayStoreRatingInCloud,
  createPostCommentInCloud,
  deleteCommunityPostInCloud,
  deleteCurrencyAlertFromCloud,
  deleteExpenseFromCloud,
  deleteHealthcareProviderInCloud,
  deleteItineraryItemFromCloud,
  deleteJournalEntryFromCloud,
  deletePlayStoreRatingInCloud,
  deletePostCommentInCloud,
  deletePreDepartureTaskFromCloud,
  deleteSafetyCheckInFromCloud,
  deleteSharedExpenseFromCloud,
  deleteSharedItineraryItemFromCloud,
  deleteSharedTripInCloud,
  deleteSharedTripStopInCloud,
  deleteTimeCapsuleFromCloud,
  deleteTripFromCloud,
  dismissCommunityPostReportInCloud,
  fetchUserProfileFromCloud,
  joinSharedTripByInviteCode,
  JoinSharedTripResult,
  leaveSharedTripInCloud,
  markPlayStoreRatingSharedToFeedInCloud,
  proposeSharedTripStopInCloud,
  removeCollaboratorFromSharedTrip,
  reportCommunityPostInCloud,
  reportPlayStoreRatingInCloud,
  reviewBusinessListingInCloud,
  rotateSharedTripInviteCodeInCloud,
  saveCurrencyAlertToCloud,
  saveExpenseToCloud,
  createTrustedLinkRequestInCloud,
  ensureFamilyRoomInCloud,
  respondToTrustedLinkInCloud,
  saveFamilyLinkInCloud,
  saveFamilySafeCheckInInCloud,
  saveHealthcareProviderInCloud,
  saveItineraryItemToCloud,
  saveJournalEntryToCloud,
  savePreDepartureTaskToCloud,
  saveSafetyCheckInToCloud,
  saveSharedExpenseToCloud,
  saveSharedItineraryItemToCloud,
  saveTimeCapsuleToCloud,
  saveTripToCloud,
  sendEncryptedMessageToCloud,
  sendFamilyChatMessageInCloud,
  subscribeUserCloudData,
  syncUserProfileToCloud,
  toggleHelpfulPlayStoreRatingInCloud,
  toggleLikePostInCloud,
  toggleSharedTripInviteInCloud,
  updateBusinessListingDetailsInCloud,
  voteSharedTripStopInCloud,
} from './lib/firestoreSync';
import {
  appendFamilyMessageToState,
  appendSafeCheckInToState,
  createDefaultFamilyCircleState,
  createDemoParentSeed,
  createFamilySafeCheckIn,
  DEMO_CHILD_NAME,
  DEMO_PARENT_ID,
  DEMO_PARENT_NAME,
  DEMO_SPOUSE_ID,
  DEMO_SPOUSE_NAME,
  FAMILY_NO_GPS_NOTICE,
  generateTrustedLinkCode,
  generateTrustedLinkCodeForUser,
  linkMinorToParent,
  loadFamilyCircleState,
  requestTrustedLink,
  respondToTrustedLink,
  saveFamilyCircleState,
} from './lib/familyCircle';
import {
  buildCommunityPostFromPlayStoreRating,
  loadStoredPlayStoreRatings,
  mergePlayStoreRatings,
  saveStoredPlayStoreRatings,
  SEED_PLAY_STORE_RATINGS,
} from './lib/playStoreRatings';
import {
  calculateAge,
  clearUserLocalData,
  createDefaultState,
  loadAppState,
  persistOnboardingCompleted,
  saveAppState,
  VoyexaAppState,
} from './lib/storage';
import { computeTravelAchievements } from './lib/achievements';
import { buildTripAndItemsFromAi, ParsedAiItinerary } from './lib/aiItineraryParser';
import { buildActiveTripContext } from './lib/aiTripContext';
import { buildWeeklyDispatch } from './lib/innerCircle';
import { applyThemeToDocument, persistThemePreference } from './lib/theme';
import { applyStealthModeToDocument, persistStealthMode } from './lib/stealthMode';
import {
  readTripRemindersEnabled,
  syncTripRemindersWithServiceWorker,
} from './lib/tripReminders';
import {
  clearPreDepartureTasksForTrip,
  createCustomPreDepartureTask,
  createDefaultPreDepartureTasks,
  resetPreDepartureTasksForTrip,
} from './lib/preDepartureChecklist';
import {
  createCurrencyRateAlert,
  evaluateCurrencyAlerts,
  formatAlertRate,
} from './lib/currencyAlerts';
import {
  createSafetyCheckInRecord,
  pruneSafetyCheckInHistory,
} from './lib/safetyCheckIn';
import { buildPostTripReviewDraft } from './lib/postTripFollowUp';
import { getMissionPersona, MissionActionId } from './lib/missionPersonas';
import { DecryptedResearchContent } from './lib/researchNotebook';
import { checkMissionJoinChildSafety } from './lib/globalMissions';
import { isChildSafetyCompatibleForMatching } from './lib/travelBuddyMatcher';
import {
  generateWeeklyIntelligenceReport,
  getLocalDateKey,
  shouldRefreshWeeklyIntelligenceReport,
} from './lib/travelIntelligence';
import {
  awardNewAchievementBadges,
  awardVoyexaCoins,
  COIN_REWARDS,
  equipRoyalFrame,
  purchaseRoyalFrame,
} from './lib/voyexaLoyalty';
import {
  AppointmentRequest,
  CommunityPost,
  CurrencyRateAlert,
  EmergencyContact,
  EncryptedMessage,
  Expense,
  FamilyAccountRole,
  FamilyCircleState,
  FamilyRoomRecord,
  GlobalMission,
  HealthcareProvider,
  InnerCircleMembership,
  ItineraryItem,
  JournalEntry,
  LegacyVaultEntry,
  MessageRoom,
  MissionPersonaId,
  ModerationAuditEntry,
  NavSection,
  NomadSpot,
  OfflineAreaSnapshot,
  OnboardingFamilySetup,
  PackingItem,
  PackingListMeta,
  Place,
  PlayStoreRating,
  PostComment,
  PreDepartureTask,
  ProposedStop,
  ProposedStopCategory,
  PublicTravellerCard,
  RoyalFrameId,
  SafeArrivalPreset,
  SafetyCheckInRecord,
  SandboxReservation,
  SavedCultureCheatSheet,
  SupportedLanguage,
  TimeCapsule,
  TravelStyleMode,
  TravellerPersona,
  Trip,
  UserProfile,
  VaultDocument,
  WeatherSnapshot,
} from './types/voyexa';
import { TopNav } from './components/TopNav';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomeView } from './components/HomeView';
import { ExploreView } from './components/ExploreView';
import { GlobalMapView } from './components/GlobalMapView';
import { TripsView } from './components/TripsView';
import { CommunityView } from './components/CommunityView';
import { HealthSafetyView } from './components/HealthSafetyView';
import { ProfileBusinessView } from './components/ProfileBusinessView';
import { AiConciergeDrawer } from './components/AiConciergeDrawer';
import { DigitalPostcardModal } from './components/DigitalPostcardModal';
import { FamilyChatModal } from './components/FamilyChatModal';
import { OnboardingModal } from './components/OnboardingModal';
import { PartnerBookingModal } from './components/PartnerBookingModal';
import { SafeArrivalModal } from './components/SafeArrivalModal';
import { SandboxReservationModal } from './components/SandboxReservationModal';
import { CloudSyncSkeleton } from './components/SkeletonLoader';
import { TripWrappedModal } from './components/TripWrappedModal';
import { VoyexaIdentityFooter } from './components/VoyexaIdentityFooter';
import { WaitlistLandingPage } from './components/WaitlistLandingPage';
import { WeeklyDispatchModal } from './components/WeeklyDispatchModal';
import { BOOKING_SIMULATED_TOAST } from './lib/commercialHub';
import { isWaitlistPathname } from './lib/waitlist';

const SANDBOX_TEST_PROVIDERS: HealthcareProvider[] = [
  {
    id: 'sandbox-clinic-kyoto',
    name: 'Sandbox International Travel Clinic (Test Entry)',
    providerType: 'Clinic',
    destinationId: 'kyoto',
    address: 'Nakagyo Ward Demo District, Kyoto (Non-Operational Sandbox)',
    phone: 'SANDBOX — Not a real medical line',
    website: 'https://kyoto.travel/en/',
    specialties: ['Travel Vaccination', 'General Administrative Care'],
    latitude: 35.011,
    longitude: 135.762,
    verificationStatus: 'Verified',
    acceptsRequests: true,
    isSandboxEntry: true,
  },
  {
    id: 'sandbox-pharmacy-ella',
    name: 'Sandbox Highland Traveller Pharmacy (Test Entry)',
    providerType: 'Pharmacy',
    destinationId: 'ella',
    address: 'Ella Town Demo Road, Sri Lanka (Non-Operational Sandbox)',
    phone: 'SANDBOX — Not a real medical line',
    website: 'https://www.srilanka.travel/',
    specialties: ['First-Aid Supplies', 'Travel Prescriptions'],
    latitude: 6.8675,
    longitude: 81.0468,
    verificationStatus: 'Verified',
    acceptsRequests: true,
    isSandboxEntry: true,
  },
];

interface VoyexaWorkspaceAppProps {
  onOpenWaitlist: () => void;
}

function VoyexaWorkspaceApp({ onOpenWaitlist }: VoyexaWorkspaceAppProps) {
  const isOnline = useOnlineStatus();
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<VoyexaAppState>(createDefaultState);

  // Firebase Auth & Cloud Sync state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [publicProfiles, setPublicProfiles] = useState<PublicTravellerCard[]>([]);
  const [cloudMessageRooms, setCloudMessageRooms] = useState<MessageRoom[]>([]);
  const [cloudSharedTrips, setCloudSharedTrips] = useState<Trip[]>([]);
  const [cloudSharedItems, setCloudSharedItems] = useState<ItineraryItem[]>([]);
  const [cloudSharedExpenses, setCloudSharedExpenses] = useState<Expense[]>([]);
  const [cloudSharedProposedStops, setCloudSharedProposedStops] = useState<ProposedStop[]>([]);
  const [cloudAdminAppointmentRequests, setCloudAdminAppointmentRequests] = useState<
    AppointmentRequest[]
  >([]);
  const cloudPostIdsRef = useRef<Set<string>>(new Set());
  const cloudProfileReadyRef = useRef(false);
  const skipNextProfileSyncRef = useRef(false);
  const stateRef = useRef<VoyexaAppState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const isVerifiedAdmin = useMemo(
    () => isBootstrapAdminUser(firebaseUser?.email, firebaseUser?.emailVerified),
    [firebaseUser]
  );

  // Navigation & cross-module focus state
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [mapFocusDestId, setMapFocusDestId] = useState<string | null>(null);
  const [mapFocusHeritageDestId, setMapFocusHeritageDestId] = useState<string | null>(null);
  const [mapFocusNomadHubDestId, setMapFocusNomadHubDestId] = useState<string | null>(null);
  const [mapFocusFreeTimeTarget, setMapFocusFreeTimeTarget] = useState<{
    destinationId: string;
    spotId?: string;
  } | null>(null);
  const [autoTriggerSafeCorridor, setAutoTriggerSafeCorridor] = useState<boolean>(false);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [tripInitialTab, setTripInitialTab] = useState<
    | 'itinerary'
    | 'free_time'
    | 'checklist'
    | 'budget'
    | 'journal'
    | 'reservations'
    | 'group'
    | 'vault'
    | null
  >(null);
  const [tripPrefillDestId, setTripPrefillDestId] = useState<string | null>(null);
  const [sandboxReservationPlace, setSandboxReservationPlace] = useState<Place | null>(null);
  const [partnerBookingTarget, setPartnerBookingTarget] = useState<{
    place: Place;
    tripId?: string;
  } | null>(null);

  // AI Drawer, Inner Circle Dispatch, Digital Postcard Studio & Toast state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrefillPrompt, setAiPrefillPrompt] = useState<string | undefined>(undefined);
  const [aiInitialMode, setAiInitialMode] = useState<'general' | 'cultural' | undefined>(
    undefined
  );
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [postcardOpen, setPostcardOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [missionPickerOpen, setMissionPickerOpen] = useState(false);
  const [familySetupModalOpen, setFamilySetupModalOpen] = useState(false);
  const [familyCircleState, setFamilyCircleState] = useState<FamilyCircleState>(() =>
    createDefaultFamilyCircleState(createDefaultState().profile)
  );
  const [familyCircleHydrated, setFamilyCircleHydrated] = useState(false);
  const [safeArrivalTarget, setSafeArrivalTarget] = useState<{
    senderId: string;
    senderName: string;
    recipientId: string;
    recipientName: string;
    trustedLinkId?: string;
  } | null>(null);
  const [activeFamilyChatRoomId, setActiveFamilyChatRoomId] = useState<string | null>(null);
  const [safeArrivalAlert, setSafeArrivalAlert] = useState<string | null>(null);
  const [pendingConsentAlert, setPendingConsentAlert] = useState<{
    linkId: string;
    senderName: string;
    message: string;
  } | null>(null);
  const [postcardInitialDestId, setPostcardInitialDestId] = useState<string>('kyoto');
  const [prefillPostDraft, setPrefillPostDraft] = useState<{
    destinationId: string;
    caption: string;
  } | null>(null);
  const [communityDestFilterId, setCommunityDestFilterId] = useState<string | null>(null);
  const [playStoreRatings, setPlayStoreRatings] = useState<PlayStoreRating[]>(() =>
    loadStoredPlayStoreRatings()
  );
  const cloudPlayStoreRatingIdsRef = useRef<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveStoredPlayStoreRatings(playStoreRatings);
  }, [playStoreRatings]);

  const familyStorageKey = firebaseUser?.uid ?? state.profile.id ?? 'local';

  useEffect(() => {
    let active = true;
    void loadFamilyCircleState(familyStorageKey, state.profile).then((loaded) => {
      if (!active) return;
      setFamilyCircleState(loaded);
      setFamilyCircleHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [familyStorageKey]);

  useEffect(() => {
    if (!familyCircleHydrated) return;
    void saveFamilyCircleState(familyStorageKey, familyCircleState);
  }, [familyCircleHydrated, familyStorageKey, familyCircleState]);

  useEffect(() => {
    if (!safeArrivalAlert) return;
    const timer = window.setTimeout(() => setSafeArrivalAlert(null), 7000);
    return () => window.clearTimeout(timer);
  }, [safeArrivalAlert]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const handleChangeTravelStyleMode = useCallback((mode: TravelStyleMode) => {
    setState((prev) => ({
      ...prev,
      travelStyleMode: mode,
    }));
  }, []);

  const handleDismissPostTrip = useCallback((tripId: string) => {
    setState((prev) => ({
      ...prev,
      dismissedPostTripIds: prev.dismissedPostTripIds.includes(tripId)
        ? prev.dismissedPostTripIds
        : [...prev.dismissedPostTripIds, tripId],
    }));
  }, []);

  const handleWritePostTripReview = useCallback(
    (trip: Trip, destinationName: string) => {
      if (stateRef.current.stealthMode) {
        showToast(
          'Community is hidden while Stealth Mode is active. Turn off Stealth Mode in Profile to share stories.'
        );
        return;
      }
      setPrefillPostDraft({
        destinationId: trip.destinationId,
        caption: buildPostTripReviewDraft(destinationName),
      });
      setActiveSection('community');
    },
    [showToast]
  );

  const handleSaveSandboxReservation = useCallback(
    (reservation: SandboxReservation) => {
      setState((prev) => ({
        ...prev,
        sandboxReservations: [reservation, ...prev.sandboxReservations],
      }));
      setSandboxReservationPlace(null);
      showToast(
        `Sandbox reservation request saved (${reservation.referenceCode}) — Pending Review (Sandbox). No payment or booking was made.`
      );
    },
    [showToast]
  );

  const handleConfirmPartnerBooking = useCallback(
    (reservation: SandboxReservation) => {
      setState((prev) => ({
        ...prev,
        sandboxReservations: [reservation, ...prev.sandboxReservations],
      }));
      setPartnerBookingTarget(null);
      showToast(BOOKING_SIMULATED_TOAST);
    },
    [showToast]
  );

  const handleDeleteSandboxReservation = useCallback(
    (reservationId: string) => {
      setState((prev) => ({
        ...prev,
        sandboxReservations: prev.sandboxReservations.filter((r) => r.id !== reservationId),
      }));
      showToast('Sandbox reservation request withdrawn from your Trip Workspace.');
    },
    [showToast]
  );

  const handleTogglePreDepartureTask = useCallback(
    (taskId: string) => {
      let updatedTask: PreDepartureTask | null = null;
      let earnedCoinToast: string | null = null;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        let nextLoyalty = prev.loyalty;
        const nextTasks = prev.preDepartureTasks.map((t) => {
          if (t.id !== taskId) return t;
          const nextCompleted = !t.completed;
          updatedTask = {
            ...t,
            completed: nextCompleted,
            updatedAt: nowIso,
            pendingCloudSync: Boolean(firebaseUser),
          };
          if (nextCompleted) {
            const reward = awardVoyexaCoins(
              nextLoyalty,
              COIN_REWARDS.PRE_DEPARTURE_TASK,
              `Pre-departure task: ${t.title}`,
              `predep:${t.id}`,
              nowIso
            );
            if (reward.awarded) {
              nextLoyalty = reward.nextState;
              earnedCoinToast = `+${reward.amountAwarded} Voyexa Coins earned for checking off "${t.title}".`;
            }
          }
          return updatedTask;
        });
        return {
          ...prev,
          preDepartureTasks: nextTasks,
          loyalty: nextLoyalty,
        };
      });
      if (earnedCoinToast) {
        showToast(earnedCoinToast);
      }
      if (firebaseUser && updatedTask) {
        void savePreDepartureTaskToCloud(firebaseUser, updatedTask).catch(() => {});
      }
    },
    [firebaseUser, showToast]
  );

  const handleAddPreDepartureTask = useCallback(
    (tripId: string, title: string) => {
      const existingForTrip = stateRef.current.preDepartureTasks.filter((t) => t.tripId === tripId);
      const created = createCustomPreDepartureTask(
        tripId,
        title,
        existingForTrip,
        firebaseUser?.uid
      );
      if (!created) return;
      const taskWithSync: PreDepartureTask = {
        ...created,
        pendingCloudSync: Boolean(firebaseUser),
      };
      setState((prev) => ({
        ...prev,
        preDepartureTasks: [...prev.preDepartureTasks, taskWithSync],
      }));
      if (firebaseUser) {
        void savePreDepartureTaskToCloud(firebaseUser, taskWithSync).catch(() => {});
      }
      showToast(`Added "${taskWithSync.title}" to Pre-Departure Checklist.`);
    },
    [firebaseUser, showToast]
  );

  const handleDeletePreDepartureTask = useCallback(
    (taskId: string) => {
      setState((prev) => ({
        ...prev,
        preDepartureTasks: prev.preDepartureTasks.filter((t) => t.id !== taskId),
      }));
      if (firebaseUser) {
        void deletePreDepartureTaskFromCloud(firebaseUser, taskId).catch(() => {});
      }
      showToast('Removed task from Pre-Departure Checklist.');
    },
    [firebaseUser, showToast]
  );

  const handleSeedPreDepartureTasks = useCallback(
    (tripId: string) => {
      const seeded = createDefaultPreDepartureTasks(tripId, firebaseUser?.uid).map((t) => ({
        ...t,
        pendingCloudSync: Boolean(firebaseUser),
      }));
      setState((prev) => {
        const existingIds = new Set(prev.preDepartureTasks.map((t) => t.id));
        const fresh = seeded.filter((t) => !existingIds.has(t.id));
        return {
          ...prev,
          preDepartureTasks: [...prev.preDepartureTasks, ...fresh],
        };
      });
      if (firebaseUser) {
        seeded.forEach((task) => {
          void savePreDepartureTaskToCloud(firebaseUser, task).catch(() => {});
        });
      }
      showToast('Loaded 6 essential Pre-Departure Checklist tasks.');
    },
    [firebaseUser, showToast]
  );

  const handleClearPreDepartureTasks = useCallback(
    (tripId: string) => {
      const { removedTaskIds } = clearPreDepartureTasksForTrip(
        stateRef.current.preDepartureTasks,
        tripId
      );
      setState((prev) => ({
        ...prev,
        preDepartureTasks: clearPreDepartureTasksForTrip(prev.preDepartureTasks, tripId).nextTasks,
      }));
      if (firebaseUser) {
        removedTaskIds.forEach((taskId) => {
          void deletePreDepartureTaskFromCloud(firebaseUser, taskId).catch(() => {});
        });
      }
      showToast('Cleared all Pre-Departure Checklist items.');
    },
    [firebaseUser, showToast]
  );

  const handleResetPreDepartureTasks = useCallback(
    (tripId: string) => {
      const resetResult = resetPreDepartureTasksForTrip(
        stateRef.current.preDepartureTasks,
        tripId,
        firebaseUser?.uid
      );
      const seededWithSync = resetResult.seededTasks.map((t) => ({
        ...t,
        pendingCloudSync: Boolean(firebaseUser),
      }));
      setState((prev) => ({
        ...prev,
        preDepartureTasks: [
          ...prev.preDepartureTasks.filter((t) => t.tripId !== tripId),
          ...seededWithSync,
        ],
      }));
      if (firebaseUser) {
        resetResult.removedTaskIds.forEach((taskId) => {
          void deletePreDepartureTaskFromCloud(firebaseUser, taskId).catch(() => {});
        });
        seededWithSync.forEach((task) => {
          void savePreDepartureTaskToCloud(firebaseUser, task).catch(() => {});
        });
      }
      showToast('Reset Pre-Departure Checklist to 6 essential tasks.');
    },
    [firebaseUser, showToast]
  );

  // Stage 4A: Smart Currency Rate Alerts (Offline IndexedDB + Private Firestore Sync)
  const [fxAlertBannerMessages, setFxAlertBannerMessages] = useState<string[]>([]);
  const triggeredFxAlertsRef = useRef<Set<string>>(new Set());

  const handleSaveCurrencyAlert = useCallback(
    (params: {
      fromCurrency: string;
      toCurrency: string;
      targetRate: number;
      existingId?: string;
      active?: boolean;
    }) => {
      const existing = params.existingId
        ? stateRef.current.currencyAlerts.find((a) => a.id === params.existingId)
        : undefined;
      const result = createCurrencyRateAlert({
        fromCurrency: params.fromCurrency,
        toCurrency: params.toCurrency,
        targetRate: params.targetRate,
        ownerId: firebaseUser?.uid,
        existingId: existing?.id,
        active: params.active ?? existing?.active ?? true,
      });
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      const savedAlert: CurrencyRateAlert = {
        ...result.alert,
        createdAt: existing?.createdAt ?? result.alert.createdAt,
        pendingCloudSync: Boolean(firebaseUser),
      };
      setState((prev) => {
        const exists = prev.currencyAlerts.some((a) => a.id === savedAlert.id);
        return {
          ...prev,
          currencyAlerts: exists
            ? prev.currencyAlerts.map((a) => (a.id === savedAlert.id ? savedAlert : a))
            : [savedAlert, ...prev.currencyAlerts],
        };
      });
      if (firebaseUser) {
        void saveCurrencyAlertToCloud(firebaseUser, savedAlert).catch(() => {});
      }
      showToast(
        existing
          ? `Updated rate alert: 1 ${savedAlert.fromCurrency} reaches ${formatAlertRate(savedAlert.targetRate)} ${savedAlert.toCurrency}.`
          : `Rate alert set: notify when 1 ${savedAlert.fromCurrency} reaches ${formatAlertRate(savedAlert.targetRate)} ${savedAlert.toCurrency}.`
      );
    },
    [firebaseUser, showToast]
  );

  const handleToggleCurrencyAlertActive = useCallback(
    (alertId: string) => {
      let updatedAlert: CurrencyRateAlert | null = null;
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        currencyAlerts: prev.currencyAlerts.map((alert) => {
          if (alert.id !== alertId) return alert;
          updatedAlert = {
            ...alert,
            active: !alert.active,
            updatedAt: nowIso,
            pendingCloudSync: Boolean(firebaseUser),
          };
          return updatedAlert;
        }),
      }));
      if (firebaseUser && updatedAlert) {
        void saveCurrencyAlertToCloud(firebaseUser, updatedAlert).catch(() => {});
      }
    },
    [firebaseUser]
  );

  const handleDeleteCurrencyAlert = useCallback(
    (alertId: string) => {
      setState((prev) => ({
        ...prev,
        currencyAlerts: prev.currencyAlerts.filter((a) => a.id !== alertId),
      }));
      if (firebaseUser) {
        void deleteCurrencyAlertFromCloud(firebaseUser, alertId).catch(() => {});
      }
      showToast('Deleted currency rate alert.');
    },
    [firebaseUser, showToast]
  );

  // Evaluate active currency rate alerts on app hydration and whenever FX rates or alerts update
  useEffect(() => {
    if (!hydrated) return;
    const triggered = evaluateCurrencyAlerts(state.currencyAlerts, state.fxRates);
    if (triggered.length === 0) return;

    const freshMessages: string[] = [];
    for (const item of triggered) {
      const dedupeKey = `${item.alert.id}:${state.fxRates.fetchedAt}:${item.alert.targetRate}:${item.formattedRate}`;
      if (!triggeredFxAlertsRef.current.has(dedupeKey)) {
        triggeredFxAlertsRef.current.add(dedupeKey);
        freshMessages.push(item.message);
      }
    }

    if (freshMessages.length > 0) {
      showToast(freshMessages[0]);
      setFxAlertBannerMessages(freshMessages);
    }
  }, [hydrated, state.currencyAlerts, state.fxRates, showToast]);

  // Stage 4B: Real-Time Safety Check-In History (Last 5 — Timestamp + Destination ONLY, zero GPS)
  const handleLogSafetyCheckIn = useCallback(
    (destinationLabel: string) => {
      const record = createSafetyCheckInRecord({
        destinationLabel,
        ownerId: firebaseUser?.uid,
      });
      const prevRecords = stateRef.current.safetyCheckIns;
      const pruned = pruneSafetyCheckInHistory([record, ...prevRecords]);
      const keptIds = new Set(pruned.map((r) => r.id));
      const droppedIds = prevRecords
        .filter((r) => !keptIds.has(r.id))
        .map((r) => r.id);

      setState((prev) => ({
        ...prev,
        safetyCheckIns: pruneSafetyCheckInHistory([record, ...prev.safetyCheckIns]),
      }));

      if (firebaseUser) {
        void saveSafetyCheckInToCloud(firebaseUser, record).catch(() => {});
        droppedIds.forEach((oldId) => {
          void deleteSafetyCheckInFromCloud(firebaseUser, oldId).catch(() => {});
        });
      }
    },
    [firebaseUser]
  );

  const handleDeleteSafetyCheckIn = useCallback(
    (checkInId: string) => {
      setState((prev) => ({
        ...prev,
        safetyCheckIns: prev.safetyCheckIns.filter((r) => r.id !== checkInId),
      }));
      if (firebaseUser) {
        void deleteSafetyCheckInFromCloud(firebaseUser, checkInId).catch(() => {});
      }
      showToast('Removed entry from Safety Check-In history.');
    },
    [firebaseUser, showToast]
  );

  const prevOnlineRef = useRef<boolean>(isOnline);

  useEffect(() => {
    if (!prevOnlineRef.current && isOnline) {
      showToast('Connection restored — live cloud sync and VOYEXA AI are back online.');
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, showToast]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Hydrate offline-first state from IndexedDB
  useEffect(() => {
    let active = true;
    loadAppState().then((loaded) => {
      if (active) {
        setState(loaded);
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Apply VOYEXA light/dark theme to <html> whenever hydrated or toggled
  useEffect(() => {
    applyThemeToDocument(state.theme);
  }, [state.theme]);

  // Stage 4H: Apply Stealth Mode minimalist Dark Navy palette class to <html>
  useEffect(() => {
    applyStealthModeToDocument(state.stealthMode);
  }, [state.stealthMode]);

  const handleToggleTheme = useCallback(() => {
    setState((prev) => {
      const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
      persistThemePreference(nextTheme);
      return { ...prev, theme: nextTheme };
    });
  }, []);

  // Stage 4H: Reversible Stealth Mode toggle (hides Community, disables GPS/location, activates Dark Navy palette)
  const handleToggleStealthMode = useCallback(
    (nextEnabled: boolean) => {
      persistStealthMode(nextEnabled);
      applyStealthModeToDocument(nextEnabled);
      if (nextEnabled) {
        persistThemePreference('dark');
        applyThemeToDocument('dark');
        setActiveSection((current) => (current === 'community' ? 'profile' : current));
      }
      setState((prev) => ({
        ...prev,
        stealthMode: nextEnabled,
        theme: nextEnabled ? 'dark' : prev.theme,
      }));
      showToast(
        nextEnabled
          ? 'Stealth Mode enabled — Community hidden, location features disabled, and Dark Navy minimalist palette active.'
          : 'Stealth Mode turned off — Community tab and location controls restored.'
      );
    },
    [showToast]
  );

  // Stage 4H: Open Community feed filtered to active trip destination from Local Pulse
  const handleOpenCommunityForDestination = useCallback(
    (destinationId: string) => {
      if (stateRef.current.stealthMode) {
        showToast(
          'Community is hidden while Stealth Mode is active. Turn off Stealth Mode in Profile to restore it.'
        );
        return;
      }
      setCommunityDestFilterId(destinationId);
      setActiveSection('community');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [showToast]
  );

  // Stage 4I: Nomad Hub offline local check-in toggle (strictly local, labeled Crowdsourced Offline)
  const handleToggleNomadCheckIn = useCallback(
    (spot: NomadSpot) => {
      const outcome = toggleNomadCheckInRecord(stateRef.current.nomadCheckIns, spot);
      persistNomadCheckIns(outcome.next);
      setState((prev) => ({
        ...prev,
        nomadCheckIns: outcome.next,
      }));
      showToast(
        outcome.checkedIn
          ? `Checked in at ${spot.name} — I'm working here (${NOMAD_CHECKIN_OFFLINE_LABEL}).`
          : `Checked out from ${spot.name}.`
      );
    },
    [showToast]
  );

  const handleOpenNomadHubOnMap = useCallback((destinationId?: string) => {
    const fallbackDest =
      destinationId || stateRef.current.trips[0]?.destinationId || 'kyoto';
    setMapFocusNomadHubDestId(fallbackDest);
    setActiveSection('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Stage 4I: Locally unlock an AES-GCM encrypted Research Mode journal entry (without writing plaintext to Firestore)
  const handleUnlockResearchEntry = useCallback(
    (entryId: string, decrypted: DecryptedResearchContent) => {
      setState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((entry) =>
          entry.id === entryId
            ? {
                ...entry,
                title: decrypted.title,
                body: decrypted.body,
                locationNote: decrypted.locationNote,
                researchMetadata: decrypted.researchMetadata,
                isLockedResearchNote: false,
              }
            : entry
        ),
      }));
    },
    []
  );

  const handleCompleteOnboarding = useCallback(
    (selectedPersona: MissionPersonaId, familySetup?: OnboardingFamilySetup) => {
      persistOnboardingCompleted(true);
      setMissionPickerOpen(false);
      setFamilySetupModalOpen(false);

      const currentProfile = stateRef.current.profile;
      const uid = firebaseUser?.uid ?? currentProfile.id;
      const profileUpdates: Partial<UserProfile> = {
        missionPersona: selectedPersona,
      };

      if (familySetup) {
        const alreadyMinorLocked = Boolean(
          familyCircleState.isMinorLocked || currentProfile.isMinor
        );
        const effectiveIsMinor =
          alreadyMinorLocked ||
          familySetup.role === 'minor' ||
          Boolean(familySetup.isMinorAccount);

        if (effectiveIsMinor) {
          const memberName =
            familySetup.childDisplayName || currentProfile.displayName || DEMO_CHILD_NAME;
          const currentAge = calculateAge(currentProfile.dob);
          const minorDob =
            currentAge !== null && currentAge < 18 ? currentProfile.dob : '2012-06-15';
          const optionalLinkCode = familySetup.familyLinkCode?.trim() || '';

          profileUpdates.familyRole = 'minor';
          profileUpdates.isMinor = true;
          profileUpdates.isVerifiedAdult = false;
          profileUpdates.parentEmailVerified = false;
          profileUpdates.generatedTrustedLinkCode = undefined;
          profileUpdates.dob = minorDob;
          profileUpdates.profileVisibility = 'Private';
          profileUpdates.displayName = memberName;
          if (optionalLinkCode) {
            profileUpdates.linkedParentId = DEMO_PARENT_ID;
            profileUpdates.linkedFamilyCode = optionalLinkCode;
          }

          let nextState: FamilyCircleState = {
            ...familyCircleState,
            role: 'minor',
            isMinorLocked: true,
            isVerifiedAdult: false,
            parentEmailVerified: false,
            activeLinkCode: optionalLinkCode,
            updatedAt: new Date().toISOString(),
          };

          if (optionalLinkCode) {
            const reqResult = requestTrustedLink(nextState, {
              senderId: uid,
              senderName: memberName,
              receiverId: DEMO_PARENT_ID,
              receiverName: DEMO_PARENT_NAME,
              linkCode: optionalLinkCode,
              relationshipLabel: 'Child (<18)',
              senderIsMinor: true,
              receiverIsMinor: false,
            });
            if (reqResult.ok) {
              nextState = reqResult.state;
              setPendingConsentAlert({
                linkId: reqResult.link.id,
                senderName: reqResult.link.senderName,
                message: reqResult.notificationMessage,
              });
            }
            const minorLinkResult = linkMinorToParent(nextState, {
              minorId: uid,
              minorName: memberName,
              parentId: DEMO_PARENT_ID,
              parentName: DEMO_PARENT_NAME,
              linkCode: optionalLinkCode,
            });
            if (minorLinkResult.ok) {
              nextState = {
                ...minorLinkResult.state,
                isMinorLocked: true,
                isVerifiedAdult: false,
                parentEmailVerified: false,
              };
              if (firebaseUser) {
                void saveFamilyLinkInCloud(firebaseUser, minorLinkResult.link).catch(() => {});
                void ensureFamilyRoomInCloud(firebaseUser, minorLinkResult.room).catch(() => {});
              }
            }
          }

          setFamilyCircleState(nextState);
        } else if (
          familySetup.role === 'guardian' ||
          familySetup.role === 'parent' ||
          familySetup.role === 'loved_one'
        ) {
          const verifiedAdult = Boolean(
            familySetup.isVerifiedAdult ?? familySetup.parentEmailVerified
          );
          const nextCode = verifiedAdult
            ? familyCircleState.activeLinkCode || generateTrustedLinkCode()
            : '';

          profileUpdates.familyRole = familySetup.role;
          profileUpdates.isMinor = false;
          profileUpdates.isVerifiedAdult = verifiedAdult;
          profileUpdates.parentEmailVerified = verifiedAdult;
          profileUpdates.parentVerifiedEmail = familySetup.parentEmail;
          if (verifiedAdult && nextCode) {
            profileUpdates.linkedFamilyCode = nextCode;
            profileUpdates.generatedTrustedLinkCode = nextCode;
          }

          const seed = createDemoParentSeed(
            uid,
            currentProfile.displayName,
            nextCode || generateTrustedLinkCode()
          );
          let nextState: FamilyCircleState = {
            ...familyCircleState,
            role: familySetup.role === 'parent' ? 'guardian' : familySetup.role,
            isVerifiedAdult: verifiedAdult,
            isMinorLocked: false,
            parentEmailVerified: verifiedAdult,
            parentVerifiedEmail: familySetup.parentEmail,
            activeLinkCode: nextCode,
            linkedChildren:
              familyCircleState.linkedChildren.length > 0
                ? familyCircleState.linkedChildren
                : [seed.link],
            trustedLinks:
              familyCircleState.trustedLinks.length > 0
                ? familyCircleState.trustedLinks
                : [seed.trustedLink],
            safeCheckIns:
              familyCircleState.safeCheckIns.length > 0
                ? familyCircleState.safeCheckIns
                : [seed.checkIn],
            familyRooms:
              familyCircleState.familyRooms.length > 0
                ? familyCircleState.familyRooms
                : [seed.room],
            updatedAt: new Date().toISOString(),
          };

          if (familySetup.familyLinkCode?.trim()) {
            const reqResult = requestTrustedLink(nextState, {
              senderId: `trusted-req-${Date.now()}`,
              senderName: familySetup.childDisplayName || currentProfile.displayName || 'Trusted Adult',
              receiverId: uid,
              receiverName: currentProfile.displayName || DEMO_PARENT_NAME,
              linkCode: familySetup.familyLinkCode,
              relationshipLabel: familySetup.relationshipLabel || 'Spouse / Partner',
              senderIsMinor: false,
              receiverIsMinor: false,
            });
            if (reqResult.ok) {
              nextState = reqResult.state;
              setPendingConsentAlert({
                linkId: reqResult.link.id,
                senderName: reqResult.link.senderName,
                message: reqResult.notificationMessage,
              });
              if (firebaseUser && verifiedAdult) {
                void createTrustedLinkRequestInCloud(firebaseUser, reqResult.link).catch(() => {});
              }
            } else {
              showToast(reqResult.error);
            }
          }

          setFamilyCircleState(nextState);
        } else {
          profileUpdates.familyRole = 'self';
          profileUpdates.isMinor = false;
          profileUpdates.isVerifiedAdult = false;
          setFamilyCircleState((prev) => ({
            ...prev,
            role: 'self',
            isVerifiedAdult: false,
            isMinorLocked: false,
            updatedAt: new Date().toISOString(),
          }));
        }
      }

      setState((prev) => ({
        ...prev,
        hasCompletedOnboarding: true,
        profile: {
          ...prev.profile,
          ...profileUpdates,
        },
      }));

      if (profileUpdates.isMinor) {
        showToast(
          'Minor (<18) safety lock active (isMinor: true, isVerifiedAdult: false). Enter a Verified Adult Trusted Link Code to connect.'
        );
      } else if (profileUpdates.isVerifiedAdult) {
        showToast(
          'Adult email verified (isVerifiedAdult: true). Trusted Link Code generation is now unlocked.'
        );
      } else {
        const personaDef = getMissionPersona(selectedPersona);
        showToast(`Mission set to ${personaDef.title}. Your Home Dashboard is tailored to you.`);
      }
    },
    [familyCircleState, firebaseUser, showToast]
  );

  const handleGenerateFamilyLinkCode = useCallback(() => {
    const result = generateTrustedLinkCodeForUser(familyCircleState);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setFamilyCircleState(result.state);
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        linkedFamilyCode: result.code,
        generatedTrustedLinkCode: result.code,
      },
    }));
    showToast(`New Trusted Link Code generated: ${result.code}`);
  }, [familyCircleState, showToast]);

  const handleRequestTrustedLink = useCallback(
    (params: {
      requesterName: string;
      linkCode: string;
      relationshipLabel: string;
      targetIsMinor?: boolean;
    }) => {
      const uid = firebaseUser?.uid ?? stateRef.current.profile.id;
      const myName = stateRef.current.profile.displayName || 'Voyexa Traveller';
      const currentUserIsMinor = Boolean(
        familyCircleState.isMinorLocked ||
          familyCircleState.role === 'minor' ||
          stateRef.current.profile.isMinor
      );
      const targetIsMinor = Boolean(params.targetIsMinor);
      const requesterId = `trusted-peer-${Date.now()}`;

      const result = requestTrustedLink(familyCircleState, {
        senderId: currentUserIsMinor ? uid : requesterId,
        senderName: currentUserIsMinor ? myName : params.requesterName,
        receiverId: currentUserIsMinor ? requesterId : uid,
        receiverName: currentUserIsMinor ? params.requesterName : myName,
        linkCode: params.linkCode,
        relationshipLabel: params.relationshipLabel,
        senderIsMinor: currentUserIsMinor,
        receiverIsMinor: targetIsMinor,
      });

      if (!result.ok) {
        showToast(result.error);
        return;
      }

      setFamilyCircleState(result.state);
      setPendingConsentAlert({
        linkId: result.link.id,
        senderName: result.link.senderName,
        message: result.notificationMessage,
      });
      showToast(result.notificationMessage);

      // Only verified adults may create /trustedLinks documents in Firestore (rules fail closed otherwise)
      if (firebaseUser && !currentUserIsMinor && familyCircleState.isVerifiedAdult) {
        void createTrustedLinkRequestInCloud(firebaseUser, result.link).catch(() => {});
      }
    },
    [familyCircleState, firebaseUser, showToast]
  );

  const handleRespondToTrustedLink = useCallback(
    (linkId: string, decision: 'accepted' | 'declined') => {
      const uid = firebaseUser?.uid ?? stateRef.current.profile.id;
      const result = respondToTrustedLink(familyCircleState, {
        linkId,
        responderId: uid,
        decision,
      });

      if (!result.ok) {
        showToast(result.error);
        return;
      }

      setFamilyCircleState(result.state);
      setPendingConsentAlert((prev) => (prev?.linkId === linkId ? null : prev));

      if (decision === 'accepted') {
        showToast(
          `Mutual consent confirmed! ${result.link.senderName} is now active in your Trusted Circle.`
        );
        if (firebaseUser && result.room) {
          void ensureFamilyRoomInCloud(firebaseUser, result.room).catch(() => {});
        }
      } else {
        showToast(
          `Declined Trusted Circle request from ${result.link.senderName}. No link created.`
        );
      }

      if (firebaseUser) {
        void respondToTrustedLinkInCloud(firebaseUser, linkId, decision).catch(() => {});
      }
    },
    [familyCircleState, firebaseUser, showToast]
  );

  const handleOpenSafeArrival = useCallback(
    (params?: {
      senderId?: string;
      senderName?: string;
      recipientId?: string;
      recipientName?: string;
      trustedLinkId?: string;
    }) => {
      const uid = firebaseUser?.uid ?? stateRef.current.profile.id;
      const myName = stateRef.current.profile.displayName || 'Voyexa Traveller';
      const firstAccepted = familyCircleState.trustedLinks.find(
        (l) => l.status === 'accepted'
      );
      const defaultRecipientId =
        firstAccepted
          ? firstAccepted.senderId === uid
            ? firstAccepted.receiverId
            : firstAccepted.senderId
          : DEMO_SPOUSE_ID;
      const defaultRecipientName =
        firstAccepted
          ? firstAccepted.senderId === uid
            ? firstAccepted.receiverName
            : firstAccepted.senderName
          : DEMO_SPOUSE_NAME;

      setSafeArrivalTarget({
        senderId: params?.senderId || uid,
        senderName: params?.senderName || myName,
        recipientId: params?.recipientId || defaultRecipientId,
        recipientName: params?.recipientName || defaultRecipientName,
        trustedLinkId: params?.trustedLinkId || firstAccepted?.id,
      });
    },
    [familyCircleState, firebaseUser]
  );

  const handleSubmitSafeArrival = useCallback(
    (preset: SafeArrivalPreset, customDestination?: string) => {
      const uid = firebaseUser?.uid ?? stateRef.current.profile.id;
      const senderId = safeArrivalTarget?.senderId || uid;
      const senderName =
        safeArrivalTarget?.senderName ||
        stateRef.current.profile.displayName ||
        'Voyexa Traveller';
      const recipientId = safeArrivalTarget?.recipientId || DEMO_SPOUSE_ID;
      const recipientName = safeArrivalTarget?.recipientName || DEMO_SPOUSE_NAME;
      const trustedLinkId = safeArrivalTarget?.trustedLinkId;

      const { record, notificationMessage } = createFamilySafeCheckIn({
        familyLinkId: trustedLinkId || senderId,
        trustedLinkId,
        minorId: senderId,
        minorName: senderName,
        parentId: recipientId,
        recipientName,
        preset,
        customDestination,
      });

      setFamilyCircleState((prev) => appendSafeCheckInToState(prev, record));
      setSafeArrivalAlert(notificationMessage);
      showToast(notificationMessage);

      if (firebaseUser) {
        void saveFamilySafeCheckInInCloud(firebaseUser, record).catch(() => {});
      }
    },
    [firebaseUser, safeArrivalTarget, showToast]
  );

  const handleOpenFamilyChat = useCallback(
    (room: FamilyRoomRecord) => {
      setActiveFamilyChatRoomId(room.id);
      if (firebaseUser) {
        void ensureFamilyRoomInCloud(firebaseUser, room).catch(() => {});
      }
    },
    [firebaseUser]
  );

  const handleSendFamilyChatMessage = useCallback(
    (roomId: string, text: string) => {
      const targetRoom = familyCircleState.familyRooms.find((r) => r.id === roomId);
      if (!targetRoom) return;
      const senderRole: 'parent' | 'minor' =
        familyCircleState.role === 'minor' ? 'minor' : 'parent';
      const senderId =
        senderRole === 'parent' ? targetRoom.parentId : targetRoom.minorId;
      const senderName =
        senderRole === 'parent'
          ? stateRef.current.profile.displayName || targetRoom.parentName
          : stateRef.current.profile.displayName || targetRoom.minorName;

      const result = appendFamilyMessageToState(familyCircleState, {
        roomId,
        senderId,
        senderName,
        senderRole,
        text,
      });

      if (!result.ok) {
        showToast(result.error);
        return;
      }

      setFamilyCircleState(result.state);
      if (firebaseUser) {
        void sendFamilyChatMessageInCloud(firebaseUser, result.message).catch(() => {});
      }
    },
    [familyCircleState, firebaseUser, showToast]
  );

  const handleSwitchFamilyPreviewRole = useCallback(
    (nextRole: FamilyAccountRole) => {
      const uid = firebaseUser?.uid ?? stateRef.current.profile.id;
      const displayName = stateRef.current.profile.displayName || 'Voyexa Traveller';

      setFamilyCircleState((prev) => {
        if (nextRole === 'minor') {
          const parentLink =
            prev.linkedParent ?? {
              id: prev.linkedChildren[0]?.minorId ?? uid,
              minorId: prev.linkedChildren[0]?.minorId ?? uid,
              minorName: prev.linkedChildren[0]?.minorName ?? DEMO_CHILD_NAME,
              parentId: uid,
              parentName: displayName,
              linkCode: prev.activeLinkCode,
              linkedAt: new Date().toISOString(),
              active: true,
            };
          const seed = createDemoParentSeed(uid, displayName, prev.activeLinkCode);
          return {
            ...prev,
            role: 'minor',
            linkedParent: parentLink,
            familyRooms: prev.familyRooms.length > 0 ? prev.familyRooms : [seed.room],
            updatedAt: new Date().toISOString(),
          };
        }
        const seed = createDemoParentSeed(uid, displayName, prev.activeLinkCode);
        return {
          ...prev,
          role: 'parent',
          parentEmailVerified: true,
          linkedChildren: prev.linkedChildren.length > 0 ? prev.linkedChildren : [seed.link],
          safeCheckIns: prev.safeCheckIns.length > 0 ? prev.safeCheckIns : [seed.checkIn],
          familyRooms: prev.familyRooms.length > 0 ? prev.familyRooms : [seed.room],
          updatedAt: new Date().toISOString(),
        };
      });

      showToast(
        nextRole === 'minor'
          ? 'Switched to Minor (<18) Trusted Circle view — tap "I\'m Safe" to test Safe Arrival.'
          : 'Switched to Trusted Circle dashboard.'
      );
    },
    [firebaseUser, showToast]
  );

  const activeFamilyChatRoom = useMemo(
    () =>
      activeFamilyChatRoomId
        ? familyCircleState.familyRooms.find((r) => r.id === activeFamilyChatRoomId) ?? null
        : null,
    [activeFamilyChatRoomId, familyCircleState.familyRooms]
  );

  const handleMissionAction = useCallback(
    (actionId: MissionActionId) => {
      const primaryTrip = stateRef.current.trips[0];
      const primaryDestId = primaryTrip?.destinationId ?? 'kyoto';
      switch (actionId) {
        case 'vibe_quiz':
        case 'hidden_gems':
          setSelectedDestinationId(null);
          setActiveSection('explore');
          break;
        case 'community':
          if (stateRef.current.stealthMode) {
            showToast(
              'Community is hidden while Stealth Mode is active. Turn off Stealth Mode in Profile to restore it.'
            );
            break;
          }
          setActiveSection('community');
          break;
        case 'offline_toolkit':
        case 'emergency_hub':
        case 'healthcare_free':
        case 'emergency_sos':
        case 'safety_check_in':
          setActiveSection('health');
          break;
        case 'weather_alerts':
        case 'heritage_layer':
          setSelectedDestinationId(primaryDestId);
          setActiveSection('explore');
          break;
        case 'budget_fx':
          if (primaryTrip) setSelectedTripId(primaryTrip.id);
          setTripInitialTab('budget');
          setActiveSection('trips');
          break;
        case 'vault':
          if (primaryTrip) setSelectedTripId(primaryTrip.id);
          setTripInitialTab('vault');
          setActiveSection('trips');
          break;
        case 'travel_journal':
          if (primaryTrip) setSelectedTripId(primaryTrip.id);
          setTripInitialTab('journal');
          setActiveSection('trips');
          break;
        case 'historical_map':
          setMapFocusHeritageDestId(primaryDestId);
          setActiveSection('map');
          break;
        case 'wifi_spots':
          setMapFocusNomadHubDestId(primaryDestId);
          setActiveSection('map');
          break;
        case 'transit':
          setActiveSection('map');
          break;
        default:
          break;
      }
    },
    []
  );

  // Persist changes to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      saveAppState(state);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [state, hydrated]);

  // Listen to Firebase Google Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        cloudProfileReadyRef.current = false;
        cloudPostIdsRef.current = new Set();
        setPublicProfiles([]);
        setCloudMessageRooms([]);
        setCloudSharedTrips([]);
        setCloudSharedItems([]);
        setCloudSharedExpenses([]);
        setCloudSharedProposedStops([]);
        setCloudAdminAppointmentRequests([]);
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, signedIn: false },
        }));
      }
    });
    return () => unsub();
  }, []);

  // Bootstrap cloud profile & subscribe to real-time Firestore collections once Auth + IndexedDB are ready
  useEffect(() => {
    if (!hydrated || !authReady || !firebaseUser) return;
    let cancelled = false;
    cloudProfileReadyRef.current = false;

    const bootstrapProfile = async () => {
      try {
        const cloud = await fetchUserProfileFromCloud(firebaseUser);
        if (cancelled) return;
        if (cloud?.offline) {
          // Stay in offline-first IndexedDB mode until Firestore reconnects
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              id: firebaseUser.uid,
              signedIn: true,
            },
          }));
          return;
        }
        if (cloud?.profile) {
          skipNextProfileSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              ...cloud.profile,
              id: firebaseUser.uid,
              signedIn: true,
            },
            savedPlaceIds: cloud.savedPlaceIds ?? prev.savedPlaceIds,
            followingIds: cloud.followingIds ?? prev.followingIds,
            emergencyContacts: cloud.emergencyContacts ?? prev.emergencyContacts,
            innerCircle: cloud.innerCircle !== undefined ? cloud.innerCircle : prev.innerCircle,
            loyalty: cloud.loyalty ?? prev.loyalty,
          }));
        } else {
          const current = stateRef.current;
          const derivedHandle = firebaseUser.email
            ? `@${firebaseUser.email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24)}`
            : current.profile.username;
          const mergedProfile: UserProfile = {
            ...current.profile,
            id: firebaseUser.uid,
            signedIn: true,
            displayName: firebaseUser.displayName || current.profile.displayName,
            username: derivedHandle.length >= 2 ? derivedHandle : current.profile.username,
          };
          skipNextProfileSyncRef.current = true;
          setState((prev) => ({ ...prev, profile: mergedProfile }));
          await syncUserProfileToCloud(
            firebaseUser,
            mergedProfile,
            current.savedPlaceIds,
            current.followingIds,
            current.emergencyContacts,
            current.innerCircle,
            current.loyalty
          );
        }
        cloudProfileReadyRef.current = true;
      } catch (err) {
        console.warn('Profile sync deferred while offline or reconnecting:', err);
      }
    };

    void bootstrapProfile();

    const unsubscribe = subscribeUserCloudData(firebaseUser, {
      onTrips: (cloudTrips) => {
        if (cloudTrips.length > 0) {
          setState((prev) => ({ ...prev, trips: cloudTrips }));
        }
      },
      onItineraryItems: (cloudItems) => {
        if (cloudItems.length > 0) {
          setState((prev) => ({ ...prev, itineraryItems: cloudItems }));
        }
      },
      onExpenses: (cloudExpenses) => {
        if (cloudExpenses.length > 0) {
          setState((prev) => ({ ...prev, expenses: cloudExpenses }));
        }
      },
      onJournalEntries: (cloudEntries) => {
        setState((prev) => {
          const prevById = new Map(prev.journalEntries.map((e) => [e.id, e]));
          const cloudIds = new Set(cloudEntries.map((e) => e.id));
          const mergedCloud = cloudEntries.map((ce) => {
            const localMatch = prevById.get(ce.id);
            const preserveUnlockedResearch = Boolean(
              ce.isResearchNote &&
                ce.researchEncrypted &&
                ce.encryptedResearchPayload &&
                localMatch &&
                !localMatch.isLockedResearchNote &&
                localMatch.encryptedResearchPayload?.ciphertextBase64 ===
                  ce.encryptedResearchPayload.ciphertextBase64
            );
            return {
              ...ce,
              ...(preserveUnlockedResearch && localMatch
                ? {
                    title: localMatch.title,
                    body: localMatch.body,
                    locationNote: localMatch.locationNote,
                    researchMetadata: localMatch.researchMetadata,
                    isLockedResearchNote: false,
                  }
                : {}),
              photos: localMatch?.photos ?? [],
              photoCount: Math.max(ce.photoCount, localMatch?.photos.length ?? 0),
              pendingCloudSync: false,
            };
          });
          // Retain local entries that are still awaiting offline->online cloud sync
          const localPending = prev.journalEntries.filter(
            (e) => !cloudIds.has(e.id) && e.pendingCloudSync
          );
          const combined = [...localPending, ...mergedCloud].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
          return { ...prev, journalEntries: combined };
        });
      },
      onTimeCapsules: (cloudCapsules) => {
        setState((prev) => {
          const cloudIds = new Set(cloudCapsules.map((c) => c.id));
          const localPending = prev.timeCapsules.filter(
            (c) => !cloudIds.has(c.id) && c.pendingCloudSync
          );
          const combined = [...localPending, ...cloudCapsules].sort((a, b) =>
            a.unlockDate.localeCompare(b.unlockDate)
          );
          return { ...prev, timeCapsules: combined };
        });
      },
      onPreDepartureTasks: (cloudTasks) => {
        setState((prev) => {
          const cloudIds = new Set(cloudTasks.map((t) => t.id));
          const localPending = prev.preDepartureTasks.filter(
            (t) => !cloudIds.has(t.id) && t.pendingCloudSync
          );
          const combined = [...localPending, ...cloudTasks].sort(
            (a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)
          );
          return { ...prev, preDepartureTasks: combined };
        });
      },
      onCurrencyAlerts: (cloudAlerts) => {
        setState((prev) => {
          const cloudIds = new Set(cloudAlerts.map((a) => a.id));
          const localPending = prev.currencyAlerts.filter(
            (a) => !cloudIds.has(a.id) && a.pendingCloudSync
          );
          const combined = [...localPending, ...cloudAlerts].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
          return { ...prev, currencyAlerts: combined };
        });
      },
      onSafetyCheckIns: (cloudCheckIns) => {
        setState((prev) => {
          const cloudIds = new Set(cloudCheckIns.map((r) => r.id));
          const localPending = prev.safetyCheckIns.filter(
            (r) => !cloudIds.has(r.id) && r.pendingCloudSync
          );
          return {
            ...prev,
            safetyCheckIns: pruneSafetyCheckInHistory([...localPending, ...cloudCheckIns]),
          };
        });
      },
      onSharedTrips: (sharedTrips) => {
        setCloudSharedTrips(sharedTrips);
      },
      onSharedItineraryItems: (sharedItems) => {
        setCloudSharedItems(sharedItems);
      },
      onSharedExpenses: (sharedExpenses) => {
        setCloudSharedExpenses(sharedExpenses);
      },
      onSharedProposedStops: (sharedProposed) => {
        setCloudSharedProposedStops(sharedProposed);
      },
      onAppointmentRequests: (cloudReqs) => {
        setState((prev) => ({ ...prev, appointmentRequests: cloudReqs }));
      },
      onAdminAppointmentRequests: (adminReqs) => {
        setCloudAdminAppointmentRequests(adminReqs);
      },
      onCommunityPosts: (cloudPosts) => {
        cloudPostIdsRef.current = new Set(cloudPosts.map((p) => p.id));
        setState((prev) => {
          const prevById = new Map(prev.posts.map((p) => [p.id, p]));
          const mergedCloud = cloudPosts.map((cp) => {
            const localMatch = prevById.get(cp.id);
            return {
              ...cp,
              photos: localMatch?.photos ?? [],
              likedByMe: localMatch?.likedByMe ?? false,
              comments: cp.comments.length > 0 ? cp.comments : localMatch?.comments ?? [],
            };
          });
          const cloudIds = new Set(cloudPosts.map((p) => p.id));
          const seedRemaining = SEED_POSTS.filter((sp) => !cloudIds.has(sp.id)).map((sp) => {
            const localMatch = prevById.get(sp.id);
            return localMatch ?? sp;
          });
          return { ...prev, posts: [...mergedCloud, ...seedRemaining] };
        });
      },
      onPlayStoreRatings: (cloudRatings) => {
        cloudPlayStoreRatingIdsRef.current = new Set(cloudRatings.map((r) => r.id));
        setPlayStoreRatings((prev) => {
          const prevById = new Map(prev.map((r) => [r.id, r]));
          const hydratedCloud = cloudRatings.map((cr) => ({
            ...cr,
            helpfulByMe: prevById.get(cr.id)?.helpfulByMe ?? false,
          }));
          const nonCloudLocal = prev.filter((r) => !cloudPlayStoreRatingIdsRef.current.has(r.id));
          return mergePlayStoreRatings(hydratedCloud, [
            ...nonCloudLocal,
            ...SEED_PLAY_STORE_RATINGS,
          ]);
        });
      },
      onBusinessListings: (cloudListings) => {
        setState((prev) => ({ ...prev, customPlaces: cloudListings }));
      },
      onHealthcareProviders: (cloudProviders) => {
        setState((prev) => ({ ...prev, healthcareProviders: cloudProviders }));
      },
      onAuditLog: (cloudAudit) => {
        setState((prev) => ({ ...prev, moderationAuditLog: cloudAudit }));
      },
      onPublicProfiles: (profiles) => {
        setPublicProfiles(profiles);
      },
      onMessageRooms: (rooms) => {
        setCloudMessageRooms(rooms);
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [hydrated, authReady, firebaseUser]);

  // Debounced sync of private user profile & lists to Firestore when signed in
  useEffect(() => {
    if (!hydrated || !firebaseUser || !cloudProfileReadyRef.current) return;
    if (skipNextProfileSyncRef.current) {
      skipNextProfileSyncRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void syncUserProfileToCloud(
        firebaseUser,
        state.profile,
        state.savedPlaceIds,
        state.followingIds,
        state.emergencyContacts,
        state.innerCircle,
        state.loyalty
      ).catch(() => {
        // Offline or rule failure logged inside handleFirestoreError
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [
    hydrated,
    firebaseUser,
    state.profile,
    state.savedPlaceIds,
    state.followingIds,
    state.emergencyContacts,
    state.innerCircle,
    state.loyalty,
  ]);

  // Flush offline-created Travel Journal entries to Firestore automatically once back online
  useEffect(() => {
    if (!hydrated || !isOnline || !firebaseUser) return;
    const pending = state.journalEntries.filter((e) => e.pendingCloudSync);
    if (pending.length === 0) return;

    let active = true;
    void Promise.all(
      pending.map(async (entry) => {
        try {
          await saveJournalEntryToCloud(firebaseUser, entry);
          return entry.id;
        } catch {
          return null;
        }
      })
    ).then((syncedIds) => {
      if (!active) return;
      const done = new Set(syncedIds.filter((id): id is string => Boolean(id)));
      if (done.size > 0) {
        setState((prev) => ({
          ...prev,
          journalEntries: prev.journalEntries.map((e) =>
            done.has(e.id) ? { ...e, ownerId: firebaseUser.uid, pendingCloudSync: false } : e
          ),
        }));
      }
    });

    return () => {
      active = false;
    };
  }, [hydrated, isOnline, firebaseUser, state.journalEntries]);

  // Flush offline-sealed Travel Time Capsules (AES-GCM ciphertext only) to Firestore once online
  useEffect(() => {
    if (!hydrated || !isOnline || !firebaseUser) return;
    const pending = state.timeCapsules.filter((c) => c.pendingCloudSync);
    if (pending.length === 0) return;

    let active = true;
    void Promise.all(
      pending.map(async (capsule) => {
        try {
          await saveTimeCapsuleToCloud(firebaseUser, capsule);
          return capsule.id;
        } catch {
          return null;
        }
      })
    ).then((syncedIds) => {
      if (!active) return;
      const done = new Set(syncedIds.filter((id): id is string => Boolean(id)));
      if (done.size > 0) {
        setState((prev) => ({
          ...prev,
          timeCapsules: prev.timeCapsules.map((c) =>
            done.has(c.id) ? { ...c, ownerId: firebaseUser.uid, pendingCloudSync: false } : c
          ),
        }));
      }
    });

    return () => {
      active = false;
    };
  }, [hydrated, isOnline, firebaseUser, state.timeCapsules]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      showToast(`Signed in with Google as ${cred.user.displayName || cred.user.email}.`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Google Sign-In was cancelled.');
      } else if (code === 'auth/popup-blocked') {
        showToast('Popup blocked by browser. Allow popups to sign in with Google.');
      } else {
        showToast('Unable to complete Google Sign-In. Please check your connection.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleGoogleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      const cleanState = await clearUserLocalData({
        fxRates: stateRef.current.fxRates,
        weatherCache: stateRef.current.weatherCache,
        offlineAreas: stateRef.current.offlineAreas,
        theme: stateRef.current.theme,
        hasCompletedOnboarding: stateRef.current.hasCompletedOnboarding,
      });
      setState(cleanState);
      setSelectedTripId(null);
      setSelectedPlace(null);
      setSelectedDestinationId(null);
      setPublicProfiles([]);
      setCloudMessageRooms([]);
      setCloudSharedTrips([]);
      setCloudSharedItems([]);
      setCloudSharedExpenses([]);
      setCloudSharedProposedStops([]);
      setCloudAdminAppointmentRequests([]);
      showToast('Signed out cleanly — personal local data cleared from this device.');
    } catch {
      showToast('Sign out encountered an error.');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  // Refresh live FX rates on mount if online
  const refreshFxRates = useCallback(
    async (baseCurrency = 'USD') => {
      try {
        const res = await fetch(`/api/fx?base=${encodeURIComponent(baseCurrency)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.rates) {
          setState((prev) => ({
            ...prev,
            fxRates: {
              base: data.base,
              date: data.date,
              rates: { ...prev.fxRates.rates, ...data.rates },
              fetchedAt: data.fetchedAt,
              source: data.source,
              isLive: true,
            },
          }));
        }
      } catch {
        // Keep cached/offline baseline silently
      }
    },
    []
  );

  useEffect(() => {
    if (hydrated && isOnline && !state.fxRates.isLive) {
      refreshFxRates('USD');
    }
  }, [hydrated, isOnline, state.fxRates.isLive, refreshFxRates]);

  const allPlaces = useMemo(
    () => [...SEED_PLACES, ...state.customPlaces],
    [state.customPlaces]
  );

  const savedPlacesList = useMemo(() => {
    const savedSet = new Set(state.savedPlaceIds);
    return allPlaces.filter((place) => savedSet.has(place.id));
  }, [allPlaces, state.savedPlaceIds]);

  // Stage 3T + 4H: Geofenced "Near Me" Alerts (disabled while Stealth Mode is active)
  const nearMeAlerts = useNearMeAlerts({
    savedPlaces: savedPlacesList,
    forceDisabled: state.stealthMode,
    onToast: showToast,
  });

  const allMessageRooms = useMemo(() => {
    const cloudIds = new Set(cloudMessageRooms.map((r) => r.id));
    return [...cloudMessageRooms, ...state.messageRooms.filter((r) => !cloudIds.has(r.id))];
  }, [cloudMessageRooms, state.messageRooms]);

  const sharedTripMap = useMemo(
    () => new Map(cloudSharedTrips.map((t) => [t.id, t])),
    [cloudSharedTrips]
  );

  const allTrips = useMemo(() => {
    return [
      ...cloudSharedTrips,
      ...state.trips.filter((t) => !sharedTripMap.has(t.id)),
    ];
  }, [cloudSharedTrips, state.trips, sharedTripMap]);

  // Stage 3O: Deep-link handler for PWA local notification clicks (?openTrip=<id> & SW postMessage)
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const deepLinkTripId = params.get('openTrip');
      if (deepLinkTripId) {
        setSelectedTripId(deepLinkTripId);
        setTripInitialTab('itinerary');
        setActiveSection('trips');
        params.delete('openTrip');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Non-blocking URL parse guard
    }
  }, [hydrated]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; tripId?: string } | undefined;
      if (data?.type === 'VOYEXA_OPEN_TRIP' && data.tripId) {
        setSelectedTripId(data.tripId);
        setTripInitialTab('itinerary');
        setActiveSection('trips');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, []);

  // Stage 3O: Keep Service Worker local trip reminders synchronized on open, trip updates, and backgrounding
  useEffect(() => {
    if (!hydrated) return;
    const syncReminders = (forceCheck: boolean) => {
      void syncTripRemindersWithServiceWorker(allTrips, DESTINATIONS, {
        enabled: readTripRemindersEnabled(),
        forceCheck,
      });
    };

    syncReminders(true);

    const handleVisibilityChange = () => {
      syncReminders(true);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hydrated, allTrips]);

  const allItineraryItems = useMemo(() => {
    const sharedItemIds = new Set(cloudSharedItems.map((i) => i.id));
    return [
      ...cloudSharedItems,
      ...state.itineraryItems.filter(
        (i) => !sharedTripMap.has(i.tripId) && !sharedItemIds.has(i.id)
      ),
    ];
  }, [cloudSharedItems, state.itineraryItems, sharedTripMap]);

  const allExpenses = useMemo(() => {
    const sharedExpIds = new Set(cloudSharedExpenses.map((e) => e.id));
    return [
      ...cloudSharedExpenses,
      ...state.expenses.filter(
        (e) => !sharedTripMap.has(e.tripId) && !sharedExpIds.has(e.id)
      ),
    ];
  }, [cloudSharedExpenses, state.expenses, sharedTripMap]);

  const handleCreateEncryptedRoom = useCallback(
    async (
      roomName: string,
      roomType: 'group' | 'direct' | 'provider',
      peer?: PublicTravellerCard
    ): Promise<string | null> => {
      if (!firebaseUser) {
        showToast('Sign in with Google first to create a cloud-synced encrypted room.');
        return null;
      }
      const userAge = calculateAge(state.profile.dob);
      const userIsMinor = userAge !== null && userAge < 18;
      const peerIsMinor = peer ? peer.isMinor : userIsMinor;

      if (peer && userIsMinor !== peerIsMinor) {
        showToast(
          'Blocked by VOYEXA Child-Safety Policy: Adult and minor accounts cannot share messaging rooms.'
        );
        return null;
      }

      const roomId = `room-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const participantIds = peer ? [firebaseUser.uid, peer.uid] : [firebaseUser.uid];
      const participantNames = peer
        ? [state.profile.displayName, peer.displayName]
        : [state.profile.displayName];

      const newRoom: MessageRoom = {
        id: roomId,
        name: roomName,
        roomType,
        participantIds,
        participantNames,
        participantDobs: participantIds.map(() => (userIsMinor ? '2012-06-01' : state.profile.dob)),
        isCloudRoom: true,
        messages: [],
      };

      try {
        await createMessageRoomInCloud(firebaseUser, newRoom, userIsMinor, !userIsMinor);
        showToast(`Created cloud-synced AES-GCM room "${roomName}".`);
        return roomId;
      } catch {
        showToast('Unable to create encrypted cloud room right now.');
        return null;
      }
    },
    [firebaseUser, state.profile.dob, state.profile.displayName, showToast]
  );

  // Cross-module handlers
  const handleNavigate = (section: NavSection) => {
    if (section === 'community' && stateRef.current.stealthMode) {
      showToast(
        'Community is hidden while Stealth Mode is active. Turn off Stealth Mode in Profile to restore it.'
      );
      return;
    }
    setActiveSection(section);
    if (section !== 'explore') {
      setSelectedPlace(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSavePlace = (placeId: string) => {
    setState((prev) => {
      const exists = prev.savedPlaceIds.includes(placeId);
      const nextIds = exists
        ? prev.savedPlaceIds.filter((id) => id !== placeId)
        : [...prev.savedPlaceIds, placeId];
      showToast(exists ? 'Removed from Saved Places.' : 'Saved for offline access.');
      return { ...prev, savedPlaceIds: nextIds };
    });
  };

  const handleAddPlaceToTrip = (place: Place, tripId: string, dayNumber: number) => {
    const sharedTrip = sharedTripMap.get(tripId);
    const newItem: ItineraryItem = {
      id: `itin-${Date.now()}`,
      tripId,
      placeId: place.id,
      title: place.name,
      itemType:
        place.category === 'Restaurant' || place.category === 'Food Delivery'
          ? 'Meal'
          : place.category === 'Hotel'
          ? 'Accommodation'
          : place.category === 'Transport'
          ? 'Transport'
          : 'Attraction',
      dayNumber,
      sortOrder: allItineraryItems.filter((i) => i.tripId === tripId && i.dayNumber === dayNumber)
        .length,
      startTime: '10:00',
      notes: place.description.slice(0, 140),
      latitude: place.latitude,
      longitude: place.longitude,
      source: place.infoSource,
    };
    if (sharedTrip && firebaseUser) {
      void saveSharedItineraryItemToCloud(
        firebaseUser,
        state.profile.displayName,
        sharedTrip,
        newItem
      ).catch(() => {});
      showToast(`Added "${place.name}" to shared Day ${dayNumber}.`);
      return;
    }
    setState((prev) => ({
      ...prev,
      itineraryItems: [...prev.itineraryItems, newItem],
    }));
    if (firebaseUser) {
      void saveItineraryItemToCloud(firebaseUser, newItem).catch(() => {});
    }
    showToast(`Added "${place.name}" to Day ${dayNumber}.`);
  };

  const handleAddAiTripToMyTrips = useCallback(
    async (plan: ParsedAiItinerary) => {
      const { trip, items } = buildTripAndItemsFromAi(plan, stateRef.current.profile, DESTINATIONS);
      const seededTasks = createDefaultPreDepartureTasks(trip.id, firebaseUser?.uid).map((t) => ({
        ...t,
        pendingCloudSync: Boolean(firebaseUser),
      }));
      setState((prev) => ({
        ...prev,
        trips: [trip, ...prev.trips],
        itineraryItems: [...prev.itineraryItems, ...items],
        preDepartureTasks: [...prev.preDepartureTasks, ...seededTasks],
      }));
      if (firebaseUser) {
        void saveTripToCloud(firebaseUser, trip).catch(() => {});
        items.forEach((item) => {
          void saveItineraryItemToCloud(firebaseUser, item).catch(() => {});
        });
        seededTasks.forEach((task) => {
          void savePreDepartureTaskToCloud(firebaseUser, task).catch(() => {});
        });
      }
      setAiOpen(false);
      setSelectedTripId(trip.id);
      setTripInitialTab('itinerary');
      setActiveSection('trips');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(
        `Added AI Suggestion trip "${trip.name}" with ${items.length} ${
          items.length === 1 ? 'stop' : 'stops'
        } to My Trips.`
      );
    },
    [firebaseUser, showToast]
  );

  const handleMoveItineraryItem = (itemId: string, direction: 'up' | 'down') => {
    const sharedTarget = cloudSharedItems.find((i) => i.id === itemId);
    if (sharedTarget && firebaseUser) {
      const sharedTrip = sharedTripMap.get(sharedTarget.tripId);
      if (!sharedTrip) return;
      const siblings = cloudSharedItems
        .filter((i) => i.tripId === sharedTarget.tripId && i.dayNumber === sharedTarget.dayNumber)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const idx = siblings.findIndex((i) => i.id === itemId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return;
      const reordered = [...siblings];
      [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
      reordered.forEach((item, newIdx) => {
        void saveSharedItineraryItemToCloud(
          firebaseUser,
          state.profile.displayName,
          sharedTrip,
          {
            ...item,
            sortOrder: newIdx,
          },
          true
        ).catch(() => {});
      });
      return;
    }

    let swapped: ItineraryItem[] = [];
    setState((prev) => {
      const target = prev.itineraryItems.find((i) => i.id === itemId);
      if (!target) return prev;
      const siblings = prev.itineraryItems
        .filter((i) => i.tripId === target.tripId && i.dayNumber === target.dayNumber)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const idx = siblings.findIndex((i) => i.id === itemId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return prev;

      const reordered = [...siblings];
      [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
      const orderMap = new Map(reordered.map((item, newIdx) => [item.id, newIdx]));
      swapped = reordered.map((item, newIdx) => ({ ...item, sortOrder: newIdx }));

      return {
        ...prev,
        itineraryItems: prev.itineraryItems.map((item) =>
          orderMap.has(item.id) ? { ...item, sortOrder: orderMap.get(item.id)! } : item
        ),
      };
    });
    if (firebaseUser && swapped.length > 0) {
      swapped.forEach((item) => {
        void saveItineraryItemToCloud(firebaseUser, item).catch(() => {});
      });
    }
  };

  const handleReorderDayItineraryItems = useCallback(
    async (tripId: string, dayNumber: number, orderedItems: ItineraryItem[]) => {
      if (orderedItems.length === 0) return;
      const sharedTrip = sharedTripMap.get(tripId);
      const normalized = orderedItems.map((item, idx) => ({
        ...item,
        dayNumber,
        sortOrder: idx,
      }));

      if (sharedTrip && firebaseUser) {
        await Promise.all(
          normalized.map((item) =>
            saveSharedItineraryItemToCloud(
              firebaseUser,
              stateRef.current.profile.displayName,
              sharedTrip,
              item,
              true
            ).catch(() => {})
          )
        );
        return;
      }

      const byId = new Map(normalized.map((item) => [item.id, item]));
      setState((prev) => ({
        ...prev,
        itineraryItems: prev.itineraryItems.map((item) =>
          item.tripId === tripId && item.dayNumber === dayNumber && byId.has(item.id)
            ? byId.get(item.id)!
            : item
        ),
      }));

      if (firebaseUser) {
        await Promise.all(
          normalized.map((item) =>
            saveItineraryItemToCloud(firebaseUser, item).catch(() => {})
          )
        );
      }
    },
    [firebaseUser, sharedTripMap]
  );

  // Stage 4C: Persist multi-day Smart Weather Reschedule changes to IndexedDB + Firestore
  const handleApplyRescheduledItineraryItems = useCallback(
    async (tripId: string, updatedItems: ItineraryItem[]) => {
      if (updatedItems.length === 0) return;
      const sharedTrip = sharedTripMap.get(tripId);
      const validUpdates = updatedItems.filter((item) => item.tripId === tripId);
      if (validUpdates.length === 0) return;

      if (sharedTrip && firebaseUser) {
        await Promise.all(
          validUpdates.map((item) =>
            saveSharedItineraryItemToCloud(
              firebaseUser,
              stateRef.current.profile.displayName,
              sharedTrip,
              item,
              true
            ).catch(() => {})
          )
        );
        return;
      }

      const byId = new Map(validUpdates.map((item) => [item.id, item]));
      setState((prev) => ({
        ...prev,
        itineraryItems: prev.itineraryItems.map((item) =>
          item.tripId === tripId && byId.has(item.id)
            ? {
                ...item,
                dayNumber: byId.get(item.id)!.dayNumber,
                sortOrder: byId.get(item.id)!.sortOrder,
                startTime: byId.get(item.id)!.startTime,
              }
            : item
        ),
      }));

      if (firebaseUser) {
        await Promise.all(
          validUpdates.map((item) =>
            saveItineraryItemToCloud(firebaseUser, item).catch(() => {})
          )
        );
      }
    },
    [firebaseUser, sharedTripMap]
  );

  // Stage 4K: Save / remove AI Culture Coach cheat sheets offline in Trip Vault (IndexedDB)
  const handleSaveCultureCheatSheet = useCallback((sheet: SavedCultureCheatSheet) => {
    setState((prev) => ({
      ...prev,
      cultureCheatSheets: [
        sheet,
        ...prev.cultureCheatSheets.filter((s) => s.destinationId !== sheet.destinationId),
      ],
    }));
  }, []);

  const handleDeleteCultureCheatSheet = useCallback(
    (sheetId: string) => {
      setState((prev) => ({
        ...prev,
        cultureCheatSheets: prev.cultureCheatSheets.filter((s) => s.id !== sheetId),
      }));
      showToast('Cultural cheat sheet removed from Trip Vault.');
    },
    [showToast]
  );

  // Stage 4K: Inline edit business listings in Provider Dashboard (local IndexedDB + safe Firestore sync)
  const handleUpdateBusinessListing = useCallback(
    (
      listingId: string,
      updates: { name: string; openingHours: string; description: string }
    ) => {
      const target = stateRef.current.customPlaces.find((p) => p.id === listingId);
      setState((prev) => ({
        ...prev,
        customPlaces: prev.customPlaces.map((p) =>
          p.id === listingId
            ? {
                ...p,
                name: updates.name,
                openingHours: updates.openingHours,
                description: updates.description,
              }
            : p
        ),
      }));

      if (
        firebaseUser &&
        target &&
        target.ownerId === firebaseUser.uid &&
        target.listingStatus !== 'Published'
      ) {
        void updateBusinessListingDetailsInCloud(listingId, updates).catch(() => {});
      }

      appendAuditEntry(
        'business_review',
        'Provider Listing Updated',
        updates.name,
        'Updated listing details in Sandbox Provider Dashboard (DEC-17 = 0%).'
      );
    },
    [firebaseUser]
  );

  const handleToggleSandboxProviders = () => {
    const hasSandbox = state.healthcareProviders.some((p) => p.isSandboxEntry);
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to modify healthcare directory entries.');
      return;
    }
    if (hasSandbox) {
      const toRemove = state.healthcareProviders.filter((p) => p.isSandboxEntry);
      setState((prev) => ({
        ...prev,
        healthcareProviders: prev.healthcareProviders.filter((p) => !p.isSandboxEntry),
      }));
      if (firebaseUser && isVerifiedAdmin) {
        toRemove.forEach((p) => {
          void deleteHealthcareProviderInCloud(p.id).catch(() => {});
        });
      }
      showToast('Sandbox test clinics cleared. Healthcare directory returned to verified-only state.');
      return;
    }
    setState((prev) => ({
      ...prev,
      healthcareProviders: [...prev.healthcareProviders, ...SANDBOX_TEST_PROVIDERS],
    }));
    if (firebaseUser && isVerifiedAdmin) {
      SANDBOX_TEST_PROVIDERS.forEach((p) => {
        void saveHealthcareProviderInCloud(p).catch(() => {});
      });
    }
    showToast('Loaded explicitly marked Owner Sandbox test clinics for $0.00 request testing.');
  };

  const handleWeatherFetched = useCallback((snapshot: WeatherSnapshot) => {
    setState((prev) => ({
      ...prev,
      weatherCache: {
        ...prev.weatherCache,
        [snapshot.destinationId]: snapshot,
      },
    }));
  }, []);

  const appendAuditEntry = useCallback(
    (
      category: ModerationAuditEntry['category'],
      action: string,
      targetLabel: string,
      notes?: string
    ) => {
      const entry: ModerationAuditEntry = {
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        category,
        action,
        targetLabel,
        notes,
      };
      setState((prev) => ({
        ...prev,
        moderationAuditLog: [entry, ...prev.moderationAuditLog].slice(0, 100),
      }));
      if (firebaseUser) {
        void appendAuditEntryToCloud(firebaseUser, entry).catch(() => {});
      }
    },
    [firebaseUser]
  );

  // Stage 3U: Opens or creates a local AES-GCM E2EE room for a matched adult Travel Buddy ($0.00 offline)
  const handleOpenOrCreateBuddyRoom = useCallback(
    (buddy: TravellerPersona): string | null => {
      if (!isChildSafetyCompatibleForMatching(state.profile.dob, buddy)) {
        appendAuditEntry(
          'child_safety',
          'Blocked Adult/Minor Buddy Room',
          buddy.displayName,
          'HTTP 403 CHILD_SAFETY_ADULT_MINOR_BLOCKED — Permanent Rule #7 enforced with zero opt-in bypass.'
        );
        showToast(
          'Blocked by VOYEXA Child-Safety Policy: Adult and minor accounts cannot share messaging rooms.'
        );
        return null;
      }

      const existing = allMessageRooms.find((r) => r.participantIds.includes(buddy.id));
      if (existing) {
        showToast(`Opened encrypted room with ${buddy.displayName}.`);
        return existing.id;
      }

      const roomId = `room-buddy-${buddy.id}`;
      const newRoom: MessageRoom = {
        id: roomId,
        name: `Travel Buddy · ${buddy.displayName}`,
        roomType: 'direct',
        participantIds: [state.profile.id, buddy.id],
        participantNames: [state.profile.displayName, buddy.displayName],
        participantDobs: [state.profile.dob, buddy.dob],
        isCloudRoom: false,
        messages: [],
      };

      setState((prev) => ({
        ...prev,
        messageRooms: [newRoom, ...prev.messageRooms],
      }));
      showToast(`Started encrypted E2EE room with ${buddy.displayName}.`);
      return roomId;
    },
    [
      allMessageRooms,
      appendAuditEntry,
      showToast,
      state.profile.displayName,
      state.profile.dob,
      state.profile.id,
    ]
  );

  // Stage 4L: Global Missions Board state & E2EE handoff (Rule #7 child-safety enforced)
  const [communityInitialTab, setCommunityInitialTab] = useState<
    'feed' | 'missions' | 'messages' | null
  >(null);

  const handleOpenCommunityMissions = useCallback(() => {
    setCommunityDestFilterId(null);
    setCommunityInitialTab('missions');
    setActiveSection('community');
  }, []);

  const handleCreateGlobalMission = useCallback(
    (mission: GlobalMission) => {
      setState((prev) => ({
        ...prev,
        missions: [mission, ...prev.missions],
      }));
      appendAuditEntry(
        'community_moderation',
        'Global Mission Posted',
        mission.title,
        `Cohort: ${mission.audienceScope} · Visibility: ${mission.visibility}`
      );
    },
    [appendAuditEntry]
  );

  const handleReportGlobalMission = useCallback(
    (missionId: string) => {
      const target = stateRef.current.missions.find((m) => m.id === missionId);
      setState((prev) => ({
        ...prev,
        missions: prev.missions.map((m) =>
          m.id === missionId
            ? { ...m, reported: true, reportCount: (m.reportCount ?? 0) + 1 }
            : m
        ),
      }));
      appendAuditEntry(
        'community_moderation',
        'Global Mission Reported',
        target?.title ?? missionId,
        'Flagged by community member for safety review.'
      );
      showToast('Mission reported for community safety review.');
    },
    [appendAuditEntry, showToast]
  );

  const handleOpenOrCreateMissionRoom = useCallback(
    (mission: GlobalMission): string | null => {
      const safetyCheck = checkMissionJoinChildSafety(state.profile.dob, mission);
      if (!safetyCheck.allowed) {
        appendAuditEntry(
          'child_safety',
          'Blocked Adult/Minor Mission Room',
          mission.title,
          `HTTP ${safetyCheck.statusCode} ${safetyCheck.code} — Permanent Rule #7 enforced with zero opt-in bypass.`
        );
        showToast(safetyCheck.message);
        return null;
      }

      const roomId = `room-mission-${mission.id}`;
      const existing = allMessageRooms.find((r) => r.id === roomId);
      if (existing) {
        showToast(`Opened encrypted E2EE mission room for "${mission.title}".`);
        return existing.id;
      }

      const isSelfCreator = mission.creatorId === state.profile.id;
      const newRoom: MessageRoom = {
        id: roomId,
        name: `Mission · ${mission.title}`,
        roomType: 'group',
        participantIds: isSelfCreator
          ? [state.profile.id]
          : [state.profile.id, mission.creatorId],
        participantNames: isSelfCreator
          ? [state.profile.displayName]
          : [state.profile.displayName, mission.creatorName],
        participantDobs: isSelfCreator
          ? [state.profile.dob]
          : [state.profile.dob, mission.creatorDob],
        isCloudRoom: false,
        messages: [],
      };

      setState((prev) => ({
        ...prev,
        messageRooms: [newRoom, ...prev.messageRooms],
      }));
      showToast(`Joined encrypted E2EE room for "${mission.title}".`);
      return roomId;
    },
    [
      allMessageRooms,
      appendAuditEntry,
      showToast,
      state.profile.displayName,
      state.profile.dob,
      state.profile.id,
    ]
  );

  // Stage 4L: Daily IndexedDB refresh for Your Weekly Intelligence Report (100% client-side)
  useEffect(() => {
    if (!hydrated) return;
    if (!state.profile.signedIn || allTrips.length === 0) return;

    const todayKey = getLocalDateKey();
    if (!shouldRefreshWeeklyIntelligenceReport(state.weeklyIntelligenceReport, allTrips, todayKey)) {
      return;
    }

    const freshReport = generateWeeklyIntelligenceReport({
      profile: state.profile,
      trips: allTrips,
      expenses: allExpenses,
      destinations: DESTINATIONS,
      places: allPlaces,
      savedPlaceIds: state.savedPlaceIds,
      posts: state.posts,
      missions: state.missions,
    });

    if (freshReport) {
      setState((prev) => ({
        ...prev,
        weeklyIntelligenceReport: freshReport,
      }));
    }
  }, [
    hydrated,
    state.profile,
    state.weeklyIntelligenceReport,
    allTrips,
    allExpenses,
    allPlaces,
    state.savedPlaceIds,
    state.posts,
    state.missions,
  ]);

  const handleApproveBusinessListing = (placeId: string) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to publish listings.');
      return;
    }
    const target = state.customPlaces.find((p) => p.id === placeId);
    setState((prev) => ({
      ...prev,
      customPlaces: prev.customPlaces.map((p) =>
        p.id === placeId ? { ...p, listingStatus: 'Published', reviewNote: undefined } : p
      ),
    }));
    if (firebaseUser && isVerifiedAdmin) {
      void reviewBusinessListingInCloud(placeId, 'Published').catch(() => {});
    }
    appendAuditEntry(
      'business_review',
      'Approved & Published Listing',
      target?.name ?? placeId,
      'Published as Partner-provided (0% commission active).'
    );
    showToast(`Published "${target?.name ?? 'listing'}" to Explore & Global Map.`);
  };

  const handleRejectBusinessListing = (placeId: string, reason: string) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to reject listings.');
      return;
    }
    const target = state.customPlaces.find((p) => p.id === placeId);
    setState((prev) => ({
      ...prev,
      customPlaces: prev.customPlaces.map((p) =>
        p.id === placeId ? { ...p, listingStatus: 'Rejected', reviewNote: reason } : p
      ),
    }));
    if (firebaseUser && isVerifiedAdmin) {
      void reviewBusinessListingInCloud(placeId, 'Rejected', reason).catch(() => {});
    }
    appendAuditEntry('business_review', 'Rejected Listing', target?.name ?? placeId, reason);
    showToast(`Marked "${target?.name ?? 'listing'}" as Rejected.`);
  };

  const handleDismissPostReport = (postId: string) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to moderate posts.');
      return;
    }
    const target = state.posts.find((p) => p.id === postId);
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === postId ? { ...p, reported: false } : p)),
    }));
    if (firebaseUser && isVerifiedAdmin && cloudPostIdsRef.current.has(postId)) {
      void dismissCommunityPostReportInCloud(postId).catch(() => {});
    }
    appendAuditEntry(
      'community_moderation',
      'Dismissed Report',
      target ? `${target.authorHandle} (${target.authorLocation})` : postId
    );
    showToast('Report dismissed and post cleared.');
  };

  const handleRemoveReportedPost = (postId: string) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to remove reported posts.');
      return;
    }
    const target = state.posts.find((p) => p.id === postId);
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));
    if (firebaseUser && isVerifiedAdmin && cloudPostIdsRef.current.has(postId)) {
      void deleteCommunityPostInCloud(postId).catch(() => {});
    }
    appendAuditEntry(
      'community_moderation',
      'Removed Reported Post',
      target ? `${target.authorHandle} (${target.authorLocation})` : postId,
      'Removed via verified moderation governance.'
    );
    showToast('Reported post removed from community feed.');
  };

  const handleAddHealthcareProvider = (provider: HealthcareProvider) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to register healthcare providers.');
      return;
    }
    setState((prev) => ({
      ...prev,
      healthcareProviders: [provider, ...prev.healthcareProviders],
    }));
    if (firebaseUser && isVerifiedAdmin) {
      void saveHealthcareProviderInCloud(provider)
        .then(() => {
          appendAuditEntry(
            'healthcare_verification',
            'Registered Provider Candidate (Unverified)',
            provider.name,
            `${provider.providerType}${provider.isSandboxEntry ? ' [Sandbox]' : ''} — queued for independent non-paid verification.`
          );
          showToast(`Saved "${provider.name}" to cloud as Unverified candidate.`);
        })
        .catch(() => {
          setState((prev) => ({
            ...prev,
            healthcareProviders: prev.healthcareProviders.filter((p) => p.id !== provider.id),
          }));
          showToast('Firestore rejected provider candidate save — verify admin login and fields.');
        });
      return;
    }
    appendAuditEntry(
      'healthcare_verification',
      'Registered Provider Candidate (Unverified)',
      provider.name,
      `${provider.providerType}${provider.isSandboxEntry ? ' [Sandbox]' : ''} — queued for independent non-paid verification.`
    );
    showToast(`Added "${provider.name}" locally as Unverified candidate.`);
  };

  const handleReviewHealthcareProvider = (
    providerId: string,
    nextStatus: 'Verified' | 'Unverified',
    authority: string,
    notes: string
  ) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to update healthcare verification.');
      return;
    }
    const target = state.healthcareProviders.find((p) => p.id === providerId);
    if (!target) return;
    const updatedProvider: HealthcareProvider = {
      ...target,
      verificationStatus: nextStatus,
      verificationAuthority: authority,
      verificationNotes: notes,
      verifiedAt: nextStatus === 'Verified' ? new Date().toISOString() : target.verifiedAt,
      acceptsRequests: nextStatus === 'Verified' ? true : false,
    };
    setState((prev) => ({
      ...prev,
      healthcareProviders: prev.healthcareProviders.map((p) =>
        p.id === providerId ? updatedProvider : p
      ),
    }));
    if (firebaseUser && isVerifiedAdmin) {
      void saveHealthcareProviderInCloud(updatedProvider)
        .then(() => {
          appendAuditEntry(
            'healthcare_verification',
            nextStatus === 'Verified' ? 'Verified Provider (Non-Paid)' : 'Revoked Verification Badge',
            target.name,
            `Authority: ${authority} · ${notes}`
          );
          showToast(`Updated "${target.name}" to ${nextStatus} in Firestore.`);
        })
        .catch(() => {
          setState((prev) => ({
            ...prev,
            healthcareProviders: prev.healthcareProviders.map((p) =>
              p.id === providerId ? target : p
            ),
          }));
          showToast('Unable to update provider verification in Firestore.');
        });
      return;
    }
    appendAuditEntry(
      'healthcare_verification',
      nextStatus === 'Verified' ? 'Verified Provider (Non-Paid)' : 'Revoked Verification Badge',
      target.name,
      `Authority: ${authority} · ${notes}`
    );
    showToast(`Updated "${target.name}" to ${nextStatus}.`);
  };

  const handleToggleHealthcareAcceptsRequests = (providerId: string) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to update request availability.');
      return;
    }
    const target = state.healthcareProviders.find((p) => p.id === providerId);
    if (!target) return;
    const nextAccepts = !target.acceptsRequests;
    const updatedProvider: HealthcareProvider = {
      ...target,
      acceptsRequests: nextAccepts,
    };
    setState((prev) => ({
      ...prev,
      healthcareProviders: prev.healthcareProviders.map((p) =>
        p.id === providerId ? updatedProvider : p
      ),
    }));
    if (firebaseUser && isVerifiedAdmin) {
      void saveHealthcareProviderInCloud(updatedProvider)
        .then(() => {
          appendAuditEntry(
            'healthcare_verification',
            nextAccepts ? 'Resumed $0.00 Appointment Requests' : 'Paused Appointment Requests',
            target.name,
            'Administrative request intake availability updated by verified admin.'
          );
          showToast(
            nextAccepts
              ? `Resumed $0.00 appointment requests for "${target.name}".`
              : `Paused appointment requests for "${target.name}".`
          );
        })
        .catch(() => {
          setState((prev) => ({
            ...prev,
            healthcareProviders: prev.healthcareProviders.map((p) =>
              p.id === providerId ? target : p
            ),
          }));
          showToast('Unable to update provider availability in Firestore.');
        });
      return;
    }
    appendAuditEntry(
      'healthcare_verification',
      nextAccepts ? 'Resumed $0.00 Appointment Requests' : 'Paused Appointment Requests',
      target.name,
      'Administrative request intake availability updated by verified admin.'
    );
    showToast(
      nextAccepts
        ? `Resumed $0.00 appointment requests for "${target.name}".`
        : `Paused appointment requests for "${target.name}".`
    );
  };

  const handleDeleteHealthcareProvider = (providerId: string) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to remove healthcare entries.');
      return;
    }
    const target = state.healthcareProviders.find((p) => p.id === providerId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      healthcareProviders: prev.healthcareProviders.filter((p) => p.id !== providerId),
    }));
    if (firebaseUser && isVerifiedAdmin) {
      void deleteHealthcareProviderInCloud(providerId)
        .then(() => {
          appendAuditEntry(
            'healthcare_verification',
            'Deleted Healthcare Directory Entry',
            target.name,
            `${target.providerType}${target.isSandboxEntry ? ' [Sandbox]' : ''} removed from directory.`
          );
          showToast(`Removed "${target.name}" from Firestore healthcare directory.`);
        })
        .catch(() => {
          setState((prev) => ({
            ...prev,
            healthcareProviders: [target, ...prev.healthcareProviders],
          }));
          showToast('Unable to delete healthcare provider entry from Firestore.');
        });
      return;
    }
    appendAuditEntry(
      'healthcare_verification',
      'Deleted Healthcare Directory Entry',
      target.name,
      `${target.providerType}${target.isSandboxEntry ? ' [Sandbox]' : ''} removed from directory.`
    );
    showToast(`Removed "${target.name}" from healthcare directory.`);
  };

  const handleAdminUpdateAppointmentStatus = (
    request: AppointmentRequest,
    nextStatus: AppointmentRequest['status'],
    statusNote?: string
  ) => {
    if (firebaseUser && !isVerifiedAdmin) {
      showToast('Verified VOYEXA Admin role is required to update appointment statuses.');
      return;
    }
    const reviewedAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      appointmentRequests: prev.appointmentRequests.map((r) =>
        r.id === request.id
          ? { ...r, status: nextStatus, statusNote: statusNote ?? r.statusNote, reviewedAt }
          : r
      ),
    }));
    setCloudAdminAppointmentRequests((prev) =>
      prev.map((r) =>
        r.id === request.id
          ? { ...r, status: nextStatus, statusNote: statusNote ?? r.statusNote, reviewedAt }
          : r
      )
    );
    if (firebaseUser && isVerifiedAdmin) {
      void adminUpdateAppointmentStatusInCloud(request, nextStatus, statusNote)
        .then(() => {
          appendAuditEntry(
            'healthcare_verification',
            `Appointment Status: ${nextStatus}`,
            `${request.providerName} (${request.requesterName})`,
            statusNote
              ? `Non-EHR administrative update ($0.00 fee): ${statusNote}`
              : 'Non-EHR administrative lifecycle update ($0.00 patient fee preserved).'
          );
          showToast(`Synced "${nextStatus}" for ${request.requesterName} to Firestore.`);
        })
        .catch(() => {
          showToast('Unable to update appointment status in Firestore.');
        });
      return;
    }
    appendAuditEntry(
      'healthcare_verification',
      `Appointment Status: ${nextStatus}`,
      `${request.providerName} (${request.requesterName})`,
      statusNote
        ? `Non-EHR administrative update ($0.00 fee): ${statusNote}`
        : 'Non-EHR administrative lifecycle update ($0.00 patient fee preserved).'
    );
    showToast(`Updated appointment for ${request.requesterName} to "${nextStatus}".`);
  };

  const activeTripAiContext = useMemo(() => {
    if (activeSection !== 'trips') return null;
    const focusedTrip = allTrips.find((t) => t.id === selectedTripId) ?? allTrips[0] ?? null;
    if (!focusedTrip) return null;
    const dest = DESTINATIONS.find((d) => d.id === focusedTrip.destinationId) ?? null;
    return buildActiveTripContext(focusedTrip, dest, allItineraryItems);
  }, [activeSection, allTrips, selectedTripId, allItineraryItems]);

  const travelAchievements = useMemo(
    () =>
      computeTravelAchievements({
        profile: state.profile,
        currentUserId: firebaseUser?.uid ?? null,
        trips: allTrips,
        destinations: DESTINATIONS,
        itineraryItems: allItineraryItems,
        packingItems: state.packingItems,
        packingMetaByTrip: state.packingMetaByTrip,
        journalEntries: state.journalEntries,
        posts: state.posts,
      }),
    [
      state.profile,
      firebaseUser?.uid,
      allTrips,
      allItineraryItems,
      state.packingItems,
      state.packingMetaByTrip,
      state.journalEntries,
      state.posts,
    ]
  );

  // Stage 3X: Award +10 Voyexa Coins automatically whenever a new Travel Achievement badge unlocks
  useEffect(() => {
    if (!hydrated) return;
    const unlockedIds = travelAchievements.filter((a) => a.earned).map((a) => a.id);
    if (unlockedIds.length === 0) return;

    const check = awardNewAchievementBadges(stateRef.current.loyalty, unlockedIds);
    if (check.newlyAwardedIds.length > 0) {
      setState((prev) => {
        const applied = awardNewAchievementBadges(prev.loyalty, unlockedIds);
        return applied.newlyAwardedIds.length > 0
          ? { ...prev, loyalty: applied.nextState }
          : prev;
      });
      showToast(
        `+${check.coinsAwarded} Voyexa Coins earned for unlocking ${
          check.newlyAwardedIds.length === 1
            ? 'a Travel Achievement badge'
            : `${check.newlyAwardedIds.length} Travel Achievement badges`
        }!`
      );
    }
  }, [hydrated, travelAchievements, showToast]);

  const handlePurchaseRoyalFrame = useCallback(
    (frameId: Exclude<RoyalFrameId, 'none'>) => {
      const outcome = purchaseRoyalFrame(stateRef.current.loyalty, frameId);
      if (!outcome.ok) {
        showToast(outcome.error ?? 'Unable to unlock Royal Frame.');
        return;
      }
      setState((prev) => {
        const res = purchaseRoyalFrame(prev.loyalty, frameId);
        return res.ok ? { ...prev, loyalty: res.nextState } : prev;
      });
      showToast(
        `Unlocked & equipped the ${outcome.frame?.name ?? 'Royal'} Frame (-50 Voyexa Coins)!`
      );
    },
    [showToast]
  );

  const handleEquipRoyalFrame = useCallback(
    (frameId: RoyalFrameId) => {
      const outcome = equipRoyalFrame(stateRef.current.loyalty, frameId);
      if (!outcome.ok) {
        showToast(outcome.error ?? 'Unable to equip Royal Frame.');
        return;
      }
      setState((prev) => {
        const res = equipRoyalFrame(prev.loyalty, frameId);
        return res.ok ? { ...prev, loyalty: res.nextState } : prev;
      });
      showToast(
        frameId === 'none'
          ? 'Switched avatar frame back to Classic VOYEXA Ring.'
          : 'Royal Frame equipped across your Profile and Community Feed.'
      );
    },
    [showToast]
  );

  const weeklyDispatch = useMemo(
    () => buildWeeklyDispatch(DESTINATIONS, allPlaces, state.posts),
    [allPlaces, state.posts]
  );

  const handleSubscribeInnerCircle = useCallback(
    (memberName: string, memberHandle: string) => {
      const membership: InnerCircleMembership = {
        subscribed: true,
        memberName,
        memberHandle,
        subscribedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        innerCircle: membership,
      }));
      setDispatchOpen(true);
      showToast(
        firebaseUser
          ? 'Welcome to the VOYEXA Inner Circle! Synced to your account & Weekly Dispatch unlocked.'
          : 'Welcome to the VOYEXA Inner Circle! Saved offline & Weekly Dispatch unlocked.'
      );
    },
    [firebaseUser, showToast]
  );

  const handleUnsubscribeInnerCircle = useCallback(() => {
    setState((prev) => ({
      ...prev,
      innerCircle: prev.innerCircle
        ? { ...prev.innerCircle, subscribed: false }
        : {
            subscribed: false,
            memberName: prev.profile.displayName,
            memberHandle: prev.profile.username,
            subscribedAt: '',
          },
    }));
    setDispatchOpen(false);
    showToast('You have left the VOYEXA Inner Circle. You can rejoin anytime for $0.00.');
  }, [showToast]);

  const handleOpenPostcardStudio = useCallback((destinationId?: string) => {
    setPostcardInitialDestId(destinationId || DESTINATIONS[0]?.id || 'kyoto');
    setPostcardOpen(true);
  }, []);

  const contextLabel = `Active VOYEXA screen: ${activeSection}${
    activeTripAiContext
      ? ` (Trip: ${activeTripAiContext.tripName} · Destination: ${activeTripAiContext.destinationName})`
      : selectedDestinationId
      ? ` (Destination: ${selectedDestinationId})`
      : ''
  }`;

  return (
    <div className="min-h-screen bg-[#F5F7FA] pb-28 text-[#0B1F3B] transition-colors duration-200 dark:bg-[#0B1F3B] dark:text-[#F5F7FA] md:pb-8">
      <TopNav
        activeSection={activeSection}
        onNavigate={handleNavigate}
        profile={state.profile}
        isOnline={isOnline}
        authPhotoUrl={firebaseUser?.photoURL}
        theme={state.theme}
        stealthMode={state.stealthMode}
        onToggleTheme={handleToggleTheme}
        fxRates={state.fxRates}
        onRefreshFx={() => refreshFxRates('USD')}
        currencyAlerts={state.currencyAlerts}
        onSaveCurrencyAlert={handleSaveCurrencyAlert}
      />

      <main>
        {!hydrated && (
          <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
            <CloudSyncSkeleton label="Restoring offline travel workspace..." />
          </div>
        )}
        {fxAlertBannerMessages.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8"
          >
            <div className="voyexa-royal-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0284C7]/35 bg-white/95 px-4 py-3 shadow-md backdrop-blur-md dark:border-[#00D4FF]/40 dark:bg-[#112A4D]/95">
              <div className="min-w-0 flex-1 space-y-0.5">
                {fxAlertBannerMessages.map((msg) => (
                  <p
                    key={msg}
                    className="font-mono text-xs font-bold text-[#0B1F3B] dark:text-[#00D4FF] sm:text-sm"
                  >
                    {msg}
                  </p>
                ))}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFxAlertBannerMessages([]);
                    handleNavigate('profile');
                  }}
                  className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-[#0284C7]/35 bg-[#00D4FF]/12 px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:border-[#00D4FF]/40 dark:text-[#00D4FF]"
                >
                  Manage Alerts
                </button>
                <button
                  type="button"
                  onClick={() => setFxAlertBannerMessages([])}
                  aria-label="Dismiss FX alert banner"
                  className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#183864]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}
        <div key={activeSection} className="voyexa-page-enter">
        {activeSection === 'home' && (
          <HomeView
            profile={state.profile}
            currentUserId={firebaseUser?.uid ?? state.profile.id}
            destinations={DESTINATIONS}
            places={allPlaces}
            posts={state.posts}
            trips={allTrips}
            dismissedPostTripIds={state.dismissedPostTripIds}
            journalEntries={state.journalEntries}
            achievements={travelAchievements}
            savedPlaceIds={state.savedPlaceIds}
            healthcareProviders={state.healthcareProviders}
            fxRates={state.fxRates}
            isOnline={isOnline}
            onRefreshFx={() => refreshFxRates('USD')}
            currencyAlerts={state.currencyAlerts}
            onSaveCurrencyAlert={handleSaveCurrencyAlert}
            onChangeLanguage={(lang: SupportedLanguage) => {
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, preferredLanguage: lang },
              }));
            }}
            onNavigate={handleNavigate}
            onSelectDestination={(id) => {
              setSelectedDestinationId(id);
              setActiveSection('explore');
            }}
            onSelectPlace={(place) => {
              setSelectedDestinationId(place.destinationId);
              setSelectedPlace(place);
              setActiveSection('explore');
            }}
            onOpenTrip={(tripId) => {
              setSelectedTripId(tripId);
              setTripInitialTab('itinerary');
              setActiveSection('trips');
            }}
            onOpenTripFreeTime={(tripId) => {
              setSelectedTripId(tripId);
              setTripInitialTab('free_time');
              setActiveSection('trips');
            }}
            onOpenTripJournal={(tripId) => {
              if (tripId) {
                setSelectedTripId(tripId);
              }
              setTripInitialTab('journal');
              setActiveSection('trips');
            }}
            onOpenAiConcierge={(prefill) => {
              setAiPrefillPrompt(prefill);
              setAiOpen(true);
            }}
            onOpenTripWrapped={() => setWrappedOpen(true)}
            onDismissPostTrip={handleDismissPostTrip}
            onWritePostTripReview={handleWritePostTripReview}
            onMissionAction={handleMissionAction}
            onChangeMission={() => setMissionPickerOpen(true)}
            familyCircleState={familyCircleState}
            onGenerateFamilyLinkCode={handleGenerateFamilyLinkCode}
            onOpenSafeArrival={handleOpenSafeArrival}
            onOpenFamilyChat={handleOpenFamilyChat}
            onOpenFamilySetup={() => setFamilySetupModalOpen(true)}
            onRequestTrustedLink={handleRequestTrustedLink}
            onRespondToTrustedLink={handleRespondToTrustedLink}
            onSwitchFamilyPreviewRole={handleSwitchFamilyPreviewRole}
            weatherCache={state.weatherCache}
            stealthMode={state.stealthMode}
            onOpenCommunityForDestination={handleOpenCommunityForDestination}
            intelligenceReport={state.weeklyIntelligenceReport}
            onOpenCommunityMissions={handleOpenCommunityMissions}
            onAddAiTripToMyTrips={handleAddAiTripToMyTrips}
            onToast={showToast}
          />
        )}

        {activeSection === 'explore' && (
          <ExploreView
            destinations={DESTINATIONS}
            places={allPlaces}
            posts={state.posts}
            trips={allTrips}
            savedPlaceIds={state.savedPlaceIds}
            selectedDestinationId={selectedDestinationId}
            selectedPlace={selectedPlace}
            weatherCache={state.weatherCache}
            isOnline={isOnline}
            preferredLanguage={state.profile.preferredLanguage}
            travelStyleMode={state.travelStyleMode}
            onChangeTravelStyleMode={handleChangeTravelStyleMode}
            onSelectDestination={setSelectedDestinationId}
            onSelectPlace={setSelectedPlace}
            onToggleSavePlace={handleToggleSavePlace}
            onAddPlaceToTrip={handleAddPlaceToTrip}
            onViewDestinationOnMap={(destId) => {
              setMapFocusDestId(destId);
              setActiveSection('map');
            }}
            onShowHeritageOnMap={(destId) => {
              setMapFocusHeritageDestId(destId);
              setActiveSection('map');
            }}
            onPlanTripForDestination={(destId) => {
              setTripPrefillDestId(destId);
              setActiveSection('trips');
            }}
            onWeatherFetched={handleWeatherFetched}
            onOpenCulturalConcierge={(destination, prefill) => {
              setSelectedDestinationId(destination.id);
              setAiInitialMode('cultural');
              if (prefill) {
                setAiPrefillPrompt(prefill);
              }
              setAiOpen(true);
            }}
            onAskHeritageAi={(prompt) => {
              setAiInitialMode('general');
              setAiPrefillPrompt(prompt);
              setAiOpen(true);
            }}
            onGenerateCollectionTrip={(prompt) => {
              setAiInitialMode('general');
              setAiPrefillPrompt(prompt);
              setAiOpen(true);
            }}
            onOpenSandboxReservation={(place) => setSandboxReservationPlace(place)}
            onOpenPartnerBooking={(place) => setPartnerBookingTarget({ place })}
            missionPersona={state.profile.missionPersona}
            nomadCheckIns={state.nomadCheckIns}
            onToggleNomadCheckIn={handleToggleNomadCheckIn}
            onOpenNomadHubOnMap={handleOpenNomadHubOnMap}
            cultureCheatSheets={state.cultureCheatSheets}
            onSaveCultureCheatSheet={handleSaveCultureCheatSheet}
            onToast={showToast}
          />
        )}

        {activeSection === 'map' && (
          <GlobalMapView
            destinations={DESTINATIONS}
            places={allPlaces}
            healthcareProviders={state.healthcareProviders}
            trips={allTrips}
            itineraryItems={allItineraryItems}
            savedPlaceIds={state.savedPlaceIds}
            offlineAreas={state.offlineAreas}
            nomadCheckIns={state.nomadCheckIns}
            emergencyContacts={state.emergencyContacts}
            stealthMode={state.stealthMode}
            theme={state.theme}
            preferredLanguage={state.profile.preferredLanguage}
            focusDestinationId={mapFocusDestId}
            focusHeritageDestinationId={mapFocusHeritageDestId}
            focusNomadHubDestinationId={mapFocusNomadHubDestId}
            focusFreeTimeDestinationId={mapFocusFreeTimeTarget?.destinationId ?? null}
            focusFreeTimeSpotId={mapFocusFreeTimeTarget?.spotId ?? null}
            autoTriggerSafeCorridor={autoTriggerSafeCorridor}
            onClearFocusDestination={() => setMapFocusDestId(null)}
            onClearFocusHeritageDestination={() => setMapFocusHeritageDestId(null)}
            onClearFocusNomadHub={() => setMapFocusNomadHubDestId(null)}
            onClearFocusFreeTime={() => setMapFocusFreeTimeTarget(null)}
            onClearAutoTriggerSafeCorridor={() => setAutoTriggerSafeCorridor(false)}
            onToggleSavePlace={handleToggleSavePlace}
            onToggleNomadCheckIn={handleToggleNomadCheckIn}
            onSelectPlaceDetail={(place) => {
              setSelectedDestinationId(place.destinationId);
              setSelectedPlace(place);
              setActiveSection('explore');
            }}
            onSelectDestinationDetail={(destId) => {
              setSelectedDestinationId(destId);
              setActiveSection('explore');
            }}
            onAddPlaceToTrip={handleAddPlaceToTrip}
            onSaveOfflineArea={(snapshot: OfflineAreaSnapshot) => {
              setState((prev) => ({
                ...prev,
                offlineAreas: [
                  snapshot,
                  ...prev.offlineAreas.filter((a) => a.destinationId !== snapshot.destinationId),
                ],
              }));
              showToast(`Cached ${snapshot.destinationName} map sector for offline use.`);
            }}
            onOpenSandboxReservation={(place) => setSandboxReservationPlace(place)}
            onOpenPartnerBooking={(place, tripId) => setPartnerBookingTarget({ place, tripId })}
            onAskHeritageAi={(prompt) => {
              setAiInitialMode('general');
              setAiPrefillPrompt(prompt);
              setAiOpen(true);
            }}
            onToast={showToast}
          />
        )}

        {activeSection === 'trips' && (
          <TripsView
            profile={state.profile}
            theme={state.theme}
            stealthMode={state.stealthMode}
            currentUserId={firebaseUser?.uid ?? null}
            isCloudSignedIn={Boolean(firebaseUser)}
            publicProfiles={publicProfiles}
            destinations={DESTINATIONS}
            places={allPlaces}
            trips={allTrips}
            itineraryItems={allItineraryItems}
            expenses={allExpenses}
            packingItems={state.packingItems}
            packingMetaByTrip={state.packingMetaByTrip}
            journalEntries={state.journalEntries}
            timeCapsules={state.timeCapsules}
            vaultDocs={state.vaultDocs}
            sandboxReservations={state.sandboxReservations}
            onOpenPartnerBooking={(place, tripId) => setPartnerBookingTarget({ place, tripId })}
            onDeleteSandboxReservation={handleDeleteSandboxReservation}
            preDepartureTasks={state.preDepartureTasks}
            onTogglePreDepartureTask={handleTogglePreDepartureTask}
            onAddPreDepartureTask={handleAddPreDepartureTask}
            onDeletePreDepartureTask={handleDeletePreDepartureTask}
            onSeedPreDepartureTasks={handleSeedPreDepartureTasks}
            onClearPreDepartureTasks={handleClearPreDepartureTasks}
            onResetPreDepartureTasks={handleResetPreDepartureTasks}
            savedPlaceIds={state.savedPlaceIds}
            fxRates={state.fxRates}
            currencyAlerts={state.currencyAlerts}
            onSaveCurrencyAlert={handleSaveCurrencyAlert}
            weatherCache={state.weatherCache}
            isOnline={isOnline}
            selectedTripId={selectedTripId}
            initialWorkspaceTab={tripInitialTab}
            onClearInitialWorkspaceTab={() => setTripInitialTab(null)}
            prefillDestinationId={tripPrefillDestId}
            onClearPrefillDestination={() => setTripPrefillDestId(null)}
            onSelectTrip={setSelectedTripId}
            onCreateTrip={(trip: Trip) => {
              const seededTasks = createDefaultPreDepartureTasks(
                trip.id,
                firebaseUser?.uid
              ).map((t) => ({
                ...t,
                pendingCloudSync: Boolean(firebaseUser),
              }));
              setState((prev) => ({
                ...prev,
                trips: [trip, ...prev.trips],
                preDepartureTasks: [...prev.preDepartureTasks, ...seededTasks],
              }));
              if (firebaseUser) {
                void saveTripToCloud(firebaseUser, trip).catch(() => {});
                seededTasks.forEach((task) => {
                  void savePreDepartureTaskToCloud(firebaseUser, task).catch(() => {});
                });
              }
              showToast(
                `Created trip "${trip.name}" with 6 Pre-Departure Checklist tasks.`
              );
            }}
            onDeleteTrip={(tripId: string) => {
              const sharedTrip = sharedTripMap.get(tripId);
              if (sharedTrip && firebaseUser) {
                void deleteSharedTripInCloud(sharedTrip).catch(() => {});
                setSelectedTripId(null);
                showToast('Shared group trip deleted.');
                return;
              }
              const itemsToDelete = state.itineraryItems.filter((i) => i.tripId === tripId);
              const expensesToDelete = state.expenses.filter((e) => e.tripId === tripId);
              const journalsToDelete = state.journalEntries.filter((j) => j.tripId === tripId);
              const capsulesToDelete = state.timeCapsules.filter((c) => c.tripId === tripId);
              const tasksToDelete = state.preDepartureTasks.filter((t) => t.tripId === tripId);
              setState((prev) => {
                const nextMeta = { ...prev.packingMetaByTrip };
                delete nextMeta[tripId];
                return {
                  ...prev,
                  trips: prev.trips.filter((t) => t.id !== tripId),
                  itineraryItems: prev.itineraryItems.filter((i) => i.tripId !== tripId),
                  expenses: prev.expenses.filter((e) => e.tripId !== tripId),
                  packingItems: prev.packingItems.filter((p) => p.tripId !== tripId),
                  packingMetaByTrip: nextMeta,
                  journalEntries: prev.journalEntries.filter((j) => j.tripId !== tripId),
                  timeCapsules: prev.timeCapsules.filter((c) => c.tripId !== tripId),
                  sandboxReservations: prev.sandboxReservations.filter((r) => r.tripId !== tripId),
                  preDepartureTasks: prev.preDepartureTasks.filter((t) => t.tripId !== tripId),
                };
              });
              if (firebaseUser) {
                void deleteTripFromCloud(firebaseUser, tripId).catch(() => {});
                itemsToDelete.forEach((i) => {
                  void deleteItineraryItemFromCloud(firebaseUser, i.id).catch(() => {});
                });
                expensesToDelete.forEach((e) => {
                  void deleteExpenseFromCloud(firebaseUser, e.id).catch(() => {});
                });
                journalsToDelete.forEach((j) => {
                  void deleteJournalEntryFromCloud(firebaseUser, j.id).catch(() => {});
                });
                capsulesToDelete.forEach((c) => {
                  void deleteTimeCapsuleFromCloud(firebaseUser, c.id).catch(() => {});
                });
                tasksToDelete.forEach((t) => {
                  void deletePreDepartureTaskFromCloud(firebaseUser, t.id).catch(() => {});
                });
              }
              setSelectedTripId(null);
              showToast('Trip removed from workspace.');
            }}
            onConvertTripToShared={async (trip: Trip) => {
              if (!firebaseUser) {
                showToast('Sign in with Google first to enable group collaboration.');
                return;
              }
              const tripItems = allItineraryItems.filter((i) => i.tripId === trip.id);
              const tripExps = allExpenses.filter((e) => e.tripId === trip.id);
              try {
                const shared = await convertTripToSharedInCloud(
                  firebaseUser,
                  state.profile,
                  trip,
                  tripItems,
                  tripExps
                );
                setState((prev) => ({
                  ...prev,
                  trips: prev.trips.filter((t) => t.id !== trip.id),
                  itineraryItems: prev.itineraryItems.filter((i) => i.tripId !== trip.id),
                  expenses: prev.expenses.filter((e) => e.tripId !== trip.id),
                }));
                setSelectedTripId(shared.id);
                showToast(
                  `Enabled live group co-editing! Invite code: ${shared.inviteCode}`
                );
              } catch {
                showToast('Could not enable group co-editing right now.');
              }
            }}
            onJoinSharedTripByCode={async (code: string): Promise<JoinSharedTripResult> => {
              if (!firebaseUser) {
                return { ok: false, error: 'Sign in with Google first.' };
              }
              const res = await joinSharedTripByInviteCode(firebaseUser, state.profile, code);
              if (res.blockedByChildSafety) {
                appendAuditEntry(
                  'child_safety',
                  'Blocked Cross-Cohort Shared Trip Join',
                  res.tripName || code,
                  'Permanent Rule #7 enforced: adult and minor accounts cannot co-edit the same group trip.'
                );
              } else if (res.ok) {
                if (res.tripId) setSelectedTripId(res.tripId);
                showToast(`Joined shared group trip "${res.tripName}"!`);
              }
              return res;
            }}
            onAddTripCollaborator={async (trip: Trip, peer: PublicTravellerCard) => {
              if (!firebaseUser) return;
              try {
                await addCollaboratorToSharedTrip(firebaseUser, trip, peer);
                showToast(`Added ${peer.displayName} to "${trip.name}".`);
              } catch (err) {
                showToast(
                  err instanceof Error ? err.message : 'Unable to add collaborator.'
                );
              }
            }}
            onRemoveTripCollaborator={async (trip: Trip, targetUid: string) => {
              if (!firebaseUser) return;
              try {
                await removeCollaboratorFromSharedTrip(firebaseUser, trip, targetUid);
                showToast('Collaborator removed and access revoked immediately.');
              } catch {
                showToast('Could not remove collaborator.');
              }
            }}
            onLeaveSharedTrip={async (trip: Trip) => {
              if (!firebaseUser) return;
              try {
                await leaveSharedTripInCloud(firebaseUser, trip);
                setSelectedTripId(null);
                showToast(`Left shared trip "${trip.name}".`);
              } catch {
                showToast('Unable to leave shared trip right now.');
              }
            }}
            onToggleSharedTripInvite={async (trip: Trip, enabled: boolean) => {
              if (!firebaseUser) return;
              try {
                await toggleSharedTripInviteInCloud(trip, enabled);
                showToast(enabled ? 'Group invites unlocked.' : 'Group invites locked.');
              } catch {
                showToast('Unable to update invite status.');
              }
            }}
            onRotateSharedTripInviteCode={async (trip: Trip) => {
              if (!firebaseUser) return;
              try {
                const newCode = await rotateSharedTripInviteCodeInCloud(firebaseUser, trip);
                showToast(`Rotated invite code to ${newCode}. Previous code deactivated.`);
              } catch {
                showToast('Unable to rotate invite code.');
              }
            }}
            proposedStops={cloudSharedProposedStops}
            onProposeSharedStop={async (
              trip: Trip,
              input: {
                title: string;
                category: ProposedStopCategory;
                dayNumber: number;
                notes: string;
                placeId?: string;
              }
            ) => {
              if (!firebaseUser) {
                showToast('Sign in with Google to propose stops in a shared group trip.');
                return;
              }
              try {
                await proposeSharedTripStopInCloud(
                  firebaseUser,
                  state.profile.displayName,
                  trip,
                  input
                );
                showToast(`Proposed "${input.title}" for group voting.`);
              } catch {
                showToast('Unable to propose stop right now. Check your connection.');
              }
            }}
            onVoteSharedStop={async (
              trip: Trip,
              stop: ProposedStop,
              voteType: 'up' | 'down'
            ) => {
              if (!firebaseUser) {
                showToast('Sign in with Google to vote on proposed stops.');
                return;
              }
              try {
                await voteSharedTripStopInCloud(firebaseUser, trip, stop, voteType);
              } catch {
                showToast('Unable to record vote right now.');
              }
            }}
            onDeleteProposedStop={async (tripId: string, stopId: string) => {
              if (!firebaseUser) return;
              try {
                await deleteSharedTripStopInCloud(tripId, stopId);
                showToast('Proposed stop removed.');
              } catch {
                showToast('Unable to remove proposed stop.');
              }
            }}
            onAddItineraryItem={(item: ItineraryItem) => {
              const sharedTrip = sharedTripMap.get(item.tripId);
              if (sharedTrip && firebaseUser) {
                void saveSharedItineraryItemToCloud(
                  firebaseUser,
                  state.profile.displayName,
                  sharedTrip,
                  item
                ).catch(() => {});
                showToast(`Added "${item.title}" to shared Day ${item.dayNumber}.`);
                return;
              }
              setState((prev) => ({
                ...prev,
                itineraryItems: [...prev.itineraryItems, item],
              }));
              if (firebaseUser) {
                void saveItineraryItemToCloud(firebaseUser, item).catch(() => {});
              }
              showToast(`Added "${item.title}" to Day ${item.dayNumber}.`);
            }}
            onBulkAddItineraryItems={(items: ItineraryItem[]) => {
              if (items.length === 0) return;
              const sharedTrip = sharedTripMap.get(items[0].tripId);
              if (sharedTrip && firebaseUser) {
                items.forEach((item) => {
                  void saveSharedItineraryItemToCloud(
                    firebaseUser,
                    state.profile.displayName,
                    sharedTrip,
                    item
                  ).catch(() => {});
                });
                return;
              }
              setState((prev) => ({
                ...prev,
                itineraryItems: [...prev.itineraryItems, ...items],
              }));
              if (firebaseUser) {
                items.forEach((item) => {
                  void saveItineraryItemToCloud(firebaseUser, item).catch(() => {});
                });
              }
            }}
            onMoveItineraryItem={handleMoveItineraryItem}
            onReorderDayItems={handleReorderDayItineraryItems}
            onApplyRescheduledItems={handleApplyRescheduledItineraryItems}
            onChangeItemDay={(itemId: string, newDay: number) => {
              const sharedTarget = cloudSharedItems.find((i) => i.id === itemId);
              if (sharedTarget && firebaseUser) {
                const sharedTrip = sharedTripMap.get(sharedTarget.tripId);
                if (sharedTrip) {
                  void saveSharedItineraryItemToCloud(
                    firebaseUser,
                    state.profile.displayName,
                    sharedTrip,
                    { ...sharedTarget, dayNumber: newDay },
                    true
                  ).catch(() => {});
                }
                return;
              }
              const target = state.itineraryItems.find((i) => i.id === itemId);
              setState((prev) => ({
                ...prev,
                itineraryItems: prev.itineraryItems.map((i) =>
                  i.id === itemId ? { ...i, dayNumber: newDay } : i
                ),
              }));
              if (firebaseUser && target) {
                void saveItineraryItemToCloud(firebaseUser, {
                  ...target,
                  dayNumber: newDay,
                }).catch(() => {});
              }
            }}
            onToggleItineraryItemVisited={(itemId: string) => {
              const sharedTarget = cloudSharedItems.find((i) => i.id === itemId);
              if (sharedTarget && firebaseUser) {
                const sharedTrip = sharedTripMap.get(sharedTarget.tripId);
                if (sharedTrip) {
                  void saveSharedItineraryItemToCloud(
                    firebaseUser,
                    state.profile.displayName,
                    sharedTrip,
                    { ...sharedTarget, visited: !sharedTarget.visited },
                    true
                  ).catch(() => {});
                }
                return;
              }
              const target = state.itineraryItems.find((i) => i.id === itemId);
              if (!target) return;
              const nextVisited = !target.visited;
              const updatedItem: ItineraryItem = { ...target, visited: nextVisited };
              setState((prev) => ({
                ...prev,
                itineraryItems: prev.itineraryItems.map((i) =>
                  i.id === itemId ? updatedItem : i
                ),
              }));
              if (firebaseUser) {
                void saveItineraryItemToCloud(firebaseUser, updatedItem).catch(() => {});
              }
            }}
            onShowFreeTimeOnMap={(destinationId: string, spotId?: string) => {
              setMapFocusFreeTimeTarget({ destinationId, spotId });
              setActiveSection('map');
            }}
            onDeleteItineraryItem={(itemId: string) => {
              const sharedTarget = cloudSharedItems.find((i) => i.id === itemId);
              if (sharedTarget && firebaseUser) {
                void deleteSharedItineraryItemFromCloud(sharedTarget.tripId, itemId).catch(
                  () => {}
                );
                return;
              }
              setState((prev) => ({
                ...prev,
                itineraryItems: prev.itineraryItems.filter((i) => i.id !== itemId),
              }));
              if (firebaseUser) {
                void deleteItineraryItemFromCloud(firebaseUser, itemId).catch(() => {});
              }
            }}
            onAddExpense={(expense: Expense) => {
              const sharedTrip = sharedTripMap.get(expense.tripId);
              if (sharedTrip && firebaseUser) {
                void saveSharedExpenseToCloud(
                  firebaseUser,
                  state.profile.displayName,
                  sharedTrip,
                  expense
                ).catch(() => {});
                showToast(
                  `Logged shared expense: ${expense.currencyOriginal} ${expense.amountOriginal}.`
                );
                return;
              }
              setState((prev) => ({ ...prev, expenses: [expense, ...prev.expenses] }));
              if (firebaseUser) {
                void saveExpenseToCloud(firebaseUser, expense).catch(() => {});
              }
              showToast(`Logged ${expense.currencyOriginal} ${expense.amountOriginal}.`);
            }}
            onDeleteExpense={(expenseId: string) => {
              const sharedTarget = cloudSharedExpenses.find((e) => e.id === expenseId);
              if (sharedTarget && firebaseUser) {
                void deleteSharedExpenseFromCloud(sharedTarget.tripId, expenseId).catch(
                  () => {}
                );
                return;
              }
              setState((prev) => ({
                ...prev,
                expenses: prev.expenses.filter((e) => e.id !== expenseId),
              }));
              if (firebaseUser) {
                void deleteExpenseFromCloud(firebaseUser, expenseId).catch(() => {});
              }
            }}
            onReplaceTripPackingList={(
              tripId: string,
              items: PackingItem[],
              meta: PackingListMeta
            ) => {
              setState((prev) => ({
                ...prev,
                packingItems: [
                  ...prev.packingItems.filter((i) => i.tripId !== tripId),
                  ...items,
                ],
                packingMetaByTrip: {
                  ...prev.packingMetaByTrip,
                  [tripId]: meta,
                },
              }));
            }}
            onTogglePackingItem={(itemId: string) => {
              let coinToast: string | null = null;
              setState((prev) => {
                let nextLoyalty = prev.loyalty;
                const nextPacking = prev.packingItems.map((i) => {
                  if (i.id !== itemId) return i;
                  const nextPacked = !i.packed;
                  if (nextPacked) {
                    const reward = awardVoyexaCoins(
                      nextLoyalty,
                      COIN_REWARDS.PACKING_ITEM,
                      `Packed item: ${i.name}`,
                      `pack:${i.id}`
                    );
                    if (reward.awarded) {
                      nextLoyalty = reward.nextState;
                      coinToast = `+${reward.amountAwarded} Voyexa Coin earned for packing "${i.name}".`;
                    }
                  }
                  return { ...i, packed: nextPacked };
                });
                return {
                  ...prev,
                  packingItems: nextPacking,
                  loyalty: nextLoyalty,
                };
              });
              if (coinToast) {
                showToast(coinToast);
              }
            }}
            onAddPackingItem={(item: PackingItem) => {
              setState((prev) => ({
                ...prev,
                packingItems: [...prev.packingItems, item],
              }));
              showToast(`Added "${item.name}" to packing checklist.`);
            }}
            onDeletePackingItem={(itemId: string) => {
              setState((prev) => ({
                ...prev,
                packingItems: prev.packingItems.filter((i) => i.id !== itemId),
              }));
            }}
            onBulkTogglePackingItems={(tripId: string, packed: boolean) => {
              setState((prev) => ({
                ...prev,
                packingItems: prev.packingItems.map((i) =>
                  i.tripId === tripId ? { ...i, packed } : i
                ),
              }));
            }}
            onUnlockResearchEntry={handleUnlockResearchEntry}
            onSaveJournalEntry={(entry: JournalEntry, isEdit: boolean) => {
              const authoredEntry: JournalEntry = firebaseUser
                ? {
                    ...entry,
                    ownerId: firebaseUser.uid,
                    pendingCloudSync: !isOnline,
                  }
                : entry;

              let earnedJournalCoins = 0;
              setState((prev) => {
                let nextLoyalty = prev.loyalty;
                if (!isEdit) {
                  const reward = awardVoyexaCoins(
                    nextLoyalty,
                    COIN_REWARDS.JOURNAL_ENTRY,
                    `Travel journal: ${authoredEntry.title}`,
                    `journal:${authoredEntry.id}`
                  );
                  if (reward.awarded) {
                    nextLoyalty = reward.nextState;
                    earnedJournalCoins = reward.amountAwarded;
                  }
                }
                return {
                  ...prev,
                  journalEntries: isEdit
                    ? prev.journalEntries.map((e) =>
                        e.id === authoredEntry.id ? authoredEntry : e
                      )
                    : [authoredEntry, ...prev.journalEntries],
                  loyalty: nextLoyalty,
                };
              });

              const coinSuffix =
                earnedJournalCoins > 0 ? ` (+${earnedJournalCoins} Voyexa Coins!)` : '';

              if (firebaseUser && isOnline) {
                void saveJournalEntryToCloud(firebaseUser, authoredEntry)
                  .then(() => {
                    showToast(
                      authoredEntry.isResearchNote
                        ? isEdit
                          ? 'Research note re-encrypted (AES-GCM) and synced to Firestore.'
                          : `Research note encrypted (AES-GCM) and synced to Firestore${coinSuffix}`
                        : isEdit
                        ? 'Journal entry updated and synced to Firestore.'
                        : `Journal entry saved offline and synced to Firestore${coinSuffix}`
                    );
                  })
                  .catch(() => {
                    setState((prev) => ({
                      ...prev,
                      journalEntries: prev.journalEntries.map((e) =>
                        e.id === authoredEntry.id ? { ...e, pendingCloudSync: true } : e
                      ),
                    }));
                    showToast(
                      `Saved locally offline — will retry cloud sync when connected${coinSuffix}`
                    );
                  });
                return;
              }
              showToast(
                isEdit
                  ? 'Journal entry updated locally (IndexedDB).'
                  : `Journal entry saved locally for offline access${coinSuffix}`
              );
            }}
            onDeleteJournalEntry={(entryId: string) => {
              setState((prev) => ({
                ...prev,
                journalEntries: prev.journalEntries.filter((e) => e.id !== entryId),
              }));
              if (firebaseUser && isOnline) {
                void deleteJournalEntryFromCloud(firebaseUser, entryId).catch(() => {});
              }
              showToast('Journal entry deleted.');
            }}
            onSaveTimeCapsule={(capsule: TimeCapsule) => {
              const authoredCapsule: TimeCapsule = firebaseUser
                ? {
                    ...capsule,
                    ownerId: firebaseUser.uid,
                    pendingCloudSync: !isOnline,
                  }
                : capsule;

              setState((prev) => ({
                ...prev,
                timeCapsules: [authoredCapsule, ...prev.timeCapsules],
              }));

              if (firebaseUser && isOnline) {
                void saveTimeCapsuleToCloud(firebaseUser, authoredCapsule).catch(() => {
                  setState((prev) => ({
                    ...prev,
                    timeCapsules: prev.timeCapsules.map((c) =>
                      c.id === authoredCapsule.id ? { ...c, pendingCloudSync: true } : c
                    ),
                  }));
                });
              }
            }}
            onDeleteTimeCapsule={(capsuleId: string) => {
              setState((prev) => ({
                ...prev,
                timeCapsules: prev.timeCapsules.filter((c) => c.id !== capsuleId),
              }));
              if (firebaseUser && isOnline) {
                void deleteTimeCapsuleFromCloud(firebaseUser, capsuleId).catch(() => {});
              }
              showToast('Time capsule deleted.');
            }}
            onRefreshFx={refreshFxRates}
            onAddVaultDoc={(doc: VaultDocument) => {
              setState((prev) => ({ ...prev, vaultDocs: [doc, ...prev.vaultDocs] }));
            }}
            onDeleteVaultDoc={(docId: string) => {
              setState((prev) => ({
                ...prev,
                vaultDocs: prev.vaultDocs.filter((d) => d.id !== docId),
              }));
              showToast('Encrypted document deleted.');
            }}
            legacyVaultEntries={state.legacyVaultEntries}
            onAddLegacyVaultEntry={(entry: LegacyVaultEntry) => {
              setState((prev) => ({
                ...prev,
                legacyVaultEntries: [entry, ...prev.legacyVaultEntries],
              }));
            }}
            onDeleteLegacyVaultEntry={(entryId: string) => {
              setState((prev) => ({
                ...prev,
                legacyVaultEntries: prev.legacyVaultEntries.filter((e) => e.id !== entryId),
              }));
              showToast('Legacy Vault entry removed.');
            }}
            cultureCheatSheets={state.cultureCheatSheets}
            onDeleteCultureCheatSheet={handleDeleteCultureCheatSheet}
            onExportEncryptedBackup={() => ({
              trips: allTrips,
              itineraryItems: allItineraryItems,
              expenses: allExpenses,
              packingItems: state.packingItems,
              packingMetaByTrip: state.packingMetaByTrip,
              journalEntries: state.journalEntries,
              timeCapsules: state.timeCapsules,
              savedPlaceIds: state.savedPlaceIds,
              vaultDocs: state.vaultDocs,
              legacyVaultEntries: state.legacyVaultEntries,
              cultureCheatSheets: state.cultureCheatSheets,
              missions: state.missions,
              emergencyContacts: state.emergencyContacts,
            })}
            onRestoreEncryptedBackup={(raw: unknown) => {
              const data = raw as Partial<VoyexaAppState>;
              setState((prev) => ({
                ...prev,
                trips: Array.isArray(data.trips) ? data.trips : prev.trips,
                itineraryItems: Array.isArray(data.itineraryItems)
                  ? data.itineraryItems
                  : prev.itineraryItems,
                expenses: Array.isArray(data.expenses) ? data.expenses : prev.expenses,
                packingItems: Array.isArray(data.packingItems)
                  ? data.packingItems
                  : prev.packingItems,
                packingMetaByTrip:
                  data.packingMetaByTrip && typeof data.packingMetaByTrip === 'object'
                    ? data.packingMetaByTrip
                    : prev.packingMetaByTrip,
                journalEntries: Array.isArray(data.journalEntries)
                  ? data.journalEntries
                  : prev.journalEntries,
                timeCapsules: Array.isArray(data.timeCapsules)
                  ? data.timeCapsules
                  : prev.timeCapsules,
                savedPlaceIds: Array.isArray(data.savedPlaceIds)
                  ? data.savedPlaceIds
                  : prev.savedPlaceIds,
                vaultDocs: Array.isArray(data.vaultDocs) ? data.vaultDocs : prev.vaultDocs,
                legacyVaultEntries: Array.isArray(data.legacyVaultEntries)
                  ? data.legacyVaultEntries
                  : prev.legacyVaultEntries,
                cultureCheatSheets: Array.isArray(data.cultureCheatSheets)
                  ? data.cultureCheatSheets
                  : prev.cultureCheatSheets,
                missions: Array.isArray(data.missions) ? data.missions : prev.missions,
                emergencyContacts: Array.isArray(data.emergencyContacts)
                  ? data.emergencyContacts
                  : prev.emergencyContacts,
              }));
            }}
            onOpenAiConcierge={(prefill) => {
              setAiPrefillPrompt(prefill);
              setAiOpen(true);
            }}
            onOpenTripWrapped={() => setWrappedOpen(true)}
            onToast={showToast}
          />
        )}

        {activeSection === 'community' && (
          <CommunityView
            profile={state.profile}
            isCloudSignedIn={Boolean(firebaseUser)}
            publicProfiles={publicProfiles}
            destinations={DESTINATIONS}
            places={allPlaces}
            trips={allTrips}
            posts={state.posts}
            followingIds={state.followingIds}
            messageRooms={allMessageRooms}
            innerCircle={state.innerCircle}
            weeklyDispatch={weeklyDispatch}
            onSubscribeInnerCircle={handleSubscribeInnerCircle}
            onUnsubscribeInnerCircle={handleUnsubscribeInnerCircle}
            onOpenWeeklyDispatch={() => setDispatchOpen(true)}
            onOpenPostcardStudio={handleOpenPostcardStudio}
            prefillPostDraft={prefillPostDraft}
            onClearPrefillPostDraft={() => setPrefillPostDraft(null)}
            destinationFilterId={communityDestFilterId}
            onClearDestinationFilter={() => setCommunityDestFilterId(null)}
            onToggleFollow={(travellerId: string) => {
              setState((prev) => {
                const following = prev.followingIds.includes(travellerId);
                return {
                  ...prev,
                  followingIds: following
                    ? prev.followingIds.filter((id) => id !== travellerId)
                    : [...prev.followingIds, travellerId],
                };
              });
            }}
            onCreatePost={(post: CommunityPost) => {
              const authoredPost: CommunityPost = firebaseUser
                ? { ...post, authorId: firebaseUser.uid }
                : post;
              setState((prev) => ({ ...prev, posts: [authoredPost, ...prev.posts] }));
              if (firebaseUser) {
                void createCommunityPostInCloud(firebaseUser, authoredPost).catch(() => {});
              }
              showToast('Story published to the free VOYEXA community.');
            }}
            onToggleLikePost={(postId: string) => {
              const currentPost = state.posts.find((p) => p.id === postId);
              const delta: 1 | -1 = currentPost?.likedByMe ? -1 : 1;
              setState((prev) => ({
                ...prev,
                posts: prev.posts.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        likedByMe: !p.likedByMe,
                        likes: p.likedByMe ? Math.max(0, p.likes - 1) : p.likes + 1,
                      }
                    : p
                ),
              }));
              if (firebaseUser && cloudPostIdsRef.current.has(postId)) {
                void toggleLikePostInCloud(postId, delta).catch(() => {});
              }
            }}
            onAddComment={(postId: string, text: string) => {
              const newComment: PostComment = {
                id: `c-${Date.now()}`,
                postId,
                authorId: firebaseUser?.uid ?? state.profile.id,
                authorName: state.profile.displayName,
                authorHandle: state.profile.username,
                text,
                createdAt: new Date().toISOString(),
              };
              setState((prev) => ({
                ...prev,
                posts: prev.posts.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        comments: [...p.comments, newComment],
                      }
                    : p
                ),
              }));
              if (firebaseUser && cloudPostIdsRef.current.has(postId)) {
                void createPostCommentInCloud(firebaseUser, postId, newComment).catch(() => {});
              }
            }}
            onDeleteComment={(postId: string, commentId: string) => {
              setState((prev) => ({
                ...prev,
                posts: prev.posts.map((p) =>
                  p.id === postId
                    ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
                    : p
                ),
              }));
              if (firebaseUser && cloudPostIdsRef.current.has(postId)) {
                void deletePostCommentInCloud(postId, commentId).catch(() => {});
              }
            }}
            onReportPost={(postId: string) => {
              setState((prev) => ({
                ...prev,
                posts: prev.posts.map((p) => (p.id === postId ? { ...p, reported: true } : p)),
              }));
              if (firebaseUser && cloudPostIdsRef.current.has(postId)) {
                void reportCommunityPostInCloud(postId).catch(() => {});
              }
              showToast('Post flagged for community safety review.');
            }}
            onCreateEncryptedRoom={handleCreateEncryptedRoom}
            onOpenOrCreateBuddyRoom={handleOpenOrCreateBuddyRoom}
            onSendEncryptedMessage={(roomId: string, msg: EncryptedMessage) => {
              const targetCloudRoom = cloudMessageRooms.find((r) => r.id === roomId);
              if (targetCloudRoom && firebaseUser) {
                void sendEncryptedMessageToCloud(
                  firebaseUser,
                  roomId,
                  targetCloudRoom.participantIds,
                  msg
                ).catch(() => {});
                return;
              }
              setState((prev) => ({
                ...prev,
                messageRooms: prev.messageRooms.map((r) =>
                  r.id === roomId ? { ...r, messages: [...r.messages, msg] } : r
                ),
              }));
            }}
            onRecordSafetyBlock={(roomName: string, code: string) => {
              appendAuditEntry(
                'child_safety',
                'Server Blocked Adult/Minor Message',
                roomName,
                `${code} — Permanent Rule #7 enforced with zero opt-in bypass.`
              );
            }}
            equippedFrameId={state.loyalty.equippedFrameId}
            authPhotoUrl={firebaseUser?.photoURL ?? null}
            missions={state.missions}
            initialCommunityTab={communityInitialTab}
            onClearInitialCommunityTab={() => setCommunityInitialTab(null)}
            playStoreRatings={playStoreRatings}
            onSubmitPlayStoreRating={(rating: PlayStoreRating, shareToFeed: boolean) => {
              const authoredRating: PlayStoreRating = firebaseUser
                ? { ...rating, authorId: firebaseUser.uid }
                : rating;
              setPlayStoreRatings((prev) => mergePlayStoreRatings([authoredRating], prev));
              if (firebaseUser) {
                void createPlayStoreRatingInCloud(firebaseUser, authoredRating).catch(() => {});
              }
              if (shareToFeed) {
                const feedPost = buildCommunityPostFromPlayStoreRating(
                  authoredRating,
                  selectedDestinationId ?? 'kyoto'
                );
                setState((prev) => ({ ...prev, posts: [feedPost, ...prev.posts] }));
                if (firebaseUser) {
                  void createCommunityPostInCloud(firebaseUser, feedPost).catch(() => {});
                }
              }
              showToast(
                shareToFeed
                  ? `Play Store rating (${authoredRating.starRating}★) reflected in Community & shared to Traveller Feed!`
                  : `Play Store rating (${authoredRating.starRating}★) reflected in the VOYEXA Community!`
              );
            }}
            onToggleHelpfulPlayStoreRating={(ratingId: string) => {
              const current = playStoreRatings.find((r) => r.id === ratingId);
              const delta: 1 | -1 = current?.helpfulByMe ? -1 : 1;
              setPlayStoreRatings((prev) =>
                prev.map((r) =>
                  r.id === ratingId
                    ? {
                        ...r,
                        helpfulByMe: !r.helpfulByMe,
                        helpfulCount: r.helpfulByMe
                          ? Math.max(0, r.helpfulCount - 1)
                          : r.helpfulCount + 1,
                      }
                    : r
                )
              );
              if (firebaseUser && cloudPlayStoreRatingIdsRef.current.has(ratingId)) {
                void toggleHelpfulPlayStoreRatingInCloud(ratingId, delta).catch(() => {});
              }
            }}
            onSharePlayStoreRatingToFeed={(rating: PlayStoreRating) => {
              const feedPost = buildCommunityPostFromPlayStoreRating(
                firebaseUser ? { ...rating, authorId: firebaseUser.uid } : rating,
                selectedDestinationId ?? 'kyoto'
              );
              setState((prev) => ({ ...prev, posts: [feedPost, ...prev.posts] }));
              setPlayStoreRatings((prev) =>
                prev.map((r) => (r.id === rating.id ? { ...r, sharedToFeed: true } : r))
              );
              if (firebaseUser) {
                void createCommunityPostInCloud(firebaseUser, feedPost).catch(() => {});
                if (
                  cloudPlayStoreRatingIdsRef.current.has(rating.id) &&
                  rating.authorId === firebaseUser.uid
                ) {
                  void markPlayStoreRatingSharedToFeedInCloud(rating.id).catch(() => {});
                }
              }
              showToast('Play Store rating shared to the VOYEXA Traveller Feed.');
            }}
            onReportPlayStoreRating={(ratingId: string) => {
              setPlayStoreRatings((prev) =>
                prev.map((r) => (r.id === ratingId ? { ...r, reported: true } : r))
              );
              if (firebaseUser && cloudPlayStoreRatingIdsRef.current.has(ratingId)) {
                void reportPlayStoreRatingInCloud(ratingId).catch(() => {});
              }
              showToast('Play Store rating flagged for community safety review.');
            }}
            onDeletePlayStoreRating={(ratingId: string) => {
              setPlayStoreRatings((prev) => prev.filter((r) => r.id !== ratingId));
              if (firebaseUser && cloudPlayStoreRatingIdsRef.current.has(ratingId)) {
                void deletePlayStoreRatingInCloud(ratingId).catch(() => {});
              }
              showToast('Play Store rating removed from the VOYEXA community.');
            }}
            onIngestSyncedPlayStoreRatings={(synced: PlayStoreRating[]) => {
              setPlayStoreRatings((prev) => mergePlayStoreRatings(synced, prev));
              if (firebaseUser) {
                for (const item of synced) {
                  if (!cloudPlayStoreRatingIdsRef.current.has(item.id)) {
                    const cloudItem: PlayStoreRating = {
                      ...item,
                      authorId: firebaseUser.uid,
                    };
                    void createPlayStoreRatingInCloud(firebaseUser, cloudItem).catch(() => {});
                  }
                }
              }
            }}
            onCreateMission={handleCreateGlobalMission}
            onReportMission={handleReportGlobalMission}
            onOpenOrCreateMissionRoom={handleOpenOrCreateMissionRoom}
            onToast={showToast}
          />
        )}

        {activeSection === 'health' && (
          <HealthSafetyView
            profile={state.profile}
            isOnline={isOnline}
            destinations={DESTINATIONS}
            providers={state.healthcareProviders}
            appointmentRequests={state.appointmentRequests}
            emergencyContacts={state.emergencyContacts}
            safetyCheckIns={state.safetyCheckIns}
            stealthMode={state.stealthMode}
            onToggleSandboxProviders={handleToggleSandboxProviders}
            onSubmitAppointmentRequest={(req: AppointmentRequest) => {
              setState((prev) => ({
                ...prev,
                appointmentRequests: [req, ...prev.appointmentRequests],
              }));
              if (firebaseUser) {
                void createAppointmentRequestInCloud(firebaseUser, req)
                  .then(() => {
                    showToast('Administrative appointment request synced ($0.00 fee).');
                  })
                  .catch(() => {
                    setState((prev) => ({
                      ...prev,
                      appointmentRequests: prev.appointmentRequests.filter((r) => r.id !== req.id),
                    }));
                    showToast(
                      'Request blocked by Firestore rules — ensure provider is Verified and accepting requests.'
                    );
                  });
                return;
              }
              showToast('Administrative appointment request submitted locally ($0.00 fee).');
            }}
            onCancelAppointmentRequest={(reqId: string) => {
              const target = state.appointmentRequests.find((r) => r.id === reqId);
              setState((prev) => ({
                ...prev,
                appointmentRequests: prev.appointmentRequests.map((r) =>
                  r.id === reqId ? { ...r, status: 'Cancelled' } : r
                ),
              }));
              if (firebaseUser) {
                void cancelAppointmentRequestInCloud(
                  firebaseUser,
                  reqId,
                  Boolean(target?.isLegacyPrivateDoc)
                )
                  .then(() => {
                    showToast('Appointment request cancelled in Firestore.');
                  })
                  .catch(() => {
                    if (target) {
                      setState((prev) => ({
                        ...prev,
                        appointmentRequests: prev.appointmentRequests.map((r) =>
                          r.id === reqId ? target : r
                        ),
                      }));
                    }
                    showToast('Unable to cancel appointment request (may already be reviewed).');
                  });
                return;
              }
              showToast('Appointment request cancelled.');
            }}
            onAddEmergencyContact={(contact: EmergencyContact) => {
              setState((prev) => ({
                ...prev,
                emergencyContacts: [...prev.emergencyContacts, contact],
              }));
              showToast(`Saved ${contact.name} to offline emergency contacts.`);
            }}
            onDeleteEmergencyContact={(contactId: string) => {
              setState((prev) => ({
                ...prev,
                emergencyContacts: prev.emergencyContacts.filter((c) => c.id !== contactId),
              }));
            }}
            onLogSafetyCheckIn={handleLogSafetyCheckIn}
            onDeleteSafetyCheckIn={handleDeleteSafetyCheckIn}
            onOpenSafeCorridorOnMap={() => {
              setAutoTriggerSafeCorridor(true);
              setActiveSection('map');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onToast={showToast}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileBusinessView
            profile={state.profile}
            theme={state.theme}
            onToggleTheme={handleToggleTheme}
            authEmail={firebaseUser?.email ?? null}
            authPhotoUrl={firebaseUser?.photoURL ?? null}
            authBusy={authBusy}
            isCloudSignedIn={Boolean(firebaseUser)}
            isVerifiedAdmin={isVerifiedAdmin}
            currentUserId={firebaseUser?.uid ?? null}
            destinations={DESTINATIONS}
            trips={allTrips}
            journalEntries={state.journalEntries}
            emergencyContacts={state.emergencyContacts}
            customPlaces={state.customPlaces}
            posts={state.posts}
            healthcareProviders={state.healthcareProviders}
            adminAppointmentRequests={
              firebaseUser && isVerifiedAdmin
                ? cloudAdminAppointmentRequests
                : state.appointmentRequests
            }
            auditLog={state.moderationAuditLog}
            achievements={travelAchievements}
            innerCircle={state.innerCircle}
            weeklyDispatch={weeklyDispatch}
            onSubscribeInnerCircle={handleSubscribeInnerCircle}
            onUnsubscribeInnerCircle={handleUnsubscribeInnerCircle}
            onOpenWeeklyDispatch={() => setDispatchOpen(true)}
            savedCount={state.savedPlaceIds.length}
            tripsCount={allTrips.length}
            followingCount={state.followingIds.length}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSignOut={handleGoogleSignOut}
            onUpdateProfile={(updates: Partial<UserProfile>) => {
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, ...updates },
              }));
            }}
            onAddBusinessListing={(place: Place) => {
              const ownedPlace: Place = firebaseUser
                ? { ...place, ownerId: firebaseUser.uid }
                : place;
              setState((prev) => ({
                ...prev,
                customPlaces: [ownedPlace, ...prev.customPlaces],
              }));
              if (firebaseUser) {
                void createBusinessListingInCloud(firebaseUser, ownedPlace).catch(() => {});
              }
              appendAuditEntry(
                'business_review',
                'New Listing Submitted',
                ownedPlace.name,
                'Queued as Pending review (cannot self-verify).'
              );
            }}
            onApproveBusinessListing={handleApproveBusinessListing}
            onRejectBusinessListing={handleRejectBusinessListing}
            onDismissPostReport={handleDismissPostReport}
            onRemoveReportedPost={handleRemoveReportedPost}
            onAddHealthcareProvider={handleAddHealthcareProvider}
            onReviewHealthcareProvider={handleReviewHealthcareProvider}
            onToggleHealthcareAcceptsRequests={handleToggleHealthcareAcceptsRequests}
            onDeleteHealthcareProvider={handleDeleteHealthcareProvider}
            onAdminUpdateAppointmentStatus={handleAdminUpdateAppointmentStatus}
            nearMeEnabled={nearMeAlerts.enabled}
            nearMePermission={nearMeAlerts.permissionState}
            nearMeActive={nearMeAlerts.isWatching}
            onToggleNearMe={nearMeAlerts.toggleNearMeAlerts}
            loyalty={state.loyalty}
            onPurchaseRoyalFrame={handlePurchaseRoyalFrame}
            onEquipRoyalFrame={handleEquipRoyalFrame}
            currencyAlerts={state.currencyAlerts}
            fxRates={state.fxRates}
            onSaveCurrencyAlert={handleSaveCurrencyAlert}
            onToggleCurrencyAlertActive={handleToggleCurrencyAlertActive}
            onDeleteCurrencyAlert={handleDeleteCurrencyAlert}
            onChangeMission={() => setMissionPickerOpen(true)}
            stealthMode={state.stealthMode}
            onToggleStealthMode={handleToggleStealthMode}
            sandboxReservations={state.sandboxReservations}
            appointmentRequests={state.appointmentRequests}
            missions={state.missions}
            legacyVaultEntries={state.legacyVaultEntries}
            onAddLegacyVaultEntry={(entry: LegacyVaultEntry) => {
              setState((prev) => ({
                ...prev,
                legacyVaultEntries: [entry, ...prev.legacyVaultEntries],
              }));
            }}
            onDeleteLegacyVaultEntry={(entryId: string) => {
              setState((prev) => ({
                ...prev,
                legacyVaultEntries: prev.legacyVaultEntries.filter((e) => e.id !== entryId),
              }));
              showToast('Legacy Vault entry removed.');
            }}
            onUpdateBusinessListing={handleUpdateBusinessListing}
            familyCircleState={familyCircleState}
            onGenerateFamilyLinkCode={handleGenerateFamilyLinkCode}
            onOpenSafeArrival={handleOpenSafeArrival}
            onOpenFamilyChat={handleOpenFamilyChat}
            onOpenFamilySetup={() => setFamilySetupModalOpen(true)}
            onRequestTrustedLink={handleRequestTrustedLink}
            onRespondToTrustedLink={handleRespondToTrustedLink}
            onSwitchFamilyPreviewRole={handleSwitchFamilyPreviewRole}
            onToast={showToast}
          />
        )}
        </div>
        {activeSection !== 'map' && activeSection !== 'profile' && (
          <VoyexaIdentityFooter
            compact
            missionPersona={state.profile.missionPersona}
            onChangeMission={() => setMissionPickerOpen(true)}
            onOpenWaitlist={onOpenWaitlist}
          />
        )}
      </main>

      {/* Floating VOYEXA AI Companion Trigger — frosted glassmorphic capsule / compact 48x48px circle on mobile */}
      {!aiOpen && (
        <button
          type="button"
          onClick={() => setAiOpen(true)}
          aria-label={
            activeTripAiContext
              ? `Open VOYEXA AI Co-Pilot for ${activeTripAiContext.destinationName}`
              : 'Open VOYEXA AI Companion'
          }
          title={
            activeTripAiContext
              ? `VOYEXA AI Co-Pilot · ${activeTripAiContext.destinationName}`
              : 'VOYEXA AI Companion'
          }
          className="voyexa-tap fixed bottom-[calc(62px+env(safe-area-inset-bottom))] right-3 z-30 inline-flex h-12 w-12 touch-manipulation items-center justify-center gap-2 rounded-full border border-[#00D4FF]/40 bg-[#0B1F3B]/85 text-sm font-semibold text-white shadow-xl backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-[#0B1F3B]/95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] dark:border-white/30 dark:bg-[#00D4FF]/85 dark:text-[#0B1F3B] dark:hover:bg-[#00D4FF] md:bottom-6 md:right-6 md:h-auto md:min-h-[46px] md:w-auto md:px-4 md:py-2.5"
        >
          <Sparkles className="h-5 w-5 shrink-0 text-[#00D4FF] dark:text-[#0B1F3B] md:h-4 md:w-4" />
          <span className="hidden max-w-[190px] truncate md:inline">
            {activeTripAiContext
              ? `AI Co-Pilot · ${activeTripAiContext.destinationName}`
              : 'VOYEXA AI'}
          </span>
        </button>
      )}

      <AiConciergeDrawer
        isOpen={aiOpen}
        initialPrompt={aiPrefillPrompt}
        initialMode={aiInitialMode}
        contextLabel={contextLabel}
        preferredLanguage={state.profile.preferredLanguage}
        isOnline={isOnline}
        destinations={DESTINATIONS}
        places={allPlaces}
        activeDestination={
          DESTINATIONS.find((d) => d.id === selectedDestinationId) ?? null
        }
        activeTripContext={activeTripAiContext}
        onAddAiTripToMyTrips={handleAddAiTripToMyTrips}
        onClose={() => setAiOpen(false)}
        onClearInitialPrompt={() => setAiPrefillPrompt(undefined)}
        onClearInitialMode={() => setAiInitialMode(undefined)}
        onToast={showToast}
      />

      <OnboardingModal
        isOpen={
          (hydrated && !state.hasCompletedOnboarding) ||
          missionPickerOpen ||
          familySetupModalOpen
        }
        initialStep={
          familySetupModalOpen
            ? 'age-gate'
            : missionPickerOpen
            ? 'mission'
            : 'welcome'
        }
        currentPersona={state.profile.missionPersona}
        currentFamilyRole={familyCircleState.role}
        isMinorLocked={Boolean(familyCircleState.isMinorLocked || state.profile.isMinor)}
        activeFamilyLinkCode={familyCircleState.activeLinkCode}
        onNotifyOtp={showToast}
        onComplete={handleCompleteOnboarding}
        onClose={() => {
          setMissionPickerOpen(false);
          setFamilySetupModalOpen(false);
        }}
      />

      <SafeArrivalModal
        isOpen={Boolean(safeArrivalTarget)}
        senderName={safeArrivalTarget?.senderName ?? state.profile.displayName}
        recipientName={safeArrivalTarget?.recipientName ?? DEMO_SPOUSE_NAME}
        onClose={() => setSafeArrivalTarget(null)}
        onSubmitCheckIn={handleSubmitSafeArrival}
      />

      <FamilyChatModal
        isOpen={Boolean(activeFamilyChatRoom)}
        room={activeFamilyChatRoom}
        currentRole={familyCircleState.role === 'minor' ? 'minor' : 'parent'}
        currentUserId={
          familyCircleState.role === 'minor'
            ? activeFamilyChatRoom?.minorId ?? state.profile.id
            : activeFamilyChatRoom?.parentId ?? state.profile.id
        }
        currentUserName={state.profile.displayName || 'Voyexa Traveller'}
        onClose={() => setActiveFamilyChatRoomId(null)}
        onSendMessage={handleSendFamilyChatMessage}
      />

      <WeeklyDispatchModal
        isOpen={dispatchOpen}
        onClose={() => setDispatchOpen(false)}
        dispatch={weeklyDispatch}
        membership={state.innerCircle}
        isOnline={isOnline}
        preferredLanguage={state.profile.preferredLanguage}
        onExploreDestination={(destinationId) => {
          setSelectedDestinationId(destinationId);
          setActiveSection('explore');
        }}
        onSendPostcardForDestination={handleOpenPostcardStudio}
      />

      <DigitalPostcardModal
        isOpen={postcardOpen}
        onClose={() => setPostcardOpen(false)}
        destinations={DESTINATIONS}
        initialDestinationId={postcardInitialDestId}
        defaultSenderName={state.profile.displayName}
        onToast={showToast}
      />

      <SandboxReservationModal
        place={sandboxReservationPlace}
        trips={allTrips}
        onSubmit={handleSaveSandboxReservation}
        onClose={() => setSandboxReservationPlace(null)}
      />

      <PartnerBookingModal
        place={partnerBookingTarget?.place ?? null}
        trips={allTrips}
        defaultTripId={partnerBookingTarget?.tripId}
        onConfirmBooking={handleConfirmPartnerBooking}
        onClose={() => setPartnerBookingTarget(null)}
      />

      <TripWrappedModal
        isOpen={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        profile={state.profile}
        trips={allTrips}
        destinations={DESTINATIONS}
        achievements={travelAchievements}
        onToast={showToast}
      />

      {/* Glassmorphic Mutual Consent Trusted Circle Request Notification Toast */}
      {pendingConsentAlert && (
        <div
          role="alertdialog"
          aria-live="assertive"
          aria-label="Trusted Circle mutual consent request"
          className="voyexa-page-enter fixed right-3 top-20 z-50 flex max-w-md flex-col gap-3 rounded-2xl border border-[#00D4FF]/60 bg-[#0B1F3B]/95 p-4 text-[#F5F7FA] shadow-2xl backdrop-blur-md md:right-6"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/20 text-[#00D4FF]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
                TRUSTED CIRCLE · MUTUAL CONSENT
              </p>
              <p className="mt-0.5 text-sm font-bold text-white">
                {pendingConsentAlert.message}
              </p>
              <p className="mt-1 text-[11px] text-[#F5F7FA]/75">
                No link becomes active until you explicitly click Accept.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendingConsentAlert(null)}
              aria-label="Dismiss mutual consent notification"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-white/75 transition-all hover:bg-white/10 hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                handleRespondToTrustedLink(pendingConsentAlert.linkId, 'declined')
              }
              className="inline-flex min-h-[44px] touch-manipulation items-center rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 text-xs font-bold text-rose-100 transition-all hover:bg-rose-500/25 active:scale-95"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() =>
                handleRespondToTrustedLink(pendingConsentAlert.linkId, 'accepted')
              }
              className="inline-flex min-h-[44px] touch-manipulation items-center rounded-xl bg-[#00D4FF] px-4 text-xs font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#33DFFF] active:scale-95"
            >
              Accept
            </button>
          </div>
        </div>
      )}

      {/* Glassmorphic Safe Arrival Notification Toast */}
      {safeArrivalAlert && !pendingConsentAlert && (
        <div
          role="status"
          aria-live="assertive"
          className="voyexa-page-enter fixed right-3 top-20 z-50 flex max-w-md items-start gap-3 rounded-2xl border border-[#00D4FF]/50 bg-[#0B1F3B]/92 px-4 py-3.5 text-[#F5F7FA] shadow-2xl backdrop-blur-md md:right-6"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/20 text-[#00D4FF]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
              SAFE ARRIVAL NOTIFICATION
            </p>
            <p className="mt-0.5 text-sm font-bold text-white">{safeArrivalAlert}</p>
            <p className="mt-1 text-[11px] text-[#F5F7FA]/75">{FAMILY_NO_GPS_NOTICE}</p>
          </div>
          <button
            type="button"
            onClick={() => setSafeArrivalAlert(null)}
            aria-label="Dismiss Safe Arrival notification"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-white/75 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Non-intrusive Toast Notification — frosted glassmorphic pill positioned clear of MobileBottomNav and AI trigger */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="voyexa-page-enter fixed bottom-[calc(62px+env(safe-area-inset-bottom))] left-3 right-16 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-white/15 bg-[#0B1F3B]/90 px-3.5 py-2.5 text-xs font-medium text-white shadow-xl backdrop-blur-md dark:border-[#00D4FF]/40 dark:bg-[#112A4D]/90 dark:text-[#F5F7FA] md:bottom-6 md:left-6 md:right-auto md:px-4 md:py-3"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00D4FF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      <MobileBottomNav
        activeSection={activeSection}
        preferredLanguage={state.profile.preferredLanguage}
        stealthMode={state.stealthMode}
        onNavigate={handleNavigate}
      />
    </div>
  );
}

export default function App() {
  const [onWaitlistRoute, setOnWaitlistRoute] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? isWaitlistPathname(window.location.pathname, window.location.hash)
      : false
  );

  useEffect(() => {
    const syncRoute = () => {
      setOnWaitlistRoute(isWaitlistPathname(window.location.pathname, window.location.hash));
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const handleOpenWaitlist = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/waitlist');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setOnWaitlistRoute(true);
  }, []);

  const handleReturnToApp = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setOnWaitlistRoute(false);
  }, []);

  if (onWaitlistRoute) {
    return <WaitlistLandingPage onReturnToApp={handleReturnToApp} />;
  }

  return <VoyexaWorkspaceApp onOpenWaitlist={handleOpenWaitlist} />;
}

