import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createEncryptedBackupBundle,
  decryptText,
  encryptText,
  restoreEncryptedBackupBundle,
} from '../src/lib/crypto.ts';
import { generateTripICS } from '../src/lib/calendarExport.ts';
import { calculateAge, createDefaultState, getTripDurationDays } from '../src/lib/storage.ts';
import { getDictionary, SUPPORTED_LANGUAGES } from '../src/lib/i18n.ts';
import { DESTINATIONS, EMERGENCY_DIRECTORY_MATRIX } from '../src/data/catalog.ts';
import {
  generateTripInviteCode,
  isValidTripInviteCodeFormat,
  normalizeTripInviteCode,
} from '../src/lib/tripInvite.ts';
import { ItineraryItem, Trip } from '../src/types/voyexa.ts';

describe('VOYEXA AES-GCM-256 Cryptography & Portable Vault Backup', () => {
  it('encrypts and decrypts multilingual plaintext faithfully', async () => {
    const secret = 'Kyoto Rail Pass #4481 · 京都駅 · කොළඹ ✈️';
    const encrypted = await encryptText(secret, 'voyexa-strong-pass-2026');
    assert.ok(encrypted.ciphertextBase64.length > 0);
    assert.ok(encrypted.ivBase64.length > 0);
    assert.ok(encrypted.saltBase64.length > 0);
    assert.notEqual(encrypted.ciphertextBase64, secret);

    const decrypted = await decryptText(encrypted, 'voyexa-strong-pass-2026');
    assert.equal(decrypted, secret);
  });

  it('uses fresh random salt and IV on every encryption call', async () => {
    const a = await encryptText('same-secret', 'passphrase123');
    const b = await encryptText('same-secret', 'passphrase123');
    assert.notEqual(a.saltBase64, b.saltBase64);
    assert.notEqual(a.ivBase64, b.ivBase64);
    assert.notEqual(a.ciphertextBase64, b.ciphertextBase64);
  });

  it('fails closed on wrong passphrase or tampered ciphertext', async () => {
    const encrypted = await encryptText('Sensitive booking confirmation', 'correct-pass');
    await assert.rejects(
      () => decryptText(encrypted, 'wrong-pass'),
      /Incorrect passphrase or corrupted encrypted payload/
    );

    const tampered = {
      ...encrypted,
      ciphertextBase64:
        (encrypted.ciphertextBase64[0] === 'A' ? 'B' : 'A') +
        encrypted.ciphertextBase64.slice(1),
    };
    await assert.rejects(
      () => decryptText(tampered, 'correct-pass'),
      /Incorrect passphrase or corrupted encrypted payload/
    );
  });

  it('rejects weak passphrases under 4 characters', async () => {
    await assert.rejects(
      () => encryptText('hello', '123'),
      /at least 4 characters/
    );
  });

  it('exports and restores VOYEXA_ENCRYPTED_BACKUP_V1 portable bundle', async () => {
    const sample = { trips: [{ id: 't1', name: 'Ella Train Loop' }], savedPlaceIds: ['nine-arches-bridge'] };
    const bundle = await createEncryptedBackupBundle(sample, 'backup-key-99');
    assert.equal(bundle.format, 'VOYEXA_ENCRYPTED_BACKUP_V1');

    const restored = await restoreEncryptedBackupBundle<typeof sample>(
      JSON.stringify(bundle),
      'backup-key-99'
    );
    assert.deepEqual(restored, sample);

    await assert.rejects(
      () => restoreEncryptedBackupBundle('{"format":"INVALID"}', 'backup-key-99'),
      /not a valid VOYEXA encrypted backup bundle/
    );
  });
});

describe('VOYEXA RFC 5545 Calendar Export (.ics)', () => {
  const sampleTrip: Trip = {
    id: 'trip-test-1',
    name: 'Kyoto, Culture; & Tea',
    startingLocation: 'Colombo',
    destinationId: 'kyoto',
    departureDate: '2026-12-08',
    returnDate: '2026-12-10',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 1000,
    currency: 'USD',
    interests: ['History & Culture'],
    notes: 'Line 1\nLine 2',
    createdAt: '2026-11-22T00:00:00Z',
  };

  it('generates valid CRLF VCALENDAR with properly escaped text and ordered stops', () => {
    const items: ItineraryItem[] = [
      {
        id: 'i2',
        tripId: sampleTrip.id,
        title: 'Nishiki Market, Tasting',
        itemType: 'Meal',
        dayNumber: 1,
        sortOrder: 1,
        startTime: '12:30',
        notes: 'Try matcha; bring cash',
        source: 'Editorial',
      },
      {
        id: 'i1',
        tripId: sampleTrip.id,
        title: 'Fushimi Inari',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 0,
        startTime: '07:30',
        notes: 'Early walk',
        source: 'Editorial',
      },
    ];
    const kyoto = DESTINATIONS.find((d) => d.id === 'kyoto');
    const ics = generateTripICS(sampleTrip, items, kyoto);

    assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
    assert.ok(ics.endsWith('END:VCALENDAR'));
    assert.ok(ics.includes('X-WR-CALNAME:Kyoto\\, Culture\\; & Tea'));
    assert.ok(ics.includes('SUMMARY:[Day 1] Fushimi Inari'));
    assert.ok(ics.includes('SUMMARY:[Day 1] Nishiki Market\\, Tasting'));
    assert.ok(ics.indexOf('voyexa-item-i1') < ics.indexOf('voyexa-item-i2'));
  });

  it('emits a full-trip all-day event when itinerary is empty', () => {
    const ics = generateTripICS(sampleTrip, []);
    assert.ok(ics.includes('DTSTART;VALUE=DATE:20261208'));
    assert.ok(ics.includes('DTEND;VALUE=DATE:20261211'));
    assert.ok(ics.includes('UID:voyexa-trip-trip-test-1@voyexa.app'));
  });
});

