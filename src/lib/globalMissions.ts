import {
  GlobalMission,
  MissionAudienceScope,
  MissionPersonaType,
  MissionVisibility,
} from '../types/voyexa';

function computeAgeYears(dobIso: string): number | null {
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

export const MISSION_PERSONA_TYPES: MissionPersonaType[] = [
  'Hiking buddy',
  'Coffee chat',
  'Translation help',
  'Museum walk',
  'Food market tour',
  'Coworking sprint',
];

export const MISSION_VISIBILITIES: MissionVisibility[] = ['Public', 'Connection-Only'];

export const MISSION_CHILD_SAFETY_NOTICE =
  'VOYEXA Child-Safety Policy (Permanent Rule #7): Minor (<18) accounts can only create or join Minor-Only missions. Adult-to-minor mission matching and messaging are permanently blocked server-side (HTTP 403) with zero opt-in bypass.';

export const SEED_GLOBAL_MISSIONS: GlobalMission[] = [
  {
    id: 'mission-kyoto-coffee',
    title: 'Early Morning Matcha & Kamo River Walk',
    description:
      'Looking for 1-2 fellow travellers to grab pour-over coffee near Demachiyanagi and walk the quiet Philosopher’s Path before crowds arrive.',
    destinationId: 'kyoto',
    date: '2026-12-19',
    personaType: 'Coffee chat',
    visibility: 'Public',
    audienceScope: 'adult_only',
    creatorId: 'trav-kenji',
    creatorName: 'Kenji Sato',
    creatorHandle: '@kenji_walks',
    creatorDob: '1991-04-12',
    reported: false,
    reportCount: 0,
    createdAt: '2026-11-26T09:00:00.000Z',
  },
  {
    id: 'mission-ella-hike',
    title: 'Sunrise Trail to Ella Rock',
    description:
      'Moderate-pace morning hike starting from Ella Station. Bring water and light rain layers — great for exchanging trail tips.',
    destinationId: 'ella',
    date: '2026-12-21',
    personaType: 'Hiking buddy',
    visibility: 'Public',
    audienceScope: 'adult_only',
    creatorId: 'trav-kavindi',
    creatorName: 'Kavindi Perera',
    creatorHandle: '@kavindi_trails',
    creatorDob: '1994-09-03',
    reported: false,
    reportCount: 0,
    createdAt: '2026-11-27T07:30:00.000Z',
  },
  {
    id: 'mission-lisbon-translation',
    title: 'Portuguese Menu & Market Translation Help',
    description:
      'Bilingual Lisbon local happy to help visitors navigate Mercado da Ribeira stalls and practice everyday Portuguese phrases over espresso.',
    destinationId: 'lisbon',
    date: '2026-12-23',
    personaType: 'Translation help',
    visibility: 'Public',
    audienceScope: 'adult_only',
    creatorId: 'trav-sofia',
    creatorName: 'Sofia Mendes',
    creatorHandle: '@sofia_lisboa',
    creatorDob: '1989-11-18',
    reported: false,
    reportCount: 0,
    createdAt: '2026-11-28T11:15:00.000Z',
  },
  {
    id: 'mission-marrakech-museum',
    title: 'Medina Architecture & Heritage Courtyard Walk',
    description:
      'Small cultural walk comparing historic riad tilework and Ben Youssef Madrasa details. Connection-focused discussion welcome.',
    destinationId: 'marrakech',
    date: '2026-12-27',
    personaType: 'Museum walk',
    visibility: 'Public',
    audienceScope: 'adult_only',
    creatorId: 'trav-amina',
    creatorName: 'Amina El-Mansouri',
    creatorHandle: '@amina_atlas',
    creatorDob: '1992-06-22',
    reported: false,
    reportCount: 0,
    createdAt: '2026-11-28T16:40:00.000Z',
  },
  {
    id: 'mission-kyoto-youth-sketch',
    title: 'Youth Travel Sketchbook Club (Minor-Only)',
    description:
      'Student travellers under 18 sharing travel sketchbooks and origami tips near Kyoto Station plaza. Strictly Minor-Only cohort.',
    destinationId: 'kyoto',
    date: '2026-12-20',
    personaType: 'Museum walk',
    visibility: 'Public',
    audienceScope: 'minor_only',
    creatorId: 'trav-minor-1',
    creatorName: 'Hana T.',
    creatorHandle: '@hana_sketches',
    creatorDob: '2010-05-14',
    reported: false,
    reportCount: 0,
    createdAt: '2026-11-29T06:00:00.000Z',
  },
];

export interface MissionSafetyCheckResult {
  allowed: boolean;
  statusCode: 200 | 400 | 403;
  code: string;
  message: string;
}

export function isMinorDob(dob: string): boolean | null {
  const age = computeAgeYears(dob);
  if (age === null || age < 0 || age > 130) return null;
  return age < 18;
}

/**
 * Pure fail-closed child-safety check for creating a Global Mission.
 * Minors (<18) may ONLY create 'minor_only' missions; adults (18+) may ONLY create 'adult_only'.
 */
export function checkMissionCreateChildSafety(
  creatorDob: string,
  audienceScope: MissionAudienceScope
): MissionSafetyCheckResult {
  const minor = isMinorDob(creatorDob);
  if (minor === null) {
    return {
      allowed: false,
      statusCode: 400,
      code: 'INVALID_CREATOR_DOB',
      message: 'A valid date of birth is required before posting a mission.',
    };
  }
  if (minor && audienceScope !== 'minor_only') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'CHILD_SAFETY_MINOR_ONLY_REQUIRED',
      message:
        'Blocked by VOYEXA Child-Safety Policy (HTTP 403): Minor (<18) accounts can only create Minor-Only missions.',
    };
  }
  if (!minor && audienceScope === 'minor_only') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
      message:
        'Blocked by VOYEXA Child-Safety Policy (HTTP 403): Adult (18+) accounts cannot create Minor-Only missions.',
    };
  }
  return {
    allowed: true,
    statusCode: 200,
    code: 'MISSION_SAFETY_VERIFIED',
    message: 'Mission creation passed VOYEXA age-cohort safety validation.',
  };
}

