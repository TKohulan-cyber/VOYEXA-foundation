import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AUDIO_GUIDE_UNSUPPORTED_TOAST,
  buildDayAudioScript,
  formatSpokenTime,
  isAudioGuideSupported,
  speakAudioGuideScript,
  stopAudioGuideSpeech,
} from '../src/lib/audioGuide';
import {
  calculateGroupSettlement,
  formatMoneyWithSymbol,
} from '../src/lib/debtSettlement';
import { Expense, FxRatesSnapshot, ItineraryItem, Trip } from '../src/types/voyexa';

const BASE_FX: FxRatesSnapshot = {
  base: 'USD',
  date: '2026-11-26',
  source: 'Offline Cached Baseline',
  fetchedAt: '2026-11-26T00:00:00.000Z',
  isLive: false,
  rates: {
    USD: 1,
    EUR: 0.9,
    GBP: 0.8,
    JPY: 150,
  },
};

function makeSharedTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 'trip-group-3q',
    name: 'Kyoto Friends Escape',
    startingLocation: 'Singapore',
    destinationId: 'kyoto',
    departureDate: '2026-12-10',
    returnDate: '2026-12-14',
    travellers: 3,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 3000,
    currency: 'USD',
    interests: ['History & Culture', 'Food'],
    notes: '',
    createdAt: '2026-11-01T00:00:00.000Z',
    isShared: true,
    ownerId: 'u-alice',
    ownerName: 'Alice',
    memberUids: ['u-alice', 'u-bob', 'u-cara'],
    memberNames: ['Alice', 'Bob', 'Cara'],
    ...overrides,
  };
}

function makeExpense(overrides: Partial<Expense> & { id: string; title: string }): Expense {
  return {
    tripId: 'trip-group-3q',
    category: 'Food & Dining',
    amountOriginal: 60,
    currencyOriginal: 'USD',
    amountConverted: 60,
    currencyBase: 'USD',
    fxRateUsed: 1,
    fxTimestamp: '2026-11-26',
    date: '2026-12-10',
    ...overrides,
  };
}

