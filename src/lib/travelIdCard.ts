import QRCode from 'qrcode';
import { Destination, EmergencyContact, Trip, UserProfile } from '../types/voyexa';
import { computeTravelDnaProfile } from './travelDna';
import { VibeQuizAnswers } from './vibeQuiz';

export const TRAVEL_ID_CANVAS_WIDTH = 1080;
export const TRAVEL_ID_CANVAS_HEIGHT = 600;
export const TRAVEL_ID_NON_EHR_FOOTER = 'Emergency Information - Non-EHR';
export const EMERGENCY_QR_NOTE = 'VOYEXA Non-EHR Emergency ID';
export const EMERGENCY_QR_LABEL = 'Scan for Emergency Contact (Offline)';

/**
 * Strictly privacy-minimized offline QR payload.
 * Contains ONLY Display Name, Emergency Contact Name & Phone, and the Non-EHR note.
 * NEVER includes date of birth, email, handle, address, or clinical/symptom/EHR data.
 */
export interface TravelIdEmergencyQrPayload {
  name: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  note: typeof EMERGENCY_QR_NOTE;
}

/**
 * Strictly privacy-minimized Digital Travel ID model.
 * NEVER includes date of birth, email address, private account credentials, or clinical/EHR records.
 */
export interface TravelIdCardModel {
  brand: 'VOYEXA';
  tagline: 'One World. One Platform.';
  displayName: string;
  avatarUrl: string | null;
  initials: string;
  travelDnaTitle: string;
  travelDnaCode: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  hasEmergencyContact: boolean;
  qrPayload: TravelIdEmergencyQrPayload;
  qrLabel: typeof EMERGENCY_QR_LABEL;
  footerNotice: typeof TRAVEL_ID_NON_EHR_FOOTER;
  filename: string;
}

export interface BuildTravelIdCardInput {
  profile: UserProfile;
  authPhotoUrl?: string | null;
  trips: Trip[];
  destinations: Destination[];
  vibeAnswers: VibeQuizAnswers | null;
  emergencyContacts: EmergencyContact[];
}

function sanitizeSlug(raw: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return clean || 'traveller';
}

function computeInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function buildEmergencyQrPayload(
  source: Pick<
    TravelIdCardModel,
    'displayName' | 'emergencyContactName' | 'emergencyContactPhone'
  >
): TravelIdEmergencyQrPayload {
  return {
    name: source.displayName.trim() || 'VOYEXA Traveller',
    emergencyContactName: source.emergencyContactName.trim() || 'Not configured yet',
    emergencyContactPhone: source.emergencyContactPhone.trim() || 'Not configured yet',
    note: EMERGENCY_QR_NOTE,
  };
}

export function serializeEmergencyQrPayload(
  source: Pick<
    TravelIdCardModel,
    'displayName' | 'emergencyContactName' | 'emergencyContactPhone'
  >
): string {
  return JSON.stringify(buildEmergencyQrPayload(source));
}

/**
 * Generates a 100% client-side offline scannable QR code data URL (PNG) encoding
 * ONLY the Non-EHR emergency JSON payload.
 */
export async function generateEmergencyQrDataUrl(
  source: Pick<
    TravelIdCardModel,
    'displayName' | 'emergencyContactName' | 'emergencyContactPhone'
  >,
  widthPx = 200
): Promise<string> {
  const jsonText = serializeEmergencyQrPayload(source);
  return QRCode.toDataURL(jsonText, {
    width: widthPx,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0B1F3B',
      light: '#FFFFFF',
    },
  });
}

