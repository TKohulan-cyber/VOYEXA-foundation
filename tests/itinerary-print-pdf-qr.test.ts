import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { DESTINATIONS, SEED_PLACES } from '../src/data/catalog';
import {
  buildOfflineStopQrPayload,
  buildPrintableItineraryModel,
  buildStandalonePrintableHtml,
  generatePrintableQrAssets,
  OFFLINE_PRINT_PRIVACY_NOTICE,
} from '../src/lib/itineraryPrintExport';
import {
  Expense,
  ItineraryItem,
  PackingItem,
  SandboxReservation,
  Trip,
} from '../src/types/voyexa';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const sampleTrip: Trip = {
  id: 'trip-print-kyoto',
  name: 'Kyoto Autumn <Escape>',
  startingLocation: 'London, UK',
  destinationId: 'kyoto',
  departureDate: '2026-10-10',
  returnDate: '2026-10-12',
  travellers: 2,
  purpose: 'Leisure',
  budgetTier: 'Moderate',
  budgetLimit: 1800,
  currency: 'USD',
  interests: ['History & Culture', 'Food'],
  notes: 'Pack light layers & rail pass.',
  createdAt: '2026-09-01T10:00:00Z',
};

const kyotoDestination = DESTINATIONS.find((d) => d.id === 'kyoto') ?? null;
const kyotoPlace = SEED_PLACES.find((p) => p.destinationId === 'kyoto');

const sampleItems: ItineraryItem[] = [
  {
    id: 'item-2',
    tripId: sampleTrip.id,
    placeId: kyotoPlace?.id,
    title: kyotoPlace?.name ?? 'Fushimi Inari Shrine',
    itemType: 'Attraction',
    dayNumber: 1,
    sortOrder: 2,
    startTime: '14:00',
    notes: 'Walk torii gate trail at golden hour',
    latitude: kyotoPlace?.latitude ?? 34.9671,
    longitude: kyotoPlace?.longitude ?? 135.7727,
  },
  {
    id: 'item-1',
    tripId: sampleTrip.id,
    title: 'Morning Matcha Tasting',
    itemType: 'Meal',
    dayNumber: 1,
    sortOrder: 1,
    startTime: '09:30',
    notes: 'Cash-friendly local tea house',
  },
  {
    id: 'item-3',
    tripId: sampleTrip.id,
    title: 'Arashiyama Bamboo Walk',
    itemType: 'Attraction',
    dayNumber: 2,
    sortOrder: 1,
    startTime: '08:00',
    notes: 'Arrive early before crowds',
    latitude: 35.0169,
    longitude: 135.6713,
  },
  {
    id: 'item-other-trip',
    tripId: 'other-trip-id',
    title: 'Should Not Appear',
    itemType: 'Attraction',
    dayNumber: 1,
    sortOrder: 1,
    startTime: '10:00',
    notes: '',
  },
];

const sampleExpenses: Expense[] = [
  {
    id: 'exp-1',
    tripId: sampleTrip.id,
    title: 'Shinkansen Tickets',
    category: 'Transport',
    amountOriginal: 28000,
    currencyOriginal: 'JPY',
    amountConverted: 195.5,
    currencyBase: 'USD',
    fxRateUsed: 0.00698,
    fxTimestamp: '2026-10-01',
    date: '2026-10-10',
  },
];

const samplePacking: PackingItem[] = [
  {
    id: 'pack-1',
    tripId: sampleTrip.id,
    name: 'Universal Power Adapter',
    category: 'Gear',
    quantity: 1,
    packed: true,
    source: 'Manual',
  },
  {
    id: 'pack-2',
    tripId: sampleTrip.id,
    name: 'Lightweight Rain Shell',
    category: 'Clothing',
    quantity: 1,
    packed: false,
    source: 'Manual',
  },
];

const sampleReservations: SandboxReservation[] = [
  {
    id: 'res-1',
    tripId: sampleTrip.id,
    destinationId: 'kyoto',
    placeId: kyotoPlace?.id ?? 'place-1',
    placeName: 'Gion Kaiseki Table',
    placeCategory: 'Restaurant',
    address: 'Gion, Kyoto',
    requestedDate: '2026-10-10',
    requestedTime: '19:30',
    partySize: 2,
    specialNotes: 'Window seat',
    referenceCode: 'VYX-SBX-7741',
    status: 'Pending Partner Review',
    commissionPercent: 0,
    isSandboxSimulation: true,
    createdAt: '2026-09-15T12:00:00Z',
  },
];

