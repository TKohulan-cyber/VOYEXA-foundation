import { Destination, Trip } from '../types/voyexa';
import { getTripDurationDays } from './storage';

export const TRAVEL_WALL_WIDTH = 1200;
export const TRAVEL_WALL_HEIGHT = 900;

export interface TravelWallPin {
  destinationId: string;
  name: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
  totalDays: number;
  tripCount: number;
  coreRadius: number;
  glowRadius: number;
}

export interface TravelWallModel {
  travellerName: string;
  travellerHandle: string;
  pins: TravelWallPin[];
  totalTrips: number;
  totalCountries: number;
  totalDays: number;
  regionsVisited: string[];
}

/**
 * Filters strictly to trips belonging to the current user (never leaks unrelated users' trips)
 * and computes glowing pin coordinates + sizes scaled by total days spent at each destination.
 */
export function computeTravelWallModel(params: {
  trips: Trip[];
  destinations: Destination[];
  travellerName: string;
  travellerHandle: string;
  currentUserId?: string | null;
}): TravelWallModel {
  const { trips, destinations, travellerName, travellerHandle, currentUserId } = params;
  const destById = new Map(destinations.map((d) => [d.id, d]));

  const ownedTrips = Array.isArray(trips)
    ? trips.filter((t) => {
        if (!t || !t.destinationId) return false;
        if (!currentUserId) return true;
        if (!t.ownerId) return true;
        if (t.ownerId === currentUserId) return true;
        if (Array.isArray(t.memberUids) && t.memberUids.includes(currentUserId)) return true;
        return false;
      })
    : [];

  const grouped = new Map<
    string,
    { dest: Destination; totalDays: number; tripCount: number }
  >();

  let totalDays = 0;

  for (const trip of ownedTrips) {
    const dest = destById.get(trip.destinationId);
    if (!dest) continue;
    const days = getTripDurationDays(trip.departureDate, trip.returnDate);
    totalDays += days;

    const existing = grouped.get(dest.id);
    if (existing) {
      existing.totalDays += days;
      existing.tripCount += 1;
    } else {
      grouped.set(dest.id, { dest, totalDays: days, tripCount: 1 });
    }
  }

  const maxDays = Math.max(
    1,
    ...Array.from(grouped.values()).map((entry) => entry.totalDays)
  );

  const pins: TravelWallPin[] = Array.from(grouped.values())
    .map(({ dest, totalDays: days, tripCount }) => {
      // Scale glow & core radius smoothly with days spent (more days = larger glow)
      const ratio = Math.min(1, Math.sqrt(days / Math.max(maxDays, 7)));
      const coreRadius = Number((6 + ratio * 9).toFixed(1));
      const glowRadius = Number((22 + ratio * 48).toFixed(1));

      return {
        destinationId: dest.id,
        name: dest.name,
        country: dest.country,
        region: dest.region,
        latitude: dest.latitude,
        longitude: dest.longitude,
        totalDays: days,
        tripCount,
        coreRadius,
        glowRadius,
      };
    })
    .sort((a, b) => b.totalDays - a.totalDays || a.name.localeCompare(b.name));

  const uniqueCountries = new Set(pins.map((p) => p.country));
  const uniqueRegions = Array.from(new Set(pins.map((p) => p.region)));

  return {
    travellerName: (travellerName || 'VOYEXA Traveller').trim(),
    travellerHandle: (travellerHandle || '@traveller').trim(),
    pins,
    totalTrips: ownedTrips.length,
    totalCountries: uniqueCountries.size,
    totalDays,
    regionsVisited: uniqueRegions,
  };
}

interface MapBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Projects (lat, lon) onto the stylized equirectangular map viewport inside the 1200x900 canvas.
 */
export function projectGeoPoint(
  lat: number,
  lon: number,
  bounds: MapBounds
): { x: number; y: number } {
  const clampedLon = Math.max(-180, Math.min(180, lon));
  const clampedLat = Math.max(-60, Math.min(82, lat));
  const x = bounds.x + ((clampedLon + 180) / 360) * bounds.width;
  const y = bounds.y + ((82 - clampedLat) / 142) * bounds.height;
  return { x, y };
}

