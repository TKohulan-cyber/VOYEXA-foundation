import { Destination, ItineraryItem, JournalEntry, Trip } from '../types/voyexa';

export const MEMOIR_CANVAS_WIDTH = 1080;
export const MEMOIR_CANVAS_HEIGHT = 1350;

export type TripMemoirSource = 'AI Suggestion' | 'Offline Keepsake';

export interface TripMemoirModel {
  brand: 'VOYEXA';
  watermark: 'VOYEXA · One World. One Platform.';
  tripId: string;
  tripName: string;
  destinationName: string;
  country: string;
  dateRange: string;
  title: string;
  subtitle: string;
  paragraphs: [string, string, string];
  source: TripMemoirSource;
  model?: string;
  usedOfflineFallback: boolean;
  fallbackNotice?: string;
  disclaimer: string;
  generatedAt: string;
  entryCount: number;
  stopCount: number;
  filename: string;
}

export interface TripMemoirInput {
  trip: Trip;
  destination?: Destination | null;
  destinationName: string;
  itineraryItems?: ItineraryItem[];
  journalEntries: JournalEntry[];
}

function sanitizeSlug(raw: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  return clean || 'journey';
}

function formatReadableDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || 'Flexible';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function compactExcerpt(text: string, maxChars: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxChars) return normalized;
  const sliced = normalized.slice(0, maxChars - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function joinNaturalList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

/**
 * Pure, 100% offline ($0.00) 3-paragraph keepsake memoir composer.
 * Strictly grounded in the user's supplied trip metadata, itinerary stops,
 * and journal entries — never fabricates places, events, or quotes.
 */
export function buildOfflineTripMemoir(
  input: TripMemoirInput,
  fallbackNotice?: string
): TripMemoirModel {
  const { trip, destination, destinationName, itineraryItems = [], journalEntries } = input;
  const tripEntries = journalEntries
    .filter((entry) => entry.tripId === trip.id)
    .sort((a, b) => {
      if (a.entryDate !== b.entryDate) return a.entryDate.localeCompare(b.entryDate);
      return a.createdAt.localeCompare(b.createdAt);
    });

  const tripStops = itineraryItems
    .filter((item) => item.tripId === trip.id)
    .sort((a, b) => {
      if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
      return a.sortOrder - b.sortOrder;
    });

  const resolvedDest = destination?.name ?? destinationName ?? trip.destinationId;
  const country = destination?.country ?? '';
  const placeFull = country ? `${resolvedDest}, ${country}` : resolvedDest;
  const startLabel = formatReadableDate(trip.departureDate);
  const endLabel = formatReadableDate(trip.returnDate);
  const dateRange =
    trip.departureDate === trip.returnDate ? startLabel : `${startLabel} — ${endLabel}`;
  const tripTitle = trip.name.trim() || `${resolvedDest} Journey`;

  const firstEntry = tripEntries[0];
  const lastEntry = tripEntries[tripEntries.length - 1];
  const middleEntries = tripEntries.slice(1, Math.max(1, tripEntries.length - 1));

  // Paragraph 1: Grounded opening anchored to real trip dates, destination, and opening diary note
  const travellerPhrase =
    trip.travellers === 1
      ? 'a solo chapter'
      : `a shared ${trip.travellers}-traveller chapter`;
  const firstEntryAnchor = firstEntry
    ? ` Your journal opened on ${formatReadableDate(firstEntry.entryDate)} with "${firstEntry.title}"${
        firstEntry.mood ? `, captured in a ${firstEntry.mood.toLowerCase()} frame of mind` : ''
      }${firstEntry.locationNote ? ` near ${firstEntry.locationNote}` : ''}.`
    : '';
  const p1 = `From ${startLabel} to ${endLabel}, "${tripTitle}" unfolded across ${placeFull} as ${travellerPhrase} shaped around ${trip.purpose.toLowerCase()} travel.${firstEntryAnchor}`;

  // Paragraph 2: Real stops & recorded journal reflections (strictly zero invented details)
  const stopNames = tripStops.slice(0, 4).map((s) => s.title.trim()).filter(Boolean);
  const stopSentence =
    stopNames.length > 0
      ? `Along your itinerary, key chapters revolved around ${joinNaturalList(stopNames)}.`
      : `Each day moved at the rhythm of your own notes in ${resolvedDest}.`;

  const highlightEntry = middleEntries[0] ?? firstEntry;
  const highlightSentence = highlightEntry
    ? ` In your own words from "${highlightEntry.title}": "${compactExcerpt(highlightEntry.body, 210)}"`
    : '';
  const p2 = `${stopSentence}${highlightSentence}`;

  // Paragraph 3: Grounded closing reflection using actual entries and moods
  const distinctMoods = Array.from(
    new Set(tripEntries.map((e) => e.mood).filter((m): m is NonNullable<typeof m> => Boolean(m)))
  );
  const moodLine =
    distinctMoods.length > 0
      ? `Across ${tripEntries.length} ${
          tripEntries.length === 1 ? 'journal entry' : 'journal entries'
        }, the prevailing emotions were ${joinNaturalList(distinctMoods.map((m) => m.toLowerCase()))}.`
      : `Across ${tripEntries.length} ${
          tripEntries.length === 1 ? 'journal entry' : 'journal entries'
        }, these notes preserve the quiet texture of your time away.`;

  const closingQuote =
    lastEntry && lastEntry.id !== highlightEntry?.id
      ? ` You closed the diary with "${lastEntry.title}": "${compactExcerpt(lastEntry.body, 175)}"`
      : ` Preserved offline in your VOYEXA Travel Journal, these memories remain yours to revisit whenever ${resolvedDest} calls again.`;
  const p3 = `${moodLine}${closingQuote}`;

  return {
    brand: 'VOYEXA',
    watermark: 'VOYEXA · One World. One Platform.',
    tripId: trip.id,
    tripName: tripTitle,
    destinationName: resolvedDest,
    country,
    dateRange,
    title: `${tripTitle}: A Keepsake Memoir`,
    subtitle: `${placeFull} · ${dateRange}`,
    paragraphs: [p1, p2, p3],
    source: 'Offline Keepsake',
    usedOfflineFallback: true,
    fallbackNotice:
      fallbackNotice ??
      'Crafted 100% offline directly from your saved trip itinerary and journal entries.',
    disclaimer:
      'Grounded strictly in your saved trip details, itinerary stops, and journal entries. No unrecorded places or events were invented.',
    generatedAt: new Date().toISOString(),
    entryCount: tripEntries.length,
    stopCount: tripStops.length,
    filename: `voyexa-memoir-${sanitizeSlug(tripTitle)}.png`,
  };
}

/**
 * Calls server-side POST /api/ai/memoir when online, and automatically falls back
 * to the 100% offline deterministic memoir composer when offline or if Gemini is unavailable.
 */
export async function requestOrFallbackTripMemoir(
  input: TripMemoirInput & { isOnline: boolean }
): Promise<TripMemoirModel> {
  const { trip, destination, destinationName, itineraryItems = [], journalEntries, isOnline } = input;
  const tripEntries = journalEntries
    .filter((entry) => entry.tripId === trip.id)
    .sort((a, b) => {
      if (a.entryDate !== b.entryDate) return a.entryDate.localeCompare(b.entryDate);
      return a.createdAt.localeCompare(b.createdAt);
    });

  const tripStops = itineraryItems
    .filter((item) => item.tripId === trip.id)
    .sort((a, b) => {
      if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
      return a.sortOrder - b.sortOrder;
    });

  if (!isOnline) {
    return buildOfflineTripMemoir(
      input,
      'You are offline — generated locally on-device from your journal entries at $0.00 cost.'
    );
  }

  const resolvedDest = destination?.name ?? destinationName ?? trip.destinationId;
  const country = destination?.country ?? '';

  try {
    const response = await fetch('/api/ai/memoir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tripName: trip.name.trim() || `${resolvedDest} Journey`,
        destinationName: resolvedDest,
        country,
        departureDate: trip.departureDate,
        returnDate: trip.returnDate,
        travellers: trip.travellers,
        purpose: trip.purpose,
        itineraryStops: tripStops.slice(0, 40).map((s) => ({
          dayNumber: s.dayNumber,
          startTime: s.startTime,
          title: s.title.slice(0, 120),
          notes: (s.notes || '').slice(0, 220),
        })),
        journalEntries: tripEntries.slice(0, 25).map((e) => ({
          title: e.title.slice(0, 140),
          entryDate: e.entryDate,
          mood: e.mood ?? 'Reflective',
          locationNote: (e.locationNote ?? '').slice(0, 120),
          body: e.body.slice(0, 1200),
        })),
      }),
    });

    if (!response.ok) {
      return buildOfflineTripMemoir(
        input,
        'VOYEXA AI is currently unavailable — switched cleanly to your offline keepsake memoir.'
      );
    }

    const data = (await response.json()) as {
      title?: string;
      subtitle?: string;
      paragraphs?: unknown;
      model?: string;
      disclaimer?: string;
      generatedAt?: string;
    };

    const validParagraphs = Array.isArray(data.paragraphs)
      ? data.paragraphs
          .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
          .map((p) => p.trim())
      : [];

    if (validParagraphs.length < 3) {
      return buildOfflineTripMemoir(
        input,
        'AI response was incomplete — switched cleanly to your offline keepsake memoir.'
      );
    }

    const startLabel = formatReadableDate(trip.departureDate);
    const endLabel = formatReadableDate(trip.returnDate);
    const dateRange =
      trip.departureDate === trip.returnDate ? startLabel : `${startLabel} — ${endLabel}`;
    const tripTitle = trip.name.trim() || `${resolvedDest} Journey`;

    return {
      brand: 'VOYEXA',
      watermark: 'VOYEXA · One World. One Platform.',
      tripId: trip.id,
      tripName: tripTitle,
      destinationName: resolvedDest,
      country,
      dateRange,
      title: (data.title && data.title.trim()) || `${tripTitle}: A Travel Memoir`,
      subtitle:
        (data.subtitle && data.subtitle.trim()) ||
        `${country ? `${resolvedDest}, ${country}` : resolvedDest} · ${dateRange}`,
      paragraphs: [validParagraphs[0], validParagraphs[1], validParagraphs[2]],
      source: 'AI Suggestion',
      model: data.model,
      usedOfflineFallback: false,
      disclaimer:
        data.disclaimer ??
        'AI Suggestion grounded strictly in your saved trip details, itinerary stops, and journal entries.',
      generatedAt: data.generatedAt ?? new Date().toISOString(),
      entryCount: tripEntries.length,
      stopCount: tripStops.length,
      filename: `voyexa-memoir-${sanitizeSlug(tripTitle)}.png`,
    };
  } catch {
    return buildOfflineTripMemoir(
      input,
      'Could not reach VOYEXA AI — generated cleanly offline from your journal entries.'
    );
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawVoyexaCompassEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 212, 255, 0.14)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.72)';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.62);
  ctx.lineTo(cx + radius * 0.24, cy);
  ctx.lineTo(cx, cy + radius * 0.62);
  ctx.lineTo(cx - radius * 0.24, cy);
  ctx.closePath();
  ctx.fillStyle = '#00D4FF';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#0B1F3B';
  ctx.fill();
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  // Add ellipsis if text was truncated to maxLines
  const consumedWords = lines.join(' ').split(' ').filter(Boolean).length;
  if (consumedWords < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 10 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }

  return lines;
}