describe('VOYEXA Child-Safety Age Logic, Governance Defaults & 6-Language i18n', () => {
  it('accurately differentiates adult (18+) vs minor (<18) dates of birth', () => {
    const minorAge = calculateAge('2012-06-15');
    const adultAge = calculateAge('1990-01-10');
    assert.ok(minorAge !== null && minorAge < 18);
    assert.ok(adultAge !== null && adultAge >= 18);
    assert.equal(calculateAge('not-a-date'), null);
    assert.equal(calculateAge(''), null);
  });

  it('clamps trip duration safely between 1 and 30 days', () => {
    assert.equal(getTripDurationDays('2026-12-08', '2026-12-11'), 4);
    assert.equal(getTripDurationDays('2026-12-11', '2026-12-08'), 1);
    assert.equal(getTripDurationDays('2026-01-01', '2026-12-31'), 30);
  });

  it('preserves Permanent VOYEXA Governance Defaults (no invented clinics, honest Section 12.2)', () => {
    const defaults = createDefaultState();
    assert.equal(defaults.profile.signedIn, false);
    assert.equal(defaults.healthcareProviders.length, 0);
    assert.ok(EMERGENCY_DIRECTORY_MATRIX.length >= 6);
    for (const entry of EMERGENCY_DIRECTORY_MATRIX) {
      assert.equal(
        entry.verificationStatus,
        'NOT VERIFIED',
        `Emergency entry for ${entry.country} must remain honestly NOT VERIFIED`
      );
    }
  });

  it('maintains 100% key parity across all 6 supported UI languages', () => {
    const enDict = getDictionary('en') as unknown as Record<string, unknown>;
    assert.equal(SUPPORTED_LANGUAGES.length, 6);

    function assertParity(
      refNode: Record<string, unknown>,
      targetNode: Record<string, unknown>,
      locale: string,
      prefix = ''
    ) {
      for (const [key, refVal] of Object.entries(refNode)) {
        const pathKey = prefix ? `${prefix}.${key}` : key;
        const targetVal = targetNode[key];
        if (typeof refVal === 'string') {
          assert.equal(
            typeof targetVal,
            'string',
            `Missing i18n string key ${pathKey} for locale ${locale}`
          );
          assert.ok(
            (targetVal as string).trim().length > 0,
            `Empty i18n value ${pathKey} for locale ${locale}`
          );
        } else if (refVal && typeof refVal === 'object' && !Array.isArray(refVal)) {
          assert.ok(
            targetVal && typeof targetVal === 'object' && !Array.isArray(targetVal),
            `Missing i18n section ${pathKey} for locale ${locale}`
          );
          assertParity(
            refVal as Record<string, unknown>,
            targetVal as Record<string, unknown>,
            locale,
            pathKey
          );
        }
      }
    }

    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = getDictionary(lang.code) as unknown as Record<string, unknown>;
      assertParity(enDict, dict, lang.code);
    }
  });
});

describe('VOYEXA Stage 3B Shared Group Trip Invite Codes', () => {
  it('generates high-entropy unambiguous VYX-XXXX-XXXX invite codes matching Firestore rules', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 25; i++) {
      const code = generateTripInviteCode();
      assert.match(code, /^VYX-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
      assert.equal(isValidTripInviteCodeFormat(code), true);
      assert.ok(!/[01OI]/.test(code.slice(4)), `Ambiguous character found in ${code}`);
      codes.add(code);
    }
    assert.equal(codes.size, 25, 'Expected 25 unique cryptographically generated invite codes');
  });

  it('normalizes user-typed invite codes and rejects invalid or injection-like strings', () => {
    assert.equal(normalizeTripInviteCode('  vyx-7k4m-9p2q  '), 'VYX-7K4M-9P2Q');
    assert.equal(normalizeTripInviteCode('vyx$7k4m/9p2q!'), 'VYX7K4M9P2Q');
    assert.equal(isValidTripInviteCodeFormat('VYX-7K4M-9P2Q'), true);
    assert.equal(isValidTripInviteCodeFormat('SHORT'), false);
    assert.equal(isValidTripInviteCodeFormat('../admin'), false);
    assert.equal(isValidTripInviteCodeFormat(''), false);
  });
});