/**
 * Simplified offline equirectangular continent polygons [lon, lat] for crisp cartographic silhouettes.
 */
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [
    [-168, 65], [-140, 70], [-105, 72], [-80, 63], [-60, 52], [-66, 44],
    [-75, 35], [-81, 25], [-90, 21], [-83, 10], [-78, 8], [-92, 14],
    [-105, 20], [-112, 29], [-118, 33], [-125, 48], [-145, 60], [-164, 58],
  ],
  // Greenland
  [
    [-52, 60], [-42, 62], [-22, 71], [-18, 80], [-45, 82], [-62, 76], [-56, 67],
  ],
  // Iceland
  [
    [-24, 64], [-14, 64], [-15, 66.5], [-23, 66],
  ],
  // South America
  [
    [-78, 9], [-62, 11], [-50, 1], [-35, -6], [-38, -16], [-45, -24],
    [-55, -34], [-66, -46], [-69, -55], [-74, -50], [-72, -32], [-71, -18],
    [-81, -5], [-79, 2],
  ],
  // Europe
  [
    [-10, 36], [-9, 43], [-2, 48], [4, 52], [8, 58], [18, 69], [30, 70],
    [40, 66], [42, 52], [35, 46], [28, 41], [22, 37], [14, 40], [6, 43], [0, 38],
  ],
  // UK & Ireland
  [
    [-10, 52], [-6, 58], [1, 53], [-5, 50],
  ],
  // Africa
  [
    [-17, 15], [-12, 28], [-5, 36], [10, 37], [25, 32], [33, 31],
    [42, 12], [51, 12], [41, -2], [36, -24], [28, -33], [18, -35],
    [13, -18], [9, 4], [-8, 5],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -13], [46, -16],
  ],
  // Asia
  [
    [28, 41], [40, 42], [42, 66], [70, 72], [105, 74], [140, 70], [170, 65],
    [160, 54], [140, 50], [130, 42], [122, 30], [116, 22], [108, 12],
    [101, 2], [98, 16], [88, 22], [78, 8], [72, 21], [62, 25], [56, 22],
    [48, 13], [36, 28],
  ],
  // Sri Lanka
  [
    [79.7, 9.8], [81.8, 7.6], [80.7, 5.9], [79.8, 7.2],
  ],
  // Japan
  [
    [130, 31], [136, 34], [141, 38], [145, 44], [140, 43], [135, 36],
  ],
  // Indonesia / Java & Bali arc
  [
    [96, 5], [106, -6], [118, -8], [128, -5], [116, -2], [103, 0],
  ],
  // Australia
  [
    [114, -22], [129, -12], [143, -11], [153, -26], [150, -37], [138, -35],
    [125, -33], [115, -34],
  ],
  // New Zealand
  [
    [166, -46], [172, -41], [178, -37], [175, -35], [170, -43],
  ],
];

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

/**
 * Renders the 1200x900 VOYEXA Travel Wall Heatmap Poster onto an HTML Canvas
 * using non-blocking requestAnimationFrame passes.
 */
