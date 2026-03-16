import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Share2, Copy, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

type CardFormat = 'story' | 'square';
type InviteStyle = 'playful' | 'urgent' | 'minimal';

interface InviteShareCardProps {
  open: boolean;
  onClose: () => void;
  shareLink: string;
  shareText?: string;
  title?: string;
}

interface InviteCardCopy {
  eyebrow: string;
  headline: string;
  supporting: string;
  cta: string;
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
  { key: 'urgent', label: 'Dramatic', labelZh: '戏剧感' },
  { key: 'minimal', label: 'Clean', labelZh: '简洁' },
];

const STYLE_THEMES: Record<InviteStyle, InviteTheme> = {
  playful: {
    background: '#fff2e8',
    panel: 'rgba(255, 251, 247, 0.92)',
    panelStroke: 'rgba(143, 63, 18, 0.14)',
    headline: '#342018',
    supporting: '#6b4a39',
    brand: 'rgba(82, 47, 29, 0.58)',
    badgeFill: 'rgba(255, 255, 255, 0.88)',
    badgeStroke: 'rgba(143, 63, 18, 0.12)',
    badgeText: '#7b4b36',
    ctaFill: '#8f3f12',
    ctaText: '#fffaf5',
    orbA: 'rgba(244, 163, 116, 0.35)',
    orbB: 'rgba(221, 107, 32, 0.18)',
    orbC: 'rgba(252, 225, 191, 0.62)',
  },
  urgent: {
    background: '#1e1616',
    panel: 'rgba(39, 28, 28, 0.9)',
    panelStroke: 'rgba(255, 220, 204, 0.08)',
    headline: '#fff5ef',
    supporting: 'rgba(255, 235, 224, 0.76)',
    brand: 'rgba(255, 235, 224, 0.46)',
    badgeFill: 'rgba(255, 255, 255, 0.06)',
    badgeStroke: 'rgba(255, 235, 224, 0.1)',
    badgeText: '#ffd8c1',
    ctaFill: '#f3d2bf',
    ctaText: '#2f1713',
    orbA: 'rgba(145, 58, 36, 0.32)',
    orbB: 'rgba(255, 197, 169, 0.12)',
    orbC: 'rgba(92, 48, 39, 0.3)',
  },
  minimal: {
    background: '#f6f3ee',
    panel: 'rgba(255, 255, 255, 0.96)',
    panelStroke: 'rgba(38, 32, 26, 0.08)',
    headline: '#201913',
    supporting: '#5e564f',
    brand: 'rgba(63, 56, 48, 0.5)',
    badgeFill: 'rgba(245, 240, 233, 0.98)',
    badgeStroke: 'rgba(38, 32, 26, 0.08)',
    badgeText: '#5e564f',
    ctaFill: '#201913',
    ctaText: '#fffdf9',
    orbA: 'rgba(232, 221, 207, 0.8)',
    orbB: 'rgba(214, 204, 190, 0.55)',
    orbC: 'rgba(248, 245, 240, 0.95)',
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
      eyebrow: '在下判决前',
      headline: '在做出 verdict 之前，你的版本也很重要。',
      supporting: 'Verdikt 会先听完双方，再做判断。',
      cta: '点这里，说说你的想法 →',
    };
  }

  return {
    eyebrow: 'Before the verdict',
    headline: 'Before the verdict, your side matters too.',
    supporting: 'Verdikt listens to both sides before deciding.',
    cta: 'Tap to tell your side →',
  };
}

function drawBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number, theme: InviteTheme) {
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, theme.background);
  gradient.addColorStop(1, theme.orbC);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  const orbs = [
    { x: W * 0.18, y: H * 0.18, r: W * 0.2, fill: theme.orbA },
    { x: W * 0.86, y: H * 0.16, r: W * 0.16, fill: theme.orbB },
    { x: W * 0.82, y: H * 0.84, r: W * 0.22, fill: theme.orbA },
    { x: W * 0.14, y: H * 0.82, r: W * 0.15, fill: theme.orbB },
  ];

  for (const orb of orbs) {
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
    ctx.fillStyle = orb.fill;
    ctx.fill();
  }
}

