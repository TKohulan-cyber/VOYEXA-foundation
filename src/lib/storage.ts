import { openDB, IDBPDatabase } from 'idb';
import {
  AppointmentRequest,
  CommunityPost,
  CurrencyRateAlert,
  EmergencyContact,
  Expense,
  FxRatesSnapshot,
  GlobalMission,
  HealthcareProvider,
  InnerCircleMembership,
  ItineraryItem,
  JournalEntry,
  LegacyVaultEntry,
  MessageRoom,
  ModerationAuditEntry,
  NomadCheckInRecord,
  OfflineAreaSnapshot,
  PackingItem,
  PackingListMeta,
  Place,
  PreDepartureTask,
  SafetyCheckInRecord,
  SandboxReservation,
  TimeCapsule,
  TravelStyleMode,
  SavedCultureCheatSheet,
  Trip,
  UserProfile,
  VaultDocument,
  VoyexaLoyaltyState,
  WeatherSnapshot,
  WeeklyIntelligenceReport,
} from '../types/voyexa';
import {
  FALLBACK_OFFLINE_FX,
  SEED_MESSAGE_ROOMS,
  SEED_POSTS,
} from '../data/catalog';
import { readNomadCheckIns } from '../data/nomadSpots';
import { SEED_GLOBAL_MISSIONS } from './globalMissions';
import { normalizeTravelStyleMode } from './luxuryMode';
import { DEFAULT_MISSION_PERSONA, normalizeMissionPersona } from './missionPersonas';
import { createDefaultPreDepartureTasks } from './preDepartureChecklist';
import { pruneSafetyCheckInHistory } from './safetyCheckIn';
import { readSavedStealthMode } from './stealthMode';
import { readSavedTheme, ThemeMode } from './theme';
import { createDefaultLoyaltyState, normalizeLoyaltyState } from './voyexaLoyalty';

export interface VoyexaAppState {
  profile: UserProfile;
  savedPlaceIds: string[];
  followingIds: string[];
  trips: Trip[];
  itineraryItems: ItineraryItem[];
  expenses: Expense[];
  packingItems: PackingItem[];
  packingMetaByTrip: Record<string, PackingListMeta>;
  journalEntries: JournalEntry[];
  timeCapsules: TimeCapsule[];
  sandboxReservations: SandboxReservation[];
  preDepartureTasks: PreDepartureTask[];
  currencyAlerts: CurrencyRateAlert[];
  safetyCheckIns: SafetyCheckInRecord[];
  vaultDocs: VaultDocument[];
  legacyVaultEntries: LegacyVaultEntry[];
  cultureCheatSheets: SavedCultureCheatSheet[];
  posts: CommunityPost[];
  missions: GlobalMission[];
  weeklyIntelligenceReport: WeeklyIntelligenceReport | null;
  messageRooms: MessageRoom[];
  customPlaces: Place[];
  healthcareProviders: HealthcareProvider[];
  appointmentRequests: AppointmentRequest[];
  emergencyContacts: EmergencyContact[];
  weatherCache: Record<string, WeatherSnapshot>;
  fxRates: FxRatesSnapshot;
  offlineAreas: OfflineAreaSnapshot[];
  moderationAuditLog: ModerationAuditEntry[];
  innerCircle: InnerCircleMembership | null;
  loyalty: VoyexaLoyaltyState;
  travelStyleMode: TravelStyleMode;
  dismissedPostTripIds: string[];
  theme: ThemeMode;
  stealthMode: boolean;
  nomadCheckIns: Record<string, NomadCheckInRecord>;
  hasCompletedOnboarding: boolean;
}

const DB_NAME = 'voyexa-foundation-db';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'voyexa_app_state_v1';
export const ONBOARDING_STORAGE_KEY = 'voyexa_onboarding_completed_v1';

