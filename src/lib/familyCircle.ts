import { openDB, IDBPDatabase } from 'idb';
import {
  FamilyAccountRole,
  FamilyChatMessage,
  FamilyCircleState,
  FamilyLinkRecord,
  FamilyRoomRecord,
  FamilySafeCheckIn,
  SafeArrivalPreset,
  TrustedLinkRecord,
  UserProfile,
} from '../types/voyexa';
import { sanitizeCheckInDestinationLabel } from './safetyCheckIn';

export const TRUSTED_NO_GPS_NOTICE =
  'No continuous GPS tracking. VOYEXA only shares safe arrival check-ins.';
export const FAMILY_NO_GPS_NOTICE = TRUSTED_NO_GPS_NOTICE;
export const MINOR_TO_MINOR_BLOCK_ERROR = 'Minors cannot link with other minors.';
export const ONLY_VERIFIED_ADULTS_GENERATE_CODE_ERROR =
  'Only verified adults (email OTP verified) can generate Trusted Link Codes.';

export const SAFE_ARRIVAL_PRESETS: readonly SafeArrivalPreset[] = [
  'Hotel',
  'School',
  'Tuition',
  'Sports Practice',
  "Friend's House",
  'Custom',
] as const;

export const DEMO_TRUSTED_LINK_CODE = 'TRU-1234';
export const DEMO_PARENT_LINK_CODE = DEMO_TRUSTED_LINK_CODE;
export const DEMO_CHILD_ID = 'trusted-aarav-member';
export const DEMO_CHILD_NAME = 'Aarav';
export const DEMO_SPOUSE_ID = 'trusted-meera-spouse';
export const DEMO_SPOUSE_NAME = 'Meera';
export const DEMO_PARENT_ID = 'guardian-ananya-primary';
export const DEMO_PARENT_NAME = 'Ananya';

const FAMILY_DB_NAME = 'voyexa-family-circle-db';
const FAMILY_DB_VERSION = 1;
const FAMILY_STORE_NAME = 'family_circle_state';
const MAX_STORED_CHECKINS = 60;
const MAX_ROOM_MESSAGES = 120;

let familyDbPromise: Promise<IDBPDatabase> | null = null;
const memoryFallbackStore = new Map<string, FamilyCircleState>();

function canUseIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function getFamilyDb(): Promise<IDBPDatabase> {
  if (!familyDbPromise) {
    familyDbPromise = openDB(FAMILY_DB_NAME, FAMILY_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(FAMILY_STORE_NAME)) {
          db.createObjectStore(FAMILY_STORE_NAME);
        }
      },
    });
  }
  return familyDbPromise;
}

export function generateTrustedLinkCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TRU-${num}`;
}

export function generateFamilyLinkCode(): string {
  return generateTrustedLinkCode();
}

export function normalizeFamilyLinkCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function validateTrustedLinkCode(raw: string): boolean {
  const normalized = normalizeFamilyLinkCode(raw);
  return /^(TRU|FAM)-\d{4}$/.test(normalized);
}

export function validateFamilyLinkCode(raw: string): boolean {
  return validateTrustedLinkCode(raw);
}

export function generateSimulatedEmailOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function validateOtpCode(raw: string): boolean {
  return /^\d{6}$/.test(raw.trim());
}

export function sanitizeSafeArrivalDestination(raw: string): string {
  const cleaned = sanitizeCheckInDestinationLabel(raw);
  return cleaned.slice(0, 80);
}

export function formatSafeArrivalTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return '10:30 AM';
  }
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${period}`;
}

export function formatSafeArrivalNotification(
  senderName: string,
  destinationName: string,
  isoTimestamp: string
): string {
  const safeName = senderName.trim() || DEMO_CHILD_NAME;
  const safeDest = sanitizeSafeArrivalDestination(destinationName) || 'Safe Destination';
  const formattedTime = formatSafeArrivalTime(isoTimestamp);
  return `${safeName} is safe at ${safeDest} (${formattedTime}).`;
}

