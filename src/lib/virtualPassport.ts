import { Destination, Trip, UserProfile } from '../types/voyexa';

export type PassportStampShape = 'circle' | 'oval' | 'octagonal' | 'rounded-rect';

export interface PassportStamp {
  id: string;
  tripId: string;
  destinationId: string;
  tripName: string;
  city: string;
  country: string;
  countryCode: string;
  region: string;
  year: string;
  departureDate: string;
  returnDate: string;
  stampLabel: string; // e.g., "Kyoto, Japan - 2026"
  shape: PassportStampShape;
  inkHex: string;
  rotationDeg: number;
}

export interface VirtualPassportModel {
  brand: 'VOYEXA';
  tagline: 'One World. One Platform.';
  holderName: string;
  holderHandle: string;
  passportNumber: string;
  stamps: PassportStamp[];
  totalStamps: number;
  uniqueCountriesCount: number;
  filename: string;
}

export const PASSPORT_CANVAS_WIDTH = 1200;
export const PASSPORT_CANVAS_HEIGHT = 1500;

const COUNTRY_CODE_MAP: Record<string, string> = {
  Japan: 'JPN',
  'Sri Lanka': 'LKA',
  Greece: 'GRC',
  Peru: 'PER',
  Maldives: 'MDV',
  'South Africa': 'ZAF',
  Indonesia: 'IDN',
  France: 'FRA',
  Singapore: 'SGP',
  Portugal: 'PRT',
  Iceland: 'ISL',
  'New Zealand': 'NZL',
  Italy: 'ITA',
  Canada: 'CAN',
  Morocco: 'MAR',
  'United States': 'USA',
  'United Kingdom': 'GBR',
};

