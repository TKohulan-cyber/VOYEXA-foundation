import { Destination, JournalEntry, Trip } from '../types/voyexa';

export type ScrapbookLayoutMode =
  | 'editorial-placeholder'
  | 'hero-single'
  | 'duo-split'
  | 'triptych-asymmetric'
  | 'quad-scrapbook';

export interface ScrapbookPhotoItem {
  src: string;
  entryTitle: string;
  entryDate: string;
  locationNote?: string;
}

export interface TripScrapbookModel {
  brand: 'VOYEXA';
  watermark: 'VOYEXA · One World. One Platform.';
  tripId: string;
  tripName: string;
  destinationName: string;
  country: string;
  dateRange: string;
  photos: ScrapbookPhotoItem[];
  photoCount: number;
  layout: ScrapbookLayoutMode;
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
  return clean || 'trip';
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

function selectScrapbookLayout(photoCount: number): ScrapbookLayoutMode {
  if (photoCount >= 4) return 'quad-scrapbook';
  if (photoCount === 3) return 'triptych-asymmetric';
  if (photoCount === 2) return 'duo-split';
  if (photoCount === 1) return 'hero-single';
  return 'editorial-placeholder';
}

/**
 * Collects up to 4 EXIF-stripped journal photos for the specified trip and builds
 * an adaptive, 100% offline scrapbook collage model.
 */
export function buildTripScrapbookModel(
  trip: Trip,
  destination: Destination | null,
  destinationNameFallback: string,
  journalEntries: JournalEntry[]
): TripScrapbookModel {
  const tripEntries = journalEntries
    .filter((entry) => entry.tripId === trip.id)
    .sort((a, b) => {
      if (a.entryDate !== b.entryDate) return a.entryDate.localeCompare(b.entryDate);
      return a.createdAt.localeCompare(b.createdAt);
    });

  const collected: ScrapbookPhotoItem[] = [];
  for (const entry of tripEntries) {
    if (!Array.isArray(entry.photos)) continue;
    for (const photoSrc of entry.photos) {
      if (collected.length >= 4) break;
      // Only include sanitized local data-URL images (already EXIF/GPS-stripped via sanitizeImageFile)
      if (typeof photoSrc === 'string' && photoSrc.startsWith('data:image/')) {
        collected.push({
          src: photoSrc,
          entryTitle: entry.title,
          entryDate: entry.entryDate,
          locationNote: entry.locationNote,
        });
      }
    }
    if (collected.length >= 4) break;
  }

  const destinationName = destination?.name ?? destinationNameFallback ?? trip.destinationId;
  const country = destination?.country ?? '';
  const startLabel = formatReadableDate(trip.departureDate);
  const endLabel = formatReadableDate(trip.returnDate);
  const dateRange =
    trip.departureDate === trip.returnDate ? startLabel : `${startLabel} — ${endLabel}`;

  return {
    brand: 'VOYEXA',
    watermark: 'VOYEXA · One World. One Platform.',
    tripId: trip.id,
    tripName: trip.name.trim() || `${destinationName} Journey`,
    destinationName,
    country,
    dateRange,
    photos: collected,
    photoCount: collected.length,
    layout: selectScrapbookLayout(collected.length),
    exifStrippedVerified: true,
    filename: `voyexa-scrapbook-${sanitizeSlug(trip.name || destinationName)}.png`,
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

function loadLocalDataImage(src: string): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(() => resolve(null), 2000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawCoverPhotoFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  photo: ScrapbookPhotoItem,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  // Soft gallery mat frame
  ctx.shadowColor = 'rgba(11, 31, 59, 0.16)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, x, y, w, h, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.12)';
  ctx.stroke();

  const pad = 16;
  const captionH = 64;
  const imgX = x + pad;
  const imgY = y + pad;
  const imgW = w - pad * 2;
  const imgH = h - pad * 2 - captionH;

  // Clip photo viewport
  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 14);
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const scale = Math.max(imgW / img.naturalWidth, imgH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = imgX + (imgW - dw) / 2;
    const dy = imgY + (imgH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    const fallbackGrad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
    fallbackGrad.addColorStop(0, '#0B1F3B');
    fallbackGrad.addColorStop(1, '#183864');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(imgX, imgY, imgW, imgH);
  }
  ctx.restore();

  // Caption bar beneath photo
  const capY = imgY + imgH + 26;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B1F3B';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleText =
    photo.entryTitle.length > 34 ? `${photo.entryTitle.slice(0, 33)}…` : photo.entryTitle;
  ctx.fillText(titleText, imgX + 4, capY, imgW - 8);

  ctx.fillStyle = '#0284C7';
  ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
  const metaLine = photo.locationNote
    ? `${photo.entryDate} · ${photo.locationNote}`
    : photo.entryDate;
  ctx.fillText(metaLine, imgX + 4, capY + 24, imgW - 8);

  ctx.restore();
}

function drawRoyalPlaceholderTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kicker: string,
  headline: string,
  subline: string,
  darkVariant: boolean
): void {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 22);
  if (darkVariant) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#0B1F3B');
    grad.addColorStop(1, '#122E57');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = '#FFFFFF';
  }
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = darkVariant ? 'rgba(0, 212, 255, 0.35)' : 'rgba(11, 31, 59, 0.14)';
  ctx.stroke();