export function formatMutualConsentPrompt(senderName: string): string {
  const safeName = senderName.trim() || 'A Trusted Contact';
  return `${safeName} wants to join your Trusted Circle. Accept or Decline?`;
}

export function buildFamilyRoomId(memberAId: string, memberBId: string): string {
  const cleanA = memberAId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  const cleanB = memberBId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  return `family-room_${cleanA}_${cleanB}`;
}

export function createFamilySafeCheckIn(params: {
  familyLinkId: string;
  trustedLinkId?: string;
  minorId: string;
  minorName: string;
  parentId: string;
  recipientName?: string;
  preset: SafeArrivalPreset;
  customDestination?: string;
  now?: Date;
}): { record: FamilySafeCheckIn; notificationMessage: string } {
  const timestamp = (params.now ?? new Date()).toISOString();
  const rawLabel =
    params.preset === 'Custom'
      ? params.customDestination || 'Safe Arrival'
      : params.preset;
  const destinationName =
    sanitizeSafeArrivalDestination(rawLabel) ||
    (params.preset === 'Custom' ? 'Safe Arrival' : params.preset);

  const senderName = params.minorName.trim().slice(0, 60) || DEMO_CHILD_NAME;

  // Strictly NO GPS coordinates, latitude, longitude, or telemetry fields
  const record: FamilySafeCheckIn = {
    id: `safeci-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    familyLinkId: params.familyLinkId,
    ...(params.trustedLinkId ? { trustedLinkId: params.trustedLinkId } : {}),
    minorId: params.minorId,
    minorName: senderName,
    parentId: params.parentId,
    ...(params.recipientName ? { recipientName: params.recipientName.trim().slice(0, 60) } : {}),
    destinationName,
    preset: params.preset,
    checkedInAt: timestamp,
    createdAt: timestamp,
  };

  return {
    record,
    notificationMessage: formatSafeArrivalNotification(senderName, destinationName, timestamp),
  };
}

export const createTrustedSafeCheckIn = createFamilySafeCheckIn;

export function createDemoParentSeed(
  ownerId: string,
  ownerName: string,
  linkCode = DEMO_TRUSTED_LINK_CODE
): {
  link: FamilyLinkRecord;
  trustedLink: TrustedLinkRecord;
  checkIn: FamilySafeCheckIn;
  room: FamilyRoomRecord;
} {
  const now = new Date();
  const seededCheckInDate = new Date(now.getTime() - 35 * 60 * 1000);
  const checkInIso = seededCheckInDate.toISOString();
  const createdIso = now.toISOString();

  const link: FamilyLinkRecord = {
    id: DEMO_CHILD_ID,
    minorId: DEMO_CHILD_ID,
    minorName: DEMO_CHILD_NAME,
    parentId: ownerId,
    parentName: ownerName,
    linkCode,
    linkedAt: createdIso,
    active: true,
  };

  const trustedLink: TrustedLinkRecord = {
    id: `tlink-seed-${DEMO_SPOUSE_ID}`,
    senderId: DEMO_SPOUSE_ID,
    senderName: DEMO_SPOUSE_NAME,
    receiverId: ownerId,
    receiverName: ownerName,
    linkCode,
    relationshipLabel: 'Spouse / Trusted Loved One',
    status: 'accepted',
    senderConsented: true,
    receiverConsented: true,
    createdAt: checkInIso,
    updatedAt: createdIso,
  };

  const checkIn: FamilySafeCheckIn = {
    id: `safeci-seed-${DEMO_SPOUSE_ID}`,
    familyLinkId: trustedLink.id,
    trustedLinkId: trustedLink.id,
    minorId: DEMO_SPOUSE_ID,
    minorName: DEMO_SPOUSE_NAME,
    parentId: ownerId,
    recipientName: ownerName,
    destinationName: 'Hotel',
    preset: 'Hotel',
    checkedInAt: checkInIso,
    createdAt: checkInIso,
  };

  const roomId = buildFamilyRoomId(ownerId, DEMO_SPOUSE_ID);
  const room: FamilyRoomRecord = {
    id: roomId,
    parentId: ownerId,
    parentName: ownerName,
    minorId: DEMO_SPOUSE_ID,
    minorName: DEMO_SPOUSE_NAME,
    linkCode,
    messages: [
      {
        id: `fmsg-seed-1`,
        roomId,
        parentId: ownerId,
        minorId: DEMO_SPOUSE_ID,
        senderId: DEMO_SPOUSE_ID,
        senderName: DEMO_SPOUSE_NAME,
        senderRole: 'minor',
        text: 'Arrived safely at the Hotel! Tap "I\'m Safe" whenever you land too.',
        createdAt: checkInIso,
      },
      {
        id: `fmsg-seed-2`,
        roomId,
        parentId: ownerId,
        minorId: DEMO_SPOUSE_ID,
        senderId: ownerId,
        senderName: ownerName,
        senderRole: 'parent',
        text: 'So glad you arrived safely! Sending my Safe Arrival as soon as I check in.',
        createdAt: new Date(seededCheckInDate.getTime() + 2 * 60 * 1000).toISOString(),
      },
    ],
    createdAt: checkInIso,
    updatedAt: createdIso,
  };

  return { link, trustedLink, checkIn, room };
}

export function createDefaultFamilyCircleState(
  profile: Pick<
    UserProfile,
    | 'id'
    | 'displayName'
    | 'isMinor'
    | 'isVerifiedAdult'
    | 'familyRole'
    | 'parentEmailVerified'
    | 'parentVerifiedEmail'
    | 'linkedParentId'
    | 'linkedFamilyCode'
  >
): FamilyCircleState {
  const isMinorProfile = Boolean(profile.isMinor) || profile.familyRole === 'minor';
  const role: FamilyAccountRole = isMinorProfile
    ? 'minor'
    : profile.familyRole ?? 'guardian';
  const nowIso = new Date().toISOString();
  const displayName = profile.displayName?.trim() || 'Voyexa Traveller';
  const activeLinkCode = isMinorProfile
    ? profile.linkedFamilyCode || ''
    : profile.linkedFamilyCode || DEMO_TRUSTED_LINK_CODE;

  if (role === 'minor') {
    if (!profile.linkedParentId && !profile.linkedFamilyCode) {
      return {
        role: 'minor',
        isVerifiedAdult: false,
        isMinorLocked: true,
        parentEmailVerified: false,
        activeLinkCode: '',
        linkedChildren: [],
        linkedParent: null,
        trustedLinks: [],
        safeCheckIns: [],
        familyRooms: [],
        updatedAt: nowIso,
      };
    }

    const parentId = profile.linkedParentId || DEMO_PARENT_ID;
    const parentName = DEMO_PARENT_NAME;
    const link: FamilyLinkRecord = {
      id: profile.id,
      minorId: profile.id,
      minorName: displayName,
      parentId,
      parentName,
      linkCode: activeLinkCode,
      linkedAt: nowIso,
      active: true,
    };
    const trustedLink: TrustedLinkRecord = {
      id: `tlink-minor-${profile.id}`,
      senderId: profile.id,
      senderName: displayName,
      receiverId: parentId,
      receiverName: parentName,
      linkCode: activeLinkCode,
      relationshipLabel: 'Trusted Guardian (Parent)',
      status: 'accepted',
      senderConsented: true,
      receiverConsented: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const roomId = buildFamilyRoomId(parentId, profile.id);
    const room: FamilyRoomRecord = {
      id: roomId,
      parentId,
      parentName,
      minorId: profile.id,
      minorName: displayName,
      linkCode: activeLinkCode,
      messages: [
        {
          id: `fmsg-welcome-${profile.id}`,
          roomId,
          parentId,
          minorId: profile.id,
          senderId: parentId,
          senderName: parentName,
          senderRole: 'parent',
          text: 'Trusted Circle is connected. Tap "I\'m Safe" whenever you arrive!',
          createdAt: nowIso,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return {
      role: 'minor',
      isVerifiedAdult: false,
      isMinorLocked: true,
      parentEmailVerified: false,
      activeLinkCode,
      linkedChildren: [],
      linkedParent: link,
      trustedLinks: [trustedLink],
      safeCheckIns: [],
      familyRooms: [room],
      updatedAt: nowIso,
    };
  }

  const isVerifiedAdult = Boolean(
    profile.isVerifiedAdult ??
      profile.parentEmailVerified ??
      (role === 'parent' || role === 'guardian')
  );
  const seed = createDemoParentSeed(profile.id, displayName, activeLinkCode || DEMO_TRUSTED_LINK_CODE);
  return {
    role,
    isVerifiedAdult,
    isMinorLocked: false,
    parentEmailVerified: isVerifiedAdult,
    parentVerifiedEmail: profile.parentVerifiedEmail,
    activeLinkCode: isVerifiedAdult ? activeLinkCode || DEMO_TRUSTED_LINK_CODE : '',
    linkedChildren: role === 'parent' || role === 'guardian' ? [seed.link] : [],
    linkedParent: null,
    trustedLinks: [seed.trustedLink],
    safeCheckIns: [seed.checkIn],
    familyRooms: [seed.room],
    updatedAt: nowIso,
  };
}

/**
 * Fail-closed Link Code Generation Guard:
 * ONLY accounts with isVerifiedAdult === true and !isMinorLocked may generate a Trusted Link Code.
 */
export function generateTrustedLinkCodeForUser(
  state: FamilyCircleState
):
  | { ok: true; code: string; state: FamilyCircleState }
  | { ok: false; error: string } {
  if (state.isMinorLocked || state.role === 'minor' || !state.isVerifiedAdult) {
    return {
      ok: false,
      error: ONLY_VERIFIED_ADULTS_GENERATE_CODE_ERROR,
    };
  }
  const code = generateTrustedLinkCode();
  return {
    ok: true,
    code,
    state: {
      ...state,
      activeLinkCode: code,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Mutual Consent Step 1:
 * User B enters User A's Trusted Link Code (e.g., TRU-1234).
 * Creates a PENDING request — NEVER auto-accepted!
 * User A must explicitly click "Accept" before the link activates.
 */
export function requestTrustedLink(
  state: FamilyCircleState,
  params: {
    senderId: string;
    senderName: string;
    receiverId: string;
    receiverName: string;
    linkCode: string;
    relationshipLabel?: string;
    senderIsMinor?: boolean;
    receiverIsMinor?: boolean;
  }
):
  | {
      ok: true;
      state: FamilyCircleState;
      link: TrustedLinkRecord;
      notificationMessage: string;
    }
  | { ok: false; error: string } {
  const senderIsMinor = Boolean(params.senderIsMinor);
  const receiverIsMinor = Boolean(params.receiverIsMinor);

  // Strict Child Safety Rule: Minors CANNOT link with other minors (Adult<->Adult & Adult<->Minor allowed)
  if (senderIsMinor && receiverIsMinor) {
    return {
      ok: false,
      error: MINOR_TO_MINOR_BLOCK_ERROR,
    };
  }

  const normalizedCode = normalizeFamilyLinkCode(params.linkCode);
  if (senderIsMinor && normalizedCode.startsWith('MIN-')) {
    return {
      ok: false,
      error: MINOR_TO_MINOR_BLOCK_ERROR,
    };
  }
  if (!validateTrustedLinkCode(normalizedCode)) {
    return {
      ok: false,
      error: 'Enter a valid Trusted Link Code in the format TRU-1234.',
    };
  }
  if (params.senderId === params.receiverId) {
    return {
      ok: false,
      error: 'You cannot send a Trusted Circle request to yourself.',
    };
  }

  const existingActive = state.trustedLinks.find(
    (item) =>
      item.status !== 'declined' &&
      ((item.senderId === params.senderId && item.receiverId === params.receiverId) ||
        (item.senderId === params.receiverId && item.receiverId === params.senderId))
  );
  if (existingActive) {
    return {
      ok: false,
      error:
        existingActive.status === 'accepted'
          ? `${params.senderName} is already connected in your Trusted Circle.`
          : `A mutual consent request with ${params.senderName} is already pending.`,
    };
  }

  const nowIso = new Date().toISOString();
  const safeSenderName = params.senderName.trim().slice(0, 60) || 'Trusted Contact';
  const safeReceiverName = params.receiverName.trim().slice(0, 60) || 'Voyexa Traveller';

  const link: TrustedLinkRecord = {
    id: `tlink-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderId: params.senderId,
    senderName: safeSenderName,
    receiverId: params.receiverId,
    receiverName: safeReceiverName,
    linkCode: normalizedCode,
    relationshipLabel:
      params.relationshipLabel?.trim().slice(0, 48) || 'Trusted Loved One',
    status: 'pending',
    senderConsented: true,
    receiverConsented: false,
    senderIsMinor,
    receiverIsMinor,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    ok: true,
    link,
    notificationMessage: formatMutualConsentPrompt(safeSenderName),
    state: {
      ...state,
      trustedLinks: [link, ...state.trustedLinks],
      updatedAt: nowIso,
    },
  };
}