export function buildTravelIdCardModel(input: BuildTravelIdCardInput): TravelIdCardModel {
  const { profile, authPhotoUrl = null, trips, destinations, vibeAnswers, emergencyContacts } =
    input;

  const dna = computeTravelDnaProfile({
    profile,
    trips,
    destinations,
    vibeAnswers,
  });

  const displayName = profile.displayName.trim() || 'VOYEXA Traveller';
  const primaryContact = emergencyContacts[0] ?? null;
  const emergencyContactName = primaryContact?.name?.trim() || 'Not configured yet';
  const emergencyContactPhone =
    primaryContact?.phone?.trim() || 'Add in Health & Safety -> Emergency';

  const qrPayload = buildEmergencyQrPayload({
    displayName,
    emergencyContactName,
    emergencyContactPhone,
  });

  return {
    brand: 'VOYEXA',
    tagline: 'One World. One Platform.',
    displayName,
    avatarUrl: authPhotoUrl && authPhotoUrl.trim().length > 0 ? authPhotoUrl : null,
    initials: computeInitials(displayName),
    travelDnaTitle: dna.title,
    travelDnaCode: dna.archetypeCode,
    emergencyContactName,
    emergencyContactPhone,
    emergencyContactRelation: primaryContact?.relationship?.trim() || 'Offline Contact',
    hasEmergencyContact: Boolean(primaryContact),
    qrPayload,
    qrLabel: EMERGENCY_QR_LABEL,
    footerNotice: TRAVEL_ID_NON_EHR_FOOTER,
    filename: `voyexa-travel-id-${sanitizeSlug(displayName)}.png`,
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
  ctx.lineWidth = 2;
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

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = url;
  });
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trim()}…`;
}

/**
 * Renders a 1080×600 glassmorphic Royal Digital Travel ID Card onto HTML5 Canvas
 * completely offline ($0.00), including the scannable Offline Emergency QR Code.
 * Never draws DOB, email, or medical/EHR data.
 */
export async function renderTravelIdCardCanvasDataUrl(
  model: TravelIdCardModel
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
  canvas.width = TRAVEL_ID_CANVAS_WIDTH;
  canvas.height = TRAVEL_ID_CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize Travel ID canvas context.');
  }

  const W = TRAVEL_ID_CANVAS_WIDTH;
  const H = TRAVEL_ID_CANVAS_HEIGHT;

  // 1. Deep Royal Navy Metallic Backdrop (#061326 -> #0B1F3B -> #12335F)
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#061326');
  bg.addColorStop(0.55, '#0B1F3B');
  bg.addColorStop(1, '#12335F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Electric Cyan atmospheric corner glow
  const glow = ctx.createRadialGradient(W * 0.86, H * 0.18, 16, W * 0.86, H * 0.18, 420);
  glow.addColorStop(0, 'rgba(0, 212, 255, 0.25)');
  glow.addColorStop(0.55, 'rgba(0, 212, 255, 0.06)');
  glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Architectural meridian rings (subtle ID card guilloché)
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.08)';
  ctx.lineWidth = 1.5;
  for (const r of [180, 270, 360]) {
    ctx.beginPath();
    ctx.arc(W - 140, H * 0.45, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Frosted Glass Outer Card Frame
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top Cyan Accent Hairline
  drawRoundedRect(ctx, 64, 28, 220, 5, 2.5);
  ctx.fillStyle = '#00D4FF';
  ctx.fill();

  // 3. Header Bar: VOYEXA Emblem + Digital Travel ID Title
  drawVoyexaCompassEmblem(ctx, 94, 92, 26);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(model.brand, 136, 90);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('DIGITAL TRAVEL ID CARD', 136, 112);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245, 247, 250, 0.72)';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('OFFLINE KEEPSAKE · ZERO TRACKING', W - 64, 96);
  ctx.textAlign = 'left';

  // Horizontal divider under header
  ctx.beginPath();
  ctx.moveTo(64, 140);
  ctx.lineTo(W - 64, 140);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 4. Left Avatar Column (Circular Avatar or Navy/Cyan Monogram)
  const avatarCx = 148;
  const avatarCy = 294;
  const avatarR = 76;

  // Outer glowing cyan ring
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 7, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();

  let drewPhoto = false;
  if (model.avatarUrl) {
    try {
      const img = await loadImageElement(model.avatarUrl);
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
      ctx.clip();
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2;
      const sy = (img.naturalHeight - side) / 2;
      ctx.drawImage(
        img,
        sx,
        sy,
        side,
        side,
        avatarCx - avatarR,
        avatarCy - avatarR,
        avatarR * 2,
        avatarR * 2
      );
      ctx.restore();
      drewPhoto = true;
    } catch {
      drewPhoto = false;
    }
  }

  if (!drewPhoto) {
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
    const avGrad = ctx.createLinearGradient(
      avatarCx - avatarR,
      avatarCy - avatarR,
      avatarCx + avatarR,
      avatarCy + avatarR
    );
    avGrad.addColorStop(0, '#0E2A52');
    avGrad.addColorStop(1, '#18447E');
    ctx.fillStyle = avGrad;
    ctx.fill();

    ctx.fillStyle = '#00D4FF';
    ctx.font = '800 48px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(model.initials, avatarCx, avatarCy + 3);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  // 5. Center Identity & Emergency Contact Column
  const colX = 262;
  const colW = 496;

  // Traveller Name
  ctx.fillStyle = 'rgba(203, 239, 255, 0.78)';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText('TRAVELLER NAME', colX, 188);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 36px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(truncateText(model.displayName, 22), colX, 232);

  // Travel DNA Badge Block
  drawRoundedRect(ctx, colX, 254, colW, 76, 16);
  ctx.fillStyle = 'rgba(0, 212, 255, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText(`TRAVEL DNA BADGE  ·  ${model.travelDnaCode}`, colX + 20, 282);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(truncateText(model.travelDnaTitle, 30), colX + 20, 314);

  // Offline Emergency Contact Glass Block
  drawRoundedRect(ctx, colX, 348, colW, 128, 16);
  ctx.fillStyle = 'rgba(6, 18, 38, 0.64)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('IN CASE OF EMERGENCY (OFFLINE CONTACT)', colX + 20, 378);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 21px "Plus Jakarta Sans", Inter, sans-serif';
  const contactHeadline = model.hasEmergencyContact
    ? `${model.emergencyContactName} (${model.emergencyContactRelation})`
    : model.emergencyContactName;
  ctx.fillText(truncateText(contactHeadline, 34), colX + 20, 414);

  ctx.fillStyle = '#7CE8FF';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(model.emergencyContactPhone, 28), colX + 20, 450);

  // 6. Right Offline Emergency QR Code Column
  const qrPanelX = 782;
  const qrPanelY = 172;
  const qrPanelW = 234;
  const qrPanelH = 304;

  drawRoundedRect(ctx, qrPanelX, qrPanelY, qrPanelW, qrPanelH, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const qrBoxSize = 196;
  const qrBoxX = qrPanelX + (qrPanelW - qrBoxSize) / 2;
  const qrBoxY = qrPanelY + 18;

  // High-contrast crisp white backing for instant offline camera scanning
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  try {
    const qrDataUrl = await generateEmergencyQrDataUrl(model, qrBoxSize - 12);
    const qrImg = await loadImageElement(qrDataUrl);
    ctx.drawImage(qrImg, qrBoxX + 6, qrBoxY + 6, qrBoxSize - 12, qrBoxSize - 12);
  } catch {
    ctx.fillStyle = '#0B1F3B';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('OFFLINE QR', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize / 2);
    ctx.textAlign = 'left';
  }

  // Two-line clear label beneath QR inside the panel
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('SCAN FOR EMERGENCY', qrPanelX + qrPanelW / 2, qrBoxY + qrBoxSize + 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 12px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('Contact (Offline)', qrPanelX + qrPanelW / 2, qrBoxY + qrBoxSize + 52);
  ctx.textAlign = 'left';

  // 7. Footer Bar: "Emergency Information - Non-EHR" + Brand Tagline
  ctx.beginPath();
  ctx.moveTo(64, H - 86);
  ctx.lineTo(W - 64, H - 86);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(203, 239, 255, 0.85)';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(model.footerNotice, 64, H - 54);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245, 247, 250, 0.72)';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText(`${model.brand} · ${model.tagline}`, W - 64, H - 54);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}
