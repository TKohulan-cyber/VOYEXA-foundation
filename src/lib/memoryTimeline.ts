import { Destination, JournalEntry, Trip } from '../types/voyexa';
import { getTripDurationDays } from './storage';

export const TIMELINE_POSTER_WIDTH = 1080;
export const TIMELINE_POSTER_HEIGHT = 4000;

export interface MemoryTimelineItem {
  tripId: string;
  tripName: string;
  destinationId: string;
  destinationName: string;
  country: string;
  region: string;
  departureDate: string;
  returnDate: string;
  monthYearLabel: string;
  durationDays: number;
  journalCount: number;
  photoCount: number;
  memoryCount: number;
  summaryLine: string;
  latestSnippet: string;
  latestEntryTitle: string | null;
  thumbnailPhoto: string | null;
  fallbackEmoji: string;
  isCompleted: boolean;
}

export interface TravelMemoryTimelineModel {
  travellerName: string;
  travellerHandle: string;
  completedItems: MemoryTimelineItem[];
  allItems: MemoryTimelineItem[];
  totalTrips: number;
  totalCompletedTrips: number;
  totalMemories: number;
  totalPhotos: number;
  totalDays: number;
}

const DESTINATION_EMOJI_MAP: Record<string, string> = {
  kyoto: '⛩️',
  ella: '🚂',
  bali: '🌴',
  maldives: '🏝️',
  'swiss-alps': '🏔️',
  santorini: '🏛️',
  marrakech: '🕌',
  'cape-town': '🌊',
  'machu-picchu': '🦙',
  lisbon: '🚋',
  reykjavik: '🌌',
  queenstown: '⛰️',
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthYearLabel(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(isoDate || '');
  if (!match) return 'Travel Chapter';
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const monthName = MONTH_NAMES[monthIdx] ?? 'Journey';
  return `${monthName} ${year}`;
}

export function formatTimelineSummaryLine(params: {
  monthYearLabel: string;
  destinationName: string;
  country: string;
  durationDays: number;
  memoryCount: number;
}): string {
  const dayWord = params.durationDays === 1 ? 'day' : 'days';
  const memWord = params.memoryCount === 1 ? 'memory' : 'memories';
  return `${params.monthYearLabel}: ${params.destinationName}, ${params.country} — ${params.durationDays} ${dayWord} — ${params.memoryCount} ${memWord}`;
}

/**
 * Aggregates ONLY the current user's own trips, journal entries, and EXIF-stripped photos
 * into a newest-first vertical Memory Timeline model. Never fabricates data or reads other users' records.
 */
export function buildTravelMemoryTimeline(params: {
  trips: Trip[];
  journalEntries: JournalEntry[];
  destinations: Destination[];
  travellerName: string;
  travellerHandle: string;
  currentUserId?: string | null;
  referenceDateIso?: string;
}): TravelMemoryTimelineModel {
  const {
    trips,
    journalEntries,
    destinations,
    travellerName,
    travellerHandle,
    currentUserId = null,
    referenceDateIso = new Date().toISOString().slice(0, 10),
  } = params;

  const destById = new Map(destinations.map((d) => [d.id, d]));

  // Strictly scope trips to the signed-in user (or local owner when signed out)
  const ownedTrips = (Array.isArray(trips) ? trips : []).filter((trip) => {
    if (!trip || !trip.id) return false;
    if (!currentUserId) return true;
    if (!trip.ownerId) return true;
    if (trip.ownerId === currentUserId) return true;
    if (Array.isArray(trip.memberUids) && trip.memberUids.includes(currentUserId)) return true;
    return false;
  });

  // Strictly scope journal entries to the signed-in user
  const ownedEntries = (Array.isArray(journalEntries) ? journalEntries : []).filter((entry) => {
    if (!entry || !entry.tripId) return false;
    if (!currentUserId) return true;
    if (!entry.ownerId) return true;
    return entry.ownerId === currentUserId;
  });

  const entriesByTripId = new Map<string, JournalEntry[]>();
  for (const entry of ownedEntries) {
    const bucket = entriesByTripId.get(entry.tripId) ?? [];
    bucket.push(entry);
    entriesByTripId.set(entry.tripId, bucket);
  }

  let totalMemories = 0;
  let totalPhotos = 0;
  let totalDays = 0;

  const allItems: MemoryTimelineItem[] = ownedTrips
    .map((trip) => {
      const dest = destById.get(trip.destinationId);
      const destinationName = dest?.name ?? trip.destinationId;
      const country = dest?.country ?? 'International';
      const region = dest?.region ?? 'Global';
      const durationDays = getTripDurationDays(trip.departureDate, trip.returnDate);
      const monthYearLabel = formatMonthYearLabel(trip.departureDate || trip.returnDate);
      const isCompleted = Boolean(trip.returnDate && trip.returnDate < referenceDateIso);

      const tripEntries = (entriesByTripId.get(trip.id) ?? []).slice().sort((a, b) => {
        if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
        return b.createdAt.localeCompare(a.createdAt);
      });

      let photoCount = 0;
      let thumbnailPhoto: string | null = null;
      for (const entry of tripEntries) {
        const inlinePhotos = Array.isArray(entry.photos)
          ? entry.photos.filter((src) => typeof src === 'string' && src.startsWith('data:image/'))
          : [];
        photoCount += Math.max(inlinePhotos.length, entry.photoCount || 0);
        if (!thumbnailPhoto && inlinePhotos.length > 0) {
          thumbnailPhoto = inlinePhotos[0];
        }
      }

      const journalCount = tripEntries.length;
      const memoryCount = journalCount + photoCount;

      const latest = tripEntries[0] ?? null;
      let latestSnippet = trip.notes?.trim()
        ? trip.notes.trim().slice(0, 150)
        : 'No journal entries written for this trip yet — add memories in My Trips → Travel Journal.';
      let latestEntryTitle: string | null = null;

      if (latest) {
        if (latest.isResearchNote && latest.isLockedResearchNote) {
          latestEntryTitle = 'Encrypted Research Note';
          latestSnippet =
            'AES-GCM-256 encrypted field note — unlock locally in Travel Journal to view.';
        } else {
          latestEntryTitle = latest.title;
          const cleanBody = latest.body.trim().replace(/\s+/g, ' ');
          latestSnippet =
            cleanBody.length > 150 ? `${cleanBody.slice(0, 147)}...` : cleanBody;
        }
      }

      totalMemories += memoryCount;
      totalPhotos += photoCount;
      totalDays += durationDays;

      return {
        tripId: trip.id,
        tripName: trip.name,
        destinationId: trip.destinationId,
        destinationName,
        country,
        region,
        departureDate: trip.departureDate,
        returnDate: trip.returnDate,
        monthYearLabel,
        durationDays,
        journalCount,
        photoCount,
        memoryCount,
        summaryLine: formatTimelineSummaryLine({
          monthYearLabel,
          destinationName,
          country,
          durationDays,
          memoryCount,
        }),
        latestSnippet,
        latestEntryTitle,
        thumbnailPhoto,
        fallbackEmoji: DESTINATION_EMOJI_MAP[trip.destinationId] ?? '🧭',
        isCompleted,
      };
    })
    .sort((a, b) => {
      const dateA = a.returnDate || a.departureDate || '';
      const dateB = b.returnDate || b.departureDate || '';
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return b.tripId.localeCompare(a.tripId);
    });

  const completedItems = allItems.filter((item) => item.isCompleted);

  return {
    travellerName: (travellerName || 'VOYEXA Traveller').trim(),
    travellerHandle: (travellerHandle || '@traveller').trim(),
    completedItems,
    allItems,
    totalTrips: allItems.length,
    totalCompletedTrips: completedItems.length,
    totalMemories,
    totalPhotos,
    totalDays,
  };
}

function drawRoundedRectPath(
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
        break;
      }
    }
  }
  if (lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || !src.startsWith('data:image/')) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Renders the 1080×4000 scrollable VOYEXA Travel Memory Timeline Poster strictly using
 * incremental requestAnimationFrame ticks so the main thread remains smooth and non-blocking.
 */
