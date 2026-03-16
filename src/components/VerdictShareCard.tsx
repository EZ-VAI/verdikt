import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share2, X, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { normalizePercents } from '@/lib/utils';
import { getJudgeAvatar } from '@/lib/judgeAvatars';
import { generateShareCard, type ShareCardStyle, type ShareCardData } from '@/lib/shareCardGenerator';

interface VerdictShareCardProps {
  open: boolean;
  onClose: () => void;
  caseData: any;
}

type CardFormat = 'story' | 'square';

const STYLES: { key: ShareCardStyle; label: string; labelZh: string }[] = [
  { key: 'dramatic-reveal', label: 'Dramatic', labelZh: '震撼' },
  { key: 'emotional-insight', label: 'Emotional', labelZh: '走心' },
  { key: 'balanced-verdict', label: 'Balanced', labelZh: '理性' },
];

const VerdictShareCard = ({ open, onClose, caseData }: VerdictShareCardProps) => {
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<CardFormat>('story');
  const [style, setStyle] = useState<ShareCardStyle>('dramatic-reveal');
  const [rendering, setRendering] = useState(false);
  const { toast } = useToast();
  const { t, lang } = useLanguage();
  const isZh = lang === 'zh';

  const [compNormA, compNormB] = normalizePercents(caseData?.side_a_percentage || 0, caseData?.side_b_percentage || 0);
  const isTie = compNormA === compNormB;
  const sideAWins = compNormA >= compNormB;
  const winnerName = isTie ? null : (sideAWins ? caseData?.side_a_name : caseData?.side_b_name);

  const judge = getJudgeAvatar(caseData?.judge_id || 'default');

  const shareUrl = `${window.location.origin}/share/${caseData?.share_token}`;

  const generateCard = useCallback(async () => {
    setRendering(true);
    try {
      const data: ShareCardData = {
        topic: caseData?.topic,
        sideAName: caseData?.side_a_name || 'A',
        sideBName: caseData?.side_b_name || 'B',
        sideAPercent: caseData?.side_a_percentage || 0,
        sideBPercent: caseData?.side_b_percentage || 0,
        explanation: caseData?.explanation,
        advice: caseData?.advice,
        storyRecap: caseData?.story_recap,
        judgeName: judge.name,
        judgeAvatarSrc: judge.src,
      };
      const blob = await generateShareCard(style, data, format);
      setImageBlob(blob);
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } catch (err) {
      console.error('Card generation error:', err);
      toast({ title: t('share.image_failed'), variant: 'destructive' });
    } finally {
      setRendering(false);
    }
  }, [format, style, caseData, judge, t, toast]);

  useEffect(() => {
    if (open) {
      setImageBlob(null);
      setImageUrl(null);
      const timer = setTimeout(generateCard, 100);
      return () => clearTimeout(timer);
    }
  }, [open, format, style, generateCard]);

  const handleSaveImage = async () => {
    if (!imageBlob) return;
    const url = URL.createObjectURL(imageBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verdikt-${style}-${format}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: t('share.image_saved') });
  };

  const handleShareImage = async () => {
    if (!imageBlob) return;
    try {
      const file = new File([imageBlob], `verdikt-${style}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: isTie ? (t('share.tie_hook') || 'We tied.') : `${winnerName} ${t('result.wins') || 'wins'}.`,
          url: shareUrl,
          files: [file],
        });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: 'Verdikt', url: shareUrl });
        return;
      }
      handleSaveImage();
    } catch { /* cancelled */ }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({ title: t('share.copied') });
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
            <div className="flex items-center justify-between mb-3">
              <h3 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 18, color: '#1A1A1A' }}>
                {t('share.verdict_title')}
              </h3>
              <button onClick={handleClose} className="p-1">
                <X className="w-5 h-5" style={{ color: '#999' }} />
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
                    background: style === s.key ? 'linear-gradient(135deg, #FF416C, #FF6B35)' : '#F5F5F5',
                    color: style === s.key ? 'white' : '#999',
                    fontFamily: 'Nunito, sans-serif',
                  }}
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
                  className="flex-1 py-2 rounded-xl text-xs font-bold transition-all"
                  style={{
                    background: format === f.key ? '#2C1810' : '#F5F5F5',
                    color: format === f.key ? 'white' : '#999',
                    fontFamily: 'Nunito, sans-serif',
                  }}
                >
                  {f.label}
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

            {/* Actions */}
            <div className="space-y-3">
              <button
                onClick={handleShareImage}
                disabled={!imageBlob}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm text-white disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)', fontFamily: 'Nunito' }}
              >
                <Share2 className="w-4 h-4" />
                {t('share.share_btn')}
              </button>
              <div className="flex gap-3">
                <button
                  onClick={handleSaveImage}
                  disabled={!imageBlob}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm disabled:opacity-50"
                  style={{ background: '#FFF', border: '2px solid #E5E5E5', color: '#1A1A1A', fontFamily: 'Nunito' }}
                >
                  <Download className="w-4 h-4" />
                  {t('share.save_btn')}
                </button>
                <button
                  onClick={handleCopyLink}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm"
                  style={{ background: '#FFF', border: '2px solid #E5E5E5', color: '#1A1A1A', fontFamily: 'Nunito' }}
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
