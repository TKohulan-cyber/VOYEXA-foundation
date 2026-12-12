import { TravelAchievement } from './achievements';
import { getTripDurationDays } from './storage';
import { computeTravelDnaProfile, downloadCanvasImage, TravelDnaModel } from './travelDna';
import { VibeQuizAnswers } from './vibeQuiz';
import { Destination, Trip, UserProfile } from '../types/voyexa';

export const WRAPPED_CANVAS_WIDTH = 1080;
export const WRAPPED_CANVAS_HEIGHT = 1920;

export interface RegionBreakdownItem {
  region: string;
  count: number;
  percent: number;
}

export interface TopBadgeSummary {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  progressLabel: string;
  earnedCount: number;
  totalBadges: number;
}

export interface TopDestinationSummary {
  destinationId: string;
  name: string;
  country: string;
  region: string;
  visitCount: number;
  totalDays: number;
  highestBudget: number;
  currency: string;
  reasonLabel: string;
}

export interface TripWrappedModel {
  yearLabel: string;
  displayName: string;
  username: string;
  totalTrips: number;
  totalDays: number;
  uniqueDestinationsCount: number;
  uniqueCountriesCount: number;
  topRegion: string;
  topRegionPercent: number;
  topRegionHeadline: string;
  regionBreakdown: RegionBreakdownItem[];
  dna: TravelDnaModel;
  dnaHeadline: string;
  topBadge: TopBadgeSummary;
  topDestination: TopDestinationSummary;
  filename: string;
}

const BADGE_PRESTIGE_ORDER: string[] = [
  'globetrotter',
  'planner-pro',
  'storyteller',
  'social-butterfly',
  'explorer',
  'first-steps',
];

function formatDnaHeadline(archetype: string): string {
  const cleaned = archetype.replace(/^The\s+/i, '').trim() || 'Global Explorer';
  const article = /^[aeiou]/i.test(cleaned) ? 'an' : 'a';
  return `You are ${article} ${cleaned}`;
}

function inferYearLabel(trips: Trip[]): string {
  const yearCounts = new Map<string, number>();
  for (const trip of trips) {
    const match = /^\d{4}/.exec(trip.departureDate ?? '');
    if (match) {
      const yr = match[0];
      yearCounts.set(yr, (yearCounts.get(yr) ?? 0) + 1);
    }
  }
  if (yearCounts.size === 0) {
    return String(new Date().getFullYear());
  }
  return [...yearCounts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0].localeCompare(a[0]);
  })[0][0];
}

