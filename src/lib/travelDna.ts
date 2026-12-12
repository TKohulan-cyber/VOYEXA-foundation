import { Destination, DestinationCategory, Trip, UserProfile } from '../types/voyexa';
import { VibeQuizAnswers } from './vibeQuiz';

export interface VisitedRegionStat {
  region: string;
  tripCount: number;
  sampleDestination: string;
}

export interface TravelDnaModel {
  brand: 'VOYEXA';
  tagline: 'One World. One Platform.';
  travellerName: string;
  travellerHandle: string;
  title: string;
  archetypeCode: string;
  description: string;
  vibeSummary: string;
  topRegions: VisitedRegionStat[];
  totalTrips: number;
  uniqueRegionsCount: number;
  uniqueCountriesCount: number;
  traits: string[];
  filename: string;
}

export interface ComputeTravelDnaInput {
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  vibeAnswers: VibeQuizAnswers | null;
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

interface PersonaDefinition {
  title: string;
  archetypeCode: string;
  description: string;
  traits: string[];
}

const PERSONAS: Record<string, PersonaDefinition> = {
  cultural_explorer: {
    title: 'The Cultural Explorer',
    archetypeCode: 'DNA · CULTURA',
    description:
      'Drawn to living heritage, historic quarters, local artisans, and timeless neighbourhood stories across continents.',
    traits: ['Historic Cities', 'Local Heritage', 'Culinary Craft'],
  },
  alpine_wanderer: {
    title: 'The Alpine Wanderer',
    archetypeCode: 'DNA · ALTITUDE',
    description:
      'Finds clarity along misty mountain passes, highland railways, volcanic trails, and wide-open natural horizons.',
    traits: ['Highland Trails', 'Scenic Peaks', 'Wild Landscapes'],
  },
  ocean_nomad: {
    title: 'The Ocean Nomad',
    archetypeCode: 'DNA · PELAGIC',
    description:
      'Follows sunlit coastlines, coral lagoons, cliffside islands, and the unhurried rhythm of maritime journeys.',
    traits: ['Island Horizons', 'Coastal Calm', 'Sunlit Harbours'],
  },
  culinary_connoisseur: {
    title: 'The Culinary Connoisseur',
    archetypeCode: 'DNA · GASTRONOME',
    description:
      'Discovers the world through regional kitchens, vibrant street markets, tea ceremonies, and neighbourhood tables.',
    traits: ['Regional Cuisine', 'Market Culture', 'Curated Dining'],
  },
  horizon_trailblazer: {
    title: 'The Horizon Trailblazer',
    archetypeCode: 'DNA · MERIDIAN',
    description:
      'Crosses borders with curiosity and poise, weaving multi-region expeditions into unforgettable personal chapters.',
    traits: ['Multi-Region', 'Trailblazing', 'Global Range'],
  },
  royal_connoisseur: {
    title: 'The Royal Connoisseur',
    archetypeCode: 'DNA · SOVEREIGN',
    description:
      'Seeks refined stays, architectural icons, bespoke pacing, and serene cultural sanctuaries around the globe.',
    traits: ['Boutique Stays', 'Architectural Icons', 'Refined Pace'],
  },
  serenity_seeker: {
    title: 'The Serenity Seeker',
    archetypeCode: 'DNA · TRANQUIL',
    description:
      'Values restorative landscapes, botanical walks, mindful itineraries, and effortless family-friendly escapes.',
    traits: ['Unhurried Pace', 'Restorative Stays', 'Mindful Travel'],
  },
  global_pathfinder: {
    title: 'The Global Pathfinder',
    archetypeCode: 'DNA · COMPASS',
    description:
      'Balances iconic landmarks with hidden local gems—curating thoughtful journeys tailored to every destination.',
    traits: ['Balanced Pace', 'Hidden Gems', 'Curious Spirit'],
  },
};

/**
 * Pure, deterministic, 100% offline Travel DNA analyzer combining the user's
 * visited/planned regions, Vibe Quiz answers, and profile travel interests.
 */
export function computeTravelDnaProfile(input: ComputeTravelDnaInput): TravelDnaModel {
  const { profile, trips, destinations, vibeAnswers } = input;
  const destById = new Map(destinations.map((d) => [d.id, d]));

  // Aggregate visited/planned regions and countries from user's trip history
  const regionMap = new Map<string, { count: number; sampleDestination: string }>();
  const countrySet = new Set<string>();
  const categoryScore = new Map<DestinationCategory, number>();

  for (const interest of profile.interests ?? []) {
    categoryScore.set(interest, (categoryScore.get(interest) ?? 0) + 2);
  }

  for (const trip of trips) {
    const dest = destById.get(trip.destinationId);
    if (!dest) continue;
    countrySet.add(dest.country);
    const existing = regionMap.get(dest.region);
    if (existing) {
      existing.count += 1;
    } else {
      regionMap.set(dest.region, { count: 1, sampleDestination: dest.name });
    }
    for (const cat of dest.categories) {
      categoryScore.set(cat, (categoryScore.get(cat) ?? 0) + 2);
    }
  }

  const topRegions: VisitedRegionStat[] = Array.from(regionMap.entries())
    .map(([region, meta]) => ({
      region,
      tripCount: meta.count,
      sampleDestination: meta.sampleDestination,
    }))
    .sort((a, b) => {
      if (b.tripCount !== a.tripCount) return b.tripCount - a.tripCount;
      return a.region.localeCompare(b.region);
    })
    .slice(0, 3);

  // Determine Royal Travel DNA Persona from Vibe Quiz answers + Travel History
  let persona: PersonaDefinition;

  if (vibeAnswers) {
    if (vibeAnswers.landscape === 'mountains' && vibeAnswers.style === 'adventure') {
      persona = PERSONAS.alpine_wanderer;
    } else if (vibeAnswers.landscape === 'beaches' && vibeAnswers.style === 'relaxed') {
      persona = PERSONAS.ocean_nomad;
    } else if (vibeAnswers.landscape === 'beaches' && vibeAnswers.style === 'adventure') {
      persona = PERSONAS.ocean_nomad;
    } else if (vibeAnswers.landscape === 'cities' && vibeAnswers.budget === 'luxury') {
      persona = PERSONAS.royal_connoisseur;
    } else if (vibeAnswers.landscape === 'cities' || vibeAnswers.style === 'culture') {
      persona = PERSONAS.cultural_explorer;
    } else if (vibeAnswers.landscape === 'mountains') {
      persona = PERSONAS.alpine_wanderer;
    } else if (vibeAnswers.style === 'relaxed') {
      persona = PERSONAS.serenity_seeker;
    } else {
      persona = PERSONAS.horizon_trailblazer;
    }
  } else {
    // Derive persona directly from trip history & profile interests
    const mountainScore =
      (categoryScore.get('Mountains & Nature') ?? 0) + (categoryScore.get('Adventure') ?? 0);
    const oceanScore = categoryScore.get('Beaches & Islands') ?? 0;
    const cultureScore = categoryScore.get('History & Culture') ?? 0;
    const foodScore = categoryScore.get('Food') ?? 0;
    const familyScore = categoryScore.get('Family') ?? 0;

    if (regionMap.size >= 3 && mountainScore >= cultureScore) {
      persona = PERSONAS.horizon_trailblazer;
    } else if (oceanScore > cultureScore && oceanScore >= mountainScore && oceanScore > 0) {
      persona = PERSONAS.ocean_nomad;
    } else if (mountainScore > cultureScore && mountainScore > oceanScore && mountainScore > 0) {
      persona = PERSONAS.alpine_wanderer;
    } else if (foodScore > cultureScore && foodScore >= 3) {
      persona = PERSONAS.culinary_connoisseur;
    } else if (cultureScore > 0) {
      persona = PERSONAS.cultural_explorer;
    } else if (familyScore > 0) {
      persona = PERSONAS.serenity_seeker;
    } else {
      persona = PERSONAS.global_pathfinder;
    }
  }

  const vibeSummary = vibeAnswers
    ? `${
        vibeAnswers.landscape === 'mountains'
          ? 'Mountains & Highlands'
          : vibeAnswers.landscape === 'beaches'
          ? 'Beaches & Coastlines'
          : 'Historic Cities'
      } · ${
        vibeAnswers.style === 'culture'
          ? 'Culture & Food'
          : vibeAnswers.style === 'adventure'
          ? 'Adventure & Trails'
          : 'Relaxed Pace'
      } · ${
        vibeAnswers.budget === 'luxury'
          ? 'Boutique & Luxury'
          : vibeAnswers.budget === 'moderate'
          ? 'Balanced Moderate'
          : 'Smart Value'
      }`
    : profile.interests.length > 0
    ? profile.interests.slice(0, 3).join(' · ')
    : 'Personalized from your VOYEXA journeys & Vibe Quiz';

  const cleanName = profile.displayName.trim() || 'VOYEXA Traveller';
  const cleanHandle = profile.username.trim() || '@traveller';

  return {
    brand: 'VOYEXA',
    tagline: 'One World. One Platform.',
    travellerName: cleanName,
    travellerHandle: cleanHandle,
    title: persona.title,
    archetypeCode: persona.archetypeCode,
    description: persona.description,
    vibeSummary,
    topRegions,
    totalTrips: trips.length,
    uniqueRegionsCount: regionMap.size,
    uniqueCountriesCount: countrySet.size,
    traits: persona.traits,
    filename: `voyexa-travel-dna-${sanitizeSlug(cleanName)}.png`,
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

function wrapLines(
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
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        let rest = [current, ...words.slice(i + 1)].join(' ');
        while (rest.length > 3 && ctx.measureText(`${rest}…`).width > maxWidth) {
          rest = rest.slice(0, -1).trimEnd();
        }
        lines.push(rest.length < [current, ...words.slice(i + 1)].join(' ').length ? `${rest}…` : rest);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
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
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.65)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.68, 0, Math.PI * 2);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.35)';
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
  ctx.arc(0, 0, radius * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = '#0B1F3B';
  ctx.fill();
  ctx.restore();
}

export const TRAVEL_DNA_CANVAS_SIZE = 1080;

/**
 * Renders a 1080×1080 Royal Glassmorphic Travel DNA Profile Card PNG 100% offline via HTML5 Canvas.
 */
export async function renderTravelDnaCanvasDataUrl(model: TravelDnaModel): Promise<string> {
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

  const SIZE = TRAVEL_DNA_CANVAS_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context.');
  }

