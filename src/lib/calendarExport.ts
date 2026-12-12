import { Destination, ItineraryItem, SandboxReservation, Trip } from '../types/voyexa';
import { SANDBOX_RESERVATION_DISCLAIMER } from './sandboxReservations';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function addDays(baseIso: string, dayOffset: number): Date {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + dayOffset));
  return dt;
}

function formatLocalDateTime(date: Date, timeHm: string): string {
  const [hhRaw, mmRaw] = (timeHm || '09:00').split(':');
  const hh = String(Math.min(23, Math.max(0, Number(hhRaw) || 9))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(mmRaw) || 0))).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  const mo = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}${mo}${dd}T${hh}${mm}00`;
}

function addOneHour(timeHm: string): string {
  const [hhRaw, mmRaw] = (timeHm || '09:00').split(':');
  const nextH = (Number(hhRaw) || 9) + 1;
  if (nextH >= 24) return '23:59';
  return `${String(nextH).padStart(2, '0')}:${String(Number(mmRaw) || 0).padStart(2, '0')}`;
}

function parseMinutesFromHm(timeHm: string): number {
  const [hhRaw, mmRaw] = (timeHm || '09:00').split(':');
  const hh = Math.min(23, Math.max(0, Number(hhRaw) || 9));
  const mm = Math.min(59, Math.max(0, Number(mmRaw) || 0));
  return hh * 60 + mm;
}

function parseDurationMinutes(label?: string): number | null {
  if (!label) return null;
  const hoursMatch = label.match(/(\d+)\s*h/i);
  const minsMatch = label.match(/(\d+)\s*m/i);
  if (!hoursMatch && !minsMatch) return null;
  const total = (hoursMatch ? Number(hoursMatch[1]) * 60 : 0) + (minsMatch ? Number(minsMatch[1]) : 0);
  return total > 0 ? total : null;
}

function extractArrivalTimeFromText(text?: string): string | null {
  if (!text) return null;
  const match = text.match(/\b(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})\b/);
  if (!match) return null;
  const [hh, mm] = match[2].split(':');
  return `${String(Math.min(23, Math.max(0, Number(hh) || 0))).padStart(2, '0')}:${String(
    Math.min(59, Math.max(0, Number(mm) || 0))
  ).padStart(2, '0')}`;
}

function computeEndDateTime(
  baseDateIso: string,
  departureTimeHm: string,
  arrivalTimeHm?: string,
  durationLabel?: string,
  defaultMinutes = 90
): { endDate: Date; endTimeHm: string } {
  const startDate = addDays(baseDateIso, 0);
  const startMinutes = parseMinutesFromHm(departureTimeHm);

  if (arrivalTimeHm && /^\d{1,2}:\d{2}$/.test(arrivalTimeHm.trim())) {
    const endMinutes = parseMinutesFromHm(arrivalTimeHm.trim());
    const dayOffset = endMinutes <= startMinutes ? 1 : 0;
    return {
      endDate: addDays(baseDateIso, dayOffset),
      endTimeHm: arrivalTimeHm.trim(),
    };
  }

  const durMinutes = parseDurationMinutes(durationLabel) ?? defaultMinutes;
  const totalEndMinutes = startMinutes + durMinutes;
  const dayOffset = Math.floor(totalEndMinutes / (24 * 60));
  const modMinutes = totalEndMinutes % (24 * 60);
  const endH = String(Math.floor(modMinutes / 60)).padStart(2, '0');
  const endM = String(modMinutes % 60).padStart(2, '0');

  return {
    endDate: dayOffset > 0 ? addDays(baseDateIso, dayOffset) : startDate,
    endTimeHm: `${endH}:${endM}`,
  };
}

export interface TransitTicketCalendarOptions {
  tripName?: string;
  arrivalTime?: string;
  durationLabel?: string;
  platform?: string;
  operator?: string;
  coachClass?: string;
}

/**
 * Returns true when a reservation represents a Train or Bus / Coach / Ground Transit ticket.
 */
export function isTrainOrBusReservation(
  reservation: Pick<SandboxReservation, 'placeCategory' | 'placeName' | 'specialNotes'>
): boolean {
  if (reservation.placeCategory === 'Train' || reservation.placeCategory === 'Transport') {
    return true;
  }
  const combined = `${reservation.placeName} ${reservation.specialNotes ?? ''}`.toLowerCase();
  return /\b(train|rail|shinkansen|tgv|eurostar|bus|coach|express shuttle)\b/.test(combined);
}

function resolveTransitKindLabel(
  reservation: Pick<SandboxReservation, 'placeCategory' | 'placeName' | 'specialNotes'>
): { badge: string; categoryTag: string; filePrefix: string; defaultDurationMinutes: number } {
  if (reservation.placeCategory === 'Train') {
    return {
      badge: 'Train Ticket',
      categoryTag: 'TRAIN,RAIL,TRANSIT,VOYEXA',
      filePrefix: 'train_ticket',
      defaultDurationMinutes: 120,
    };
  }
  const combined = `${reservation.placeName} ${reservation.specialNotes ?? ''}`.toLowerCase();
  if (/\b(bus|coach|shuttle|limousine)\b/.test(combined)) {
    return {
      badge: 'Bus Ticket',
      categoryTag: 'BUS,TRANSIT,VOYEXA',
      filePrefix: 'bus_ticket',
      defaultDurationMinutes: 75,
    };
  }
  return {
    badge: 'Bus & Transit Ticket',
    categoryTag: 'BUS,TRANSIT,VOYEXA',
    filePrefix: 'transit_ticket',
    defaultDurationMinutes: 75,
  };
}

export function buildTransitTicketIcsFilename(
  reservation: Pick<SandboxReservation, 'placeCategory' | 'placeName' | 'specialNotes' | 'referenceCode' | 'requestedDate'>
): string {
  const { filePrefix } = resolveTransitKindLabel(reservation);
  const safeRef = (reservation.referenceCode || 'ticket')
    .replace(/[^a-z0-9-]+/gi, '-')
    .toLowerCase();
  const safeDate = (reservation.requestedDate || 'scheduled')
    .replace(/[^0-9-]+/g, '');
  return `voyexa_${filePrefix}_${safeRef}_${safeDate}.ics`;
}

function buildTransitTicketEventLines(
  reservation: SandboxReservation,
  nowStamp: string,
  options?: TransitTicketCalendarOptions
): string[] {
  const kind = resolveTransitKindLabel(reservation);
  const baseDate = reservation.requestedDate || new Date().toISOString().slice(0, 10);
  const startTime = reservation.requestedTime || (reservation.placeCategory === 'Train' ? '09:00' : '09:30');
  const inferredArrival =
    options?.arrivalTime ??
    extractArrivalTimeFromText(reservation.address) ??
    extractArrivalTimeFromText(reservation.specialNotes) ??
    undefined;
  const inferredDuration =
    options?.durationLabel ??
    reservation.address.match(/\(([^)]*\d+\s*[hm][^)]*)\)/i)?.[1] ??
    undefined;

  const startDate = addDays(baseDate, 0);
  const { endDate, endTimeHm } = computeEndDateTime(
    baseDate,
    startTime,
    inferredArrival,
    inferredDuration,
    kind.defaultDurationMinutes
  );

  const dtStart = formatLocalDateTime(startDate, startTime);
  const dtEnd = formatLocalDateTime(endDate, endTimeHm);

  const descParts = [
    `Ticket Type: ${kind.badge}${reservation.ticketType ? ` (${reservation.ticketType})` : ''}`,
    `Reference Code: ${reservation.referenceCode}`,
    options?.tripName ? `Trip: ${options.tripName}` : '',
    options?.operator ? `Operator: ${options.operator}` : '',
    reservation.poweredByLabel ? `Partner: ${reservation.poweredByLabel}` : '',
    options?.platform ? `Platform / Bay: ${options.platform}` : '',
    options?.coachClass ? `Class: ${options.coachClass}` : '',
    `Passengers: ${reservation.partySize} ${reservation.partySize === 1 ? 'traveller' : 'travellers'}`,
    `Status: ${reservation.status} ($0.00 Sandbox)`,
    reservation.specialNotes ? `Details: ${reservation.specialNotes}` : '',
    `Notice: ${SANDBOX_RESERVATION_DISCLAIMER}`,
    'Exported from VOYEXA for offline calendar viewing.',
  ].filter(Boolean);

  return [
    'BEGIN:VEVENT',
    `UID:voyexa-ticket-${reservation.id}@voyexa.app`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`[${kind.badge}] ${reservation.placeName}`)}`,
    reservation.address ? `LOCATION:${escapeIcsText(reservation.address)}` : '',
    `CATEGORIES:${kind.categoryTag}`,
    'STATUS:TENTATIVE',
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Boarding reminder (30 min): ${reservation.placeName} · REF ${reservation.referenceCode}`)}`,
    'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
  ].filter(Boolean);
}