export function readOnboardingCompleted(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistOnboardingCompleted(completed: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, completed ? 'true' : 'false');
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function calculateAge(dobIso: string): number | null {
  if (!dobIso) return null;
  const parsed = new Date(dobIso);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - parsed.getUTCFullYear();
  const mDiff = now.getUTCMonth() - parsed.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getUTCDate() < parsed.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export function getTripDurationDays(departureDate: string, returnDate: string): number {
  const start = new Date(departureDate);
  const end = new Date(returnDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(30, diff));
}

export function createDefaultState(): VoyexaAppState {
  const defaultTripId = 'trip-kyoto-sample';
  return {
    profile: {
      id: 'user-self',
      signedIn: false,
      displayName: 'Kavinda Jayasinghe',
      username: '@kavinda',
      bio: 'Curious traveller planning coastal rail loops, hillside walks, and local culinary markets.',
      homeCountry: 'Sri Lanka',
      dob: '1995-05-10',
      interests: ['History & Culture', 'Food', 'Mountains & Nature'],
      profileVisibility: 'Public',
      activeMode: 'audience_traveller',
      baseCurrency: 'USD',
      preferredLanguage: 'en',
      missionPersona: DEFAULT_MISSION_PERSONA,
    },
    savedPlaceIds: ['fushimi-inari', 'nine-arches-bridge', 'pyrgos-village-gem', 'nishiki-market'],
    followingIds: ['trav-amaya', 'trav-kenji'],
    trips: [
      {
        id: defaultTripId,
        name: 'Kyoto Autumn Cultural Escape',
        startingLocation: 'Colombo (CMB)',
        destinationId: 'kyoto',
        departureDate: '2026-12-08',
        returnDate: '2026-12-11',
        travellers: 2,
        purpose: 'Leisure',
        budgetTier: 'Moderate',
        budgetLimit: 1200,
        currency: 'USD',
        interests: ['History & Culture', 'Food'],
        notes: 'Focus on early-morning shrines, Philosopher’s Path quiet gardens, and Nishiki culinary walks.',
        createdAt: '2026-11-18T09:00:00Z',
      },
    ],
    itineraryItems: [
      {
        id: 'itin-1',
        tripId: defaultTripId,
        placeId: 'fushimi-inari',
        title: 'Fushimi Inari Taisha',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 0,
        startTime: '07:30',
        notes: 'Start early at the lower vermilion torii trails before tour coaches arrive.',
        latitude: 34.9671,
        longitude: 135.7727,
        source: 'Editorial',
      },
      {
        id: 'itin-2',
        tripId: defaultTripId,
        placeId: 'nishiki-market',
        title: 'Nishiki Market',
        itemType: 'Meal',
        dayNumber: 1,
        sortOrder: 1,
        startTime: '12:30',
        notes: 'Sample seasonal pickles, roasted chestnuts, and fresh matcha.',
        latitude: 35.005,
        longitude: 135.7649,
        source: 'Editorial',
      },
      {
        id: 'itin-3',
        tripId: defaultTripId,
        placeId: 'philosophers-path-gem',
        title: 'Honen-in Moss Temple Gate',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 2,
        startTime: '15:15',
        notes: 'Quiet afternoon stroll along the canal toward Honen-in.',
        latitude: 35.0221,
        longitude: 135.7966,
        source: 'Community',
      },
      {
        id: 'itin-4',
        tripId: defaultTripId,
        placeId: 'arashiyama-bamboo',
        title: 'Arashiyama Bamboo Grove',
        itemType: 'Attraction',
        dayNumber: 2,
        sortOrder: 0,
        startTime: '08:00',
        notes: 'Morning train to Saga-Arashiyama followed by riverfront walk.',
        latitude: 35.0168,
        longitude: 135.6713,
        source: 'Editorial',
      },
      {
        id: 'itin-5',
        tripId: defaultTripId,
        placeId: 'kinkaku-ji',
        title: 'Kinkaku-ji (Golden Pavilion)',
        itemType: 'Attraction',
        dayNumber: 2,
        sortOrder: 1,
        startTime: '11:30',
        notes: 'Check official closing hours and bring modest walking shoes.',
        latitude: 35.0394,
        longitude: 135.7292,
        source: 'Editorial',
      },
    ],
    expenses: [
      {
        id: 'exp-1',
        tripId: defaultTripId,
        title: 'ICOCA Regional Rail Pass Top-up',
        category: 'Transport',
        amountOriginal: 6000,
        currencyOriginal: 'JPY',
        amountConverted: 39.47,
        currencyBase: 'USD',
        fxRateUsed: 152,
        fxTimestamp: 'Offline reference baseline',
        date: '2026-12-08',
        notes: 'Two cards loaded at Kyoto Station.',
      },
      {
        id: 'exp-2',
        tripId: defaultTripId,
        title: 'Nishiki Market Tasting Lunch',
        category: 'Food & Dining',
        amountOriginal: 4800,
        currencyOriginal: 'JPY',
        amountConverted: 31.58,
        currencyBase: 'USD',
        fxRateUsed: 152,
        fxTimestamp: 'Offline reference baseline',
        date: '2026-12-08',
      },
    ],
    packingItems: [],
    packingMetaByTrip: {},
    journalEntries: [],
    timeCapsules: [],
    sandboxReservations: [],
    preDepartureTasks: createDefaultPreDepartureTasks(defaultTripId),
    currencyAlerts: [],
    safetyCheckIns: [],
    vaultDocs: [],
    legacyVaultEntries: [],
    cultureCheatSheets: [],
    posts: SEED_POSTS,
    missions: SEED_GLOBAL_MISSIONS,
    weeklyIntelligenceReport: null,
    messageRooms: SEED_MESSAGE_ROOMS,
    customPlaces: [],
    // Healthcare directory strictly starts empty of invented clinics per VOYEXA governance.
    healthcareProviders: [],
    appointmentRequests: [],
    emergencyContacts: [
      {
        id: 'ec-1',
        name: 'Home Emergency Contact',
        relationship: 'Family',
        phone: '+94 77 000 0000',
        email: 'family-contact@example.com',
      },
    ],
    weatherCache: {},
    fxRates: FALLBACK_OFFLINE_FX,
    offlineAreas: [],
    moderationAuditLog: [],
    innerCircle: null,
    loyalty: createDefaultLoyaltyState(),
    travelStyleMode: 'standard',
    dismissedPostTripIds: [],
    theme: readSavedTheme(),
    stealthMode: readSavedStealthMode(),
    nomadCheckIns: readNomadCheckIns(),
    hasCompletedOnboarding: readOnboardingCompleted(),
  };
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAppState(): Promise<VoyexaAppState> {
  const defaults = createDefaultState();
  try {
    const db = await getDb();
    const stored = (await db.get(STORE_NAME, STATE_KEY)) as Partial<VoyexaAppState> | undefined;
    if (!stored) {
      await db.put(STORE_NAME, defaults, STATE_KEY);
      return defaults;
    }
    return {
      ...defaults,
      ...stored,
      profile: {
        ...defaults.profile,
        ...(stored.profile ?? {}),
        missionPersona:
          normalizeMissionPersona(stored.profile?.missionPersona) ?? DEFAULT_MISSION_PERSONA,
      },
      packingItems: Array.isArray(stored.packingItems) ? stored.packingItems : [],
      packingMetaByTrip:
        stored.packingMetaByTrip && typeof stored.packingMetaByTrip === 'object'
          ? stored.packingMetaByTrip
          : {},
      journalEntries: Array.isArray(stored.journalEntries) ? stored.journalEntries : [],
      timeCapsules: Array.isArray(stored.timeCapsules) ? stored.timeCapsules : [],
      sandboxReservations: Array.isArray(stored.sandboxReservations)
        ? stored.sandboxReservations
        : [],
      preDepartureTasks: Array.isArray(stored.preDepartureTasks)
        ? stored.preDepartureTasks
        : (Array.isArray(stored.trips) ? stored.trips : defaults.trips).flatMap((t) =>
            createDefaultPreDepartureTasks(t.id)
          ),
      currencyAlerts: Array.isArray(stored.currencyAlerts) ? stored.currencyAlerts : [],
      safetyCheckIns: Array.isArray(stored.safetyCheckIns)
        ? pruneSafetyCheckInHistory(stored.safetyCheckIns)
        : [],
      cultureCheatSheets: Array.isArray(stored.cultureCheatSheets)
        ? stored.cultureCheatSheets
        : [],
      legacyVaultEntries: Array.isArray(stored.legacyVaultEntries)
        ? stored.legacyVaultEntries
        : [],
      missions:
        Array.isArray(stored.missions) && stored.missions.length > 0
          ? stored.missions
          : SEED_GLOBAL_MISSIONS,
      weeklyIntelligenceReport:
        stored.weeklyIntelligenceReport && typeof stored.weeklyIntelligenceReport === 'object'
          ? stored.weeklyIntelligenceReport
          : null,
      innerCircle:
        stored.innerCircle && typeof stored.innerCircle === 'object'
          ? {
              subscribed: Boolean(stored.innerCircle.subscribed),
              memberName: String(stored.innerCircle.memberName ?? ''),
              memberHandle: String(stored.innerCircle.memberHandle ?? ''),
              subscribedAt: String(stored.innerCircle.subscribedAt ?? ''),
            }
          : null,
      loyalty: normalizeLoyaltyState(stored.loyalty),
      travelStyleMode: normalizeTravelStyleMode(stored.travelStyleMode),
      dismissedPostTripIds: Array.isArray(stored.dismissedPostTripIds)
        ? stored.dismissedPostTripIds.filter((id): id is string => typeof id === 'string')
        : [],
      fxRates: stored.fxRates ?? defaults.fxRates,
      theme: stored.theme ?? defaults.theme,
      stealthMode: Boolean(stored.stealthMode ?? readSavedStealthMode()),
      nomadCheckIns:
        stored.nomadCheckIns && typeof stored.nomadCheckIns === 'object'
          ? stored.nomadCheckIns
          : readNomadCheckIns(),
      hasCompletedOnboarding: Boolean(
        stored.hasCompletedOnboarding || readOnboardingCompleted()
      ),
    };
  } catch {
    return defaults;
  }
}

export async function saveAppState(state: VoyexaAppState): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE_NAME, state, STATE_KEY);
  } catch (err) {
    console.warn('IndexedDB persistence skipped:', err);
  }
}

