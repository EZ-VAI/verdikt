import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share2, X } from 'lucide-react';
import judgeCatNew from '@/assets/judge-cat-new.png';
import { CAT_AVATARS } from '@/lib/catAvatars';
import { useToast } from '@/hooks/use-toast';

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
  return match ? match[0] : plain.slice(0, 80) + (plain.length > 80 ? '…' : '');
}

const VerdictShareCard = ({ open, onClose, caseData }: VerdictShareCardProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(false);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const sideAWins = (caseData?.side_a_percentage || 0) >= (caseData?.side_b_percentage || 0);
  const winnerName = sideAWins ? caseData?.side_a_name : caseData?.side_b_name;
  const winnerColor = sideAWins ? SIDE_A_COLOR : SIDE_B_COLOR;
  const topic = caseData?.topic;
  const summaryLine = extractFirstSentence(caseData?.explanation);

  const generateCard = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setRendering(true);

    const W = 600;
    const H = 440;
    const dpr = 2;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#FFFBF5';
    roundRect(ctx, 0, 0, W, H, 24);
    ctx.fill();

    // Shadow (subtle)
    ctx.shadowColor = 'rgba(0,0,0,0.08)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, 0, 0, W, H, 24);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Load mascot image
    const mascotImg = await loadImage(judgeCatNew);
    ctx.drawImage(mascotImg, 20, 16, 36, 36);

    // "Verdikt" text
    ctx.font = '900 20px Nunito, sans-serif';
    ctx.fillStyle = '#FF416C';
    ctx.fillText('Verdikt', 62, 42);

    // Topic
    let y = 80;
    if (topic) {
      ctx.font = '700 16px Nunito, sans-serif';
      ctx.fillStyle = '#1A1A1A';
      ctx.fillText(topic, 30, y);
      y += 32;
    }

    // Winner announcement
    ctx.font = '900 30px Nunito, sans-serif';
    ctx.fillStyle = winnerColor;
    ctx.fillText(`${winnerName} wins.`, 30, y + 10);
    y += 56;

    // Score pills
    const pillW = 130;
    const pillH = 52;
    const pillGap = 16;
    const pillStartX = 30;

    // Side A pill
    const aAlpha = sideAWins ? 1 : 0.25;
    ctx.globalAlpha = aAlpha;
    ctx.fillStyle = SIDE_A_COLOR;
    roundRect(ctx, pillStartX, y, pillW, pillH, 999);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = '700 22px Nunito, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(`${caseData?.side_a_percentage || 50}%`, pillStartX + pillW / 2, y + 34);

    // Side A name below pill
    ctx.font = '600 12px Nunito, sans-serif';
    ctx.fillStyle = '#999999';
    ctx.fillText(caseData?.side_a_name || 'A', pillStartX + pillW / 2, y + pillH + 18);

    // Side B pill
    const bAlpha = !sideAWins ? 1 : 0.25;
    ctx.globalAlpha = bAlpha;
    ctx.fillStyle = SIDE_B_COLOR;
    roundRect(ctx, pillStartX + pillW + pillGap, y, pillW, pillH, 999);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = '700 22px Nunito, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${caseData?.side_b_percentage || 50}%`, pillStartX + pillW + pillGap + pillW / 2, y + 34);

    // Side B name below pill
    ctx.font = '600 12px Nunito, sans-serif';
    ctx.fillStyle = '#999999';
    ctx.fillText(caseData?.side_b_name || 'B', pillStartX + pillW + pillGap + pillW / 2, y + pillH + 18);

    ctx.textAlign = 'left';
    y += pillH + 40;

    // Summary line
    if (summaryLine) {
      ctx.font = '400 14px Nunito, sans-serif';
      ctx.fillStyle = '#555555';
      wrapText(ctx, summaryLine, 30, y, W - 60, 20);
    }

    // Watermark
    ctx.font = '400 11px Nunito, sans-serif';
    ctx.fillStyle = '#999999';
    ctx.textAlign = 'right';
    ctx.fillText('verdikt.app', W - 20, H - 16);
    ctx.textAlign = 'left';

    // Export
    canvas.toBlob((blob) => {
      if (blob) {
        setImageBlob(blob);
        setImageUrl(URL.createObjectURL(blob));
      }
      setRendering(false);
    }, 'image/png');
  }, [caseData, winnerName, winnerColor, sideAWins, topic, summaryLine]);

  // Generate on open
  const handleOpen = useCallback(() => {
    if (open && !imageUrl) {
      setTimeout(generateCard, 100);
    }
  }, [open, imageUrl, generateCard]);

  // Trigger generation
  if (open && !imageUrl && !rendering) {
    handleOpen();
  }

  const handleSaveImage = async () => {
    if (!imageBlob) return;
    try {
      const url = URL.createObjectURL(imageBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'verdikt-result.png';
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: '📸 Image saved!' });
    } catch {
      toast({ title: 'Could not save image', variant: 'destructive' });
    }
  };

  const handleShareImage = async () => {
    if (!imageBlob) return;
    try {
      const file = new File([imageBlob], 'verdikt-result.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'Verdikt',
          text: `the cat has decided.`,
          files: [file],
        });
      } else {
        // Fallback: just share the link
        const link = window.location.href;
        if (navigator.share) {
          await navigator.share({ title: 'Verdikt', text: `the cat has decided. ${link}`, url: link });
        } else {
          navigator.clipboard.writeText(link);
          toast({ title: '🔗 Link copied!' });
        }
      }
    } catch {
      /* cancelled */
    }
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
            style={{ background: '#FFFBF5', borderRadius: '24px', padding: '20px' }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close */}
            <div className="flex justify-end mb-2">
              <button onClick={handleClose} className="p-1">
                <X className="w-5 h-5" style={{ color: '#999' }} />
              </button>
            </div>

            {/* Canvas (hidden for rendering) */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Preview */}
            {rendering && (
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
            {imageUrl && (
              <div className="flex gap-3">
                <button
                  onClick={handleSaveImage}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm"
                  style={{
                    background: '#FFFFFF',
                    border: '2px solid #E5E5E5',
                    color: '#1A1A1A',
                  }}
                >
                  <Download className="w-4 h-4" />
                  Save image
                </button>
                <button
                  onClick={handleShareImage}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm text-white"
                  style={{
                    background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                  }}
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Canvas helpers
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (const word of words) {
    const testLine = line + (line ? ' ' : '') + word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
}

export default VerdictShareCard;
