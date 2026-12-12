import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  buildHeritageThenAndNowPrompt,
  formatHeritageScoreLabel,
  getDestinationHeritageSnapshot,
  getHeritageDestinations,
  HERITAGE_NON_FABRICATION_NOTICE,
} from '../src/lib/historicalHeritage';

test('Stage 4E: All 12 editorial destinations carry rich offline Heritage Snapshots with 1-5 scores and 3-4 historical eras', () => {
  assert.equal(DESTINATIONS.length, 12);
  const heritageDests = getHeritageDestinations(DESTINATIONS);
  assert.equal(heritageDests.length, 12, 'Every editorial destination must include a Heritage Snapshot');

  for (const dest of DESTINATIONS) {
    const snap = getDestinationHeritageSnapshot(dest);
    assert.ok(snap, `Destination ${dest.name} must have heritageSnapshot`);
    assert.ok(snap.era.trim().length >= 8, `${dest.name} era should be descriptive`);
    // 3-4 sentences of rich historical context
    const sentenceCount = snap.context
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean).length;
    assert.ok(
      sentenceCount >= 3 && sentenceCount <= 5,
      `${dest.name} historical context should contain 3-4 sentences (found ${sentenceCount})`
    );
    assert.ok(
      snap.heritageScore >= 1 && snap.heritageScore <= 5 && Number.isInteger(snap.heritageScore),
      `${dest.name} heritageScore must be integer 1..5`
    );
    assert.ok(
      snap.timeline.length >= 3 && snap.timeline.length <= 4,
      `${dest.name} timeline must have 3-4 key eras`
    );
    for (const ev of snap.timeline) {
      assert.ok(ev.era.trim().length >= 3);
      assert.ok(ev.period.trim().length >= 3);
      assert.ok(ev.summary.trim().length >= 20);
    }
  }

  // Spot-check Kyoto heritage details
  const kyoto = DESTINATIONS.find((d) => d.id === 'kyoto');
  assert.ok(kyoto?.heritageSnapshot);
  assert.ok(kyoto.heritageSnapshot.era.includes('Heian Period'));
  assert.equal(kyoto.heritageSnapshot.heritageScore, 5);
  assert.equal(formatHeritageScoreLabel(kyoto.heritageSnapshot.heritageScore), 'Heritage Score 5/5');
  const kyotoEras = kyoto.heritageSnapshot.timeline.map((e) => e.era);
  assert.ok(kyotoEras.includes('Heian Period'));
  assert.ok(kyotoEras.includes('Muromachi Period'));
  assert.ok(kyotoEras.includes('Edo Period'));
  assert.ok(kyotoEras.includes('Modern Era'));
});

test('Stage 4E: AI "Then & Now" prompt and server instructions strictly enforce AI Suggestion & non-fabrication guardrails', () => {
  const kyoto = DESTINATIONS.find((d) => d.id === 'kyoto')!;
  const prompt = buildHeritageThenAndNowPrompt(kyoto);

  assert.ok(prompt.includes('500 years ago'), 'Prompt should ask about 500 years ago');
  assert.ok(prompt.includes('Kyoto'), 'Prompt should include destination name');
  assert.ok(prompt.includes('AI Suggestion'), 'Prompt must enforce AI Suggestion label');
  assert.ok(
    prompt.toLowerCase().includes('general historical knowledge'),
    'Prompt must cite general historical knowledge rather than verified archives'
  );
  assert.ok(
    HERITAGE_NON_FABRICATION_NOTICE.includes('AI Suggestion') &&
      HERITAGE_NON_FABRICATION_NOTICE.toLowerCase().includes('general historical knowledge')
  );

  // Verify server.ts AI Companion system instruction enforces Rule 8 Historical Heritage non-fabrication
  const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
  assert.ok(
    serverSrc.includes('HISTORICAL HERITAGE') &&
      serverSrc.includes('general historical knowledge, not verified archival records'),
    'server.ts must reinforce historical non-fabrication rule in /api/ai/chat'
  );
});

test('Stage 4E: Royal UI/UX standards, Explore Heritage sub-tab, Global Map Historical Timelines layer, and Timeline modal wiring verified', () => {
  const exploreSrc = fs.readFileSync(path.resolve('src/components/ExploreView.tsx'), 'utf8');
  const mapSrc = fs.readFileSync(path.resolve('src/components/GlobalMapView.tsx'), 'utf8');
  const modalSrc = fs.readFileSync(
    path.resolve('src/components/HistoricalTimelineModal.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  // Explore Heritage sub-tab & Show on Map
  assert.ok(exploreSrc.includes("detailTab === 'heritage'"), 'ExploreView should have Heritage sub-tab');
  assert.ok(exploreSrc.includes('Show on Map'), 'ExploreView Heritage tab should include Show on Map button');
  assert.ok(exploreSrc.includes('onShowHeritageOnMap'), 'ExploreView should wire onShowHeritageOnMap');
  assert.ok(
    exploreSrc.includes('Ask VOYEXA AI: What did this place look like 500 years ago?'),
    'ExploreView Heritage tab should include Then & Now AI prompt button'
  );

  // Global Map Historical Timelines layer toggle & gold/amber pins
  assert.ok(mapSrc.includes('Historical Timelines'), 'GlobalMapView must include Historical Timelines toggle');
  assert.ok(mapSrc.includes('historicalTimelines'), 'GlobalMapView must track historicalTimelines layer state');
  assert.ok(mapSrc.includes('createHeritageMarkerIcon'), 'GlobalMapView must render special gold/amber Heritage pins');
  assert.ok(mapSrc.includes('#F59E0B'), 'GlobalMapView must use gold/amber accent for Heritage layer');
  assert.ok(mapSrc.includes('HistoricalTimelineModal'), 'GlobalMapView must render HistoricalTimelineModal on pin click');

  // HistoricalTimelineModal Royal UI/UX checks
  assert.ok(modalSrc.includes('Historical Snapshot'));
  assert.ok(modalSrc.includes('Ask VOYEXA AI: What did this place look like 500 years ago?'));
  assert.ok(modalSrc.includes('HERITAGE_NON_FABRICATION_NOTICE'));
  assert.ok(modalSrc.includes('min-h-[44px]'));
  assert.ok(modalSrc.includes('active:scale-95'));
  assert.ok(!modalSrc.includes('animate-spin'));
  assert.ok(!modalSrc.includes('border-l-4'));
  assert.ok(!modalSrc.includes('window.open'));

  // App wiring between Explore, Global Map, and AI Companion
  assert.ok(appSrc.includes('mapFocusHeritageDestId'));
  assert.ok(appSrc.includes('onShowHeritageOnMap'));
  assert.ok(appSrc.includes('focusHeritageDestinationId={mapFocusHeritageDestId}'));
  assert.ok(appSrc.includes('onAskHeritageAi'));
});