  // 1. Deep Royal Navy-to-Midnight-Navy Backdrop
  const bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  bg.addColorStop(0, '#0B1F3B');
  bg.addColorStop(0.5, '#0F2A52');
  bg.addColorStop(1, '#061326');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // 2. Ambient Cyan Light Orbs & Celestial Meridian Rings
  const orbTop = ctx.createRadialGradient(SIZE - 140, 150, 20, SIZE - 140, 150, 440);
  orbTop.addColorStop(0, 'rgba(0, 212, 255, 0.26)');
  orbTop.addColorStop(1, 'rgba(0, 212, 255, 0)');
  ctx.fillStyle = orbTop;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const orbBottom = ctx.createRadialGradient(160, SIZE - 140, 15, 160, SIZE - 140, 420);
  orbBottom.addColorStop(0, 'rgba(0, 212, 255, 0.16)');
  orbBottom.addColorStop(1, 'rgba(0, 212, 255, 0)');
  ctx.fillStyle = orbBottom;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.06)';
  ctx.lineWidth = 1.5;
  for (const r of [240, 360, 480]) {
    ctx.beginPath();
    ctx.arc(SIZE - 90, 190, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Frosted Glassmorphic Outer Card Container
  const PAD = 56;
  const CARD_W = SIZE - PAD * 2;
  const CARD_H = SIZE - PAD * 2;

  ctx.save();
  drawRoundedRect(ctx, PAD, PAD, CARD_W, CARD_H, 40);
  const glassGrad = ctx.createLinearGradient(PAD, PAD, PAD + CARD_W, PAD + CARD_H);
  glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.085)');
  glassGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.045)');
  glassGrad.addColorStop(1, 'rgba(0, 212, 255, 0.06)');
  ctx.fillStyle = glassGrad;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.18)';
  ctx.stroke();
  ctx.restore();

  const IX = PAD + 56;
  const IW = CARD_W - 112;

  // 4. Header: VOYEXA Emblem + Brand + Archetype Code
  drawVoyexaEmblem(ctx, IX + 32, PAD + 88, 32);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F5F7FA';
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.brand, IX + 82, PAD + 86);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TRAVEL DNA PROFILE', IX + 82, PAD + 110);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(model.archetypeCode, IX + IW, PAD + 86);
  ctx.fillStyle = 'rgba(245, 247, 250, 0.65)';
  ctx.font = '500 15px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    `${model.totalTrips} ${model.totalTrips === 1 ? 'Trip' : 'Trips'} · ${model.uniqueCountriesCount} ${
      model.uniqueCountriesCount === 1 ? 'Country' : 'Countries'
    }`,
    IX + IW,
    PAD + 110
  );
  ctx.restore();

  // Hairline rule
  ctx.fillStyle = 'rgba(245, 247, 250, 0.14)';
  ctx.fillRect(IX, PAD + 144, IW, 1.5);

  // 5. Traveller Identity + Royal Travel DNA Title
  let y = PAD + 206;
  ctx.fillStyle = 'rgba(245, 247, 250, 0.72)';
  ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${model.travellerName}  ·  ${model.travellerHandle}`, IX, y);

  y += 74;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 64px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapLines(ctx, model.title, IW, 2);
  for (const line of titleLines) {
    ctx.fillText(line, IX, y);
    y += 72;
  }

  // Cyan signature underline bar
  ctx.fillStyle = '#00D4FF';
  drawRoundedRect(ctx, IX, y - 44, 112, 5, 3);
  ctx.fill();

  y += 4;
  ctx.fillStyle = 'rgba(245, 247, 250, 0.84)';
  ctx.font = '400 23px "DM Sans", system-ui, sans-serif';
  const descLines = wrapLines(ctx, model.description, IW, 3);
  for (const line of descLines) {
    ctx.fillText(line, IX, y);
    y += 34;
  }

  y += 14;
  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 17px "JetBrains Mono", ui-monospace, monospace';
  const vibeLines = wrapLines(ctx, model.vibeSummary, IW, 1);
  ctx.fillText(vibeLines[0] ?? model.vibeSummary, IX, y);

  // 6. Glassmorphic "TOP 3 VISITED REGIONS" Sub-Panel
  const panelTop = Math.max(540, y + 36);
  const panelBottom = SIZE - PAD - 128;
  const panelH = Math.max(250, panelBottom - panelTop);

  ctx.save();
  drawRoundedRect(ctx, IX, panelTop, IW, panelH, 26);
  ctx.fillStyle = 'rgba(8, 22, 43, 0.56)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.28)';
  ctx.stroke();
  ctx.restore();

  const pX = IX + 36;
  const pW = IW - 72;
  let rY = panelTop + 48;

  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TOP VISITED REGIONS', pX, rY);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245, 247, 250, 0.58)';
  ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    `${model.uniqueRegionsCount} ${model.uniqueRegionsCount === 1 ? 'REGION' : 'REGIONS'} LOGGED`,
    pX + pW,
    rY
  );
  ctx.restore();

  rY += 22;
  ctx.fillStyle = 'rgba(245, 247, 250, 0.12)';
  ctx.fillRect(pX, rY, pW, 1.5);
  rY += 44;

  if (model.topRegions.length === 0) {
    ctx.fillStyle = '#F5F7FA';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('First Horizon Awaits', pX, rY + 12);

    ctx.fillStyle = 'rgba(245, 247, 250, 0.68)';
    ctx.font = '400 19px "DM Sans", system-ui, sans-serif';
    const emptyLines = wrapLines(
      ctx,
      'Create your first trip in VOYEXA My Trips to chart your top visited regions across the globe.',
      pW,
      2
    );
    emptyLines.forEach((line, idx) => {
      ctx.fillText(line, pX, rY + 52 + idx * 30);
    });
  } else {
    const rowStep = Math.min(68, Math.floor((panelBottom - 26 - rY) / Math.max(1, model.topRegions.length)));
    model.topRegions.forEach((item, idx) => {
      const rowY = rY + idx * rowStep;

      // Rank index
      ctx.fillStyle = '#00D4FF';
      ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`0${idx + 1}`, pX, rowY + 6);

      // Region Name
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 25px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(item.region, pX + 54, rowY + 6);

      // Right-aligned trip count + sample destination
      ctx.save();
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(245, 247, 250, 0.78)';
      ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(
        `${item.sampleDestination} · ${item.tripCount} ${item.tripCount === 1 ? 'trip' : 'trips'}`,
        pX + pW,
        rowY + 6
      );
      ctx.restore();

      if (idx < model.topRegions.length - 1) {
        ctx.fillStyle = 'rgba(245, 247, 250, 0.08)';
        ctx.fillRect(pX, rowY + 26, pW, 1);
      }
    });
  }

  // 7. Footer Signature
  const footerY = SIZE - PAD - 56;
  ctx.fillStyle = 'rgba(245, 247, 250, 0.14)';
  ctx.fillRect(IX, footerY - 38, IW, 1.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.tagline, IX, footerY + 2);

  ctx.fillStyle = 'rgba(245, 247, 250, 0.6)';
  ctx.font = '400 15px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Endless Possibilities · Crafted 100% offline in VOYEXA', IX, footerY + 28);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00D4FF';
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VOYEXA', IX + IW, footerY + 2);
  ctx.fillStyle = 'rgba(245, 247, 250, 0.55)';
  ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('1080 × 1080 EDITION', IX + IW, footerY + 28);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function downloadCanvasImage(dataUrl: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
