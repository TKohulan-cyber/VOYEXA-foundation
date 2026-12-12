import {
  AppointmentRequest,
  CommunityPost,
  Destination,
  GlobalCitizenImpactSummary,
  GlobalMission,
  JournalEntry,
  SandboxReservation,
  Trip,
  UserProfile,
} from '../types/voyexa';
import { calculateTripCarbonFootprint, ECO_FOOTPRINT_DISCLAIMER } from './ecoFootprint';

export const IMPACT_CERTIFICATE_WIDTH = 1080;
export const IMPACT_CERTIFICATE_HEIGHT = 1350;

export interface ComputeGlobalCitizenImpactInput {
  profile: UserProfile;
  currentUserId?: string | null;
  trips: Trip[];
  destinations: Destination[];
  sandboxReservations: SandboxReservation[];
  appointmentRequests: AppointmentRequest[];
  posts: CommunityPost[];
  journalEntries: JournalEntry[];
  missions: GlobalMission[];
}

function resolveImpactTier(score: number): string {
  if (score >= 800) return 'Royal Global Steward';
  if (score >= 550) return 'Compass Guardian';
  if (score >= 250) return 'Conscious Pathfinder';
  return 'Founding Citizen';
}

/**
 * Pure, 100% client-side Global Citizen Impact calculator strictly aggregating the user's own data.
 * Zero external APIs. Transparent 0-1000 formula:
 * - Local guides / providers supported: up to 250 pts (50 pts each)
 * - Estimated CO2 offset (rail vs flight Eco-Score savings): up to 250 pts (0.25 pts per kg)
 * - $0.00 healthcare requests: up to 200 pts (50 pts each)
 * - Community contributions (own posts + journal entries + own missions): up to 300 pts (30 pts each)
 */
export function computeGlobalCitizenImpact(
  input: ComputeGlobalCitizenImpactInput
): GlobalCitizenImpactSummary {
  const ownerIds = new Set(
    [input.profile.id, input.currentUserId].filter((id): id is string => Boolean(id))
  );

  // 1. Local guides & local tourism partners supported (from Sandbox Reservations)
  const localGuidesSupported = Array.isArray(input.sandboxReservations)
    ? input.sandboxReservations.length
    : 0;

  // 2. Estimated CO2 offset from Eco-Score data across user's trips
  const destMap = new Map(input.destinations.map((d) => [d.id, d]));
  let totalSavingsKg = 0;
  for (const trip of Array.isArray(input.trips) ? input.trips : []) {
    const dest = destMap.get(trip.destinationId);
    if (!dest) continue;
    const estimate = calculateTripCarbonFootprint({
      startingLocation: trip.startingLocation,
      destination: dest,
      travellers: trip.travellers,
      destinations: input.destinations,
    });
    if (estimate.available && typeof estimate.savingsKg === 'number' && estimate.savingsKg > 0) {
      totalSavingsKg += estimate.savingsKg;
    }
  }
  const co2OffsetKg = Math.round(totalSavingsKg);

  // 3. $0.00 Healthcare administrative requests made
  const freeHealthcareRequestsCount = (
    Array.isArray(input.appointmentRequests) ? input.appointmentRequests : []
  ).filter((req) => req && (!req.ownerId || ownerIds.has(req.ownerId))).length;

  // 4. Community contributions (user's own posts + journal entries + user's own missions)
  const ownPostsCount = (Array.isArray(input.posts) ? input.posts : []).filter(
    (p) => p && ownerIds.has(p.authorId)
  ).length;
  const ownJournalsCount = Array.isArray(input.journalEntries) ? input.journalEntries.length : 0;
  const ownMissionsCount = (Array.isArray(input.missions) ? input.missions : []).filter(
    (m) => m && ownerIds.has(m.creatorId)
  ).length;
  const communityContributionsCount = ownPostsCount + ownJournalsCount + ownMissionsCount;

  // Simple, transparent 0-1000 formula
  const guidesPoints = Math.min(250, localGuidesSupported * 50);
  const ecoPoints = Math.min(250, Math.round(co2OffsetKg * 0.25));
  const healthcarePoints = Math.min(200, freeHealthcareRequestsCount * 50);
  const communityPoints = Math.min(300, communityContributionsCount * 30);

  const globalCitizenScore = Math.max(
    0,
    Math.min(1000, guidesPoints + ecoPoints + healthcarePoints + communityPoints)
  );

  return {
    travellerName: input.profile.displayName || 'VOYEXA Traveller',
    travellerHandle: input.profile.username || '@traveller',
    localGuidesSupported,
    co2OffsetKg,
    freeHealthcareRequestsCount,
    communityContributionsCount,
    globalCitizenScore,
    tierLabel: resolveImpactTier(globalCitizenScore),
    breakdown: {
      guidesPoints,
      ecoPoints,
      healthcarePoints,
      communityPoints,
    },
    ecoDisclaimer: ECO_FOOTPRINT_DISCLAIMER,
    generatedAt: new Date().toISOString(),
  };
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => resolve());
    } else {
      resolve();
    }
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function buildImpactCertificateFilename(name: string): string {
  const slug = (name || 'traveller')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `voyexa-global-citizen-certificate-${slug || 'traveller'}.png`;
}

