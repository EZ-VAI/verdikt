import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Share2, Copy, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface InviteShareCardProps {
  open: boolean;
  onClose: () => void;
  shareLink: string;
  shareText?: string;
  title?: string;
}

type CardFormat = 'story' | 'square';
type InviteStyle = 'playful' | 'urgent' | 'minimal';

const STYLES: { key: InviteStyle; label: string; labelZh: string }[] = [
  { key: 'playful', label: 'Playful', labelZh: '可爱' },
  { key: 'urgent', label: 'Dramatic', labelZh: '紧急' },
  { key: 'minimal', label: 'Clean', labelZh: '简洁' },
];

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

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines?: number): number {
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

// ── Style: Playful ──
function drawPlayful(ctx: CanvasRenderingContext2D, W: number, H: number, opts: { title: string; shareText: string; shareLink: string }) {
  // Warm gradient bg
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFF5EB');
  bg.addColorStop(0.5, '#FFE8D6');
  bg.addColorStop(1, '#FFDDC1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Scatter decorative dots
  const dots = [
    { x: W * 0.15, y: H * 0.08, r: 12, c: '#FF416C40' },
    { x: W * 0.85, y: H * 0.12, r: 18, c: '#FF6B3540' },
    { x: W * 0.1, y: H * 0.85, r: 14, c: '#FF416C30' },
    { x: W * 0.9, y: H * 0.75, r: 10, c: '#FF6B3530' },
  ];
  dots.forEach(d => {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = d.c;
    ctx.fill();
  });

  const pad = 56;
  const isStory = H > W;
  let y = isStory ? H * 0.18 : H * 0.15;

  // Emoji
  ctx.font = `${isStory ? 64 : 48}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('⚖️', W / 2, y);
  y += isStory ? 90 : 70;

  // Headline
  ctx.font = `900 ${isStory ? 52 : 40}px Nunito, system-ui`;
  ctx.fillStyle = '#2C1810';
  ctx.textAlign = 'center';
  y = wrapText(ctx, "I need your side of the story.", W / 2, y, W - pad * 2, isStory ? 60 : 48, 3);
  y += isStory ? 30 : 20;

  // Share text card
  const cardW = W - pad * 2;
  const cardH = isStory ? 200 : 150;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  roundRect(ctx, pad, y, cardW, cardH, 24);
  ctx.fill();

  ctx.font = `600 ${isStory ? 20 : 17}px Nunito, system-ui`;
  ctx.fillStyle = '#555';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  wrapText(ctx, opts.shareText, pad + 24, y + 28, cardW - 48, isStory ? 30 : 26, isStory ? 5 : 4);
  y += cardH + (isStory ? 40 : 30);

  // CTA
  const ctaH = isStory ? 68 : 56;
  const cta = ctx.createLinearGradient(pad, y, W - pad, y);
  cta.addColorStop(0, '#FF416C');
  cta.addColorStop(1, '#FF6B35');
  ctx.fillStyle = cta;
  roundRect(ctx, pad, y, W - pad * 2, ctaH, ctaH / 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${isStory ? 22 : 18}px Nunito, system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Tap to tell your side →', W / 2, y + ctaH / 2);

  // Branding
  ctx.fillStyle = '#CCBBAA';
  ctx.font = `700 ${isStory ? 16 : 14}px Nunito, system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('verdikt.app', W / 2, H - 32);
}

// ── Style: Urgent / Dramatic ──
function drawUrgent(ctx: CanvasRenderingContext2D, W: number, H: number, opts: { title: string; shareText: string; shareLink: string }) {
  // Dark dramatic bg
  const bg = ctx.createLinearGradient(0, 0, W * 0.3, H);
  bg.addColorStop(0, '#1A0A0A');
  bg.addColorStop(0.5, '#2A0F0F');
  bg.addColorStop(1, '#1A0A0A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Red accent line at top
  const accent = ctx.createLinearGradient(0, 0, W, 0);
  accent.addColorStop(0, '#FF416C00');
  accent.addColorStop(0.5, '#FF416C');
  accent.addColorStop(1, '#FF416C00');
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 3);

  const pad = 56;
  const isStory = H > W;
  let y = isStory ? H * 0.22 : H * 0.18;

  // Badge
  ctx.fillStyle = 'rgba(255,65,108,0.15)';
  const badgeW = 220;
  roundRect(ctx, (W - badgeW) / 2, y, badgeW, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#FF416C';
  ctx.font = `800 14px Nunito, system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('YOU\'VE BEEN SUMMONED', W / 2, y + 20);
  y += 70;

  // Headline
  ctx.font = `900 ${isStory ? 54 : 42}px Nunito, system-ui`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  y = wrapText(ctx, "Your side is needed.", W / 2, y, W - pad * 2, isStory ? 62 : 50, 2);
  y += isStory ? 24 : 16;

  // Subtext
  ctx.font = `600 ${isStory ? 20 : 17}px Nunito, system-ui`;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  y = wrapText(ctx, opts.shareText, W / 2, y, W - pad * 2, isStory ? 30 : 26, 4);
  y += isStory ? 50 : 36;

  // CTA
  const ctaH = isStory ? 68 : 56;
  const cta = ctx.createLinearGradient(pad, y, W - pad, y);
  cta.addColorStop(0, '#FF416C');
  cta.addColorStop(1, '#FF6B35');
  ctx.fillStyle = cta;
  roundRect(ctx, pad, y, W - pad * 2, ctaH, ctaH / 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${isStory ? 22 : 18}px Nunito, system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Tell Your Side →', W / 2, y + ctaH / 2);

  // Branding
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.font = `700 ${isStory ? 16 : 14}px Nunito, system-ui`;
  ctx.textBaseline = 'bottom';
  ctx.fillText('verdikt.app', W / 2, H - 32);
}

// ── Style: Minimal / Clean ──
function drawMinimal(ctx: CanvasRenderingContext2D, W: number, H: number, opts: { title: string; shareText: string; shareLink: string }) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const pad = 56;
  const isStory = H > W;
  let y = isStory ? H * 0.25 : H * 0.2;

  // Thin accent line
  ctx.fillStyle = '#FF416C';
  ctx.fillRect(pad, y, 40, 4);
  y += 30;

  // Headline
  ctx.font = `900 ${isStory ? 48 : 38}px Nunito, system-ui`;
  ctx.fillStyle = '#1A1A1A';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  y = wrapText(ctx, "Tell me your side.", pad, y, W - pad * 2, isStory ? 56 : 46, 2);
  y += isStory ? 20 : 14;

  // Share text
  ctx.font = `500 ${isStory ? 20 : 17}px Nunito, system-ui`;
  ctx.fillStyle = '#888';
  y = wrapText(ctx, opts.shareText, pad, y, W - pad * 2, isStory ? 30 : 26, 4);
  y += isStory ? 40 : 28;

  // Link pill
  const linkH = 52;
  ctx.fillStyle = '#F5F5F5';
  roundRect(ctx, pad, y, W - pad * 2, linkH, linkH / 2);
  ctx.fill();
  ctx.font = `600 ${isStory ? 16 : 14}px Nunito, system-ui`;
  ctx.fillStyle = '#999';
  ctx.textBaseline = 'middle';
  const linkText = opts.shareLink.length > 40 ? opts.shareLink.slice(0, 40) + '…' : opts.shareLink;
  ctx.fillText(linkText, pad + 20, y + linkH / 2);

  // Branding
  ctx.fillStyle = '#DDD';
  ctx.font = `700 ${isStory ? 16 : 14}px Nunito, system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('verdikt.app', W / 2, H - 32);
}

function drawInviteCard(style: InviteStyle, format: CardFormat, opts: { title: string; shareText: string; shareLink: string }): HTMLCanvasElement {
  const W = 720;
  const H = format === 'story' ? 1280 : 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  if (style === 'playful') drawPlayful(ctx, W, H, opts);
  else if (style === 'urgent') drawUrgent(ctx, W, H, opts);
  else drawMinimal(ctx, W, H, opts);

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
  const resolvedShareText = useMemo(
    () => shareText || t('partner.share_text') || 'Open this link and tell your side of the story.',
    [shareText, t],
  );

  const generateCard = useCallback(async () => {
    setRendering(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = drawInviteCard(style, format, {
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
  }, [format, style, resolvedTitle, resolvedShareText, shareLink, t, toast]);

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
        await navigator.share({ title: resolvedTitle, text: resolvedShareText, url: shareLink, files: [file] });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: resolvedTitle, text: resolvedShareText, url: shareLink });
        return;
      }
      await handleSaveImage();
    } catch { /* cancelled */ }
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
            className="w-full max-w-sm bg-background"
            style={{ borderRadius: '24px', padding: '20px', maxHeight: '90vh', overflow: 'auto' }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-lg font-extrabold text-foreground">
                {t('partner.share_card') || 'Share as a Card'}
              </h3>
              <button onClick={handleClose} className="p-1">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* Style selector */}
            <div className="flex gap-1.5 mb-3">
              {STYLES.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setStyle(s.key)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold transition-all"
                  style={{
                    background: style === s.key ? 'linear-gradient(135deg, #FF416C, #FF6B35)' : undefined,
                    color: style === s.key ? 'white' : '#999',
                    fontFamily: 'Nunito, sans-serif',
                  }}
                  {...(style !== s.key ? { className: 'flex-1 py-2 rounded-xl text-xs font-bold transition-all bg-muted' } : {})}
                >
                  {isZh ? s.labelZh : s.label}
                </button>
              ))}
            </div>

            {/* Format toggle */}
            <div className="flex gap-1.5 mb-4">
              {([
                { key: 'story' as CardFormat, label: isZh ? '长图' : 'Story' },
                { key: 'square' as CardFormat, label: isZh ? '方图' : 'Square' },
              ]).map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFormat(f.key)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                    format === f.key ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Preview */}
            {rendering && !imageUrl && (
              <div className="flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Invite card"
                className="w-full rounded-2xl mb-4 border border-border"
                style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
              />
            )}

            {/* Actions */}
            <div className="space-y-3">
              <button
                onClick={handleShareImage}
                disabled={!imageBlob}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm text-primary-foreground disabled:opacity-50 btn-3d"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
              >
                <Share2 className="w-4 h-4" />
                {t('share.share_btn') || 'Share'}
              </button>
              <div className="flex gap-3">
                <button
                  onClick={handleSaveImage}
                  disabled={!imageBlob}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm bg-secondary border-2 border-border disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  {t('share.save_btn') || 'Save'}
                </button>
                <button
                  onClick={handleCopyLink}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm bg-secondary border-2 border-border"
                >
                  {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                  {copied ? t('share.copied') || 'Copied' : t('share.copy_link') || 'Copy link'}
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
