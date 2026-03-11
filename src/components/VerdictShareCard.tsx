import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share2, X, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { normalizePercents } from '@/lib/utils';

const SIDE_A_COLOR = '#FF416C';
const SIDE_B_COLOR = '#9B7FE8';

interface VerdictShareCardProps {
  open: boolean;
  onClose: () => void;
  caseData: any;
}

function extractFirstSentence(raw?: string | null): string {
  if (!raw) return '';
  const plain = raw.replace(/^[-*#]+\s*/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim();
  const match = plain.match(/^[^.!?]+[.!?]/);
  return match ? match[0] : plain.slice(0, 90) + (plain.length > 90 ? '…' : '');
}

type CardFormat = 'story' | 'square';

// Pure Canvas drawing — no html2canvas dependency
function drawCardToCanvas(
  format: CardFormat,
  caseData: any,
  confidenceLabel: string,
): HTMLCanvasElement {
  const isStory = format === 'story';
  const W = 720;
  const H = isStory ? 1280 : 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const scale = 2; // built into W/H already

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W * 0.3, H);
  bg.addColorStop(0, '#FFFBF5');
  bg.addColorStop(0.5, '#FFF0E0');
  bg.addColorStop(1, '#FFE8D6');
  ctx.fillStyle = bg;
  roundRect(ctx, 0, 0, W, H, 0);
  ctx.fill();

  // Decorative circles
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = SIDE_A_COLOR;
  ctx.beginPath();
  ctx.arc(W + 60, -60, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SIDE_B_COLOR;
  ctx.beginPath();
  ctx.arc(-40, H + 40, 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const pad = isStory ? 56 : 48;
  let y = pad;

  // Logo icon
  const iconSize = isStory ? 72 : 60;
  const logoGrad = ctx.createLinearGradient(pad, y, pad + iconSize, y + iconSize);
  logoGrad.addColorStop(0, '#FF416C');
  logoGrad.addColorStop(1, '#FF6B35');
  ctx.fillStyle = logoGrad;
  roundRect(ctx, pad, y, iconSize, iconSize, 16);
  ctx.fill();
  // Cat emoji in icon
  ctx.font = `${isStory ? 40 : 34}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('🐱', pad + iconSize / 2, y + iconSize / 2 + 2);

  // "Verdikt" text
  const textX = pad + iconSize + 16;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `900 ${isStory ? 36 : 30}px Nunito, sans-serif`;
  ctx.fillStyle = SIDE_A_COLOR;
  ctx.fillText('Verdikt', textX, y + 4);
  ctx.font = `600 ${isStory ? 16 : 14}px Nunito, sans-serif`;
  ctx.fillStyle = '#999999';
  ctx.fillText('THE CAT HAS DECIDED', textX, y + (isStory ? 44 : 38));

  y += iconSize + (isStory ? 60 : 40);

  // Topic
  const topic = caseData?.topic;
  if (topic) {
    ctx.font = `700 ${isStory ? 20 : 18}px Nunito, sans-serif`;
    ctx.fillStyle = SIDE_A_COLOR;
    ctx.letterSpacing = '1px';
    ctx.fillText(`Re: ${topic}`.toUpperCase(), pad, y);
    y += isStory ? 40 : 32;
  }

  // IRON LAW: normalize percentages
  const [normA, normB] = normalizePercents(caseData?.side_a_percentage || 0, caseData?.side_b_percentage || 0);
  const sideAWins = normA >= normB;
  const isTie = normA === normB;
  const winnerName = isTie ? null : (sideAWins ? caseData?.side_a_name : caseData?.side_b_name);
  const headline = isTie ? 'You Tied!' : `${winnerName} wins.`;

  ctx.font = `900 ${isStory ? 56 : 44}px Nunito, sans-serif`;
  const headGrad = ctx.createLinearGradient(pad, y, pad + 300, y + 60);
  if (isTie) {
    headGrad.addColorStop(0, '#FF416C');
    headGrad.addColorStop(1, '#9B7FE8');
  } else {
    headGrad.addColorStop(0, '#FF416C');
    headGrad.addColorStop(1, '#FF6B35');
  }
  ctx.fillStyle = headGrad;
  ctx.fillText(headline, pad, y);
  y += isStory ? 80 : 64;

  // Score pills
  const pillH = isStory ? 60 : 50;
  const pillW = isStory ? 140 : 120;
  const pillY = y;
  const pillR = pillH / 2;

  // Side A pill
  ctx.globalAlpha = sideAWins || isTie ? 1 : 0.3;
  ctx.fillStyle = SIDE_A_COLOR;
  roundRect(ctx, pad, pillY, pillW, pillH, pillR);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isStory ? 28 : 24}px Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`${caseData?.side_a_percentage || 50}%`, pad + pillW / 2, pillY + pillH / 2 + (isStory ? 10 : 8));

  // Lightning
  ctx.font = `${isStory ? 32 : 28}px serif`;
  ctx.fillText('⚡', pad + pillW + 24, pillY + pillH / 2 + 10);

  // Side B pill
  const bX = pad + pillW + 48;
  ctx.globalAlpha = !sideAWins || isTie ? 1 : 0.3;
  ctx.fillStyle = SIDE_B_COLOR;
  roundRect(ctx, bX, pillY, pillW, pillH, pillR);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isStory ? 28 : 24}px Nunito, sans-serif`;
  ctx.fillText(`${caseData?.side_b_percentage || 50}%`, bX + pillW / 2, pillY + pillH / 2 + (isStory ? 10 : 8));

  // Names under pills
  ctx.font = `600 ${isStory ? 16 : 14}px Nunito, sans-serif`;
  ctx.fillStyle = '#999999';
  ctx.fillText(caseData?.side_a_name || 'A', pad + pillW / 2, pillY + pillH + 22);
  ctx.fillText(caseData?.side_b_name || 'B', bX + pillW / 2, pillY + pillH + 22);

  y = pillY + pillH + 50;

  // Confidence badge
  const confidence = Math.max(caseData?.side_a_percentage || 0, caseData?.side_b_percentage || 0);
  if (!isTie && confidence >= 60) {
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    const badgeText = `🔥 ${confidence}% ${confidenceLabel}`;
    ctx.font = `700 ${isStory ? 18 : 16}px Nunito, sans-serif`;
    const tw = ctx.measureText(badgeText).width;
    roundRect(ctx, pad, y, tw + 28, 40, 20);
    ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0.06)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#333333';
    ctx.fillText(badgeText, pad + 14, y + 27);
    ctx.shadowBlur = 0;
    y += 56;
  }

  // Summary (story only)
  if (isStory) {
    const summaryLine = extractFirstSentence(caseData?.explanation);
    if (summaryLine) {
      const winnerColor = isTie ? '#999999' : (sideAWins ? SIDE_A_COLOR : SIDE_B_COLOR);
      ctx.fillStyle = 'rgba(255,255,255,0.56)';
      const summaryW = W - pad * 2;
      roundRect(ctx, pad, y, summaryW, 90, 20);
      ctx.fill();
      // Left border
      ctx.fillStyle = winnerColor;
      roundRect(ctx, pad, y, 4, 90, 2);
      ctx.fill();
      // Text
      ctx.fillStyle = '#555555';
      ctx.font = `400 ${18}px Nunito, sans-serif`;
      ctx.textAlign = 'left';
      wrapText(ctx, `"${summaryLine}"`, pad + 24, y + 30, summaryW - 48, 26);
    }
  }

  // Bottom CTA
  const ctaH = isStory ? 64 : 52;
  const ctaY = H - pad - ctaH;
  const ctaGrad = ctx.createLinearGradient(pad, ctaY, W - pad, ctaY);
  ctaGrad.addColorStop(0, '#FF416C');
  ctaGrad.addColorStop(1, '#FF6B35');
  ctx.fillStyle = ctaGrad;
  roundRect(ctx, pad, ctaY, W - pad * 2, ctaH, ctaH / 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isStory ? 24 : 20}px Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('Settle YOUR argument → verdikt.app', W / 2, ctaY + ctaH / 2 + (isStory ? 8 : 7));

  return canvas;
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line + word + ' ';
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line.trim(), x, cy);
      line = word + ' ';
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line.trim()) ctx.fillText(line.trim(), x, cy);
}

