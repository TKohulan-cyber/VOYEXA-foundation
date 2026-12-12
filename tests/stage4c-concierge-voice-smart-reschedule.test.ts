import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CONCIERGE_VOICE_PITCH,
  CONCIERGE_VOICE_RATE,
  CONCIERGE_VOICE_UNSUPPORTED_TOAST,
  resolveConciergeSpeechLang,
  selectCalmConciergeVoice,
  speakConciergeResponse,
  stripMarkdownForSpeech,
} from '../src/lib/conciergeVoice';
import {
  buildRescheduleDiff,
  classifyStopVenueSetting,
  computeOfflineLocalWeatherReschedule,
  findNextSunnyDayNumber,
  selectStopsForWeatherReschedule,
} from '../src/lib/weatherRescheduler';
import { ItineraryItem, Place, WeatherSnapshot } from '../src/types/voyexa';

const ROOT = process.cwd();
const readSource = (relPath: string): string =>
  fs.readFileSync(path.join(ROOT, relPath), 'utf8');

test('Stage 4C — Concierge Voice strips Markdown cleanly, selects calm voice, and handles unsupported browsers gracefully', () => {
  const markdownInput = [
    '## **Kyoto Rainy Day Plan**',
    '- Visit **Kyoto National Museum** (*indoor galleries*)',
    '- Try `Nishiki Market` & [Tea Ceremony Guide](https://example.com/tea)',
    '- "Arigatou gozaimasu" (Thank you) [ja-JP]',
    '---',
    '> Enjoy a calm afternoon.',
  ].join('\n');

  const stripped = stripMarkdownForSpeech(markdownInput);
  assert.ok(!stripped.includes('**'), 'Should strip bold asterisks');
  assert.ok(!stripped.includes('*'), 'Should strip italic asterisks');
  assert.ok(!stripped.includes('#'), 'Should strip markdown headings');
  assert.ok(!stripped.includes('`'), 'Should strip inline code backticks');
  assert.ok(!stripped.includes('https://'), 'Should strip raw URLs');
  assert.ok(!stripped.includes('[ja-JP]'), 'Should strip BCP-47 bracket tags');
  assert.ok(stripped.includes('Kyoto Rainy Day Plan'));
  assert.ok(stripped.includes('Kyoto National Museum'));
  assert.ok(stripped.includes('Tea Ceremony Guide'));
  assert.ok(stripped.includes('Enjoy a calm afternoon.'));

  // Calm pacing settings
  assert.ok(CONCIERGE_VOICE_RATE > 0.7 && CONCIERGE_VOICE_RATE < 1.0);
  assert.ok(CONCIERGE_VOICE_PITCH >= 1.0 && CONCIERGE_VOICE_PITCH <= 1.15);
  assert.equal(resolveConciergeSpeechLang('ja'), 'ja-JP');
  assert.equal(resolveConciergeSpeechLang('en'), 'en-US');

  // Calm voice preference ranking
  const mockVoices = [
    { name: 'Generic Robot', lang: 'en-US', localService: true } as SpeechSynthesisVoice,
    { name: 'Samantha (Enhanced)', lang: 'en-US', localService: true } as SpeechSynthesisVoice,
    { name: 'Kyoko', lang: 'ja-JP', localService: true } as SpeechSynthesisVoice,
  ];
  const chosenEn = selectCalmConciergeVoice(mockVoices, 'en-US');
  assert.equal(chosenEn?.name, 'Samantha (Enhanced)');
  const chosenJa = selectCalmConciergeVoice(mockVoices, 'ja-JP');
  assert.equal(chosenJa?.name, 'Kyoko');

  // Headless / unsupported browser gracefully returns exact toast copy without throwing
  const result = speakConciergeResponse('**Hello traveller**');
  assert.equal(result.ok, false);
  assert.equal(result.error, CONCIERGE_VOICE_UNSUPPORTED_TOAST);
  assert.equal(result.error, 'Voice playback not supported on this browser');
});

