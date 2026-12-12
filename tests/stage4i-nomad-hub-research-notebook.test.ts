import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  getNomadSpotsByDestination,
  NOMAD_CHECKIN_OFFLINE_LABEL,
  NOMAD_SPOTS,
  toggleNomadCheckInRecord,
} from '../src/data/nomadSpots';
import {
  decryptResearchNoteFromCloud,
  encryptResearchNoteForCloud,
  formatBibliographyCsv,
  formatBibliographyText,
  parseResearchTags,
  RESEARCH_ERAS,
  RESEARCH_NON_FABRICATION_NOTICE,
} from '../src/lib/researchNotebook';
import { JournalEntry } from '../src/types/voyexa';

const ROOT = process.cwd();

test('Stage 4I: Curated Nomad Hub catalog covers all 12 destinations with offline-labeled check-ins', () => {
  assert.equal(NOMAD_CHECKIN_OFFLINE_LABEL, 'Crowdsourced (Offline)');
  assert.ok(NOMAD_SPOTS.length >= 36, `Expected >=36 Nomad Spots, got ${NOMAD_SPOTS.length}`);

  for (const dest of DESTINATIONS) {
    const spots = getNomadSpotsByDestination(dest.id);
    assert.ok(
      spots.length >= 3,
      `Destination ${dest.id} should have at least 3 curated Nomad Spots, found ${spots.length}`
    );
    for (const spot of spots) {
      assert.ok(spot.wifiRating >= 4.0 && spot.wifiRating <= 5.0);
      assert.ok(spot.wifiLabel.includes('★'));
      assert.ok(spot.noiseLevel === 'Quiet' || spot.noiseLevel === 'Moderate');
      assert.ok(
        spot.powerOutlets === 'Yes' ||
          spot.powerOutlets === 'Limited' ||
          spot.powerOutlets === 'No'
      );
      assert.ok(Number.isFinite(spot.latitude) && Number.isFinite(spot.longitude));
    }
  }

  const sampleSpot = NOMAD_SPOTS[0];
  const checkedIn = toggleNomadCheckInRecord({}, sampleSpot, '2026-11-29T10:00:00Z');
  assert.equal(checkedIn.checkedIn, true);
  assert.equal(checkedIn.next[sampleSpot.id]?.spotId, sampleSpot.id);
  assert.equal(checkedIn.next[sampleSpot.id]?.statusMessage, "I'm working here");

  const checkedOut = toggleNomadCheckInRecord(checkedIn.next, sampleSpot);
  assert.equal(checkedOut.checkedIn, false);
  assert.equal(checkedOut.next[sampleSpot.id], undefined);
});

test("Stage 4I: Researcher's Notebook AES-GCM encryption roundtrip & tag normalization", async () => {
  assert.deepEqual([...RESEARCH_ERAS], ['Ancient', 'Medieval', 'Early Modern', 'Modern']);
  assert.match(RESEARCH_NON_FABRICATION_NOTICE, /never fabricates/i);

  const tags = parseResearchTags('#Architecture, folklore  #ARCHITECTURE, #wood-joinery!!');
  assert.deepEqual(tags, ['#architecture', '#folklore', '#wood-joinery']);

  const original = {
    title: 'Byodoin Timber Joinery Survey',
    body: 'Observed bracket complexes along the east wing cornice without metal fasteners.',
    locationNote: 'Uji District, Kyoto',
    researchMetadata: {
      siteName: 'Byodoin Phoenix Hall',
      era: 'Medieval' as const,
      sourceReference: 'Site Plaque #14 & UNESCO Dossier 688',
      tags: ['#architecture', '#heian'],
    },
  };

  const envelope = await encryptResearchNoteForCloud(original, 'voyexa-field-pass-2026');
  assert.ok(envelope.saltBase64.length > 10);
  assert.ok(envelope.ivBase64.length > 10);
  assert.ok(envelope.ciphertextBase64.length > 20);
  // Ciphertext must never leak plaintext research content
  assert.ok(!envelope.ciphertextBase64.includes('Byodoin'));
  assert.ok(!envelope.ciphertextBase64.includes('UNESCO'));

  const decrypted = await decryptResearchNoteFromCloud(envelope, 'voyexa-field-pass-2026');
  assert.deepEqual(decrypted, original);

  await assert.rejects(
    () => decryptResearchNoteFromCloud(envelope, 'wrong-passphrase'),
    /incorrect passphrase/i
  );
});

