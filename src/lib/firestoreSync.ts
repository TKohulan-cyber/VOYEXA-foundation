import { User } from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ENCRYPTED_RESEARCH_BODY_PLACEHOLDER,
  ENCRYPTED_RESEARCH_TITLE_PLACEHOLDER,
} from './researchNotebook';
import {
  AppointmentRequest,
  CommunityPost,
  CurrencyRateAlert,
  EmergencyContact,
  EncryptedMessage,
  Expense,
  FamilyChatMessage,
  FamilyLinkRecord,
  FamilyRoomRecord,
  FamilySafeCheckIn,
  HealthcareProvider,
  InnerCircleMembership,
  ItineraryItem,
  JournalEntry,
  JournalMood,
  MessageRoom,
  ModerationAuditEntry,
  Place,
  PlayStoreRating,
  PlayStoreVerificationSource,
  PostComment,
  PreDepartureTask,
  ProposedStop,
  ProposedStopCategory,
  PublicTravellerCard,
  SafetyCheckInRecord,
  TimeCapsule,
  Trip,
  TrustedLinkRecord,
  UserProfile,
  VoyexaLoyaltyState,
} from '../types/voyexa';
import {
  pruneSafetyCheckInHistory,
  sanitizeCheckInDestinationLabel,
} from './safetyCheckIn';
import {
  db,
  handleFirestoreError,
  handleFirestoreSnapshotError,
  isBootstrapAdminUser,
  isFirestoreOfflineError,
  OperationType,
} from './firebase';
import { calculateAge } from './storage';
import {
  generateTripInviteCode,
  isValidTripInviteCodeFormat,
  normalizeTripInviteCode,
} from './tripInvite';
import { normalizeMissionPersona } from './missionPersonas';
import { normalizeLoyaltyState } from './voyexaLoyalty';

function clampString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const clean = (val ?? fallback).trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

function sanitizeId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 100);
  return clean.length > 0 ? clean : `id-${Date.now()}`;
}

function sanitizeUsername(raw: string, fallback = '@traveller'): string {
  const stripped = raw.replace(/[^@a-zA-Z0-9._-]/g, '').slice(0, 40);
  if (stripped.length < 2) return fallback;
  return stripped.startsWith('@') ? stripped : `@${stripped.slice(0, 39)}`;
}

function sanitizeIsoDate(raw: string | undefined, fallback = '1995-05-10'): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : fallback;
}

function sanitizeCurrency(raw: string | undefined, fallback = 'USD'): string {
  const upper = (raw ?? fallback).toUpperCase().replace(/[^A-Z]/g, '');
  return /^[A-Z]{3}$/.test(upper) ? upper : fallback;
}

function timestampToIso(value: unknown, fallback = new Date().toISOString()): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return fallback;
}

// ============================================================================
// USER PRIVATE PROFILE & PUBLIC DISCOVERY CARD
// ============================================================================

export async function syncUserProfileToCloud(
  user: User,
  profile: UserProfile,
  savedPlaceIds: string[],
  followingIds: string[],
  emergencyContacts: EmergencyContact[],
  innerCircle?: InnerCircleMembership | null,
  loyalty?: VoyexaLoyaltyState
): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const publicPath = `publicProfiles/${uid}`;
  const safeDob = sanitizeIsoDate(profile.dob, '1995-05-10');
  const age = calculateAge(safeDob);
  const isMinor =
    Boolean(profile.isMinor) ||
    profile.familyRole === 'minor' ||
    (age !== null && age < 18);
  const effectiveVisibility: 'Public' | 'Private' = isMinor
    ? 'Private'
    : profile.profileVisibility;

  const basePrivatePayload: Record<string, unknown> = {
    uid,
    email: clampString(user.email, 254),
    displayName: clampString(profile.displayName || user.displayName, 80, 'VOYEXA Traveller'),
    username: sanitizeUsername(profile.username || `@${uid.slice(0, 8)}`),
    bio: clampString(profile.bio, 300),
    homeCountry: clampString(profile.homeCountry, 80),
    dob: safeDob,
    interests: profile.interests.slice(0, 12),
    profileVisibility: effectiveVisibility,
    activeMode: profile.activeMode,
    baseCurrency: sanitizeCurrency(profile.baseCurrency),
    preferredLanguage: profile.preferredLanguage,
    savedPlaceIds: savedPlaceIds.slice(0, 200),
    followingIds: followingIds.slice(0, 200),
    emergencyContacts: emergencyContacts.slice(0, 20),
    updatedAt: serverTimestamp(),
  };

  if (innerCircle) {
    basePrivatePayload.innerCircle = {
      subscribed: Boolean(innerCircle.subscribed),
      memberName: clampString(innerCircle.memberName, 80),
      memberHandle: clampString(innerCircle.memberHandle, 80),
      subscribedAt: clampString(innerCircle.subscribedAt, 40),
    };
  }

  if (loyalty) {
    const cleanLoyalty = normalizeLoyaltyState(loyalty);
    basePrivatePayload.loyalty = {
      coins: cleanLoyalty.coins,
      totalEarned: cleanLoyalty.totalEarned,
      unlockedFrameIds: cleanLoyalty.unlockedFrameIds.slice(0, 20),
      equippedFrameId: cleanLoyalty.equippedFrameId,
      awardedBadgeIds: cleanLoyalty.awardedBadgeIds.slice(0, 50),
    };
  }

  const safeMissionPersona = normalizeMissionPersona(profile.missionPersona);
  if (safeMissionPersona) {
    basePrivatePayload.missionPersona = safeMissionPersona;
  }

  const isVerifiedAdult = isMinor ? false : Boolean(profile.isVerifiedAdult);
  basePrivatePayload.isMinor = isMinor;
  basePrivatePayload.isVerifiedAdult = isVerifiedAdult;
  if (
    profile.familyRole &&
    ['self', 'parent', 'minor', 'guardian', 'loved_one'].includes(profile.familyRole)
  ) {
    basePrivatePayload.familyRole = isMinor ? 'minor' : profile.familyRole;
  }
  if (typeof profile.parentEmailVerified === 'boolean') {
    basePrivatePayload.parentEmailVerified = isMinor ? false : profile.parentEmailVerified;
  }
  if (!isMinor && profile.parentVerifiedEmail) {
    basePrivatePayload.parentVerifiedEmail = clampString(profile.parentVerifiedEmail, 254);
  }
  if (profile.linkedParentId) {
    basePrivatePayload.linkedParentId = clampString(profile.linkedParentId, 128);
  }
  if (profile.linkedFamilyCode && /^(TRU|FAM)-[0-9]{4}$/.test(profile.linkedFamilyCode)) {
    basePrivatePayload.linkedFamilyCode = profile.linkedFamilyCode;
  }
  if (
    !isMinor &&
    isVerifiedAdult &&
    profile.generatedTrustedLinkCode &&
    /^TRU-[0-9]{4}$/.test(profile.generatedTrustedLinkCode)
  ) {
    basePrivatePayload.generatedTrustedLinkCode = profile.generatedTrustedLinkCode;
  }

  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ...basePrivatePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      const { uid: _omitUid, ...updatable } = basePrivatePayload;
      void _omitUid;
      await updateDoc(userRef, updatable);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  const roleLabel =
    profile.activeMode === 'business_provider' ? 'Service Provider' : 'Traveller';

  const publicPayload = {
    uid,
    displayName: basePrivatePayload.displayName,
    username: basePrivatePayload.username,
    bio: basePrivatePayload.bio,
    roleLabel,
    isMinor,
    isPublic: !isMinor && effectiveVisibility === 'Public',
    updatedAt: serverTimestamp(),
  };

  try {
    const pubRef = doc(db, 'publicProfiles', uid);
    const pubSnap = await getDoc(pubRef);
    if (!pubSnap.exists()) {
      await setDoc(pubRef, publicPayload);
    } else {
      const { uid: _omitPubUid, ...updatablePub } = publicPayload;
      void _omitPubUid;
      await updateDoc(pubRef, updatablePub);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, publicPath);
  }
}

export async function fetchUserProfileFromCloud(user: User): Promise<{
  profile?: Partial<UserProfile>;
  savedPlaceIds?: string[];
  followingIds?: string[];
  emergencyContacts?: EmergencyContact[];
  innerCircle?: InnerCircleMembership | null;
  loyalty?: VoyexaLoyaltyState;
  offline?: boolean;
} | null> {
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawIc = data.innerCircle as Partial<InnerCircleMembership> | undefined;
    const innerCircle: InnerCircleMembership | null | undefined =
      rawIc && typeof rawIc === 'object'
        ? {
            subscribed: Boolean(rawIc.subscribed),
            memberName: typeof rawIc.memberName === 'string' ? rawIc.memberName : '',
            memberHandle: typeof rawIc.memberHandle === 'string' ? rawIc.memberHandle : '',
            subscribedAt: typeof rawIc.subscribedAt === 'string' ? rawIc.subscribedAt : '',
          }
        : undefined;
    const loyalty: VoyexaLoyaltyState | undefined =
      data.loyalty && typeof data.loyalty === 'object'
        ? normalizeLoyaltyState(data.loyalty)
        : undefined;
    return {
      profile: {
        id: user.uid,
        signedIn: true,
        displayName: typeof data.displayName === 'string' ? data.displayName : user.displayName || 'VOYEXA Traveller',
        username: typeof data.username === 'string' ? data.username : `@${user.uid.slice(0, 8)}`,
        bio: typeof data.bio === 'string' ? data.bio : '',
        homeCountry: typeof data.homeCountry === 'string' ? data.homeCountry : '',
        dob: typeof data.dob === 'string' ? data.dob : '1995-05-10',
        interests: Array.isArray(data.interests) ? data.interests : [],
        profileVisibility: data.profileVisibility === 'Private' ? 'Private' : 'Public',
        activeMode: data.activeMode || 'audience_traveller',
        baseCurrency: typeof data.baseCurrency === 'string' ? data.baseCurrency : 'USD',
        preferredLanguage: data.preferredLanguage || 'en',
        missionPersona: normalizeMissionPersona(data.missionPersona),
        isMinor: typeof data.isMinor === 'boolean' ? data.isMinor : undefined,
        isVerifiedAdult:
          data.isMinor === true
            ? false
            : typeof data.isVerifiedAdult === 'boolean'
            ? data.isVerifiedAdult
            : undefined,
        familyRole:
          typeof data.familyRole === 'string' &&
          ['self', 'parent', 'minor', 'guardian', 'loved_one'].includes(data.familyRole)
            ? (data.familyRole as UserProfile['familyRole'])
            : undefined,
        parentEmailVerified:
          data.isMinor === true
            ? false
            : typeof data.parentEmailVerified === 'boolean'
            ? data.parentEmailVerified
            : undefined,
        parentVerifiedEmail:
          typeof data.parentVerifiedEmail === 'string' ? data.parentVerifiedEmail : undefined,
        linkedParentId:
          typeof data.linkedParentId === 'string' ? data.linkedParentId : undefined,
        linkedFamilyCode:
          typeof data.linkedFamilyCode === 'string' ? data.linkedFamilyCode : undefined,
        generatedTrustedLinkCode:
          data.isMinor !== true && typeof data.generatedTrustedLinkCode === 'string'
            ? data.generatedTrustedLinkCode
            : undefined,
      },
      savedPlaceIds: Array.isArray(data.savedPlaceIds) ? data.savedPlaceIds : undefined,
      followingIds: Array.isArray(data.followingIds) ? data.followingIds : undefined,
      emergencyContacts: Array.isArray(data.emergencyContacts) ? data.emergencyContacts : undefined,
      innerCircle,
      loyalty,
    };
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      return { offline: true };
    }
    handleFirestoreError(err, OperationType.GET, path);
  }
}

// ============================================================================
// TRIPS, ITINERARY ITEMS, EXPENSES & $0.00 APPOINTMENT REQUESTS
// ============================================================================