/**
 * Pure fail-closed child-safety check for requesting to join a Global Mission.
 * Permanently blocks adult-to-minor and minor-to-adult mission matching with HTTP 403 semantics.
 */
export function checkMissionJoinChildSafety(
  requesterDob: string,
  mission: Pick<GlobalMission, 'creatorDob' | 'audienceScope'>
): MissionSafetyCheckResult {
  const requesterMinor = isMinorDob(requesterDob);
  const creatorMinor = isMinorDob(mission.creatorDob);

  if (requesterMinor === null || creatorMinor === null) {
    return {
      allowed: false,
      statusCode: 400,
      code: 'INVALID_PARTICIPANT_DOB',
      message: 'Age verification is required before joining a mission.',
    };
  }

  if (requesterMinor !== creatorMinor) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
      message:
        'Blocked by VOYEXA Child-Safety Policy (HTTP 403): Adult-to-minor mission matching is permanently blocked with zero opt-in bypass.',
    };
  }

  if (requesterMinor && mission.audienceScope !== 'minor_only') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'CHILD_SAFETY_MINOR_ONLY_REQUIRED',
      message:
        'Blocked by VOYEXA Child-Safety Policy (HTTP 403): Minor (<18) accounts may only join Minor-Only missions.',
    };
  }

  if (!requesterMinor && mission.audienceScope === 'minor_only') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
      message:
        'Blocked by VOYEXA Child-Safety Policy (HTTP 403): Adult (18+) accounts cannot join Minor-Only missions.',
    };
  }

  return {
    allowed: true,
    statusCode: 200,
    code: 'MISSION_SAFETY_VERIFIED',
    message: 'Mission join request passed VOYEXA child-safety validation.',
  };
}

/**
 * Server-side validation call for mission creation (enforces HTTP 403 on the server).
 * Falls back to identical fail-closed local safety check when offline.
 */
export async function validateMissionCreateOnServer(params: {
  title: string;
  description: string;
  destinationId: string;
  date: string;
  personaType: MissionPersonaType;
  visibility: MissionVisibility;
  audienceScope: MissionAudienceScope;
  creatorDob: string;
}): Promise<MissionSafetyCheckResult> {
  const localCheck = checkMissionCreateChildSafety(params.creatorDob, params.audienceScope);
  if (!localCheck.allowed) {
    return localCheck;
  }

  try {
    const res = await fetch('/api/missions/validate-create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json().catch(() => ({}))) as {
      allowed?: boolean;
      code?: string;
      message?: string;
      error?: string;
    };

    if (res.status === 403) {
      return {
        allowed: false,
        statusCode: 403,
        code: data.code || 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
        message:
          data.message ||
          data.error ||
          'Blocked by VOYEXA server-side child-safety policy (HTTP 403).',
      };
    }

    if (!res.ok || data.allowed === false) {
      return {
        allowed: false,
        statusCode: 400,
        code: data.code || 'INVALID_MISSION_PAYLOAD',
        message: data.message || data.error || 'Could not validate mission fields.',
      };
    }

    return {
      allowed: true,
      statusCode: 200,
      code: data.code || 'MISSION_SAFETY_VERIFIED',
      message: data.message || 'Mission validated.',
    };
  } catch {
    // Offline fallback: fail-closed local verification already passed above
    return localCheck;
  }
}

