import type { CampaignPosterItem } from '../data/homeCampaignPosters';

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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportPosterAsPng(poster: CampaignPosterItem): Promise<void> {
  const W = 1080;
  const H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Kanvas gambar tidak tersedia pada browser ini.');
  }

  // Official TENSI CARE 5-Color Palette
  const NAVY = '#2F3A55';
  const SLATE = '#5C6B8A';
  const GREY = '#6E6F73';
  const SURFACE = '#E7E2DE';
  const BG = '#F5F6F3';
  const WHITE = '#FFFFFF';

  // Background
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative architectural top band
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, W, 250);

  // Brand mark + campaign edition header
  ctx.fillStyle = SURFACE;
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('TensiCare  ·  EDUKASI HIPERTENSI TERPERCAYA', 64, 62);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 48px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapTextLines(ctx, poster.title, W - 128, 2);
  let y = 122;
  for (const line of titleLines) {
    ctx.fillText(line, 64, y);
    y += 56;
  }

  ctx.fillStyle = '#E7E2DE';
  ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const subLines = wrapTextLines(ctx, poster.subtitle, W - 128, 2);
  let subY = Math.max(y + 4, 194);
  for (const line of subLines) {
    ctx.fillText(line, 64, subY);
    subY += 32;
  }

  // Hero Visual Frame (3D editorial artwork)
  const imgBoxX = 64;
  const imgBoxY = 282;
  const imgBoxW = W - 128;
  const imgBoxH = 420;

  ctx.save();
  drawRoundedRect(ctx, imgBoxX, imgBoxY, imgBoxW, imgBoxH, 28);
  ctx.clip();

  const img = await loadImage(poster.imageUrl);
  if (img) {
    const imgRatio = img.width / img.height;
    const boxRatio = imgBoxW / imgBoxH;
    let drawW = imgBoxW;
    let drawH = imgBoxH;
    let offsetX = imgBoxX;
    let offsetY = imgBoxY;

    if (imgRatio > boxRatio) {
      drawH = imgBoxH;
      drawW = imgBoxH * imgRatio;
      offsetX = imgBoxX - (drawW - imgBoxW) / 2;
    } else {
      drawW = imgBoxW;
      drawH = imgBoxW / imgRatio;
      offsetY = imgBoxY - (drawH - imgBoxH) * 0.25;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } else {
    ctx.fillStyle = SURFACE;
    ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
  }
  ctx.restore();

  // Thin crisp frame stroke
  ctx.strokeStyle = 'rgba(47, 58, 85, 0.14)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, imgBoxX, imgBoxY, imgBoxW, imgBoxH, 28);
  ctx.stroke();

  // Diagram KPI Strip directly beneath illustration
  const stripY = 728;
  const stripH = 112;
  const cols = poster.diagramMetrics.length;
  const gap = 18;
  const colW = (W - 128 - gap * (cols - 1)) / cols;

  poster.diagramMetrics.forEach((metric, idx) => {
    const mx = 64 + idx * (colW + gap);
    const isInverted =
      (idx === cols - 1 && poster.layoutVariant === 'threshold') ||
      (idx === 0 && poster.layoutVariant === 'emergency-signs');
    ctx.fillStyle = isInverted ? NAVY : WHITE;
    drawRoundedRect(ctx, mx, stripY, colW, stripH, 20);
    ctx.fill();

    ctx.strokeStyle = 'rgba(47, 58, 85, 0.12)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, mx, stripY, colW, stripH, 20);
    ctx.stroke();

    ctx.fillStyle = isInverted ? SURFACE : SLATE;
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(metric.label, mx + 22, stripY + 34);

    ctx.fillStyle = isInverted ? WHITE : NAVY;
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(metric.value, mx + 22, stripY + 74);

    ctx.fillStyle = isInverted ? '#E7E2DE' : GREY;
    ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(metric.caption, mx + 22, stripY + 98);
  });

  // Main Structured Highlights Box
  const listY = 868;
  const listH = 428;
  ctx.fillStyle = WHITE;
  drawRoundedRect(ctx, 64, listY, W - 128, listH, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(47, 58, 85, 0.12)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 64, listY, W - 128, listH, 26);
  ctx.stroke();

  const items = poster.highlights.slice(0, 5);
  const rowGap = items.length >= 5 ? 76 : 92;
  let itemY = listY + 46;

  items.forEach((item, idx) => {
    // Clean circular step number
    ctx.fillStyle = idx % 2 === 0 ? NAVY : SLATE;
    ctx.beginPath();
    ctx.arc(106, itemY + 6, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = WHITE;
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    const numStr = String(idx + 1);
    const numW = ctx.measureText(numStr).width;
    ctx.fillText(numStr, 106 - numW / 2, itemY + 12);

    ctx.fillStyle = NAVY;
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(item.heading, 142, itemY + 4);

    ctx.fillStyle = GREY;
    ctx.font = '400 19px "Plus Jakarta Sans", system-ui, sans-serif';
    const descLines = wrapTextLines(ctx, item.text, W - 230, 2);
    let dy = itemY + 30;
    for (const dl of descLines) {
      ctx.fillText(dl, 142, dy);
      dy += 24;
    }

    if (idx < items.length - 1) {
      ctx.strokeStyle = 'rgba(47, 58, 85, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(96, itemY + rowGap - 26);
      ctx.lineTo(W - 96, itemY + rowGap - 26);
      ctx.stroke();
    }

    itemY += rowGap;
  });

  // Footer Band with Verifiable Institutional Reference + Medical Disclaimer
  ctx.fillStyle = SURFACE;
  ctx.fillRect(0, 1324, W, 116);

  const refSummary = poster.references
    .map((r) => `${r.institutionOrAuthor.split('(')[0].trim()} (${r.year})`)
    .join(' · ');

  ctx.fillStyle = NAVY;
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Sumber Rujukan: ${refSummary}`.slice(0, 96), 64, 1368);

  ctx.fillStyle = GREY;
  ctx.font = '400 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Informasi edukasi kesehatan TensiCare bukan pengganti konsultasi dokter atau apoteker.',
    64,
    1402
  );

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `TensiCare_Poster_${poster.filenameSlug}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