test('Stage 4C — Smart Weather Rescheduler classifies indoor/outdoor stops, finds next sunny day, and strictly enforces non-fabrication', () => {
  const samplePlaces: Place[] = [
    {
      id: 'p-bamboo',
      destinationId: 'kyoto',
      name: 'Arashiyama Bamboo Grove',
      category: 'Attraction',
      description: 'Scenic outdoor forest walking path',
      address: 'Ukyo Ward, Kyoto',
      latitude: 35.017,
      longitude: 135.6713,
      website: '',
      openingHours: 'Open 24h',
      infoSource: 'Editorial',
      listingStatus: 'Published',
    },
    {
      id: 'p-museum',
      destinationId: 'kyoto',
      name: 'Kyoto National Museum',
      category: 'Attraction',
      description: 'Historic indoor art and heritage museum galleries',
      address: 'Higashiyama Ward, Kyoto',
      latitude: 34.99,
      longitude: 135.773,
      website: '',
      openingHours: '09:30–17:00',
      infoSource: 'Editorial',
      listingStatus: 'Published',
    },
    {
      id: 'p-ramen',
      destinationId: 'kyoto',
      name: 'Gion Traditional Ramen House',
      category: 'Restaurant',
      description: 'Warm local dining',
      address: 'Gion, Kyoto',
      latitude: 35.0037,
      longitude: 135.7756,
      website: '',
      openingHours: '11:00–22:00',
      infoSource: 'Editorial',
      listingStatus: 'Published',
    },
    {
      id: 'p-gem',
      destinationId: 'kyoto',
      name: 'Philosopher Path Hidden Viewpoint',
      category: 'Hidden Gem',
      description: 'Quiet outdoor canal stroll',
      address: 'Sakyo Ward, Kyoto',
      latitude: 35.0268,
      longitude: 135.7955,
      website: '',
      openingHours: 'Dawn–Dusk',
      infoSource: 'Community',
      listingStatus: 'Published',
    },
  ];

  const items: ItineraryItem[] = [
    {
      id: 'stop-outdoor-1',
      tripId: 'trip-kyoto',
      placeId: 'p-bamboo',
      title: 'Arashiyama Bamboo Grove',
      itemType: 'Attraction',
      dayNumber: 1,
      sortOrder: 0,
      startTime: '09:00',
      notes: 'Early morning walk',
    },
    {
      id: 'stop-outdoor-2',
      tripId: 'trip-kyoto',
      placeId: 'p-gem',
      title: 'Philosopher Path Hidden Viewpoint',
      itemType: 'Activity',
      dayNumber: 1,
      sortOrder: 1,
      startTime: '14:00',
      notes: 'Canal trail walk',
    },
    {
      id: 'stop-indoor-1',
      tripId: 'trip-kyoto',
      placeId: 'p-museum',
      title: 'Kyoto National Museum',
      itemType: 'Attraction',
      dayNumber: 2,
      sortOrder: 0,
      startTime: '10:00',
      notes: 'Indoor gallery tour',
    },
    {
      id: 'stop-indoor-2',
      tripId: 'trip-kyoto',
      placeId: 'p-ramen',
      title: 'Gion Traditional Ramen House',
      itemType: 'Meal',
      dayNumber: 2,
      sortOrder: 1,
      startTime: '13:00',
      notes: 'Warm lunch',
    },
  ];

  // Indoor vs Outdoor classification accuracy
  assert.equal(classifyStopVenueSetting(items[0], samplePlaces).setting, 'outdoor');
  assert.equal(classifyStopVenueSetting(items[1], samplePlaces).setting, 'outdoor');
  assert.equal(classifyStopVenueSetting(items[2], samplePlaces).setting, 'indoor');
  assert.equal(classifyStopVenueSetting(items[3], samplePlaces).setting, 'indoor');

  // Next sunny day skips rainy Day 1 (code 63) and picks clear Day 2 (code 1)
  const weather: WeatherSnapshot = {
    destinationId: 'kyoto',
    source: 'Open-Meteo',
    fetchedAt: '2026-11-28T10:00:00Z',
    temperatureC: 16,
    weatherCode: 63,
    windKmh: 12,
    daily: {
      time: ['2026-12-01', '2026-12-02', '2026-12-03'],
      temperature_2m_max: [17, 19, 18],
      temperature_2m_min: [10, 11, 10],
      weather_code: [63, 1, 0],
    },
  };
  const nextSunny = findNextSunnyDayNumber({
    rainyDayNumber: 1,
    totalTripDays: 3,
    weather,
  });
  assert.equal(nextSunny, 2);

  // Single-day trip returns null targetSunnyDayNumber gracefully
  assert.equal(
    findNextSunnyDayNumber({ rainyDayNumber: 1, totalTripDays: 1, weather }),
    null
  );

  const { scopedItems, inputStops, classificationsById } = selectStopsForWeatherReschedule({
    allTripItems: items,
    rainyDayNumber: 1,
    targetSunnyDayNumber: 2,
    places: samplePlaces,
  });
  assert.equal(scopedItems.length, 4);

  // Offline local rule swaps indoor stops to rainy Day 1 and outdoor stops to sunny Day 2
  const offlinePlan = computeOfflineLocalWeatherReschedule({
    stops: inputStops,
    rainyDayNumber: 1,
    targetSunnyDayNumber: 2,
  });

  // Inject a fabricated stop ID AND omit one stop to prove buildRescheduleDiff enforces strict non-fabrication & 100% conservation
  const tamperedProposedPlan = [
    ...offlinePlan.rescheduledStops.slice(0, 3),
    {
      id: 'fabricated-hallucinated-stop-999',
      dayNumber: 1,
      startTime: '16:00',
      sortOrder: 99,
      reason: 'Invented café',
    },
  ];

  const diff = buildRescheduleDiff({
    scopedItems,
    proposedPlan: tamperedProposedPlan,
    classificationsById,
    rainyDayNumber: 1,
    targetSunnyDayNumber: 2,
    totalTripDays: 3,
  });

  assert.equal(diff.updatedItems.length, 4, 'Must preserve exact 4 original stops with zero fabricated items');
  assert.ok(
    !diff.updatedItems.some((i) => i.id === 'fabricated-hallucinated-stop-999'),
    'Must reject any hallucinated stop ID'
  );
  // Original titles & notes remain untouched
  for (const orig of items) {
    const updated = diff.updatedItems.find((u) => u.id === orig.id);
    assert.ok(updated, `Missing original stop ${orig.id}`);
    assert.equal(updated.title, orig.title);
    assert.equal(updated.notes, orig.notes);
    assert.equal(updated.itemType, orig.itemType);
  }
  assert.ok(diff.movedAcrossDaysCount >= 2, 'Should shift indoor/outdoor stops across days');
  assert.equal(diff.beforeByDay.length, 2);
  assert.equal(diff.afterByDay.length, 2);
});