function drawJudgeBadge(ctx: CanvasRenderingContext2D, x: number, y: number, theme: InviteTheme, isStory: boolean) {
  const size = isStory ? 92 : 76;
  const radius = size / 2;

  ctx.beginPath();
  ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
  ctx.fillStyle = theme.badgeFill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.badgeStroke;
  ctx.stroke();

  ctx.font = `${isStory ? 38 : 30}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.badgeText;
  ctx.fillText('⚖', x + radius, y + radius + 2);
}

function drawInviteCard(style: InviteStyle, format: CardFormat, copy: InviteCardCopy): HTMLCanvasElement {
  const W = 720;
  const H = format === 'story' ? 1280 : 720;
  const isStory = H > W;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  if (!ctx) return canvas;

  const theme = STYLE_THEMES[style];
  const pad = isStory ? 56 : 48;
  const panelW = W - pad * 2;
  const panelH = isStory ? 760 : 450;
  const panelX = pad;
  const panelY = isStory ? 188 : 138;

  drawBackdrop(ctx, W, H, theme);

  roundRect(ctx, panelX, panelY, panelW, panelH, isStory ? 42 : 34);
  ctx.fillStyle = theme.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.panelStroke;
  ctx.stroke();

  let y = panelY + (isStory ? 52 : 40);
  drawJudgeBadge(ctx, panelX + (isStory ? 44 : 36), y, theme, isStory);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.badgeText;
  ctx.font = `700 ${isStory ? 20 : 17}px Nunito, system-ui`;
  ctx.fillText(copy.eyebrow, panelX + (isStory ? 156 : 128), y + (isStory ? 32 : 28));

  y += isStory ? 132 : 108;

  ctx.textBaseline = 'top';
  ctx.fillStyle = theme.headline;
  ctx.font = `900 ${isStory ? 56 : 40}px Nunito, system-ui`;
  y = wrapText(ctx, copy.headline, panelX + (isStory ? 44 : 36), y, panelW - (isStory ? 88 : 72), isStory ? 64 : 46, 3);

  y += isStory ? 18 : 12;

  ctx.fillStyle = theme.supporting;
  ctx.font = `600 ${isStory ? 24 : 18}px Nunito, system-ui`;
  y = wrapText(ctx, copy.supporting, panelX + (isStory ? 44 : 36), y, panelW - (isStory ? 88 : 72), isStory ? 36 : 28, 3);

  const ctaH = isStory ? 86 : 68;
  const ctaW = panelW - (isStory ? 88 : 72);
  const ctaX = panelX + (isStory ? 44 : 36);
  const ctaY = panelY + panelH - (isStory ? 152 : 112);

  roundRect(ctx, ctaX, ctaY, ctaW, ctaH, ctaH / 2);
  ctx.fillStyle = theme.ctaFill;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.ctaText;
  ctx.font = `800 ${isStory ? 24 : 19}px Nunito, system-ui`;
  ctx.fillText(copy.cta, ctaX + ctaW / 2, ctaY + ctaH / 2 + 1);

  ctx.fillStyle = theme.brand;
  ctx.font = `700 ${isStory ? 18 : 15}px Nunito, system-ui`;
  ctx.fillText('Shared via Verdikt', W / 2, H - (isStory ? 44 : 32));

  return canvas;
}

const InviteShareCard = ({ open, onClose, shareLink, shareText, title }: InviteShareCardProps) => {
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<CardFormat>('story');
  const [style, setStyle] = useState<InviteStyle>('playful');
  const [rendering, setRendering] = useState(false);
  const { toast } = useToast();
  const { t, lang } = useLanguage();
  const isZh = lang === 'zh';

  const resolvedTitle = useMemo(() => title || t('share.title') || 'Verdikt', [title, t]);
  const copy = useMemo(() => getInviteCopy(isZh), [isZh]);
  const shareMessage = useMemo(
    () => shareText || `${copy.headline} ${shareLink}`,
    [copy.headline, shareLink, shareText],
  );

  const generateCard = useCallback(async () => {
    setRendering(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = drawInviteCard(style, format, copy);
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
  }, [copy, format, style, t, toast]);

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
        await navigator.share({ files: [file] });
        toast({ title: t('share.copied') || 'Shared' });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text: shareMessage });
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
            className="w-full max-w-sm overflow-auto rounded-[24px] bg-background p-5"
            style={{ maxHeight: '90vh' }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-foreground">
                {t('partner.share_card') || 'Share as a Card'}
              </h3>
              <button onClick={handleClose} className="p-1">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="mb-2 rounded-2xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              {isZh
                ? '发送的是卡片本身，不会再附带额外的预览卡。'
                : 'This shares the card itself, without stacking an extra link preview underneath.'}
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
                className="mb-4 w-full rounded-2xl border border-border"
                style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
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
                  {t('share.share_btn') || 'Share'}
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