describe('Print & PDF Trip Itinerary Export with Offline QR Codes', () => {
  it('1. Builds day-grouped printable itinerary model with sorted stops, enriched place details, budget, and compact offline QR payloads', () => {
    const model = buildPrintableItineraryModel({
      trip: sampleTrip,
      destination: kyotoDestination,
      itineraryItems: sampleItems,
      places: SEED_PLACES,
      expenses: sampleExpenses,
      packingItems: samplePacking,
      reservations: sampleReservations,
    });

    assert.equal(model.tripId, sampleTrip.id);
    assert.equal(model.durationDays, 3);
    assert.equal(model.totalStops, 3);
    assert.equal(model.totalSpent, 195.5);
    assert.equal(model.days.length, 3);
    assert.equal(model.days[0].isoDate, '2026-10-10');
    assert.equal(model.days[1].isoDate, '2026-10-11');
    assert.equal(model.days[2].isoDate, '2026-10-12');

    // Day 1 stops are sorted by sortOrder / time (09:30 before 14:00)
    assert.equal(model.days[0].stops.length, 2);
    assert.equal(model.days[0].stops[0].title, 'Morning Matcha Tasting');
    assert.equal(model.days[0].stops[0].geoQrPayload, null);
    assert.equal(model.days[0].stops[1].startTime, '14:00');
    assert.ok(model.days[0].stops[1].geoQrPayload?.startsWith('geo:'));
    if (kyotoPlace?.address) {
      assert.equal(model.days[0].stops[1].address, kyotoPlace.address);
    }

    // Master QR & Day QRs stay compact and privacy-minimized
    assert.ok(model.masterQrPayload.includes('VOYEXA OFFLINE ITINERARY'));
    assert.ok(model.masterQrPayload.length <= 900);
    assert.ok(model.days[0].dayQrPayload.includes('VOYEXA DAY 1 (2026-10-10)'));
    assert.ok(model.days[0].dayQrPayload.length <= 700);
    assert.equal(
      buildOfflineStopQrPayload('Arashiyama', 35.0169, 135.6713),
      'geo:35.01690,135.67130?q=35.01690,135.67130(Arashiyama)'
    );
    assert.equal(buildOfflineStopQrPayload('Unmapped Stop'), null);
  });

  it('2. Generates real offline PNG QR data URLs and standalone escaped offline HTML document', async () => {
    const model = buildPrintableItineraryModel({
      trip: sampleTrip,
      destination: kyotoDestination,
      itineraryItems: sampleItems,
      places: SEED_PLACES,
      expenses: sampleExpenses,
      packingItems: samplePacking,
      reservations: sampleReservations,
    });

    const assets = await generatePrintableQrAssets(model);
    assert.ok(assets.masterQrDataUrl?.startsWith('data:image/png;base64,'));
    assert.ok(assets.dayQrDataUrls[1]?.startsWith('data:image/png;base64,'));
    assert.ok(assets.dayQrDataUrls[2]?.startsWith('data:image/png;base64,'));
    assert.ok(assets.stopQrDataUrls['item-2']?.startsWith('data:image/png;base64,'));
    assert.ok(assets.stopQrDataUrls['item-3']?.startsWith('data:image/png;base64,'));
    assert.equal(assets.stopQrDataUrls['item-1'], undefined);

    const html = buildStandalonePrintableHtml(model, assets, {
      includeDayQrs: true,
      includeStopQrs: true,
      includeBudget: true,
      includePacking: true,
      includeReservations: true,
    });

    assert.ok(html.includes('<!DOCTYPE html>'));
    assert.ok(html.includes('@media print'));
    assert.ok(html.includes('data:image/png;base64,'));
    assert.ok(html.includes('Kyoto Autumn &lt;Escape&gt;'), 'Must escape HTML characters safely');
    assert.ok(html.includes('DEC-17'));
    assert.ok(html.includes(OFFLINE_PRINT_PRIVACY_NOTICE));
  });

  it('3. Wires Print / PDF export modal, TripsView trigger, and @media print CSS with Royal UI hygiene', () => {
    const modalSrc = readSrc('src/components/ItineraryPrintExportModal.tsx');
    const tripsSrc = readSrc('src/components/TripsView.tsx');
    const cssSrc = readSrc('src/index.css');

    assert.ok(modalSrc.includes('window.print()'));
    assert.ok(modalSrc.includes('voyexa-printing-itinerary'));
    assert.ok(modalSrc.includes('voyexa-print-itinerary-sheet'));
    assert.ok(modalSrc.includes('generatePrintableQrAssets'));
    assert.ok(modalSrc.includes('Download Offline HTML'));
    assert.ok(modalSrc.includes('Print / Save as PDF'));
    assert.ok(modalSrc.includes('min-h-[44px]'));
    assert.doesNotMatch(modalSrc, /animate-spin|border-l-4|window\.open\(|dangerouslySetInnerHTML/);

    assert.ok(tripsSrc.includes('ItineraryPrintExportModal'));
    assert.ok(tripsSrc.includes('Print / PDF'));

    assert.ok(cssSrc.includes('@media print'));
    assert.ok(cssSrc.includes('body.voyexa-printing-itinerary'));
    assert.ok(cssSrc.includes('break-inside: avoid'));
    assert.ok(cssSrc.includes('print-color-adjust: exact'));
  });
});
