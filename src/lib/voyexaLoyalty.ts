import { RoyalFrameId, VoyexaLoyaltyState } from '../types/voyexa';

export const COIN_REWARDS = {
  PACKING_ITEM: 1,
  PRE_DEPARTURE_TASK: 2,
  JOURNAL_ENTRY: 5,
  BADGE_EARNED: 10,
} as const;

export const ROYAL_FRAME_PRICE = 50;

export const COSMETIC_ONLY_NOTICE =
  'Voyexa Coins and Royal Frames are 100% free, cosmetic-only rewards earned through travel preparation—never sold for real money and never pay-to-win.';

export interface RoyalFrameDefinition {
  id: Exclude<RoyalFrameId, 'none'>;
  name: string;
  tagline: string;
  price: number;
  ringGradientClass: string;
  glowShadowClass: string;
  accentHex: string;
  accentLabelClass: string;
}

export const ROYAL_FRAMES: RoyalFrameDefinition[] = [
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    tagline: 'Gilded sovereign double halo crafted for seasoned world explorers.',
    price: ROYAL_FRAME_PRICE,
    ringGradientClass: 'bg-gradient-to-tr from-[#B45309] via-[#FDE68A] to-[#F59E0B]',
    glowShadowClass: 'shadow-[0_0_18px_rgba(245,158,11,0.45)]',
    accentHex: '#F59E0B',
    accentLabelClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'sapphire-cyan',
    name: 'Sapphire Cyan',
    tagline: 'Signature VOYEXA midnight navy & electric cyan telemetry aura.',
    price: ROYAL_FRAME_PRICE,
    ringGradientClass: 'bg-gradient-to-tr from-[#0B1F3B] via-[#00D4FF] to-[#0284C7]',
    glowShadowClass: 'shadow-[0_0_18px_rgba(0,212,255,0.48)]',
    accentHex: '#00D4FF',
    accentLabelClass: 'text-[#0284C7] dark:text-[#00D4FF]',
  },
  {
    id: 'emerald-explorer',
    name: 'Emerald Explorer',
    tagline: 'Deep highland emerald crest honoring mindful, low-footprint journeys.',
    price: ROYAL_FRAME_PRICE,
    ringGradientClass: 'bg-gradient-to-tr from-[#047857] via-[#6EE7B7] to-[#10B981]',
    glowShadowClass: 'shadow-[0_0_18px_rgba(16,185,129,0.45)]',
    accentHex: '#10B981',
    accentLabelClass: 'text-emerald-700 dark:text-emerald-300',
  },
];

const VALID_FRAME_IDS = new Set<RoyalFrameId>([
  'none',
  'royal-gold',
  'sapphire-cyan',
  'emerald-explorer',
]);

export function isValidRoyalFrameId(val: unknown): val is RoyalFrameId {
  return typeof val === 'string' && VALID_FRAME_IDS.has(val as RoyalFrameId);
}

export function getRoyalFrameById(frameId: RoyalFrameId): RoyalFrameDefinition | null {
  if (frameId === 'none') return null;
  return ROYAL_FRAMES.find((f) => f.id === frameId) ?? null;
}

export function createDefaultLoyaltyState(): VoyexaLoyaltyState {
  return {
    coins: 0,
    totalEarned: 0,
    unlockedFrameIds: [],
    equippedFrameId: 'none',
    awardedBadgeIds: [],
    awardedActionIds: [],
  };
}

export function normalizeLoyaltyState(raw: unknown): VoyexaLoyaltyState {
  const defaults = createDefaultLoyaltyState();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<VoyexaLoyaltyState>;

  const coins =
    typeof obj.coins === 'number' && Number.isFinite(obj.coins)
      ? Math.max(0, Math.min(1_000_000, Math.floor(obj.coins)))
      : 0;
  const totalEarned =
    typeof obj.totalEarned === 'number' && Number.isFinite(obj.totalEarned)
      ? Math.max(coins, Math.min(1_000_000, Math.floor(obj.totalEarned)))
      : coins;

  const unlockedFrameIds: RoyalFrameId[] = Array.isArray(obj.unlockedFrameIds)
    ? Array.from(
        new Set(
          obj.unlockedFrameIds.filter(
            (id): id is RoyalFrameId => isValidRoyalFrameId(id) && id !== 'none'
          )
        )
      ).slice(0, 20)
    : [];

  const candidateEquipped = isValidRoyalFrameId(obj.equippedFrameId)
    ? obj.equippedFrameId
    : 'none';
  const equippedFrameId: RoyalFrameId =
    candidateEquipped === 'none' || unlockedFrameIds.includes(candidateEquipped)
      ? candidateEquipped
      : 'none';

  const awardedBadgeIds = Array.isArray(obj.awardedBadgeIds)
    ? Array.from(
        new Set(obj.awardedBadgeIds.filter((id): id is string => typeof id === 'string' && id.length > 0))
      ).slice(0, 50)
    : [];

  const awardedActionIds = Array.isArray(obj.awardedActionIds)
    ? Array.from(
        new Set(obj.awardedActionIds.filter((id): id is string => typeof id === 'string' && id.length > 0))
      ).slice(-200)
    : [];

  return {
    coins,
    totalEarned,
    unlockedFrameIds,
    equippedFrameId,
    awardedBadgeIds,
    awardedActionIds,
    lastCoinEvent:
      obj.lastCoinEvent &&
      typeof obj.lastCoinEvent.amount === 'number' &&
      typeof obj.lastCoinEvent.reason === 'string' &&
      typeof obj.lastCoinEvent.at === 'string'
        ? obj.lastCoinEvent
        : undefined,
  };
}