const VerdictShareCard = ({ open, onClose, caseData }: VerdictShareCardProps) => {
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<CardFormat>('story');
  const [rendering, setRendering] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const sideAWins = (caseData?.side_a_percentage || 0) >= (caseData?.side_b_percentage || 0);
  const isTie = (caseData?.side_a_percentage || 0) === (caseData?.side_b_percentage || 0);
  const winnerName = isTie ? null : (sideAWins ? caseData?.side_a_name : caseData?.side_b_name);
  const confidence = Math.max(caseData?.side_a_percentage || 0, caseData?.side_b_percentage || 0);

  const generateCard = useCallback(async () => {
    setRendering(true);
    try {
      // Wait for fonts
      if (document.fonts?.ready) await document.fonts.ready;

      const canvas = drawCardToCanvas(format, caseData, t('share.confidence'));
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        setImageBlob(blob);
        setImageUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      } else {
        throw new Error('toBlob failed');
      }
    } catch (err) {
      console.error('Card generation error:', err);
      toast({ title: t('share.image_failed'), variant: 'destructive' });
    } finally {
      setRendering(false);
    }
  }, [format, caseData, t, toast]);

  useEffect(() => {
    if (open) {
      setImageBlob(null);
      setImageUrl(null);
      const timer = setTimeout(generateCard, 100);
      return () => clearTimeout(timer);
    }
  }, [open, format, generateCard]);

  const handleSaveImage = async () => {
    if (!imageBlob) return;
    try {
      const url = URL.createObjectURL(imageBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `verdikt-${format}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: t('share.image_saved') });
    } catch {
      toast({ title: t('share.image_failed'), variant: 'destructive' });
    }
  };

  const handleShareImage = async () => {
    if (!imageBlob) return;
    const shareUrl = window.location.href;

    try {
      const file = new File([imageBlob], `verdikt-${format}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'Verdikt — the cat has decided 🐱⚖️',
          text: isTie
            ? `It's a tie! Both sides got ${caseData?.side_a_percentage}%. Settle YOUR argument → verdikt.app`
            : `${winnerName} wins with ${confidence}%! The cat has spoken. Settle YOUR argument → verdikt.app`,
          url: shareUrl,
          files: [file],
        });
        return;
      }

      if (navigator.share) {
        await navigator.share({
          title: 'Verdikt — the cat has decided 🐱⚖️',
          text: isTie
            ? `It's a tie! Both sides got ${caseData?.side_a_percentage}%. Settle YOUR argument → verdikt.app`
            : `${winnerName} wins with ${confidence}%! The cat has spoken. Settle YOUR argument → verdikt.app`,
          url: shareUrl,
        });
        return;
      }

      handleSaveImage();
    } catch {
      /* user cancelled */
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast({ title: '🔗 ' + t('share.copied') });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setImageBlob(null);
    onClose();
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
            className="w-full max-w-sm"
            style={{ background: '#FFFBF5', borderRadius: '24px', padding: '20px', maxHeight: '90vh', overflow: 'auto' }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 18, color: '#1A1A1A' }}>
                {t('share.verdict_title')}
              </h3>
              <button onClick={handleClose} className="p-1">
                <X className="w-5 h-5" style={{ color: '#999' }} />
              </button>
            </div>

            {/* Format toggle */}
            <div className="flex gap-2 mb-4">
              {([
                { key: 'story' as CardFormat, label: t('share.story_format'), icon: '📱' },
                { key: 'square' as CardFormat, label: t('share.square_format'), icon: '⬜' },
              ]).map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFormat(f.key)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
                  style={{
                    background: format === f.key ? 'linear-gradient(135deg, #FF416C, #FF6B35)' : '#F5F5F5',
                    color: format === f.key ? 'white' : '#999',
                    fontFamily: 'Nunito, sans-serif',
                  }}
                >
                  {f.icon} {f.label}
                </button>
              ))}
            </div>

            {/* Preview */}
            {rendering && !imageUrl && (
              <div className="flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#FF416C', borderTopColor: 'transparent' }} />
              </div>
            )}

            {imageUrl && (
              <img
                src={imageUrl}
                alt="Verdict card"
                className="w-full rounded-2xl mb-4"
                style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
              />
            )}

            {/* Action buttons */}
            <div className="space-y-3">
              <button
                onClick={handleShareImage}
                disabled={!imageBlob}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm text-white disabled:opacity-50"
                style={{
                  background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                  fontFamily: 'Nunito, sans-serif',
                }}
              >
                <Share2 className="w-4 h-4" />
                {t('share.share_btn')}
              </button>

              <div className="flex gap-3">
                <button
                  onClick={handleSaveImage}
                  disabled={!imageBlob}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm disabled:opacity-50"
                  style={{
                    background: '#FFFFFF',
                    border: '2px solid #E5E5E5',
                    color: '#1A1A1A',
                    fontFamily: 'Nunito, sans-serif',
                  }}
                >
                  <Download className="w-4 h-4" />
                  {t('share.save_btn')}
                </button>
                <button
                  onClick={handleCopyLink}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm"
                  style={{
                    background: '#FFFFFF',
                    border: '2px solid #E5E5E5',
                    color: '#1A1A1A',
                    fontFamily: 'Nunito, sans-serif',
                  }}
                >
                  {copied ? <Check className="w-4 h-4" style={{ color: '#07C160' }} /> : <Copy className="w-4 h-4" />}
                  {copied ? t('share.copied') : t('share.copy_link')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default VerdictShareCard;
