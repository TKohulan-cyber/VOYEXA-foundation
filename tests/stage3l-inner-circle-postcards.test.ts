import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, SEED_PLACES, SEED_POSTS } from '../src/data/catalog';
import { buildDigitalPostcardModel } from '../src/lib/digitalPostcard';
import { buildWeeklyDispatch } from '../src/lib/innerCircle';

const ROOT = process.cwd();

describe('Stage 3L — VOYEXA Inner Circle & Vintage Digital Travel Postcards', () => {
  it('deterministically builds an offline Weekly Curated Dispatch with Hidden Gem of the Week, Community Spotlight, and AI Travel Tip', () => {
    const dispatch = buildWeeklyDispatch(
      DESTINATIONS,
      SEED_PLACES,
      SEED_POSTS,
      new Date('2026-11-24T10:00:00Z')
    );

    assert.ok(dispatch.issueNumber > 0);
    assert.ok(dispatch.weekLabel.startsWith('Week of '));
    assert.ok(
      DESTINATIONS.some((d) => d.id === dispatch.hiddenGemDestination.id),
      'Hidden Gem of the Week must come from the 12 editorial destinations'
    );
    assert.ok(dispatch.spotlightPost, 'Community Spotlight must highlight a non-reported post');
    assert.equal(dispatch.spotlightPost?.reported, false);
    assert.ok(
      dispatch.offlineAiTip.length > 30,
      'Offline AI Travel Tip must be populated at $0 cost without network calls'
    );
  });

  it('rotates Hidden Gem of the Week across different calendar weeks', () => {
    const weekA = buildWeeklyDispatch(
      DESTINATIONS,
      SEED_PLACES,
      SEED_POSTS,
      new Date('2026-11-24T10:00:00Z')
    );
    const weekB = buildWeeklyDispatch(
      DESTINATIONS,
      SEED_PLACES,
      SEED_POSTS,
      new Date('2026-12-01T10:00:00Z')
    );

    assert.notEqual(weekA.issueNumber, weekB.issueNumber);
    assert.notEqual(weekA.hiddenGemDestination.id, weekB.hiddenGemDestination.id);
  });

  it('builds a structured offline vintage Digital Postcard model with VOYEXA branding, coordinates, and filename', () => {
    const kyoto = DESTINATIONS.find((d) => d.id === 'kyoto')!;
    const model = buildDigitalPostcardModel({
      destination: kyoto,
      message: 'Morning walks through misty cedar shrines and warm matcha!',
      senderName: 'Kavinda',
      recipientName: 'Amaya',
      referenceDate: new Date('2026-11-24T10:00:00Z'),
    });

    assert.equal(model.brand, 'VOYEXA');
    assert.equal(model.tagline, 'One World. One Platform.');
    assert.equal(model.destinationName, 'Kyoto');
    assert.equal(model.country, 'Japan');
    assert.equal(model.senderName, 'Kavinda');
    assert.equal(model.recipientName, 'Amaya');
    assert.match(model.coordinatesLabel, /°N · .*°E/);
    assert.equal(model.filename, 'voyexa-postcard-kyoto.png');
  });

  it('verifies 100% offline Canvas rendering, VOYEXA stamp, Royal glassmorphic UI, >=44px touch targets, and zero animate-spin', () => {
    const postcardLib = fs.readFileSync(path.join(ROOT, 'src/lib/digitalPostcard.ts'), 'utf8');
    assert.ok(postcardLib.includes("document.createElement('canvas')"));
    assert.ok(postcardLib.includes("canvas.toDataURL('image/png')"));
    assert.ok(postcardLib.includes('VOYEXA POST'));
    assert.ok(postcardLib.includes('PAR AVION'));
    assert.ok(postcardLib.includes('One World. One Platform.'));
    assert.ok(!postcardLib.includes('fetch('), 'Digital Postcard renderer must run 100% offline');

    const innerCircleLib = fs.readFileSync(path.join(ROOT, 'src/lib/innerCircle.ts'), 'utf8');
    assert.ok(!innerCircleLib.includes('fetch('), 'Weekly Dispatch builder must run 100% offline');

    const cardSrc = fs.readFileSync(path.join(ROOT, 'src/components/InnerCircleCard.tsx'), 'utf8');
    assert.ok(cardSrc.includes('Join the VOYEXA Inner Circle'));
    assert.ok(cardSrc.includes('Open Weekly Curated Dispatch'));
    assert.ok(cardSrc.includes('backdrop-blur-md'));
    assert.ok(cardSrc.includes('min-h-[44px]'));
    assert.ok(cardSrc.includes('active:scale-95'));
    assert.ok(!cardSrc.includes('animate-spin'));

    const dispatchModalSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/WeeklyDispatchModal.tsx'),
      'utf8'
    );
    assert.ok(dispatchModalSrc.includes('Hidden Gem of the Week'));
    assert.ok(dispatchModalSrc.includes('Community Spotlight'));
    assert.ok(dispatchModalSrc.includes('AI Travel Tip'));
    assert.ok(dispatchModalSrc.includes('AI Suggestion'));
    assert.ok(dispatchModalSrc.includes('voyexa-shimmer'));
    assert.ok(!dispatchModalSrc.includes('animate-spin'));

    const postcardModalSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/DigitalPostcardModal.tsx'),
      'utf8'
    );
    assert.ok(postcardModalSrc.includes('Download Postcard'));
    assert.ok(postcardModalSrc.includes('backdrop-blur-md'));
    assert.ok(postcardModalSrc.includes('min-h-[44px]'));
    assert.ok(!postcardModalSrc.includes('animate-spin'));
  });

  it('verifies CommunityView, ProfileBusinessView, IndexedDB storage, and Firestore rules/sync wiring for Inner Circle & Postcards', () => {
    const communitySrc = fs.readFileSync(path.join(ROOT, 'src/components/CommunityView.tsx'), 'utf8');
    assert.ok(communitySrc.includes('Send a Postcard'));
    assert.ok(communitySrc.includes('<InnerCircleCard'));

    const profileSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/ProfileBusinessView.tsx'),
      'utf8'
    );
    assert.ok(profileSrc.includes('<InnerCircleCard'));

    const storageSrc = fs.readFileSync(path.join(ROOT, 'src/lib/storage.ts'), 'utf8');
    assert.ok(storageSrc.includes('innerCircle: InnerCircleMembership | null'));

    const rulesSrc = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    assert.ok(rulesSrc.includes('function isValidInnerCircle('));
    assert.ok(rulesSrc.includes("'innerCircle'"));
  });
});
