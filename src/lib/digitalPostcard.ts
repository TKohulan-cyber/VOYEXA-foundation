import { Destination } from '../types/voyexa';

export interface DigitalPostcardModel {
  brand: 'VOYEXA';
  tagline: 'One World. One Platform.';
  destinationId: string;
  destinationName: string;
  country: string;
  region: string;
  coordinatesLabel: string;
  bestSeason: string;
  message: string;
  senderName: string;
  recipientName: string;
  sentDateLabel: string;
  coverImage?: string;
  palette: [string, string, string];
  filename: string;
}

export interface BuildPostcardInput {
  destination: Destination;
  message: string;
  senderName: string;
  recipientName?: string;
  referenceDate?: Date;
}

function sanitizeSlug(raw: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  return clean || 'destination';
}

function formatCoords(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${latDir} · ${Math.abs(lng).toFixed(2)}°${lngDir}`;
}

export function buildDigitalPostcardModel(input: BuildPostcardInput): DigitalPostcardModel {
  const { destination, message, senderName, recipientName, referenceDate = new Date() } = input;
  const trimmedMsg =
    message.trim().slice(0, 220) ||
    `Wish you were here exploring ${destination.name}! Sending warm greetings from ${destination.country}.`;

  const sentDateLabel = referenceDate.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).toUpperCase();

  return {
    brand: 'VOYEXA',
    tagline: 'One World. One Platform.',
    destinationId: destination.id,
    destinationName: destination.name,
    country: destination.country,
    region: destination.region,
    coordinatesLabel: formatCoords(destination.latitude, destination.longitude),
    bestSeason: destination.bestSeason,
    message: trimmedMsg,
    senderName: senderName.trim().slice(0, 48) || 'A VOYEXA Traveller',
    recipientName: (recipientName ?? '').trim().slice(0, 48) || 'Fellow Explorer',
    sentDateLabel,
    coverImage: destination.coverImage,
    palette: destination.visualPalette,
    filename: `voyexa-postcard-${sanitizeSlug(destination.name)}.png`,
  };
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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text.replace(/\r/g, '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
        if (lines.length >= maxLines) break;
      }
    }
    if (lines.length < maxLines && current) {
      lines.push(current);
    }
    if (lines.length >= maxLines) break;
  }

  if (lines.length > maxLines) {
    lines.length = maxLines;
  }
  return lines;
}

function loadImageSafely(src?: string): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 2200);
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

function drawAirmailStripes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  const stripeWidth = 26;
  const gap = 14;
  const colors = ['#0B1F3B', '#00D4FF', '#B91C1C'];
  let idx = 0;
  for (let px = x - height; px < x + width + height; px += stripeWidth + gap) {
    ctx.fillStyle = colors[idx % colors.length];
    ctx.beginPath();
    ctx.moveTo(px, y + height);
    ctx.lineTo(px + height * 0.75, y);
    ctx.lineTo(px + height * 0.75 + stripeWidth, y);
    ctx.lineTo(px + stripeWidth, y + height);
    ctx.closePath();
    ctx.fill();
    idx += 1;
  }
  ctx.restore();
}

function drawVoyexaPostageStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  destinationName: string,
  sentDateLabel: string
) {
  // Perforated scalloped postage edge
  ctx.save();
  ctx.fillStyle = '#FFFDF7';
  ctx.shadowColor = 'rgba(11, 31, 59, 0.16)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillRect(x, y, w, h);
  ctx.shadowColor = 'transparent';

  // Perforation scallops around border
  ctx.fillStyle = '#F7F3E9';
  const step = 14;
  const r = 4.2;
  for (let px = x + step / 2; px < x + w; px += step) {
    ctx.beginPath();
    ctx.arc(px, y, r, 0, Math.PI * 2);
    ctx.arc(px, y + h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let py = y + step / 2; py < y + h; py += step) {
    ctx.beginPath();
    ctx.arc(x, py, r, 0, Math.PI * 2);
    ctx.arc(x + w, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner Navy Stamp Artwork
  const pad = 12;
  const innerX = x + pad;
  const innerY = y + pad;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const grad = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
  grad.addColorStop(0, '#0B1F3B');
  grad.addColorStop(1, '#163A66');
  ctx.fillStyle = grad;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  ctx.strokeStyle = 'rgba(0, 212, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(innerX + 6, innerY + 6, innerW - 12, innerH - 12);

  // Stamp Emblem: Compass Star
  const cx = innerX + innerW / 2;
  const cy = innerY + innerH * 0.44;
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FCD34D';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx + 5, cy - 5);
  ctx.lineTo(cx + 16, cy);
  ctx.lineTo(cx + 5, cy + 5);
  ctx.lineTo(cx, cy + 16);
  ctx.lineTo(cx - 5, cy + 5);
  ctx.lineTo(cx - 16, cy);
  ctx.lineTo(cx - 5, cy - 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F5F7FA';
  ctx.textAlign = 'center';
  ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VOYEXA', cx, innerY + 26);

  ctx.fillStyle = '#00D4FF';
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillText('AIRMAIL · $0.00', cx, innerY + innerH - 24);

  ctx.fillStyle = 'rgba(245, 247, 250, 0.8)';
  ctx.font = '600 9px "JetBrains Mono", monospace';
  ctx.fillText('GLOBAL POST', cx, innerY + innerH - 11);

  // Vintage circular postmark cancellation seal overlapping left edge of stamp
  const sealX = x - 26;
  const sealY = y + h * 0.56;
  ctx.save();
  ctx.translate(sealX, sealY);
  ctx.rotate(-0.14);
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(11, 31, 59, 0.52)';
  ctx.textAlign = 'center';
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.fillText('VOYEXA POST', 0, -14);
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillText(destinationName.toUpperCase().slice(0, 12), 0, 3);
  ctx.font = '600 8px "JetBrains Mono", monospace';
  ctx.fillText(sentDateLabel, 0, 18);

  // Wavy cancellation lines across the stamp
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.28)';
  ctx.lineWidth = 1.6;
  for (let row = -18; row <= 18; row += 12) {
    ctx.beginPath();
    for (let dx = 46; dx <= 125; dx += 4) {
      const wy = row + Math.sin(dx * 0.25) * 3.2;
      if (dx === 46) ctx.moveTo(dx, wy);
      else ctx.lineTo(dx, wy);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/**
 * Renders a crisp 1400x960 vintage-style Digital Travel Postcard PNG 100% offline via HTML5 Canvas.
 */
export async function renderDigitalPostcardPng(model: DigitalPostcardModel): Promise<string> {
  const width = 1400;
  const height = 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  // 1. Vintage archival cream card stock background
  const paperGrad = ctx.createLinearGradient(0, 0, width, height);
  paperGrad.addColorStop(0, '#FBF8F1');
  paperGrad.addColorStop(0.5, '#F7F3E9');
  paperGrad.addColorStop(1, '#F1EAD9');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, width, height);

  // Top & Bottom Classic Airmail Stripes
  drawAirmailStripes(ctx, 24, 22, width - 48, 14);
  drawAirmailStripes(ctx, 24, height - 36, width - 48, 14);

  // Outer Fine Vintage Border
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 46, width - 48, height - 92);

  // 2. Left 54% Editorial Artwork Showcase Panel
  const artX = 52;
  const artY = 74;
  const artW = 710;
  const artH = height - 148;

  ctx.save();
  drawRoundedRect(ctx, artX, artY, artW, artH, 20);
  ctx.clip();

  // Rich fallback vintage travel poster gradient using destination palette
  const [c1, c2, c3] = model.palette;
  const posterGrad = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
  posterGrad.addColorStop(0, c1 || '#0B1F3B');
  posterGrad.addColorStop(0.55, c2 || '#143866');
  posterGrad.addColorStop(1, c3 || '#0284C7');
  ctx.fillStyle = posterGrad;
  ctx.fillRect(artX, artY, artW, artH);

  // Attempt to paint editorial cover artwork cleanly (offline-safe fallback)
  const coverImg = await loadImageSafely(model.coverImage);
  if (coverImg && coverImg.naturalWidth > 0) {
    const scale = Math.max(artW / coverImg.naturalWidth, artH / coverImg.naturalHeight);
    const dw = coverImg.naturalWidth * scale;
    const dh = coverImg.naturalHeight * scale;
    const dx = artX + (artW - dw) / 2;
    const dy = artY + (artH - dh) / 2;
    ctx.drawImage(coverImg, dx, dy, dw, dh);
  } else {
    // Subtle vintage geometric sun & mountain horizon illustration fallback
    ctx.fillStyle = 'rgba(252, 211, 77, 0.25)';
    ctx.beginPath();
    ctx.arc(artX + artW * 0.72, artY + artH * 0.28, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(11, 31, 59, 0.35)';
    ctx.beginPath();
    ctx.moveTo(artX, artY + artH);
    ctx.lineTo(artX + artW * 0.32, artY + artH * 0.56);
    ctx.lineTo(artX + artW * 0.62, artY + artH * 0.76);
    ctx.lineTo(artX + artW * 0.85, artY + artH * 0.48);
    ctx.lineTo(artX + artW, artY + artH * 0.68);
    ctx.lineTo(artX + artW, artY + artH);
    ctx.closePath();
    ctx.fill();
  }

  // Deep Navy vignette gradient at bottom for high-contrast typography
  const vignette = ctx.createLinearGradient(0, artY + artH * 0.35, 0, artY + artH);
  vignette.addColorStop(0, 'rgba(11, 31, 59, 0.05)');
  vignette.addColorStop(0.55, 'rgba(11, 31, 59, 0.45)');
  vignette.addColorStop(1, 'rgba(11, 31, 59, 0.92)');
  ctx.fillStyle = vignette;
  ctx.fillRect(artX, artY, artW, artH);

  // Subtle top-left VOYEXA editorial ribbon
  ctx.fillStyle = 'rgba(11, 31, 59, 0.78)';
  drawRoundedRect(ctx, artX + 26, artY + 26, 206, 40, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('PAR AVION · VOYEXA', artX + 44, artY + 51);

  // Destination Vintage Caption Overlay
  ctx.fillStyle = '#00D4FF';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('GREETINGS FROM', artX + 34, artY + artH - 134);

  ctx.fillStyle = '#F5F7FA';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.destinationName.toUpperCase(), artX + 32, artY + artH - 68, artW - 64);

  ctx.fillStyle = 'rgba(245, 247, 250, 0.88)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(
    `${model.country.toUpperCase()}  ·  ${model.coordinatesLabel}`,
    artX + 34,
    artY + artH - 32
  );
  ctx.restore();

  // Thin crisp frame around artwork
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.2)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, artX, artY, artW, artH, 20);
  ctx.stroke();

  // 3. Center Vertical Postcard Divider
  const dividerX = 794;
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.25)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(dividerX, 82);
  ctx.lineTo(dividerX, height - 82);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4. Right 44% Vintage Correspondence Area
  const rightX = 830;
  const rightW = width - rightX - 54;

  // Top-left header in correspondence panel
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B1F3B';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('POST CARD', rightX, 118);

  ctx.fillStyle = '#0284C7';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText(`BEST SEASON · ${model.bestSeason.toUpperCase()}`, rightX, 142);

  // VOYEXA Postage Stamp + Postmark Seal in top-right corner
  drawVoyexaPostageStamp(
    ctx,
    width - 216,
    78,
    158,
    190,
    model.destinationName,
    model.sentDateLabel
  );

  // Recipient Line
  ctx.fillStyle = 'rgba(11, 31, 59, 0.55)';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('TO:', rightX, 304);
  ctx.fillStyle = '#0B1F3B';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(model.recipientName, rightX + 42, 304, rightW - 46);

  // Ruled Vintage Correspondence Lines
  const lineStartY = 342;
  const lineGap = 54;
  const numLines = 7;
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.16)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < numLines; i += 1) {
    const ly = lineStartY + i * lineGap;
    ctx.beginPath();
    ctx.moveTo(rightX, ly);
    ctx.lineTo(rightX + rightW, ly);
    ctx.stroke();
  }

  // Render Wrapped User Message neatly along the ruled lines
  ctx.fillStyle = '#1E293B';
  ctx.font = 'italic 26px Georgia, "Times New Roman", serif';
  const wrappedLines = wrapTextLines(ctx, model.message, rightW - 8, 6);
  wrappedLines.forEach((line, idx) => {
    ctx.fillText(line, rightX + 4, lineStartY + (idx + 1) * lineGap - 14);
  });

  // Sender Signature Block
  const sigY = lineStartY + numLines * lineGap + 42;
  ctx.fillStyle = 'rgba(11, 31, 59, 0.55)';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('SENT WITH WARM REGARDS BY', rightX, sigY);

  ctx.fillStyle = '#0B1F3B';
  ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`— ${model.senderName}`, rightX, sigY + 34, rightW);

  // Bottom Brand Footer inside correspondence panel
  ctx.strokeStyle = 'rgba(11, 31, 59, 0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rightX, height - 118);
  ctx.lineTo(rightX + rightW, height - 118);
  ctx.stroke();

  ctx.fillStyle = '#0B1F3B';
  ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VOYEXA', rightX, height - 88);

  ctx.fillStyle = '#0284C7';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('One World. One Platform.', rightX + 82, height - 88);

  return canvas.toDataURL('image/png');
}
