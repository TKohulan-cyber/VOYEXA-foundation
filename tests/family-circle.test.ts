import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  appendFamilyMessageToState,
  appendSafeCheckInToState,
  createDefaultFamilyCircleState,
  createFamilySafeCheckIn,
  FAMILY_NO_GPS_NOTICE,
  formatMutualConsentPrompt,
  formatSafeArrivalNotification,
  generateSimulatedEmailOtp,
  generateTrustedLinkCode,
  generateTrustedLinkCodeForUser,
  linkMinorToParent,
  MINOR_TO_MINOR_BLOCK_ERROR,
  requestTrustedLink,
  respondToTrustedLink,
  SAFE_ARRIVAL_PRESETS,
  validateOtpCode,
  validateTrustedLinkCode,
} from '../src/lib/familyCircle';

const ROOT = process.cwd();

describe('VOYEXA Trusted Safety Circle, Strict Email OTP Age Gate & Dual-Role Safe Arrival System', () => {
  it('generates and validates TRU-XXXX Trusted Link Codes (plus legacy FAM-XXXX) and 6-digit simulated email OTPs', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateTrustedLinkCode();
      assert.match(code, /^TRU-\d{4}$/);
      assert.equal(validateTrustedLinkCode(code), true);
    }
    assert.equal(validateTrustedLinkCode('tru-1234'), true);
    assert.equal(validateTrustedLinkCode('FAM-1234'), true);
    assert.equal(validateTrustedLinkCode('INVALID'), false);
    assert.equal(validateTrustedLinkCode('TRU-12345'), false);

    for (let i = 0; i < 20; i++) {
      const otp = generateSimulatedEmailOtp();
      assert.match(otp, /^\d{6}$/);
      assert.equal(validateOtpCode(otp), true);
    }
    assert.equal(validateOtpCode('12345'), false);
    assert.equal(validateOtpCode('abcdef'), false);
  });

  it('enforces fail-closed isVerifiedAdult link code generation lock and blocks minor-to-minor linking', () => {
    // 1. Verified Adult CAN generate a Trusted Link Code
    const verifiedAdultState = createDefaultFamilyCircleState({
      id: 'adult-1',
      displayName: 'Ananya',
      isMinor: false,
      isVerifiedAdult: true,
      familyRole: 'guardian',
    });
    assert.equal(verifiedAdultState.isVerifiedAdult, true);
    assert.equal(verifiedAdultState.isMinorLocked, false);
    const adultCodeRes = generateTrustedLinkCodeForUser(verifiedAdultState);
    assert.equal(adultCodeRes.ok, true);
    if (adultCodeRes.ok) {
      assert.match(adultCodeRes.code, /^TRU-\d{4}$/);
    }

    // 2. Unverified Adult CANNOT generate a Trusted Link Code
    const unverifiedAdultState = createDefaultFamilyCircleState({
      id: 'adult-unverified',
      displayName: 'Rohan',
      isMinor: false,
      isVerifiedAdult: false,
      familyRole: 'self',
    });
    assert.equal(unverifiedAdultState.isVerifiedAdult, false);
    const unverifiedCodeRes = generateTrustedLinkCodeForUser(unverifiedAdultState);
    assert.equal(unverifiedCodeRes.ok, false);

    // 3. Minor (<18) is strictly locked (isMinorLocked: true, isVerifiedAdult: false) and CANNOT generate a code
    const minorState = createDefaultFamilyCircleState({
      id: 'minor-1',
      displayName: 'Aarav',
      isMinor: true,
      isVerifiedAdult: true, // Even if spoofed in profile input, minor lock forces false!
      familyRole: 'minor',
    });
    assert.equal(minorState.isMinorLocked, true);
    assert.equal(minorState.isVerifiedAdult, false);
    const minorCodeRes = generateTrustedLinkCodeForUser(minorState);
    assert.equal(minorCodeRes.ok, false);

    // 4. Adult <-> Adult link ALLOWED (Spouse/Friend scenario)
    const adultToAdult = requestTrustedLink(verifiedAdultState, {
      senderId: 'adult-2',
      senderName: 'Meera',
      receiverId: 'adult-1',
      receiverName: 'Ananya',
      linkCode: 'TRU-1234',
      relationshipLabel: 'Spouse / Partner',
      senderIsMinor: false,
      receiverIsMinor: false,
    });
    assert.equal(adultToAdult.ok, true);

    // 5. Adult <-> Minor link ALLOWED (Parent/Child scenario)
    const adultToMinor = requestTrustedLink(verifiedAdultState, {
      senderId: 'adult-1',
      senderName: 'Ananya',
      receiverId: 'minor-1',
      receiverName: 'Aarav',
      linkCode: 'TRU-1234',
      relationshipLabel: 'Child (<18)',
      senderIsMinor: false,
      receiverIsMinor: true,
    });
    assert.equal(adultToMinor.ok, true);

    // 6. Minor <-> Minor link STRICTLY BLOCKED with exact message
    const minorToMinor = requestTrustedLink(minorState, {
      senderId: 'minor-1',
      senderName: 'Aarav',
      receiverId: 'minor-2',
      receiverName: 'Kabir',
      linkCode: 'TRU-5678',
      relationshipLabel: 'Friend',
      senderIsMinor: true,
      receiverIsMinor: true,
    });
    assert.equal(minorToMinor.ok, false);
    if (!minorToMinor.ok) {
      assert.equal(minorToMinor.error, MINOR_TO_MINOR_BLOCK_ERROR);
      assert.equal(minorToMinor.error, 'Minors cannot link with other minors.');
    }
  });

  it('creates strictly GPS-free dual-role Safe Arrival check-ins including Hotel preset and neutral notifications', () => {
    assert.deepEqual([...SAFE_ARRIVAL_PRESETS], [
      'Hotel',
      'School',
      'Tuition',
      'Sports Practice',
      "Friend's House",
      'Custom',
    ]);

    const fixedDate = new Date(2026, 4, 10, 10, 30, 0);
    const { record, notificationMessage } = createFamilySafeCheckIn({
      familyLinkId: 'tlink-meera',
      trustedLinkId: 'tlink-meera',
      minorId: 'user-meera',
      minorName: 'Meera',
      parentId: 'user-rohan',
      recipientName: 'Rohan',
      preset: 'Hotel',
      now: fixedDate,
    });

    assert.equal(record.destinationName, 'Hotel');
    assert.equal(record.trustedLinkId, 'tlink-meera');
    assert.equal(record.recipientName, 'Rohan');
    assert.equal(notificationMessage, 'Meera is safe at Hotel (10:30 AM).');
    assert.equal(
      formatSafeArrivalNotification('Meera', 'Hotel', fixedDate.toISOString()),
      'Meera is safe at Hotel (10:30 AM).'
    );

    // Strictly ZERO GPS fields on the persisted check-in record
    const keys = Object.keys(record);
    assert.ok(!keys.includes('latitude'));
    assert.ok(!keys.includes('longitude'));
    assert.ok(!keys.includes('lat'));
    assert.ok(!keys.includes('lng'));
    assert.ok(!keys.includes('coords'));
    assert.ok(!keys.includes('gps'));

    // Strips GPS coordinate strings from Custom destinations
    const customCheckIn = createFamilySafeCheckIn({
      familyLinkId: 'tlink-meera',
      minorId: 'user-meera',
      minorName: 'Meera',
      parentId: 'user-rohan',
      preset: 'Custom',
      customDestination: 'Central Station 12.9716, 77.5946',
      now: fixedDate,
    });
    assert.ok(!customCheckIn.record.destinationName.includes('12.9716'));
    assert.ok(!customCheckIn.record.destinationName.includes('77.5946'));
    assert.ok(customCheckIn.record.destinationName.includes('Central Station'));
  });

  it('enforces Mutual Consent on Trusted Circle linking (pending until receiver explicitly accepts)', () => {
    const baseState = createDefaultFamilyCircleState({
      id: 'user-A',
      displayName: 'Ananya',
      isMinor: false,
      isVerifiedAdult: true,
      familyRole: 'guardian',
    });

    // Self-request is blocked
    const selfReq = requestTrustedLink(baseState, {
      senderId: 'user-A',
      senderName: 'Ananya',
      receiverId: 'user-A',
      receiverName: 'Ananya',
      linkCode: 'TRU-1234',
    });
    assert.equal(selfReq.ok, false);

    // User B enters User A's code -> strictly PENDING, never auto-accepted
    const req = requestTrustedLink(baseState, {
      senderId: 'user-B',
      senderName: 'Priya',
      receiverId: 'user-A',
      receiverName: 'Ananya',
      linkCode: 'TRU-1234',
      relationshipLabel: 'Elderly Parent / Caregiver',
    });
    assert.equal(req.ok, true);
    if (!req.ok) return;

    assert.equal(req.link.status, 'pending');
    assert.equal(req.link.senderConsented, true);
    assert.equal(req.link.receiverConsented, false);
    assert.equal(
      req.notificationMessage,
      'Priya wants to join your Trusted Circle. Accept or Decline?'
    );
    assert.equal(
      formatMutualConsentPrompt('Priya'),
      'Priya wants to join your Trusted Circle. Accept or Decline?'
    );

    // Sender (User B) attempting to self-accept is REJECTED (prevents force-monitoring)
    const forcedAccept = respondToTrustedLink(req.state, {
      linkId: req.link.id,
      responderId: 'user-B',
      decision: 'accepted',
    });
    assert.equal(forcedAccept.ok, false);

    // Receiver (User A) declining marks link declined and keeps receiverConsented false
    const declined = respondToTrustedLink(req.state, {
      linkId: req.link.id,
      responderId: 'user-A',
      decision: 'declined',
    });
    assert.equal(declined.ok, true);
    if (!declined.ok) return;
    assert.equal(declined.link.status, 'declined');
    assert.equal(declined.link.receiverConsented, false);

    // Receiver (User A) accepting activates link with mutual consent and opens Trusted Chat room
    const accepted = respondToTrustedLink(req.state, {
      linkId: req.link.id,
      responderId: 'user-A',
      decision: 'accepted',
    });
    assert.equal(accepted.ok, true);
    if (!accepted.ok) return;
    assert.equal(accepted.link.status, 'accepted');
    assert.equal(accepted.link.senderConsented, true);
    assert.equal(accepted.link.receiverConsented, true);
    assert.ok(accepted.room, 'Accepting mutual consent should create a verified Trusted Chat room');
  });

  it('preserves Single-Guardian minor protection and verified Trusted Room messaging isolation', () => {
    const baseState = createDefaultFamilyCircleState({
      id: 'minor-1',
      displayName: 'Aarav',
      isMinor: true,
      familyRole: 'self',
    });

    // Self-linking blocked
    const selfLink = linkMinorToParent(baseState, {
      minorId: 'minor-1',
      minorName: 'Aarav',
      parentId: 'minor-1',
      parentName: 'Self',
      linkCode: 'TRU-1234',
    });
    assert.equal(selfLink.ok, false);

    // First valid guardian link succeeds
    const firstLink = linkMinorToParent(baseState, {
      minorId: 'minor-1',
      minorName: 'Aarav',
      parentId: 'parent-A',
      parentName: 'Ananya',
      linkCode: 'TRU-1234',
    });
    assert.equal(firstLink.ok, true);
    if (!firstLink.ok) return;

    // Attempting to link the same minor to a second guardian is rejected
    const secondParentLink = linkMinorToParent(firstLink.state, {
      minorId: 'minor-1',
      minorName: 'Aarav',
      parentId: 'parent-B',
      parentName: 'Other Adult',
      linkCode: 'TRU-9999',
    });
    assert.equal(secondParentLink.ok, false);

    // Verified guardian and linked minor can chat inside their dedicated room
    const parentMsg = appendFamilyMessageToState(firstLink.state, {
      roomId: firstLink.room.id,
      senderId: 'parent-A',
      senderName: 'Ananya',
      senderRole: 'parent',
      text: 'Glad you arrived safely!',
    });
    assert.equal(parentMsg.ok, true);

    // Unlinked stranger is blocked from posting in the room
    const strangerMsg = appendFamilyMessageToState(firstLink.state, {
      roomId: firstLink.room.id,
      senderId: 'stranger-adult-99',
      senderName: 'Stranger',
      senderRole: 'parent',
      text: 'Hello',
    });
    assert.equal(strangerMsg.ok, false);

    // Appending safe check-ins preserves history cleanly
    const { record } = createFamilySafeCheckIn({
      familyLinkId: 'minor-1',
      minorId: 'minor-1',
      minorName: 'Aarav',
      parentId: 'parent-A',
      preset: 'Hotel',
    });
    const nextState = appendSafeCheckInToState(firstLink.state, record);
    assert.equal(nextState.safeCheckIns[0].destinationName, 'Hotel');
  });

  it('enforces Royal UI/UX, strict Email OTP Age Gate, isVerifiedAdult code gating, Transparency Blueprint docs, and Zero-GPS notice', () => {
    const files = [
      'src/components/OnboardingModal.tsx',
      'src/components/FamilyCircleCard.tsx',
      'src/components/SafeArrivalModal.tsx',
      'src/components/FamilyChatModal.tsx',
    ];

    for (const relPath of files) {
      const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
      assert.ok(
        src.includes('FAMILY_NO_GPS_NOTICE'),
        `${relPath} must display the mandatory Zero-GPS governance notice`
      );
      assert.ok(
        src.includes('min-h-[44px]') ||
          src.includes('min-h-[48px]') ||
          src.includes('min-h-[50px]') ||
          src.includes('min-h-[54px]'),
        `${relPath} must enforce >=44px touch targets`
      );
      assert.ok(!src.includes('animate-spin'), `${relPath} must not use animate-spin`);
      assert.ok(!src.includes('border-l-4'), `${relPath} must not use border-l-4`);
      assert.ok(!src.includes('window.open('), `${relPath} must not use window.open(`);
      assert.ok(!src.includes('navigator.geolocation'), `${relPath} must NEVER call navigator.geolocation`);
    }

    assert.equal(
      FAMILY_NO_GPS_NOTICE,
      'No continuous GPS tracking. VOYEXA only shares safe arrival check-ins.'
    );

    const onboardingSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/OnboardingModal.tsx'),
      'utf8'
    );
    assert.ok(onboardingSrc.includes("title: 'Parent/Guardian'"));
    assert.ok(onboardingSrc.includes("title: 'Trusted Adult'"));
    assert.ok(onboardingSrc.includes("title: 'Minor (<18)'"));
    assert.ok(onboardingSrc.includes('Send Verification Code'));
    assert.ok(onboardingSrc.includes('isVerifiedAdult: true'));
    assert.ok(onboardingSrc.includes('isVerifiedAdult: false'));
    assert.ok(onboardingSrc.includes('isMinor: true'));
    assert.ok(onboardingSrc.includes('Enter the 6-digit code sent to your email'));

    const safeArrivalSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/SafeArrivalModal.tsx'),
      'utf8'
    );
    assert.ok(safeArrivalSrc.includes('Where are you?'));
    assert.ok(safeArrivalSrc.includes('Send a Safe Arrival to'));

    const cardSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/FamilyCircleCard.tsx'),
      'utf8'
    );
    assert.ok(cardSrc.includes('Trusted Circle'));
    assert.ok(cardSrc.includes("I&apos;m Safe"));
    assert.ok(cardSrc.includes('Send a Safe Arrival to'));
    assert.ok(cardSrc.includes('wants to join your Trusted Circle. Accept or Decline?'));
    assert.ok(cardSrc.includes('Trusted Chat'));
    assert.ok(cardSrc.includes('Generate Trusted Link Code'));
    assert.ok(cardSrc.includes('Enter Trusted Link Code'));
    assert.ok(cardSrc.includes('{isVerifiedAdult ? ('));
    assert.ok(!cardSrc.includes('Family Circle'), 'UI must be rebranded from Family Circle to Trusted Circle');

    // Transparency Blueprint documents the Simulated Email OTP Age Gate in both root and public mirror
    for (const bpPath of [
      'VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md',
      'public/VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md',
    ]) {
      const bp = fs.readFileSync(path.join(ROOT, bpPath), 'utf8');
      assert.ok(
        bp.includes('Simulated Email OTP Age Gate'),
        `${bpPath} must document the Simulated Email OTP Age Gate`
      );
      assert.ok(
        bp.includes('isVerifiedAdult: true'),
        `${bpPath} must document the isVerifiedAdult lock`
      );
      assert.ok(
        bp.includes('Minors cannot link with other minors.'),
        `${bpPath} must document the minor-to-minor link block`
      );
    }
  });
});
