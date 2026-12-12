import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildTransitTicketIcsFilename,
  generateTransitTicketICS,
  generateTransitTicketsBundleICS,
  isTrainOrBusReservation,
} from '../src/lib/calendarExport';
import { SandboxReservation } from '../src/types/voyexa';

function makeReservation(overrides: Partial<SandboxReservation> = {}): SandboxReservation {
  return {
    id: 'res-train-1',
    tripId: 'trip-kyoto-1',
    placeId: 'sbx-train-kyoto-1',
    placeName: 'JR Central Shinkansen · Nozomi 24 (KYT → TYO)',
    placeCategory: 'Train',
    destinationId: 'kyoto',
    address: 'Kyoto Station → Tokyo Station · 08:30 - 10:42 (2h 12m)',
    requestedDate: '2026-09-14',
    requestedTime: '08:30',
    partySize: 2,
    specialNotes: 'High-Speed Rail · Reserved Ordinary Car · Platform Track 12',
    status: 'Pending Partner Review',
    commissionPercent: 0,
    isSandboxSimulation: true,
    poweredByLabel: 'Powered by Expedia',
    ticketType: 'Sandbox Booking Confirmation',
    referenceCode: 'VYX-SBX-TR88',
    createdAt: '2026-09-01T10:00:00.000Z',
    ...overrides,
  };
}

test('isTrainOrBusReservation accurately classifies Train and Bus/Transport reservations', () => {
  assert.equal(isTrainOrBusReservation(makeReservation({ placeCategory: 'Train' })), true);
  assert.equal(
    isTrainOrBusReservation(
      makeReservation({
        placeCategory: 'Transport',
        placeName: 'Kyoto Station Karasuma Central Bus Terminal',
      })
    ),
    true
  );
  assert.equal(
    isTrainOrBusReservation(
      makeReservation({
        placeCategory: 'Hotel',
        placeName: 'Park Hyatt Kyoto',
        specialNotes: 'Early check-in requested',
      })
    ),
    false
  );
  assert.equal(
    isTrainOrBusReservation(
      makeReservation({
        placeCategory: 'Flight',
        placeName: 'ANA · NH 212 (LHR → KIX)',
        specialNotes: 'Economy Flex',
      })
    ),
    false
  );
});

test('generateTransitTicketICS produces valid RFC 5545 calendar output for train tickets with arrival time and 30-min VALARM', () => {
  const trainRes = makeReservation();
  const ics = generateTransitTicketICS(trainRes, {
    tripName: 'Autumn in Kyoto',
    platform: 'Track 12',
    operator: 'JR Central',
    coachClass: 'Green Car',
  });

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('\r\nEND:VCALENDAR'));
  assert.ok(ics.includes('VERSION:2.0\r\n'));
  assert.ok(ics.includes('BEGIN:VEVENT\r\n'));
  assert.ok(ics.includes('END:VEVENT\r\n'));
  assert.ok(ics.includes('UID:voyexa-ticket-res-train-1@voyexa.app\r\n'));
  assert.ok(ics.includes('DTSTART:20260914T083000\r\n'));
  assert.ok(ics.includes('DTEND:20260914T104200\r\n'));
  assert.ok(ics.includes('SUMMARY:[Train Ticket] JR Central Shinkansen'));
  assert.ok(ics.includes('CATEGORIES:TRAIN,RAIL,TRANSIT,VOYEXA\r\n'));
  assert.ok(ics.includes('STATUS:TENTATIVE\r\n'));
  assert.ok(ics.includes('BEGIN:VALARM\r\n'));
  assert.ok(ics.includes('TRIGGER:-PT30M\r\n'));
  assert.ok(ics.includes('END:VALARM\r\n'));
  assert.ok(ics.includes('VYX-SBX-TR88'));
  assert.ok(ics.includes('No payment or confirmed booking is made. Sandbox simulation only.'));
});

