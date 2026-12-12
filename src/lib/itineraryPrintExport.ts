import QRCode from 'qrcode';
import {
  Destination,
  Expense,
  ItineraryItem,
  PackingItem,
  Place,
  SandboxReservation,
  Trip,
} from '../types/voyexa';
import { getTripDurationDays } from './storage';

export interface PrintableStopViewModel {
  id: string;
  dayNumber: number;
  startTime: string;
  title: string;
  itemType: ItineraryItem['itemType'];
  notes: string;
  address?: string;
  openingHours?: string;
  latitude?: number;
  longitude?: number;
  geoQrPayload: string | null;
}

export interface PrintableDayGroup {
  dayNumber: number;
  isoDate: string;
  formattedDate: string;
  stops: PrintableStopViewModel[];
  dayQrPayload: string;
}

export interface PrintableItineraryModel {
  tripId: string;
  tripName: string;
  destinationLabel: string;
  startingLocation: string;
  departureDate: string;
  returnDate: string;
  durationDays: number;
  travellers: number;
  purpose: Trip['purpose'];
  budgetTier: Trip['budgetTier'];
  currency: string;
  budgetLimit: number;
  totalSpent: number;
  tripNotes: string;
  totalStops: number;
  days: PrintableDayGroup[];
  packingItems: PackingItem[];
  reservations: SandboxReservation[];
  masterQrPayload: string;
  documentTitle: string;
  htmlFilename: string;
  generatedAtIso: string;
}

export interface BuildPrintableItineraryInput {
  trip: Trip;
  destination: Destination | null;
  itineraryItems: ItineraryItem[];
  places: Place[];
  expenses: Expense[];
  packingItems: PackingItem[];
  reservations: SandboxReservation[];
}

export interface PrintableQrAssetMap {
  masterQrDataUrl: string | null;
  dayQrDataUrls: Record<number, string>;
  stopQrDataUrls: Record<string, string>;
}

export interface PrintableHtmlOptions {
  includeDayQrs: boolean;
  includeStopQrs: boolean;
  includeBudget: boolean;
  includePacking: boolean;
  includeReservations: boolean;
}

export const OFFLINE_PRINT_PRIVACY_NOTICE =
  'Offline-ready itinerary dossier · Privacy-minimized QR codes (no account credentials, DOB, private vault, or EHR records).';

function sanitizeFileSlug(raw: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'trip';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function addDaysToIsoDate(isoDate: string, offsetDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return dt.toISOString().slice(0, 10);
}

function formatReadableDayDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${weekdays[dt.getUTCDay()]}, ${months[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

/**
 * Builds a standard RFC 5870 offline geo URI for a mapped stop.
 * Works natively in offline map apps and phone cameras without requiring internet access.
 */
export function buildOfflineStopQrPayload(
  title: string,
  latitude?: number,
  longitude?: number
): string | null {
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }
  const lat = latitude.toFixed(5);
  const lon = longitude.toFixed(5);
  const safeLabel = encodeURIComponent(title.trim().slice(0, 48));
  return `geo:${lat},${lon}?q=${lat},${lon}(${safeLabel})`;
}

/**
 * Builds a compact, self-contained plain-text offline schedule for a single trip day.
 * Bounded under ~650 chars so QR codes remain low-density and fast to scan on paper.
 */
export function buildOfflineDayQrPayload(
  tripName: string,
  dayNumber: number,
  isoDate: string,
  stops: Array<Pick<PrintableStopViewModel, 'startTime' | 'title' | 'address' | 'latitude' | 'longitude'>>
): string {
  const header = `VOYEXA DAY ${dayNumber} (${isoDate})\n${tripName.trim().slice(0, 42)}`;
  if (stops.length === 0) {
    return `${header}\nOpen exploration day (no scheduled stops)`;
  }

  const lines: string[] = [header];
  let totalLen = header.length;

  for (const stop of stops) {
    const coordSuffix =
      typeof stop.latitude === 'number' && typeof stop.longitude === 'number'
        ? ` [${stop.latitude.toFixed(3)},${stop.longitude.toFixed(3)}]`
        : '';
    const line = `${stop.startTime || '--:--'} ${stop.title.trim().slice(0, 38)}${coordSuffix}`;
    if (totalLen + line.length + 1 > 620) {
      lines.push(`+${stops.length - (lines.length - 1)} more stops`);
      break;
    }
    lines.push(line);
    totalLen += line.length + 1;
  }

  return lines.join('\n');
}

/**
 * Builds a compact, privacy-minimized offline Trip Overview QR payload.
 * Never embeds DOB, email, home address, private journal text, vault secrets, or medical/EHR data.
 */
export function buildOfflineTripQrPayload(
  trip: Trip,
  destinationLabel: string,
  durationDays: number,
  sortedItems: ItineraryItem[]
): string {
  const lines: string[] = [
    'VOYEXA OFFLINE ITINERARY',
    `Trip: ${trip.name.trim().slice(0, 48)}`,
    `Destination: ${destinationLabel.trim().slice(0, 48)}`,
    `Dates: ${trip.departureDate} to ${trip.returnDate} (${durationDays}d)`,
    `From: ${trip.startingLocation.trim().slice(0, 36)} | Travellers: ${trip.travellers}`,
  ];

  if (trip.budgetLimit > 0) {
    lines.push(`Budget Cap: ${trip.currency} ${trip.budgetLimit}`);
  }

  if (sortedItems.length > 0) {
    lines.push('Schedule:');
    let charCount = lines.join('\n').length;
    let added = 0;
    for (const item of sortedItems) {
      const row = `D${item.dayNumber} ${item.startTime || '--:--'} ${item.title.trim().slice(0, 32)}`;
      if (charCount + row.length + 1 > 760) {
        const remaining = sortedItems.length - added;
        if (remaining > 0) {
          lines.push(`+${remaining} more stops on printed sheet`);
        }
        break;
      }
      lines.push(row);
      charCount += row.length + 1;
      added += 1;
    }
  }

  return lines.join('\n');
}

/**
 * Generates a high-contrast VOYEXA Navy-on-White QR code PNG Data URL 100% offline.
 */
export async function generateOfflineQrDataUrl(
  payload: string,
  width = 180
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0B1F3B',
      light: '#FFFFFF',
    },
  });
}

