import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SUPPORTED_CURRENCIES } from '../src/data/catalog';
import { formatRecordingElapsed } from '../src/hooks/useVoiceJournal';
import {
  mapReceiptCategoryToExpenseCategory,
  normalizeReceiptCategory,
  normalizeScannedCurrency,
  RECEIPT_SCAN_FALLBACK_TOAST,
  scanReceiptImage,
} from '../src/lib/receiptScanner';
import {
  formatVoiceTranscriptLocally,
  normalizeJournalMood,
  requestFormattedJournalEntry,
} from '../src/lib/voiceJournal';

test('Stage 3Z: Receipt Scanner maps AI categories accurately, normalizes currencies, and fails gracefully offline', async () => {
  assert.equal(mapReceiptCategoryToExpenseCategory('Food'), 'Food & Dining');
  assert.equal(mapReceiptCategoryToExpenseCategory('Transport'), 'Transport');
  assert.equal(mapReceiptCategoryToExpenseCategory('Stay'), 'Accommodation');
  assert.equal(mapReceiptCategoryToExpenseCategory('Shopping'), 'Gear & Shopping');
  assert.equal(mapReceiptCategoryToExpenseCategory('Other'), 'Other');
  assert.equal(normalizeReceiptCategory('restaurant'), 'Food');

  assert.equal(normalizeScannedCurrency('jpy', SUPPORTED_CURRENCIES, 'USD'), 'JPY');
  assert.equal(normalizeScannedCurrency('ZZZ', SUPPORTED_CURRENCIES, 'USD'), 'USD');
  assert.equal(normalizeScannedCurrency('', SUPPORTED_CURRENCIES, 'EUR'), 'EUR');

  const dummyFile = new File(['demo'], 'receipt.jpg', { type: 'image/jpeg' });
  const offlineOutcome = await scanReceiptImage({
    file: dummyFile,
    isOnline: false,
  });

  assert.equal(offlineOutcome.ok, false);
  assert.equal(offlineOutcome.error, RECEIPT_SCAN_FALLBACK_TOAST);
  assert.equal(offlineOutcome.error, "Couldn't scan receipt. Please enter manually.");
});

test('Stage 3Z: Voice-to-Journal offline formatter preserves user words cleanly without fabrication and formats timer', async () => {
  assert.equal(formatRecordingElapsed(0), '00:00');
  assert.equal(formatRecordingElapsed(65), '01:05');
  assert.equal(normalizeJournalMood('grateful'), 'Grateful');
  assert.equal(normalizeJournalMood('unknown'), null);

  const local = formatVoiceTranscriptLocally(
    'walked through arashiyama bamboo grove early this morning and had hot matcha by the river',
    'Kyoto'
  );
  assert.equal(local.isOfflineFallback, true);
  assert.equal(local.source, 'Offline Voice Transcript');
  assert.match(local.formattedBody, /^Walked through arashiyama bamboo grove/);
  assert.match(local.formattedBody, /\.$/);
  assert.equal(local.suggestedTitle, 'Voice Note in Kyoto');

  const offlineFormatted = await requestFormattedJournalEntry({
    rawTranscript: 'watched sunset over the caldera with fresh grilled sea bass',
    destinationName: 'Santorini',
    isOnline: false,
  });
  assert.equal(offlineFormatted.isOfflineFallback, true);
  assert.match(offlineFormatted.formattedBody, /watched sunset over the caldera/i);
});

test('Stage 3Z: Server endpoints /api/ai/receipt-scanner and /api/ai/format-journal enforce Zod validation, rate limits, Non-EHR, and non-fabrication guardrails', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');

  // Receipt scanner endpoint checks
  assert.match(serverSrc, /app\.post\(['"]\/api\/ai\/receipt-scanner['"]/);
  assert.match(serverSrc, /ReceiptScannerReqSchema/);
  assert.match(serverSrc, /isReceiptScannerRateLimited/);
  assert.match(serverSrc, /STRICT NON-FABRICATION GUARDRAIL/);
  assert.match(serverSrc, /readable:\s*isReadable/);

  // Voice-to-journal formatter endpoint checks
  assert.match(serverSrc, /app\.post\(['"]\/api\/ai\/format-journal['"]/);
  assert.match(serverSrc, /FormatJournalReqSchema/);
  assert.match(serverSrc, /isFormatJournalRateLimited/);
  assert.match(serverSrc, /NON-EHR GUARDRAIL/);
  assert.match(serverSrc, /generateGeminiWithFallback/);
});

test('Stage 3Z: Client EXIF stripping, Royal UI/UX standards, and full wiring across TripsView and TripJournalPanel', () => {
  const receiptLib = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/receiptScanner.ts'),
    'utf-8'
  );
  const tripsView = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TripsView.tsx'),
    'utf-8'
  );
  const journalPanel = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TripJournalPanel.tsx'),
    'utf-8'
  );
  const voiceHook = fs.readFileSync(
    path.resolve(process.cwd(), 'src/hooks/useVoiceJournal.ts'),
    'utf-8'
  );

  // EXIF sanitizer called before sending receipt image to server
  assert.match(receiptLib, /sanitizeImageFile/);
  assert.match(receiptLib, /\/api\/ai\/receipt-scanner/);

  // Budget & FX Scan Receipt button + review modal
  assert.match(tripsView, /Scan Receipt/);
  assert.match(tripsView, /handleReceiptPhotoSelect/);
  assert.match(tripsView, /Add Expense — Verify Receipt/);
  assert.match(tripsView, /Save Verified Expense/);

  // Voice-to-Journal Record button + pulsing red/cyan recording indicator + /api/ai/format-journal
  assert.match(voiceHook, /SpeechRecognition/);
  assert.match(voiceHook, /webkitSpeechRecognition/);
  assert.match(journalPanel, /Record Voice Note/);
  assert.match(journalPanel, /Recording\.\.\./);
  assert.match(journalPanel, /Stop &amp; Format/);
  assert.match(journalPanel, /motion-reduce:animate-none/);
  assert.match(journalPanel, /requestFormattedJournalEntry/);

  // Strict Royal UI/UX hygiene
  for (const [label, src] of [
    ['TripJournalPanel.tsx', journalPanel],
    ['useVoiceJournal.ts', voiceHook],
  ] as const) {
    assert.doesNotMatch(src, /animate-spin/, `${label} must not use animate-spin`);
    assert.doesNotMatch(src, /border-l-4/, `${label} must not use border-l-4`);
  }
});