export async function saveTripToCloud(user: User, trip: Trip): Promise<void> {
  const id = sanitizeId(trip.id);
  const path = `users/${user.uid}/trips/${id}`;
  try {
    const ref = doc(db, 'users', user.uid, 'trips', id);
    const snap = await getDoc(ref);
    const payload = {
      id,
      ownerId: user.uid,
      name: clampString(trip.name, 120, 'Untitled Trip'),
      startingLocation: clampString(trip.startingLocation, 120),
      destinationId: clampString(trip.destinationId, 64, 'kyoto'),
      departureDate: sanitizeIsoDate(trip.departureDate, '2026-12-01'),
      returnDate: sanitizeIsoDate(trip.returnDate, '2026-12-05'),
      travellers: Math.max(1, Math.min(50, Math.round(trip.travellers || 1))),
      purpose: trip.purpose,
      budgetTier: trip.budgetTier,
      budgetLimit: Math.max(0, Math.min(100000000, Number(trip.budgetLimit) || 0)),
      currency: sanitizeCurrency(trip.currency),
      interests: (trip.interests || []).slice(0, 12),
      notes: clampString(trip.notes, 1000),
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      const { id: _id, ownerId: _owner, ...updatable } = payload;
      void _id;
      void _owner;
      await updateDoc(ref, updatable);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteTripFromCloud(user: User, tripId: string): Promise<void> {
  const id = sanitizeId(tripId);
  const path = `users/${user.uid}/trips/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'trips', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveItineraryItemToCloud(
  user: User,
  item: ItineraryItem
): Promise<void> {
  const id = sanitizeId(item.id);
  const path = `users/${user.uid}/itineraryItems/${id}`;
  try {
    const ref = doc(db, 'users', user.uid, 'itineraryItems', id);
    const snap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      id,
      ownerId: user.uid,
      tripId: sanitizeId(item.tripId),
      title: clampString(item.title, 140, 'Activity'),
      itemType: item.itemType,
      dayNumber: Math.max(1, Math.min(60, Math.round(item.dayNumber || 1))),
      sortOrder: Math.max(0, Math.min(500, Math.round(item.sortOrder || 0))),
      startTime: clampString(item.startTime, 20, '09:00'),
      notes: clampString(item.notes, 600),
      updatedAt: serverTimestamp(),
    };
    if (item.placeId) payload.placeId = clampString(item.placeId, 100);
    if (typeof item.latitude === 'number' && Number.isFinite(item.latitude)) {
      payload.latitude = item.latitude;
    }
    if (typeof item.longitude === 'number' && Number.isFinite(item.longitude)) {
      payload.longitude = item.longitude;
    }
    if (item.source) payload.source = item.source;
    if (typeof item.visited === 'boolean') payload.visited = item.visited;

    if (!snap.exists()) {
      await setDoc(ref, payload);
    } else {
      const { id: _id, ownerId: _owner, tripId: _tripId, ...updatable } = payload;
      void _id;
      void _owner;
      void _tripId;
      await updateDoc(ref, updatable);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteItineraryItemFromCloud(
  user: User,
  itemId: string
): Promise<void> {
  const id = sanitizeId(itemId);
  const path = `users/${user.uid}/itineraryItems/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'itineraryItems', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveExpenseToCloud(user: User, expense: Expense): Promise<void> {
  const id = sanitizeId(expense.id);
  const path = `users/${user.uid}/expenses/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      ownerId: user.uid,
      tripId: sanitizeId(expense.tripId),
      title: clampString(expense.title, 140, 'Expense'),
      category: expense.category,
      amountOriginal: Math.max(0, Math.min(100000000, Number(expense.amountOriginal) || 0)),
      currencyOriginal: sanitizeCurrency(expense.currencyOriginal),
      amountConverted: Math.max(0, Math.min(100000000, Number(expense.amountConverted) || 0)),
      currencyBase: sanitizeCurrency(expense.currencyBase),
      fxRateUsed: Math.max(0, Number(expense.fxRateUsed) || 1),
      fxTimestamp: clampString(expense.fxTimestamp, 80, 'Cached'),
      date: sanitizeIsoDate(expense.date, new Date().toISOString().slice(0, 10)),
      updatedAt: serverTimestamp(),
    };
    if (expense.notes) payload.notes = clampString(expense.notes, 400);
    await setDoc(doc(db, 'users', user.uid, 'expenses', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteExpenseFromCloud(user: User, expenseId: string): Promise<void> {
  const id = sanitizeId(expenseId);
  const path = `users/${user.uid}/expenses/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'expenses', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

const VALID_JOURNAL_MOODS: JournalMood[] = [
  'Inspired',
  'Relaxed',
  'Adventurous',
  'Grateful',
  'Reflective',
];

export async function saveJournalEntryToCloud(
  user: User,
  entry: JournalEntry
): Promise<void> {
  const id = sanitizeId(entry.id);
  const path = `users/${user.uid}/journalEntries/${id}`;
  try {
    const ref = doc(db, 'users', user.uid, 'journalEntries', id);
    const snap = await getDoc(ref);

    const isResearch = Boolean(entry.isResearchNote);
    if (isResearch) {
      const env = entry.encryptedResearchPayload;
      if (
        !entry.researchEncrypted ||
        !env ||
        !env.saltBase64 ||
        !env.ivBase64 ||
        !env.ciphertextBase64
      ) {
        throw new Error(
          'Research Mode entries must be encrypted with AES-GCM before syncing to Firestore.'
        );
      }
    }

    const payload: Record<string, unknown> = {
      id,
      ownerId: user.uid,
      tripId: sanitizeId(entry.tripId),
      title: isResearch
        ? ENCRYPTED_RESEARCH_TITLE_PLACEHOLDER
        : clampString(entry.title, 140, 'Travel Note'),
      body: isResearch
        ? ENCRYPTED_RESEARCH_BODY_PLACEHOLDER
        : clampString(entry.body, 5000, '...'),
      entryDate: sanitizeIsoDate(entry.entryDate, new Date().toISOString().slice(0, 10)),
      photoCount: Math.max(
        0,
        Math.min(6, Math.round(entry.photos?.length ?? entry.photoCount ?? 0))
      ),
      updatedAt: serverTimestamp(),
    };

    if (isResearch && entry.encryptedResearchPayload) {
      payload.isResearchNote = true;
      payload.researchEncrypted = true;
      payload.saltBase64 = clampString(entry.encryptedResearchPayload.saltBase64, 64);
      payload.ivBase64 = clampString(entry.encryptedResearchPayload.ivBase64, 64);
      payload.ciphertextBase64 = clampString(entry.encryptedResearchPayload.ciphertextBase64, 16000);
    } else {
      if (entry.locationNote && entry.locationNote.trim().length > 0) {
        payload.locationNote = clampString(entry.locationNote, 160);
      }
      if (entry.mood && VALID_JOURNAL_MOODS.includes(entry.mood)) {
        payload.mood = entry.mood;
      }
    }

    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      const { id: _id, ownerId: _owner, tripId: _tripId, ...updatable } = payload;
      void _id;
      void _owner;
      void _tripId;
      await updateDoc(ref, updatable);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteJournalEntryFromCloud(
  user: User,
  entryId: string
): Promise<void> {
  const id = sanitizeId(entryId);
  const path = `users/${user.uid}/journalEntries/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'journalEntries', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveTimeCapsuleToCloud(
  user: User,
  capsule: TimeCapsule
): Promise<void> {
  const id = sanitizeId(capsule.id);
  const path = `users/${user.uid}/timeCapsules/${id}`;
  try {
    const ref = doc(db, 'users', user.uid, 'timeCapsules', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      // Time capsules are immutable once sealed in Firestore (allow update: if false)
      return;
    }
    await setDoc(ref, {
      id,
      ownerId: user.uid,
      tripId: sanitizeId(capsule.tripId),
      title: clampString(capsule.title, 120, 'Letter to My Future Self'),
      unlockDate: sanitizeIsoDate(capsule.unlockDate, new Date().toISOString().slice(0, 10)),
      saltBase64: clampString(capsule.saltBase64, 64),
      ivBase64: clampString(capsule.ivBase64, 64),
      ciphertextBase64: clampString(capsule.ciphertextBase64, 12000),
      encrypted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteTimeCapsuleFromCloud(
  user: User,
  capsuleId: string
): Promise<void> {
  const id = sanitizeId(capsuleId);
  const path = `users/${user.uid}/timeCapsules/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'timeCapsules', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function savePreDepartureTaskToCloud(
  user: User,
  task: PreDepartureTask
): Promise<void> {
  const id = sanitizeId(task.id);
  const path = `users/${user.uid}/preDepartureTasks/${id}`;
  try {
    const ref = doc(db, 'users', user.uid, 'preDepartureTasks', id);
    const snap = await getDoc(ref);
    const basePayload = {
      id,
      ownerId: user.uid,
      tripId: sanitizeId(task.tripId),
      title: clampString(task.title, 140, 'Pre-departure check'),
      completed: Boolean(task.completed),
      isDefault: Boolean(task.isDefault),
      sortOrder: Math.max(0, Math.min(500, Math.round(task.sortOrder || 0))),
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: basePayload.title,
        completed: basePayload.completed,
        sortOrder: basePayload.sortOrder,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePreDepartureTaskFromCloud(
  user: User,
  taskId: string
): Promise<void> {
  const id = sanitizeId(taskId);
  const path = `users/${user.uid}/preDepartureTasks/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'preDepartureTasks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCurrencyAlertToCloud(
  user: User,
  alert: CurrencyRateAlert
): Promise<void> {
  const id = sanitizeId(alert.id);
  const path = `users/${user.uid}/currencyAlerts/${id}`;
  const fromCurrency = String(alert.fromCurrency || 'USD').trim().toUpperCase().slice(0, 3);
  const toCurrency = String(alert.toCurrency || 'EUR').trim().toUpperCase().slice(0, 3);
  if (!/^[A-Z]{3}$/.test(fromCurrency) || !/^[A-Z]{3}$/.test(toCurrency) || fromCurrency === toCurrency) {
    return;
  }
  const safeTarget = Number.isFinite(alert.targetRate)
    ? Math.max(0.000001, Math.min(100000000, Number(alert.targetRate)))
    : 1;
  try {
    const ref = doc(db, 'users', user.uid, 'currencyAlerts', id);
    const snap = await getDoc(ref);
    const basePayload = {
      id,
      ownerId: user.uid,
      fromCurrency,
      toCurrency,
      targetRate: safeTarget,
      active: Boolean(alert.active),
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fromCurrency: basePayload.fromCurrency,
        toCurrency: basePayload.toCurrency,
        targetRate: basePayload.targetRate,
        active: basePayload.active,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCurrencyAlertFromCloud(
  user: User,
  alertId: string
): Promise<void> {
  const id = sanitizeId(alertId);
  const path = `users/${user.uid}/currencyAlerts/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'currencyAlerts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Persists a strictly GPS-free Safety Check-In record (timestamp + destination label only).
 */
export async function saveSafetyCheckInToCloud(
  user: User,
  record: SafetyCheckInRecord
): Promise<void> {
  const id = sanitizeId(record.id);
  const path = `users/${user.uid}/safetyCheckIns/${id}`;
  const destinationLabel = clampString(
    sanitizeCheckInDestinationLabel(record.destinationLabel),
    120,
    'Safe Check-In'
  );
  const parsedCheckedIn = new Date(record.checkedInAt);
  const checkedInTimestamp = Number.isNaN(parsedCheckedIn.getTime())
    ? serverTimestamp()
    : Timestamp.fromDate(parsedCheckedIn);

  try {
    await setDoc(doc(db, 'users', user.uid, 'safetyCheckIns', id), {
      id,
      ownerId: user.uid,
      destinationLabel,
      checkedInAt: checkedInTimestamp,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteSafetyCheckInFromCloud(
  user: User,
  checkInId: string
): Promise<void> {
  const id = sanitizeId(checkInId);
  const path = `users/${user.uid}/safetyCheckIns/${id}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'safetyCheckIns', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createAppointmentRequestInCloud(
  user: User,
  req: AppointmentRequest
): Promise<void> {
  const id = sanitizeId(req.id);
  const path = `appointmentRequests/${id}`;
  try {
    await setDoc(doc(db, 'appointmentRequests', id), {
      id,
      ownerId: user.uid,
      providerId: sanitizeId(req.providerId),
      providerName: clampString(req.providerName, 160, 'Verified Provider'),
      requesterName: clampString(req.requesterName, 100, 'Patient'),
      contactPhone: clampString(req.contactPhone, 40, '000-000'),
      preferredDate: sanitizeIsoDate(req.preferredDate, new Date().toISOString().slice(0, 10)),
      preferredTime: req.preferredTime,
      visitType: req.visitType,
      status: 'Requested',
      // Permanent Rule #4: Strictly $0.00 VOYEXA fee
      feeUsd: 0,
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function cancelAppointmentRequestInCloud(
  user: User,
  requestId: string,
  isLegacyPrivateDoc = false
): Promise<void> {
  const id = sanitizeId(requestId);
  const path = isLegacyPrivateDoc
    ? `users/${user.uid}/appointmentRequests/${id}`
    : `appointmentRequests/${id}`;
  const targetRef = isLegacyPrivateDoc
    ? doc(db, 'users', user.uid, 'appointmentRequests', id)
    : doc(db, 'appointmentRequests', id);
  try {
    await updateDoc(targetRef, {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminUpdateAppointmentStatusInCloud(
  request: AppointmentRequest,
  nextStatus: AppointmentRequest['status'],
  statusNote?: string
): Promise<void> {
  const id = sanitizeId(request.id);
  const useLegacy = Boolean(request.isLegacyPrivateDoc && request.ownerId);
  const path = useLegacy
    ? `users/${sanitizeId(request.ownerId!)}/appointmentRequests/${id}`
    : `appointmentRequests/${id}`;
  const targetRef = useLegacy
    ? doc(db, 'users', sanitizeId(request.ownerId!), 'appointmentRequests', id)
    : doc(db, 'appointmentRequests', id);

  try {
    const payload: Record<string, unknown> = {
      status: nextStatus,
      reviewedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    };
    if (statusNote !== undefined && statusNote.trim().length > 0) {
      payload.statusNote = clampString(statusNote, 300);
    }
    await updateDoc(targetRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ============================================================================
// SHARED COMMUNITY POSTS & COMMENTS (FREE TRAVELLER NETWORK)
// ============================================================================

export async function createCommunityPostInCloud(
  user: User,
  post: CommunityPost
): Promise<void> {
  const id = sanitizeId(post.id);
  const path = `communityPosts/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      authorId: user.uid,
      authorName: clampString(post.authorName, 80, 'Traveller'),
      authorHandle: sanitizeUsername(post.authorHandle),
      authorLocation: clampString(post.authorLocation, 100),
      caption: clampString(post.caption, 1200, 'Travel update'),
      destinationId: clampString(post.destinationId, 64, 'kyoto'),
      isHiddenGem: Boolean(post.isHiddenGem),
      likes: 0,
      reported: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (post.placeId) payload.placeId = clampString(post.placeId, 100);
    await setDoc(doc(db, 'communityPosts', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleLikePostInCloud(
  postId: string,
  delta: 1 | -1
): Promise<void> {
  const id = sanitizeId(postId);
  const path = `communityPosts/${id}`;
  try {
    await updateDoc(doc(db, 'communityPosts', id), {
      likes: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function reportCommunityPostInCloud(postId: string): Promise<void> {
  const id = sanitizeId(postId);
  const path = `communityPosts/${id}`;
  try {
    await updateDoc(doc(db, 'communityPosts', id), {
      reported: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function dismissCommunityPostReportInCloud(postId: string): Promise<void> {
  const id = sanitizeId(postId);
  const path = `communityPosts/${id}`;
  try {
    await updateDoc(doc(db, 'communityPosts', id), {
      reported: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCommunityPostInCloud(postId: string): Promise<void> {
  const id = sanitizeId(postId);
  const path = `communityPosts/${id}`;
  try {
    await deleteDoc(doc(db, 'communityPosts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createPostCommentInCloud(
  user: User,
  postId: string,
  comment: PostComment
): Promise<void> {
  const safePostId = sanitizeId(postId);
  const id = sanitizeId(comment.id);
  const path = `communityPosts/${safePostId}/comments/${id}`;
  try {
    await setDoc(doc(db, 'communityPosts', safePostId, 'comments', id), {
      id,
      postId: safePostId,
      authorId: user.uid,
      authorName: clampString(comment.authorName, 80, 'Traveller'),
      authorHandle: sanitizeUsername(comment.authorHandle),
      text: clampString(comment.text, 600, '...'),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deletePostCommentInCloud(
  postId: string,
  commentId: string
): Promise<void> {
  const safePostId = sanitizeId(postId);
  const id = sanitizeId(commentId);
  const path = `communityPosts/${safePostId}/comments/${id}`;
  try {
    await deleteDoc(doc(db, 'communityPosts', safePostId, 'comments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// GOOGLE PLAY STORE RATINGS -> COMMUNITY SYNC (FREE · $0.00)
// ============================================================================

export async function createPlayStoreRatingInCloud(
  user: User,
  rating: PlayStoreRating
): Promise<void> {
  const id = sanitizeId(rating.id);
  const path = `playStoreRatings/${id}`;
  const isAdmin = isBootstrapAdminUser(user.email, user.emailVerified);
  const safeSource: PlayStoreVerificationSource =
    rating.verificationSource === 'Verified Google Play API' && !isAdmin
      ? 'Play Store Community Share'
      : rating.verificationSource;
  const safeHandleRaw = clampString(rating.authorHandle, 40, '@traveller');
  const safeHandle = safeHandleRaw.length >= 2 ? safeHandleRaw : '@traveller';
  const safeCommentRaw = clampString(rating.comment, 800, 'Great travel experience with VOYEXA.');
  const safeComment = safeCommentRaw.length >= 5 ? safeCommentRaw : `${safeCommentRaw}.....`.slice(0, 5);

  try {
    await setDoc(doc(db, 'playStoreRatings', id), {
      id,
      authorId: user.uid,
      authorName: clampString(rating.authorName, 80, 'VOYEXA Traveller'),
      authorHandle: safeHandle,
      starRating: Math.max(1, Math.min(5, Math.round(rating.starRating))),
      title: clampString(rating.title, 100, 'VOYEXA Play Store Review'),
      comment: safeComment,
      appVersion: clampString(rating.appVersion, 24, '2.6.1'),
      deviceLabel: clampString(rating.deviceLabel, 60, 'Android Device'),
      playStoreReviewId: clampString(rating.playStoreReviewId, 120, `gp-${id}`),
      verificationSource: safeSource,
      helpfulCount: 0,
      sharedToFeed: Boolean(rating.sharedToFeed),
      reported: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleHelpfulPlayStoreRatingInCloud(
  ratingId: string,
  delta: 1 | -1
): Promise<void> {
  const id = sanitizeId(ratingId);
  const path = `playStoreRatings/${id}`;
  try {
    await updateDoc(doc(db, 'playStoreRatings', id), {
      helpfulCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function markPlayStoreRatingSharedToFeedInCloud(
  ratingId: string
): Promise<void> {
  const id = sanitizeId(ratingId);
  const path = `playStoreRatings/${id}`;
  try {
    await updateDoc(doc(db, 'playStoreRatings', id), {
      sharedToFeed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function reportPlayStoreRatingInCloud(ratingId: string): Promise<void> {
  const id = sanitizeId(ratingId);
  const path = `playStoreRatings/${id}`;
  try {
    await updateDoc(doc(db, 'playStoreRatings', id), {
      reported: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePlayStoreRatingInCloud(ratingId: string): Promise<void> {
  const id = sanitizeId(ratingId);
  const path = `playStoreRatings/${id}`;
  try {
    await deleteDoc(doc(db, 'playStoreRatings', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// BUSINESS LISTINGS (STRICTLY PENDING REVIEW ON SUBMIT; ADMIN PUBLISHES)
// ============================================================================

export async function createBusinessListingInCloud(
  user: User,
  place: Place
): Promise<void> {
  const id = sanitizeId(place.id);
  const path = `businessListings/${id}`;
  try {
    await setDoc(doc(db, 'businessListings', id), {
      id,
      ownerId: user.uid,
      destinationId: clampString(place.destinationId, 64, 'kyoto'),
      name: clampString(place.name, 120, 'Business Listing'),
      category: place.category,
      description: clampString(place.description, 1000, 'Local service'),
      address: clampString(place.address, 200),
      latitude: Number.isFinite(place.latitude) ? place.latitude : 35.0116,
      longitude: Number.isFinite(place.longitude) ? place.longitude : 135.7681,
      website: clampString(place.website, 300),
      openingHours: clampString(place.openingHours, 100, 'By schedule'),
      // Enforced server-side by firestore.rules: cannot self-verify or self-publish
      infoSource: 'Partner-provided',
      listingStatus: 'Pending review',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function reviewBusinessListingInCloud(
  listingId: string,
  status: 'Published' | 'Rejected',
  reviewNote?: string
): Promise<void> {
  const id = sanitizeId(listingId);
  const path = `businessListings/${id}`;
  try {
    const payload: Record<string, unknown> = {
      listingStatus: status,
      updatedAt: serverTimestamp(),
    };
    if (reviewNote !== undefined) {
      payload.reviewNote = clampString(reviewNote, 400);
    }
    await updateDoc(doc(db, 'businessListings', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateBusinessListingDetailsInCloud(
  listingId: string,
  updates: { name: string; openingHours: string; description: string }
): Promise<void> {
  const id = sanitizeId(listingId);
  const path = `businessListings/${id}`;
  try {
    await updateDoc(doc(db, 'businessListings', id), {
      name: clampString(updates.name, 120, 'Business Listing'),
      openingHours: clampString(updates.openingHours, 100, 'By schedule'),
      description: clampString(updates.description, 1000, 'Local service'),
      listingStatus: 'Pending review',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ============================================================================
// HEALTHCARE PROVIDERS (ADMIN ONLY WRITE) & IMMUTABLE AUDIT LOG
// ============================================================================

export async function saveHealthcareProviderInCloud(
  provider: HealthcareProvider
): Promise<void> {
  const id = sanitizeId(provider.id);
  const path = `healthcareProviders/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      name: clampString(provider.name, 160, 'Provider'),
      providerType: provider.providerType,
      destinationId: clampString(provider.destinationId, 64, 'kyoto'),
      address: clampString(provider.address, 200),
      phone: clampString(provider.phone, 80),
      website: clampString(provider.website, 300),
      specialties: (provider.specialties || []).slice(0, 20),
      latitude: Number.isFinite(provider.latitude) ? provider.latitude : 0,
      longitude: Number.isFinite(provider.longitude) ? provider.longitude : 0,
      verificationStatus: provider.verificationStatus,
      acceptsRequests: Boolean(provider.acceptsRequests),
      isSandboxEntry: Boolean(provider.isSandboxEntry),
      updatedAt: serverTimestamp(),
    };
    if (provider.verificationAuthority) {
      payload.verificationAuthority = clampString(provider.verificationAuthority, 160);
    }
    if (provider.verificationNotes) {
      payload.verificationNotes = clampString(provider.verificationNotes, 500);
    }
    if (provider.verifiedAt) {
      payload.verifiedAt = clampString(provider.verifiedAt, 40);
    }
    await setDoc(doc(db, 'healthcareProviders', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteHealthcareProviderInCloud(
  providerId: string
): Promise<void> {
  const id = sanitizeId(providerId);
  const path = `healthcareProviders/${id}`;
  try {
    await deleteDoc(doc(db, 'healthcareProviders', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function appendAuditEntryToCloud(
  user: User,
  entry: ModerationAuditEntry
): Promise<void> {
  const id = sanitizeId(entry.id);
  const path = `moderationAudit/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      actorUid: user.uid,
      category: entry.category,
      action: clampString(entry.action, 140, 'Event'),
      targetLabel: clampString(entry.targetLabel, 160, 'Target'),
      createdAt: serverTimestamp(),
    };
    if (entry.notes) {
      payload.notes = clampString(entry.notes, 500);
    }
    await setDoc(doc(db, 'moderationAudit', id), payload);
  } catch (err) {
    // Non-admin users can only write child_safety entries; ignore permission errors gracefully for non-admin local actions
    if (entry.category === 'child_safety' || isBootstrapAdminUser(user.email, user.emailVerified)) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
}

// ============================================================================
// ENCRYPTED MESSAGING ROOMS & MESSAGES (DOUBLE-LAYER CHILD SAFETY)
// ============================================================================

export async function createMessageRoomInCloud(
  user: User,
  room: MessageRoom,
  containsMinor: boolean,
  containsAdult: boolean
): Promise<void> {
  if (containsMinor && containsAdult) {
    throw new Error('Adult-to-minor messaging rooms are permanently prohibited under VOYEXA child-safety policy.');
  }
  const id = sanitizeId(room.id);
  const path = `messageRooms/${id}`;
  const participantUids = Array.from(new Set([user.uid, ...room.participantIds.map(sanitizeId)])).slice(0, 20);
  const participantNames = room.participantNames.map((n) => clampString(n, 80, 'Traveller')).slice(0, 20);
  try {
    const payload: Record<string, unknown> = {
      id,
      name: clampString(room.name, 100, 'Encrypted Trip Room'),
      roomType: room.roomType,
      creatorUid: user.uid,
      participantUids,
      participantNames,
      containsMinor: Boolean(containsMinor),
      containsAdult: Boolean(containsAdult),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (room.tripId) payload.tripId = sanitizeId(room.tripId);
    await setDoc(doc(db, 'messageRooms', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function sendEncryptedMessageToCloud(
  user: User,
  roomId: string,
  participantUids: string[],
  msg: EncryptedMessage
): Promise<void> {
  const safeRoomId = sanitizeId(roomId);
  const id = sanitizeId(msg.id);
  const path = `messageRooms/${safeRoomId}/messages/${id}`;
  try {
    await setDoc(doc(db, 'messageRooms', safeRoomId, 'messages', id), {
      id,
      roomId: safeRoomId,
      senderId: user.uid,
      senderName: clampString(msg.senderName, 80, 'Traveller'),
      participantUids: participantUids.slice(0, 20),
      ciphertextBase64: clampString(msg.ciphertextBase64, 8000, ''),
      ivBase64: clampString(msg.ivBase64, 64, ''),
      saltBase64: clampString(msg.saltBase64, 64, ''),
      encrypted: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ============================================================================
// STAGE 3B: SHARED GROUP TRIPS & REAL-TIME ITINERARY / EXPENSE CO-EDITING
// ============================================================================

export interface JoinSharedTripResult {
  ok: boolean;
  tripId?: string;
  tripName?: string;
  blockedByChildSafety?: boolean;
  error?: string;
}

export async function convertTripToSharedInCloud(
  user: User,
  profile: UserProfile,
  trip: Trip,
  existingItems: ItineraryItem[],
  existingExpenses: Expense[]
): Promise<Trip> {
  const tripId = sanitizeId(trip.id);
  const inviteCode = generateTripInviteCode();
  const age = calculateAge(profile.dob);
  const isMinor = age !== null && age < 18;
  const ownerName = clampString(profile.displayName || user.displayName, 80, 'VOYEXA Traveller');
  const memberUids = [user.uid];
  const memberNames = [ownerName];

  // Ensure publicProfiles/{uid} exists and matches current age cohort so Firestore rules verify cleanly
  const pubRef = doc(db, 'publicProfiles', user.uid);
  const pubSnap = await getDoc(pubRef);
  if (!pubSnap.exists()) {
    await setDoc(pubRef, {
      uid: user.uid,
      displayName: ownerName,
      username: sanitizeUsername(profile.username || `@${user.uid.slice(0, 8)}`),
      bio: clampString(profile.bio, 300),
      roleLabel: profile.activeMode === 'business_provider' ? 'Service Provider' : 'Traveller',
      isMinor,
      isPublic: !isMinor && profile.profileVisibility === 'Public',
      updatedAt: serverTimestamp(),
    });
  } else if (Boolean(pubSnap.data().isMinor) !== isMinor) {
    await updateDoc(pubRef, {
      isMinor,
      isPublic: !isMinor && profile.profileVisibility === 'Public',
      updatedAt: serverTimestamp(),
    });
  }

  const sharedTripPayload = {
    id: tripId,
    ownerId: user.uid,
    ownerName,
    name: clampString(trip.name, 120, 'Shared Group Trip'),
    startingLocation: clampString(trip.startingLocation, 120),
    destinationId: clampString(trip.destinationId, 64, 'kyoto'),
    departureDate: sanitizeIsoDate(trip.departureDate, '2026-12-01'),
    returnDate: sanitizeIsoDate(trip.returnDate, '2026-12-05'),
    travellers: Math.max(1, Math.min(50, Math.round(trip.travellers || 2))),
    purpose: trip.purpose,
    budgetTier: trip.budgetTier,
    budgetLimit: Math.max(0, Math.min(100000000, Number(trip.budgetLimit) || 0)),
    currency: sanitizeCurrency(trip.currency),
    interests: (trip.interests || []).slice(0, 12),
    notes: clampString(trip.notes, 1000),
    memberUids,
    memberNames,
    inviteCode,
    inviteEnabled: true,
    containsMinor: isMinor,
    containsAdult: !isMinor,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'sharedTrips', tripId), sharedTripPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `sharedTrips/${tripId}`);
  }

  try {
    await setDoc(doc(db, 'tripInvites', inviteCode), {
      inviteCode,
      tripId,
      tripName: sharedTripPayload.name,
      destinationId: sharedTripPayload.destinationId,
      ownerId: user.uid,
      ownerName,
      containsMinor: isMinor,
      containsAdult: !isMinor,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `tripInvites/${inviteCode}`);
  }

  // Copy existing stops & expenses into the shared trip subcollections
  const batch = writeBatch(db);
  for (const item of existingItems) {
    const itemId = sanitizeId(item.id);
    const payload: Record<string, unknown> = {
      id: itemId,
      tripId,
      addedByUid: user.uid,
      addedByName: ownerName,
      memberUids,
      title: clampString(item.title, 140, 'Activity'),
      itemType: item.itemType,
      dayNumber: Math.max(1, Math.min(60, Math.round(item.dayNumber || 1))),
      sortOrder: Math.max(0, Math.min(500, Math.round(item.sortOrder || 0))),
      startTime: clampString(item.startTime, 20, '09:00'),
      notes: clampString(item.notes, 600),
      updatedAt: serverTimestamp(),
    };
    if (item.placeId) payload.placeId = clampString(item.placeId, 100);
    if (typeof item.latitude === 'number' && Number.isFinite(item.latitude)) {
      payload.latitude = item.latitude;
    }
    if (typeof item.longitude === 'number' && Number.isFinite(item.longitude)) {
      payload.longitude = item.longitude;
    }
    if (item.source) payload.source = item.source;
    batch.set(doc(db, 'sharedTrips', tripId, 'itineraryItems', itemId), payload);
  }

  for (const exp of existingExpenses) {
    const expId = sanitizeId(exp.id);
    const payload: Record<string, unknown> = {
      id: expId,
      tripId,
      paidByUid: user.uid,
      paidByName: ownerName,
      memberUids,
      title: clampString(exp.title, 140, 'Expense'),
      category: exp.category,
      amountOriginal: Math.max(0, Math.min(100000000, Number(exp.amountOriginal) || 0)),
      currencyOriginal: sanitizeCurrency(exp.currencyOriginal),
      amountConverted: Math.max(0, Math.min(100000000, Number(exp.amountConverted) || 0)),
      currencyBase: sanitizeCurrency(exp.currencyBase),
      fxRateUsed: Math.max(0, Number(exp.fxRateUsed) || 1),
      fxTimestamp: clampString(exp.fxTimestamp, 80, 'Cached'),
      date: sanitizeIsoDate(exp.date, new Date().toISOString().slice(0, 10)),
      updatedAt: serverTimestamp(),
    };
    if (exp.notes) payload.notes = clampString(exp.notes, 400);
    batch.set(doc(db, 'sharedTrips', tripId, 'expenses', expId), payload);
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sharedTrips/${tripId}/batch`);
  }

  // Clean up private duplicate if it existed in users/{uid}/trips
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'trips', tripId));
    for (const item of existingItems) {
      await deleteDoc(doc(db, 'users', user.uid, 'itineraryItems', sanitizeId(item.id)));
    }
    for (const exp of existingExpenses) {
      await deleteDoc(doc(db, 'users', user.uid, 'expenses', sanitizeId(exp.id)));
    }
  } catch {
    // Non-fatal if private copy was local-only
  }

  return {
    ...trip,
    id: tripId,
    isShared: true,
    ownerId: user.uid,
    ownerName,
    memberUids,
    memberNames,
    inviteCode,
    inviteEnabled: true,
    containsMinor: isMinor,
    containsAdult: !isMinor,
  };
}

export async function joinSharedTripByInviteCode(
  user: User,
  profile: UserProfile,
  rawCode: string
): Promise<JoinSharedTripResult> {
  const code = normalizeTripInviteCode(rawCode);
  if (!isValidTripInviteCodeFormat(code)) {
    return { ok: false, error: 'Enter a valid invite code (e.g. VYX-7K4M-9P2Q).' };
  }

  const age = calculateAge(profile.dob);
  const userIsMinor = age !== null && age < 18;
  const displayName = clampString(profile.displayName || user.displayName, 80, 'VOYEXA Traveller');

  // Ensure publicProfiles/{uid} exists and matches current age cohort so Firestore rules verify cleanly
  const pubRef = doc(db, 'publicProfiles', user.uid);
  const pubSnap = await getDoc(pubRef);
  if (!pubSnap.exists()) {
    await setDoc(pubRef, {
      uid: user.uid,
      displayName,
      username: sanitizeUsername(profile.username || `@${user.uid.slice(0, 8)}`),
      bio: clampString(profile.bio, 300),
      roleLabel: profile.activeMode === 'business_provider' ? 'Service Provider' : 'Traveller',
      isMinor: userIsMinor,
      isPublic: !userIsMinor && profile.profileVisibility === 'Public',
      updatedAt: serverTimestamp(),
    });
  } else if (Boolean(pubSnap.data().isMinor) !== userIsMinor) {
    await updateDoc(pubRef, {
      isMinor: userIsMinor,
      isPublic: !userIsMinor && profile.profileVisibility === 'Public',
      updatedAt: serverTimestamp(),
    });
  }

  let inviteSnap;
  try {
    inviteSnap = await getDoc(doc(db, 'tripInvites', code));
  } catch {
    return { ok: false, error: 'Invite code not found or has been disabled by the trip owner.' };
  }

  if (!inviteSnap.exists()) {
    return { ok: false, error: 'Invite code not found. Double-check the code with your group.' };
  }

  const invite = inviteSnap.data();
  if (!invite.active) {
    return { ok: false, error: 'This invite code has been locked or rotated by the trip owner.' };
  }

  const inviteIsMinor = Boolean(invite.containsMinor);
  if (inviteIsMinor !== userIsMinor) {
    return {
      ok: false,
      blockedByChildSafety: true,
      tripName: String(invite.tripName || 'Shared Group Trip'),
      error:
        'Blocked by VOYEXA Child-Safety Policy (Rule #7): Adult (18+) and minor (<18) accounts cannot co-edit the same shared group trip.',
    };
  }

  const tripId = sanitizeId(String(invite.tripId || ''));
  const tripName = String(invite.tripName || 'Shared Group Trip');

  // Read sharedTrip only if already a member; otherwise execute invite-code join update directly
  try {
    const existingTripSnap = await getDoc(doc(db, 'sharedTrips', tripId)).catch(() => null);
    if (existingTripSnap?.exists()) {
      const existingUids: string[] = Array.isArray(existingTripSnap.data().memberUids)
        ? existingTripSnap.data().memberUids.map(String)
        : [];
      if (existingUids.includes(user.uid)) {
        return { ok: true, tripId, tripName };
      }
    }
  } catch {
    // Non-members cannot read sharedTrips/{tripId} before joining — proceed cleanly
  }

  // Tag joining display name with a short UID suffix so arrayUnion(memberNames)
  // always increases memberNames.size() in lockstep with memberUids.size(), even if two accounts share a name.
  const handle = sanitizeUsername(profile.username || `@${user.uid.slice(0, 6)}`);
  const uniqueMemberLabel = clampString(
    `${displayName} (${handle} · #${user.uid.slice(0, 4)})`,
    80,
    `${displayName} #${user.uid.slice(0, 4)}`
  );

  // Use native Firestore arrayUnion so non-members NEVER need read access before joining
  try {
    await updateDoc(doc(db, 'sharedTrips', tripId), {
      memberUids: arrayUnion(user.uid),
      memberNames: arrayUnion(uniqueMemberLabel),
      lastJoinedInviteCode: code,
      updatedAt: serverTimestamp(),
    });
    return { ok: true, tripId, tripName };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sharedTrips/${tripId}`);
  }
}

export async function syncSharedTripSubcollectionMembers(
  tripId: string,
  ownerUid: string,
  memberUids: string[]
): Promise<void> {
  const safeTripId = sanitizeId(tripId);
  const safeMembers = memberUids.slice(0, 20);
  try {
    // Filter by ownerUid in memberUids so non-admin trip owners satisfy allow list rules cleanly
    const [itemsSnap, expensesSnap, proposedSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'sharedTrips', safeTripId, 'itineraryItems'),
          where('memberUids', 'array-contains', ownerUid)
        )
      ),
      getDocs(
        query(
          collection(db, 'sharedTrips', safeTripId, 'expenses'),
          where('memberUids', 'array-contains', ownerUid)
        )
      ),
      getDocs(
        query(
          collection(db, 'sharedTrips', safeTripId, 'proposedStops'),
          where('memberUids', 'array-contains', ownerUid)
        )
      ),
    ]);
    const batch = writeBatch(db);
    let dirty = 0;

    itemsSnap.docs.forEach((d) => {
      const current: string[] = Array.isArray(d.data().memberUids)
        ? d.data().memberUids.map(String)
        : [];
      const same =
        current.length === safeMembers.length &&
        safeMembers.every((uid) => current.includes(uid));
      if (!same) {
        batch.update(d.ref, { memberUids: safeMembers, updatedAt: serverTimestamp() });
        dirty++;
      }
    });

    expensesSnap.docs.forEach((d) => {
      const current: string[] = Array.isArray(d.data().memberUids)
        ? d.data().memberUids.map(String)
        : [];
      const same =
        current.length === safeMembers.length &&
        safeMembers.every((uid) => current.includes(uid));
      if (!same) {
        batch.update(d.ref, { memberUids: safeMembers, updatedAt: serverTimestamp() });
        dirty++;
      }
    });

    proposedSnap.docs.forEach((d) => {
      const current: string[] = Array.isArray(d.data().memberUids)
        ? d.data().memberUids.map(String)
        : [];
      const same =
        current.length === safeMembers.length &&
        safeMembers.every((uid) => current.includes(uid));
      if (!same) {
        batch.update(d.ref, { memberUids: safeMembers, updatedAt: serverTimestamp() });
        dirty++;
      }
    });

    if (dirty > 0) {
      await batch.commit();
    }
  } catch {
    // Best-effort reconciliation; rules enforce owner/member permissions
  }
}

export async function addCollaboratorToSharedTrip(
  user: User,
  trip: Trip,
  peer: PublicTravellerCard
): Promise<void> {
  const tripId = sanitizeId(trip.id);
  const currentUids = trip.memberUids ?? [user.uid];
  const currentNames = trip.memberNames ?? [trip.ownerName || 'Owner'];

  if (peer.isMinor !== Boolean(trip.containsMinor)) {
    throw new Error(
      'Blocked by VOYEXA Child-Safety Policy: Adult and minor accounts cannot share a group trip.'
    );
  }
  if (currentUids.includes(peer.uid)) return;
  if (currentUids.length >= 20) {
    throw new Error('Shared group trips support up to 20 collaborators.');
  }

  const nextUids = [...currentUids, peer.uid];
  const nextNames = [...currentNames, clampString(`${peer.displayName} (${peer.username})`, 80)];

  try {
    await updateDoc(doc(db, 'sharedTrips', tripId), {
      memberUids: nextUids,
      memberNames: nextNames,
      lastAddedMemberUid: peer.uid,
      updatedAt: serverTimestamp(),
    });
    await syncSharedTripSubcollectionMembers(tripId, user.uid, nextUids);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sharedTrips/${tripId}`);
  }
}

export async function removeCollaboratorFromSharedTrip(
  user: User,
  trip: Trip,
  targetUid: string
): Promise<void> {
  const tripId = sanitizeId(trip.id);
  const currentUids = trip.memberUids ?? [];
  const currentNames = trip.memberNames ?? [];
  const idx = currentUids.indexOf(targetUid);
  if (idx < 0 || targetUid === trip.ownerId) return;

  const nextUids = currentUids.filter((_, i) => i !== idx);
  const nextNames = currentNames.filter((_, i) => i !== idx);

  try {
    await updateDoc(doc(db, 'sharedTrips', tripId), {
      memberUids: nextUids,
      memberNames: nextNames,
      updatedAt: serverTimestamp(),
    });
    await syncSharedTripSubcollectionMembers(tripId, user.uid, nextUids);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sharedTrips/${tripId}`);
  }
}

export async function leaveSharedTripInCloud(user: User, trip: Trip): Promise<void> {
  const tripId = sanitizeId(trip.id);
  const currentUids = trip.memberUids ?? [];
  const currentNames = trip.memberNames ?? [];
  const idx = currentUids.indexOf(user.uid);
  if (idx < 0 || trip.ownerId === user.uid) return;

  const nextUids = currentUids.filter((_, i) => i !== idx);
  const nextNames = currentNames.filter((_, i) => i !== idx);

  try {
    await updateDoc(doc(db, 'sharedTrips', tripId), {
      memberUids: nextUids,
      memberNames: nextNames,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sharedTrips/${tripId}`);
  }
}

export async function toggleSharedTripInviteInCloud(
  trip: Trip,
  enabled: boolean
): Promise<void> {
  const tripId = sanitizeId(trip.id);
  try {
    await updateDoc(doc(db, 'sharedTrips', tripId), {
      inviteEnabled: enabled,
      updatedAt: serverTimestamp(),
    });
    if (trip.inviteCode) {
      await updateDoc(doc(db, 'tripInvites', trip.inviteCode), {
        active: enabled,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sharedTrips/${tripId}`);
  }
}

export async function rotateSharedTripInviteCodeInCloud(
  user: User,
  trip: Trip
): Promise<string> {
  const tripId = sanitizeId(trip.id);
  const newCode = generateTripInviteCode();
  const oldCode = trip.inviteCode;

  try {
    await setDoc(doc(db, 'tripInvites', newCode), {
      inviteCode: newCode,
      tripId,
      tripName: clampString(trip.name, 120, 'Shared Group Trip'),
      destinationId: clampString(trip.destinationId, 64, 'kyoto'),
      ownerId: user.uid,
      ownerName: clampString(trip.ownerName || user.displayName, 80, 'Owner'),
      containsMinor: Boolean(trip.containsMinor),
      containsAdult: Boolean(trip.containsAdult),
      active: Boolean(trip.inviteEnabled ?? true),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'sharedTrips', tripId), {
      inviteCode: newCode,
      updatedAt: serverTimestamp(),
    });

    if (oldCode && oldCode !== newCode) {
      await updateDoc(doc(db, 'tripInvites', oldCode), {
        active: false,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    return newCode;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sharedTrips/${tripId}`);
  }
}

export async function deleteSharedTripInCloud(trip: Trip): Promise<void> {
  const tripId = sanitizeId(trip.id);
  try {
    if (trip.inviteCode) {
      await deleteDoc(doc(db, 'tripInvites', trip.inviteCode)).catch(() => {});
    }
    await deleteDoc(doc(db, 'sharedTrips', tripId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `sharedTrips/${tripId}`);
  }
}

export async function saveSharedItineraryItemToCloud(
  user: User,
  displayName: string,
  trip: Trip,
  item: ItineraryItem,
  isUpdate = false
): Promise<void> {
  const tripId = sanitizeId(trip.id);
  const id = sanitizeId(item.id);
  const path = `sharedTrips/${tripId}/itineraryItems/${id}`;
  const memberUids = (trip.memberUids ?? [user.uid]).slice(0, 20);
  try {
    const ref = doc(db, 'sharedTrips', tripId, 'itineraryItems', id);
    const payload: Record<string, unknown> = {
      id,
      tripId,
      addedByUid: user.uid,
      addedByName: clampString(displayName, 80, 'Traveller'),
      memberUids,
      title: clampString(item.title, 140, 'Activity'),
      itemType: item.itemType,
      dayNumber: Math.max(1, Math.min(60, Math.round(item.dayNumber || 1))),
      sortOrder: Math.max(0, Math.min(500, Math.round(item.sortOrder || 0))),
      startTime: clampString(item.startTime, 20, '09:00'),
      notes: clampString(item.notes, 600),
      updatedAt: serverTimestamp(),
    };
    if (item.placeId) payload.placeId = clampString(item.placeId, 100);
    if (typeof item.latitude === 'number' && Number.isFinite(item.latitude)) {
      payload.latitude = item.latitude;
    }
    if (typeof item.longitude === 'number' && Number.isFinite(item.longitude)) {
      payload.longitude = item.longitude;
    }
    if (item.source) payload.source = item.source;
    if (typeof item.visited === 'boolean') payload.visited = item.visited;

    // Avoid calling getDoc() on non-existent docs (which fails strict resource-based allow get for non-admins)
    if (!isUpdate) {
      await setDoc(ref, payload);
    } else {
      const { id: _id, tripId: _t, addedByUid: _au, addedByName: _an, ...updatable } = payload;
      void _id;
      void _t;
      void _au;
      void _an;
      await updateDoc(ref, updatable);
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteSharedItineraryItemFromCloud(
  tripId: string,
  itemId: string
): Promise<void> {
  const safeTripId = sanitizeId(tripId);
  const id = sanitizeId(itemId);
  const path = `sharedTrips/${safeTripId}/itineraryItems/${id}`;
  try {
    await deleteDoc(doc(db, 'sharedTrips', safeTripId, 'itineraryItems', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveSharedExpenseToCloud(
  user: User,
  displayName: string,
  trip: Trip,
  expense: Expense
): Promise<void> {
  const tripId = sanitizeId(trip.id);
  const id = sanitizeId(expense.id);
  const path = `sharedTrips/${tripId}/expenses/${id}`;
  const memberUids = (trip.memberUids ?? [user.uid]).slice(0, 20);
  try {
    const payload: Record<string, unknown> = {
      id,
      tripId,
      paidByUid: user.uid,
      paidByName: clampString(displayName, 80, 'Traveller'),
      memberUids,
      title: clampString(expense.title, 140, 'Expense'),
      category: expense.category,
      amountOriginal: Math.max(0, Math.min(100000000, Number(expense.amountOriginal) || 0)),
      currencyOriginal: sanitizeCurrency(expense.currencyOriginal),
      amountConverted: Math.max(0, Math.min(100000000, Number(expense.amountConverted) || 0)),
      currencyBase: sanitizeCurrency(expense.currencyBase),
      fxRateUsed: Math.max(0, Number(expense.fxRateUsed) || 1),
      fxTimestamp: clampString(expense.fxTimestamp, 80, 'Cached'),
      date: sanitizeIsoDate(expense.date, new Date().toISOString().slice(0, 10)),
      updatedAt: serverTimestamp(),
    };
    if (expense.notes) payload.notes = clampString(expense.notes, 400);
    await setDoc(doc(db, 'sharedTrips', tripId, 'expenses', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteSharedExpenseFromCloud(
  tripId: string,
  expenseId: string
): Promise<void> {
  const safeTripId = sanitizeId(tripId);
  const id = sanitizeId(expenseId);
  const path = `sharedTrips/${safeTripId}/expenses/${id}`;
  try {
    await deleteDoc(doc(db, 'sharedTrips', safeTripId, 'expenses', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function proposeSharedTripStopInCloud(
  user: User,
  displayName: string,
  trip: Trip,
  input: {
    title: string;
    category: ProposedStopCategory;
    dayNumber: number;
    notes: string;
    placeId?: string;
  }
): Promise<void> {
  const tripId = sanitizeId(trip.id);
  const id = sanitizeId(`pstop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `sharedTrips/${tripId}/proposedStops/${id}`;
  const memberUids = (trip.memberUids ?? [user.uid]).slice(0, 20);
  const validCategories: ProposedStopCategory[] = [
    'Attraction',
    'Meal',
    'Accommodation',
    'Transport',
    'Activity',
    'Hidden Gem',
  ];
  const safeCategory = validCategories.includes(input.category)
    ? input.category
    : 'Attraction';

  try {
    const payload: Record<string, unknown> = {
      id,
      tripId,
      proposedByUid: user.uid,
      proposedByName: clampString(displayName, 80, 'Traveller'),
      memberUids,
      title: clampString(input.title, 140, 'Proposed Stop'),
      category: safeCategory,
      dayNumber: Math.max(1, Math.min(60, Math.round(Number(input.dayNumber) || 1))),
      notes: clampString(input.notes, 500),
      upvoterUids: [user.uid],
      downvoterUids: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'sharedTrips', tripId, 'proposedStops', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function voteSharedTripStopInCloud(
  user: User,
  trip: Trip,
  stop: ProposedStop,
  voteType: 'up' | 'down'
): Promise<void> {
  const tripId = sanitizeId(trip.id);
  const id = sanitizeId(stop.id);
  const path = `sharedTrips/${tripId}/proposedStops/${id}`;

  const currentUp = Array.isArray(stop.upvoterUids) ? stop.upvoterUids.filter(Boolean) : [];
  const currentDown = Array.isArray(stop.downvoterUids) ? stop.downvoterUids.filter(Boolean) : [];

  const wasUp = currentUp.includes(user.uid);
  const wasDown = currentDown.includes(user.uid);

  let nextUp = currentUp.filter((uid) => uid !== user.uid);
  let nextDown = currentDown.filter((uid) => uid !== user.uid);

  if (voteType === 'up' && !wasUp) {
    nextUp = [...nextUp, user.uid].slice(0, 20);
  } else if (voteType === 'down' && !wasDown) {
    nextDown = [...nextDown, user.uid].slice(0, 20);
  }

  try {
    await updateDoc(doc(db, 'sharedTrips', tripId, 'proposedStops', id), {
      upvoterUids: nextUp,
      downvoterUids: nextDown,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSharedTripStopInCloud(
  tripId: string,
  stopId: string
): Promise<void> {
  const safeTripId = sanitizeId(tripId);
  const id = sanitizeId(stopId);
  const path = `sharedTrips/${safeTripId}/proposedStops/${id}`;
  try {
    await deleteDoc(doc(db, 'sharedTrips', safeTripId, 'proposedStops', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// REAL-TIME SUBSCRIPTIONS (ONLY ATTACHED AFTER AUTH READY)
// ============================================================================

export interface CloudSyncCallbacks {
  onTrips: (trips: Trip[]) => void;
  onItineraryItems: (items: ItineraryItem[]) => void;
  onExpenses: (expenses: Expense[]) => void;
  onJournalEntries: (entries: JournalEntry[]) => void;
  onTimeCapsules?: (capsules: TimeCapsule[]) => void;
  onPreDepartureTasks?: (tasks: PreDepartureTask[]) => void;
  onCurrencyAlerts?: (alerts: CurrencyRateAlert[]) => void;
  onSafetyCheckIns?: (records: SafetyCheckInRecord[]) => void;
  onSharedTrips: (trips: Trip[]) => void;
  onSharedItineraryItems: (items: ItineraryItem[]) => void;
  onSharedExpenses: (expenses: Expense[]) => void;
  onSharedProposedStops?: (stops: ProposedStop[]) => void;
  onAppointmentRequests: (reqs: AppointmentRequest[]) => void;
  onAdminAppointmentRequests?: (reqs: AppointmentRequest[]) => void;
  onCommunityPosts: (posts: CommunityPost[]) => void;
  onPlayStoreRatings?: (ratings: PlayStoreRating[]) => void;
  onBusinessListings: (places: Place[]) => void;
  onHealthcareProviders: (providers: HealthcareProvider[]) => void;
  onAuditLog: (entries: ModerationAuditEntry[]) => void;
  onPublicProfiles: (profiles: PublicTravellerCard[]) => void;
  onMessageRooms: (rooms: MessageRoom[]) => void;
}

export function subscribeUserCloudData(
  user: User,
  callbacks: CloudSyncCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];
  const isAdmin = isBootstrapAdminUser(user.email, user.emailVerified);

  // 1. User's Trips
  unsubs.push(
    onSnapshot(
      collection(db, 'users', user.uid, 'trips'),
      (snap) => {
        const trips: Trip[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            startingLocation: String(data.startingLocation || ''),
            destinationId: String(data.destinationId || 'kyoto'),
            departureDate: String(data.departureDate || '2026-12-01'),
            returnDate: String(data.returnDate || '2026-12-05'),
            travellers: Number(data.travellers || 1),
            purpose: data.purpose || 'Leisure',
            budgetTier: data.budgetTier || 'Moderate',
            budgetLimit: Number(data.budgetLimit || 0),
            currency: String(data.currency || 'USD'),
            interests: Array.isArray(data.interests) ? data.interests : [],
            notes: String(data.notes || ''),
            createdAt: timestampToIso(data.createdAt),
          };
        });
        callbacks.onTrips(trips);
      },
      (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/trips`)
    )
  );

  // 2. User's Itinerary Items
  unsubs.push(
    onSnapshot(
      collection(db, 'users', user.uid, 'itineraryItems'),
      (snap) => {
        const items: ItineraryItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            tripId: String(data.tripId || ''),
            placeId: typeof data.placeId === 'string' ? data.placeId : undefined,
            title: String(data.title || ''),
            itemType: data.itemType || 'Attraction',
            dayNumber: Number(data.dayNumber || 1),
            sortOrder: Number(data.sortOrder || 0),
            startTime: String(data.startTime || '09:00'),
            notes: String(data.notes || ''),
            latitude: typeof data.latitude === 'number' ? data.latitude : undefined,
            longitude: typeof data.longitude === 'number' ? data.longitude : undefined,
            source: data.source,
            visited: typeof data.visited === 'boolean' ? data.visited : undefined,
          };
        });
        callbacks.onItineraryItems(items);
      },
      (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/itineraryItems`)
    )
  );

  // 3. User's Expenses
  unsubs.push(
    onSnapshot(
      collection(db, 'users', user.uid, 'expenses'),
      (snap) => {
        const expenses: Expense[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            tripId: String(data.tripId || ''),
            title: String(data.title || ''),
            category: data.category || 'Other',
            amountOriginal: Number(data.amountOriginal || 0),
            currencyOriginal: String(data.currencyOriginal || 'USD'),
            amountConverted: Number(data.amountConverted || 0),
            currencyBase: String(data.currencyBase || 'USD'),
            fxRateUsed: Number(data.fxRateUsed || 1),
            fxTimestamp: String(data.fxTimestamp || ''),
            date: String(data.date || ''),
            notes: typeof data.notes === 'string' ? data.notes : undefined,
          };
        });
        callbacks.onExpenses(expenses);
      },
      (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/expenses`)
    )
  );

  // 3b. User's Private Travel Journal Entries
  unsubs.push(
    onSnapshot(
      collection(db, 'users', user.uid, 'journalEntries'),
      (snap) => {
        const entries: JournalEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            const rawMood = typeof data.mood === 'string' ? (data.mood as JournalMood) : undefined;
            const isResearchNote = data.isResearchNote === true;
            const researchEncrypted = data.researchEncrypted === true;
            const encryptedResearchPayload =
              isResearchNote &&
              researchEncrypted &&
              typeof data.saltBase64 === 'string' &&
              typeof data.ivBase64 === 'string' &&
              typeof data.ciphertextBase64 === 'string'
                ? {
                    saltBase64: data.saltBase64,
                    ivBase64: data.ivBase64,
                    ciphertextBase64: data.ciphertextBase64,
                  }
                : undefined;

            return {
              id: d.id,
              tripId: String(data.tripId || ''),
              ownerId: typeof data.ownerId === 'string' ? data.ownerId : user.uid,
              title: String(data.title || 'Travel Note'),
              body: String(data.body || ''),
              entryDate: String(data.entryDate || new Date().toISOString().slice(0, 10)),
              locationNote:
                typeof data.locationNote === 'string' ? data.locationNote : undefined,
              mood:
                rawMood && VALID_JOURNAL_MOODS.includes(rawMood) ? rawMood : undefined,
              photos: [],
              photoCount: Number(data.photoCount || 0),
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
              pendingCloudSync: false,
              isResearchNote: isResearchNote || undefined,
              researchEncrypted: researchEncrypted || undefined,
              encryptedResearchPayload,
              isLockedResearchNote: Boolean(isResearchNote && encryptedResearchPayload) || undefined,
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onJournalEntries(entries);
      },
      (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/journalEntries`)
    )
  );

  // 3c. User's Private Encrypted Travel Time Capsules (AES-GCM ciphertext only)
  if (callbacks.onTimeCapsules) {
    unsubs.push(
      onSnapshot(
        collection(db, 'users', user.uid, 'timeCapsules'),
        (snap) => {
          const capsules: TimeCapsule[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                tripId: String(data.tripId || ''),
                ownerId: typeof data.ownerId === 'string' ? data.ownerId : user.uid,
                title: String(data.title || 'Letter to My Future Self'),
                unlockDate: String(data.unlockDate || ''),
                saltBase64: String(data.saltBase64 || ''),
                ivBase64: String(data.ivBase64 || ''),
                ciphertextBase64: String(data.ciphertextBase64 || ''),
                encrypted: true as const,
                createdAt: timestampToIso(data.createdAt),
                updatedAt: timestampToIso(data.updatedAt),
                pendingCloudSync: false,
              };
            })
            .sort((a, b) => a.unlockDate.localeCompare(b.unlockDate));
          callbacks.onTimeCapsules?.(capsules);
        },
        (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/timeCapsules`)
      )
    );
  }

  // 3d. User's Private Smart Pre-Departure Checklist Tasks
  if (callbacks.onPreDepartureTasks) {
    unsubs.push(
      onSnapshot(
        collection(db, 'users', user.uid, 'preDepartureTasks'),
        (snap) => {
          const tasks: PreDepartureTask[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                tripId: String(data.tripId || ''),
                ownerId: typeof data.ownerId === 'string' ? data.ownerId : user.uid,
                title: String(data.title || 'Pre-departure check'),
                completed: Boolean(data.completed),
                isDefault: Boolean(data.isDefault),
                sortOrder: Number(data.sortOrder || 0),
                createdAt: timestampToIso(data.createdAt),
                updatedAt: timestampToIso(data.updatedAt),
                pendingCloudSync: false,
              };
            })
            .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
          callbacks.onPreDepartureTasks?.(tasks);
        },
        (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/preDepartureTasks`)
      )
    );
  }

  // 3e. User's Private Smart Currency Rate Alerts
  if (callbacks.onCurrencyAlerts) {
    unsubs.push(
      onSnapshot(
        collection(db, 'users', user.uid, 'currencyAlerts'),
        (snap) => {
          const alerts: CurrencyRateAlert[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: typeof data.ownerId === 'string' ? data.ownerId : user.uid,
                fromCurrency: String(data.fromCurrency || 'USD'),
                toCurrency: String(data.toCurrency || 'EUR'),
                targetRate: Number(data.targetRate || 1),
                active: Boolean(data.active),
                createdAt: timestampToIso(data.createdAt),
                updatedAt: timestampToIso(data.updatedAt),
                pendingCloudSync: false,
              };
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          callbacks.onCurrencyAlerts?.(alerts);
        },
        (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/currencyAlerts`)
      )
    );
  }

  // 3f. User's Private Zero-GPS Safety Check-In History (last 5 kept)
  if (callbacks.onSafetyCheckIns) {
    unsubs.push(
      onSnapshot(
        collection(db, 'users', user.uid, 'safetyCheckIns'),
        (snap) => {
          const records: SafetyCheckInRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: typeof data.ownerId === 'string' ? data.ownerId : user.uid,
              destinationLabel: sanitizeCheckInDestinationLabel(String(data.destinationLabel || 'Safe Check-In')),
              checkedInAt: timestampToIso(data.checkedInAt),
              createdAt: timestampToIso(data.createdAt),
              pendingCloudSync: false,
            };
          });
          callbacks.onSafetyCheckIns?.(pruneSafetyCheckInHistory(records));
        },
        (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/safetyCheckIns`)
      )
    );
  }

  // 4. User's $0.00 Appointment Requests (top-level Stage 3C queue + legacy private subcollection)
  const mapAppointmentDoc = (
    d: { id: string; data: () => Record<string, unknown> },
    isLegacyPrivateDoc: boolean
  ): AppointmentRequest => {
    const data = d.data();
    return {
      id: d.id,
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : user.uid,
      providerId: String(data.providerId || ''),
      providerName: String(data.providerName || ''),
      requesterName: String(data.requesterName || ''),
      contactPhone: String(data.contactPhone || ''),
      preferredDate: String(data.preferredDate || ''),
      preferredTime: (data.preferredTime as AppointmentRequest['preferredTime']) || 'Morning',
      visitType: (data.visitType as AppointmentRequest['visitType']) || 'General Consultation',
      status: (data.status as AppointmentRequest['status']) || 'Requested',
      statusNote: typeof data.statusNote === 'string' ? data.statusNote : undefined,
      reviewedAt: typeof data.reviewedAt === 'string' ? data.reviewedAt : undefined,
      feeUsd: 0,
      requestedAt: timestampToIso(data.requestedAt),
      isLegacyPrivateDoc,
    };
  };

  let topLevelMyReqs: AppointmentRequest[] = [];
  let legacyMyReqs: AppointmentRequest[] = [];
  const emitMyAppointments = () => {
    const merged = new Map<string, AppointmentRequest>();
    legacyMyReqs.forEach((r) => merged.set(r.id, r));
    topLevelMyReqs.forEach((r) => merged.set(r.id, r));
    const sorted = Array.from(merged.values()).sort((a, b) =>
      b.requestedAt.localeCompare(a.requestedAt)
    );
    callbacks.onAppointmentRequests(sorted);
  };

  unsubs.push(
    onSnapshot(
      query(collection(db, 'appointmentRequests'), where('ownerId', '==', user.uid)),
      (snap) => {
        topLevelMyReqs = snap.docs.map((d) => mapAppointmentDoc(d, false));
        emitMyAppointments();
      },
      (err) => handleFirestoreSnapshotError(err, 'appointmentRequests')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'users', user.uid, 'appointmentRequests'),
      (snap) => {
        legacyMyReqs = snap.docs.map((d) => mapAppointmentDoc(d, true));
        emitMyAppointments();
      },
      (err) => handleFirestoreSnapshotError(err, `users/${user.uid}/appointmentRequests`)
    )
  );

  if (isAdmin && callbacks.onAdminAppointmentRequests) {
    unsubs.push(
      onSnapshot(
        collection(db, 'appointmentRequests'),
        (snap) => {
          const allReqs = snap.docs
            .map((d) => mapAppointmentDoc(d, false))
            .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
          callbacks.onAdminAppointmentRequests?.(allReqs);
        },
        (err) => handleFirestoreSnapshotError(err, 'appointmentRequests')
      )
    );
  }

  // 5. Shared Community Posts (with cross-device subcollection comments)
  unsubs.push(
    onSnapshot(
      query(collection(db, 'communityPosts'), orderBy('createdAt', 'desc')),
      (snap) => {
        const basePosts: CommunityPost[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || ''),
            authorHandle: String(data.authorHandle || ''),
            authorLocation: String(data.authorLocation || ''),
            caption: String(data.caption || ''),
            photos: [],
            destinationId: String(data.destinationId || 'kyoto'),
            placeId: typeof data.placeId === 'string' ? data.placeId : undefined,
            isHiddenGem: Boolean(data.isHiddenGem),
            likes: Number(data.likes || 0),
            reported: Boolean(data.reported),
            createdAt: timestampToIso(data.createdAt),
            comments: [],
          };
        });

        void Promise.all(
          basePosts.map(async (post) => {
            try {
              const cSnap = await getDocs(
                query(
                  collection(db, 'communityPosts', post.id, 'comments'),
                  orderBy('createdAt', 'asc')
                )
              );
              const comments: PostComment[] = cSnap.docs.map((cd) => {
                const cData = cd.data();
                return {
                  id: cd.id,
                  postId: post.id,
                  authorId: String(cData.authorId || ''),
                  authorName: String(cData.authorName || ''),
                  authorHandle: String(cData.authorHandle || ''),
                  text: String(cData.text || ''),
                  createdAt: timestampToIso(cData.createdAt),
                };
              });
              return { ...post, comments };
            } catch {
              return post;
            }
          })
        ).then((postsWithComments) => {
          callbacks.onCommunityPosts(postsWithComments);
        });
      },
      (err) => handleFirestoreSnapshotError(err, 'communityPosts')
    )
  );

  // 5b. Shared Community Google Play Store Ratings (Bounded to latest 50 docs)
  if (callbacks.onPlayStoreRatings) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'playStoreRatings'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          const ratings: PlayStoreRating[] = snap.docs.map((d) => {
            const data = d.data();
            const rawStars = Number(data.starRating || 5);
            const starRating = (
              rawStars <= 1 ? 1 : rawStars === 2 ? 2 : rawStars === 3 ? 3 : rawStars === 4 ? 4 : 5
            ) as 1 | 2 | 3 | 4 | 5;
            const rawSource = String(data.verificationSource || 'Play Store Community Share');
            const verificationSource: PlayStoreVerificationSource =
              rawSource === 'Verified Google Play API' || rawSource === 'Sandbox Play Webhook'
                ? rawSource
                : 'Play Store Community Share';
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              authorName: String(data.authorName || 'VOYEXA Traveller'),
              authorHandle: String(data.authorHandle || '@traveller'),
              starRating,
              title: String(data.title || 'Play Store Review'),
              comment: String(data.comment || ''),
              appVersion: String(data.appVersion || '2.6.1'),
              deviceLabel: String(data.deviceLabel || 'Android Device'),
              playStoreReviewId: String(data.playStoreReviewId || d.id),
              verificationSource,
              helpfulCount: Number(data.helpfulCount || 0),
              sharedToFeed: Boolean(data.sharedToFeed),
              reported: Boolean(data.reported),
              createdAt: timestampToIso(data.createdAt),
            };
          });
          callbacks.onPlayStoreRatings?.(ratings);
        },
        (err) => handleFirestoreSnapshotError(err, 'playStoreRatings')
      )
    );
  }

  // 6. Business Listings (Filtered cleanly per Firestore rules!)
  const mapPlaceDoc = (d: { id: string; data: () => Record<string, unknown> }): Place => {
    const data = d.data();
    return {
      id: d.id,
      destinationId: String(data.destinationId || 'kyoto'),
      name: String(data.name || ''),
      category: (data.category as Place['category']) || 'Local Guide',
      description: String(data.description || ''),
      address: String(data.address || ''),
      latitude: Number(data.latitude || 0),
      longitude: Number(data.longitude || 0),
      website: String(data.website || ''),
      openingHours: String(data.openingHours || ''),
      infoSource: (data.infoSource as Place['infoSource']) || 'Partner-provided',
      listingStatus: (data.listingStatus as Place['listingStatus']) || 'Pending review',
      reviewNote: typeof data.reviewNote === 'string' ? data.reviewNote : undefined,
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    };
  };

  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        collection(db, 'businessListings'),
        (snap) => {
          callbacks.onBusinessListings(snap.docs.map((d) => mapPlaceDoc(d)));
        },
        (err) => handleFirestoreSnapshotError(err, 'businessListings')
      )
    );
  } else {
    let publishedPlaces: Place[] = [];
    let ownedPlaces: Place[] = [];
    const emitMerged = () => {
      const merged = new Map<string, Place>();
      publishedPlaces.forEach((p) => merged.set(p.id, p));
      ownedPlaces.forEach((p) => merged.set(p.id, p));
      callbacks.onBusinessListings(Array.from(merged.values()));
    };

    unsubs.push(
      onSnapshot(
        query(collection(db, 'businessListings'), where('listingStatus', '==', 'Published')),
        (snap) => {
          publishedPlaces = snap.docs.map((d) => mapPlaceDoc(d));
          emitMerged();
        },
        (err) => handleFirestoreSnapshotError(err, 'businessListings')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'businessListings'), where('ownerId', '==', user.uid)),
        (snap) => {
          ownedPlaces = snap.docs.map((d) => mapPlaceDoc(d));
          emitMerged();
        },
        (err) => handleFirestoreSnapshotError(err, 'businessListings')
      )
    );
  }

  // 7. Healthcare Providers (Non-admins only query Verified entries)
  const healthcareQuery = isAdmin
    ? collection(db, 'healthcareProviders')
    : query(collection(db, 'healthcareProviders'), where('verificationStatus', '==', 'Verified'));

  unsubs.push(
    onSnapshot(
      healthcareQuery,
      (snap) => {
        const providers: HealthcareProvider[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            providerType: data.providerType || 'Clinic',
            destinationId: String(data.destinationId || 'kyoto'),
            address: String(data.address || ''),
            phone: String(data.phone || ''),
            website: String(data.website || ''),
            specialties: Array.isArray(data.specialties) ? data.specialties : [],
            latitude: Number(data.latitude || 0),
            longitude: Number(data.longitude || 0),
            verificationStatus: data.verificationStatus || 'Unverified',
            verificationAuthority:
              typeof data.verificationAuthority === 'string'
                ? data.verificationAuthority
                : undefined,
            verificationNotes:
              typeof data.verificationNotes === 'string' ? data.verificationNotes : undefined,
            verifiedAt: typeof data.verifiedAt === 'string' ? data.verifiedAt : undefined,
            acceptsRequests: Boolean(data.acceptsRequests),
            isSandboxEntry: Boolean(data.isSandboxEntry),
          };
        });
        callbacks.onHealthcareProviders(providers);
      },
      (err) => handleFirestoreSnapshotError(err, 'healthcareProviders')
    )
  );

  // 8. Governance Audit Log (Admin only)
  if (isAdmin) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'moderationAudit'), orderBy('createdAt', 'desc')),
        (snap) => {
          const entries: ModerationAuditEntry[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              timestamp: timestampToIso(data.createdAt),
              category: data.category || 'business_review',
              action: String(data.action || ''),
              targetLabel: String(data.targetLabel || ''),
              notes: typeof data.notes === 'string' ? data.notes : undefined,
            };
          });
          callbacks.onAuditLog(entries);
        },
        (err) => handleFirestoreSnapshotError(err, 'moderationAudit')
      )
    );
  }

  // 9. Public Adult Traveller Discovery Profiles (Minors Strictly Excluded at Rules Layer)
  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'publicProfiles'),
        where('isPublic', '==', true),
        where('isMinor', '==', false)
      ),
      (snap) => {
        const profiles: PublicTravellerCard[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            displayName: String(data.displayName || 'VOYEXA Traveller'),
            username: String(data.username || '@traveller'),
            bio: String(data.bio || ''),
            roleLabel:
              data.roleLabel === 'Local Guide' || data.roleLabel === 'Service Provider'
                ? data.roleLabel
                : 'Traveller',
            isMinor: false,
            isPublic: true,
          };
        });
        callbacks.onPublicProfiles(profiles);
      },
      (err) => handleFirestoreSnapshotError(err, 'publicProfiles')
    )
  );

  // 10. Participant-Private Cloud Encrypted Messaging Rooms + Real-Time Messages
  const roomMessageUnsubs = new Map<string, Unsubscribe>();
  const roomMessagesMap = new Map<string, EncryptedMessage[]>();
  let latestRoomsMeta: MessageRoom[] = [];

  const emitRooms = () => {
    callbacks.onMessageRooms(
      latestRoomsMeta.map((room) => ({
        ...room,
        messages: roomMessagesMap.get(room.id) ?? [],
      }))
    );
  };

  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'messageRooms'),
        where('participantUids', 'array-contains', user.uid)
      ),
      (snap) => {
        const activeIds = new Set<string>();
        latestRoomsMeta = snap.docs.map((d) => {
          const data = d.data();
          const roomId = d.id;
          activeIds.add(roomId);
          const participantUids = Array.isArray(data.participantUids)
            ? data.participantUids.map(String)
            : [user.uid];
          const participantNames = Array.isArray(data.participantNames)
            ? data.participantNames.map(String)
            : ['Traveller'];
          const isMinorRoom = Boolean(data.containsMinor);

          if (!roomMessageUnsubs.has(roomId)) {
            const msgUnsub = onSnapshot(
              query(
                collection(db, 'messageRooms', roomId, 'messages'),
                where('participantUids', 'array-contains', user.uid)
              ),
              (msgSnap) => {
                const msgs: EncryptedMessage[] = msgSnap.docs
                  .map((md) => {
                    const mData = md.data();
                    return {
                      id: md.id,
                      roomId,
                      senderId: String(mData.senderId || ''),
                      senderName: String(mData.senderName || 'Traveller'),
                      ciphertextBase64: String(mData.ciphertextBase64 || ''),
                      ivBase64: String(mData.ivBase64 || ''),
                      saltBase64: String(mData.saltBase64 || ''),
                      encrypted: Boolean(mData.encrypted),
                      createdAt: timestampToIso(mData.createdAt),
                    };
                  })
                  .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
                roomMessagesMap.set(roomId, msgs);
                emitRooms();
              },
              (err) => handleFirestoreSnapshotError(err, `messageRooms/${roomId}/messages`)
            );
            roomMessageUnsubs.set(roomId, msgUnsub);
          }

          return {
            id: roomId,
            name: String(data.name || 'Encrypted Room'),
            roomType:
              data.roomType === 'direct' || data.roomType === 'provider'
                ? data.roomType
                : 'group',
            participantIds: participantUids,
            participantNames,
            // Peer DOB cohort verified by Firestore rules (never exposes raw peer DOBs)
            participantDobs: participantUids.map(() => (isMinorRoom ? '2012-06-01' : '1990-01-01')),
            tripId: typeof data.tripId === 'string' ? data.tripId : undefined,
            isCloudRoom: true,
            messages: roomMessagesMap.get(roomId) ?? [],
          };
        });

        for (const [id, unsubFn] of roomMessageUnsubs.entries()) {
          if (!activeIds.has(id)) {
            unsubFn();
            roomMessageUnsubs.delete(id);
            roomMessagesMap.delete(id);
          }
        }
        emitRooms();
      },
      (err) => handleFirestoreSnapshotError(err, 'messageRooms')
    )
  );

  // 11. Stage 3B/3M Shared Group Trips + Real-Time Co-Edited Stops, Shared Expenses & Proposed Stop Voting
  const sharedItemUnsubs = new Map<string, Unsubscribe>();
  const sharedExpenseUnsubs = new Map<string, Unsubscribe>();
  const sharedProposedUnsubs = new Map<string, Unsubscribe>();
  const sharedItemsByTrip = new Map<string, ItineraryItem[]>();
  const sharedExpensesByTrip = new Map<string, Expense[]>();
  const sharedProposedByTrip = new Map<string, ProposedStop[]>();

  const emitSharedItems = () => {
    const merged: ItineraryItem[] = [];
    sharedItemsByTrip.forEach((arr) => merged.push(...arr));
    callbacks.onSharedItineraryItems(merged);
  };

  const emitSharedExpenses = () => {
    const merged: Expense[] = [];
    sharedExpensesByTrip.forEach((arr) => merged.push(...arr));
    callbacks.onSharedExpenses(merged);
  };

  const emitSharedProposedStops = () => {
    const merged: ProposedStop[] = [];
    sharedProposedByTrip.forEach((arr) => merged.push(...arr));
    callbacks.onSharedProposedStops?.(merged);
  };

  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'sharedTrips'),
        where('memberUids', 'array-contains', user.uid)
      ),
      (snap) => {
        const activeSharedIds = new Set<string>();
        const sharedTrips: Trip[] = snap.docs.map((d) => {
          const data = d.data();
          const tripId = d.id;
          activeSharedIds.add(tripId);
          const memberUids = Array.isArray(data.memberUids)
            ? data.memberUids.map(String)
            : [user.uid];
          const memberNames = Array.isArray(data.memberNames)
            ? data.memberNames.map(String)
            : ['Traveller'];
          const ownerId = String(data.ownerId || '');

          // If current user is the trip owner, ensure pre-join stops/expenses/proposals stay synced with new members
          if (ownerId === user.uid && memberUids.length > 1) {
            void syncSharedTripSubcollectionMembers(tripId, user.uid, memberUids);
          }

          if (!sharedItemUnsubs.has(tripId)) {
            const itemUnsub = onSnapshot(
              query(
                collection(db, 'sharedTrips', tripId, 'itineraryItems'),
                where('memberUids', 'array-contains', user.uid)
              ),
              (itemSnap) => {
                const items: ItineraryItem[] = itemSnap.docs.map((idDoc) => {
                  const iData = idDoc.data();
                  return {
                    id: idDoc.id,
                    tripId,
                    placeId: typeof iData.placeId === 'string' ? iData.placeId : undefined,
                    title: String(iData.title || ''),
                    itemType: iData.itemType || 'Attraction',
                    dayNumber: Number(iData.dayNumber || 1),
                    sortOrder: Number(iData.sortOrder || 0),
                    startTime: String(iData.startTime || '09:00'),
                    notes: String(iData.notes || ''),
                    latitude: typeof iData.latitude === 'number' ? iData.latitude : undefined,
                    longitude: typeof iData.longitude === 'number' ? iData.longitude : undefined,
                    source: iData.source,
                    addedByUid: typeof iData.addedByUid === 'string' ? iData.addedByUid : undefined,
                    addedByName:
                      typeof iData.addedByName === 'string' ? iData.addedByName : undefined,
                    visited: typeof iData.visited === 'boolean' ? iData.visited : undefined,
                  };
                });
                sharedItemsByTrip.set(tripId, items);
                emitSharedItems();
              },
              (err) =>
                handleFirestoreSnapshotError(err, `sharedTrips/${tripId}/itineraryItems`)
            );
            sharedItemUnsubs.set(tripId, itemUnsub);
          }

          if (!sharedExpenseUnsubs.has(tripId)) {
            const expUnsub = onSnapshot(
              query(
                collection(db, 'sharedTrips', tripId, 'expenses'),
                where('memberUids', 'array-contains', user.uid)
              ),
              (expSnap) => {
                const exps: Expense[] = expSnap.docs.map((eDoc) => {
                  const eData = eDoc.data();
                  return {
                    id: eDoc.id,
                    tripId,
                    title: String(eData.title || ''),
                    category: eData.category || 'Other',
                    amountOriginal: Number(eData.amountOriginal || 0),
                    currencyOriginal: String(eData.currencyOriginal || 'USD'),
                    amountConverted: Number(eData.amountConverted || 0),
                    currencyBase: String(eData.currencyBase || 'USD'),
                    fxRateUsed: Number(eData.fxRateUsed || 1),
                    fxTimestamp: String(eData.fxTimestamp || ''),
                    date: String(eData.date || ''),
                    notes: typeof eData.notes === 'string' ? eData.notes : undefined,
                    paidByUid: typeof eData.paidByUid === 'string' ? eData.paidByUid : undefined,
                    paidByName:
                      typeof eData.paidByName === 'string' ? eData.paidByName : undefined,
                  };
                });
                sharedExpensesByTrip.set(tripId, exps);
                emitSharedExpenses();
              },
              (err) =>
                handleFirestoreSnapshotError(err, `sharedTrips/${tripId}/expenses`)
            );
            sharedExpenseUnsubs.set(tripId, expUnsub);
          }

          if (!sharedProposedUnsubs.has(tripId)) {
            const propUnsub = onSnapshot(
              query(
                collection(db, 'sharedTrips', tripId, 'proposedStops'),
                where('memberUids', 'array-contains', user.uid)
              ),
              (propSnap) => {
                const stops: ProposedStop[] = propSnap.docs.map((pDoc) => {
                  const pData = pDoc.data();
                  return {
                    id: pDoc.id,
                    tripId,
                    proposedByUid: String(pData.proposedByUid || ''),
                    proposedByName: String(pData.proposedByName || 'Traveller'),
                    memberUids: Array.isArray(pData.memberUids)
                      ? pData.memberUids.map(String)
                      : memberUids,
                    title: String(pData.title || ''),
                    category: (pData.category as ProposedStopCategory) || 'Attraction',
                    dayNumber: Number(pData.dayNumber || 1),
                    notes: String(pData.notes || ''),
                    upvoterUids: Array.isArray(pData.upvoterUids)
                      ? pData.upvoterUids.map(String)
                      : [],
                    downvoterUids: Array.isArray(pData.downvoterUids)
                      ? pData.downvoterUids.map(String)
                      : [],
                    createdAt: timestampToIso(pData.createdAt),
                    updatedAt: timestampToIso(pData.updatedAt),
                  };
                });
                sharedProposedByTrip.set(tripId, stops);
                emitSharedProposedStops();
              },
              (err) =>
                handleFirestoreSnapshotError(err, `sharedTrips/${tripId}/proposedStops`)
            );
            sharedProposedUnsubs.set(tripId, propUnsub);
          }

          return {
            id: tripId,
            name: String(data.name || ''),
            startingLocation: String(data.startingLocation || ''),
            destinationId: String(data.destinationId || 'kyoto'),
            departureDate: String(data.departureDate || '2026-12-01'),
            returnDate: String(data.returnDate || '2026-12-05'),
            travellers: Math.max(memberUids.length, Number(data.travellers || 1)),
            purpose: data.purpose || 'Leisure',
            budgetTier: data.budgetTier || 'Moderate',
            budgetLimit: Number(data.budgetLimit || 0),
            currency: String(data.currency || 'USD'),
            interests: Array.isArray(data.interests) ? data.interests : [],
            notes: String(data.notes || ''),
            createdAt: timestampToIso(data.createdAt),
            isShared: true,
            ownerId,
            ownerName: String(data.ownerName || memberNames[0] || 'Owner'),
            memberUids,
            memberNames,
            inviteCode: String(data.inviteCode || ''),
            inviteEnabled: Boolean(data.inviteEnabled),
            containsMinor: Boolean(data.containsMinor),
            containsAdult: Boolean(data.containsAdult),
          };
        });

        for (const [id, fn] of sharedItemUnsubs.entries()) {
          if (!activeSharedIds.has(id)) {
            fn();
            sharedItemUnsubs.delete(id);
            sharedItemsByTrip.delete(id);
          }
        }
        for (const [id, fn] of sharedExpenseUnsubs.entries()) {
          if (!activeSharedIds.has(id)) {
            fn();
            sharedExpenseUnsubs.delete(id);
            sharedExpensesByTrip.delete(id);
          }
        }
        for (const [id, fn] of sharedProposedUnsubs.entries()) {
          if (!activeSharedIds.has(id)) {
            fn();
            sharedProposedUnsubs.delete(id);
            sharedProposedByTrip.delete(id);
          }
        }
        callbacks.onSharedTrips(sharedTrips);
        emitSharedItems();
        emitSharedExpenses();
        emitSharedProposedStops();
      },
      (err) => handleFirestoreSnapshotError(err, 'sharedTrips')
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
    roomMessageUnsubs.forEach((fn) => fn());
    roomMessageUnsubs.clear();
    sharedItemUnsubs.forEach((fn) => fn());
    sharedItemUnsubs.clear();
    sharedExpenseUnsubs.forEach((fn) => fn());
    sharedExpenseUnsubs.clear();
    sharedProposedUnsubs.forEach((fn) => fn());
    sharedProposedUnsubs.clear();
  };
}

// ============================================================================
// FAMILY CIRCLE & SAFE ARRIVAL SYSTEM (ZERO CONTINUOUS GPS TRACKING)
// ============================================================================

export async function saveFamilyLinkInCloud(
  user: User,
  link: FamilyLinkRecord
): Promise<void> {
  const minorId = sanitizeId(user.uid);
  const parentId = sanitizeId(link.parentId);
  if (!parentId || parentId === minorId) return;
  const linkPath = `familyLinks/${minorId}`;
  try {
    const linkRef = doc(db, 'familyLinks', minorId);
    const existingSnap = await getDoc(linkRef);
    if (existingSnap.exists()) {
      // Single-parent invariant: never overwrite an existing link to a different parent
      return;
    }
    await setDoc(linkRef, {
      id: minorId,
      minorId,
      minorName: clampString(link.minorName || user.displayName, 80, 'Minor Traveller'),
      parentId,
      parentName: clampString(link.parentName, 80, 'Guardian'),
      linkCode: /^(TRU|FAM)-[0-9]{4}$/.test(link.linkCode) ? link.linkCode : 'TRU-1234',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) return;
    handleFirestoreError(err, OperationType.WRITE, linkPath);
  }
}

export async function createTrustedLinkRequestInCloud(
  user: User,
  link: TrustedLinkRecord
): Promise<void> {
  const linkId = sanitizeId(link.id);
  const receiverId = sanitizeId(link.receiverId);
  if (!receiverId || receiverId === user.uid) return;
  const linkPath = `trustedLinks/${linkId}`;
  try {
    // Always created as 'pending' with receiverConsented: false — mutual consent & isVerifiedAdult enforced!
    await setDoc(doc(db, 'trustedLinks', linkId), {
      id: linkId,
      senderId: sanitizeId(user.uid),
      senderName: clampString(link.senderName || user.displayName, 80, 'Trusted Contact'),
      receiverId,
      receiverName: clampString(link.receiverName, 80, 'Trusted Circle Member'),
      linkCode: /^(TRU|FAM)-[0-9]{4}$/.test(link.linkCode) ? link.linkCode : 'TRU-1234',
      relationshipLabel: clampString(link.relationshipLabel, 60, 'Trusted Loved One'),
      status: 'pending',
      senderConsented: true,
      receiverConsented: false,
      senderIsMinor: false,
      receiverIsMinor: Boolean(link.receiverIsMinor),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) return;
    handleFirestoreError(err, OperationType.WRITE, linkPath);
  }
}

export async function respondToTrustedLinkInCloud(
  user: User,
  linkId: string,
  decision: 'accepted' | 'declined'
): Promise<void> {
  const safeLinkId = sanitizeId(linkId);
  const linkPath = `trustedLinks/${safeLinkId}`;
  try {
    await updateDoc(doc(db, 'trustedLinks', safeLinkId), {
      status: decision,
      receiverConsented: decision === 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) return;
    handleFirestoreError(err, OperationType.UPDATE, linkPath);
  }
}

export async function saveFamilySafeCheckInInCloud(
  user: User,
  checkIn: FamilySafeCheckIn
): Promise<void> {
  const checkInId = sanitizeId(checkIn.id);
  const checkInPath = `safeCheckIns/${checkInId}`;
  const cleanDestination =
    sanitizeCheckInDestinationLabel(checkIn.destinationName).slice(0, 80) || 'Safe Destination';

  try {
    // Strictly ZERO GPS fields — timestamp and location label only
    await setDoc(doc(db, 'safeCheckIns', checkInId), {
      id: checkInId,
      familyLinkId: sanitizeId(checkIn.familyLinkId || user.uid),
      ...(checkIn.trustedLinkId ? { trustedLinkId: sanitizeId(checkIn.trustedLinkId) } : {}),
      minorId: sanitizeId(user.uid),
      minorName: clampString(checkIn.minorName || user.displayName, 80, 'Voyexa Traveller'),
      parentId: sanitizeId(checkIn.parentId),
      ...(checkIn.recipientName
        ? { recipientName: clampString(checkIn.recipientName, 80) }
        : {}),
      destinationName: cleanDestination,
      preset: checkIn.preset,
      checkedInAt: clampString(checkIn.checkedInAt, 40, new Date().toISOString()),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) return;
    handleFirestoreError(err, OperationType.WRITE, checkInPath);
  }
}

export async function ensureFamilyRoomInCloud(
  user: User,
  room: FamilyRoomRecord
): Promise<void> {
  const roomId = sanitizeId(room.id);
  const roomPath = `familyRooms/${roomId}`;
  try {
    const roomRef = doc(db, 'familyRooms', roomId);
    const snap = await getDoc(roomRef);
    if (snap.exists()) return;
    if (user.uid !== room.parentId && user.uid !== room.minorId) return;
    await setDoc(roomRef, {
      id: roomId,
      parentId: sanitizeId(room.parentId),
      parentName: clampString(room.parentName, 80, 'Trusted Circle Member'),
      minorId: sanitizeId(room.minorId),
      minorName: clampString(room.minorName, 80, 'Trusted Circle Member'),
      linkCode: /^(TRU|FAM)-[0-9]{4}$/.test(room.linkCode) ? room.linkCode : 'TRU-1234',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) return;
    handleFirestoreError(err, OperationType.WRITE, roomPath);
  }
}

export async function sendFamilyChatMessageInCloud(
  user: User,
  message: FamilyChatMessage
): Promise<void> {
  const roomId = sanitizeId(message.roomId);
  const messageId = sanitizeId(message.id);
  const msgPath = `familyRooms/${roomId}/messages/${messageId}`;
  try {
    await setDoc(doc(db, 'familyRooms', roomId, 'messages', messageId), {
      id: messageId,
      roomId,
      parentId: sanitizeId(message.parentId),
      minorId: sanitizeId(message.minorId),
      senderId: sanitizeId(user.uid),
      senderName: clampString(message.senderName || user.displayName, 80, 'Family Member'),
      senderRole: message.senderRole,
      text: clampString(message.text, 600, 'Hello'),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) return;
    handleFirestoreError(err, OperationType.WRITE, msgPath);
  }
}