/**
 * Renders the 3-paragraph Trip Memoir onto an archival 1080×1350 Royal editorial
 * HTML5 Canvas PNG completely offline ($0.00).
 */
export async function renderTripMemoirCanvasDataUrl(
  model: TripMemoirModel
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready) {
    let fontTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => {
          fontTimer = setTimeout(resolve, 250);
        }),
      ]);
    } catch {
      // Proceed with fallback font metrics
    } finally {
      if (fontTimer !== undefined) clearTimeout(fontTimer);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = MEMOIR_CANVAS_WIDTH;
  canvas.height = MEMOIR_CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize memoir canvas context.');
  }

  const W = MEMOIR_CANVAS_WIDTH;
  const H = MEMOIR_CANVAS_HEIGHT;

  // 1. Archival Royal Off-White Paper Backdrop (#F5F7FA)
  ctx.fillStyle = '#F5F7FA';
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural outer frame
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 30);
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Deep Navy Header Band (#0B1F3B)
  const headerX = 56;
  const headerY = 56;
  const headerW = W - 112;
  const headerH = 264;
  drawRoundedRect(ctx, headerX, headerY, headerW, headerH, 24);
  const headerGrad = ctx.createLinearGradient(headerX, headerY, headerX + headerW, headerY + headerH);
  headerGrad.addColorStop(0, '#0B1F3B');
  headerGrad.addColorStop(1, '#123059');
  ctx.fillStyle = headerGrad;
  ctx.fill();

  // Electric Cyan Accent Bar along top edge of header
  ctx.save();
  drawRoundedRect(ctx, headerX, headerY, headerW, 6, 3);
  ctx.fillStyle = '#00D4FF';
  ctx.fill();
  ctx.restore();

  // VOYEXA Compass Emblem + Eyebrow
  drawVoyexaCompassEmblem(ctx, headerX + 54, headerY + 62, 24);
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('VOYEXA · TRAVEL MEMOIR EDITION', headerX + 94, headerY + 58);

  ctx.fillStyle = 'rgba(245, 247, 250, 0.72)';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(
    `${model.source.toUpperCase()}  ·  ${model.entryCount} ${
      model.entryCount === 1 ? 'ENTRY' : 'ENTRIES'
    }`,
    headerX + 94,
    headerY + 82
  );

  // Memoir Title (wrapped max 2 lines)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px "Plus Jakarta Sans", Inter, sans-serif';
  const titleLines = wrapTextLines(ctx, model.title, headerW - 88, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, headerX + 44, headerY + 150 + i * 46);
  });

  // Subtitle (Destination + Dates)
  ctx.fillStyle = '#7CE8FF';
  ctx.font = '600 19px "JetBrains Mono", monospace';
  const subtitleY = headerY + 150 + titleLines.length * 46 + 8;
  ctx.fillText(compactExcerpt(model.subtitle, 62), headerX + 44, Math.min(subtitleY, headerY + headerH - 28));

  // 3. Three-Paragraph Editorial Body Card
  const bodyX = 56;
  const bodyY = 352;
  const bodyW = W - 112;
  const bodyH = 842;

  drawRoundedRect(ctx, bodyX, bodyY, bodyW, bodyH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const chapterLabels = ['I · ARRIVAL', 'II · MOMENTS', 'III · KEEPSAKE'];
  let cursorY = bodyY + 54;
  const contentMaxWidth = bodyW - 104;

  model.paragraphs.forEach((paragraph, idx) => {
    // Roman numeral chapter header
    ctx.fillStyle = '#0284C7';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText(chapterLabels[idx] ?? `CHAPTER ${idx + 1}`, bodyX + 52, cursorY);

    cursorY += 32;
    ctx.fillStyle = '#1E293B';
    ctx.font = '400 22px "Plus Jakarta Sans", Inter, sans-serif';

    const lines = wrapTextLines(ctx, paragraph, contentMaxWidth, 6);
    for (const line of lines) {
      ctx.fillText(line, bodyX + 52, cursorY);
      cursorY += 34;
    }

    if (idx < model.paragraphs.length - 1) {
      cursorY += 16;
      ctx.beginPath();
      ctx.moveTo(bodyX + 52, cursorY);
      ctx.lineTo(bodyX + 180, cursorY);
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      cursorY += 40;
    }
  });

  // 4. Footer Attribution & Honesty Line
  const footerY = H - 106;
  ctx.fillStyle = '#64748B';
  ctx.font = '500 14px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(
    'Grounded strictly in your saved VOYEXA trip itinerary and personal journal entries.',
    64,
    footerY
  );

  ctx.fillStyle = '#0B1F3B';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText(model.watermark, 64, footerY + 34);

  const dateStamp = new Date(model.generatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0284C7';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(`PRESERVED · ${dateStamp.toUpperCase()}`, W - 64, footerY + 34);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}