/**
 * Generates a premium 1080x1350 HTML Canvas "Global Citizen Certificate" PNG data URL
 * scheduled across non-blocking requestAnimationFrame passes.
 */
export async function renderImpactCertificateDataUrl(
  impact: GlobalCitizenImpactSummary
): Promise<string> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering is only available in the browser.');
  }

  // Pass 1: Initialize canvas & Royal Navy backdrop
  await nextFrame();
  const canvas = document.createElement('canvas');
  canvas.width = IMPACT_CERTIFICATE_WIDTH;
  canvas.height = IMPACT_CERTIFICATE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context.');
  }

  const bgGrad = ctx.createLinearGradient(0, 0, IMPACT_CERTIFICATE_WIDTH, IMPACT_CERTIFICATE_HEIGHT);
  bgGrad.addColorStop(0, '#071529');
  bgGrad.addColorStop(0.5, '#0B1F3B');
  bgGrad.addColorStop(1, '#0F2E57');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, IMPACT_CERTIFICATE_WIDTH, IMPACT_CERTIFICATE_HEIGHT);

  // Subtle ambient radial cyan glow behind score ring
  const glow = ctx.createRadialGradient(540, 510, 40, 540, 510, 340);
  glow.addColorStop(0, 'rgba(0, 212, 255, 0.22)');
  glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(140, 120, 800, 760);

  // Outer Royal Double Border
  drawRoundedRect(ctx, 44, 44, IMPACT_CERTIFICATE_WIDTH - 88, IMPACT_CERTIFICATE_HEIGHT - 88, 36);
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  drawRoundedRect(ctx, 64, 64, IMPACT_CERTIFICATE_WIDTH - 128, IMPACT_CERTIFICATE_HEIGHT - 128, 28);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Pass 2: Header typography & recipient title
  await nextFrame();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('VOYEXA · ONE WORLD. ONE PLATFORM.', 540, 138);

  ctx.fillStyle = '#F5F7FA';
  ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Global Citizen Certificate', 540, 212);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Awarded for Responsible & Connected Mobility', 540, 256);

  ctx.fillStyle = '#D4AF37';
  ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(impact.travellerName.slice(0, 32), 540, 324);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(`${impact.travellerHandle} · ${impact.tierLabel}`, 540, 360);

  // Pass 3: Impact Meter radial ring & center score
  await nextFrame();
  const cx = 540;
  const cy = 535;
  const radius = 128;

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 22;
  ctx.stroke();

  const ratio = Math.max(0.02, impact.globalCitizenScore / 1000);
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + Math.PI * 2 * ratio;

  const arcGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  arcGrad.addColorStop(0, '#00D4FF');
  arcGrad.addColorStop(1, '#D4AF37');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = '#F5F7FA';
  ctx.font = '800 72px "JetBrains Mono", monospace';
  ctx.fillText(String(impact.globalCitizenScore), cx, cy + 12);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('/ 1000 SCORE', cx, cy + 52);

  // Pass 4: 4 Impact Metric Tiles & Footer
  await nextFrame();
  const metrics = [
    {
      label: 'Local Guides Supported',
      value: String(impact.localGuidesSupported),
      sub: 'Sandbox Partner Requests',
    },
    {
      label: 'Est. CO2 Offset',
      value: `${impact.co2OffsetKg.toLocaleString()} kg`,
      sub: 'Eco-Score Rail vs Flight Est.',
    },
    {
      label: '$0.00 Health Requests',
      value: String(impact.freeHealthcareRequestsCount),
      sub: 'Free Non-EHR Discovery',
    },
    {
      label: 'Community Contributions',
      value: String(impact.communityContributionsCount),
      sub: 'Stories, Journals & Missions',
    },
  ];

  const tileW = 430;
  const tileH = 160;
  const startX = 96;
  const startY = 735;
  const gapX = 28;
  const gapY = 26;

  metrics.forEach((metric, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);

    drawRoundedRect(ctx, x, y, tileW, tileH, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(metric.label, x + 28, y + 46);

    ctx.fillStyle = '#F5F7FA';
    ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.fillText(metric.value, x + 28, y + 102);

    ctx.fillStyle = '#00D4FF';
    ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(metric.sub, x + 28, y + 136);
  });

  // Footer
  ctx.textAlign = 'center';
  const issuedDate = impact.generatedAt.slice(0, 10);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`ISSUED ${issuedDate} · 100% OFFLINE CLIENT RECORD`, 540, 1175);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'Generated locally from your VOYEXA travel history. Eco-Score figures are estimates only.',
    540,
    1216
  );

  return canvas.toDataURL('image/png');
}

export function downloadImpactCertificatePng(dataUrl: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
