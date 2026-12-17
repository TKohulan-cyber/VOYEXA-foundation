# VOYEXA — Changed Files Analysis Bundle (5 Files)

- **Generated At:** 2026-12-12T23:03:39.145Z
- **Scope:** `changed`
- **Files Included:** 5
- **Total Lines:** 9,602
- **Total Source Size:** 398.7 KB

## Table of Contents

1. `src/App.tsx` (4820 lines · 178.5 KB)
2. `src/components/TripsView.tsx` (3821 lines · 180.7 KB)
3. `src/lib/preDepartureChecklist.ts` (146 lines · 4.0 KB)
4. `src/components/PreDepartureChecklistCard.tsx` (557 lines · 23.7 KB)
5. `tests/stage3w-emergency-qr-checklist.test.ts` (258 lines · 11.9 KB)

---

## File 1/5: `src/App.tsx`

```tsx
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
  const [autoTriggerSafeCorridor, setAutoTriggerSafeCorridor] = useState<boolean>(false);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [tripInitialTab, setTripInitialTab] = useState<
    'itinerary' | 'checklist' | 'budget' | 'journal' | 'reservations' | 'group' | 'vault' | null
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
            autoTriggerSafeCorridor={autoTriggerSafeCorridor}
            onClearFocusDestination={() => setMapFocusDestId(null)}
            onClearFocusHeritageDestination={() => setMapFocusHeritageDestId(null)}
            onClearFocusNomadHub={() => setMapFocusNomadHubDestId(null)}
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
```

## File 2/5: `src/components/TripsView.tsx`

```tsx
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
import { ItineraryPrintExportModal } from './ItineraryPrintExportModal';
import { TripPosterModal } from './TripPosterModal';
import {
  CurrencyRateAlert,
  Destination,
  DestinationCategory,
  Expense,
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
    'itinerary' | 'checklist' | 'budget' | 'journal' | 'reservations' | 'group' | 'vault'
  >('itinerary');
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

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    tripExpenses.forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + e.amountConverted;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [tripExpenses]);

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

                <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                  <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Category Breakdown & Monthly Insights
                  </h3>
                  {categoryTotals.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Log expenses to see category splits.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {categoryTotals.map(([cat, amount]) => {
                        const pct = totalSpentBase > 0 ? Math.round((amount / totalSpentBase) * 100) : 0;
                        return (
                          <div key={cat}>
                            <div className="flex justify-between text-xs font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">
                              <span>{cat}</span>
                              <span className="font-mono tabular-nums">
                                {activeTrip.currency} {amount.toFixed(2)} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-[#0E2444]">
                              <div
                                className="h-full rounded-full bg-[#0B1F3B]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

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
                </div>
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
```

## File 3/5: `src/lib/preDepartureChecklist.ts`