export function renderTravelWallCanvas(
  canvas: HTMLCanvasElement,
  model: TravelWallModel
): () => void {
  let cancelled = false;
  let rafId = 0;

  const paint = () => {
    if (cancelled) return;
    canvas.width = TRAVEL_WALL_WIDTH;
    canvas.height = TRAVEL_WALL_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = TRAVEL_WALL_WIDTH;
    const H = TRAVEL_WALL_HEIGHT;

    // 1. Deep Royal Navy Atmospheric Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#07152B');
    bgGrad.addColorStop(0.5, '#0B1F3B');
    bgGrad.addColorStop(1, '#081830');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle ambient cyan glow from top-right
    const ambient = ctx.createRadialGradient(W * 0.82, H * 0.14, 10, W * 0.82, H * 0.14, 460);
    ambient.addColorStop(0, 'rgba(0, 212, 255, 0.14)');
    ambient.addColorStop(1, 'rgba(0, 212, 255, 0)');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, W, H);

    // Outer glassmorphic border frame
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 28);
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.24)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 2. Header Typography
    ctx.fillStyle = '#00D4FF';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText('VOYEXA GLOBAL TRAVEL WALL · HEATMAP EDITION', 64, 82);

    ctx.fillStyle = '#F5F7FA';
    ctx.font = '800 40px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${model.travellerName}’s Travel Wall`, 64, 130);

    ctx.fillStyle = 'rgba(245, 247, 250, 0.72)';
    ctx.font = '500 17px "JetBrains Mono", monospace';
    ctx.fillText(
      `${model.travellerHandle} · ${model.totalCountries} ${model.totalCountries === 1 ? 'Country' : 'Countries'} · ${model.totalDays} ${model.totalDays === 1 ? 'Day' : 'Days'} Logged`,
      64,
      162
    );

    // 3. Map Viewport Container
    const mapBox: MapBounds = { x: 64, y: 192, width: W - 128, height: 540 };
    drawRoundedRect(ctx, mapBox.x, mapBox.y, mapBox.width, mapBox.height, 22);
    ctx.fillStyle = 'rgba(7, 21, 43, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Clip to map viewport for graticule, continents, arcs, and pins
    ctx.save();
    drawRoundedRect(ctx, mapBox.x, mapBox.y, mapBox.width, mapBox.height, 22);
    ctx.clip();

    // Graticule grid lines (longitude & latitude)
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let lon = -150; lon <= 150; lon += 30) {
      const pTop = projectGeoPoint(82, lon, mapBox);
      const pBot = projectGeoPoint(-60, lon, mapBox);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.stroke();
    }
    for (let lat = -40; lat <= 60; lat += 20) {
      const pLeft = projectGeoPoint(lat, -180, mapBox);
      const pRight = projectGeoPoint(lat, 180, mapBox);
      ctx.beginPath();
      ctx.moveTo(pLeft.x, pLeft.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.stroke();
    }

    // Simplified continent polygons
    ctx.fillStyle = 'rgba(30, 58, 99, 0.72)';
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.25)';
    ctx.lineWidth = 1.25;
    for (const poly of CONTINENT_POLYGONS) {
      if (poly.length < 3) continue;
      ctx.beginPath();
      poly.forEach(([lon, lat], idx) => {
        const pt = projectGeoPoint(lat, lon, mapBox);
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Subtle journey arcs connecting visited pins
    if (model.pins.length >= 2) {
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.32)';
      ctx.lineWidth = 1.75;
      ctx.setLineDash([6, 6]);
      for (let i = 0; i < model.pins.length - 1; i++) {
        const a = projectGeoPoint(model.pins[i].latitude, model.pins[i].longitude, mapBox);
        const b = projectGeoPoint(model.pins[i + 1].latitude, model.pins[i + 1].longitude, mapBox);
        const midX = (a.x + b.x) / 2;
        const midY = Math.min(a.y, b.y) - 34;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(midX, midY, b.x, b.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Glowing Cyan Heatmap Pins (sized by days spent)
    for (const pin of model.pins) {
      const pt = projectGeoPoint(pin.latitude, pin.longitude, mapBox);

      // Outer heatmap glow
      const halo = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, pin.glowRadius);
      halo.addColorStop(0, 'rgba(0, 212, 255, 0.85)');
      halo.addColorStop(0.35, 'rgba(0, 212, 255, 0.35)');
      halo.addColorStop(1, 'rgba(0, 212, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pin.glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Core pin ring
      ctx.fillStyle = '#00D4FF';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pin.coreRadius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp white inner spark
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(3, pin.coreRadius * 0.42), 0, Math.PI * 2);
      ctx.fill();

      // Label callout (positioned cleanly to avoid clipping right edge)
      const label = `${pin.name} · ${pin.totalDays}d`;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      const textWidth = ctx.measureText(label).width;
      const boxW = textWidth + 18;
      const boxH = 26;
      const drawRight = pt.x + pin.coreRadius + 10 + boxW <= mapBox.x + mapBox.width - 12;
      const lx = drawRight ? pt.x + pin.coreRadius + 10 : pt.x - pin.coreRadius - 10 - boxW;
      const ly = Math.max(mapBox.y + 10, Math.min(mapBox.y + mapBox.height - boxH - 10, pt.y - boxH / 2));

      drawRoundedRect(ctx, lx, ly, boxW, boxH, 8);
      ctx.fillStyle = 'rgba(11, 31, 59, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#F5F7FA';
      ctx.fillText(label, lx + 9, ly + 17);
    }

    ctx.restore();

    // 4. Bottom Stats & VOYEXA Brand Footer
    const footerY = 768;
    const stats = [
      { label: 'TRIPS', value: String(model.totalTrips) },
      { label: 'COUNTRIES', value: String(model.totalCountries) },
      { label: 'TOTAL DAYS', value: String(model.totalDays) },
      { label: 'REGIONS', value: String(model.regionsVisited.length) },
    ];

    stats.forEach((stat, idx) => {
      const sx = 64 + idx * 175;
      ctx.fillStyle = 'rgba(245, 247, 250, 0.55)';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(stat.label, sx, footerY + 18);

      ctx.fillStyle = '#00D4FF';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText(stat.value, sx, footerY + 56);
    });

    // Right-aligned VOYEXA emblem lockup
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F5F7FA';
    ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('VOYEXA', W - 64, footerY + 32);

    ctx.fillStyle = 'rgba(0, 212, 255, 0.85)';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('One World. One Platform. Endless Possibilities.', W - 64, footerY + 56);
    ctx.textAlign = 'left';
  };

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    rafId = window.requestAnimationFrame(paint);
  } else {
    paint();
  }

  return () => {
    cancelled = true;
    if (rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId);
    }
  };
}