test('Stage 4C — Server route security, rate limiting, non-fabrication validation, and Royal UI/UX wiring stay synchronized', () => {
  const serverSrc = readSource('server.ts');
  const aiDrawerSrc = readSource('src/components/AiConciergeDrawer.tsx');
  const tripsViewSrc = readSource('src/components/TripsView.tsx');
  const modalSrc = readSource('src/components/SmartWeatherRescheduleModal.tsx');
  const appSrc = readSource('src/App.tsx');
  const voiceLibSrc = readSource('src/lib/conciergeVoice.ts');
  const reschedLibSrc = readSource('src/lib/weatherRescheduler.ts');

  // Server-side /api/ai/reschedule rate-limited, Zod-validated, and ID-allowlisted
  assert.ok(serverSrc.includes("app.post('/api/ai/reschedule'"));
  assert.ok(serverSrc.includes('isRescheduleRateLimited'));
  assert.ok(serverSrc.includes('RescheduleReqSchema.safeParse'));
  assert.ok(serverSrc.includes('STRICT NON-FABRICATION RULES'));

  // Zero @google/genai client-side imports
  assert.ok(!voiceLibSrc.includes('@google/genai'));
  assert.ok(!reschedLibSrc.includes('@google/genai'));
  assert.ok(!modalSrc.includes('@google/genai'));

  // Concierge Voice native TTS wiring in AI Drawer & Co-Pilot
  assert.ok(voiceLibSrc.includes('window.speechSynthesis'));
  assert.ok(aiDrawerSrc.includes('speakConciergeResponse'));
  assert.ok(aiDrawerSrc.includes('stopConciergeSpeech'));
  assert.ok(aiDrawerSrc.includes('handleToggleSpeakTurn'));
  assert.ok(aiDrawerSrc.includes('animate-pulse'));
  assert.ok(aiDrawerSrc.includes('CONCIERGE_VOICE_UNSUPPORTED_TOAST'));

  // Smart Reschedule wiring in Weather Alert Banner, Modal, and App persistence
  assert.ok(tripsViewSrc.includes('Smart Reschedule'));
  assert.ok(tripsViewSrc.includes('SmartWeatherRescheduleModal'));
  assert.ok(modalSrc.includes('Before'));
  assert.ok(modalSrc.includes('After'));
  assert.ok(modalSrc.includes('Apply New Itinerary'));
  assert.ok(appSrc.includes('handleApplyRescheduledItineraryItems'));
  assert.ok(appSrc.includes('onApplyRescheduledItems={handleApplyRescheduledItineraryItems}'));

  // Royal UI/UX discipline on new Stage 4C UI
  assert.ok(!modalSrc.includes('animate-spin'), 'SmartWeatherRescheduleModal must not use animate-spin');
  assert.ok(!modalSrc.includes('border-l-4'), 'SmartWeatherRescheduleModal must not use border-l-4');
  assert.ok(!modalSrc.includes('window.open'), 'SmartWeatherRescheduleModal must not use window.open');
  assert.ok(modalSrc.includes('min-h-[44px]') && modalSrc.includes('min-h-[48px]'));
  assert.ok(modalSrc.includes('active:scale-95'));
  assert.ok(modalSrc.includes('tabular-nums'));
});
