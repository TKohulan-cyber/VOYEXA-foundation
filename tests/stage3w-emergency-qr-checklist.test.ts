import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  clearPreDepartureTasksForTrip,
  computeChecklistProgress,
  createCustomPreDepartureTask,
  createDefaultPreDepartureTasks,
  DEFAULT_PRE_DEPARTURE_TASK_TITLES,
  MAX_PRE_DEPARTURE_TITLE_LENGTH,
  resetPreDepartureTasksForTrip,
} from '../src/lib/preDepartureChecklist';
import { createDefaultState } from '../src/lib/storage';
import {
  buildEmergencyQrPayload,
  buildTravelIdCardModel,
  EMERGENCY_QR_LABEL,
  EMERGENCY_QR_NOTE,
  generateEmergencyQrDataUrl,
  serializeEmergencyQrPayload,
} from '../src/lib/travelIdCard';
import { EmergencyContact, Trip, UserProfile } from '../src/types/voyexa';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const SAMPLE_PROFILE: UserProfile = {
  id: 'traveller-3w',
  signedIn: true,
  displayName: 'Amaya Senanayake',
  username: '@amaya_private_handle',
  dob: '1993-04-22',
  homeCountry: 'Sri Lanka',
  baseCurrency: 'LKR',
  preferredLanguage: 'en',
  activeMode: 'audience_traveller',
  bio: 'Rail journeys and mountain trails.',
  interests: ['Mountains & Nature', 'History & Culture'],
  profileVisibility: 'Public',
};

const SAMPLE_TRIPS: Trip[] = [
  {
    id: 'trip-ella-3w',
    name: 'Ella Misty Highlands Rail',
    destinationId: 'ella',
    startingLocation: 'Colombo (CMB)',
    departureDate: '2026-12-20',
    returnDate: '2026-12-25',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 900,
    currency: 'USD',
    interests: ['Mountains & Nature'],
    notes: 'Highland tea country route.',
    createdAt: '2026-11-01T00:00:00.000Z',
  },
];

const SAMPLE_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'ec-3w',
    name: 'Ruwan Senanayake',
    relationship: 'Brother',
    phone: '+94 77 555 0144',
    email: 'ruwan.private@example.com',
  },
];

test('Stage 3W.1 — Offline Emergency QR encodes exact Non-EHR JSON and strictly excludes DOB/email/symptoms', async () => {
  assert.equal(EMERGENCY_QR_NOTE, 'VOYEXA Non-EHR Emergency ID');
  assert.equal(EMERGENCY_QR_LABEL, 'Scan for Emergency Contact (Offline)');

  const model = buildTravelIdCardModel({
    profile: SAMPLE_PROFILE,
    authPhotoUrl: null,
    trips: SAMPLE_TRIPS,
    destinations: DESTINATIONS,
    vibeAnswers: { landscape: 'mountains', style: 'adventure', budget: 'moderate' },
    emergencyContacts: SAMPLE_EMERGENCY_CONTACTS,
  });

  const payload = buildEmergencyQrPayload(model);
  assert.deepEqual(Object.keys(payload).sort(), [
    'emergencyContactName',
    'emergencyContactPhone',
    'name',
    'note',
  ]);
  assert.equal(payload.name, 'Amaya Senanayake');
  assert.equal(payload.emergencyContactName, 'Ruwan Senanayake');
  assert.equal(payload.emergencyContactPhone, '+94 77 555 0144');
  assert.equal(payload.note, 'VOYEXA Non-EHR Emergency ID');

  const json = serializeEmergencyQrPayload(model);
  const parsed = JSON.parse(json) as Record<string, unknown>;
  assert.equal(parsed.note, 'VOYEXA Non-EHR Emergency ID');
  assert.ok(!json.includes('1993-04-22'), 'QR JSON must never contain DOB');
  assert.ok(!json.includes('ruwan.private@example.com'), 'QR JSON must never contain email');
  assert.ok(!json.includes('@amaya_private_handle'), 'QR JSON must never contain handle');
  assert.ok(!('symptoms' in parsed), 'QR JSON must never contain clinical symptoms');
  assert.ok(!('dob' in parsed), 'QR JSON must never contain dob');
  assert.ok(!('email' in parsed), 'QR JSON must never contain email');

  // Verify 100% client-side offline PNG QR generation works in Node/Canvas-free runtime
  const qrDataUrl = await generateEmergencyQrDataUrl(model, 196);
  assert.ok(qrDataUrl.startsWith('data:image/png;base64,'), 'QR generator must emit offline PNG data URL');
  assert.ok(qrDataUrl.length > 200, 'QR PNG payload must be non-empty');
});

