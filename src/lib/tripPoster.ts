import { Destination, ItineraryItem, Trip } from '../types/voyexa';
import { getTripDurationDays } from './storage';

export interface TripPosterStop {
  startTime: string;
  title: string;
  itemType: ItineraryItem['itemType'];
  notes: string;
}

export interface TripPosterModel {
  brand: 'VOYEXA';
  tagline: 'One World. One Platform.';
  tripTitle: string;
  destinationName: string;
  country: string;
  dateRange: string;
  durationLabel: string;
  metaLine: string;
  dayHeading: string;
  day1Stops: TripPosterStop[];
  totalStopsCount: number;
  coverImage?: string;
  accentPalette: [string, string, string];
  filename: string;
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

function sanitizeFilenameSlug(raw: string): string {
  const slug = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'trip';
}

export function buildTripPosterModel(
  trip: Trip,
  destination: Destination | null,
  itineraryItems: ItineraryItem[]
): TripPosterModel {
  const tripStops = itineraryItems
    .filter((i) => i.tripId === trip.id)
    .sort((a, b) =>
      a.dayNumber !== b.dayNumber ? a.dayNumber - b.dayNumber : a.sortOrder - b.sortOrder
    );

  const day1 = tripStops.filter((i) => i.dayNumber === 1);
  const featuredStops = (day1.length > 0 ? day1 : tripStops).slice(0, 6);
  const dayHeading =
    day1.length > 0
      ? 'DAY 01 ITINERARY'
      : featuredStops.length > 0
      ? `DAY 0${featuredStops[0].dayNumber} HIGHLIGHTS`
      : 'DAY 01 ITINERARY';

  const durationDays = getTripDurationDays(trip.departureDate, trip.returnDate);
  const destinationName = destination?.name ?? trip.destinationId;
  const country = destination?.country ?? '';

  const startFormatted = formatReadableDate(trip.departureDate);
  const endFormatted = formatReadableDate(trip.returnDate);
  const dateRange =
    trip.departureDate === trip.returnDate
      ? startFormatted
      : `${startFormatted} — ${endFormatted}`;

  const travellersLabel = `${trip.travellers} ${trip.travellers === 1 ? 'Traveller' : 'Travellers'}`;

  return {
    brand: 'VOYEXA',
    tagline: 'One World. One Platform.',
    tripTitle: trip.name.trim() || `${destinationName} Journey`,
    destinationName,
    country,
    dateRange,
    durationLabel: `${durationDays} ${durationDays === 1 ? 'Day' : 'Days'}`,
    metaLine: `${trip.purpose} · ${trip.budgetTier} · ${travellersLabel}`,
    dayHeading,
    day1Stops: featuredStops.map((s) => ({
      startTime: s.startTime || '09:00',
      title: s.title,
      itemType: s.itemType,
      notes: s.notes || '',
    })),
    totalStopsCount: tripStops.length,
    coverImage: destination?.coverImage,
    accentPalette: destination?.visualPalette ?? ['#0B1F3B', '#0F2B52', '#00D4FF'],
    filename: `voyexa-${sanitizeFilenameSlug(trip.name || destinationName)}-poster.png`,
  };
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
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let clipped = rest;
        while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(clipped.length < rest.length ? `${clipped}…` : clipped);
        return lines;
      }
    }
  }

  // Clamp single oversized word/line
  let finalLine = current;
  if (ctx.measureText(finalLine).width > maxWidth) {
    while (finalLine.length > 3 && ctx.measureText(`${finalLine}…`).width > maxWidth) {
      finalLine = finalLine.slice(0, -1);
    }
    finalLine = `${finalLine}…`;
  }
  lines.push(finalLine);
  return lines;
}

function drawVoyexaCompassLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
): void {
  ctx.save();
  // Frosted badge circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 212, 255, 0.14)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.55)';
  ctx.stroke();

  // Inner subtle ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.68, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.35)';
  ctx.stroke();

  // Compass diamond needle (rotated 45 deg)
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.58);
  ctx.lineTo(radius * 0.22, 0);
  ctx.lineTo(0, radius * 0.58);
  ctx.lineTo(-radius * 0.22, 0);
  ctx.closePath();
  ctx.fillStyle = '#00D4FF';
  ctx.fill();

  // Center pin
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#0B1F3B';
  ctx.fill();
  ctx.restore();
}