```ts
import { PreDepartureTask } from '../types/voyexa';

export const DEFAULT_PRE_DEPARTURE_TASK_TITLES: readonly string[] = [
  'Check passport validity (6+ months)',
  'Buy travel insurance',
  'Download offline maps',
  'Book airport transfer',
  'Notify bank of travel dates',
  'Print/save travel documents to Vault',
] as const;

export const MAX_PRE_DEPARTURE_TITLE_LENGTH = 140;

function sanitizeTaskIdSegment(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 64);
  return clean.length > 0 ? clean : 'trip';
}

/**
 * Seeds the 6 standard VOYEXA Pre-Departure Checklist tasks for a trip.
 * 100% offline ($0.00) with Firestore-safe document IDs (`^[a-zA-Z0-9._-]+$`).
 */
export function createDefaultPreDepartureTasks(
  tripId: string,
  ownerId?: string,
  nowIso: string = new Date().toISOString()
): PreDepartureTask[] {
  const safeTrip = sanitizeTaskIdSegment(tripId);
  return DEFAULT_PRE_DEPARTURE_TASK_TITLES.map((title, idx) => ({
    id: `pdc-${safeTrip}-${idx + 1}`,
    tripId,
    ...(ownerId ? { ownerId } : {}),
    title,
    completed: false,
    isDefault: true,
    sortOrder: idx,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

/**
 * Creates a validated custom pre-departure task clamped to Firestore schema limits (<=140 chars).
 */
export function createCustomPreDepartureTask(
  tripId: string,
  rawTitle: string,
  existingTasksForTrip: PreDepartureTask[],
  ownerId?: string,
  nowIso: string = new Date().toISOString()
): PreDepartureTask | null {
  const title = rawTitle.trim().slice(0, MAX_PRE_DEPARTURE_TITLE_LENGTH);
  if (!title) return null;

  const maxSort = existingTasksForTrip.reduce(
    (max, task) => (task.sortOrder > max ? task.sortOrder : max),
    -1
  );
  const safeTrip = sanitizeTaskIdSegment(tripId).slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 7);

  return {
    id: `pdc-${safeTrip}-${Date.now()}-${suffix}`,
    tripId,
    ...(ownerId ? { ownerId } : {}),
    title,
    completed: false,
    isDefault: false,
    sortOrder: Math.min(500, maxSort + 1),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface ChecklistProgressSummary {
  completed: number;
  total: number;
  percent: number;
  label: string;
}

export function computeChecklistProgress(
  tasks: Pick<PreDepartureTask, 'completed'>[]
): ChecklistProgressSummary {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return {
    completed,
    total,
    percent,
    label: `${completed}/${total} Tasks Completed`,
  };
}

/**
 * Removes all pre-departure tasks belonging to a specific trip while preserving
 * tasks for all other trips.
 */
export function clearPreDepartureTasksForTrip(
  allTasks: PreDepartureTask[],
  tripId: string
): {
  nextTasks: PreDepartureTask[];
  removedTaskIds: string[];
} {
  const removedTaskIds: string[] = [];
  const nextTasks: PreDepartureTask[] = [];
  for (const task of allTasks) {
    if (task.tripId === tripId) {
      removedTaskIds.push(task.id);
    } else {
      nextTasks.push(task);
    }
  }
  return { nextTasks, removedTaskIds };
}

/**
 * Resets a trip's pre-departure checklist back to the 6 default unchecked VOYEXA
 * tasks, removing any custom tasks for that trip while preserving other trips.
 */
export function resetPreDepartureTasksForTrip(
  allTasks: PreDepartureTask[],
  tripId: string,
  ownerId?: string,
  nowIso: string = new Date().toISOString()
): {
  nextTasks: PreDepartureTask[];
  removedTaskIds: string[];
  seededTasks: PreDepartureTask[];
} {
  const seededTasks = createDefaultPreDepartureTasks(tripId, ownerId, nowIso);
  const seededIdSet = new Set(seededTasks.map((t) => t.id));
  const { nextTasks: otherTripTasks, removedTaskIds: allTripRemovedIds } =
    clearPreDepartureTasksForTrip(allTasks, tripId);

  const removedTaskIds = allTripRemovedIds.filter((id) => !seededIdSet.has(id));
  return {
    nextTasks: [...otherTripTasks, ...seededTasks],
    removedTaskIds,
    seededTasks,
  };
}
```

## File 4/5: `src/components/PreDepartureChecklistCard.tsx`

```tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeChecklistProgress,
  MAX_PRE_DEPARTURE_TITLE_LENGTH,
} from '../lib/preDepartureChecklist';
import { PreDepartureTask, Trip } from '../types/voyexa';

interface PreDepartureProgressRingProps {
  tasks: PreDepartureTask[];
  onClick?: () => void;
  size?: 'compact' | 'large';
}

/**
 * Glassmorphic Royal SVG Progress Ring for Pre-Departure Checklist readiness.
 * Displays exact JetBrains Mono tabular-nums completion count ("3/6 Tasks Completed").
 */
export const PreDepartureProgressRing: React.FC<PreDepartureProgressRingProps> = ({
  tasks,
  onClick,
  size = 'compact',
}) => {
  const progress = useMemo(() => computeChecklistProgress(tasks), [tasks]);
  const svgSize = size === 'large' ? 76 : 56;
  const strokeWidth = size === 'large' ? 6 : 5;
  const radius = (svgSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress.percent / 100) * circumference;

  const content = (
    <div className="flex items-center gap-3.5">
      <div className="relative flex shrink-0 items-center justify-center" style={{ width: svgSize, height: svgSize }}>
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-[#1E3A63]"
          />
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke={progress.percent === 100 ? '#10B981' : '#00D4FF'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset,stroke] duration-300 ease-out motion-reduce:transition-none"
          />
        </svg>
        <span
          className={`absolute font-mono text-xs font-extrabold tabular-nums transition-colors duration-300 ${
            progress.percent === 100
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
          }`}
        >
          {progress.percent}%
        </span>
      </div>

      <div className="min-w-0 text-left">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
          Pre-Departure Readiness
        </p>
        <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
          {progress.label}
        </p>
        {onClick && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Tap to review checklist
          </p>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Open Pre-Departure Checklist (${progress.label})`}
        className="voyexa-tap flex min-h-[44px] w-full touch-manipulation items-center justify-between gap-4 rounded-2xl border border-[#00D4FF]/30 bg-white/75 px-4 py-3 backdrop-blur-md transition-all hover:border-[#00D4FF]/60 hover:bg-white/95 active:scale-95 dark:border-[#00D4FF]/30 dark:bg-[#0E2444]/80 dark:hover:bg-[#143058]/90 sm:w-auto"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="flex items-center rounded-2xl border border-[#00D4FF]/30 bg-white/75 px-4 py-3 backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#0E2444]/80">
      {content}
    </div>
  );
};