/**
 * Generates an RFC 5545 .ics calendar document for a single train or bus ticket reservation.
 */
export function generateTransitTicketICS(
  reservation: SandboxReservation,
  options?: TransitTicketCalendarOptions
): string {
  const nowStamp = formatUtcStamp(new Date());
  const { badge } = resolveTransitKindLabel(reservation);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VOYEXA//Transit Ticket Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`VOYEXA ${badge} · ${reservation.referenceCode}`)}`,
    ...buildTransitTicketEventLines(reservation, nowStamp, options),
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

/**
 * Generates a single RFC 5545 .ics calendar document bundling all train & bus reservations for a trip.
 */
export function generateTransitTicketsBundleICS(
  reservations: SandboxReservation[],
  tripName?: string
): string {
  const nowStamp = formatUtcStamp(new Date());
  const transitOnly = reservations
    .filter((res) => isTrainOrBusReservation(res))
    .sort((a, b) =>
      `${a.requestedDate}T${a.requestedTime}`.localeCompare(
        `${b.requestedDate}T${b.requestedTime}`
      )
    );

  const calTitle = tripName
    ? `${tripName} — Train & Bus Tickets`
    : 'VOYEXA Train & Bus Tickets';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VOYEXA//Transit Ticket Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calTitle)}`,
  ];

  for (const res of transitOnly) {
    lines.push(...buildTransitTicketEventLines(res, nowStamp, { tripName }));
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadTransitTicketICS(
  reservation: SandboxReservation,
  options?: TransitTicketCalendarOptions
): void {
  const ics = generateTransitTicketICS(reservation, options);
  const filename = buildTransitTicketIcsFilename(reservation);
  downloadICS(filename, ics);
}

export function downloadTransitTicketsBundleICS(
  reservations: SandboxReservation[],
  tripName?: string
): void {
  const ics = generateTransitTicketsBundleICS(reservations, tripName);
  const baseName = tripName
    ? `voyexa_${tripName}_train_bus_tickets.ics`
    : 'voyexa_train_bus_tickets.ics';
  downloadICS(baseName, ics);
}

export function generateTripICS(
  trip: Trip,
  items: ItineraryItem[],
  destination?: Destination
): string {
  const nowStamp = formatUtcStamp(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VOYEXA//Travel Itinerary Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(trip.name)}`,
  ];

  const sorted = [...items].sort((a, b) =>
    a.dayNumber !== b.dayNumber ? a.dayNumber - b.dayNumber : a.sortOrder - b.sortOrder
  );

  if (sorted.length === 0) {
    const startDt = addDays(trip.departureDate, 0);
    const endDt = addDays(trip.returnDate, 1);
    const fmtDate = (d: Date) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(
        d.getUTCDate()
      ).padStart(2, '0')}`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:voyexa-trip-${trip.id}@voyexa.app`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${fmtDate(startDt)}`,
      `DTEND;VALUE=DATE:${fmtDate(endDt)}`,
      `SUMMARY:${escapeIcsText(trip.name)}`,
      `LOCATION:${escapeIcsText(destination ? `${destination.name}, ${destination.country}` : trip.startingLocation)}`,
      `DESCRIPTION:${escapeIcsText(trip.notes || 'Planned with VOYEXA.')}`,
      'END:VEVENT'
    );
  } else {
    for (const item of sorted) {
      const itemDate = addDays(trip.departureDate, Math.max(0, item.dayNumber - 1));
      const dtStart = formatLocalDateTime(itemDate, item.startTime || '09:00');
      const dtEnd = formatLocalDateTime(itemDate, addOneHour(item.startTime || '09:00'));
      const locationLabel = destination ? `${destination.name}, ${destination.country}` : '';
      const descParts = [
        `Type: ${item.itemType}`,
        item.source ? `Source: ${item.source}` : '',
        item.notes ? `Notes: ${item.notes}` : '',
        'Exported from VOYEXA — One World. One Platform. Endless Possibilities.',
      ].filter(Boolean);

      lines.push(
        'BEGIN:VEVENT',
        `UID:voyexa-item-${item.id}@voyexa.app`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeIcsText(`[Day ${item.dayNumber}] ${item.title}`)}`,
        locationLabel ? `LOCATION:${escapeIcsText(locationLabel)}` : '',
        `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.filter(Boolean).join('\r\n');
}

export function downloadICS(filename: string, icsContent: string): void {
  const safeName = filename.replace(/[^a-z0-9-_.]+/gi, '_').toLowerCase();
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName.endsWith('.ics') ? safeName : `${safeName}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
