import type { ArchetypeBadge } from '../engine/scoring';
import { reportFileName } from './pdfReport';

export interface ShareCardData {
  /** Optional display name; empty means none was given. */
  playerName: string;
  badge: ArchetypeBadge;
  strengths: { label: string; icon: string; value: number }[];
  growth: { label: string; icon: string; value: number }[];
  tradeCount: number;
  turns: number;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  words.forEach((word) => {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  });
  if (current) lines.push(current);
  return lines;
}

export function renderShareCard(data: ShareCardData): HTMLCanvasElement {
  const width = 1200;
  const height = 675;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // background
  ctx.fillStyle = '#faf8f3';
  ctx.fillRect(0, 0, width, height);

  // header
  ctx.fillStyle = '#1c1b18';
  ctx.font = '600 40px "Playfair Display", serif';
  ctx.fillText('Trade of Mind', 60, 90);
  if (data.playerName) {
    ctx.textAlign = 'right';
    ctx.font = '600 26px "Josefin Sans", sans-serif';
    ctx.fillText(data.playerName, width - 60, 90);
    ctx.textAlign = 'left';
  }
  ctx.font = '500 20px "Josefin Sans", sans-serif';
  ctx.fillStyle = '#6e6a5e';
  ctx.fillText(`Season report · ${data.tradeCount} trades · market hours 9:30 AM – 4:00 PM`, 60, 122);

  // badge card
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 60, 160, width - 120, 150, 14);
  ctx.fill();
  ctx.font = '64px sans-serif';
  ctx.fillText(data.badge.icon, 90, 250);
  ctx.fillStyle = '#2f5a82';
  ctx.font = '600 14px "Josefin Sans", sans-serif';
  ctx.fillText('TRADING PERSONALITY', 180, 210);
  ctx.fillStyle = '#1c1b18';
  ctx.font = '600 30px "Playfair Display", serif';
  ctx.fillText(data.badge.name, 180, 245);
  ctx.fillStyle = '#6e6a5e';
  ctx.font = '400 17px "Josefin Sans", sans-serif';
  wrapText(ctx, data.badge.description, width - 300).slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 180, 272 + i * 22);
  });

  // strengths / growth columns
  const colY = 350;
  const colWidth = (width - 160) / 2;
  drawColumn(ctx, 60, colY, colWidth, 'STRENGTHS', '#1e7a46', data.strengths);
  drawColumn(ctx, 60 + colWidth + 40, colY, colWidth, 'GROWTH AREAS', '#b33a3a', data.growth);

  // footer
  ctx.fillStyle = '#6e6a5e';
  ctx.font = '400 15px "Josefin Sans", sans-serif';
  ctx.fillText('Behavior-based report, not a score for how much money was made.', 60, height - 30);

  return canvas;
}

function drawColumn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  title: string,
  color: string,
  items: { label: string; icon: string; value: number }[],
) {
  ctx.fillStyle = color;
  ctx.font = '700 14px "Josefin Sans", sans-serif';
  ctx.fillText(title, x, y);

  items.forEach((item, i) => {
    const rowY = y + 40 + i * 90;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x, rowY, w, 72, 12);
    ctx.fill();

    ctx.font = '28px sans-serif';
    ctx.fillStyle = '#1c1b18';
    ctx.fillText(item.icon, x + 18, rowY + 46);

    ctx.font = '600 18px "Josefin Sans", sans-serif';
    ctx.fillText(item.label, x + 60, rowY + 32);

    ctx.font = '600 22px "Playfair Display", serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'right';
    ctx.fillText(String(Math.round(item.value)), x + w - 18, rowY + 44);
    ctx.textAlign = 'left';
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadShareCard(data: ShareCardData) {
  const canvas = renderShareCard(data);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = reportFileName(data.playerName, 'png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 'image/png');
}