/**
 * Mutual Consent Step 2:
 * Only the receiver (User A) can Accept or Decline a pending Trusted Circle request.
 * Only when accepted does the link become active and open a Trusted Chat room.
 */
export function respondToTrustedLink(
  state: FamilyCircleState,
  params: {
    linkId: string;
    responderId: string;
    decision: 'accepted' | 'declined';
  }
):
  | {
      ok: true;
      state: FamilyCircleState;
      link: TrustedLinkRecord;
      room?: FamilyRoomRecord;
    }
  | { ok: false; error: string } {
  const target = state.trustedLinks.find((l) => l.id === params.linkId);
  if (!target) {
    return { ok: false, error: 'Trusted Circle request not found.' };
  }
  if (target.status !== 'pending') {
    return {
      ok: false,
      error: `This Trusted Circle request was already ${target.status}.`,
    };
  }
  if (target.receiverId !== params.responderId) {
    return {
      ok: false,
      error:
        'Mutual Consent Policy: Only the recipient of a Trusted Circle request can accept or decline it.',
    };
  }

  const nowIso = new Date().toISOString();
  const updatedLink: TrustedLinkRecord = {
    ...target,
    status: params.decision,
    receiverConsented: params.decision === 'accepted',
    updatedAt: nowIso,
  };

  const nextTrustedLinks = state.trustedLinks.map((item) =>
    item.id === target.id ? updatedLink : item
  );

  if (params.decision === 'declined') {
    return {
      ok: true,
      link: updatedLink,
      state: {
        ...state,
        trustedLinks: nextTrustedLinks,
        updatedAt: nowIso,
      },
    };
  }

  // Accepted: ensure a verified Trusted Chat room exists for the mutually consented pair
  const roomId = buildFamilyRoomId(updatedLink.receiverId, updatedLink.senderId);
  const existingRoom = state.familyRooms.find((r) => r.id === roomId);
  const room: FamilyRoomRecord = existingRoom ?? {
    id: roomId,
    parentId: updatedLink.receiverId,
    parentName: updatedLink.receiverName,
    minorId: updatedLink.senderId,
    minorName: updatedLink.senderName,
    linkCode: updatedLink.linkCode,
    messages: [
      {
        id: `fmsg-consent-${Date.now()}`,
        roomId,
        parentId: updatedLink.receiverId,
        minorId: updatedLink.senderId,
        senderId: updatedLink.receiverId,
        senderName: updatedLink.receiverName,
        senderRole: 'parent',
        text: `Mutual consent accepted (${updatedLink.linkCode}). Either of us can tap "I'm Safe" anytime.`,
        createdAt: nowIso,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextRooms = existingRoom
    ? state.familyRooms
    : [room, ...state.familyRooms];

  return {
    ok: true,
    link: updatedLink,
    room,
    state: {
      ...state,
      trustedLinks: nextTrustedLinks,
      familyRooms: nextRooms,
      updatedAt: nowIso,
    },
  };
}

/**
 * Enforces the Single-Guardian Link governance rule for minors (<18):
 * A minor account can ONLY link to one verified parent/guardian at a time.
 */
export function linkMinorToParent(
  state: FamilyCircleState,
  params: {
    minorId: string;
    minorName: string;
    parentId: string;
    parentName: string;
    linkCode: string;
  }
):
  | {
      ok: true;
      state: FamilyCircleState;
      link: FamilyLinkRecord;
      room: FamilyRoomRecord;
    }
  | { ok: false; error: string } {
  const normalizedCode = normalizeFamilyLinkCode(params.linkCode);
  if (!validateFamilyLinkCode(normalizedCode)) {
    return {
      ok: false,
      error: 'Enter a valid Trusted Link Code in the format TRU-1234.',
    };
  }
  if (params.minorId === params.parentId) {
    return {
      ok: false,
      error: 'A minor account cannot link to itself as a guardian.',
    };
  }
  if (
    state.linkedParent &&
    state.linkedParent.active &&
    state.linkedParent.parentId !== params.parentId
  ) {
    return {
      ok: false,
      error:
        'Single-Guardian Policy: This minor account is already linked to a verified guardian. Unlink the existing guardian before connecting a new one.',
    };
  }

  const nowIso = new Date().toISOString();
  const link: FamilyLinkRecord = {
    id: params.minorId,
    minorId: params.minorId,
    minorName: params.minorName.trim() || DEMO_CHILD_NAME,
    parentId: params.parentId,
    parentName: params.parentName.trim() || DEMO_PARENT_NAME,
    linkCode: normalizedCode,
    linkedAt: nowIso,
    active: true,
  };

  const roomId = buildFamilyRoomId(link.parentId, link.minorId);
  const existingRoom = state.familyRooms.find((r) => r.id === roomId);
  const room: FamilyRoomRecord = existingRoom ?? {
    id: roomId,
    parentId: link.parentId,
    parentName: link.parentName,
    minorId: link.minorId,
    minorName: link.minorName,
    linkCode: normalizedCode,
    messages: [
      {
        id: `fmsg-init-${Date.now()}`,
        roomId,
        parentId: link.parentId,
        minorId: link.minorId,
        senderId: link.parentId,
        senderName: link.parentName,
        senderRole: 'parent',
        text: `Welcome to Trusted Circle (${normalizedCode}). Tap "I'm Safe" when you arrive!`,
        createdAt: nowIso,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextRooms = existingRoom
    ? state.familyRooms
    : [room, ...state.familyRooms];

  return {
    ok: true,
    link,
    room,
    state: {
      ...state,
      role: 'minor',
      activeLinkCode: normalizedCode,
      linkedParent: link,
      familyRooms: nextRooms,
      updatedAt: nowIso,
    },
  };
}

export function appendSafeCheckInToState(
  state: FamilyCircleState,
  record: FamilySafeCheckIn
): FamilyCircleState {
  const deduped = [
    record,
    ...state.safeCheckIns.filter((item) => item.id !== record.id),
  ].slice(0, MAX_STORED_CHECKINS);

  return {
    ...state,
    safeCheckIns: deduped,
    updatedAt: record.createdAt,
  };
}

export function appendFamilyMessageToState(
  state: FamilyCircleState,
  params: {
    roomId: string;
    senderId: string;
    senderName: string;
    senderRole: 'parent' | 'minor';
    text: string;
  }
):
  | { ok: true; state: FamilyCircleState; message: FamilyChatMessage }
  | { ok: false; error: string } {
  const trimmed = params.text.trim().slice(0, 600);
  if (!trimmed) {
    return { ok: false, error: 'Message cannot be empty.' };
  }

  const targetRoom = state.familyRooms.find((r) => r.id === params.roomId);
  if (!targetRoom) {
    return {
      ok: false,
      error: 'Trusted Room not found. Only verified linked circle members may chat here.',
    };
  }

  const isAllowedParent =
    params.senderRole === 'parent' && targetRoom.parentId === params.senderId;
  const isAllowedMinor =
    params.senderRole === 'minor' && targetRoom.minorId === params.senderId;

  if (!isAllowedParent && !isAllowedMinor) {
    return {
      ok: false,
      error: 'Only mutually consented members of this Trusted Room can send messages.',
    };
  }

  const nowIso = new Date().toISOString();
  const message: FamilyChatMessage = {
    id: `fmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    roomId: targetRoom.id,
    parentId: targetRoom.parentId,
    minorId: targetRoom.minorId,
    senderId: params.senderId,
    senderName:
      params.senderName.trim() ||
      (params.senderRole === 'parent' ? targetRoom.parentName : targetRoom.minorName),
    senderRole: params.senderRole,
    text: trimmed,
    createdAt: nowIso,
  };

  const nextRooms = state.familyRooms.map((room) =>
    room.id === targetRoom.id
      ? {
          ...room,
          messages: [...room.messages, message].slice(-MAX_ROOM_MESSAGES),
          updatedAt: nowIso,
        }
      : room
  );

  return {
    ok: true,
    message,
    state: {
      ...state,
      familyRooms: nextRooms,
      updatedAt: nowIso,
    },
  };
}

export async function loadFamilyCircleState(
  userId: string,
  fallbackProfile: Pick<
    UserProfile,
    | 'id'
    | 'displayName'
    | 'isMinor'
    | 'isVerifiedAdult'
    | 'familyRole'
    | 'parentEmailVerified'
    | 'parentVerifiedEmail'
    | 'linkedParentId'
    | 'linkedFamilyCode'
  >
): Promise<FamilyCircleState> {
  const key = `family:${userId || 'local'}`;
  const defaults = createDefaultFamilyCircleState(fallbackProfile);
  const reconcileLocks = (saved: Partial<FamilyCircleState>): FamilyCircleState => {
    const merged: FamilyCircleState = {
      ...defaults,
      ...saved,
      trustedLinks: Array.isArray(saved.trustedLinks)
        ? saved.trustedLinks
        : defaults.trustedLinks,
    };
    // Fail-closed invariant: if locked as minor, NEVER allow isVerifiedAdult to become true
    if (merged.isMinorLocked || merged.role === 'minor' || fallbackProfile.isMinor) {
      return {
        ...merged,
        role: 'minor',
        isMinorLocked: true,
        isVerifiedAdult: false,
        parentEmailVerified: false,
      };
    }
    return {
      ...merged,
      isVerifiedAdult: Boolean(saved.isVerifiedAdult ?? saved.parentEmailVerified ?? defaults.isVerifiedAdult),
      isMinorLocked: false,
    };
  };

  if (!canUseIndexedDb()) {
    const cached = memoryFallbackStore.get(key);
    if (cached) {
      return reconcileLocks(cached);
    }
    memoryFallbackStore.set(key, defaults);
    return defaults;
  }

  try {
    const db = await getFamilyDb();
    const saved = (await db.get(FAMILY_STORE_NAME, key)) as
      | Partial<FamilyCircleState>
      | undefined;
    if (saved && typeof saved === 'object' && Array.isArray(saved.safeCheckIns)) {
      return reconcileLocks(saved);
    }
  } catch {
    // Fallback cleanly to defaults if IndexedDB is blocked in private mode
  }
  return defaults;
}

export async function saveFamilyCircleState(
  userId: string,
  state: FamilyCircleState
): Promise<void> {
  const key = `family:${userId || 'local'}`;
  memoryFallbackStore.set(key, state);
  if (!canUseIndexedDb()) return;
  try {
    const db = await getFamilyDb();
    await db.put(FAMILY_STORE_NAME, state, key);
  } catch {
    // Non-fatal in private browsing contexts
  }
}

export async function clearFamilyCircleState(userId: string): Promise<void> {
  const key = `family:${userId || 'local'}`;
  memoryFallbackStore.delete(key);
  if (!canUseIndexedDb()) return;
  try {
    const db = await getFamilyDb();
    await db.delete(FAMILY_STORE_NAME, key);
  } catch {
    // Non-fatal
  }
}