/**
 * Builds the complete printable itinerary view model grouped by day with offline QR payloads.
 */
export function buildPrintableItineraryModel(
  input: BuildPrintableItineraryInput
): PrintableItineraryModel {
  const { trip, destination, itineraryItems, places, expenses, packingItems, reservations } = input;
  const durationDays = Math.max(1, getTripDurationDays(trip.departureDate, trip.returnDate));
  const destinationLabel = destination
    ? `${destination.name}, ${destination.country}`
    : trip.destinationId;

  const placeById = new Map<string, Place>();
  places.forEach((p) => placeById.set(p.id, p));

  const tripItems = itineraryItems
    .filter((i) => i.tripId === trip.id)
    .sort(
      (a, b) =>
        a.dayNumber - b.dayNumber ||
        a.sortOrder - b.sortOrder ||
        a.startTime.localeCompare(b.startTime)
    );

  const maxItemDay = tripItems.reduce((acc, item) => Math.max(acc, item.dayNumber), 1);
  const totalDayBuckets = Math.max(durationDays, maxItemDay);

  const days: PrintableDayGroup[] = [];
  for (let dayNum = 1; dayNum <= totalDayBuckets; dayNum += 1) {
    const isoDate = addDaysToIsoDate(trip.departureDate, dayNum - 1);
    const formattedDate = formatReadableDayDate(isoDate);
    const rawStops = tripItems.filter((item) => item.dayNumber === dayNum);

    const stops: PrintableStopViewModel[] = rawStops.map((item) => {
      const linkedPlace = item.placeId ? placeById.get(item.placeId) : undefined;
      const lat = item.latitude ?? linkedPlace?.latitude;
      const lon = item.longitude ?? linkedPlace?.longitude;
      return {
        id: item.id,
        dayNumber: item.dayNumber,
        startTime: item.startTime || '09:00',
        title: item.title,
        itemType: item.itemType,
        notes: item.notes,
        address: linkedPlace?.address,
        openingHours: linkedPlace?.openingHours,
        latitude: lat,
        longitude: lon,
        geoQrPayload: buildOfflineStopQrPayload(item.title, lat, lon),
      };
    });

    days.push({
      dayNumber: dayNum,
      isoDate,
      formattedDate,
      stops,
      dayQrPayload: buildOfflineDayQrPayload(trip.name, dayNum, isoDate, stops),
    });
  }

  const tripExpenses = expenses.filter((e) => e.tripId === trip.id);
  const totalSpent = tripExpenses.reduce((sum, e) => sum + (Number(e.amountConverted) || 0), 0);
  const tripPacking = packingItems.filter((p) => p.tripId === trip.id);
  const tripReservations = reservations
    .filter((r) => r.tripId === trip.id)
    .sort((a, b) => a.requestedDate.localeCompare(b.requestedDate));

  const slug = sanitizeFileSlug(trip.name);

  return {
    tripId: trip.id,
    tripName: trip.name,
    destinationLabel,
    startingLocation: trip.startingLocation,
    departureDate: trip.departureDate,
    returnDate: trip.returnDate,
    durationDays,
    travellers: trip.travellers,
    purpose: trip.purpose,
    budgetTier: trip.budgetTier,
    currency: trip.currency,
    budgetLimit: trip.budgetLimit,
    totalSpent,
    tripNotes: trip.notes,
    totalStops: tripItems.length,
    days,
    packingItems: tripPacking,
    reservations: tripReservations,
    masterQrPayload: buildOfflineTripQrPayload(trip, destinationLabel, durationDays, tripItems),
    documentTitle: `VOYEXA Itinerary - ${trip.name}`,
    htmlFilename: `voyexa-itinerary-${slug}.html`,
    generatedAtIso: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Generates all QR code PNG Data URLs (master trip QR, per-day QRs, and mapped stop geo QRs)
 * asynchronously on the client without any external network call.
 */
export async function generatePrintableQrAssets(
  model: PrintableItineraryModel
): Promise<PrintableQrAssetMap> {
  const masterQrDataUrl = await generateOfflineQrDataUrl(model.masterQrPayload, 200);
  const dayQrDataUrls: Record<number, string> = {};
  const stopQrDataUrls: Record<string, string> = {};

  await Promise.all(
    model.days.map(async (day) => {
      dayQrDataUrls[day.dayNumber] = await generateOfflineQrDataUrl(day.dayQrPayload, 140);
      await Promise.all(
        day.stops.map(async (stop) => {
          if (stop.geoQrPayload) {
            stopQrDataUrls[stop.id] = await generateOfflineQrDataUrl(stop.geoQrPayload, 96);
          }
        })
      );
    })
  );

  return { masterQrDataUrl, dayQrDataUrls, stopQrDataUrls };
}

/**
 * Builds a completely self-contained, single-file offline HTML itinerary document
 * with inline print styles and embedded PNG QR codes so travellers can open or print
 * it on any device without an Internet connection.
 */
export function buildStandalonePrintableHtml(
  model: PrintableItineraryModel,
  qrAssets: PrintableQrAssetMap,
  options: PrintableHtmlOptions
): string {
  const daysHtml = model.days
    .map((day) => {
      const dayQrImg =
        options.includeDayQrs && qrAssets.dayQrDataUrls[day.dayNumber]
          ? `<div class="day-qr"><img src="${qrAssets.dayQrDataUrls[day.dayNumber]}" alt="Offline QR code for Day ${day.dayNumber}" width="76" height="76" /><span>Day ${day.dayNumber} Offline QR</span></div>`
          : '';

      const stopsHtml =
        day.stops.length === 0
          ? `<p class="empty-day">Open exploration day — no scheduled stops yet.</p>`
          : day.stops
              .map((stop) => {
                const stopQrImg =
                  options.includeStopQrs && qrAssets.stopQrDataUrls[stop.id]
                    ? `<div class="stop-qr"><img src="${qrAssets.stopQrDataUrls[stop.id]}" alt="Offline map QR for ${escapeHtml(stop.title)}" width="58" height="58" /><span>Offline Geo</span></div>`
                    : '';
                const addressLine = stop.address
                  ? `<div class="stop-meta">Address: ${escapeHtml(stop.address)}${stop.openingHours ? ` &middot; Hours: ${escapeHtml(stop.openingHours)}` : ''}</div>`
                  : '';
                const coordLine =
                  typeof stop.latitude === 'number' && typeof stop.longitude === 'number'
                    ? `<div class="stop-coords">${stop.latitude.toFixed(4)}, ${stop.longitude.toFixed(4)}</div>`
                    : '';
                const notesLine = stop.notes
                  ? `<div class="stop-notes">${escapeHtml(stop.notes)}</div>`
                  : '';

                return `<div class="stop-row">
                  <div class="stop-time">${escapeHtml(stop.startTime)}</div>
                  <div class="stop-body">
                    <div class="stop-title">${escapeHtml(stop.title)} <span class="stop-type">${escapeHtml(stop.itemType)}</span></div>
                    ${addressLine}
                    ${notesLine}
                    ${coordLine}
                  </div>
                  ${stopQrImg}
                </div>`;
              })
              .join('\n');

      return `<section class="day-card">
        <div class="day-header">
          <div>
            <div class="day-kicker">DAY ${day.dayNumber} &middot; ${escapeHtml(day.isoDate)}</div>
            <h2>${escapeHtml(day.formattedDate)}</h2>
          </div>
          ${dayQrImg}
        </div>
        <div class="stops-list">${stopsHtml}</div>
      </section>`;
    })
    .join('\n');

  const budgetHtml = options.includeBudget
    ? `<section class="info-card">
        <h3>Budget Summary</h3>
        <div class="stat-grid">
          <div><span class="label">Planned Cap</span><strong>${escapeHtml(model.currency)} ${model.budgetLimit.toFixed(2)}</strong></div>
          <div><span class="label">Logged Spend</span><strong>${escapeHtml(model.currency)} ${model.totalSpent.toFixed(2)}</strong></div>
          <div><span class="label">Remaining</span><strong>${escapeHtml(model.currency)} ${Math.max(0, model.budgetLimit - model.totalSpent).toFixed(2)}</strong></div>
        </div>
      </section>`
    : '';

  const packingHtml =
    options.includePacking && model.packingItems.length > 0
      ? `<section class="info-card">
          <h3>Packing Checklist (${model.packingItems.filter((i) => i.packed).length}/${model.packingItems.length} packed)</h3>
          <ul class="packing-grid">
            ${model.packingItems
              .map(
                (item) =>
                  `<li><span class="check-box">${item.packed ? '&#10003;' : '&nbsp;'}</span> ${escapeHtml(item.name)} <span class="muted">(${escapeHtml(item.category)})</span></li>`
              )
              .join('')}
          </ul>
        </section>`
      : '';

  const reservationsHtml =
    options.includeReservations && model.reservations.length > 0
      ? `<section class="info-card">
          <h3>Sandbox Reservations (DEC-17 · Simulated · $0.00 Charged)</h3>
          ${model.reservations
            .map(
              (res) =>
                `<div class="res-row"><strong>${escapeHtml(res.placeName)}</strong> (${escapeHtml(res.placeCategory)}) &mdash; ${escapeHtml(res.requestedDate)} at ${escapeHtml(res.requestedTime)} &middot; Party ${res.partySize} &middot; REF ${escapeHtml(res.referenceCode)}</div>`
            )
            .join('')}
        </section>`
      : '';

  const masterQrBlock = qrAssets.masterQrDataUrl
    ? `<div class="master-qr">
        <img src="${qrAssets.masterQrDataUrl}" alt="Offline QR code for ${escapeHtml(model.tripName)}" width="116" height="116" />
        <span>Scan for Offline Trip Summary</span>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(model.documentTitle)}</title>
  <style>
    @page { size: auto; margin: 12mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0B1F3B; background: #F5F7FA; line-height: 1.45; }
    .toolbar { max-width: 860px; margin: 16px auto 0; padding: 0 16px; display: flex; justify-content: flex-end; gap: 10px; }
    .print-btn { background: #0B1F3B; color: #FFFFFF; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .sheet { max-width: 860px; margin: 16px auto 40px; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; overflow: hidden; }
    .masthead { background: #0B1F3B; color: #FFFFFF; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; gap: 20px; border-bottom: 4px solid #00D4FF; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .brand { font-size: 11px; letter-spacing: 0.18em; font-weight: 800; color: #00D4FF; text-transform: uppercase; }
    .masthead h1 { margin: 6px 0 4px; font-size: 24px; line-height: 1.2; }
    .meta { font-size: 13px; color: #CBD5E1; }
    .master-qr { background: #FFFFFF; color: #0B1F3B; border-radius: 12px; padding: 8px; text-align: center; flex-shrink: 0; }
    .master-qr img { display: block; margin: 0 auto; }
    .master-qr span { display: block; margin-top: 4px; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
    .content { padding: 24px 28px; }
    .summary-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; padding: 14px 16px; background: #F5F7FA; border: 1px solid #E2E8F0; border-radius: 12px; margin-bottom: 20px; }
    .summary-strip .label, .stat-grid .label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748B; font-weight: 700; }
    .summary-strip strong, .stat-grid strong { font-size: 14px; color: #0B1F3B; }
    .day-card, .info-card { border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px 18px; margin-bottom: 16px; break-inside: avoid; page-break-inside: avoid; }
    .day-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1px solid #E2E8F0; padding-bottom: 10px; margin-bottom: 12px; }
    .day-kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.12em; color: #0284C7; }
    .day-header h2 { margin: 2px 0 0; font-size: 17px; }
    .day-qr { text-align: center; flex-shrink: 0; }
    .day-qr img { display: block; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 6px; padding: 2px; }
    .day-qr span { display: block; margin-top: 3px; font-size: 9px; font-weight: 700; color: #475569; }
    .stop-row { display: flex; align-items: flex-start; gap: 14px; padding: 10px 0; border-bottom: 1px dashed #E2E8F0; }
    .stop-row:last-child { border-bottom: none; padding-bottom: 0; }
    .stop-time { width: 58px; flex-shrink: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; font-weight: 700; color: #0284C7; padding-top: 2px; }
    .stop-body { flex: 1; min-width: 0; }
    .stop-title { font-size: 14px; font-weight: 700; color: #0B1F3B; }
    .stop-type { font-size: 11px; font-weight: 600; color: #475569; background: #F1F5F9; padding: 2px 7px; border-radius: 6px; margin-left: 6px; }
    .stop-meta, .stop-notes { font-size: 12px; color: #475569; margin-top: 3px; }
    .stop-coords { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: #64748B; margin-top: 3px; }
    .stop-qr { text-align: center; flex-shrink: 0; }
    .stop-qr img { display: block; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 6px; padding: 2px; }
    .stop-qr span { display: block; font-size: 8px; font-weight: 700; color: #64748B; margin-top: 2px; }
    .empty-day { font-size: 13px; color: #64748B; font-style: italic; margin: 4px 0; }
    .info-card h3 { margin: 0 0 10px; font-size: 15px; color: #0B1F3B; }
    .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .packing-grid { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 16px; font-size: 12px; }
    .check-box { display: inline-block; width: 14px; height: 14px; border: 1px solid #94A3B8; border-radius: 3px; text-align: center; line-height: 12px; font-size: 10px; margin-right: 4px; }
    .muted { color: #64748B; }
    .res-row { font-size: 12px; padding: 6px 0; border-bottom: 1px dashed #E2E8F0; }
    .res-row:last-child { border-bottom: none; }
    .footer { border-top: 1px solid #E2E8F0; padding: 14px 28px; font-size: 11px; color: #64748B; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    @media print {
      body { background: #FFFFFF; }
      .toolbar { display: none !important; }
      .sheet { margin: 0; max-width: none; border: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <article class="sheet">
    <header class="masthead">
      <div>
        <div class="brand">VOYEXA &middot; OFFLINE TRAVEL ITINERARY</div>
        <h1>${escapeHtml(model.tripName)}</h1>
        <div class="meta">${escapeHtml(model.destinationLabel)} &middot; ${escapeHtml(model.departureDate)} to ${escapeHtml(model.returnDate)} (${model.durationDays} days)</div>
        <div class="meta">Departing ${escapeHtml(model.startingLocation)} &middot; ${model.travellers} traveller${model.travellers > 1 ? 's' : ''} &middot; ${escapeHtml(model.purpose)}</div>
      </div>
      ${masterQrBlock}
    </header>
    <main class="content">
      <div class="summary-strip">
        <div><span class="label">Dates</span><strong>${escapeHtml(model.departureDate)} &rarr; ${escapeHtml(model.returnDate)}</strong></div>
        <div><span class="label">Total Stops</span><strong>${model.totalStops} scheduled</strong></div>
        <div><span class="label">Travel Style</span><strong>${escapeHtml(model.budgetTier)}</strong></div>
        <div><span class="label">Offline Access</span><strong>QR Embedded</strong></div>
      </div>
      ${model.tripNotes ? `<section class="info-card"><h3>Trip Notes</h3><p style="margin:0;font-size:13px;color:#334155;">${escapeHtml(model.tripNotes)}</p></section>` : ''}
      ${daysHtml}
      ${budgetHtml}
      ${packingHtml}
      ${reservationsHtml}
    </main>
    <footer class="footer">
      <span>${escapeHtml(OFFLINE_PRINT_PRIVACY_NOTICE)}</span>
      <span>Exported ${escapeHtml(model.generatedAtIso)}</span>
    </footer>
  </article>
</body>
</html>`;
}

export function downloadPrintableItineraryHtml(filename: string, htmlContent: string): void {
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
