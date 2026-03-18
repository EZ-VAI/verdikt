import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Share2, Copy, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import { getJudgeAvatar, getSavedJudgeId } from '@/lib/judgeAvatars';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

type CardFormat = 'story' | 'square';
type InviteStyle = 'playful' | 'urgent' | 'minimal';

interface InviteShareCardProps {
  open: boolean;
  onClose: () => void;
  shareLink: string;
  shareText?: string;
  shareSummary?: string;
  title?: string;
}

interface InviteCardCopy {
  eyebrow: string;
  headline: string;
  supporting: string;
  cta: string;
  linkHint: string;
  signature: string;
}

interface InviteTheme {
  background: string;
  panel: string;
  panelStroke: string;
  headline: string;
  supporting: string;
  brand: string;
  badgeFill: string;
  badgeStroke: string;
  badgeText: string;
  ctaFill: string;
  ctaText: string;
  orbA: string;
  orbB: string;
  orbC: string;
}

const STYLES: { key: InviteStyle; label: string; labelZh: string }[] = [
  { key: 'playful', label: 'Warm', labelZh: '温暖' },
  { key: 'urgent', label: 'Cinematic', labelZh: '电影感' },
  { key: 'minimal', label: 'Refined', labelZh: '高级' },
];

const STYLE_THEMES: Record<InviteStyle, InviteTheme> = {
  playful: {
    background: '#FFF5E4',
    panel: 'rgba(255, 252, 248, 0.92)',
    panelStroke: 'rgba(255, 77, 106, 0.12)',
    headline: '#2C2420',
    supporting: '#6c5848',
    brand: 'rgba(87, 52, 33, 0.50)',
    badgeFill: 'rgba(255, 245, 228, 0.95)',
    badgeStroke: 'rgba(255, 77, 106, 0.15)',
    badgeText: '#FF4D6A',
    ctaFill: '#FF4D6A',
    ctaText: '#fffaf6',
    orbA: 'rgba(255, 77, 106, 0.14)',
    orbB: 'rgba(255, 107, 53, 0.10)',
    orbC: 'rgba(255, 231, 208, 0.65)',
  },
  urgent: {
    background: '#2C2420',
    panel: 'rgba(50, 40, 36, 0.92)',
    panelStroke: 'rgba(255, 77, 106, 0.18)',
    headline: '#FFF5E4',
    supporting: 'rgba(255, 245, 228, 0.72)',
    brand: 'rgba(255, 245, 228, 0.42)',
    badgeFill: 'rgba(255, 255, 255, 0.06)',
    badgeStroke: 'rgba(255, 77, 106, 0.20)',
    badgeText: '#FF7A8A',
    ctaFill: '#FFF5E4',
    ctaText: '#2C2420',
    orbA: 'rgba(255, 77, 106, 0.18)',
    orbB: 'rgba(255, 107, 53, 0.10)',
    orbC: 'rgba(60, 44, 38, 0.80)',
  },
  minimal: {
    background: '#FFF8F0',
    panel: 'rgba(255, 255, 255, 0.96)',
    panelStroke: 'rgba(44, 36, 32, 0.06)',
    headline: '#2C2420',
    supporting: '#7d6b5d',
    brand: 'rgba(57, 49, 44, 0.45)',
    badgeFill: 'rgba(255, 245, 228, 0.92)',
    badgeStroke: 'rgba(44, 36, 32, 0.06)',
    badgeText: '#7d6b5d',
    ctaFill: '#2C2420',
    ctaText: '#FFF5E4',
    orbA: 'rgba(255, 77, 106, 0.06)',
    orbB: 'rgba(255, 200, 180, 0.18)',
    orbC: 'rgba(255, 248, 240, 0.90)',
  },
};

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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  maxLines?: number,
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let cy = y;
  let lines = 0;

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      lines += 1;
      if (maxLines && lines >= maxLines) return cy + lineH;
      line = word;
      cy += lineH;
    } else {
      line = test;
    }
  }

  if (line) {
    ctx.fillText(line, x, cy);
    cy += lineH;
  }

  return cy;
}