test('Stage 3W.2 — Smart Pre-Departure Checklist seeds 6 default tasks, supports custom tasks, and computes progress', () => {
  assert.equal(DEFAULT_PRE_DEPARTURE_TASK_TITLES.length, 6);
  assert.deepEqual([...DEFAULT_PRE_DEPARTURE_TASK_TITLES], [
    'Check passport validity (6+ months)',
    'Buy travel insurance',
    'Download offline maps',
    'Book airport transfer',
    'Notify bank of travel dates',
    'Print/save travel documents to Vault',
  ]);

  const seeded = createDefaultPreDepartureTasks('trip-ella-3w', 'uid-amaya');
  assert.equal(seeded.length, 6);
  seeded.forEach((task, idx) => {
    assert.equal(task.tripId, 'trip-ella-3w');
    assert.equal(task.ownerId, 'uid-amaya');
    assert.equal(task.completed, false);
    assert.equal(task.isDefault, true);
    assert.equal(task.sortOrder, idx);
    assert.match(task.id, /^[a-zA-Z0-9._-]+$/, 'Task ID must satisfy Firestore isValidId regex');
  });

  // Toggle 3 tasks and confirm exact "3/6 Tasks Completed" progress
  const halfDone = seeded.map((t, i) => (i < 3 ? { ...t, completed: true } : t));
  const progress = computeChecklistProgress(halfDone);
  assert.equal(progress.completed, 3);
  assert.equal(progress.total, 6);
  assert.equal(progress.percent, 50);
  assert.equal(progress.label, '3/6 Tasks Completed');

  // Custom task creation, whitespace rejection, and 140-char clamping
  assert.equal(createCustomPreDepartureTask('trip-ella-3w', '   ', seeded), null);
  const longTitle = 'A'.repeat(200);
  const custom = createCustomPreDepartureTask('trip-ella-3w', `  ${longTitle}  `, seeded, 'uid-amaya');
  assert.ok(custom);
  assert.equal(custom.title.length, MAX_PRE_DEPARTURE_TITLE_LENGTH);
  assert.equal(custom.isDefault, false);
  assert.equal(custom.sortOrder, 6);
  assert.match(custom.id, /^[a-zA-Z0-9._-]+$/);

  // Storage defaults seed the default Kyoto trip automatically
  const defaults = createDefaultState();
  assert.equal(defaults.preDepartureTasks.length, 6);
  assert.equal(defaults.preDepartureTasks[0].tripId, defaults.trips[0].id);
});

test('Stage 3W.3 — Firestore blueprint, hardened rules, and cloud sync stay strictly synchronized', () => {
  const blueprint = JSON.parse(readSrc('firebase-blueprint.json')) as {
    entities: Record<string, unknown>;
    firestore: Record<string, unknown>;
  };
  assert.ok('PreDepartureTaskRecord' in blueprint.entities);
  assert.ok('/users/{userId}/preDepartureTasks/{taskId}' in blueprint.firestore);

  const rules = readSrc('firestore.rules');
  assert.ok(rules.includes('function isValidPreDepartureTask(data)'));
  assert.ok(rules.includes('match /preDepartureTasks/{taskId}'));
  assert.ok(rules.includes("affectedKeys().hasOnly(['title', 'completed', 'sortOrder', 'updatedAt'])"));

  const syncSrc = readSrc('src/lib/firestoreSync.ts');
  assert.ok(syncSrc.includes('export async function savePreDepartureTaskToCloud'));
  assert.ok(syncSrc.includes('export async function deletePreDepartureTaskFromCloud'));
  assert.ok(syncSrc.includes("collection(db, 'users', user.uid, 'preDepartureTasks')"));
});