export interface AwardCoinsResult {
  nextState: VoyexaLoyaltyState;
  awarded: boolean;
  amountAwarded: number;
}

export function awardVoyexaCoins(
  current: VoyexaLoyaltyState,
  amount: number,
  reason: string,
  dedupKey?: string,
  nowIso: string = new Date().toISOString()
): AwardCoinsResult {
  const safeAmount = Math.max(0, Math.floor(amount));
  if (safeAmount <= 0) {
    return { nextState: current, awarded: false, amountAwarded: 0 };
  }

  if (dedupKey && current.awardedActionIds.includes(dedupKey)) {
    return { nextState: current, awarded: false, amountAwarded: 0 };
  }

  const nextActionIds = dedupKey
    ? [...current.awardedActionIds, dedupKey].slice(-200)
    : current.awardedActionIds;

  return {
    awarded: true,
    amountAwarded: safeAmount,
    nextState: {
      ...current,
      coins: Math.min(1_000_000, current.coins + safeAmount),
      totalEarned: Math.min(1_000_000, current.totalEarned + safeAmount),
      awardedActionIds: nextActionIds,
      lastCoinEvent: {
        amount: safeAmount,
        reason,
        at: nowIso,
      },
    },
  };
}

export function awardNewAchievementBadges(
  current: VoyexaLoyaltyState,
  unlockedBadgeIds: string[],
  nowIso: string = new Date().toISOString()
): { nextState: VoyexaLoyaltyState; newlyAwardedIds: string[]; coinsAwarded: number } {
  const freshIds = Array.from(
    new Set(unlockedBadgeIds.filter((id) => id && !current.awardedBadgeIds.includes(id)))
  );
  if (freshIds.length === 0) {
    return { nextState: current, newlyAwardedIds: [], coinsAwarded: 0 };
  }

  const coinsAwarded = freshIds.length * COIN_REWARDS.BADGE_EARNED;
  return {
    newlyAwardedIds: freshIds,
    coinsAwarded,
    nextState: {
      ...current,
      coins: Math.min(1_000_000, current.coins + coinsAwarded),
      totalEarned: Math.min(1_000_000, current.totalEarned + coinsAwarded),
      awardedBadgeIds: [...current.awardedBadgeIds, ...freshIds].slice(0, 50),
      lastCoinEvent: {
        amount: coinsAwarded,
        reason:
          freshIds.length === 1
            ? 'Travel Achievement badge unlocked'
            : `${freshIds.length} Travel Achievement badges unlocked`,
        at: nowIso,
      },
    },
  };
}

export interface PurchaseFrameResult {
  ok: boolean;
  error?: string;
  nextState: VoyexaLoyaltyState;
  frame?: RoyalFrameDefinition;
}

export function purchaseRoyalFrame(
  current: VoyexaLoyaltyState,
  frameId: Exclude<RoyalFrameId, 'none'>,
  nowIso: string = new Date().toISOString()
): PurchaseFrameResult {
  const frame = getRoyalFrameById(frameId);
  if (!frame) {
    return { ok: false, error: 'Selected Royal Frame does not exist.', nextState: current };
  }
  if (current.unlockedFrameIds.includes(frame.id)) {
    return {
      ok: false,
      error: `${frame.name} is already unlocked in your collection.`,
      nextState: current,
    };
  }
  if (current.coins < frame.price) {
    return {
      ok: false,
      error: `You need ${frame.price - current.coins} more Voyexa Coins to unlock ${frame.name}.`,
      nextState: current,
    };
  }

  return {
    ok: true,
    frame,
    nextState: {
      ...current,
      coins: current.coins - frame.price,
      unlockedFrameIds: [...current.unlockedFrameIds, frame.id],
      equippedFrameId: frame.id,
      lastCoinEvent: {
        amount: -frame.price,
        reason: `Unlocked & equipped ${frame.name} frame`,
        at: nowIso,
      },
    },
  };
}

export function equipRoyalFrame(
  current: VoyexaLoyaltyState,
  frameId: RoyalFrameId
): { ok: boolean; error?: string; nextState: VoyexaLoyaltyState } {
  if (frameId === 'none') {
    return {
      ok: true,
      nextState: { ...current, equippedFrameId: 'none' },
    };
  }
  if (!current.unlockedFrameIds.includes(frameId)) {
    return {
      ok: false,
      error: 'Unlock this Royal Frame with Voyexa Coins before equipping it.',
      nextState: current,
    };
  }
  return {
    ok: true,
    nextState: { ...current, equippedFrameId: frameId },
  };
}