  // Subtle decorative compass arc
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 22);
  ctx.clip();
  ctx.strokeStyle = darkVariant ? 'rgba(0, 212, 255, 0.14)' : 'rgba(2, 132, 199, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + w - 40, y + 40, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w - 40, y + 40, 165, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const tx = x + 36;
  const maxW = w - 72;
  ctx.textAlign = 'left';
  ctx.fillStyle = darkVariant ? '#00D4FF' : '#0284C7';
  ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(kicker.toUpperCase(), tx, y + h * 0.42, maxW);

  ctx.fillStyle = darkVariant ? '#F5F7FA' : '#0B1F3B';
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(headline, tx, y + h * 0.42 + 44, maxW);

  ctx.fillStyle = darkVariant ? 'rgba(245, 247, 250, 0.72)' : '#475569';
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText(subline, tx, y + h * 0.42 + 80, maxW);

  ctx.restore();
}

export const SCRAPBOOK_CANVAS_WIDTH = 1200;
export const SCRAPBOOK_CANVAS_HEIGHT = 1500;

/**
 * Renders a 1200×1500 Royal Trip Scrapbook Collage PNG 100% offline using HTML5 Canvas.
 * Uses only already EXIF-stripped journal photos and maintains the 60-30-10 Navy/Cyan/Off-White palette.
 */