const STAMP_SHAPES: PassportStampShape[] = ['circle', 'rounded-rect', 'oval', 'octagonal'];
// Curated vintage passport ink tones harmonizing with VOYEXA's Royal 60-30-10 Navy/Cyan palette
const STAMP_INKS = ['#0B1F3B', '#0284C7', '#163A66', '#0E7490'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function sanitizeSlug(raw: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return clean || 'traveller';
}

function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isTripInPast(trip: Trip, referenceDateIso?: string): boolean {
  const todayIso =
    referenceDateIso && /^\d{4}-\d{2}-\d{2}$/.test(referenceDateIso)
      ? referenceDateIso
      : getTodayIsoLocal();
  const returnDate = (trip.returnDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(returnDate)) return false;
  return returnDate < todayIso;
}

function resolveCountryCode(country: string): string {
  if (COUNTRY_CODE_MAP[country]) return COUNTRY_CODE_MAP[country];
  const letters = country.replace(/[^A-Za-z]/g, '').toUpperCase();
  return (letters.slice(0, 3) || 'INT').padEnd(3, 'X');
}

function derivePassportNumber(profileId: string): string {
  const hash = hashString(profileId || 'voyexa-holder');
  const num = String(100000 + (hash % 899999));
  return `VYX-${num.slice(0, 3)}-${num.slice(3)}`;
}

/**
 * Pure, 100% offline Virtual Passport stamp engine.
 * Automatically mints a Passport Stamp for every trip whose returnDate is in the past.
 * Never fabricates stamps for upcoming or non-existent trips.
 */
export function computeVirtualPassport(params: {
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  referenceDateIso?: string;
}): VirtualPassportModel {
  const { profile, trips, destinations, referenceDateIso } = params;
  const destById = new Map(destinations.map((d) => [d.id, d]));

  const pastTrips = trips
    .filter((trip) => isTripInPast(trip, referenceDateIso))
    .sort((a, b) => b.returnDate.localeCompare(a.returnDate));

  const seenKeys = new Set<string>();
  const countries = new Set<string>();
  const stamps: PassportStamp[] = [];

  for (const trip of pastTrips) {
    const dest = destById.get(trip.destinationId);
    const city = dest?.name ?? trip.destinationId;
    const country = dest?.country ?? 'International';
    const region = dest?.region ?? 'Global';
    const year = trip.returnDate.slice(0, 4);

    const dedupeKey = `${trip.destinationId.toLowerCase()}-${year}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);
    countries.add(country);

    const h = hashString(`${trip.destinationId}:${country}:${year}`);
    const shape = STAMP_SHAPES[h % STAMP_SHAPES.length];
    const inkHex = STAMP_INKS[(h >> 3) % STAMP_INKS.length];
    const rotationDeg = ((h % 13) - 6) * 0.85; // Subtle -5.1 to +5.1 deg authentic stamp angle

    stamps.push({
      id: `stamp-${trip.id}`,
      tripId: trip.id,
      destinationId: trip.destinationId,
      tripName: trip.name,
      city,
      country,
      countryCode: resolveCountryCode(country),
      region,
      year,
      departureDate: trip.departureDate,
      returnDate: trip.returnDate,
      stampLabel: `${city}, ${country} - ${year}`,
      shape,
      inkHex,
      rotationDeg,
    });
  }

  const holderName = profile.displayName.trim() || 'VOYEXA Traveller';
  const holderHandle = profile.username.trim() || '@traveller';

  return {
    brand: 'VOYEXA',
    tagline: 'One World. One Platform.',
    holderName,
    holderHandle,
    passportNumber: derivePassportNumber(profile.id || holderHandle),
    stamps,
    totalStamps: stamps.length,
    uniqueCountriesCount: countries.size,
    filename: `voyexa-passport-${sanitizeSlug(holderName)}.png`,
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

function drawVoyexaEmblem(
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
  ctx.arc(cx, cy, radius * 0.68, 0, Math.PI * 2);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.38)';
  ctx.stroke();

  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.56);
  ctx.lineTo(radius * 0.22, 0);
  ctx.lineTo(0, radius * 0.56);
  ctx.lineTo(-radius * 0.22, 0);
  ctx.closePath();
  ctx.fillStyle = '#00D4FF';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#0B1F3B';
  ctx.fill();
  ctx.restore();
}

function drawOctagonPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawVintageStamp(
  ctx: CanvasRenderingContext2D,
  stamp: PassportStamp,
  cx: number,
  cy: number,
  slotW: number,
  slotH: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((stamp.rotationDeg * Math.PI) / 180);

  const w = Math.min(slotW - 26, 440);
  const h = Math.min(slotH - 22, 260);
  const x = -w / 2;
  const y = -h / 2;

  ctx.strokeStyle = stamp.inkHex;
  ctx.fillStyle = stamp.inkHex;

  // Vintage double border per stamp shape
  ctx.globalAlpha = 0.88;
  if (stamp.shape === 'circle') {
    const r = Math.min(w, h) * 0.48;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (stamp.shape === 'oval') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.46, h * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.46 - 11, h * 0.44 - 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (stamp.shape === 'octagonal') {
    ctx.lineWidth = 4;
    drawOctagonPath(ctx, x + 10, y + 10, w - 20, h - 20, 28);
    ctx.stroke();

    ctx.lineWidth = 1.5;
    drawOctagonPath(ctx, x + 20, y + 20, w - 40, h - 40, 22);
    ctx.stroke();
  } else {
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, x + 10, y + 12, w - 20, h - 24, 18);
    ctx.stroke();

    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, x + 20, y + 22, w - 40, h - 44, 12);
    ctx.stroke();
  }

  // Subtle paper-ink tint fill
  ctx.globalAlpha = 0.05;
  if (stamp.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(w, h) * 0.46, 0, Math.PI * 2);
    ctx.fill();
  } else if (stamp.shape === 'oval') {
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.45, h * 0.43, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawRoundedRect(ctx, x + 16, y + 18, w - 32, h - 36, 14);
    ctx.fill();
  }

  // Stamp typography
  ctx.globalAlpha = 0.92;
  ctx.textAlign = 'center';

  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`IMMIGRATION · ${stamp.countryCode} · ENTRY`, 0, -48);

  // Horizontal ink bars
  ctx.globalAlpha = 0.35;
  ctx.fillRect(-w * 0.28, -36, w * 0.56, 1.5);
  ctx.fillRect(-w * 0.28, 36, w * 0.56, 1.5);

  ctx.globalAlpha = 0.95;
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(stamp.city.toUpperCase(), 0, -2, w - 76);

  ctx.font = '700 17px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${stamp.country} - ${stamp.year}`, 0, 24, w - 76);

  ctx.globalAlpha = 0.78;
  ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`${stamp.departureDate} → ${stamp.returnDate}`, 0, 58, w - 76);

  ctx.restore();
}

/**
 * Renders a 1200×1500 vintage-premium VOYEXA Passport Page PNG 100% offline via HTML5 Canvas.
 * Strictly honors the 60-30-10 Royal Off-White / Navy / Cyan palette with clean font-timer disposal.
 */