export function renderTimelinePosterCanvas(
  canvas: HTMLCanvasElement,
  items: MemoryTimelineItem[],
  model: TravelMemoryTimelineModel,
  onProgress?: (percent: number) => void
): { promise: Promise<boolean>; cancel: () => void } {
  let cancelled = false;
  let rafId = 0;

  const scheduleFrame = (fn: () => void) => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(fn);
    } else {
      rafId = globalThis.setTimeout(fn, 16) as unknown as number;
    }
  };

  const cancel = () => {
    cancelled = true;
    if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId);
    } else {
      globalThis.clearTimeout(rafId);
    }
  };

  const promise = new Promise<boolean>((resolve) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(false);
      return;
    }

    canvas.width = TIMELINE_POSTER_WIDTH;
    canvas.height = TIMELINE_POSTER_HEIGHT;

    const displayedItems = items.slice(0, 10);
    const loadedImages = new Map<string, HTMLImageElement | null>();

    // Preload any local EXIF-stripped data URLs first
    const preloadAll = async () => {
      await Promise.all(
        displayedItems.map(async (item) => {
          if (item.thumbnailPhoto) {
            const img = await loadImageElement(item.thumbnailPhoto);
            loadedImages.set(item.tripId, img);
          }
        })
      );
    };

    const drawHeaderAndBackground = () => {
      const bg = ctx.createLinearGradient(0, 0, 0, TIMELINE_POSTER_HEIGHT);
      bg.addColorStop(0, '#061124');
      bg.addColorStop(0.35, '#0B1F3B');
      bg.addColorStop(0.75, '#0E294D');
      bg.addColorStop(1, '#07152B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, TIMELINE_POSTER_WIDTH, TIMELINE_POSTER_HEIGHT);

      // Subtle architectural grid lines
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 90; x < TIMELINE_POSTER_WIDTH; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, TIMELINE_POSTER_HEIGHT);
        ctx.stroke();
      }
      for (let y = 120; y < TIMELINE_POSTER_HEIGHT; y += 120) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(TIMELINE_POSTER_WIDTH, y);
        ctx.stroke();
      }

      // Top radial Electric Cyan ambient glow
      const glow = ctx.createRadialGradient(540, 220, 20, 540, 220, 540);
      glow.addColorStop(0, 'rgba(0, 212, 255, 0.24)');
      glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, TIMELINE_POSTER_WIDTH, 800);

      // Royal Header Card
      drawRoundedRectPath(ctx, 64, 72, 952, 360, 34);
      ctx.fillStyle = 'rgba(17, 42, 77, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#00D4FF';
      ctx.font = '700 22px monospace';
      ctx.fillText('VOYEXA · TRAVEL MEMORY TIMELINE', 112, 138);

      ctx.fillStyle = '#F5F7FA';
      ctx.font = '800 58px sans-serif';
      ctx.fillText(model.travellerName.slice(0, 24), 112, 214);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 26px monospace';
      ctx.fillText(model.travellerHandle, 112, 258);

      // 3 KPI counters
      const stats = [
        { label: 'JOURNEYS', value: String(displayedItems.length) },
        { label: 'DAYS LOGGED', value: String(model.totalDays) },
        { label: 'MEMORIES', value: String(model.totalMemories) },
      ];
      stats.forEach((stat, idx) => {
        const bx = 112 + idx * 290;
        drawRoundedRectPath(ctx, bx, 294, 260, 102, 20);
        ctx.fillStyle = 'rgba(7, 21, 43, 0.75)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#00D4FF';
        ctx.font = '800 38px monospace';
        ctx.fillText(stat.value, bx + 24, 346);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 17px monospace';
        ctx.fillText(stat.label, bx + 24, 378);
      });

      // Vertical Electric Cyan Timeline Spine
      const spineGrad = ctx.createLinearGradient(0, 480, 0, 3740);
      spineGrad.addColorStop(0, '#00D4FF');
      spineGrad.addColorStop(0.65, '#0284C7');
      spineGrad.addColorStop(1, 'rgba(0, 212, 255, 0.15)');
      ctx.strokeStyle = spineGrad;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(118, 490);
      ctx.lineTo(118, 3720);
      ctx.stroke();
    };

    const drawTimelineCard = (item: MemoryTimelineItem, index: number) => {
      const cardY = 500 + index * 320;
      const cardX = 166;
      const cardW = 850;
      const cardH = 286;

      // Glowing node on spine
      ctx.beginPath();
      ctx.arc(118, cardY + 56, 22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 212, 255, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(118, cardY + 56, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#00D4FF';
      ctx.fill();
      ctx.strokeStyle = '#0B1F3B';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glassmorphic card container
      drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 28);
      ctx.fillStyle = 'rgba(17, 42, 77, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Thumbnail frame (left)
      const thumbX = cardX + 26;
      const thumbY = cardY + 26;
      const thumbSize = 234;
      const img = loadedImages.get(item.tripId);

      ctx.save();
      drawRoundedRectPath(ctx, thumbX, thumbY, thumbSize, thumbSize, 20);
      ctx.clip();
      if (img) {
        const scale = Math.max(thumbSize / img.width, thumbSize / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, thumbX + (thumbSize - dw) / 2, thumbY + (thumbSize - dh) / 2, dw, dh);
      } else {
        const thumbGrad = ctx.createLinearGradient(thumbX, thumbY, thumbX + thumbSize, thumbY + thumbSize);
        thumbGrad.addColorStop(0, '#0B1F3B');
        thumbGrad.addColorStop(1, '#163A6B');
        ctx.fillStyle = thumbGrad;
        ctx.fillRect(thumbX, thumbY, thumbSize, thumbSize);
        ctx.font = '96px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.fallbackEmoji, thumbX + thumbSize / 2, thumbY + thumbSize / 2);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }
      ctx.restore();

      // Right text column
      const textX = thumbX + thumbSize + 28;
      const textW = cardW - thumbSize - 80;

      ctx.fillStyle = '#00D4FF';
      ctx.font = '700 20px monospace';
      ctx.fillText(
        `${item.monthYearLabel.toUpperCase()} · ${item.durationDays} ${
          item.durationDays === 1 ? 'DAY' : 'DAYS'
        } · ${item.memoryCount} ${item.memoryCount === 1 ? 'MEMORY' : 'MEMORIES'}`,
        textX,
        cardY + 58
      );

      ctx.fillStyle = '#F5F7FA';
      ctx.font = '800 34px sans-serif';
      const titleLines = wrapCanvasText(
        ctx,
        `${item.destinationName}, ${item.country}`,
        textW,
        1
      );
      ctx.fillText(titleLines[0] || item.destinationName, textX, cardY + 106);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 20px monospace';
      ctx.fillText(`${item.departureDate} → ${item.returnDate}`, textX, cardY + 142);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '400 23px sans-serif';
      const snippetLines = wrapCanvasText(ctx, item.latestSnippet, textW, 3);
      snippetLines.forEach((line, lIdx) => {
        ctx.fillText(line, textX, cardY + 186 + lIdx * 32);
      });
    };

    const drawFooter = () => {
      drawRoundedRectPath(ctx, 64, 3760, 952, 168, 28);
      ctx.fillStyle = 'rgba(7, 21, 43, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.32)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#00D4FF';
      ctx.font = '800 32px sans-serif';
      ctx.fillText('VOYEXA', 110, 3826);

      ctx.fillStyle = '#F5F7FA';
      ctx.font = '500 22px sans-serif';
      ctx.fillText('One World. One Platform. Endless Possibilities.', 110, 3868);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 18px monospace';
      ctx.fillText(
        `Generated locally on-device · 1080×4000 · ${new Date().toISOString().slice(0, 10)}`,
        110,
        3904
      );
    };

    void preloadAll().then(() => {
      if (cancelled) {
        resolve(false);
        return;
      }

      let cursor = -1;
      const totalSteps = Math.max(1, displayedItems.length + 2);

      const renderNextChunk = () => {
        if (cancelled) {
          resolve(false);
          return;
        }

        if (cursor === -1) {
          drawHeaderAndBackground();
          cursor = 0;
          onProgress?.(Math.round((1 / totalSteps) * 100));
          scheduleFrame(renderNextChunk);
          return;
        }

        if (cursor < displayedItems.length) {
          // Render 2 cards per animation frame to keep the UI completely non-blocking
          const batchEnd = Math.min(displayedItems.length, cursor + 2);
          for (let i = cursor; i < batchEnd; i += 1) {
            drawTimelineCard(displayedItems[i], i);
          }
          cursor = batchEnd;
          onProgress?.(Math.round(((cursor + 1) / totalSteps) * 100));
          scheduleFrame(renderNextChunk);
          return;
        }

        drawFooter();
        onProgress?.(100);
        resolve(true);
      };

      scheduleFrame(renderNextChunk);
    });
  });

  return { promise, cancel };
}
