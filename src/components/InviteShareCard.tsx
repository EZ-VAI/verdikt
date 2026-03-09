import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Share2, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

interface InviteShareCardProps {
  open: boolean;
  onClose: () => void;
  shareLink: string;
  shareText?: string;
  title?: string;
}

type CardFormat = 'story' | 'square';

type Hsl = { h: number; s: number; l: number };

defaultExport();

function defaultExport() {
  // noop to satisfy isolatedModules edge cases in some builds; actual default export is at bottom
}

function parseHsl(raw: string): Hsl | null {
  const cleaned = raw
    .replace(/hsl\(|\)/g, '')
    .replace(/,/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length < 3) return null;
  const h = Number.parseFloat(parts[0]);
  const s = Number.parseFloat(parts[1].replace('%', ''));
  const l = Number.parseFloat(parts[2].replace('%', ''));
  if ([h, s, l].some((n) => Number.isNaN(n))) return null;
  return { h, s, l };
}

function readCssHslVar(varName: string, fallback: string): Hsl {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    const parsed = raw ? parseHsl(raw) : null;
    return parsed ?? parseHsl(fallback) ?? { h: 20, s: 90, l: 55 };
  } catch {
    return parseHsl(fallback) ?? { h: 20, s: 90, l: 55 };
  }
}

function hslToRgb({ h, s, l }: Hsl): { r: number; g: number; b: number } {
  // h: 0..360, s/l: 0..100
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;

  let r1 = 0,
    g1 = 0,
    b1 = 0;
  if (hh < 60) {
    r1 = c;
    g1 = x;
  } else if (hh < 120) {
    r1 = x;
    g1 = c;
  } else if (hh < 180) {
    g1 = c;
    b1 = x;
  } else if (hh < 240) {
    g1 = x;
    b1 = c;
  } else if (hh < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  const r = Math.round((r1 + m) * 255);
  const g = Math.round((g1 + m) * 255);
  const b = Math.round((b1 + m) * 255);
  return { r, g, b };
}

function rgb(r: number, g: number, b: number, a?: number) {
  if (typeof a === 'number') return `rgba(${r}, ${g}, ${b}, ${a})`;
  return `rgb(${r}, ${g}, ${b})`;
}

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

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines?: number) {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let cy = y;
  let lines = 0;

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      lines += 1;
      if (maxLines && lines >= maxLines) return;
      line = word;
      cy += lineH;
    } else {
      line = test;
    }
  }

  if (line) {
    ctx.fillText(line, x, cy);
  }
}