function loadImageWithTimeout(src: string, timeoutMs = 1500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || !src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

/**
 * Renders a 1080×1350 high-resolution Royal VOYEXA Travel Poster PNG completely offline
 * using the HTML5 Canvas 2D API.
 */
export async function renderTripPosterDataUrl(model: TripPosterModel): Promise<string> {
  const WIDTH = 1080;
  const HEIGHT = 1350;

  if (typeof document === 'undefined') {
    throw new Error('Canvas poster rendering requires a browser environment.');
  }

  // Wait briefly for web fonts if available (non-blocking offline)
  if ('fonts' in document && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => window.setTimeout(resolve, 400)),
    ]);
  }

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context.');
  }

  // 1. Deep Royal Navy-to-Midnight-Navy Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, WIDTH * 0.35, HEIGHT);
  bgGrad.addColorStop(0, '#0B1F3B');
  bgGrad.addColorStop(0.52, '#0E284E');
  bgGrad.addColorStop(1, '#061326');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 2. Optional Destination Cover Artwork in Upper Third (Graceful Offline Fallback)
  const coverImg = model.coverImage ? await loadImageWithTimeout(model.coverImage) : null;
  if (coverImg && coverImg.naturalWidth > 0 && coverImg.naturalHeight > 0) {
    ctx.save();
    const bannerHeight = 470;
    const scale = Math.max(WIDTH / coverImg.naturalWidth, bannerHeight / coverImg.naturalHeight);
    const drawW = coverImg.naturalWidth * scale;
    const drawH = coverImg.naturalHeight * scale;
    const offsetX = (WIDTH - drawW) / 2;
    const offsetY = (bannerHeight - drawH) / 2;
    ctx.globalAlpha = 0.38;
    ctx.drawImage(coverImg, offsetX, offsetY, drawW, drawH);
    ctx.restore();

    // Measured Royal Navy Scrim fading seamlessly into canvas
    const scrim = ctx.createLinearGradient(0, 0, 0, bannerHeight + 20);
    scrim.addColorStop(0, 'rgba(11, 31, 59, 0.78)');
    scrim.addColorStop(0.55, 'rgba(11, 31, 59, 0.62)');
    scrim.addColorStop(1, '#0D2548');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, WIDTH, bannerHeight + 20);
  }

  // 3. Subtle Geometric Celestial / Meridian Arcs & Ambient Cyan Aura
  const topGlow = ctx.createRadialGradient(WIDTH - 120, 120, 10, WIDTH - 120, 120, 420);
  topGlow.addColorStop(0, 'rgba(0, 212, 255, 0.22)');
  topGlow.addColorStop(1, 'rgba(0, 212, 255, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const bottomGlow = ctx.createRadialGradient(140, HEIGHT - 140, 10, 140, HEIGHT - 140, 380);
  bottomGlow.addColorStop(0, 'rgba(0, 212, 255, 0.12)');
  bottomGlow.addColorStop(1, 'rgba(0, 212, 255, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.06)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(WIDTH - 90, 180, 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(WIDTH - 90, 180, 360, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer Hairline Royal Frame
  ctx.save();
  drawRoundedRect(ctx, 36, 36, WIDTH - 72, HEIGHT - 72, 36);
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  const PAD_X = 84;
  const CONTENT_W = WIDTH - PAD_X * 2;

  // 4. Top Brand Header: VOYEXA Compass Emblem + Wordmark + Duration Stamp
  drawVoyexaCompassLogo(ctx, PAD_X + 32, 114, 32);

  ctx.fillStyle = '#F5F7FA';
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.brand, PAD_X + 82, 112);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TRAVEL ITINERARY EDITION', PAD_X + 82, 138);

  // Right-aligned duration stamp
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(model.durationLabel.toUpperCase(), WIDTH - PAD_X, 112);
  ctx.fillStyle = 'rgba(245, 247, 250, 0.65)';
  ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    `${model.totalStopsCount} ${model.totalStopsCount === 1 ? 'Planned Stop' : 'Planned Stops'}`,
    WIDTH - PAD_X,
    138
  );
  ctx.restore();

  // Hairline divider below header
  ctx.fillStyle = 'rgba(245, 247, 250, 0.12)';
  ctx.fillRect(PAD_X, 174, CONTENT_W, 1.5);

  // 5. Destination & Trip Hero Block
  let cursorY = 248;

  if (model.country) {
    ctx.fillStyle = '#00D4FF';
    ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(model.country.toUpperCase(), PAD_X, cursorY);
    cursorY += 68;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 72px "Plus Jakarta Sans", system-ui, sans-serif';
  const destLines = wrapTextLines(ctx, model.destinationName, CONTENT_W, 2);
  for (const line of destLines) {
    ctx.fillText(line, PAD_X, cursorY);
    cursorY += 80;
  }

  // Trip Title
  ctx.fillStyle = 'rgba(245, 247, 250, 0.88)';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapTextLines(ctx, model.tripTitle, CONTENT_W, 2);
  cursorY += 6;
  for (const line of titleLines) {
    ctx.fillText(line, PAD_X, cursorY);
    cursorY += 38;
  }

  // Dates + Metadata Strip
  cursorY += 16;
  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(model.dateRange, PAD_X, cursorY);

  cursorY += 34;
  ctx.fillStyle = 'rgba(245, 247, 250, 0.68)';
  ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(model.metaLine, PAD_X, cursorY);

  // 6. Glassmorphic Day 1 Itinerary Panel
  const panelTop = Math.max(510, cursorY + 42);
  const panelBottom = HEIGHT - 178;
  const panelHeight = Math.max(420, panelBottom - panelTop);

  ctx.save();
  drawRoundedRect(ctx, PAD_X, panelTop, CONTENT_W, panelHeight, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();
  ctx.restore();

  // Panel Header
  const innerX = PAD_X + 44;
  const innerW = CONTENT_W - 88;
  let rowY = panelTop + 56;

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(model.dayHeading, innerX, rowY);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245, 247, 250, 0.55)';
  ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Curated Schedule', PAD_X + CONTENT_W - 44, rowY);
  ctx.restore();

  rowY += 24;
  ctx.fillStyle = 'rgba(245, 247, 250, 0.10)';
  ctx.fillRect(innerX, rowY, innerW, 1.5);
  rowY += 46;

  if (model.day1Stops.length === 0) {
    ctx.fillStyle = 'rgba(245, 247, 250, 0.78)';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Open Exploration Day', innerX, rowY + 20);
    ctx.fillStyle = 'rgba(245, 247, 250, 0.58)';
    ctx.font = '400 20px "DM Sans", system-ui, sans-serif';
    const emptyLines = wrapTextLines(
      ctx,
      'Add places from VOYEXA Explore, Global Map, or AI Companion to populate your Day 1 stops.',
      innerW,
      3
    );
    emptyLines.forEach((l, i) => {
      ctx.fillText(l, innerX, rowY + 62 + i * 32);
    });
  } else {
    const availableH = panelBottom - 36 - rowY;
    const stopCount = model.day1Stops.length;
    const rowStep = Math.min(104, Math.max(76, Math.floor(availableH / stopCount)));
    const railX = innerX + 106;

    // Subtle vertical cyan timeline rail
    if (stopCount > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(railX, rowY + 4);
      ctx.lineTo(railX, rowY + (stopCount - 1) * rowStep + 4);
      ctx.stroke();
      ctx.restore();
    }

    model.day1Stops.forEach((stop, idx) => {
      const y = rowY + idx * rowStep;

      // Timestamp (tabular monospace)
      ctx.fillStyle = '#00D4FF';
      ctx.font = '600 21px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(stop.startTime.slice(0, 5), innerX, y + 8);

      // Node dot on timeline rail
      ctx.beginPath();
      ctx.arc(railX, y + 1, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#00D4FF';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(railX, y + 1, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#0B1F3B';
      ctx.fill();

      // Stop Title
      const textX = railX + 34;
      const textMaxW = innerX + innerW - textX;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
      const stopTitleLines = wrapTextLines(ctx, stop.title, textMaxW, 1);
      ctx.fillText(stopTitleLines[0] ?? stop.title, textX, y + 8);

      // Stop Category + brief note
      const subText = stop.notes
        ? `${stop.itemType} · ${stop.notes}`
        : stop.itemType;
      ctx.fillStyle = 'rgba(245, 247, 250, 0.65)';
      ctx.font = '400 18px "DM Sans", system-ui, sans-serif';
      const subLines = wrapTextLines(ctx, subText, textMaxW, 1);
      ctx.fillText(subLines[0] ?? stop.itemType, textX, y + 36);
    });
  }

  // 7. Executive Footer: Tagline & Brand Signature
  const footerY = HEIGHT - 118;
  ctx.fillStyle = 'rgba(245, 247, 250, 0.14)';
  ctx.fillRect(PAD_X, footerY - 32, CONTENT_W, 1.5);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.tagline, PAD_X, footerY + 14);

  ctx.fillStyle = 'rgba(245, 247, 250, 0.62)';
  ctx.font = '400 17px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Endless Possibilities · Crafted offline in VOYEXA', PAD_X, footerY + 44);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VOYEXA', WIDTH - PAD_X, footerY + 14);
  ctx.fillStyle = 'rgba(245, 247, 250, 0.55)';
  ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TRAVEL POSTER', WIDTH - PAD_X, footerY + 42);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function downloadPosterDataUrl(dataUrl: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