function getInviteCopy(isZh: boolean): InviteCardCopy {
  if (isZh) {
    return {
      eyebrow: '给你的一张邀请卡',
      headline: '我想听听你的版本。',
      supporting: 'Verdikt 会听完双方，再做判断。',
      cta: '链接在消息里',
      linkHint: '打开下面这个链接即可进入',
      signature: '不是为了赢，只是想更公平一点。',
    };
  }

  return {
    eyebrow: 'A note before the verdict',
    headline: 'I want your side too.',
    supporting: 'Verdikt hears both sides before it decides.',
    cta: 'Open the link in the message',
    linkHint: 'Use the link below to join',
    signature: 'Not to win — just to make this fairer.',
  };
}

function drawBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number, theme: InviteTheme) {
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, theme.background);
  gradient.addColorStop(1, theme.orbC);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  const orbs = [
    { x: W * 0.14, y: H * 0.14, r: W * 0.22, fill: theme.orbA },
    { x: W * 0.9, y: H * 0.18, r: W * 0.16, fill: theme.orbB },
    { x: W * 0.78, y: H * 0.82, r: W * 0.24, fill: theme.orbA },
    { x: W * 0.2, y: H * 0.86, r: W * 0.16, fill: theme.orbB },
  ];

  for (const orb of orbs) {
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
    ctx.fillStyle = orb.fill;
    ctx.fill();
  }
}

async function drawJudgeBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  theme: InviteTheme,
  isStory: boolean,
  judgeAvatarSrc: string,
) {
  const size = isStory ? 80 : 64;
  const radius = size / 2;
  const image = new Image();
  image.src = judgeAvatarSrc;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Judge avatar load failed'));
  });

  ctx.save();
  ctx.beginPath();
  ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, x, y, size, size);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.badgeStroke;
  ctx.stroke();
}