function drawInviteCardToCanvas(format: CardFormat, opts: { title: string; shareText: string; shareLink: string }): HTMLCanvasElement {
  const isStory = format === 'story';
  const W = 720;
  const H = isStory ? 1280 : 720;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const primary = readCssHslVar('--primary', '20 90% 55%');
  const secondary = readCssHslVar('--secondary', '30 40% 94%');
  const background = readCssHslVar('--background', '35 100% 98%');
  const muted = readCssHslVar('--muted', '30 25% 93%');

  const p = hslToRgb(primary);
  const s = hslToRgb(secondary);
  const b = hslToRgb(background);
  const m = hslToRgb(muted);

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, rgb(b.r, b.g, b.b));
  bg.addColorStop(0.55, rgb(s.r, s.g, s.b));
  bg.addColorStop(1, rgb(m.r, m.g, m.b));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const pad = isStory ? 56 : 44;
  let y = pad;

  // Top badge
  const badgeH = 52;
  ctx.fillStyle = rgb(255, 255, 255, 0.7);
  roundRect(ctx, pad, y, W - pad * 2, badgeH, 18);
  ctx.fill();

  ctx.font = `900 ${isStory ? 26 : 22}px Nunito, ui-sans-serif, system-ui`;
  ctx.fillStyle = rgb(p.r, p.g, p.b);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.title, pad + 18, y + badgeH / 2 + 1);

  y += badgeH + (isStory ? 48 : 34);

  // Hero headline
  ctx.font = `900 ${isStory ? 56 : 44}px Nunito, ui-sans-serif, system-ui`;
  ctx.fillStyle = rgb(p.r, p.g, p.b);
  ctx.textBaseline = 'top';
  wrapText(ctx, 'Tell me your side.', pad, y, W - pad * 2, isStory ? 62 : 52, 2);
  y += isStory ? 140 : 110;

  // Share text card
  const cardW = W - pad * 2;
  const cardH = isStory ? 320 : 240;
  ctx.fillStyle = rgb(255, 255, 255, 0.72);
  roundRect(ctx, pad, y, cardW, cardH, 26);
  ctx.fill();

  // Left accent
  ctx.fillStyle = rgb(p.r, p.g, p.b);
  roundRect(ctx, pad, y, 6, cardH, 3);
  ctx.fill();

  ctx.fillStyle = rgb(20, 20, 20, 0.82);
  ctx.font = `600 ${isStory ? 20 : 18}px Nunito, ui-sans-serif, system-ui`;
  ctx.textAlign = 'left';
  wrapText(ctx, opts.shareText, pad + 26, y + 38, cardW - 52, isStory ? 30 : 28, isStory ? 7 : 6);

  y += cardH + (isStory ? 54 : 44);

  // Link bar
  const linkBarH = 64;
  ctx.fillStyle = rgb(255, 255, 255, 0.75);
  roundRect(ctx, pad, y, cardW, linkBarH, linkBarH / 2);
  ctx.fill();

  ctx.font = `700 ${isStory ? 18 : 16}px Nunito, ui-sans-serif, system-ui`;
  ctx.fillStyle = rgb(20, 20, 20, 0.7);
  ctx.textBaseline = 'middle';
  const linkText = opts.shareLink.length > 44 ? `${opts.shareLink.slice(0, 44)}…` : opts.shareLink;
  ctx.fillText(linkText, pad + 22, y + linkBarH / 2 + 1);

  // Bottom CTA
  const ctaH = isStory ? 70 : 58;
  const ctaY = H - pad - ctaH;
  const cta = ctx.createLinearGradient(pad, ctaY, W - pad, ctaY);
  cta.addColorStop(0, rgb(p.r, p.g, p.b));
  // A slightly shifted hue for depth
  const p2 = hslToRgb({ h: primary.h + 18, s: primary.s, l: Math.max(30, primary.l - 6) });
  cta.addColorStop(1, rgb(p2.r, p2.g, p2.b));
  ctx.fillStyle = cta;
  roundRect(ctx, pad, ctaY, W - pad * 2, ctaH, ctaH / 2);
  ctx.fill();

  ctx.fillStyle = rgb(255, 255, 255);
  ctx.font = `900 ${isStory ? 24 : 20}px Nunito, ui-sans-serif, system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText('Open link to write your side →', W / 2, ctaY + ctaH / 2 + (isStory ? 9 : 7));

  return canvas;
}

const InviteShareCard = ({ open, onClose, shareLink, shareText, title }: InviteShareCardProps) => {
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<CardFormat>('story');
  const [rendering, setRendering] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const resolvedTitle = useMemo(() => title || t('share.title') || 'Verdikt', [title, t]);
  const resolvedShareText = useMemo(
    () => shareText || t('partner.share_text') || 'Open this link and tell your side of the story.',
    [shareText, t],
  );

  const generateCard = useCallback(async () => {
    setRendering(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = drawInviteCardToCanvas(format, {
        title: resolvedTitle,
        shareText: resolvedShareText,
        shareLink,
      });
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
  }, [format, resolvedTitle, resolvedShareText, shareLink, t, toast]);

  useEffect(() => {
    if (!open) return;
    setImageBlob(null);
    setImageUrl(null);
    const timer = setTimeout(generateCard, 100);
    return () => clearTimeout(timer);
  }, [open, format, generateCard]);

  const handleClose = () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setImageBlob(null);
    onClose();
  };

  const handleSaveImage = async () => {
    if (!imageBlob) return;
    try {
      const url = URL.createObjectURL(imageBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `verdikt-invite-${format}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: t('share.image_saved') || 'Image saved' });
    } catch {
      toast({ title: t('share.image_failed') || 'Could not save image', variant: 'destructive' });
    }
  };

  const handleShareImage = async () => {
    if (!imageBlob) return;
    try {
      const file = new File([imageBlob], `verdikt-invite-${format}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: resolvedTitle,
          text: resolvedShareText,
          url: shareLink,
          files: [file],
        });
        return;
      }

      if (navigator.share) {
        await navigator.share({ title: resolvedTitle, text: resolvedShareText, url: shareLink });
        return;
      }

      await handleSaveImage();
    } catch {
      /* user cancelled */
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({ title: '🔗 ' + (t('share.copied') || 'Copied') });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose();
      }}
    >
      <DialogContent className="max-w-sm rounded-3xl p-5">
        <DialogHeader>
          <DialogTitle className="font-display text-base">{t('share.more_ways') || 'More ways to share'}</DialogTitle>
          <DialogDescription className="font-body text-xs">
            {t('share.more_desc') || 'Generate a shareable card (image) and send it anywhere.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          {([
            { key: 'story' as const, label: t('share.story_format') || 'Story' },
            { key: 'square' as const, label: t('share.square_format') || 'Square' },
          ] as const).map((f) => (
            <button
              key={f.key}
              onClick={() => setFormat(f.key)}
              className={
                'flex-1 py-2.5 rounded-xl text-sm font-bold transition-colors border-2 ' +
                (format === f.key
                  ? 'bg-accent border-primary text-foreground'
                  : 'bg-secondary border-border text-muted-foreground hover:bg-accent')
              }
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {rendering && !imageUrl && (
            <div className="flex items-center justify-center py-10">
              <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {imageUrl && (
            <img
              src={imageUrl}
              alt="Invite share card"
              className="w-full rounded-2xl border border-border"
              loading="lazy"
            />
          )}
        </div>

        <div className="mt-4 space-y-3">
          <button
            onClick={handleShareImage}
            disabled={!imageBlob}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-primary-foreground font-bold text-sm disabled:opacity-50 btn-3d"
            style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
          >
            <Share2 className="w-4 h-4" />
            {t('share.share_btn') || 'Share'}
          </button>

          <div className="flex gap-3">
            <button
              onClick={handleSaveImage}
              disabled={!imageBlob}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm bg-secondary border-2 border-border hover:bg-accent transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {t('share.save_btn') || 'Save'}
            </button>
            <button
              onClick={handleCopyLink}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm bg-secondary border-2 border-border hover:bg-accent transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
              {copied ? t('share.copied') || 'Copied' : t('share.copy_link') || 'Copy link'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InviteShareCard;
