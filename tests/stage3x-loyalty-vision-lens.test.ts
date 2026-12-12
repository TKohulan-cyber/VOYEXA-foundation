import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  awardNewAchievementBadges,
  awardVoyexaCoins,
  COIN_REWARDS,
  COSMETIC_ONLY_NOTICE,
  createDefaultLoyaltyState,
  equipRoyalFrame,
  normalizeLoyaltyState,
  purchaseRoyalFrame,
  ROYAL_FRAMES,
  ROYAL_FRAME_PRICE,
} from '../src/lib/voyexaLoyalty';
import {
  requestVisionLensAnalysis,
  VISION_LENS_MEDICAL_DISCLAIMER,
  VISION_LENS_OFFLINE_MESSAGE,
} from '../src/lib/visionLens';

const ROOT = process.cwd();
const readSource = (relPath: string): string =>
  fs.readFileSync(path.join(ROOT, relPath), 'utf8');

test('Stage 3X: Voyexa Coin rewards (+1 packing, +2 pre-departure, +5 journal, +10 badge) with anti-spam deduplication', () => {
  assert.equal(COIN_REWARDS.PACKING_ITEM, 1);
  assert.equal(COIN_REWARDS.PRE_DEPARTURE_TASK, 2);
  assert.equal(COIN_REWARDS.JOURNAL_ENTRY, 5);
  assert.equal(COIN_REWARDS.BADGE_EARNED, 10);
  assert.match(COSMETIC_ONLY_NOTICE, /cosmetic-only/i);
  assert.match(COSMETIC_ONLY_NOTICE, /never sold for real money/i);

  let state = createDefaultLoyaltyState();
  assert.equal(state.coins, 0);
  assert.equal(state.equippedFrameId, 'none');

  // Packing item (+1)
  const packRes = awardVoyexaCoins(state, COIN_REWARDS.PACKING_ITEM, 'Packed raincoat', 'pack:p1');
  assert.equal(packRes.awarded, true);
  state = packRes.nextState;
  assert.equal(state.coins, 1);

  // Re-toggling same packing item does not farm infinite coins
  const packDup = awardVoyexaCoins(state, COIN_REWARDS.PACKING_ITEM, 'Packed raincoat', 'pack:p1');
  assert.equal(packDup.awarded, false);
  assert.equal(packDup.nextState.coins, 1);

  // Pre-departure task (+2)
  const preRes = awardVoyexaCoins(
    state,
    COIN_REWARDS.PRE_DEPARTURE_TASK,
    'Check passport validity',
    'predep:t1'
  );
  assert.equal(preRes.awarded, true);
  state = preRes.nextState;
  assert.equal(state.coins, 3);

  // Journal entry (+5)
  const journalRes = awardVoyexaCoins(
    state,
    COIN_REWARDS.JOURNAL_ENTRY,
    'Kyoto sunset reflection',
    'journal:j1'
  );
  assert.equal(journalRes.awarded, true);
  state = journalRes.nextState;
  assert.equal(state.coins, 8);

  // Badges earned (+10 each, deduplicated)
  const badgeRes = awardNewAchievementBadges(state, ['first-flight', 'globe-trotter']);
  assert.equal(badgeRes.coinsAwarded, 20);
  assert.deepEqual(badgeRes.newlyAwardedIds, ['first-flight', 'globe-trotter']);
  state = badgeRes.nextState;
  assert.equal(state.coins, 28);
  assert.equal(state.totalEarned, 28);

  const badgeRepeat = awardNewAchievementBadges(state, ['first-flight', 'globe-trotter']);
  assert.equal(badgeRepeat.coinsAwarded, 0);
  assert.equal(badgeRepeat.nextState.coins, 28);
});

test('Stage 3X: Royal Frames Shop (50 coins) purchase, balance enforcement, and equip/unequip lifecycle', () => {
  assert.equal(ROYAL_FRAME_PRICE, 50);
  const frameIds = ROYAL_FRAMES.map((f) => f.id);
  assert.ok(frameIds.includes('royal-gold'));
  assert.ok(frameIds.includes('sapphire-cyan'));
  assert.ok(frameIds.includes('emerald-explorer'));

  let state = createDefaultLoyaltyState();
  state = awardVoyexaCoins(state, 40, 'Earned travel prep coins').nextState;

  // Insufficient balance (<50) must be rejected cleanly
  const tooPoor = purchaseRoyalFrame(state, 'royal-gold');
  assert.equal(tooPoor.ok, false);
  assert.match(tooPoor.error ?? '', /10 more Voyexa Coins/);
  assert.equal(tooPoor.nextState.coins, 40);

  // Equipping an unowned frame must be rejected
  const unownedEquip = equipRoyalFrame(state, 'royal-gold');
  assert.equal(unownedEquip.ok, false);

  // Earn 15 more coins (total 55) and unlock Royal Gold (50 coins)
  state = awardVoyexaCoins(state, 15, 'Journal + badge').nextState;
  const bought = purchaseRoyalFrame(state, 'royal-gold');
  assert.equal(bought.ok, true);
  assert.equal(bought.nextState.coins, 5);
  assert.deepEqual(bought.nextState.unlockedFrameIds, ['royal-gold']);
  assert.equal(bought.nextState.equippedFrameId, 'royal-gold');

  // Duplicate purchase rejected
  const dupBuy = purchaseRoyalFrame(bought.nextState, 'royal-gold');
  assert.equal(dupBuy.ok, false);

  // Switch back to classic ('none') and re-equip unlocked frame
  const unequipped = equipRoyalFrame(bought.nextState, 'none');
  assert.equal(unequipped.ok, true);
  assert.equal(unequipped.nextState.equippedFrameId, 'none');

  const reEquipped = equipRoyalFrame(unequipped.nextState, 'royal-gold');
  assert.equal(reEquipped.ok, true);
  assert.equal(reEquipped.nextState.equippedFrameId, 'royal-gold');

  // normalizeLoyaltyState clamps invalid equippedFrameId back to 'none'
  const sanitized = normalizeLoyaltyState({
    coins: -20,
    unlockedFrameIds: ['royal-gold'],
    equippedFrameId: 'emerald-explorer',
  });
  assert.equal(sanitized.coins, 0);
  assert.equal(sanitized.equippedFrameId, 'none');
});