test('Stage 3W.4 — Royal UI/UX standards and complete wiring for Offline QR & Pre-Departure Checklist', () => {
  const travelIdLibSrc = readSrc('src/lib/travelIdCard.ts');
  const travelIdModalSrc = readSrc('src/components/TravelIdCardModal.tsx');
  const checklistCardSrc = readSrc('src/components/PreDepartureChecklistCard.tsx');
  const tripsSrc = readSrc('src/components/TripsView.tsx');
  const appSrc = readSrc('src/App.tsx');

  // Offline QR embedded in Canvas + modal label
  assert.ok(travelIdLibSrc.includes('generateEmergencyQrDataUrl'));
  assert.ok(travelIdLibSrc.includes('Scan for Emergency Contact (Offline)'));
  assert.ok(travelIdModalSrc.includes('model.qrLabel'));

  // Royal UI/UX hygiene & check-off scaling/color animations on PreDepartureChecklistCard
  const cssSrc = readSrc('src/index.css');
  assert.ok(!checklistCardSrc.includes('animate-spin'), 'Checklist must not use animate-spin');
  assert.ok(!checklistCardSrc.includes('border-l-4'), 'Checklist must not use border-l-4');
  assert.ok(checklistCardSrc.includes('min-h-[44px]'), 'Checklist must enforce >=44px touch targets');
  assert.ok(checklistCardSrc.includes('active:scale-95'), 'Checklist must include tactile feedback');
  assert.ok(checklistCardSrc.includes('tabular-nums'), 'Progress ring must use tabular numerals');
  assert.ok(checklistCardSrc.includes('voyexa-checklist-box-checked'), 'Checkbox must animate scale and glow when checked');
  assert.ok(checklistCardSrc.includes('voyexa-checklist-row-checked'), 'Row must animate color flash when checked');
  assert.ok(checklistCardSrc.includes('voyexa-check-stroke'), 'Checkmark must animate smoothly when checked');
  assert.ok(cssSrc.includes('@keyframes voyexaChecklistPop'), 'index.css must define checklist pop keyframe');
  assert.ok(cssSrc.includes('@keyframes voyexaChecklistRowFlash'), 'index.css must define checklist row color flash keyframe');

  // Full Trip Workspace + App wiring
  assert.ok(tripsSrc.includes('<PreDepartureProgressRing'));
  assert.ok(tripsSrc.includes('<PreDepartureChecklistPanel'));
  assert.ok(tripsSrc.includes("setWorkspaceTab('checklist')"));
  assert.ok(appSrc.includes('createDefaultPreDepartureTasks'));
  assert.ok(appSrc.includes('savePreDepartureTaskToCloud'));
  assert.ok(appSrc.includes('deletePreDepartureTaskFromCloud'));
  assert.ok(appSrc.includes('onPreDepartureTasks:'));
});

test('Stage 3W.5 — Pre-Departure Checklist clear & reset helpers and accessible confirmation dialog', () => {
  const tripATasks = createDefaultPreDepartureTasks('trip-a', 'uid-1').map((t, idx) =>
    idx < 2 ? { ...t, completed: true } : t
  );
  const customTask = createCustomPreDepartureTask('trip-a', 'Reserve JR Pass', tripATasks, 'uid-1');
  assert.ok(customTask);
  const tripBTasks = createDefaultPreDepartureTasks('trip-b', 'uid-1');
  const combined = [...tripATasks, customTask, ...tripBTasks];

  // Clear removes only trip-a tasks and leaves trip-b intact
  const cleared = clearPreDepartureTasksForTrip(combined, 'trip-a');
  assert.equal(cleared.removedTaskIds.length, 7);
  assert.equal(cleared.nextTasks.length, 6);
  assert.ok(cleared.nextTasks.every((t) => t.tripId === 'trip-b'));

  // Reset restores 6 unchecked defaults for trip-a, deletes only the custom task ID, preserves trip-b
  const reset = resetPreDepartureTasksForTrip(combined, 'trip-a', 'uid-1');
  assert.deepEqual(reset.removedTaskIds, [customTask.id]);
  assert.equal(reset.seededTasks.length, 6);
  assert.ok(reset.seededTasks.every((t) => t.completed === false && t.isDefault === true));
  const resetTripA = reset.nextTasks.filter((t) => t.tripId === 'trip-a');
  const resetTripB = reset.nextTasks.filter((t) => t.tripId === 'trip-b');
  assert.equal(resetTripA.length, 6);
  assert.equal(resetTripB.length, 6);

  // Confirmation dialog UI & wiring checks
  const checklistCardSrc = readSrc('src/components/PreDepartureChecklistCard.tsx');
  const tripsSrc = readSrc('src/components/TripsView.tsx');
  const appSrc = readSrc('src/App.tsx');

  assert.ok(checklistCardSrc.includes('role="alertdialog"'), 'Confirmation dialog must use role="alertdialog"');
  assert.ok(checklistCardSrc.includes('aria-modal="true"'), 'Confirmation dialog must declare aria-modal="true"');
  assert.ok(checklistCardSrc.includes('Reset Pre-Departure Checklist?'), 'Confirmation dialog must confirm reset');
  assert.ok(checklistCardSrc.includes('Clear All Checklist Items?'), 'Confirmation dialog must confirm clear all');
  assert.ok(!checklistCardSrc.includes('window.confirm'), 'Must use custom dialog instead of window.confirm');
  assert.ok(tripsSrc.includes('onClearPreDepartureTasks'), 'TripsView must forward onClearPreDepartureTasks');
  assert.ok(tripsSrc.includes('onResetPreDepartureTasks'), 'TripsView must forward onResetPreDepartureTasks');
  assert.ok(appSrc.includes('handleClearPreDepartureTasks'), 'App must wire handleClearPreDepartureTasks');
  assert.ok(appSrc.includes('handleResetPreDepartureTasks'), 'App must wire handleResetPreDepartureTasks');
});