export function computeTripWrappedModel(params: {
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  achievements: TravelAchievement[];
  vibeAnswers?: VibeQuizAnswers | null;
}): TripWrappedModel {
  const { profile, trips, destinations, achievements, vibeAnswers = null } = params;
  const destMap = new Map(destinations.map((d) => [d.id, d]));

  const totalTrips = trips.length;
  const totalDays = trips.reduce(
    (sum, trip) => sum + Math.max(1, getTripDurationDays(trip.departureDate, trip.returnDate)),
    0
  );

  const uniqueDestinations = new Set<string>();
  const uniqueCountries = new Set<string>();
  const regionCounts = new Map<string, number>();

  interface DestAggregate {
    destinationId: string;
    name: string;
    country: string;
    region: string;
    visitCount: number;
    totalDays: number;
    highestBudget: number;
    currency: string;
  }

  const destAggregates = new Map<string, DestAggregate>();

  for (const trip of trips) {
    const dest = destMap.get(trip.destinationId);
    const region = dest?.region ?? 'Global';
    const name = dest?.name ?? trip.name ?? 'Custom Destination';
    const country = dest?.country ?? 'International';
    const days = Math.max(1, getTripDurationDays(trip.departureDate, trip.returnDate));
    const budget = Number.isFinite(trip.budgetLimit) ? Math.max(0, trip.budgetLimit) : 0;

    uniqueDestinations.add(trip.destinationId || name);
    uniqueCountries.add(country);
    regionCounts.set(region, (regionCounts.get(region) ?? 0) + 1);

    const existing = destAggregates.get(trip.destinationId);
    if (existing) {
      existing.visitCount += 1;
      existing.totalDays += days;
      if (budget > existing.highestBudget) {
        existing.highestBudget = budget;
        existing.currency = trip.currency || existing.currency;
      }
    } else {
      destAggregates.set(trip.destinationId, {
        destinationId: trip.destinationId,
        name,
        country,
        region,
        visitCount: 1,
        totalDays: days,
        highestBudget: budget,
        currency: trip.currency || 'USD',
      });
    }
  }

  const regionBreakdown: RegionBreakdownItem[] = [...regionCounts.entries()]
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    })
    .map(([region, count]) => ({
      region,
      count,
      percent: totalTrips > 0 ? Math.round((count / totalTrips) * 100) : 0,
    }));

  const primaryRegion = regionBreakdown[0] ?? {
    region: 'Global',
    count: 0,
    percent: 0,
  };
  const topRegionHeadline =
    totalTrips > 0
      ? `You explored ${primaryRegion.percent}% ${primaryRegion.region}`
      : 'Your map awaits its first stamp';

  const dna = computeTravelDnaProfile({
    profile: {
      ...profile,
      interests: Array.isArray(profile.interests) ? profile.interests : [],
    },
    trips,
    destinations,
    vibeAnswers,
  });
  const dnaHeadline = formatDnaHeadline(dna.title);

  const earnedBadges = achievements.filter((a) => a.earned);
  let chosenBadge: TravelAchievement | null = null;
  if (earnedBadges.length > 0) {
    for (const id of BADGE_PRESTIGE_ORDER) {
      const found = earnedBadges.find((a) => a.id === id);
      if (found) {
        chosenBadge = found;
        break;
      }
    }
    if (!chosenBadge) {
      chosenBadge = earnedBadges[0];
    }
  } else if (achievements.length > 0) {
    // Honest next milestone when no badge is earned yet
    chosenBadge = [...achievements].sort((a, b) => {
      const ratioA = a.target > 0 ? a.current / a.target : 0;
      const ratioB = b.target > 0 ? b.current / b.target : 0;
      return ratioB - ratioA;
    })[0];
  }

  const topBadge: TopBadgeSummary = chosenBadge
    ? {
        id: chosenBadge.id,
        title: chosenBadge.title,
        description: chosenBadge.description,
        earned: chosenBadge.earned,
        progressLabel: chosenBadge.progressLabel,
        earnedCount: earnedBadges.length,
        totalBadges: achievements.length,
      }
    : {
        id: 'first-steps',
        title: 'First Steps',
        description: 'Plan your first trip to unlock your initial VOYEXA achievement.',
        earned: false,
        progressLabel: `${totalTrips}/1 trip`,
        earnedCount: 0,
        totalBadges: 6,
      };

  const sortedDests = [...destAggregates.values()].sort((a, b) => {
    if (b.visitCount !== a.visitCount) return b.visitCount - a.visitCount;
    if (b.highestBudget !== a.highestBudget) return b.highestBudget - a.highestBudget;
    if (b.totalDays !== a.totalDays) return b.totalDays - a.totalDays;
    return a.name.localeCompare(b.name);
  });

  const bestDest = sortedDests[0];
  const topDestination: TopDestinationSummary = bestDest
    ? {
        ...bestDest,
        reasonLabel:
          bestDest.visitCount > 1
            ? `Most visited · ${bestDest.visitCount} trips`
            : bestDest.highestBudget > 0
              ? `Highest budget · ${bestDest.currency} ${bestDest.highestBudget.toLocaleString()}`
              : `${bestDest.totalDays} planned day${bestDest.totalDays === 1 ? '' : 's'}`,
      }
    : {
        destinationId: 'kyoto',
        name: 'Uncharted Horizon',
        country: 'Global',
        region: 'Global',
        visitCount: 0,
        totalDays: 0,
        highestBudget: 0,
        currency: 'USD',
        reasonLabel: 'Add your first trip to crown a top destination',
      };

  const yearLabel = inferYearLabel(trips);
  const safeUserSlug =
    profile.username
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'traveller';

  return {
    yearLabel,
    displayName: profile.displayName || 'VOYEXA Traveller',
    username: profile.username || '@voyexa',
    totalTrips,
    totalDays,
    uniqueDestinationsCount: uniqueDestinations.size,
    uniqueCountriesCount: uniqueCountries.size,
    topRegion: primaryRegion.region,
    topRegionPercent: primaryRegion.percent,
    topRegionHeadline,
    regionBreakdown: regionBreakdown.slice(0, 4),
    dna,
    dnaHeadline,
    topBadge,
    topDestination,
    filename: `voyexa-trip-wrapped-${yearLabel}-${safeUserSlug}.png`,
  };
}

function scheduleAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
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
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1).trimEnd();
        }
        lines.push(trimmed === rest ? trimmed : `${trimmed}...`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function drawVoyexaEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0, 212, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // North cyan compass diamond
  ctx.fillStyle = '#00D4FF';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.68);
  ctx.lineTo(cx + radius * 0.22, cy);
  ctx.lineTo(cx, cy + radius * 0.14);
  ctx.lineTo(cx - radius * 0.22, cy);
  ctx.closePath();
  ctx.fill();

  // South crisp white tail
  ctx.fillStyle = '#F5F7FA';
  ctx.beginPath();
  ctx.moveTo(cx, cy + radius * 0.68);
  ctx.lineTo(cx + radius * 0.16, cy);
  ctx.lineTo(cx, cy - radius * 0.1);
  ctx.lineTo(cx - radius * 0.16, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Generates a 100% offline 1080x1920 Royal Navy & Electric Cyan "Trip Wrapped"
 * social share poster using HTML Canvas scheduled via requestAnimationFrame.
 */
export async function renderTripWrappedCanvasDataUrl(
  model: TripWrappedModel
): Promise<string> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering requires a browser document.');
  }

  if (document.fonts && 'ready' in document.fonts) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // Proceed with fallback system fonts
    }
  }

  // Yield a frame so UI state updates smoothly before heavy 1080x1920 painting
  await scheduleAnimationFrame();

  const canvas = document.createElement('canvas');
  canvas.width = WRAPPED_CANVAS_WIDTH;
  canvas.height = WRAPPED_CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context for Trip Wrapped.');
  }

  const W = WRAPPED_CANVAS_WIDTH;
  const H = WRAPPED_CANVAS_HEIGHT;

  // 1. Royal Navy atmospheric background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#071426');
  bg.addColorStop(0.5, '#0B1F3B');
  bg.addColorStop(1, '#0F2E57');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle Electric Cyan radial glows
  const topGlow = ctx.createRadialGradient(W * 0.85, H * 0.12, 20, W * 0.85, H * 0.12, 540);
  topGlow.addColorStop(0, 'rgba(0, 212, 255, 0.24)');
  topGlow.addColorStop(1, 'rgba(0, 212, 255, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  const bottomGlow = ctx.createRadialGradient(W * 0.15, H * 0.84, 20, W * 0.15, H * 0.84, 520);
  bottomGlow.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
  bottomGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, W, H);

  // Outer Royal frame border
  drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 44);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Top Brand Header
  drawVoyexaEmblem(ctx, 132, 134, 38);
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(`VOYEXA · TRIP WRAPPED ${model.yearLabel}`, 194, 124);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 24px "Inter", sans-serif';
  ctx.fillText(`${model.displayName}  ·  ${model.username}`, 194, 160);

  // Main Display Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 76px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText('Your Travel Year', 88, 294);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 30px "Inter", sans-serif';
  ctx.fillText(
    `${model.uniqueDestinationsCount} destination${model.uniqueDestinationsCount === 1 ? '' : 's'} across ${model.uniqueCountriesCount} countr${model.uniqueCountriesCount === 1 ? 'y' : 'ies'}`,
    88,
    346
  );

  // 3. Card 1: Total Trips & Total Days (2-column glass stats)
  const cardX = 84;
  const cardW = W - 168;

  const drawGlassCard = (x: number, y: number, w: number, h: number, accent = false) => {
    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 32);
    ctx.fillStyle = accent ? 'rgba(0, 212, 255, 0.12)' : 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = accent ? 'rgba(0, 212, 255, 0.42)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };

  const halfW = (cardW - 28) / 2;
  drawGlassCard(cardX, 398, halfW, 224, true);
  drawGlassCard(cardX + halfW + 28, 398, halfW, 224, false);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('TOTAL TRIPS', cardX + 36, 452);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 96px "JetBrains Mono", monospace';
  ctx.fillText(String(model.totalTrips), cardX + 36, 566);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('TOTAL DAYS', cardX + halfW + 64, 452);
  ctx.fillStyle = '#00D4FF';
  ctx.font = '800 96px "JetBrains Mono", monospace';
  ctx.fillText(String(model.totalDays), cardX + halfW + 64, 566);

  // 4. Card 2: Top Region
  drawGlassCard(cardX, 656, cardW, 240, false);
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('02 · TOP REGION', cardX + 38, 708);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Plus Jakarta Sans", "Inter", sans-serif';
  const regionLines = wrapCanvasText(ctx, model.topRegionHeadline, cardW - 76, 2);
  regionLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + 38, 768 + idx * 54);
  });

  // Progress bar for Top Region
  const barY = 852;
  const barW = cardW - 76;
  drawRoundedRect(ctx, cardX + 38, barY, barW, 18, 9);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  const fillW = Math.max(24, Math.round((barW * Math.min(100, model.topRegionPercent)) / 100));
  drawRoundedRect(ctx, cardX + 38, barY, fillW, 18, 9);
  ctx.fillStyle = '#00D4FF';
  ctx.fill();

  // 5. Card 3: Travel DNA
  drawGlassCard(cardX, 928, cardW, 244, false);
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`03 · TRAVEL DNA · ${model.dna.archetypeCode}`, cardX + 38, 980);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Plus Jakarta Sans", "Inter", sans-serif';
  const dnaLines = wrapCanvasText(ctx, model.dnaHeadline, cardW - 76, 2);
  dnaLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + 38, 1038 + idx * 52);
  });

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 25px "Inter", sans-serif';
  const traitSummary = model.dna.traits.slice(0, 3).join('  ·  ');
  ctx.fillText(traitSummary, cardX + 38, 1138);

  // 6. Card 4: Top Badge
  drawGlassCard(cardX, 1204, cardW, 214, false);
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(
    model.topBadge.earned
      ? `04 · TOP BADGE (${model.topBadge.earnedCount}/${model.topBadge.totalBadges} EARNED)`
      : '04 · NEXT BADGE MILESTONE',
    cardX + 38,
    1256
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText(model.topBadge.title, cardX + 38, 1316);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 24px "Inter", sans-serif';
  const badgeDescLines = wrapCanvasText(ctx, model.topBadge.description, cardW - 76, 2);
  badgeDescLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + 38, 1362 + idx * 32);
  });

  // 7. Card 5: Your Top Destination
  drawGlassCard(cardX, 1450, cardW, 248, true);
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('05 · YOUR TOP DESTINATION', cardX + 38, 1502);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText(model.topDestination.name, cardX + 38, 1572);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 28px "Inter", sans-serif';
  ctx.fillText(
    `${model.topDestination.country}  ·  ${model.topDestination.region}`,
    cardX + 38,
    1620
  );

  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(model.topDestination.reasonLabel, cardX + 38, 1666);

  // 8. Brand Footer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 1756);
  ctx.lineTo(W - 84, 1756);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText('VOYEXA', 88, 1812);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 24px "Inter", sans-serif';
  ctx.fillText('One World. One Platform. Endless Possibilities.', 88, 1848);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('OFFLINE WRAPPED', W - 88, 1812);
  ctx.fillStyle = '#64748B';
  ctx.fillText('1080×1920', W - 88, 1846);
  ctx.textAlign = 'left';

  // Yield before PNG encoding to keep frame rate silky smooth
  await scheduleAnimationFrame();

  return canvas.toDataURL('image/png');
}

export async function generateAndDownloadTripWrapped(
  model: TripWrappedModel
): Promise<string> {
  const dataUrl = await renderTripWrappedCanvasDataUrl(model);
  downloadCanvasImage(dataUrl, model.filename);
  return dataUrl;
}
