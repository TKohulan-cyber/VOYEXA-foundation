import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  isWaitlistPathname,
  readWaitlistEntries,
  saveWaitlistEntry,
  StorageLike,
  validateWaitlistEmail,
  WAITLIST_STORAGE_KEY,
} from '../src/lib/waitlist';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), 'utf8');
}

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

test('Stage 5B-1: Zod waitlist email validation, voyexa_waitlist storage persistence, deduplication, and /waitlist route matching', () => {
  assert.equal(WAITLIST_STORAGE_KEY, 'voyexa_waitlist');

  // Invalid inputs rejected by Zod
  const emptyRes = validateWaitlistEmail('   ');
  assert.equal(emptyRes.ok, false);

  const malformedRes = validateWaitlistEmail('not-an-email');
  assert.equal(malformedRes.ok, false);

  // Valid input normalized and saved to voyexa_waitlist
  const mem = createMemoryStorage();
  const firstSave = saveWaitlistEntry('  Founder.Test@Voyexa.Travel ', 'crisis_traveler', mem);
  assert.equal(firstSave.ok, true);
  if (firstSave.ok) {
    assert.equal(firstSave.entry.email, 'founder.test@voyexa.travel');
    assert.equal(firstSave.entry.missionInterest, 'crisis_traveler');
    assert.equal(firstSave.alreadyRegistered, false);
    assert.equal(firstSave.totalLocalCount, 1);
  }

  // Case-insensitive deduplication preserves original record
  const dupSave = saveWaitlistEntry('FOUNDER.TEST@VOYEXA.TRAVEL', 'vacationer', mem);
  assert.equal(dupSave.ok, true);
  if (dupSave.ok) {
    assert.equal(dupSave.alreadyRegistered, true);
    assert.equal(dupSave.totalLocalCount, 1);
  }

  const stored = readWaitlistEntries(mem);
  assert.equal(stored.length, 1);
  assert.equal(stored[0].email, 'founder.test@voyexa.travel');

  // Route matching for /waitlist
  assert.equal(isWaitlistPathname('/waitlist'), true);
  assert.equal(isWaitlistPathname('/waitlist/'), true);
  assert.equal(isWaitlistPathname('/WAITLIST'), true);
  assert.equal(isWaitlistPathname('/', '#/waitlist'), true);
  assert.equal(isWaitlistPathname('/'), false);
  assert.equal(isWaitlistPathname('/explore'), false);
});

test('Stage 5B-2: WaitlistLandingPage renders Hero, 6 Missions, Founder Note, Success Modal, Return to App, and Royal UI hygiene', () => {
  const pageSrc = readSrc('src/components/WaitlistLandingPage.tsx');
  const appSrc = readSrc('src/App.tsx');

  // 1. Hero section copy & CTA
  assert.ok(pageSrc.includes('Your intelligent workspace for every journey.'));
  assert.ok(
    pageSrc.includes(
      'One World. One Platform. Endless Possibilities. Join the Founding 100 and be'
    )
  );
  assert.ok(pageSrc.includes('Request Early Access'));
  assert.ok(
    pageSrc.includes(
      'Trusted by solo travellers, digital nomads, families, and researchers.'
    )
  );

  // 2. All 6 Missions present
  const requiredPersonas = [
    'The Vacationer',
    'The Adventurer',
    'The Digital Nomad',
    'The Researcher',
    'The Local Explorer',
    'The Crisis Traveler',
  ];
  for (const persona of requiredPersonas) {
    assert.ok(pageSrc.includes(persona), `Missing persona card: ${persona}`);
  }
  assert.ok(pageSrc.includes('$0.00 Healthcare Discovery & Safe Corridor Routes'));

  // 3. Founder's Note & Signature
  assert.ok(
    pageSrc.includes(
      'Built by a solo founder with a vision for a safer, smarter, and'
    )
  );
  assert.ok(pageSrc.includes('— T Kokulan, Founder of VOYEXA'));

  // 4. Success Modal & Return to App & App routing
  assert.ok(
    pageSrc.includes('Welcome to the Founding 100! Keep an eye on your inbox.')
  );
  assert.ok(pageSrc.includes('Return to App'));
  assert.ok(appSrc.includes('WaitlistLandingPage'));
  assert.ok(appSrc.includes("'/waitlist'"));
  assert.ok(appSrc.includes('isWaitlistPathname'));

  // 5. Royal UI/UX & offline/security hygiene
  assert.equal(/\bfetch\s*\(/.test(pageSrc), false, 'Waitlist page must stay 100% offline');
  assert.equal(pageSrc.includes('animate-spin'), false);
  assert.equal(pageSrc.includes('border-l-4'), false);
  assert.equal(pageSrc.includes('window.open'), false);
  assert.equal(pageSrc.includes('dangerouslySetInnerHTML'), false);
  assert.ok(pageSrc.includes('voyexa-royal-hero-card'));
  assert.ok(pageSrc.includes('voyexa-royal-card'));
  assert.ok(pageSrc.includes('min-h-[44px]'));
  assert.ok(pageSrc.includes('active:scale-95'));
  assert.ok(pageSrc.includes('tabular-nums'));
});