test('Stage 3X: AI Vision Lens offline fallback & server-side endpoint guardrails', async () => {
  const offlineRes = await requestVisionLensAnalysis({
    imageDataUrl: 'data:image/jpeg;base64,/9j/4AAQ',
    targetLanguage: 'en',
    isOnline: false,
  });
  assert.equal(offlineRes.ok, false);
  if (!offlineRes.ok) {
    assert.equal(offlineRes.offline, true);
    assert.equal(offlineRes.error, VISION_LENS_OFFLINE_MESSAGE);
  }

  const invalidRes = await requestVisionLensAnalysis({
    imageDataUrl: 'https://example.com/not-data-url.jpg',
    targetLanguage: 'en',
    isOnline: true,
  });
  assert.equal(invalidRes.ok, false);
  assert.match(VISION_LENS_MEDICAL_DISCLAIMER, /Non-EHR/i);
  assert.match(VISION_LENS_MEDICAL_DISCLAIMER, /doctor or pharmacist/i);

  const serverSrc = readSource('server.ts');
  assert.match(serverSrc, /app\.post\('\/api\/ai\/vision-lens'/);
  assert.match(serverSrc, /isVisionLensRateLimited/);
  assert.ok(serverSrc.includes('image\\/(?:jpeg|png|webp)'));
  assert.match(serverSrc, /generateGeminiWithFallback/);
  assert.match(serverSrc, /source:\s*'AI Suggestion'/);
  assert.match(serverSrc, /NON-EHR MEDICAL GUARDRAIL/);
  assert.match(serverSrc, /NEVER fabricate, estimate, or invent prices/);
});

test('Stage 3X: Firestore rules, blueprint, IndexedDB storage, and Royal UI/UX wiring verification', () => {
  const rulesSrc = readSource('firestore.rules');
  assert.match(rulesSrc, /function isValidLoyaltyState\(l\)/);
  assert.match(rulesSrc, /'royal-gold', 'sapphire-cyan', 'emerald-explorer'/);
  assert.match(rulesSrc, /\(!\('loyalty' in data\) \|\| isValidLoyaltyState\(data\.loyalty\)\)/);

  const blueprint = JSON.parse(readSource('firebase-blueprint.json'));
  assert.ok(blueprint.entities.UserPrivateProfile.properties.loyalty);

  const storageSrc = readSource('src/lib/storage.ts');
  assert.match(storageSrc, /loyalty:\s*VoyexaLoyaltyState/);
  assert.match(storageSrc, /normalizeLoyaltyState\(stored\.loyalty\)/);

  const syncSrc = readSource('src/lib/firestoreSync.ts');
  assert.match(syncSrc, /basePrivatePayload\.loyalty\s*=/);
  assert.match(syncSrc, /normalizeLoyaltyState\(data\.loyalty\)/);

  const uiFiles = [
    'src/components/RoyalFramedAvatar.tsx',
    'src/components/VoyexaLoyaltyCard.tsx',
    'src/components/AiVisionLensWidget.tsx',
  ];
  for (const file of uiFiles) {
    const src = readSource(file);
    assert.doesNotMatch(src, /animate-spin/, `${file} must not use animate-spin`);
    assert.doesNotMatch(src, /border-l-4/, `${file} must not use border-l-4`);
  }

  const visionWidgetSrc = readSource('src/components/AiVisionLensWidget.tsx');
  assert.match(visionWidgetSrc, /sanitizeImageFile/);
  assert.match(visionWidgetSrc, /capture="environment"/);
  assert.match(visionWidgetSrc, /min-h-\[44px\]/);
  assert.match(visionWidgetSrc, /active:scale-95/);
  assert.match(visionWidgetSrc, /VISION_LENS_OFFLINE_MESSAGE/);

  const loyaltyCardSrc = readSource('src/components/VoyexaLoyaltyCard.tsx');
  assert.match(loyaltyCardSrc, /voyexa-coin-glow/);
  assert.match(loyaltyCardSrc, /motion-reduce:animate-none/);
  assert.match(loyaltyCardSrc, /Royal Frames Shop/);
  assert.match(loyaltyCardSrc, /min-h-\[44px\]/);

  const toolkitSrc = readSource('src/components/OfflineTravelToolkit.tsx');
  assert.match(toolkitSrc, /<AiVisionLensWidget/);

  const profileSrc = readSource('src/components/ProfileBusinessView.tsx');
  assert.match(profileSrc, /<VoyexaLoyaltyCard/);
  assert.match(profileSrc, /<RoyalFramedAvatar/);

  const communitySrc = readSource('src/components/CommunityView.tsx');
  assert.match(communitySrc, /<RoyalFramedAvatar/);

  const appSrc = readSource('src/App.tsx');
  assert.match(appSrc, /COIN_REWARDS\.PACKING_ITEM/);
  assert.match(appSrc, /COIN_REWARDS\.PRE_DEPARTURE_TASK/);
  assert.match(appSrc, /COIN_REWARDS\.JOURNAL_ENTRY/);
  assert.match(appSrc, /awardNewAchievementBadges/);
  assert.match(appSrc, /handlePurchaseRoyalFrame/);
  assert.match(appSrc, /handleEquipRoyalFrame/);
});