describe('Stage 3Q: AI Audio Guide & Offline Group Debt Settlement', () => {
  it('builds structured podcast-style Day Audio Guide scripts with natural spoken times', () => {
    assert.equal(formatSpokenTime('09:00'), '9 AM');
    assert.equal(formatSpokenTime('14:30'), '2:30 PM');
    assert.equal(formatSpokenTime('00:15'), '12:15 AM');

    const items: ItineraryItem[] = [
      {
        id: 'stop-2',
        tripId: 'trip-1',
        title: 'Nishiki Market',
        itemType: 'Meal',
        dayNumber: 2,
        sortOrder: 2,
        startTime: '12:30',
        notes: 'Sample matcha sweets and grilled skewers',
      },
      {
        id: 'stop-1',
        tripId: 'trip-1',
        title: 'Fushimi Inari Shrine',
        itemType: 'Attraction',
        dayNumber: 2,
        sortOrder: 1,
        startTime: '08:00',
        notes: 'Arrive early before tour buses',
      },
      {
        id: 'stop-3',
        tripId: 'trip-1',
        title: 'Gion Lantern Walk',
        itemType: 'Activity',
        dayNumber: 2,
        sortOrder: 3,
        startTime: '18:00',
        notes: '',
      },
    ];

    const script = buildDayAudioScript({
      dayNumber: 2,
      destinationName: 'Kyoto',
      items,
    });

    assert.equal(script.stopCount, 3);
    assert.ok(script.fullText.startsWith('Welcome to Day 2 in Kyoto. Your itinerary starts at 8 AM with Fushimi Inari Shrine.'));
    assert.ok(script.fullText.includes('Arrive early before tour buses.'));
    assert.ok(script.fullText.includes('Next, you will visit Nishiki Market at 12:30 PM.'));
    assert.ok(script.fullText.includes('Finally, at 6 PM, you will visit Gion Lantern Walk.'));
    assert.ok(script.estimatedSeconds >= 6);
  });

  it('handles unsupported browsers gracefully and cancels prior speech on rapid clicks', () => {
    // In Node, window.speechSynthesis is absent
    assert.equal(isAudioGuideSupported(), false);
    const script = buildDayAudioScript({ dayNumber: 1, destinationName: 'Kyoto', items: [] });
    const unsupportedResult = speakAudioGuideScript(script);
    assert.equal(unsupportedResult.ok, false);
    assert.equal(unsupportedResult.error, AUDIO_GUIDE_UNSUPPORTED_TOAST);

    // Mock browser Web Speech API to verify rapid-click cancel + stale-callback suppression
    const prevWindow = (globalThis as unknown as { window?: unknown }).window;
    let cancelCalls = 0;
    const spokenUtterances: Array<{
      text: string;
      onend?: () => void;
      onstart?: () => void;
    }> = [];

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      onstart?: () => void;
      onend?: () => void;
      onerror?: (e: unknown) => void;
      constructor(text: string) {
        this.text = text;
      }
    }

    (globalThis as unknown as { window: unknown }).window = {
      SpeechSynthesisUtterance: MockUtterance,
      speechSynthesis: {
        speaking: true,
        paused: false,
        cancel: () => {
          cancelCalls += 1;
        },
        speak: (u: MockUtterance) => {
          spokenUtterances.push(u);
        },
        pause: () => {},
        resume: () => {},
      },
    };

    try {
      assert.equal(isAudioGuideSupported(), true);

      let firstEnded = false;
      let secondEnded = false;

      const r1 = speakAudioGuideScript(script, {
        onEnd: () => {
          firstEnded = true;
        },
      });
      const r2 = speakAudioGuideScript(script, {
        onEnd: () => {
          secondEnded = true;
        },
      });

      assert.equal(r1.ok, true);
      assert.equal(r2.ok, true);
      assert.equal(cancelCalls, 2);
      assert.equal(spokenUtterances.length, 2);

      // Firing stale onend from utterance #1 must NOT trigger callback after rapid click #2
      spokenUtterances[0].onend?.();
      assert.equal(firstEnded, false);

      // Firing onend from active utterance #2 must trigger callback
      spokenUtterances[1].onend?.();
      assert.equal(secondEnded, true);

      stopAudioGuideSpeech();
      assert.equal(cancelCalls, 3);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as unknown as { window?: unknown }).window;
      } else {
        (globalThis as unknown as { window?: unknown }).window = prevWindow;
      }
    }
  });

  it('simplifies group debts into minimum transactions cleanly', () => {
    const trip = makeSharedTrip();
    // Alice pays $90, Bob pays $30, Cara pays $0 => Total $120, Fair share $40 each
    // Net: Alice +$50, Bob -$10, Cara -$40 => Minimum 2 transfers: Cara -> Alice $40, Bob -> Alice $10
    const expenses: Expense[] = [
      makeExpense({
        id: 'e1',
        title: 'Ryokan Stay',
        amountOriginal: 90,
        amountConverted: 90,
        paidByUid: 'u-alice',
        paidByName: 'Alice',
      }),
      makeExpense({
        id: 'e2',
        title: 'Ramen Dinner',
        amountOriginal: 30,
        amountConverted: 30,
        paidByUid: 'u-bob',
        paidByName: 'Bob',
      }),
    ];

    const summary = calculateGroupSettlement({
      trip,
      expenses,
      fxRates: BASE_FX,
    });

    assert.equal(summary.baseCurrency, 'USD');
    assert.equal(summary.totalSpent, 120);
    assert.equal(summary.perPersonShare, 40);
    assert.equal(summary.transactions.length, 2);
    assert.equal(summary.transactions[0].statement, 'Cara owes Alice $40.00');
    assert.equal(summary.transactions[1].statement, 'Bob owes Alice $10.00');
    assert.equal(summary.isSettled, false);
  });

  it('handles multi-currency expenses accurately in the group base currency', () => {
    // 2-member trip in USD: Alice pays 15,000 JPY (= $100.00 at 150 JPY/USD), Bob pays 45 EUR (= $50.00 at 0.9 EUR/USD)
    // Total = $150.00 => Fair share = $75.00 => Bob owes Alice $25.00
    const trip = makeSharedTrip({
      memberUids: ['u-alice', 'u-bob'],
      memberNames: ['Alice', 'Bob'],
      currency: 'USD',
    });

    const expenses: Expense[] = [
      makeExpense({
        id: 'fx-1',
        title: 'Shinkansen Tickets',
        amountOriginal: 15000,
        currencyOriginal: 'JPY',
        amountConverted: 15000,
        currencyBase: 'JPY', // Intentionally differs from trip base USD to test FX conversion!
        paidByUid: 'u-alice',
        paidByName: 'Alice',
      }),
      makeExpense({
        id: 'fx-2',
        title: 'Tea House',
        amountOriginal: 45,
        currencyOriginal: 'EUR',
        amountConverted: 45,
        currencyBase: 'EUR',
        paidByUid: 'u-bob',
        paidByName: 'Bob',
      }),
    ];

    const summary = calculateGroupSettlement({
      trip,
      expenses,
      fxRates: BASE_FX,
    });

    assert.equal(summary.totalSpent, 150);
    assert.equal(summary.perPersonShare, 75);
    assert.deepEqual(summary.currenciesConverted, ['EUR', 'JPY']);
    assert.equal(summary.transactions.length, 1);
    assert.equal(summary.transactions[0].statement, 'Bob owes Alice $25.00');
    assert.equal(formatMoneyWithSymbol(1500, 'JPY'), '¥1,500');
  });

  it('enforces Royal UI/UX rules and complete Stage 3Q component wiring in TripsView', () => {
    const root = process.cwd();
    const audioPlayerSrc = fs.readFileSync(path.join(root, 'src/components/AudioGuidePlayer.tsx'), 'utf8');
    const debtCardSrc = fs.readFileSync(path.join(root, 'src/components/GroupDebtSettlementCard.tsx'), 'utf8');
    const tripsViewSrc = fs.readFileSync(path.join(root, 'src/components/TripsView.tsx'), 'utf8');

    // Zero animate-spin; reduced-motion guard; >=44px touch targets
    assert.equal(audioPlayerSrc.includes('animate-spin'), false);
    assert.equal(debtCardSrc.includes('animate-spin'), false);
    assert.equal(audioPlayerSrc.includes('motion-reduce:animate-none'), true);
    assert.equal(audioPlayerSrc.includes('min-h-[44px]'), true);
    assert.equal(debtCardSrc.includes('min-h-[44px]'), true);

    // Key UI wiring and labels
    assert.equal(tripsViewSrc.includes('Play Audio Guide'), true);
    assert.equal(tripsViewSrc.includes('<AudioGuidePlayer'), true);
    assert.equal(tripsViewSrc.includes('<GroupDebtSettlementCard'), true);
    assert.equal(debtCardSrc.includes('Group Debt Settlement'), true);
    assert.equal(debtCardSrc.includes('Settle Up'), true);
  });
});
