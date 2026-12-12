import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildCommunityPostFromPlayStoreRating,
  buildPlayStoreRating,
  calculatePlayStoreRatingsSummary,
  clampStarRating,
  formatStarGlyphs,
  mergePlayStoreRatings,
  PLAY_STORE_LISTING_URL,
  PLAY_STORE_RATING_LIMITS,
  SEED_PLAY_STORE_RATINGS,
} from '../src/lib/playStoreRatings';

test('calculatePlayStoreRatingsSummary computes accurate averages and star distributions', () => {
  const summary = calculatePlayStoreRatingsSummary(SEED_PLAY_STORE_RATINGS);
  assert.equal(summary.totalRatings, SEED_PLAY_STORE_RATINGS.length);
  assert.ok(summary.averageRating >= 4.0 && summary.averageRating <= 5.0);
  assert.equal(
    summary.distribution[1] +
      summary.distribution[2] +
      summary.distribution[3] +
      summary.distribution[4] +
      summary.distribution[5],
    SEED_PLAY_STORE_RATINGS.length
  );

  const emptySummary = calculatePlayStoreRatingsSummary([]);
  assert.equal(emptySummary.averageRating, 0);
  assert.equal(emptySummary.totalRatings, 0);
});

test('buildPlayStoreRating enforces schema length limits, clamps star ratings, and normalizes handles', () => {
  const longTitle = 'A'.repeat(200);
  const longComment = 'B'.repeat(1200);
  const built = buildPlayStoreRating({
    authorId: 'user-123',
    authorName: 'Maya Patel',
    authorHandle: 'maya_patel',
    starRating: 9,
    title: longTitle,
    comment: longComment,
    appVersion: '2.6.1',
    deviceLabel: 'Android · Pixel 9',
    sharedToFeed: true,
  });

  assert.equal(built.starRating, 5);
  assert.equal(clampStarRating(-3), 1);
  assert.equal(formatStarGlyphs(4), '★★★★☆');
  assert.equal(built.authorHandle, '@maya_patel');
  assert.equal(built.title.length, PLAY_STORE_RATING_LIMITS.titleMax);
  assert.equal(built.comment.length, PLAY_STORE_RATING_LIMITS.commentMax);
  assert.equal(built.verificationSource, 'Play Store Community Share');
  assert.equal(built.helpfulCount, 0);
  assert.equal(built.reported, false);
});

test('buildCommunityPostFromPlayStoreRating reflects star rating, headline, and verification source in Traveller Feed format', () => {
  const rating = buildPlayStoreRating({
    authorId: 'user-456',
    authorName: 'Liam Chen',
    authorHandle: '@liam_chen',
    starRating: 5,
    title: 'Incredible offline map & rail ticket companion',
    comment: 'Used the Kyoto Shinkansen tracker and exported tickets directly to .ics.',
    appVersion: '2.6.1',
    deviceLabel: 'Android · Galaxy S25',
  });

  const post = buildCommunityPostFromPlayStoreRating(rating, 'kyoto');
  assert.equal(post.authorId, 'user-456');
  assert.equal(post.destinationId, 'kyoto');
  assert.ok(post.caption.includes('★★★★★ 5/5'));
  assert.ok(post.caption.includes('Incredible offline map & rail ticket companion'));
  assert.ok(post.caption.includes('Play Store Community Share'));
  assert.equal(post.likes, 0);
});

test('mergePlayStoreRatings deduplicates by both id and playStoreReviewId and sorts newest-first', () => {
  const older = buildPlayStoreRating({
    authorId: 'u1',
    authorName: 'User One',
    authorHandle: '@u1',
    starRating: 4,
    title: 'Older Review',
    comment: 'Solid travel planner for Europe.',
    playStoreReviewId: 'gp-dup-001',
  });
  older.createdAt = '2026-08-01T10:00:00.000Z';

  const newerDuplicate = buildPlayStoreRating({
    authorId: 'u1',
    authorName: 'User One',
    authorHandle: '@u1',
    starRating: 5,
    title: 'Updated Review',
    comment: 'Updated to five stars after offline .ics release.',
    playStoreReviewId: 'gp-dup-001',
  });
  newerDuplicate.createdAt = '2026-09-01T10:00:00.000Z';

  const merged = mergePlayStoreRatings([newerDuplicate], [older]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].title, 'Updated Review');
  assert.equal(PLAY_STORE_LISTING_URL, 'https://play.google.com/store/apps/details?id=com.voyexa.app');
});

test('Firestore rules, blueprint schema, Express webhook API, and Community UI meet security and design standards', () => {
  const root = process.cwd();
  const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  const blueprintSrc = fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8');
  const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
  const panelSrc = fs.readFileSync(
    path.join(root, 'src/components/PlayStoreRatingsPanel.tsx'),
    'utf8'
  );
  const communitySrc = fs.readFileSync(
    path.join(root, 'src/components/CommunityView.tsx'),
    'utf8'
  );
  const envExampleSrc = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

  // Firestore rules & blueprint synchronicity
  assert.ok(rulesSrc.includes('function isValidPlayStoreRating(data)'));
  assert.ok(rulesSrc.includes('match /playStoreRatings/{ratingId}'));
  assert.ok(rulesSrc.includes("incoming().verificationSource in ['Play Store Community Share', 'Sandbox Play Webhook']"));
  assert.ok(blueprintSrc.includes('"PlayStoreRatingRecord"'));
  assert.ok(blueprintSrc.includes('"/playStoreRatings/{ratingId}"'));

  // Server webhook route security checks
  assert.ok(serverSrc.includes("app.get('/api/play-store/reviews'"));
  assert.ok(serverSrc.includes("app.post('/api/play-store/webhook'"));
  assert.ok(serverSrc.includes('crypto.timingSafeEqual'));
  assert.ok(serverSrc.includes('PlayStoreWebhookSchema'));
  assert.ok(serverSrc.includes('isPlayStoreRateLimited'));
  assert.ok(envExampleSrc.includes('GOOGLE_PLAY_WEBHOOK_SECRET='));

  // UI governance & Royal accessibility standards
  assert.ok(panelSrc.includes('min-h-[44px]'));
  assert.ok(panelSrc.includes('tabular-nums'));
  assert.ok(!panelSrc.includes('animate-spin'));
  assert.ok(!panelSrc.includes('border-l-4'));
  assert.ok(!panelSrc.includes('window.open('));
  assert.ok(!panelSrc.includes('dangerouslySetInnerHTML'));
  assert.ok(communitySrc.includes('PlayStoreRatingsPanel'));
  assert.ok(communitySrc.includes('Play Store Ratings'));
});