async function drawInviteCard(
  style: InviteStyle,
  format: CardFormat,
  copy: InviteCardCopy,
  shareLink: string,
  shareSummary?: string,
): Promise<HTMLCanvasElement> {
  const W = 720;
  const H = format === 'story' ? 1280 : 720;
  const isStory = H > W;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  if (!ctx) return canvas;

  const theme = STYLE_THEMES[style];
  const judge = getJudgeAvatar(getSavedJudgeId());
  const pad = isStory ? 56 : 48;
  const panelW = W - pad * 2;
  const panelX = pad;
  const panelY = isStory ? 120 : 80;

  const qrDataUrl = await QRCode.toDataURL(shareLink, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: isStory ? 160 : 120,
    color: { dark: '#2C2420', light: '#0000' },
  });
  const qrImage = new Image();
  qrImage.src = qrDataUrl;
  await new Promise<void>((resolve, reject) => {
    qrImage.onload = () => resolve();
    qrImage.onerror = () => reject(new Error('QR load failed'));
  });

  // Draw background
  drawBackdrop(ctx, W, H, theme);

  // --- Measure content to compute panel height ---
  const innerPad = isStory ? 44 : 36;
  const contentW = panelW - innerPad * 2;
  let contentH = 0;

  // Judge badge + eyebrow row
  const badgeSize = isStory ? 80 : 64;
  contentH += badgeSize + (isStory ? 28 : 22); // badge row + gap

  // Headline
  ctx.font = `900 ${isStory ? 46 : 34}px Nunito, system-ui`;
  const headlineLines = measureWrappedLines(ctx, copy.headline, contentW, 3);
  const headlineLineH = isStory ? 54 : 40;
  contentH += headlineLines * headlineLineH + (isStory ? 10 : 8);

  // Supporting text
  ctx.font = `600 ${isStory ? 20 : 16}px Nunito, system-ui`;
  const supportLines = measureWrappedLines(ctx, copy.supporting, contentW, 2);
  contentH += supportLines * (isStory ? 30 : 22) + (isStory ? 24 : 18);

  // Summary block (the hero)
  const hasSummary = !!shareSummary?.trim();
  const summaryBlockH = hasSummary ? (isStory ? 180 : 140) : 0;
  contentH += summaryBlockH + (hasSummary ? (isStory ? 24 : 18) : 0);

  // Signature pill
  contentH += (isStory ? 68 : 56) + (isStory ? 24 : 18);

  // QR / link section
  const qrSize = isStory ? 120 : 96;
  const accessH = isStory ? 160 : 124;
  contentH += accessH;

  const panelH = contentH + innerPad * 2;

  // Draw panel
  roundRect(ctx, panelX, panelY, panelW, panelH, isStory ? 36 : 28);
  ctx.fillStyle = theme.panel;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = theme.panelStroke;
  ctx.stroke();

  // --- Draw content ---
  let y = panelY + innerPad;

  // Judge badge
  await drawJudgeBadge(ctx, panelX + innerPad, y, theme, isStory, judge.src);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.badgeText;
  ctx.font = `700 ${isStory ? 17 : 14}px Nunito, system-ui`;
  ctx.fillText(copy.eyebrow, panelX + innerPad + badgeSize + (isStory ? 18 : 14), y + badgeSize / 2);
  y += badgeSize + (isStory ? 28 : 22);

  // Headline
  ctx.textBaseline = 'top';
  ctx.fillStyle = theme.headline;
  ctx.font = `900 ${isStory ? 46 : 34}px Nunito, system-ui`;
  y = wrapText(ctx, copy.headline, panelX + innerPad, y, contentW, headlineLineH, 3);
  y += isStory ? 10 : 8;

  // Supporting
  ctx.fillStyle = theme.supporting;
  ctx.font = `600 ${isStory ? 20 : 16}px Nunito, system-ui`;
  y = wrapText(ctx, copy.supporting, panelX + innerPad, y, contentW, isStory ? 30 : 22, 2);
  y += isStory ? 24 : 18;

  // Summary block — the central hero
  if (hasSummary) {
    const summaryX = panelX + innerPad;
    const summaryW = contentW;

    // Draw summary container with gradient left accent
    roundRect(ctx, summaryX, y, summaryW, summaryBlockH, isStory ? 24 : 18);

    if (style === 'urgent') {
      ctx.fillStyle = 'rgba(255, 245, 228, 0.06)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 122, 138, 0.20)';
      ctx.stroke();
    } else {
      ctx.fillStyle = style === 'playful' ? 'rgba(255, 245, 228, 0.95)' : 'rgba(255, 252, 248, 0.90)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = style === 'playful' ? 'rgba(255, 77, 106, 0.12)' : 'rgba(44, 36, 32, 0.08)';
      ctx.stroke();
    }

    // Left accent bar (gradient pink → orange)
    const accentBarW = isStory ? 5 : 4;
    const accentBarH = summaryBlockH - (isStory ? 40 : 32);
    const accentBarX = summaryX + (isStory ? 20 : 16);
    const accentBarY = y + (isStory ? 20 : 16);
    const barGrad = ctx.createLinearGradient(accentBarX, accentBarY, accentBarX, accentBarY + accentBarH);
    barGrad.addColorStop(0, '#FF4D6A');
    barGrad.addColorStop(1, '#FF6B35');
    roundRect(ctx, accentBarX, accentBarY, accentBarW, accentBarH, accentBarW / 2);
    ctx.fillStyle = barGrad;
    ctx.fill();

    // Summary text
    const textStartX = summaryX + (isStory ? 40 : 32);
    const textMaxW = summaryW - (isStory ? 60 : 48);
    ctx.fillStyle = theme.headline;
    ctx.font = `800 ${isStory ? 26 : 20}px Nunito, system-ui`;
    ctx.textBaseline = 'top';
    wrapText(ctx, shareSummary!.trim(), textStartX, y + (isStory ? 24 : 18), textMaxW, isStory ? 36 : 28, 4);

    y += summaryBlockH + (isStory ? 24 : 18);
  }

  // Signature pill
  const sigPillH = isStory ? 68 : 56;
  roundRect(ctx, panelX + innerPad, y, contentW, sigPillH, isStory ? 20 : 16);
  ctx.fillStyle = theme.badgeFill;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = theme.badgeStroke;
  ctx.stroke();
  ctx.fillStyle = theme.supporting;
  ctx.font = `700 ${isStory ? 18 : 15}px Nunito, system-ui`;
  ctx.textBaseline = 'middle';
  ctx.fillText(copy.signature, panelX + innerPad + (isStory ? 22 : 18), y + sigPillH / 2);
  y += sigPillH + (isStory ? 24 : 18);

  // QR / link access section
  const accessX = panelX + innerPad;
  const accessW = contentW;

  roundRect(ctx, accessX, y, accessW, accessH, isStory ? 24 : 18);
  ctx.fillStyle = theme.badgeFill;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = theme.badgeStroke;
  ctx.stroke();

  const qrBoxX = accessX + (isStory ? 20 : 16);
  const qrBoxY = y + (accessH - qrSize) / 2;
  roundRect(ctx, qrBoxX, qrBoxY, qrSize, qrSize, isStory ? 16 : 12);
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.fill();
  ctx.drawImage(qrImage, qrBoxX + 8, qrBoxY + 8, qrSize - 16, qrSize - 16);

  const textX = qrBoxX + qrSize + (isStory ? 20 : 16);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = theme.headline;
  ctx.font = `800 ${isStory ? 19 : 15}px Nunito, system-ui`;
  wrapText(ctx, copy.cta, textX, y + (isStory ? 24 : 18), accessW - (textX - accessX) - 20, isStory ? 26 : 20, 2);

  ctx.fillStyle = theme.supporting;
  ctx.font = `600 ${isStory ? 16 : 13}px Nunito, system-ui`;
  wrapText(ctx, copy.linkHint, textX, y + (isStory ? 72 : 54), accessW - (textX - accessX) - 20, isStory ? 22 : 18, 2);

  const shortLink = shareLink.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
  ctx.fillStyle = theme.badgeText;
  ctx.font = `800 ${isStory ? 17 : 13}px Nunito, system-ui`;
  wrapText(ctx, shortLink, accessX + 20, y + accessH - (isStory ? 36 : 28), accessW - 40, isStory ? 22 : 16, 1);

  // Footer branding
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.brand;
  ctx.font = `600 ${isStory ? 16 : 14}px Nunito, system-ui`;
  ctx.fillText('Shared via Verdikt', W / 2, panelY + panelH + (isStory ? 36 : 28));

  return canvas;
}

function measureWrappedLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines++;
      if (lines >= maxLines) return maxLines;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines++;
  return Math.min(lines, maxLines);
}

const InviteShareCard = ({ open, onClose, shareLink, shareText, shareSummary, title }: InviteShareCardProps) => {
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<CardFormat>('story');
  const [style, setStyle] = useState<InviteStyle>('playful');
  const [rendering, setRendering] = useState(false);
  const { toast } = useToast();
  const { t, lang } = useLanguage();
  const isZh = lang === 'zh';

  const resolvedTitle = useMemo(() => title || t('partner.invite_card_title') || 'Invite card', [title, t]);
  const copy = useMemo(() => getInviteCopy(isZh), [isZh]);
  const trimmedSummary = shareSummary?.trim();
  const shareMessage = useMemo(
    () => {
      const raw = shareText || `${copy.headline} {link}`;
      return raw.replace('{link}', shareLink);
    },
    [copy.headline, shareLink, shareText],
  );

  const generateCard = useCallback(async () => {
    setRendering(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = await drawInviteCard(style, format, copy, shareLink, trimmedSummary);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('toBlob failed');
      setImageBlob(blob);
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } catch (err) {
      console.error('Invite card generation error:', err);
      toast({ title: t('share.image_failed') || 'Could not generate image', variant: 'destructive' });
    } finally {
      setRendering(false);
    }
  }, [copy, format, shareLink, style, t, toast, trimmedSummary]);

  useEffect(() => {
    if (!open) return;
    setImageBlob(null);
    setImageUrl(null);
    const timer = setTimeout(generateCard, 100);
    return () => clearTimeout(timer);
  }, [open, format, style, generateCard]);

  const handleClose = () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setImageBlob(null);
    onClose();
  };

  const handleSaveImage = async () => {
    if (!imageBlob) return;
    const url = URL.createObjectURL(imageBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verdikt-invite-${style}-${format}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: t('share.image_saved') || 'Image saved' });
  };

  const handleShareImage = async () => {
    if (!imageBlob) return;
    try {
      const file = new File([imageBlob], `verdikt-invite-${style}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: resolvedTitle, text: shareMessage, files: [file] });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: resolvedTitle, text: shareMessage });
        return;
      }
      await handleSaveImage();
    } catch {
      // cancelled
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({ title: '🔗 ' + (t('share.copied') || 'Copied') });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.5)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            className="w-full max-w-sm overflow-auto rounded-[28px] border border-border/70 bg-background p-5 shadow-xl"
            style={{ maxHeight: '90vh' }}
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', damping: 22, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary/70">
                  {t('partner.invite_card_label')}
                </p>
                <h3 className="font-display text-lg font-extrabold text-foreground">{resolvedTitle}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t('partner.invite_card_modal_desc')}</p>
              </div>
              <button onClick={handleClose} className="p-1">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="mb-3 rounded-2xl border border-primary/10 bg-primary/5 p-3 text-xs text-muted-foreground">
              {t('partner.invite_card_modal_note')}
            </div>

            <div className="mb-3 flex gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setStyle(s.key)}
                  className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                    style === s.key
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  {isZh ? s.labelZh : s.label}
                </button>
              ))}
            </div>

            <div className="mb-4 flex gap-1.5">
              {([
                { key: 'story' as CardFormat, label: isZh ? '长图' : 'Story' },
                { key: 'square' as CardFormat, label: isZh ? '方图' : 'Square' },
              ]).map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFormat(f.key)}
                  className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                    format === f.key
                      ? 'bg-foreground text-background'
                      : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {rendering && !imageUrl && (
              <div className="flex items-center justify-center py-12">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            )}

            {imageUrl && (
              <img
                src={imageUrl}
                alt="Invite card"
                className="mb-4 w-full rounded-[24px] border border-border bg-muted/20 shadow-md"
              />
            )}

            <div className="space-y-3">
              <button
                onClick={handleShareImage}
                disabled={!imageBlob}
                className="btn-3d w-full rounded-2xl py-3.5 text-sm font-bold text-primary-foreground disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
              >
                <span className="flex items-center justify-center gap-2">
                  <Share2 className="h-4 w-4" />
                  {t('partner.invite_card_cta')}
                </span>
              </button>

              <div className="flex gap-3">
                <button
                  onClick={handleSaveImage}
                  disabled={!imageBlob}
                  className="flex-1 rounded-2xl border-2 border-border bg-secondary py-3 text-sm font-bold disabled:opacity-50"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Download className="h-4 w-4" />
                    {t('share.save_btn') || 'Save'}
                  </span>
                </button>
                <button
                  onClick={handleCopyLink}
                  className="flex-1 rounded-2xl border-2 border-border bg-secondary py-3 text-sm font-bold"
                >
                  <span className="flex items-center justify-center gap-2">
                    {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                    {copied ? t('share.copied') || 'Copied' : t('share.copy_link') || 'Copy link'}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default InviteShareCard;