test('Stage 4I: Academic Bibliography (.TXT & .CSV) export formats unlocked notes without fabrication', () => {
  const entries: JournalEntry[] = [
    {
      id: 'res-1',
      tripId: 'trip-kyoto',
      title: 'Kiyomizu Stage Cantilever Notes',
      body: 'Measured wooden pillars, noted "kakezukuri" technique.',
      entryDate: '2026-11-28',
      photos: [],
      photoCount: 0,
      isResearchNote: true,
      researchEncrypted: true,
      isLockedResearchNote: false,
      researchMetadata: {
        siteName: 'Kiyomizu-dera',
        era: 'Early Modern',
        sourceReference: 'Architectural Plaque B-2',
        tags: ['#architecture', '#timber'],
      },
      createdAt: '2026-11-28T09:00:00Z',
      updatedAt: '2026-11-28T09:00:00Z',
    },
    {
      id: 'res-locked',
      tripId: 'trip-kyoto',
      title: '[Encrypted Research Note]',
      body: '[Locked]',
      entryDate: '2026-11-29',
      photos: [],
      photoCount: 0,
      isResearchNote: true,
      researchEncrypted: true,
      isLockedResearchNote: true,
      createdAt: '2026-11-29T09:00:00Z',
      updatedAt: '2026-11-29T09:00:00Z',
    },
    {
      id: 'std-1',
      tripId: 'trip-kyoto',
      title: 'Matcha Break',
      body: 'Lovely afternoon tea.',
      entryDate: '2026-11-28',
      photos: [],
      photoCount: 0,
      createdAt: '2026-11-28T15:00:00Z',
      updatedAt: '2026-11-28T15:00:00Z',
    },
  ];

  const txt = formatBibliographyText(entries, 'Kyoto Fieldwork', 'Kyoto');
  assert.match(txt, /VOYEXA RESEARCHER'S NOTEBOOK/);
  assert.match(txt, /Entries: 1/);
  assert.match(txt, /Kiyomizu Stage Cantilever Notes/);
  assert.match(txt, /Kiyomizu-dera/);
  assert.match(txt, /Early Modern/);
  assert.match(txt, /Architectural Plaque B-2/);
  assert.match(txt, /#architecture #timber/);
  assert.ok(!txt.includes('Matcha Break'));
  assert.ok(!txt.includes('[Encrypted Research Note]'));

  const csv = formatBibliographyCsv(entries, 'Kyoto Fieldwork', 'Kyoto');
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2, 'CSV should contain header + 1 unlocked research row');
  assert.match(lines[0], /^Entry Date,Trip,Destination,Title,Site \/ Location,Era,Source \/ Reference,Tags,Field Notes$/);
  assert.match(lines[1], /""kakezukuri""/);
});

test('Stage 4I: UI Royal UX, zero-plaintext Firestore sync, and governance compliance checks', () => {
  const filesToCheck = [
    'src/components/NomadHubExploreCard.tsx',
    'src/components/GlobalMapView.tsx',
    'src/components/ExploreView.tsx',
    'src/components/TripJournalPanel.tsx',
    'src/components/TripsView.tsx',
    'src/lib/firestoreSync.ts',
    'src/App.tsx',
  ];

  for (const rel of filesToCheck) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!content.includes('animate-spin'), `${rel} must not contain animate-spin`);
    assert.ok(!content.includes('border-l-4'), `${rel} must not contain border-l-4`);
    assert.ok(!content.includes('window.open('), `${rel} must not contain window.open`);
  }

  const mapSrc = fs.readFileSync(path.join(ROOT, 'src/components/GlobalMapView.tsx'), 'utf8');
  assert.match(mapSrc, /nomadHub/);
  assert.match(mapSrc, /Nomad Hub/);
  assert.match(mapSrc, /NOMAD_CHECKIN_OFFLINE_LABEL/);

  const exploreSrc = fs.readFileSync(path.join(ROOT, 'src/components/ExploreView.tsx'), 'utf8');
  assert.match(exploreSrc, /missionPersona === 'digital_nomad'/);
  assert.match(exploreSrc, /NomadHubExploreCard/);

  const journalSrc = fs.readFileSync(path.join(ROOT, 'src/components/TripJournalPanel.tsx'), 'utf8');
  assert.match(journalSrc, /Research Mode/);
  assert.match(journalSrc, /Export Bibliography/);
  assert.match(journalSrc, /encryptResearchNoteForCloud/);
  assert.match(journalSrc, /decryptResearchNoteFromCloud/);
  assert.match(journalSrc, /min-h-\[44px\]/);
  assert.match(journalSrc, /active:scale-95/);

  const syncSrc = fs.readFileSync(path.join(ROOT, 'src/lib/firestoreSync.ts'), 'utf8');
  assert.match(syncSrc, /ENCRYPTED_RESEARCH_TITLE_PLACEHOLDER/);
  assert.match(syncSrc, /ENCRYPTED_RESEARCH_BODY_PLACEHOLDER/);

  const rulesSrc = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.match(rulesSrc, /isResearchNote/);
  assert.match(rulesSrc, /researchEncrypted == true/);
  assert.match(rulesSrc, /ciphertextBase64/);

  const blueprintSrc = fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8');
  assert.match(blueprintSrc, /"isResearchNote"/);
  assert.match(blueprintSrc, /"researchEncrypted"/);
});