export async function renderPassportPageCanvasDataUrl(
  model: VirtualPassportModel
): Promise<string> {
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

  const W = PASSPORT_CANVAS_WIDTH;
  const H = PASSPORT_CANVAS_HEIGHT;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context.');
  }

  // 1. 60% Dominant Archival Off-White Passport Paper (#F5F7FA)
  ctx.fillStyle = '#F5F7FA';
  ctx.fillRect(0, 0, W, H);

  // Subtle passport guilloché meridian rings (crisp, non-distracting security pattern)
  ctx.save();
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.055)';
  ctx.lineWidth = 1.25;
  for (const r of [180, 260, 340, 420, 500]) {
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.57, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Outer passport page double frame
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.22)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 28);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0, 212, 255, 0.35)';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 22);
  ctx.stroke();

  // 2. 30% Structural Royal Navy Header Plate (#0B1F3B)
  const PAD_X = 72;
  const CONTENT_W = W - PAD_X * 2;
  const headerTop = 74;
  const headerH = 232;

  ctx.save();
  drawRoundedRect(ctx, PAD_X, headerTop, CONTENT_W, headerH, 24);
  const navyGrad = ctx.createLinearGradient(PAD_X, headerTop, PAD_X + CONTENT_W, headerTop + headerH);
  navyGrad.addColorStop(0, '#0B1F3B');
  navyGrad.addColorStop(0.6, '#102B52');
  navyGrad.addColorStop(1, '#07162B');
  ctx.fillStyle = navyGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.38)';
  ctx.stroke();
  ctx.restore();

  // Emblem & Passport Identity
  drawVoyexaEmblem(ctx, PAD_X + 68, headerTop + 76, 34);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('INTERNATIONAL TRAVELLER PASSPORT', PAD_X + 122, headerTop + 62);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VOYEXA PASSPORT', PAD_X + 122, headerTop + 104);

  // Hairline rule inside header
  ctx.fillStyle = 'rgba(245, 247, 250, 0.14)';
  ctx.fillRect(PAD_X + 38, headerTop + 134, CONTENT_W - 76, 1.5);

  ctx.fillStyle = 'rgba(245, 247, 250, 0.65)';
  ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('HOLDER', PAD_X + 38, headerTop + 166);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${model.holderName}  ·  ${model.holderHandle}`, PAD_X + 38, headerTop + 198, CONTENT_W * 0.56);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(model.passportNumber, PAD_X + CONTENT_W - 38, headerTop + 62);
  ctx.fillStyle = 'rgba(245, 247, 250, 0.72)';
  ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    `${model.totalStamps} ${model.totalStamps === 1 ? 'STAMP' : 'STAMPS'} · ${
      model.uniqueCountriesCount
    } ${model.uniqueCountriesCount === 1 ? 'COUNTRY' : 'COUNTRIES'}`,
    PAD_X + CONTENT_W - 38,
    headerTop + 88
  );

  ctx.fillStyle = 'rgba(245, 247, 250, 0.65)';
  ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('PAGE', PAD_X + CONTENT_W - 38, headerTop + 166);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('VISAS · 01', PAD_X + CONTENT_W - 38, headerTop + 198);
  ctx.restore();

  // 3. Visas & Entry Stamps Page Canvas
  const gridTop = headerTop + headerH + 42;
  const gridBottom = H - 146;
  const gridH = gridBottom - gridTop;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B1F3B';
  ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('ENTRY & DEPARTURE STAMPS · VERIFIED PAST TRIPS', PAD_X, gridTop - 10);

  ctx.fillStyle = 'rgba(11, 31, 59, 0.14)';
  ctx.fillRect(PAD_X, gridTop + 4, CONTENT_W, 1.5);

  const stampAreaTop = gridTop + 26;
  const stampAreaH = gridBottom - stampAreaTop;

  if (model.stamps.length === 0) {
    ctx.save();
    drawRoundedRect(ctx, PAD_X, stampAreaTop + 110, CONTENT_W, 380, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(11, 31, 59, 0.25)';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0284C7';
    ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('NO ENTRY STAMPS RECORDED YET', W / 2, stampAreaTop + 245);

    ctx.fillStyle = '#0B1F3B';
    ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Your Passport Awaits Its First Stamp', W / 2, stampAreaTop + 300);

    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
    ctx.fillText(
      'Complete a trip in VOYEXA My Trips and its country stamp will appear here automatically.',
      W / 2,
      stampAreaTop + 348,
      CONTENT_W - 120
    );
    ctx.restore();
  } else {
    const visibleStamps = model.stamps.slice(0, 6);
    const cols = 2;
    const rows = Math.max(1, Math.min(3, Math.ceil(visibleStamps.length / cols)));
    const slotW = CONTENT_W / cols;
    const slotH = stampAreaH / Math.max(2, rows);

    visibleStamps.forEach((stamp, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = PAD_X + col * slotW + slotW / 2;
      const cy = stampAreaTop + row * slotH + slotH / 2;
      drawVintageStamp(ctx, stamp, cx, cy, slotW, slotH);
    });

    if (model.stamps.length > 6) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0284C7';
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(
        `+ ${model.stamps.length - 6} ADDITIONAL PASSPORT STAMPS ARCHIVED IN VOYEXA`,
        W / 2,
        gridBottom - 4
      );
      ctx.restore();
    }
  }

  // 4. Footer Security Line
  const footerY = H - 82;
  ctx.fillStyle = 'rgba(11, 31, 59, 0.16)';
  ctx.fillRect(PAD_X, footerY - 34, CONTENT_W, 1.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B1F3B';
  ctx.font = '800 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${model.brand} · ${model.tagline}`, PAD_X, footerY + 2);

  ctx.fillStyle = '#475569';
  ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Digital Keepsake · Generated 100% offline ($0.00)', PAD_X, footerY + 26);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0284C7';
  ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`P<VYX<${model.passportNumber.replace(/-/g, '')}<<<<<<`, PAD_X + CONTENT_W, footerY + 6);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