interface PreDepartureChecklistPanelProps {
  trip: Trip;
  tasks: PreDepartureTask[];
  isCloudSignedIn: boolean;
  onToggleTask: (taskId: string) => void;
  onAddTask: (tripId: string, title: string) => void;
  onDeleteTask: (taskId: string) => void;
  onSeedDefaultTasks: (tripId: string) => void;
  onClearTasks?: (tripId: string) => void;
  onResetTasks?: (tripId: string) => void;
}

type ChecklistConfirmAction = 'clear' | 'reset';

export const PreDepartureChecklistPanel: React.FC<PreDepartureChecklistPanelProps> = ({
  trip,
  tasks,
  isCloudSignedIn,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onSeedDefaultTasks,
  onClearTasks,
  onResetTasks,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [recentlyCheckedIds, setRecentlyCheckedIds] = useState<Record<string, boolean>>({});
  const [pendingConfirmAction, setPendingConfirmAction] =
    useState<ChecklistConfirmAction | null>(null);
  const animationTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const timers = animationTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  useEffect(() => {
    if (!pendingConfirmAction) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPendingConfirmAction(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingConfirmAction]);

  const tripTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.tripId === trip.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)),
    [tasks, trip.id]
  );

  const completedCount = useMemo(
    () => tripTasks.filter((t) => t.completed).length,
    [tripTasks]
  );

  const customTaskCount = useMemo(
    () => tripTasks.filter((t) => !t.isDefault).length,
    [tripTasks]
  );

  const handleToggleWithAnimation = (task: PreDepartureTask) => {
    const becomingCompleted = !task.completed;
    onToggleTask(task.id);

    if (animationTimersRef.current[task.id]) {
      window.clearTimeout(animationTimersRef.current[task.id]);
      delete animationTimersRef.current[task.id];
    }

    if (becomingCompleted) {
      setRecentlyCheckedIds((prev) => ({ ...prev, [task.id]: true }));
      animationTimersRef.current[task.id] = window.setTimeout(() => {
        setRecentlyCheckedIds((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
        delete animationTimersRef.current[task.id];
      }, 460);
    } else {
      setRecentlyCheckedIds((prev) => {
        if (!prev[task.id]) return prev;
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trip.id, trimmed);
    setNewTaskTitle('');
  };

  const handleConfirmChecklistAction = () => {
    if (!pendingConfirmAction) return;
    if (pendingConfirmAction === 'clear') {
      if (onClearTasks) {
        onClearTasks(trip.id);
      } else {
        tripTasks.forEach((task) => onDeleteTask(task.id));
      }
    } else if (pendingConfirmAction === 'reset') {
      if (onResetTasks) {
        onResetTasks(trip.id);
      } else {
        tripTasks.forEach((task) => onDeleteTask(task.id));
        onSeedDefaultTasks(trip.id);
      }
    }
    setPendingConfirmAction(null);
  };

  return (
    <section aria-label="Smart Pre-Departure Checklist" className="space-y-5">
      {/* Header & Progress Ring */}
      <div className="voyexa-royal-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            Smart Pre-Departure Checklist · {isCloudSignedIn ? 'Offline + Cloud Synced' : 'Saved Offline (IndexedDB)'}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Departure Readiness for {trip.name}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Track essential passport, insurance, offline maps, banking, and encrypted Vault steps before departure on{' '}
            <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {trip.departureDate}
            </span>
            .
          </p>
        </div>

        <PreDepartureProgressRing tasks={tripTasks} size="large" />
      </div>

      {/* Add Custom Task Form */}
      <form
        onSubmit={handleSubmit}
        className="voyexa-royal-card flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center"
      >
        <label htmlFor="pre-departure-task-input" className="sr-only">
          Add custom pre-departure task
        </label>
        <input
          id="pre-departure-task-input"
          type="text"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          maxLength={MAX_PRE_DEPARTURE_TITLE_LENGTH}
          placeholder="Add a custom pre-departure task (e.g., Reserve JR Pass, Charge power bank)..."
          className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-[#0B1F3B] placeholder:text-slate-400 focus:border-[#00D4FF] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={!newTaskTitle.trim()}
          className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
        >
          <Plus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
          Add Task
        </button>
      </form>

      {/* Task List */}
      <div className="voyexa-royal-card overflow-hidden rounded-2xl">
        {tripTasks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/55 sm:px-5">
            <p className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
              {tripTasks.length} {tripTasks.length === 1 ? 'item' : 'items'} · {completedCount}{' '}
              completed
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirmAction('reset')}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF]/60 hover:bg-[#00D4FF]/10 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/50 dark:hover:bg-[#143058]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                Reset Checklist
              </button>
              <button
                type="button"
                onClick={() => setPendingConfirmAction('clear')}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2 text-xs font-semibold text-red-700 transition-all hover:border-red-300 hover:bg-red-100 active:scale-95 dark:border-red-500/35 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-950/55"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            </div>
          </div>
        )}

        {tripTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF]">
              <CheckSquare className="h-6 w-6" />
            </div>
            <h4 className="mt-4 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              No pre-departure tasks yet
            </h4>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Add your own custom reminders above, or load the 6 essential VOYEXA pre-departure checks in one tap.
            </p>
            <button
              type="button"
              onClick={() => onSeedDefaultTasks(trip.id)}
              className="voyexa-tap mt-5 inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:text-[#00D4FF]"
            >
              <RotateCcw className="h-4 w-4" />
              Restore 6 Essential Tasks
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-[#1E3A63]">
            {tripTasks.map((task) => {
              const isJustChecked = Boolean(recentlyCheckedIds[task.id]);
              return (
                <li
                  key={task.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-300 ease-out motion-reduce:transition-none sm:px-5 ${
                    task.completed
                      ? 'bg-[#00D4FF]/[0.06] hover:bg-[#00D4FF]/[0.1] dark:bg-[#00D4FF]/[0.08] dark:hover:bg-[#00D4FF]/[0.12]'
                      : 'hover:bg-slate-50/70 dark:hover:bg-[#143058]/40'
                  } ${isJustChecked ? 'voyexa-checklist-row-checked' : ''}`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    onClick={() => handleToggleWithAnimation(task)}
                    className="voyexa-tap flex min-h-[44px] flex-1 touch-manipulation items-center gap-3.5 text-left transition-transform active:scale-95"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all duration-300 ease-out motion-reduce:transition-none ${
                        task.completed
                          ? 'voyexa-checklist-box-checked scale-100 border-emerald-500 bg-[#0B1F3B] text-[#00D4FF] shadow-xs dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'scale-95 border-slate-300 bg-white text-transparent hover:border-[#0284C7] dark:border-[#2C5085] dark:bg-[#0B1F3B] dark:hover:border-[#00D4FF]'
                      }`}
                    >
                      <Check
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 stroke-[3] transition-all duration-300 ease-out motion-reduce:transition-none ${
                          task.completed
                            ? 'voyexa-check-stroke scale-100 opacity-100'
                            : 'scale-50 opacity-0'
                        }`}
                      />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold leading-snug transition-colors duration-300 ease-out ${
                          task.completed
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {task.isDefault ? 'Essential check' : 'Custom task'} ·{' '}
                        <span
                          className={`font-medium transition-colors duration-300 ease-out ${
                            task.completed
                              ? 'text-emerald-600 dark:text-[#00D4FF]'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {task.completed ? 'Completed' : 'Pending'}
                        </span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task: ${task.title}`}
                    className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 active:scale-95 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Confirmation Dialog before Clearing or Resetting Checklist Items */}
      {pendingConfirmAction && (
        <div
          className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-4 backdrop-blur-md"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="pre-departure-confirm-title"
          aria-describedby="pre-departure-confirm-desc"
          onClick={() => setPendingConfirmAction(null)}
        >
          <div
            className="voyexa-modal-panel relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 text-[#0B1F3B] shadow-2xl dark:border-[#00D4FF]/25 dark:bg-[#0E2444] dark:text-[#F5F7FA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    pendingConfirmAction === 'clear'
                      ? 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                    PRE-DEPARTURE CHECKLIST
                  </p>
                  <h4
                    id="pre-departure-confirm-title"
                    className="mt-0.5 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    {pendingConfirmAction === 'clear'
                      ? 'Clear All Checklist Items?'
                      : 'Reset Pre-Departure Checklist?'}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPendingConfirmAction(null)}
                aria-label="Close confirmation dialog"
                className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1F3B] active:scale-95 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p
              id="pre-departure-confirm-desc"
              className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
            >
              {pendingConfirmAction === 'clear' ? (
                <>
                  This will remove all{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                    {tripTasks.length}
                  </span>{' '}
                  pre-departure checklist {tripTasks.length === 1 ? 'item' : 'items'}
                  {completedCount > 0 ? (
                    <>
                      {' '}
                      (including{' '}
                      <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                        {completedCount}
                      </span>{' '}
                      completed)
                    </>
                  ) : null}{' '}
                  for <span className="font-semibold text-[#0B1F3B] dark:text-white">{trip.name}</span>. You
                  can restore the 6 default tasks anytime, but custom items will be deleted.
                </>
              ) : (
                <>
                  This will reset your checklist for{' '}
                  <span className="font-semibold text-[#0B1F3B] dark:text-white">{trip.name}</span> back to
                  the 6 default unchecked essential tasks
                  {completedCount > 0 || customTaskCount > 0 ? (
                    <>
                      , clearing{' '}
                      <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                        {completedCount}
                      </span>{' '}
                      completed {completedCount === 1 ? 'check' : 'checks'}
                      {customTaskCount > 0 ? (
                        <>
                          {' '}
                          and removing{' '}
                          <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-white">
                            {customTaskCount}
                          </span>{' '}
                          custom {customTaskCount === 1 ? 'task' : 'tasks'}
                        </>
                      ) : null}
                    </>
                  ) : null}
                  .
                </>
              )}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                autoFocus
                onClick={() => setPendingConfirmAction(null)}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1F3B] transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#143058]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmChecklistAction}
                className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-all active:scale-95 ${
                  pendingConfirmAction === 'clear'
                    ? 'bg-red-600 text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400'
                    : 'bg-[#0B1F3B] text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]'
                }`}
              >
                {pendingConfirmAction === 'clear' ? (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Clear All Items
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    Reset Checklist
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
```

## File 5/5: `tests/stage3w-emergency-qr-checklist.test.ts`

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  clearPreDepartureTasksForTrip,
  computeChecklistProgress,
  createCustomPreDepartureTask,
  createDefaultPreDepartureTasks,
  DEFAULT_PRE_DEPARTURE_TASK_TITLES,
  MAX_PRE_DEPARTURE_TITLE_LENGTH,
  resetPreDepartureTasksForTrip,
} from '../src/lib/preDepartureChecklist';
import { createDefaultState } from '../src/lib/storage';
import {
  buildEmergencyQrPayload,
  buildTravelIdCardModel,
  EMERGENCY_QR_LABEL,
  EMERGENCY_QR_NOTE,
  generateEmergencyQrDataUrl,
  serializeEmergencyQrPayload,
} from '../src/lib/travelIdCard';
import { EmergencyContact, Trip, UserProfile } from '../src/types/voyexa';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const SAMPLE_PROFILE: UserProfile = {
  id: 'traveller-3w',
  signedIn: true,
  displayName: 'Amaya Senanayake',
  username: '@amaya_private_handle',
  dob: '1993-04-22',
  homeCountry: 'Sri Lanka',
  baseCurrency: 'LKR',
  preferredLanguage: 'en',
  activeMode: 'audience_traveller',
  bio: 'Rail journeys and mountain trails.',
  interests: ['Mountains & Nature', 'History & Culture'],
  profileVisibility: 'Public',
};

const SAMPLE_TRIPS: Trip[] = [
  {
    id: 'trip-ella-3w',
    name: 'Ella Misty Highlands Rail',
    destinationId: 'ella',
    startingLocation: 'Colombo (CMB)',
    departureDate: '2026-12-20',
    returnDate: '2026-12-25',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 900,
    currency: 'USD',
    interests: ['Mountains & Nature'],
    notes: 'Highland tea country route.',
    createdAt: '2026-11-01T00:00:00.000Z',
  },
];

const SAMPLE_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'ec-3w',
    name: 'Ruwan Senanayake',
    relationship: 'Brother',
    phone: '+94 77 555 0144',
    email: 'ruwan.private@example.com',
  },
];

test('Stage 3W.1 — Offline Emergency QR encodes exact Non-EHR JSON and strictly excludes DOB/email/symptoms', async () => {
  assert.equal(EMERGENCY_QR_NOTE, 'VOYEXA Non-EHR Emergency ID');
  assert.equal(EMERGENCY_QR_LABEL, 'Scan for Emergency Contact (Offline)');

  const model = buildTravelIdCardModel({
    profile: SAMPLE_PROFILE,
    authPhotoUrl: null,
    trips: SAMPLE_TRIPS,
    destinations: DESTINATIONS,
    vibeAnswers: { landscape: 'mountains', style: 'adventure', budget: 'moderate' },
    emergencyContacts: SAMPLE_EMERGENCY_CONTACTS,
  });

  const payload = buildEmergencyQrPayload(model);
  assert.deepEqual(Object.keys(payload).sort(), [
    'emergencyContactName',
    'emergencyContactPhone',
    'name',
    'note',
  ]);
  assert.equal(payload.name, 'Amaya Senanayake');
  assert.equal(payload.emergencyContactName, 'Ruwan Senanayake');
  assert.equal(payload.emergencyContactPhone, '+94 77 555 0144');
  assert.equal(payload.note, 'VOYEXA Non-EHR Emergency ID');

  const json = serializeEmergencyQrPayload(model);
  const parsed = JSON.parse(json) as Record<string, unknown>;
  assert.equal(parsed.note, 'VOYEXA Non-EHR Emergency ID');
  assert.ok(!json.includes('1993-04-22'), 'QR JSON must never contain DOB');
  assert.ok(!json.includes('ruwan.private@example.com'), 'QR JSON must never contain email');
  assert.ok(!json.includes('@amaya_private_handle'), 'QR JSON must never contain handle');
  assert.ok(!('symptoms' in parsed), 'QR JSON must never contain clinical symptoms');
  assert.ok(!('dob' in parsed), 'QR JSON must never contain dob');
  assert.ok(!('email' in parsed), 'QR JSON must never contain email');

  // Verify 100% client-side offline PNG QR generation works in Node/Canvas-free runtime
  const qrDataUrl = await generateEmergencyQrDataUrl(model, 196);
  assert.ok(qrDataUrl.startsWith('data:image/png;base64,'), 'QR generator must emit offline PNG data URL');
  assert.ok(qrDataUrl.length > 200, 'QR PNG payload must be non-empty');
});

test('Stage 3W.2 — Smart Pre-Departure Checklist seeds 6 default tasks, supports custom tasks, and computes progress', () => {
  assert.equal(DEFAULT_PRE_DEPARTURE_TASK_TITLES.length, 6);
  assert.deepEqual([...DEFAULT_PRE_DEPARTURE_TASK_TITLES], [
    'Check passport validity (6+ months)',
    'Buy travel insurance',
    'Download offline maps',
    'Book airport transfer',
    'Notify bank of travel dates',
    'Print/save travel documents to Vault',
  ]);

  const seeded = createDefaultPreDepartureTasks('trip-ella-3w', 'uid-amaya');
  assert.equal(seeded.length, 6);
  seeded.forEach((task, idx) => {
    assert.equal(task.tripId, 'trip-ella-3w');
    assert.equal(task.ownerId, 'uid-amaya');
    assert.equal(task.completed, false);
    assert.equal(task.isDefault, true);
    assert.equal(task.sortOrder, idx);
    assert.match(task.id, /^[a-zA-Z0-9._-]+$/, 'Task ID must satisfy Firestore isValidId regex');
  });

  // Toggle 3 tasks and confirm exact "3/6 Tasks Completed" progress
  const halfDone = seeded.map((t, i) => (i < 3 ? { ...t, completed: true } : t));
  const progress = computeChecklistProgress(halfDone);
  assert.equal(progress.completed, 3);
  assert.equal(progress.total, 6);
  assert.equal(progress.percent, 50);
  assert.equal(progress.label, '3/6 Tasks Completed');

  // Custom task creation, whitespace rejection, and 140-char clamping
  assert.equal(createCustomPreDepartureTask('trip-ella-3w', '   ', seeded), null);
  const longTitle = 'A'.repeat(200);
  const custom = createCustomPreDepartureTask('trip-ella-3w', `  ${longTitle}  `, seeded, 'uid-amaya');
  assert.ok(custom);
  assert.equal(custom.title.length, MAX_PRE_DEPARTURE_TITLE_LENGTH);
  assert.equal(custom.isDefault, false);
  assert.equal(custom.sortOrder, 6);
  assert.match(custom.id, /^[a-zA-Z0-9._-]+$/);

  // Storage defaults seed the default Kyoto trip automatically
  const defaults = createDefaultState();
  assert.equal(defaults.preDepartureTasks.length, 6);
  assert.equal(defaults.preDepartureTasks[0].tripId, defaults.trips[0].id);
});

test('Stage 3W.3 — Firestore blueprint, hardened rules, and cloud sync stay strictly synchronized', () => {
  const blueprint = JSON.parse(readSrc('firebase-blueprint.json')) as {
    entities: Record<string, unknown>;
    firestore: Record<string, unknown>;
  };
  assert.ok('PreDepartureTaskRecord' in blueprint.entities);
  assert.ok('/users/{userId}/preDepartureTasks/{taskId}' in blueprint.firestore);

  const rules = readSrc('firestore.rules');
  assert.ok(rules.includes('function isValidPreDepartureTask(data)'));
  assert.ok(rules.includes('match /preDepartureTasks/{taskId}'));
  assert.ok(rules.includes("affectedKeys().hasOnly(['title', 'completed', 'sortOrder', 'updatedAt'])"));

  const syncSrc = readSrc('src/lib/firestoreSync.ts');
  assert.ok(syncSrc.includes('export async function savePreDepartureTaskToCloud'));
  assert.ok(syncSrc.includes('export async function deletePreDepartureTaskFromCloud'));
  assert.ok(syncSrc.includes("collection(db, 'users', user.uid, 'preDepartureTasks')"));
});

test('Stage 3W.4 — Royal UI/UX standards and complete wiring for Offline QR & Pre-Departure Checklist', () => {
  const travelIdLibSrc = readSrc('src/lib/travelIdCard.ts');
  const travelIdModalSrc = readSrc('src/components/TravelIdCardModal.tsx');
  const checklistCardSrc = readSrc('src/components/PreDepartureChecklistCard.tsx');
  const tripsSrc = readSrc('src/components/TripsView.tsx');
  const appSrc = readSrc('src/App.tsx');

  // Offline QR embedded in Canvas + modal label
  assert.ok(travelIdLibSrc.includes('generateEmergencyQrDataUrl'));
  assert.ok(travelIdLibSrc.includes('Scan for Emergency Contact (Offline)'));
  assert.ok(travelIdModalSrc.includes('model.qrLabel'));

  // Royal UI/UX hygiene & check-off scaling/color animations on PreDepartureChecklistCard
  const cssSrc = readSrc('src/index.css');
  assert.ok(!checklistCardSrc.includes('animate-spin'), 'Checklist must not use animate-spin');
  assert.ok(!checklistCardSrc.includes('border-l-4'), 'Checklist must not use border-l-4');
  assert.ok(checklistCardSrc.includes('min-h-[44px]'), 'Checklist must enforce >=44px touch targets');
  assert.ok(checklistCardSrc.includes('active:scale-95'), 'Checklist must include tactile feedback');
  assert.ok(checklistCardSrc.includes('tabular-nums'), 'Progress ring must use tabular numerals');
  assert.ok(checklistCardSrc.includes('voyexa-checklist-box-checked'), 'Checkbox must animate scale and glow when checked');
  assert.ok(checklistCardSrc.includes('voyexa-checklist-row-checked'), 'Row must animate color flash when checked');
  assert.ok(checklistCardSrc.includes('voyexa-check-stroke'), 'Checkmark must animate smoothly when checked');
  assert.ok(cssSrc.includes('@keyframes voyexaChecklistPop'), 'index.css must define checklist pop keyframe');
  assert.ok(cssSrc.includes('@keyframes voyexaChecklistRowFlash'), 'index.css must define checklist row color flash keyframe');

  // Full Trip Workspace + App wiring
  assert.ok(tripsSrc.includes('<PreDepartureProgressRing'));
  assert.ok(tripsSrc.includes('<PreDepartureChecklistPanel'));
  assert.ok(tripsSrc.includes("setWorkspaceTab('checklist')"));
  assert.ok(appSrc.includes('createDefaultPreDepartureTasks'));
  assert.ok(appSrc.includes('savePreDepartureTaskToCloud'));
  assert.ok(appSrc.includes('deletePreDepartureTaskFromCloud'));
  assert.ok(appSrc.includes('onPreDepartureTasks:'));
});

test('Stage 3W.5 — Pre-Departure Checklist clear & reset helpers and accessible confirmation dialog', () => {
  const tripATasks = createDefaultPreDepartureTasks('trip-a', 'uid-1').map((t, idx) =>
    idx < 2 ? { ...t, completed: true } : t
  );
  const customTask = createCustomPreDepartureTask('trip-a', 'Reserve JR Pass', tripATasks, 'uid-1');
  assert.ok(customTask);
  const tripBTasks = createDefaultPreDepartureTasks('trip-b', 'uid-1');
  const combined = [...tripATasks, customTask, ...tripBTasks];

  // Clear removes only trip-a tasks and leaves trip-b intact
  const cleared = clearPreDepartureTasksForTrip(combined, 'trip-a');
  assert.equal(cleared.removedTaskIds.length, 7);
  assert.equal(cleared.nextTasks.length, 6);
  assert.ok(cleared.nextTasks.every((t) => t.tripId === 'trip-b'));

  // Reset restores 6 unchecked defaults for trip-a, deletes only the custom task ID, preserves trip-b
  const reset = resetPreDepartureTasksForTrip(combined, 'trip-a', 'uid-1');
  assert.deepEqual(reset.removedTaskIds, [customTask.id]);
  assert.equal(reset.seededTasks.length, 6);
  assert.ok(reset.seededTasks.every((t) => t.completed === false && t.isDefault === true));
  const resetTripA = reset.nextTasks.filter((t) => t.tripId === 'trip-a');
  const resetTripB = reset.nextTasks.filter((t) => t.tripId === 'trip-b');
  assert.equal(resetTripA.length, 6);
  assert.equal(resetTripB.length, 6);

  // Confirmation dialog UI & wiring checks
  const checklistCardSrc = readSrc('src/components/PreDepartureChecklistCard.tsx');
  const tripsSrc = readSrc('src/components/TripsView.tsx');
  const appSrc = readSrc('src/App.tsx');

  assert.ok(checklistCardSrc.includes('role="alertdialog"'), 'Confirmation dialog must use role="alertdialog"');
  assert.ok(checklistCardSrc.includes('aria-modal="true"'), 'Confirmation dialog must declare aria-modal="true"');
  assert.ok(checklistCardSrc.includes('Reset Pre-Departure Checklist?'), 'Confirmation dialog must confirm reset');
  assert.ok(checklistCardSrc.includes('Clear All Checklist Items?'), 'Confirmation dialog must confirm clear all');
  assert.ok(!checklistCardSrc.includes('window.confirm'), 'Must use custom dialog instead of window.confirm');
  assert.ok(tripsSrc.includes('onClearPreDepartureTasks'), 'TripsView must forward onClearPreDepartureTasks');
  assert.ok(tripsSrc.includes('onResetPreDepartureTasks'), 'TripsView must forward onResetPreDepartureTasks');
  assert.ok(appSrc.includes('handleClearPreDepartureTasks'), 'App must wire handleClearPreDepartureTasks');
  assert.ok(appSrc.includes('handleResetPreDepartureTasks'), 'App must wire handleResetPreDepartureTasks');
});
```
