import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSignedOutCleanState, createDefaultState } from '../src/lib/storage';

const ROOT = process.cwd();

describe('Stage 3E — AI Packing Assistant & Travel Journal Verification', () => {
  it('initializes offline IndexedDB state with packingItems, packingMetaByTrip, and journalEntries and wipes them on sign-out', () => {
    const defaults = createDefaultState();
    assert.ok(Array.isArray(defaults.packingItems));
    assert.equal(defaults.packingItems.length, 0);
    assert.deepEqual(defaults.packingMetaByTrip, {});
    assert.ok(Array.isArray(defaults.journalEntries));
    assert.equal(defaults.journalEntries.length, 0);

    const dirtyState = {
      ...defaults,
      packingItems: [
        {
          id: 'pack-1',
          tripId: 'trip-kyoto-sample',
          category: 'Clothing' as const,
          name: 'Compact rain shell',
          quantity: 1,
          packed: true,
          source: 'AI Suggestion' as const,
        },
      ],
      packingMetaByTrip: {
        'trip-kyoto-sample': {
          tripId: 'trip-kyoto-sample',
          source: 'AI Suggestion' as const,
          model: 'gemini-3.1-flash-lite',
          generatedAt: '2026-11-23T12:00:00Z',
          summary: 'Layered autumn essentials for Kyoto.',
          disclaimer: 'AI Suggestion only. Verify airline and customs regulations.',
        },
      },
      journalEntries: [
        {
          id: 'journal-1',
          tripId: 'trip-kyoto-sample',
          title: 'Morning walk at Fushimi Inari',
          body: 'Quiet cedar trails before sunrise.',
          entryDate: '2026-12-08',
          photos: ['data:image/jpeg;base64,/9j/4AAQSkZJRg=='],
          photoCount: 1,
          createdAt: '2026-12-08T07:30:00Z',
          updatedAt: '2026-12-08T07:30:00Z',
        },
      ],
    };

    const cleaned = buildSignedOutCleanState(dirtyState);
    assert.equal(cleaned.packingItems.length, 0);
    assert.deepEqual(cleaned.packingMetaByTrip, {});
    assert.equal(cleaned.journalEntries.length, 0);
  });

  it('wires TripJournalPanel photo uploads strictly through EXIF/GPS canvas sanitizer with referrerPolicy protection', () => {
    const journalSource = fs.readFileSync(
      path.join(ROOT, 'src/components/TripJournalPanel.tsx'),
      'utf8'
    );
    assert.ok(
      journalSource.includes("import { sanitizeImageFile } from '../lib/mediaSanitizer';"),
      'TripJournalPanel must import sanitizeImageFile from mediaSanitizer'
    );
    assert.ok(
      journalSource.includes('await sanitizeImageFile(file)'),
      'TripJournalPanel must process every uploaded image through sanitizeImageFile'
    );
    assert.ok(
      journalSource.includes('referrerPolicy="no-referrer"'),
      'TripJournalPanel images must set referrerPolicy="no-referrer"'
    );
    assert.ok(
      !journalSource.includes('URL.createObjectURL'),
      'TripJournalPanel should not bypass canvas re-encoding with raw object URLs'
    );
  });

  it('enforces AI Suggestion labeling, disclaimer, interactive checkboxes, and >=44px touch targets in TripPackingPanel', () => {
    const packingSource = fs.readFileSync(
      path.join(ROOT, 'src/components/TripPackingPanel.tsx'),
      'utf8'
    );
    assert.ok(packingSource.includes('AI Suggestion:'));
    assert.ok(packingSource.includes('meta.disclaimer'));
    assert.ok(packingSource.includes('role="checkbox"'));
    assert.ok(packingSource.includes('aria-checked={item.packed}'));
    assert.ok(packingSource.includes('min-h-[44px]'));
    assert.ok(packingSource.includes('Saved locally to IndexedDB for offline packing'));
  });

  it('mounts Generate Packing List button next to AI Itinerary and adds Travel Journal tab in TripsView', () => {
    const tripsViewSource = fs.readFileSync(
      path.join(ROOT, 'src/components/TripsView.tsx'),
      'utf8'
    );
    assert.ok(tripsViewSource.includes('Generate AI Itinerary'));
    assert.ok(tripsViewSource.includes('Generate Packing List'));
    assert.ok(tripsViewSource.includes('/api/ai/packing'));
    assert.ok(tripsViewSource.includes('Travel Journal'));
    assert.ok(tripsViewSource.includes('<TripPackingPanel'));
    assert.ok(tripsViewSource.includes('<TripJournalPanel'));
  });

  it('enforces server-side Zod validation, non-medical boundary, and fallback Gemini logic on POST /api/ai/packing', () => {
    const serverSource = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
    const routeIdx = serverSource.indexOf("app.post('/api/ai/packing'");
    assert.ok(routeIdx > 0, 'Expected POST /api/ai/packing route in server.ts');
    const routeSlice = serverSource.slice(routeIdx, routeIdx + 6500);

    assert.ok(routeSlice.includes('PackingReqSchema.safeParse'));
    assert.ok(routeSlice.includes('generateGeminiWithFallback'));
    assert.ok(routeSlice.includes("source: 'AI Suggestion'"));
    assert.ok(
      routeSlice.toLowerCase().includes('non-medical') ||
        routeSlice.toLowerCase().includes('prescription'),
      'Packing system instruction must enforce non-medical guardrails'
    );
    assert.ok(
      routeSlice.includes('VOYEXA AI packing assistant is temporarily unavailable. Please try again.'),
      'Packing route must return user-friendly JSON error without leaking SDK internals'
    );
  });
});
