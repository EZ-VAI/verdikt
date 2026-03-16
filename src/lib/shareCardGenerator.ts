/**
 * 3-style share card generator for Verdikt verdicts.
 * Styles: dramatic-reveal, emotional-insight, balanced-verdict
 */

import { normalizePercents } from '@/lib/utils';

// ── Types ──────────────────────────────────────────────────────────────────────
export type ShareCardStyle = 'dramatic-reveal' | 'emotional-insight' | 'balanced-verdict';

export interface ShareCardData {
  topic?: string | null;
  sideAName: string;
  sideBName: string;
  sideAPercent: number;
  sideBPercent: number;
  explanation?: string | null;
  advice?: string | null;
  storyRecap?: string | null;
  judgeName: string;
  judgeAvatarSrc: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines = 99): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let cy = y;
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      lines++;
      if (lines >= maxLines) return cy;
      line = word;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, cy); }
  return cy;
}

function extractFirstSentence(raw?: string | null): string {
  if (!raw) return '';
  const plain = raw.replace(/^[-*#]+\s*/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim();
  const match = plain.match(/^[^.!?。！？]+[.!?。！？]/);
  return match ? match[0] : plain.slice(0, 100) + (plain.length > 100 ? '…' : '');
}

const A_COLOR = '#FF416C';
const B_COLOR = '#9B7FE8';

// ── Style: Dramatic Reveal ─────────────────────────────────────────────────────
function drawDramaticReveal(ctx: CanvasRenderingContext2D, W: number, H: number, data: ShareCardData, judgeImg: HTMLImageElement | null) {
  const [normA, normB] = normalizePercents(data.sideAPercent, data.sideBPercent);
  const isTie = normA === normB;
  const sideAWins = normA >= normB;
  const winnerName = isTie ? null : (sideAWins ? data.sideAName : data.sideBName);
  const winnerColor = isTie ? '#999' : (sideAWins ? A_COLOR : B_COLOR);

  // Dark dramatic background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1A1018');
  bg.addColorStop(0.5, '#2A1525');
  bg.addColorStop(1, '#0D0A0F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Glow circle behind judge
  ctx.globalAlpha = 0.15;
  const glowGrad = ctx.createRadialGradient(W / 2, 260, 10, W / 2, 260, 200);
  glowGrad.addColorStop(0, winnerColor);
  glowGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 60, W, 400);
  ctx.globalAlpha = 1;

  // Judge avatar
  if (judgeImg) {
    const imgS = 140;
    const imgX = (W - imgS) / 2;
    const imgY = 180;
    ctx.save();
    ctx.beginPath();
    ctx.arc(imgX + imgS / 2, imgY + imgS / 2, imgS / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(judgeImg, imgX, imgY, imgS, imgS);
    ctx.restore();
    // Ring
    ctx.strokeStyle = winnerColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(imgX + imgS / 2, imgY + imgS / 2, imgS / 2 + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Judge name
  ctx.font = '600 14px Nunito, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`Judge ${data.judgeName}`, W / 2, 340);

  let y = 380;

  // "The verdict is in."
  ctx.font = '900 42px Nunito, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('The verdict is in.', W / 2, y);
  y += 70;

  // Winner headline
  const headline = isTie ? "It's a tie." : `${winnerName} wins.`;
  ctx.font = '900 52px Nunito, sans-serif';
  const headGrad = ctx.createLinearGradient(W / 2 - 150, y, W / 2 + 150, y);
  headGrad.addColorStop(0, A_COLOR);
  headGrad.addColorStop(1, B_COLOR);
  ctx.fillStyle = headGrad;
  ctx.fillText(headline, W / 2, y);
  y += 70;

  // Score
  ctx.font = '800 36px Nunito, sans-serif';
  ctx.fillStyle = A_COLOR;
  ctx.fillText(`${normA}%`, W / 2 - 80, y);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillText('vs', W / 2, y);
  ctx.fillStyle = B_COLOR;
  ctx.fillText(`${normB}%`, W / 2 + 80, y);
  y += 30;

  // Names
  ctx.font = '500 14px Nunito, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText(data.sideAName, W / 2 - 80, y);
  ctx.fillText(data.sideBName, W / 2 + 80, y);
  y += 50;

  // Key insight
  const insight = extractFirstSentence(data.explanation);
  if (insight) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 48, y, W - 96, 80, 16);
    ctx.fill();
    ctx.fillStyle = winnerColor;
    roundRect(ctx, 48, y, 3, 80, 2);
    ctx.fill();
    ctx.font = '500 16px Nunito, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    wrapText(ctx, `"${insight}"`, 68, y + 28, W - 136, 24, 2);
    ctx.textAlign = 'center';
  }

  // Branding
  ctx.font = '700 13px Nunito, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillText('verdikt.app', W / 2, H - 48);
}

// ── Style: Emotional Insight ───────────────────────────────────────────────────
function drawEmotionalInsight(ctx: CanvasRenderingContext2D, W: number, H: number, data: ShareCardData, judgeImg: HTMLImageElement | null) {
  const [normA, normB] = normalizePercents(data.sideAPercent, data.sideBPercent);
  const isTie = normA === normB;
  const sideAWins = normA >= normB;
  const winnerName = isTie ? null : (sideAWins ? data.sideAName : data.sideBName);

  // Warm gradient
  const bg = ctx.createLinearGradient(0, 0, W * 0.3, H);
  bg.addColorStop(0, '#FFFBF5');
  bg.addColorStop(0.5, '#FFF0E0');
  bg.addColorStop(1, '#FFE8D6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Decorative blobs
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = A_COLOR;
  ctx.beginPath(); ctx.arc(W + 40, -40, 160, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = B_COLOR;
  ctx.beginPath(); ctx.arc(-30, H + 30, 120, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  const pad = 56;
  let y = 80;

  // Emotional hook
  ctx.font = '900 44px Nunito, sans-serif';
  ctx.fillStyle = '#2C1810';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const hookEndY = wrapText(ctx, 'This one hit different.', pad, y, W - pad * 2, 54, 2);
  y = hookEndY + 50;

  // Topic
  if (data.topic) {
    ctx.font = '700 16px Nunito, sans-serif';
    ctx.fillStyle = '#CCBBAA';
    ctx.fillText(`Re: ${data.topic}`.toUpperCase(), pad, y);
    y += 32;
  }

  // Takeaway card
  const takeaway = extractFirstSentence(data.explanation) || extractFirstSentence(data.storyRecap);
  if (takeaway) {
    const cardH = 110;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    roundRect(ctx, pad, y, W - pad * 2, cardH, 20);
    ctx.fill();

    // Left accent
    const accentColor = sideAWins ? A_COLOR : B_COLOR;
    ctx.fillStyle = accentColor;
    roundRect(ctx, pad, y, 4, cardH, 2);
    ctx.fill();

    ctx.font = '500 18px Nunito, sans-serif';
    ctx.fillStyle = '#555555';
    wrapText(ctx, `"${takeaway}"`, pad + 24, y + 30, W - pad * 2 - 48, 26, 3);
    y += cardH + 36;
  }

  // Score row
  const scoreText = `${data.sideAName}  ${normA}% — ${normB}%  ${data.sideBName}`;
  ctx.font = '800 28px Nunito, sans-serif';
  const scoreGrad = ctx.createLinearGradient(pad, y, pad + 400, y);
  scoreGrad.addColorStop(0, A_COLOR);
  scoreGrad.addColorStop(1, B_COLOR);
  ctx.fillStyle = scoreGrad;
  ctx.fillText(scoreText, pad, y);
  y += 50;

  // Judge attribution
  if (judgeImg) {
    const imgS = 36;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pad + imgS / 2, y + imgS / 2, imgS / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(judgeImg, pad, y, imgS, imgS);
    ctx.restore();
    ctx.font = '600 14px Nunito, sans-serif';
    ctx.fillStyle = '#999999';
    ctx.fillText(`Judged by ${data.judgeName}`, pad + imgS + 12, y + imgS / 2 + 5);
  }

  // Branding
  ctx.font = '700 14px Nunito, sans-serif';
  ctx.fillStyle = '#CCBBAA';
  ctx.textAlign = 'center';
  ctx.fillText('verdikt.app', W / 2, H - 48);
}

// ── Style: Balanced Verdict ────────────────────────────────────────────────────
function drawBalancedVerdict(ctx: CanvasRenderingContext2D, W: number, H: number, data: ShareCardData, judgeImg: HTMLImageElement | null) {
  const [normA, normB] = normalizePercents(data.sideAPercent, data.sideBPercent);
  const isTie = normA === normB;
  const sideAWins = normA >= normB;
  const winnerName = isTie ? null : (sideAWins ? data.sideAName : data.sideBName);

  // Clean light background
  ctx.fillStyle = '#FAFAF8';
  ctx.fillRect(0, 0, W, H);

  // Top color bar
  const barGrad = ctx.createLinearGradient(0, 0, W, 0);
  barGrad.addColorStop(0, A_COLOR);
  barGrad.addColorStop(1, B_COLOR);
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, W, 6);

  const pad = 56;
  let y = 60;

  // Judge + Title row
  if (judgeImg) {
    const imgS = 48;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pad + imgS / 2, y + imgS / 2, imgS / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(judgeImg, pad, y, imgS, imgS);
    ctx.restore();

    ctx.font = '800 14px Nunito, sans-serif';
    ctx.fillStyle = '#999999';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`JUDGE ${data.judgeName.toUpperCase()}`, pad + imgS + 14, y + 8);
    ctx.font = '500 12px Nunito, sans-serif';
    ctx.fillText('OFFICIAL VERDICT', pad + imgS + 14, y + 28);
  }
  y += 80;

  // Topic
  if (data.topic) {
    ctx.font = '700 14px Nunito, sans-serif';
    ctx.fillStyle = '#CCBBAA';
    ctx.fillText(`RE: ${data.topic.toUpperCase()}`, pad, y);
    y += 32;
  }

  // Headline
  const headline = isTie ? "Both sides have merit." : `${winnerName} has the stronger case.`;
  ctx.font = '900 38px Nunito, sans-serif';
  ctx.fillStyle = '#2C1810';
  const headEnd = wrapText(ctx, headline, pad, y, W - pad * 2, 48, 2);
  y = headEnd + 44;

  // Score bar (horizontal stacked bar)
  const barY = y;
  const barH = 40;
  const barW = W - pad * 2;
  const aW = (normA / 100) * barW;

  roundRect(ctx, pad, barY, barW, barH, barH / 2);
  ctx.fillStyle = '#EEEEEE';
  ctx.fill();

  // A portion
  ctx.save();
  roundRect(ctx, pad, barY, barW, barH, barH / 2);
  ctx.clip();
  ctx.fillStyle = A_COLOR;
  ctx.fillRect(pad, barY, aW, barH);
  ctx.fillStyle = B_COLOR;
  ctx.fillRect(pad + aW, barY, barW - aW, barH);
  ctx.restore();

  // Percent labels on bar
  ctx.font = '800 16px Nunito, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  if (aW > 50) ctx.fillText(`${normA}%`, pad + aW / 2, barY + barH / 2 + 6);
  if (barW - aW > 50) ctx.fillText(`${normB}%`, pad + aW + (barW - aW) / 2, barY + barH / 2 + 6);

  // Names below bar
  ctx.font = '600 13px Nunito, sans-serif';
  ctx.fillStyle = A_COLOR;
  ctx.textAlign = 'left';
  ctx.fillText(data.sideAName, pad, barY + barH + 20);
  ctx.fillStyle = B_COLOR;
  ctx.textAlign = 'right';
  ctx.fillText(data.sideBName, W - pad, barY + barH + 20);

  y = barY + barH + 48;

  // Key takeaway
  const insight = extractFirstSentence(data.explanation);
  if (insight) {
    ctx.textAlign = 'left';
    ctx.font = '700 12px Nunito, sans-serif';
    ctx.fillStyle = '#CCBBAA';
    ctx.fillText('KEY FINDING', pad, y);
    y += 22;

    ctx.font = '400 17px Nunito, sans-serif';
    ctx.fillStyle = '#555555';
    wrapText(ctx, insight, pad, y, W - pad * 2, 24, 3);
  }

  // Branding
  ctx.font = '700 13px Nunito, sans-serif';
  ctx.fillStyle = '#DDDDDD';
  ctx.textAlign = 'center';
  ctx.fillText('verdikt.app', W / 2, H - 40);
}

// ── Main export ────────────────────────────────────────────────────────────────
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function generateShareCard(
  style: ShareCardStyle,
  data: ShareCardData,
  format: 'story' | 'square' = 'story',
): Promise<Blob> {
  const W = 720;
  const H = format === 'story' ? 1280 : 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Wait for fonts
  if (document.fonts?.ready) await document.fonts.ready;

  // Load judge avatar
  let judgeImg: HTMLImageElement | null = null;
  try {
    judgeImg = await loadImage(data.judgeAvatarSrc);
  } catch { /* fallback: no image */ }

  switch (style) {
    case 'dramatic-reveal':
      drawDramaticReveal(ctx, W, H, data, judgeImg);
      break;
    case 'emotional-insight':
      drawEmotionalInsight(ctx, W, H, data, judgeImg);
      break;
    case 'balanced-verdict':
      drawBalancedVerdict(ctx, W, H, data, judgeImg);
      break;
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('toBlob failed'));
    }, 'image/png');
  });
}
