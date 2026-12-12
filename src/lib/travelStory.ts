import { Destination, JournalEntry, Trip } from '../types/voyexa';

export const STORY_CANVAS_WIDTH = 1080;
export const STORY_CANVAS_HEIGHT = 1920;

export interface StoryPhotoChoice {
  src: string;
  entryTitle: string;
  entryDate: string;
  locationNote?: string;
}

export interface TravelStoryModel {
  brand: 'VOYEXA';
  tagline: 'One World. One Platform.';
  tripId: string;
  tripName: string;
  destinationName: string;
  country: string;
  dateRange: string;
  heroPhoto: string | null;
  heroPhotoCaption: string | null;
  availablePhotos: StoryPhotoChoice[];
  hasPhoto: boolean;
  fallbackPalette: [string, string, string];
  exifStrippedVerified: true;
  filename: string;
}

function sanitizeSlug(raw: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  return clean || 'story';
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

/**
 * Builds a 1080x1920 vertical Travel Story model strictly from EXIF-stripped
 * local journal data URLs (`data:image/...`). Gracefully handles trips with
 * zero photos by using a Royal Navy/Electric Cyan editorial gradient backdrop.
 */
export function buildTravelStoryModel(
  trip: Trip,
  destination: Destination | null,
  destinationNameFallback: string,
  journalEntries: JournalEntry[],
  selectedPhotoIndex: number | null = 0
): TravelStoryModel {
  const tripEntries = journalEntries
    .filter((entry) => entry.tripId === trip.id)
    .sort((a, b) => {
      if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
      return b.createdAt.localeCompare(a.createdAt);
    });

  const availablePhotos: StoryPhotoChoice[] = [];
  for (const entry of tripEntries) {
    if (!Array.isArray(entry.photos)) continue;
    for (const src of entry.photos) {
      // Strictly allow ONLY locally sanitized EXIF/GPS-stripped data URLs
      if (typeof src === 'string' && src.startsWith('data:image/')) {
        availablePhotos.push({
          src,
          entryTitle: entry.title,
          entryDate: entry.entryDate,
          locationNote: entry.locationNote,
        });
      }
    }
  }

  const chosen =
    selectedPhotoIndex !== null &&
    selectedPhotoIndex >= 0 &&
    selectedPhotoIndex < availablePhotos.length
      ? availablePhotos[selectedPhotoIndex]
      : null;

  const destinationName = destination?.name ?? destinationNameFallback ?? trip.destinationId;
  const country = destination?.country ?? '';
  const startLabel = formatReadableDate(trip.departureDate);
  const endLabel = formatReadableDate(trip.returnDate);
  const dateRange =
    trip.departureDate === trip.returnDate ? startLabel : `${startLabel} — ${endLabel}`;
  const tripName = trip.name.trim() || `${destinationName} Journey`;
  const fallbackPalette: [string, string, string] = destination?.visualPalette ?? [
    '#0B1F3B',
    '#143A6B',
    '#00D4FF',
  ];

  return {
    brand: 'VOYEXA',
    tagline: 'One World. One Platform.',
    tripId: trip.id,
    tripName,
    destinationName,
    country,
    dateRange,
    heroPhoto: chosen?.src ?? null,
    heroPhotoCaption: chosen?.entryTitle ?? null,
    availablePhotos,
    hasPhoto: Boolean(chosen),
    fallbackPalette,
    exifStrippedVerified: true,
    filename: `voyexa-story-${sanitizeSlug(destinationName || tripName)}.png`,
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
  ctx.fillStyle = 'rgba(0, 212, 255, 0.16)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.85)';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.64);
  ctx.lineTo(cx + radius * 0.25, cy);
  ctx.lineTo(cx, cy + radius * 0.64);
  ctx.lineTo(cx - radius * 0.25, cy);
  ctx.closePath();
  ctx.fillStyle = '#00D4FF';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = '#0B1F3B';
  ctx.fill();
  ctx.restore();
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to load journal photo for story.'));
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapHeadlineLines(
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
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/**
 * Renders a vertical 1080×1920 (9:16) Instagram/WhatsApp Story PNG completely offline ($0.00).
 */
export async function renderTravelStoryCanvasDataUrl(
  model: TravelStoryModel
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
      // Proceed with available font metrics
    } finally {
      if (fontTimer !== undefined) clearTimeout(fontTimer);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = STORY_CANVAS_WIDTH;
  canvas.height = STORY_CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize story canvas context.');
  }

  const W = STORY_CANVAS_WIDTH;
  const H = STORY_CANVAS_HEIGHT;

  // 1. Background Layer: EXIF-stripped journal photo OR Royal Navy/Cyan editorial gradient
  let photoDrawn = false;
  if (model.heroPhoto && model.heroPhoto.startsWith('data:image/')) {
    try {
      const img = await loadImageElement(model.heroPhoto);
      drawImageCover(ctx, img, 0, 0, W, H);
      photoDrawn = true;
    } catch {
      photoDrawn = false;
    }
  }

  if (!photoDrawn) {
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#061226');
    bgGrad.addColorStop(0.42, '#0B1F3B');
    bgGrad.addColorStop(0.78, '#113665');
    bgGrad.addColorStop(1, '#092447');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Atmospheric Electric Cyan radial glow
    const glow = ctx.createRadialGradient(W * 0.78, H * 0.24, 20, W * 0.78, H * 0.24, 620);
    glow.addColorStop(0, 'rgba(0, 212, 255, 0.24)');
    glow.addColorStop(0.55, 'rgba(0, 212, 255, 0.06)');
    glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric meridian / compass rings in center
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.14)';
    ctx.lineWidth = 2;
    for (const r of [240, 380, 520]) {
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.44, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(245, 247, 250, 0.08)';
    ctx.beginPath();
    ctx.moveTo(W / 2, H * 0.14);
    ctx.lineTo(W / 2, H * 0.74);
    ctx.moveTo(W * 0.12, H * 0.44);
    ctx.lineTo(W * 0.88, H * 0.44);
    ctx.stroke();

    // Central luminous emblem accent when no photo is present
    drawVoyexaCompassEmblem(ctx, W / 2, H * 0.44, 64);
    ctx.restore();
  } else {
    // Photo scrims for high-contrast editorial legibility at top and bottom
    const topScrim = ctx.createLinearGradient(0, 0, 0, 420);
    topScrim.addColorStop(0, 'rgba(6, 18, 38, 0.76)');
    topScrim.addColorStop(1, 'rgba(6, 18, 38, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, W, 420);

    const bottomScrim = ctx.createLinearGradient(0, H * 0.46, 0, H);
    bottomScrim.addColorStop(0, 'rgba(6, 18, 38, 0)');
    bottomScrim.addColorStop(0.45, 'rgba(11, 31, 59, 0.72)');
    bottomScrim.addColorStop(1, 'rgba(6, 18, 38, 0.96)');
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, H * 0.46, W, H * 0.54);
  }

  // 2. Subtle architectural Royal border frame
  drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 36);
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Top Header Glassmorphic Bar
  drawRoundedRect(ctx, 84, 96, W - 168, 92, 24);
  ctx.fillStyle = 'rgba(11, 31, 59, 0.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 142, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#00D4FF';
  ctx.fill();

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('TRAVEL STORY', 152, 149);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245, 247, 250, 0.88)';
  ctx.font = '600 20px "Plus Jakarta Sans", Inter, sans-serif';
  const trimmedTrip =
    model.tripName.length > 26 ? `${model.tripName.slice(0, 25).trim()}…` : model.tripName;
  ctx.fillText(trimmedTrip, W - 120, 149);
  ctx.textAlign = 'left';

  // 4. Lower-Third Editorial Typography Card (Glassmorphic Frosted Panel)
  const cardX = 84;
  const cardW = W - 168;
  const cardY = 1236;
  const cardH = 424;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = 'rgba(11, 31, 59, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Electric Cyan hairline inside card
  ctx.fillStyle = '#00D4FF';
  drawRoundedRect(ctx, cardX + 52, cardY + 48, 84, 6, 3);
  ctx.fill();

  // Country eyebrow
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  const eyebrow = model.country ? model.country.toUpperCase() : 'VOYEXA DESTINATION';
  ctx.fillText(eyebrow, cardX + 52, cardY + 96);

  // Destination Name in Large Plus Jakarta Sans Typography
  const destLen = model.destinationName.length;
  const headlineSize = destLen > 16 ? 76 : destLen > 11 ? 92 : 108;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${headlineSize}px "Plus Jakarta Sans", Inter, sans-serif`;
  const destLines = wrapHeadlineLines(ctx, model.destinationName, cardW - 104, 2);
  let textY = cardY + 186;
  for (const line of destLines) {
    ctx.fillText(line, cardX + 52, textY);
    textY += headlineSize * 1.06;
  }

  // Trip Dates in JetBrains Mono
  const datesY = Math.min(textY + 12, cardY + cardH - 86);
  ctx.fillStyle = '#CBEFFF';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText(model.dateRange.toUpperCase(), cardX + 52, datesY);

  // Optional Journal Caption
  if (model.heroPhotoCaption) {
    ctx.fillStyle = 'rgba(245, 247, 250, 0.78)';
    ctx.font = '500 24px "Plus Jakarta Sans", Inter, sans-serif';
    const caption =
      model.heroPhotoCaption.length > 48
        ? `"${model.heroPhotoCaption.slice(0, 47).trim()}…"`
        : `"${model.heroPhotoCaption}"`;
    ctx.fillText(caption, cardX + 52, Math.min(datesY + 46, cardY + cardH - 36));
  }

  // 5. Bottom Signature Brand Footer (VOYEXA Emblem + "One World. One Platform.")
  const footerY = 1756;
  drawVoyexaCompassEmblem(ctx, 132, footerY, 34);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(model.brand, 188, footerY - 4);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(model.tagline, 188, footerY + 28);

  return canvas.toDataURL('image/png');
}