export function buildSignedOutCleanState(prev?: Partial<VoyexaAppState>): VoyexaAppState {
  const fresh = createDefaultState();
  return {
    ...fresh,
    profile: {
      ...fresh.profile,
      missionPersona:
        normalizeMissionPersona(prev?.profile?.missionPersona) ?? DEFAULT_MISSION_PERSONA,
    },
    // Keep non-personal device caches (public FX baselines, weather, cached OSM sectors, UI prefs)
    fxRates: prev?.fxRates ?? fresh.fxRates,
    weatherCache: prev?.weatherCache ?? {},
    offlineAreas: prev?.offlineAreas ?? [],
    travelStyleMode: normalizeTravelStyleMode(prev?.travelStyleMode),
    dismissedPostTripIds: [],
    weeklyIntelligenceReport: null,
    theme: prev?.theme ?? fresh.theme,
    stealthMode: Boolean(prev?.stealthMode ?? readSavedStealthMode()),
    nomadCheckIns: prev?.nomadCheckIns ?? readNomadCheckIns(),
    hasCompletedOnboarding: Boolean(
      prev?.hasCompletedOnboarding ?? readOnboardingCompleted()
    ),
  };
}

export async function clearUserLocalData(
  prev?: Partial<VoyexaAppState>
): Promise<VoyexaAppState> {
  const cleanState = buildSignedOutCleanState(prev);
  try {
    const db = await getDb();
    await db.delete(STORE_NAME, STATE_KEY);
    await db.put(STORE_NAME, cleanState, STATE_KEY);
  } catch (err) {
    console.warn('IndexedDB sign-out cleanup skipped:', err);
  }
  return cleanState;
}