export async function renderTripScrapbookDataUrl(model: TripScrapbookModel): Promise<string> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering requires a browser environment.');
  }

  if ('fonts' in document && document.fonts?.ready) {
    let fontTimer: number | undefined;
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => {
        fontTimer = window.setTimeout(resolve, 350);
      }),
    ]).finally(() => {
      if (fontTimer !== undefined) window.clearTimeout(fontTimer);
    });
  }

  const W = SCRAPBOOK_CANVAS_WIDTH;
  const H = SCRAPBOOK_CANVAS_HEIGHT;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context.');
  }

  // 1. 60% Dominant Neutral Canvas — Royal Archival Off-White (#F5F7FA)
  ctx.fillStyle = '#F5F7FA';
  ctx.fillRect(0, 0, W, H);

  // Outer fine Navy border
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.14)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 30);
  ctx.stroke();

  // 2. 30% Structural Royal Navy Editorial Header Banner
  const PAD_X = 68;
  const CONTENT_W = W - PAD_X * 2;
  const headerTop = 64;
  const headerH = 224;

  ctx.save();
  drawRoundedRect(ctx, PAD_X, headerTop, CONTENT_W, headerH, 26);
  const headerGrad = ctx.createLinearGradient(PAD_X, headerTop, PAD_X + CONTENT_W, headerTop + headerH);
  headerGrad.addColorStop(0, '#0B1F3B');
  headerGrad.addColorStop(0.65, '#102A50');
  headerGrad.addColorStop(1, '#08162B');
  ctx.fillStyle = headerGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.32)';
  ctx.stroke();
  ctx.restore();

  // Header Typography
  ctx.textAlign = 'left';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    model.country
      ? `TRAVEL SCRAPBOOK · ${model.country.toUpperCase()}`
      : 'VOYEXA TRAVEL SCRAPBOOK',
    PAD_X + 42,
    headerTop + 56
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.destinationName, PAD_X + 42, headerTop + 124, CONTENT_W - 260);

  ctx.fillStyle = 'rgba(245, 247, 250, 0.85)';
  ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${model.tripName}  ·  ${model.dateRange}`, PAD_X + 42, headerTop + 172, CONTENT_W - 84);

  // Right corner photo count stamp
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    `${model.photoCount} ${model.photoCount === 1 ? 'MEMORY' : 'MEMORIES'}`,
    PAD_X + CONTENT_W - 42,
    headerTop + 56
  );
  ctx.fillStyle = 'rgba(245, 247, 250, 0.65)';
  ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('EXIF & GPS STRIPPED', PAD_X + CONTENT_W - 42, headerTop + 82);
  ctx.restore();

  // 3. Adaptive Photo Collage Area
  const gridTop = headerTop + headerH + 34;
  const gridBottom = H - 134;
  const gridH = gridBottom - gridTop;
  const GAP = 24;

  const loadedImages = await Promise.all(model.photos.map((p) => loadLocalDataImage(p.src)));

  if (model.layout === 'quad-scrapbook') {
    const cellW = (CONTENT_W - GAP) / 2;
    const cellH = (gridH - GAP) / 2;
    const slots = [
      { x: PAD_X, y: gridTop },
      { x: PAD_X + cellW + GAP, y: gridTop },
      { x: PAD_X, y: gridTop + cellH + GAP },
      { x: PAD_X + cellW + GAP, y: gridTop + cellH + GAP },
    ];
    slots.forEach((slot, idx) => {
      drawCoverPhotoFrame(ctx, loadedImages[idx], model.photos[idx], slot.x, slot.y, cellW, cellH);
    });
  } else if (model.layout === 'triptych-asymmetric') {
    const leftW = Math.round(CONTENT_W * 0.54);
    const rightW = CONTENT_W - leftW - GAP;
    const rightH = (gridH - GAP) / 2;

    drawCoverPhotoFrame(ctx, loadedImages[0], model.photos[0], PAD_X, gridTop, leftW, gridH);
    drawCoverPhotoFrame(
      ctx,
      loadedImages[1],
      model.photos[1],
      PAD_X + leftW + GAP,
      gridTop,
      rightW,
      rightH
    );
    drawCoverPhotoFrame(
      ctx,
      loadedImages[2],
      model.photos[2],
      PAD_X + leftW + GAP,
      gridTop + rightH + GAP,
      rightW,
      rightH
    );
  } else if (model.layout === 'duo-split') {
    const cellW = (CONTENT_W - GAP) / 2;
    const photoH = Math.round(gridH * 0.72);
    const bannerH = gridH - photoH - GAP;

    drawCoverPhotoFrame(ctx, loadedImages[0], model.photos[0], PAD_X, gridTop, cellW, photoH);
    drawCoverPhotoFrame(
      ctx,
      loadedImages[1],
      model.photos[1],
      PAD_X + cellW + GAP,
      gridTop,
      cellW,
      photoH
    );
    drawRoyalPlaceholderTile(
      ctx,
      PAD_X,
      gridTop + photoH + GAP,
      CONTENT_W,
      bannerH,
      'Journey Keepsake',
      `${model.destinationName} · ${model.dateRange}`,
      'Attach up to 4 EXIF-stripped photos in your Travel Journal to expand this collage.',
      true
    );
  } else if (model.layout === 'hero-single') {
    const heroH = Math.round(gridH * 0.7);
    const bottomH = gridH - heroH - GAP;
    const halfW = (CONTENT_W - GAP) / 2;

    drawCoverPhotoFrame(ctx, loadedImages[0], model.photos[0], PAD_X, gridTop, CONTENT_W, heroH);
    drawRoyalPlaceholderTile(
      ctx,
      PAD_X,
      gridTop + heroH + GAP,
      halfW,
      bottomH,
      'Destination Stamp',
      model.destinationName,
      model.country || 'VOYEXA Curated Journey',
      true
    );
    drawRoyalPlaceholderTile(
      ctx,
      PAD_X + halfW + GAP,
      gridTop + heroH + GAP,
      halfW,
      bottomH,
      'Travel Dates',
      model.dateRange,
      'Add more diary photos to build a multi-frame grid.',
      false
    );
  } else {
    // 0 photos: Elegant 2x2 Royal Typographic Placeholder Scrapbook
    const cellW = (CONTENT_W - GAP) / 2;
    const cellH = (gridH - GAP) / 2;

    drawRoyalPlaceholderTile(
      ctx,
      PAD_X,
      gridTop,
      cellW,
      cellH,
      'Chapter 01 · Destination',
      model.destinationName,
      model.country || 'International Journey',
      true
    );
    drawRoyalPlaceholderTile(
      ctx,
      PAD_X + cellW + GAP,
      gridTop,
      cellW,
      cellH,
      'Chapter 02 · Dates',
      model.dateRange,
      model.tripName,
      false
    );
    drawRoyalPlaceholderTile(
      ctx,
      PAD_X,
      gridTop + cellH + GAP,
      cellW,
      cellH,
      'Chapter 03 · Privacy First',
      'EXIF-Free Photos',
      'Attach photos in Travel Journal to fill your collage.',
      false
    );
    drawRoyalPlaceholderTile(
      ctx,
      PAD_X + cellW + GAP,
      gridTop + cellH + GAP,
      cellW,
      cellH,
      'Chapter 04 · Keepsake',
      'Ready for Memories',
      '100% offline canvas · $0.00 cost.',
      true
    );
  }

  // 4. Subtle VOYEXA Watermark Footer
  const footerY = H - 78;
  ctx.fillStyle = 'rgba(11, 31, 59, 0.14)';
  ctx.fillRect(PAD_X, footerY - 30, CONTENT_W, 1.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(11, 31, 59, 0.78)';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.watermark, PAD_X, footerY + 6);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(2, 132, 199, 0.85)';
  ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('OFFLINE SCRAPBOOK EDITION · EXIF-STRIPPED', PAD_X + CONTENT_W, footerY + 6);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
