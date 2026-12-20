/**
 * Stage 3M Automated Verification Suite:
 * The Royal Cultural Concierge & Shared Group Trip Voting
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCulturalQuickPrompts,
  extractSpeakablePhrases,
  getAllOfflineCulturalGuides,
  getOfflineCulturalGuide,
  isSpeechSynthesisSupported,
  resolveDestinationSpeechLang,
  speakLocalPhrase,
} from '../src/lib/culturalConcierge';

const ROOT = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Stage 3M — Royal Cultural Concierge & Shared Group Trip Voting', () => {
  it('extractSpeakablePhrases parses quoted, bold, and BCP-47 tagged AI phrases and deduplicates cleanly', () => {
    const aiSample = [
      'AI Suggestion — Dining etiquette in Kyoto:',
      '- Tipping is not customary in Japan.',
      '- **Pro Tip**: Carry small coins for shrine offerings.',
      '- "Konnichiwa" (Hello / Good afternoon) [ja-JP]',
      '- "Arigatou gozaimasu" (Thank you very much) [ja-JP]',
      '- "Ikura desu ka?" (ja-JP) — How much is this?',
      '- **Sumimasen** — Excuse me [ja-JP]',
      '- "Konnichiwa" (Hello duplicate) [ja-JP]',
    ].join('\n');

    const phrases = extractSpeakablePhrases(aiSample, 'en-US');
    assert.equal(phrases.length, 4, 'Should extract 4 unique language-tagged phrases and ignore untagged tips');
    assert.equal(phrases[0].phrase, 'Konnichiwa');
    assert.equal(phrases[0].lang, 'ja-JP');
    assert.equal(phrases[1].phrase, 'Arigatou gozaimasu');
    assert.equal(phrases[2].phrase, 'Ikura desu ka?');
    assert.equal(phrases[2].lang, 'ja-JP');
    assert.equal(phrases[3].phrase, 'Sumimasen');
    assert.equal(phrases[3].meaning, 'Excuse me');
  });

  it('covers all 12 editorial destinations offline and degrades gracefully when window.speechSynthesis is unavailable', () => {
    const guides = getAllOfflineCulturalGuides();
    assert.equal(guides.length, 12, 'All 12 VOYEXA destinations must have offline cultural guides');
    for (const g of guides) {
      assert.ok(g.tippingNote.length > 10, `${g.destinationId} should have tipping guidance`);
      assert.ok(g.etiquetteTips.length >= 2, `${g.destinationId} should have etiquette tips`);
      assert.ok(g.phrases.length >= 3, `${g.destinationId} should have speakable phrases`);
    }

    assert.equal(getOfflineCulturalGuide('amalfi').langCode, 'it-IT');
    assert.equal(resolveDestinationSpeechLang('santorini'), 'el-GR');
    assert.equal(buildCulturalQuickPrompts('Lisbon').length, 3);

    // Node environment lacks window.speechSynthesis — must return a safe error result without throwing
    assert.equal(isSpeechSynthesisSupported(), false);
    const res = speakLocalPhrase('Konnichiwa', 'ja-JP');
    assert.equal(res.ok, false);
    assert.ok(res.error && res.error.toLowerCase().includes('not supported'));
  });

  it('updates server.ts with Cultural Concierge mode, etiquette/phrasebook prompt rules, and AI Suggestion guardrails', () => {
    const serverSrc = readFile('server.ts');
    assert.ok(
      serverSrc.includes("mode: z.enum(['general', 'cultural']).optional()"),
      'ConciergeReqSchema must accept optional general/cultural mode'
    );
    assert.ok(
      serverSrc.includes('CULTURAL CONCIERGE & PHRASEBOOK'),
      'System instruction must include Cultural Concierge & Phrasebook formatting guidance'
    );
    assert.ok(
      serverSrc.includes('AI Suggestion'),
      'AI Suggestion governance label must remain enforced in server.ts'
    );
    assert.ok(
      serverSrc.includes('NEVER invent live hotel/flight prices') &&
        serverSrc.includes('NEVER provide medical diagnosis'),
      'Honesty and non-clinical guardrails must remain intact in server.ts'
    );
  });

  it('enforces Master Gate, minor-safety cohort separation, and vote integrity for proposedStops in firestore.rules and firebase-blueprint.json', () => {
    const rulesSrc = readFile('firestore.rules');
    const blueprintSrc = readFile('firebase-blueprint.json');

    assert.ok(
      blueprintSrc.includes('/sharedTrips/{tripId}/proposedStops/{stopId}'),
      'firebase-blueprint.json must document /sharedTrips/{tripId}/proposedStops/{stopId}'
    );
    assert.ok(
      rulesSrc.includes('match /proposedStops/{stopId}'),
      'firestore.rules must define match /proposedStops/{stopId}'
    );
    assert.ok(
      rulesSrc.includes('function isValidSharedProposedStop(data)'),
      'firestore.rules must validate SharedProposedStopRecord schema'
    );
    assert.ok(
      rulesSrc.includes(
        '!(request.auth.uid in incoming().upvoterUids && request.auth.uid in incoming().downvoterUids)'
      ),
      'firestore.rules must block simultaneous upvote and downvote by the same user'
    );
    assert.ok(
      rulesSrc.includes(
        '!(get(/databases/$(database)/documents/sharedTrips/$(tripId)).data.containsMinor'
      ),
      'Minor-safety cohort separation must remain enforced on shared trips proposedStops'
    );
  });

  it('ensures Stage 3M UI components meet Royal UI/UX standards (>=44px touch targets, Dark Mode, zero animate-spin)', () => {
    const drawerSrc = readFile('src/components/AiConciergeDrawer.tsx');
    const exploreSrc = readFile('src/components/ExploreView.tsx');
    const votingSrc = readFile('src/components/GroupProposedStopsPanel.tsx');
    const tripsSrc = readFile('src/components/TripsView.tsx');
    const syncSrc = readFile('src/lib/firestoreSync.ts');

    assert.ok(
      drawerSrc.includes('Cultural Concierge'),
      'AiConciergeDrawer must render Cultural Concierge mode'
    );
    assert.ok(
      drawerSrc.includes('speakLocalPhrase'),
      'AiConciergeDrawer must wire Speak Phrase audio'
    );
    assert.ok(
      exploreSrc.includes('Cultural Concierge'),
      'ExploreView must expose Cultural Concierge CTA & phrasebook'
    );
    assert.ok(
      votingSrc.includes('Proposed Stops'),
      'GroupProposedStopsPanel must display Proposed Stops & Group Voting'
    );
    assert.ok(
      votingSrc.includes('ThumbsUp') && votingSrc.includes('ThumbsDown'),
      'Voting panel must have ThumbsUp and ThumbsDown buttons'
    );
    assert.ok(
      votingSrc.includes('min-h-[44px]') && votingSrc.includes('active:scale-95'),
      'Voting buttons must satisfy >=44px touch targets and tap micro-animation'
    );
    assert.ok(votingSrc.includes('dark:'), 'GroupProposedStopsPanel must support Dark Mode');
    assert.ok(
      tripsSrc.includes('GroupProposedStopsPanel'),
      'TripsView must mount GroupProposedStopsPanel in Group tab'
    );
    assert.ok(
      syncSrc.includes('proposeSharedTripStopInCloud') &&
        syncSrc.includes('voteSharedTripStopInCloud'),
      'firestoreSync.ts must sync proposed stops and votes'
    );

    for (const [label, src] of [
      ['AiConciergeDrawer.tsx', drawerSrc],
      ['ExploreView.tsx', exploreSrc],
      ['GroupProposedStopsPanel.tsx', votingSrc],
      ['TripsView.tsx', tripsSrc],
    ]) {
      assert.ok(!src.includes('animate-spin'), `${label} must not use forbidden animate-spin`);
    }
  });
});
