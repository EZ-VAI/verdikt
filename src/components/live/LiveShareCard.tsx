import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share2, X, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { LiveVerdictResult } from './LiveResultScreen';

interface LiveShareCardProps {
  open: boolean;
  onClose: () => void;
  result: LiveVerdictResult;
  nameA: string;
  nameB: string;
  lang?: string;
}

type CardFormat = 'story' | 'square';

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

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines = 4): number {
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
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

const HOOK_LINES: Record<string, string[]> = {
  en: [
    'We asked AI to judge our argument.',
    'The verdict is in.',
    'We need to talk.',
  ],
  zh: [
    '我们让 AI 来评判了一下。',
    '结果出来了。',
    '我们需要聊聊。',
  ],
  es: [
    'Le pedimos a la IA que juzgue nuestra discusión.',
    'El veredicto está listo.',
    'Tenemos que hablar.',
  ],
  fr: [
    "On a demandé à l'IA de juger notre dispute.",
    'Le verdict est tombé.',
    'Il faut qu\'on parle.',
  ],
  ja: ['AIに喧嘩の判定を頼んだ。', '結果が出た。', '話し合おう。'],
  ko: ['AI에게 우리 싸움을 판단해달라고 했어.', '결과가 나왔어.', '우리 얘기 좀 하자.'],
  de: ['Wir haben die KI unseren Streit beurteilen lassen.', 'Das Urteil steht.', 'Wir müssen reden.'],
  pt: ['Pedimos para a IA julgar nossa discussão.', 'O veredito saiu.', 'Precisamos conversar.'],
};

function drawLiveShareCard(
  format: CardFormat,
  result: LiveVerdictResult,
  nameA: string,
  nameB: string,
  lang: string,
): HTMLCanvasElement {
  const isStory = format === 'story';
  const W = 720;
  const H = isStory ? 1280 : 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Warm gradient background
  const bg = ctx.createLinearGradient(0, 0, W * 0.3, H);
  bg.addColorStop(0, '#FFFBF5');
  bg.addColorStop(0.5, '#FFF0E0');
  bg.addColorStop(1, '#FFE8D6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative circles
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#FF416C';
  ctx.beginPath(); ctx.arc(W + 40, -40, 160, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9B7FE8';
  ctx.beginPath(); ctx.arc(-30, H + 30, 120, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  const pad = isStory ? 56 : 48;
  let y = isStory ? 100 : 56;

  // Hook line — the emotional/personal headline
  const hooks = HOOK_LINES[lang] || HOOK_LINES.en;
  const hookLine = hooks[Math.floor(Math.random() * hooks.length)];
  ctx.font = `900 ${isStory ? 48 : 38}px Nunito, sans-serif`;
  ctx.fillStyle = '#2C1810';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const hookEndY = wrapText(ctx, hookLine, pad, y, W - pad * 2, isStory ? 58 : 48, 2);
  y = hookEndY + (isStory ? 60 : 44);

  // Winner summary — the key insight
  const winner = result.winner;
  if (winner) {
    const isTie = winner.personAPercent === winner.personBPercent;
    const pA = winner.personAPercent;
    const pB = winner.personBPercent;

    // Score display
    const scoreText = `${nameA}  ${pA}% — ${pB}%  ${nameB}`;
    ctx.font = `800 ${isStory ? 32 : 26}px Nunito, sans-serif`;

    // Gradient-colored score
    const scoreGrad = ctx.createLinearGradient(pad, y, pad + 400, y);
    scoreGrad.addColorStop(0, '#FF416C');
    scoreGrad.addColorStop(1, '#9B7FE8');
    ctx.fillStyle = scoreGrad;
    ctx.fillText(scoreText, pad, y);
    y += isStory ? 56 : 44;

    // Winner summary text
    if (winner.summary) {
      ctx.font = `500 ${isStory ? 22 : 19}px Nunito, sans-serif`;
      ctx.fillStyle = '#555555';
      const summaryEndY = wrapText(ctx, `"${winner.summary}"`, pad, y, W - pad * 2, isStory ? 32 : 28, 3);
      y = summaryEndY + (isStory ? 48 : 36);
    }
  }

  // Key insight from emotional triggers (if available)
  if (result.emotionalTriggers.length > 0) {
    const trigger = result.emotionalTriggers[0];
    const insightCardH = isStory ? 80 : 66;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    roundRect(ctx, pad, y, W - pad * 2, insightCardH, 16);
    ctx.fill();
    ctx.fillStyle = '#FF416C';
    roundRect(ctx, pad, y, 4, insightCardH, 2);
    ctx.fill();

    ctx.font = `600 ${isStory ? 18 : 16}px Nunito, sans-serif`;
    ctx.fillStyle = '#555555';
    ctx.textBaseline = 'middle';
    wrapText(ctx, trigger, pad + 20, y + insightCardH / 2, W - pad * 2 - 40, isStory ? 26 : 22, 2);
    ctx.textBaseline = 'top';
    y += insightCardH + (isStory ? 40 : 28);
  }

  // Bottom: small branding — NOT a CTA, just attribution
  const brandY = H - pad - 28;
  ctx.font = `700 ${isStory ? 16 : 14}px Nunito, sans-serif`;
  ctx.fillStyle = '#CCBBAA';
  ctx.textAlign = 'center';
  ctx.fillText('verdikt.app', W / 2, brandY);

  return canvas;
}

const LiveShareCard = ({ open, onClose, result, nameA, nameB, lang = 'en' }: LiveShareCardProps) => {
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<CardFormat>('story');
  const [rendering, setRendering] = useState(false);
  const { toast } = useToast();

  const labels: Record<string, { share: string; save: string; copy: string; copied: string; story: string; square: string; title: string }> = {
    en: { share: 'Share', save: 'Save', copy: 'Copy link', copied: 'Copied', story: 'Story', square: 'Square', title: 'Share result' },
    zh: { share: '分享', save: '保存', copy: '复制链接', copied: '已复制', story: '长图', square: '方图', title: '分享结果' },
    es: { share: 'Compartir', save: 'Guardar', copy: 'Copiar', copied: 'Copiado', story: 'Story', square: 'Cuadrado', title: 'Compartir' },
    fr: { share: 'Partager', save: 'Enregistrer', copy: 'Copier', copied: 'Copié', story: 'Story', square: 'Carré', title: 'Partager' },
    ja: { share: '共有', save: '保存', copy: 'リンクをコピー', copied: 'コピー済', story: 'ストーリー', square: '正方形', title: '結果を共有' },
    ko: { share: '공유', save: '저장', copy: '링크 복사', copied: '복사됨', story: '스토리', square: '정사각형', title: '결과 공유' },
    de: { share: 'Teilen', save: 'Speichern', copy: 'Link kopieren', copied: 'Kopiert', story: 'Story', square: 'Quadrat', title: 'Ergebnis teilen' },
    pt: { share: 'Compartilhar', save: 'Salvar', copy: 'Copiar link', copied: 'Copiado', story: 'Story', square: 'Quadrado', title: 'Compartilhar resultado' },
  };
  const l = labels[lang] || labels.en;

  const generateCard = useCallback(async () => {
    setRendering(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = drawLiveShareCard(format, result, nameA, nameB, lang);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
      if (!blob) throw new Error('toBlob failed');
      setImageBlob(blob);
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } catch {
      toast({ title: 'Could not generate image', variant: 'destructive' });
    } finally {
      setRendering(false);
    }
  }, [format, result, nameA, nameB, lang, toast]);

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

  const handleSave = async () => {
    if (!imageBlob) return;
    const url = URL.createObjectURL(imageBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verdikt-live-${format}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: l.save });
  };

  const handleShare = async () => {
    if (!imageBlob) return;
    const file = new File([imageBlob], `verdikt-live-${format}.png`, { type: 'image/png' });
    try {
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: 'Verdikt', url: window.location.href });
        return;
      }
      await handleSave();
    } catch { /* cancelled */ }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast({ title: l.copied });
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
            className="w-full max-w-sm bg-card rounded-3xl p-5"
            style={{ maxHeight: '90vh', overflow: 'auto' }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-foreground">{l.title}</h3>
              <button onClick={handleClose} className="p-1"><X className="w-5 h-5 text-muted-foreground" /></button>
            </div>

            <div className="flex gap-2 mb-4">
              {([{ key: 'story' as const, label: l.story }, { key: 'square' as const, label: l.square }]).map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFormat(f.key)}
                  className={'flex-1 py-2.5 rounded-xl text-sm font-bold transition-colors border-2 ' +
                    (format === f.key ? 'bg-accent border-primary text-foreground' : 'bg-secondary border-border text-muted-foreground')}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {rendering && !imageUrl && (
              <div className="flex items-center justify-center py-10">
                <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {imageUrl && (
              <img src={imageUrl} alt="Share card" className="w-full rounded-2xl border border-border mb-4" />
            )}

            <div className="space-y-3">
              <button
                onClick={handleShare}
                disabled={!imageBlob}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-primary-foreground font-bold text-sm disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow, var(--primary))))' }}
              >
                <Share2 className="w-4 h-4" /> {l.share}
              </button>
              <div className="flex gap-3">
                <button onClick={handleSave} disabled={!imageBlob}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm bg-secondary border-2 border-border disabled:opacity-50">
                  <Download className="w-4 h-4" /> {l.save}
                </button>
                <button onClick={handleCopy}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm bg-secondary border-2 border-border">
                  {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                  {copied ? l.copied : l.copy}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LiveShareCard;
