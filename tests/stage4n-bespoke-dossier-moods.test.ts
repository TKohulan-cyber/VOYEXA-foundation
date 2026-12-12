import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, SEED_PLACES } from '../src/data/catalog';
import {
  BESPOKE_DOSSIERS,
  buildLocalEyesContext,
  buildLocalEyesPrompt,
  destinationMatchesMood,
  EXPLORE_MOODS,
  filterPlacesByMood,
  getDestinationDossier,
  getMoodsForPlace,
  LOCAL_EYES_NON_FABRICATION_DISCLAIMER,
  parseLocalEyesTips,
} from '../src/data/bespokeDossiers';
import { Place } from '../src/types/voyexa';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 4N (1/4): All 12 destinations have complete offline Bespoke Dossiers with neighbourhoods, signature experiences, and mood-structured Where We\'d Book picks', () => {
  const dossierDataSrc = readSrc('src/data/bespokeDossiers.ts');
  assert.equal(
    dossierDataSrc.includes('fetch('),
    false,
    'Bespoke Dossier data catalog must be 100% offline with zero external API calls'
  );

  const placeIds = new Set(SEED_PLACES.map((p) => p.id));

  for (const dest of DESTINATIONS) {
    const dossier = BESPOKE_DOSSIERS[dest.id];
    assert.ok(dossier, `Destination ${dest.name} (${dest.id}) must have a curated Bespoke Dossier`);
    assert.equal(dossier.destinationId, dest.id);
    assert.match(dossier.welcomeHeadline, /^Welcome to /);
    assert.ok(dossier.welcomeIntro.length >= 80, `${dest.name} welcomeIntro must be rich editorial prose`);
    assert.ok(dossier.bestFor.length >= 3, `${dest.name} bestFor must list at least 3 highlights`);
    assert.ok(dossier.bestTimeHeadline.length >= 4);
    assert.ok(dossier.bestTimeDetail.length >= 30);
    assert.ok(
      dossier.neighbourhoods.length >= 4 && dossier.neighbourhoods.length <= 5,
      `${dest.name} must curate 4–5 Neighbourhoods to Know (found ${dossier.neighbourhoods.length})`
    );
    for (const hood of dossier.neighbourhoods) {
      assert.ok(hood.name.length >= 2);
      assert.ok(hood.vibe.length >= 6);
      assert.ok(hood.highlight.length >= 15);
    }
    assert.ok(
      dossier.signatureExperiences.length >= 4,
      `${dest.name} must include at least 4 Signature Experiences`
    );
    assert.ok(
      dossier.whereWedBook.length >= 3,
      `${dest.name} must include 3–4 mood-structured Where We'd Book recommendations`
    );
    for (const pick of dossier.whereWedBook) {
      assert.ok(EXPLORE_MOODS.includes(pick.mood), `Invalid mood ${pick.mood} in ${dest.name}`);
      if (pick.placeId) {
        assert.ok(
          placeIds.has(pick.placeId),
          `Where We'd Book placeId ${pick.placeId} in ${dest.name} must exist in SEED_PLACES`
        );
      }
    }
    assert.deepEqual(getDestinationDossier(dest), dossier);
  }
});

test('Stage 4N (2/4): Curated by Mood filter covers all 5 moods across catalog places and handles custom places deterministically', () => {
  assert.deepEqual(EXPLORE_MOODS, [
    'A Celebration',
    'Rainy Afternoon',
    'Romantic Evening',
    'Hidden Escape',
    'Sunday Morning',
  ]);

  // Every single mood must match published catalog places and destinations
  for (const mood of EXPLORE_MOODS) {
    const matchedPlaces = filterPlacesByMood(SEED_PLACES, mood);
    assert.ok(
      matchedPlaces.length >= 8,
      `Mood "${mood}" should match a rich curated subset of places (found ${matchedPlaces.length})`
    );
    const matchingDests = DESTINATIONS.filter((d) =>
      destinationMatchesMood(d.id, SEED_PLACES, mood)
    );
    assert.ok(
      matchingDests.length >= 5,
      `Mood "${mood}" should match multiple destinations (found ${matchingDests.length})`
    );
  }

  // 'All' returns full unmodified list
  assert.equal(filterPlacesByMood(SEED_PLACES, 'All').length, SEED_PLACES.length);

  // Custom user-submitted place falls back cleanly by category/tier
  const customLuxuryRestaurant: Place = {
    id: 'custom-bistro-1',
    destinationId: 'paris',
    name: 'Custom Bistro',
    category: 'Restaurant',
    description: 'Neighborhood table',
    address: 'Paris',
    latitude: 48.8566,
    longitude: 2.3522,
    website: 'https://example.com',
    openingHours: '19:00–22:30',
    infoSource: 'Community',
    listingStatus: 'Published',
    luxuryTier: 'premium',
  };
  const moods = getMoodsForPlace(customLuxuryRestaurant);
  assert.ok(moods.includes('A Celebration'));
  assert.ok(moods.includes('Romantic Evening'));
});