/**
 * Server-side validation call for mission join requests (enforces HTTP 403 on the server).
 * Falls back to identical fail-closed local safety check when offline.
 */
export async function validateMissionJoinOnServer(params: {
  missionId: string;
  creatorDob: string;
  requesterDob: string;
  audienceScope: MissionAudienceScope;
}): Promise<MissionSafetyCheckResult> {
  const localCheck = checkMissionJoinChildSafety(params.requesterDob, {
    creatorDob: params.creatorDob,
    audienceScope: params.audienceScope,
  });
  if (!localCheck.allowed) {
    return localCheck;
  }

  try {
    const res = await fetch('/api/missions/validate-join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json().catch(() => ({}))) as {
      allowed?: boolean;
      code?: string;
      message?: string;
      error?: string;
    };

    if (res.status === 403) {
      return {
        allowed: false,
        statusCode: 403,
        code: data.code || 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
        message:
          data.message ||
          data.error ||
          'Blocked by VOYEXA server-side child-safety policy (HTTP 403).',
      };
    }

    if (!res.ok || data.allowed === false) {
      return {
        allowed: false,
        statusCode: 400,
        code: data.code || 'INVALID_MISSION_JOIN',
        message: data.message || data.error || 'Unable to verify mission join request.',
      };
    }

    return {
      allowed: true,
      statusCode: 200,
      code: data.code || 'MISSION_SAFETY_VERIFIED',
      message: data.message || 'Mission join verified.',
    };
  } catch {
    return localCheck;
  }
}

export interface MissionFormValidationResult {
  valid: boolean;
  error?: string;
  cleaned?: {
    title: string;
    description: string;
    destinationId: string;
    date: string;
    personaType: MissionPersonaType;
    visibility: MissionVisibility;
  };
}

export function validateMissionFormInput(input: {
  title: string;
  description: string;
  destinationId: string;
  date: string;
  personaType: MissionPersonaType;
  visibility: MissionVisibility;
}): MissionFormValidationResult {
  const title = (input.title || '').trim();
  const description = (input.description || '').trim();
  const destinationId = (input.destinationId || '').trim();
  const date = (input.date || '').trim();

  if (title.length < 4 || title.length > 100) {
    return { valid: false, error: 'Mission title must be between 4 and 100 characters.' };
  }
  if (description.length < 10 || description.length > 500) {
    return { valid: false, error: 'Mission description must be between 10 and 500 characters.' };
  }
  if (!destinationId) {
    return { valid: false, error: 'Please select a destination.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { valid: false, error: 'Please select a valid mission date (YYYY-MM-DD).' };
  }

  return {
    valid: true,
    cleaned: {
      title,
      description,
      destinationId,
      date,
      personaType: input.personaType,
      visibility: input.visibility,
    },
  };
}

export interface MissionFilterOptions {
  destinationId: string; // 'all' or destinationId
  date: string; // '' or 'YYYY-MM-DD'
  personaType: 'All' | MissionPersonaType;
}

/**
 * Filters missions by destination, date, persona, connection visibility, and viewer age-cohort safety.
 */
export function filterGlobalMissions(
  missions: GlobalMission[],
  filters: MissionFilterOptions,
  viewer: {
    userId: string;
    dob: string;
    followingIds: string[];
  }
): GlobalMission[] {
  const viewerMinor = isMinorDob(viewer.dob);
  const safeMissions = Array.isArray(missions) ? missions : [];

  return safeMissions
    .filter((mission) => {
      if (!mission) return false;
      // Enforce cohort separation so minors only see minor-only missions and adults never match minors
      if (viewerMinor !== null) {
        const expectedScope: MissionAudienceScope = viewerMinor ? 'minor_only' : 'adult_only';
        if (mission.audienceScope !== expectedScope) return false;
      }

      // Connection-Only visibility: only visible to creator or followers of creator
      if (
        mission.visibility === 'Connection-Only' &&
        mission.creatorId !== viewer.userId &&
        !viewer.followingIds.includes(mission.creatorId)
      ) {
        return false;
      }

      if (filters.destinationId && filters.destinationId !== 'all') {
        if (mission.destinationId !== filters.destinationId) return false;
      }

      if (filters.personaType && filters.personaType !== 'All') {
        if (mission.personaType !== filters.personaType) return false;
      }

      if (filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date)) {
        if (mission.date < filters.date) return false;
      }

      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