test('generateTransitTicketICS handles bus tickets, special character escaping, and overnight arrival rollovers', () => {
  const busRes = makeReservation({
    id: 'res-bus-overnight',
    placeName: 'Willer Express Overnight Coach, Kyoto; Tokyo',
    placeCategory: 'Transport',
    address: 'Kyoto Station Bus Terminal, Bay 3',
    requestedDate: '2026-09-14',
    requestedTime: '23:15',
    partySize: 1,
    specialNotes: 'Window seat\nLuggage tag included',
    referenceCode: 'VYX-SBX-BS09',
  });

  const ics = generateTransitTicketICS(busRes, {
    arrivalTime: '06:30',
  });

  assert.ok(ics.includes('DTSTART:20260914T231500\r\n'));
  assert.ok(ics.includes('DTEND:20260915T063000\r\n'), 'Overnight arrival must advance to next calendar day');
  assert.ok(ics.includes('SUMMARY:[Bus Ticket] Willer Express Overnight Coach\\, Kyoto\\; Tokyo\r\n'));
  assert.ok(ics.includes('CATEGORIES:BUS,TRANSIT,VOYEXA\r\n'));
  assert.ok(ics.includes('Window seat\\nLuggage tag included'));

  const filename = buildTransitTicketIcsFilename(busRes);
  assert.equal(filename, 'voyexa_bus_ticket_vyx-sbx-bs09_2026-09-14.ics');
});

test('generateTransitTicketsBundleICS bundles only train and bus tickets in chronological order', () => {
  const trainLate = makeReservation({
    id: 't-2',
    requestedDate: '2026-09-16',
    requestedTime: '14:15',
    referenceCode: 'VYX-SBX-TR02',
  });
  const busEarly = makeReservation({
    id: 'b-1',
    placeName: 'Airport Limousine Bus to Kyoto',
    placeCategory: 'Transport',
    requestedDate: '2026-09-14',
    requestedTime: '10:00',
    referenceCode: 'VYX-SBX-BS01',
  });
  const hotelExcluded = makeReservation({
    id: 'h-1',
    placeName: 'Hotel The Mitsui Kyoto',
    placeCategory: 'Hotel',
    requestedDate: '2026-09-14',
    requestedTime: '15:00',
    specialNotes: 'King room',
    referenceCode: 'VYX-SBX-HT01',
  });

  const bundle = generateTransitTicketsBundleICS(
    [trainLate, hotelExcluded, busEarly],
    'Kyoto Rail & Bus Escape'
  );

  const eventCount = (bundle.match(/BEGIN:VEVENT/g) || []).length;
  assert.equal(eventCount, 2, 'Bundle must include exactly the 2 train/bus reservations');
  assert.ok(!bundle.includes('Hotel The Mitsui Kyoto'), 'Non-transit hotel reservation must not be bundled');
  assert.ok(
    bundle.indexOf('VYX-SBX-BS01') < bundle.indexOf('VYX-SBX-TR02'),
    'Bundled tickets must be sorted chronologically'
  );
});

test('UI surfaces expose accessible Export .ics buttons with VOYEXA governance compliance', () => {
  const root = process.cwd();
  const reservationsSrc = fs.readFileSync(
    path.join(root, 'src/components/TripReservationsPanel.tsx'),
    'utf8'
  );
  const trainTrackerSrc = fs.readFileSync(
    path.join(root, 'src/components/SimulatedTrainTrackerCard.tsx'),
    'utf8'
  );
  const partnerModalSrc = fs.readFileSync(
    path.join(root, 'src/components/PartnerBookingModal.tsx'),
    'utf8'
  );
  const mapSrc = fs.readFileSync(
    path.join(root, 'src/components/GlobalMapView.tsx'),
    'utf8'
  );

  assert.ok(reservationsSrc.includes('downloadTransitTicketICS'));
  assert.ok(reservationsSrc.includes('downloadTransitTicketsBundleICS'));
  assert.ok(reservationsSrc.includes('Export Train &amp; Bus (.ics)'));
  assert.ok(reservationsSrc.includes('Export .ics'));
  assert.ok(!reservationsSrc.includes('animate-spin'));
  assert.ok(!reservationsSrc.includes('border-l-4'));
  assert.ok(!reservationsSrc.includes('window.open('));

  assert.ok(trainTrackerSrc.includes('downloadTransitTicketICS'));
  assert.ok(trainTrackerSrc.includes('Export .ics'));
  assert.ok(!trainTrackerSrc.includes('animate-spin'));
  assert.ok(!trainTrackerSrc.includes('border-l-4'));
  assert.ok(!trainTrackerSrc.includes('window.open('));

  assert.ok(partnerModalSrc.includes('downloadTransitTicketICS'));
  assert.ok(partnerModalSrc.includes('Export .ics'));
  assert.ok(!partnerModalSrc.includes('animate-spin'));
  assert.ok(!partnerModalSrc.includes('border-l-4'));
  assert.ok(!partnerModalSrc.includes('window.open('));

  assert.ok(mapSrc.includes('Book Bus / Coach'));
});
