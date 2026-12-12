import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rulesText = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, unknown>;
  firestore: Record<string, unknown>;
};

function collectClientFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectClientFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('VOYEXA Firestore Security Rules & Blueprint Governance Audit', () => {
  it('enforces a top-level default-deny catch-all rule', () => {
    assert.match(
      rulesText,
      /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/
    );
  });

  it('covers every collection declared in firebase-blueprint.json inside firestore.rules', () => {
    const expectedSegments = [
      'match /users/{userId}',
      'match /trips/{tripId}',
      'match /itineraryItems/{itemId}',
      'match /expenses/{expenseId}',
      'match /journalEntries/{entryId}',
      'match /timeCapsules/{capsuleId}',
      'match /preDepartureTasks/{taskId}',
      'match /currencyAlerts/{alertId}',
      'match /safetyCheckIns/{checkInId}',
      'match /appointmentRequests/{requestId}',
      'match /publicProfiles/{userId}',
      'match /communityPosts/{postId}',
      'match /comments/{commentId}',
      'match /businessListings/{listingId}',
      'match /healthcareProviders/{providerId}',
      'match /moderationAudit/{entryId}',
      'match /admins/{adminUid}',
      'match /messageRooms/{roomId}',
      'match /messages/{messageId}',
      'match /sharedTrips/{tripId}',
      'match /proposedStops/{stopId}',
      'match /tripInvites/{inviteCode}',
      'match /bookingRequests/{requestId}',
      'match /subscriptions/{subscriptionId}',
      'match /playStoreRatings/{ratingId}',
      'match /familyLinks/{minorId}',
      'match /trustedLinks/{linkId}',
      'match /safeCheckIns/{checkInId}',
      'match /familyRooms/{roomId}',
    ];

    // 33 blueprint collections: 28 prior + familyLinks, trustedLinks, safeCheckIns, familyRooms, familyRooms/messages
    assert.equal(Object.keys(blueprint.firestore).length, 33);
    for (const seg of expectedSegments) {
      assert.ok(
        rulesText.includes(seg),
        `Missing Firestore rule match block: ${seg}`
      );
    }

    // Verify top-level Stage 3C appointmentRequests collection exists outside users/{userId}
    const topLevelApptIdx = rulesText.lastIndexOf('match /appointmentRequests/{requestId}');
    const tripInvitesIdx = rulesText.indexOf('match /tripInvites/{inviteCode}');
    assert.ok(
      topLevelApptIdx > tripInvitesIdx,
      'Expected top-level Stage 3C match /appointmentRequests/{requestId} block'
    );

    // Verify sharedTrips defines both nested itineraryItems and expenses subcollections
    const sharedTripsSection = rulesText.slice(
      rulesText.indexOf('match /sharedTrips/{tripId}'),
      rulesText.indexOf('match /tripInvites/{inviteCode}')
    );
    assert.ok(sharedTripsSection.includes('match /itineraryItems/{itemId}'));
    assert.ok(sharedTripsSection.includes('match /expenses/{expenseId}'));
  });

  it('enforces verified bootstrap admin email check without spoofing loophole', () => {
    assert.ok(rulesText.includes("request.auth.token.email == 'tkokula8@gmail.com'"));
    assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  });

  it('enforces minor privacy lock (<18 cannot be public) at database rules layer', () => {
    assert.ok(rulesText.includes('!data.isMinor || data.isPublic == false'));
    assert.ok(rulesText.includes('existing().isPublic == true && existing().isMinor == false'));
  });

  it('enforces double-layer adult-to-minor messaging separation and E2EE ciphertext-only storage', () => {
    assert.ok(rulesText.includes('!(data.containsMinor && data.containsAdult)'));
    assert.ok(rulesText.includes('data.encrypted is bool && data.encrypted == true'));
    assert.ok(rulesText.includes('request.auth.uid in existing().participantUids'));
  });

  it('enforces Stage 3B minor-safe single-cohort shared trips and non-listable secret invites', () => {
    const sharedTripsSection = rulesText.slice(
      rulesText.indexOf('match /sharedTrips/{tripId}'),
      rulesText.indexOf('match /tripInvites/{inviteCode}')
    );
    const invitesSection = rulesText.slice(rulesText.indexOf('match /tripInvites/{inviteCode}'));

    // Single-cohort boolean invariant (adult-only XOR minor-peer-only)
    assert.ok(rulesText.includes('data.containsMinor != data.containsAdult'));

    // Both owner direct-add (lastAddedMemberUid) and invite-code join verify publicProfiles.isMinor == existing().containsMinor
    assert.ok(
      sharedTripsSection.includes(
        'get(/databases/$(database)/documents/publicProfiles/$(incoming().lastAddedMemberUid)).data.isMinor == existing().containsMinor'
      )
    );
    assert.ok(
      sharedTripsSection.includes(
        'get(/databases/$(database)/documents/publicProfiles/$(request.auth.uid)).data.isMinor == existing().containsMinor'
      )
    );

    // Invite codes must never be globally listable by ordinary users (anti-scraping)
    assert.match(invitesSection, /allow list:\s*if isBootstrapAdmin\(\);/);
  });

  it('enforces $0.00 healthcare patient fee guarantee and business anti-self-verification', () => {
    assert.ok(rulesText.includes('data.feeUsd is int && data.feeUsd == 0'));
    assert.ok(rulesText.includes("incoming().listingStatus == 'Pending review'"));
    assert.ok(rulesText.includes("incoming().infoSource == 'Partner-provided'"));
  });

  it('enforces Stage 3C non-EHR healthcare appointment PII isolation, verified-provider check, and terminal state locking', () => {
    const topLevelApptSection = rulesText.slice(
      rulesText.lastIndexOf('match /appointmentRequests/{requestId}')
    );
    assert.ok(topLevelApptSection.includes('existing().ownerId == request.auth.uid || isAdmin()'));
    assert.ok(
      topLevelApptSection.includes('existing().ownerId == request.auth.uid || isBootstrapAdmin()')
    );
    assert.ok(topLevelApptSection.includes('incoming().feeUsd == 0'));
    assert.ok(topLevelApptSection.includes("!('statusNote' in incoming())"));
    assert.ok(
      topLevelApptSection.includes(
        "get(/databases/$(database)/documents/healthcareProviders/$(incoming().providerId)).data.verificationStatus == 'Verified'"
      )
    );
    assert.ok(
      topLevelApptSection.includes(
        'get(/databases/$(database)/documents/healthcareProviders/$(incoming().providerId)).data.acceptsRequests == true'
      )
    );
    assert.ok(topLevelApptSection.includes("existing().status == 'Requested'"));
    assert.ok(topLevelApptSection.includes("incoming().status == 'Cancelled'"));
    assert.ok(
      topLevelApptSection.includes(
        "affectedKeys().hasOnly(['status', 'statusNote', 'reviewedAt', 'updatedAt'])"
      )
    );
  });

  it('enforces strictly append-only moderationAudit log (no updates or deletes)', () => {
    const auditSection = rulesText.slice(rulesText.indexOf('match /moderationAudit/{entryId}'));
    assert.match(auditSection, /allow update, delete:\s*if false;/);
  });

  it('enforces Stage 3E owner-private Travel Journal entries with schema validation and immutable timestamps', () => {
    assert.ok(rulesText.includes('function isValidJournalEntry(data)'));
    assert.ok(rulesText.includes('isNonEmptyString(data.title, 140)'));
    assert.ok(rulesText.includes('isNonEmptyString(data.body, 5000)'));
    assert.ok(rulesText.includes('data.photoCount is int && data.photoCount >= 0 && data.photoCount <= 6'));

    const journalStart = rulesText.indexOf('match /journalEntries/{entryId}');
    const journalEnd = rulesText.indexOf('match /appointmentRequests/{requestId}', journalStart);
    assert.ok(journalStart > 0 && journalEnd > journalStart);
    const journalSection = rulesText.slice(journalStart, journalEnd);

    assert.ok(journalSection.includes('allow get, list: if isValidId(userId) && (isOwner(userId) || isBootstrapAdmin());'));
    assert.ok(journalSection.includes('incoming().createdAt == request.time'));
    assert.ok(journalSection.includes('incoming().updatedAt == request.time'));
    assert.ok(journalSection.includes('incoming().tripId == existing().tripId'));
    assert.ok(journalSection.includes('incoming().createdAt == existing().createdAt'));
    assert.ok(
      journalSection.includes(
        "'title', 'body', 'entryDate', 'locationNote', 'mood', 'photoCount', 'updatedAt'"
      )
    );
  });

  it('enforces Stage 3O owner-private encrypted Travel Time Capsules (zero plaintext & immutable once sealed)', () => {
    assert.ok(rulesText.includes('function isValidTimeCapsule(data)'));
    const fnStart = rulesText.indexOf('function isValidTimeCapsule(data)');
    const fnEnd = rulesText.indexOf('function isValidAppointmentRequest(data)', fnStart);
    assert.ok(fnStart > 0 && fnEnd > fnStart);
    const fnBody = rulesText.slice(fnStart, fnEnd);

    assert.ok(fnBody.includes("'saltBase64', 'ivBase64', 'ciphertextBase64', 'encrypted'"));
    assert.ok(fnBody.includes('data.encrypted is bool && data.encrypted == true'));
    assert.ok(!fnBody.includes("'message'"), 'Time Capsule rules must never allow a plaintext message field');
    assert.ok(!fnBody.includes("'body'"), 'Time Capsule rules must never allow a plaintext body field');

    const capStart = rulesText.indexOf('match /timeCapsules/{capsuleId}');
    const capEnd = rulesText.indexOf('match /appointmentRequests/{requestId}', capStart);
    assert.ok(capStart > 0 && capEnd > capStart);
    const capSection = rulesText.slice(capStart, capEnd);

    assert.ok(capSection.includes('allow get, list: if isValidId(userId) && (isOwner(userId) || isBootstrapAdmin());'));
    assert.ok(capSection.includes('allow update: if false;'));
    assert.ok(capSection.includes('incoming().encrypted == true'));
  });

  it('enforces Stage 6A owner-private reads and admin-only writes on bookingRequests and subscriptions until DEC-17', () => {
    const bookingStart = rulesText.indexOf('match /bookingRequests/{requestId}');
    const subStart = rulesText.indexOf('match /subscriptions/{subscriptionId}');
    assert.ok(bookingStart > 0 && subStart > bookingStart);

    const bookingSection = rulesText.slice(bookingStart, subStart);
    const subSection = rulesText.slice(subStart);

    assert.ok(bookingSection.includes('existing().ownerId == request.auth.uid || isAdmin()'));
    assert.ok(bookingSection.includes('existing().ownerId == request.auth.uid || isBootstrapAdmin()'));
    assert.match(bookingSection, /allow create:[\s\S]*?isAdmin\(\)/);
    assert.match(bookingSection, /allow update:[\s\S]*?isAdmin\(\)/);
    assert.match(bookingSection, /allow delete:[\s\S]*?isAdmin\(\)/);
    assert.ok(bookingSection.includes('incoming().commissionPercent == 0'));
    assert.ok(bookingSection.includes('incoming().chargedUsd == 0'));

    assert.ok(subSection.includes('existing().ownerId == request.auth.uid || isAdmin()'));
    assert.ok(subSection.includes('existing().ownerId == request.auth.uid || isBootstrapAdmin()'));
    assert.match(subSection, /allow create:[\s\S]*?isAdmin\(\)/);
    assert.match(subSection, /allow update:[\s\S]*?isAdmin\(\)/);
    assert.match(subSection, /allow delete:[\s\S]*?isAdmin\(\)/);
    assert.ok(subSection.includes('incoming().chargedUsd == 0'));
    assert.ok(subSection.includes('incoming().dec17Approved == false'));
  });

  it('enforces Trusted Circle mutual consent (/trustedLinks), single-parent linking, zero-GPS dual-role safeCheckIns, and verified familyRooms without weakening global adult-to-minor block', () => {
    const familyLinksStart = rulesText.indexOf('match /familyLinks/{minorId}');
    const trustedLinksStart = rulesText.indexOf('match /trustedLinks/{linkId}');
    const safeCheckInsStart = rulesText.indexOf('match /safeCheckIns/{checkInId}');
    const familyRoomsStart = rulesText.indexOf('match /familyRooms/{roomId}');
    assert.ok(
      familyLinksStart > 0 &&
        trustedLinksStart > familyLinksStart &&
        safeCheckInsStart > trustedLinksStart &&
        familyRoomsStart > safeCheckInsStart
    );

    const familyLinksSection = rulesText.slice(familyLinksStart, trustedLinksStart);
    const trustedLinksSection = rulesText.slice(trustedLinksStart, safeCheckInsStart);
    const safeCheckInsSection = rulesText.slice(safeCheckInsStart, familyRoomsStart);
    const familyRoomsSection = rulesText.slice(familyRoomsStart);

    // Single-parent rule: keyed by minorId, cannot overwrite existing link, immutable parentId
    assert.ok(familyLinksSection.includes('!exists(/databases/$(database)/documents/familyLinks/$(minorId))'));
    assert.ok(familyLinksSection.includes('incoming().minorId == minorId'));
    assert.ok(familyLinksSection.includes('incoming().parentId == existing().parentId'));

    // Mutual consent invariant on /trustedLinks/{linkId}:
    // Step 1 create forces status == 'pending', senderConsented == true, receiverConsented == false (cannot force-monitor)
    // AND strictly requires isVerifiedAdultAccount(request.auth.uid) (isVerifiedAdult == true && isMinor == false)
    assert.ok(trustedLinksSection.includes("incoming().status == 'pending'"));
    assert.ok(trustedLinksSection.includes('incoming().senderConsented == true'));
    assert.ok(trustedLinksSection.includes('incoming().receiverConsented == false'));
    assert.ok(trustedLinksSection.includes('isVerifiedAdultAccount(request.auth.uid)'));
    assert.ok(rulesText.includes('function isVerifiedAdultAccount(uid)'));
    assert.ok(
      rulesText.includes(
        'get(/databases/$(database)/documents/users/$(uid)).data.isVerifiedAdult == true'
      )
    );
    assert.ok(
      rulesText.includes(
        'get(/databases/$(database)/documents/users/$(uid)).data.isMinor == false'
      )
    );
    // Fail-closed minor lock on /users/{userId}: once isMinor == true, user cannot unlock isMinor, set isVerifiedAdult == true, or store generatedTrustedLinkCode
    assert.ok(
      rulesText.includes(
        "(!('isMinor' in data) || data.isMinor == false || (!('isVerifiedAdult' in data) || data.isVerifiedAdult == false))"
      )
    );
    assert.ok(
      rulesText.includes(
        "(!('generatedTrustedLinkCode' in data) || (('isVerifiedAdult' in data) && data.isVerifiedAdult == true && (!('isMinor' in data) || data.isMinor == false)))"
      )
    );
    assert.ok(
      rulesText.includes(
        "&& !('generatedTrustedLinkCode' in incoming())"
      )
    );
    // Step 2 update strictly requires receiverId == request.auth.uid and pending -> accepted/declined
    assert.ok(trustedLinksSection.includes('existing().receiverId == request.auth.uid'));
    assert.ok(trustedLinksSection.includes("existing().status == 'pending'"));
    assert.ok(trustedLinksSection.includes("incoming().status == 'accepted'"));
    assert.ok(trustedLinksSection.includes('incoming().receiverConsented == true'));

    // Validator enforces mutual consent & minor-to-minor block at schema layer too
    const trustedLinkFnStart = rulesText.indexOf('function isValidTrustedLink(data)');
    const trustedLinkFnEnd = rulesText.indexOf('function isValidFamilySafeCheckIn(data)', trustedLinkFnStart);
    const trustedLinkFn = rulesText.slice(trustedLinkFnStart, trustedLinkFnEnd);
    assert.ok(
      trustedLinkFn.includes(
        "data.status != 'accepted' || (data.senderConsented == true && data.receiverConsented == true)"
      )
    );
    assert.ok(
      trustedLinkFn.includes(
        "!((('senderIsMinor' in data) && data.senderIsMinor == true) && (('receiverIsMinor' in data) && data.receiverIsMinor == true))"
      )
    );

    // Zero-GPS dual-role safeCheckIns validator: allows Hotel preset, strictly excludes latitude/longitude/coords/gps
    const safeCheckInFnStart = rulesText.indexOf('function isValidFamilySafeCheckIn(data)');
    const safeCheckInFnEnd = rulesText.indexOf('function isValidFamilyRoom(data)', safeCheckInFnStart);
    const safeCheckInFn = rulesText.slice(safeCheckInFnStart, safeCheckInFnEnd);
    assert.ok(safeCheckInFn.includes("'destinationName', 'preset', 'checkedInAt', 'createdAt'"));
    assert.ok(safeCheckInFn.includes("'Hotel'"));
    assert.ok(!safeCheckInFn.includes('latitude'));
    assert.ok(!safeCheckInFn.includes('longitude'));
    assert.ok(!safeCheckInFn.includes('coords'));
    assert.ok(safeCheckInsSection.includes('allow update: if false;'));
    assert.ok(
      safeCheckInsSection.includes(
        "get(/databases/$(database)/documents/trustedLinks/$(incoming().trustedLinkId)).data.status == 'accepted'"
      )
    );

    // Family Rooms require verified active familyLinks binding for both rooms and messages
    assert.ok(familyRoomsSection.includes('exists(/databases/$(database)/documents/familyLinks/$(incoming().minorId))'));
    assert.ok(familyRoomsSection.includes('get(/databases/$(database)/documents/familyLinks/$(incoming().minorId)).data.parentId == incoming().parentId'));
    assert.ok(familyRoomsSection.includes('match /messages/{messageId}'));

    // Global messageRooms adult-to-minor block remains strictly enforced
    assert.ok(rulesText.includes('!(data.containsMinor && data.containsAdult)'));
  });

  it('never calls get() or exists() inside any allow list rule (O(n) query protection)', () => {
    const listRuleMatches = rulesText.match(/allow\s+(?:get,\s*)?list:[^;]+;/g) ?? [];
    assert.equal(listRuleMatches.length, 33, 'Expected all 33 collections to define an allow list rule');
    for (const rule of listRuleMatches) {
      assert.ok(
        !rule.includes('get(') && !rule.includes('exists(') && !rule.includes('isAdmin('),
        `Found forbidden lookup inside allow list rule: ${rule}`
      );
    }
  });

  it('never exposes GEMINI_API_KEY or firebase-admin inside client /src bundle', () => {
    const srcFiles = collectClientFiles(path.join(ROOT, 'src'));
    assert.ok(srcFiles.length > 10);
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(
        !content.includes('GEMINI_API_KEY'),
        `Client file must never reference GEMINI_API_KEY: ${file}`
      );
      assert.ok(
        !content.includes('firebase-admin'),
        `Client file must never import firebase-admin: ${file}`
      );
    }
  });
});