test('Stage 4N (3/4): AI Local Eyes prompt, parser, and server rules strictly enforce non-fabrication and ephemeral display', () => {
  const kyoto = DESTINATIONS.find((d) => d.id === 'kyoto') ?? DESTINATIONS[0];
  const prompt = buildLocalEyesPrompt(kyoto);
  const context = buildLocalEyesContext(kyoto);

  assert.ok(prompt.includes("Give me 3 insider 'Local Eyes' tips for Kyoto"));
  assert.ok(prompt.includes('hidden escapes'));
  assert.ok(prompt.includes('local rhythms'));
  assert.ok(prompt.includes('best time to visit popular spots'));

  assert.match(context, /STRICT NON-FABRICATION/i);
  assert.match(context, /Do NOT invent specific unverified/i);
  assert.match(LOCAL_EYES_NON_FABRICATION_DISCLAIMER, /ephemeral/i);

  const serverSrc = readSrc('server.ts');
  assert.ok(
    serverSrc.includes('LOCAL EYES INSIDER TIPS'),
    'server.ts must reinforce Local Eyes non-fabrication governance'
  );

  // Parser cleanly splits 3 numbered tips
  const sampleReply =
    'AI Suggestion:\n1. Walk eastern hillside lanes before 07:00 while temple sweeps begin and streets are quiet.\n2. Explore covered merchant arcades during mid-afternoon showers when locals shop for seasonal produce.\n3. Follow riverside paths north at dusk to enjoy calm reflections away from central transit hubs.';
  const tips = parseLocalEyesTips(sampleReply);
  assert.equal(tips.length, 3);
  assert.match(tips[0], /07:00/);
  assert.match(tips[2], /riverside paths/);

  // Ephemeral check: BespokeDossierView must not persist Local Eyes to localStorage or IndexedDB
  const dossierViewSrc = readSrc('src/components/BespokeDossierView.tsx');
  assert.ok(dossierViewSrc.includes('AI Suggestion: Local Eyes'));
  assert.ok(dossierViewSrc.includes('Ask VOYEXA AI for Local Eyes Tips'));
  assert.equal(dossierViewSrc.includes('localStorage'), false);
  assert.equal(dossierViewSrc.includes('saveAppState'), false);
});

test('Stage 4N (4/4): Royal UI/UX hygiene and ExploreView Dossier + Mood integration hold', () => {
  const dossierViewSrc = readSrc('src/components/BespokeDossierView.tsx');
  const exploreSrc = readSrc('src/components/ExploreView.tsx');

  // ExploreView integrates Dossier tab alongside Overview, Heritage, and Culture Coach + Mood filter
  assert.ok(exploreSrc.includes("detailTab === 'dossier'"));
  assert.ok(exploreSrc.includes("detailTab === 'culture'"));
  assert.ok(exploreSrc.includes('<BespokeDossierView'));
  assert.ok(exploreSrc.includes('Curated by Mood'));
  assert.ok(exploreSrc.includes('EXPLORE_MOODS'));

  // BespokeDossierView includes all required editorial sections
  assert.ok(dossierViewSrc.includes('Best For'));
  assert.ok(dossierViewSrc.includes('Best Time'));
  assert.ok(dossierViewSrc.includes('Neighbourhoods to Know'));
  assert.ok(dossierViewSrc.includes('Signature Experiences'));
  assert.ok(dossierViewSrc.includes("Where We&apos;d Book"));

  // Royal UI/UX hygiene
  assert.ok(dossierViewSrc.includes('min-h-[44px]'));
  assert.ok(dossierViewSrc.includes('active:scale-95'));
  assert.ok(dossierViewSrc.includes('tabular-nums'));
  assert.ok(dossierViewSrc.includes('dark:'));
  assert.equal(dossierViewSrc.includes('animate-spin'), false);
  assert.equal(dossierViewSrc.includes('border-l-4'), false);
  assert.equal(dossierViewSrc.includes('window.open'), false);
  assert.equal(dossierViewSrc.includes('dangerouslySetInnerHTML'), false);
});
