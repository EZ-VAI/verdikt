import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share2, X, Copy, Check } from 'lucide-react';
import html2canvas from 'html2canvas';
import { CAT_AVATARS } from '@/lib/catAvatars';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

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

const VerdictShareCard = ({ open, onClose, caseData }: VerdictShareCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rendering, setRendering] = useState(false);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<CardFormat>('story');
  const { toast } = useToast();
  const { t } = useLanguage();

  const sideAWins = (caseData?.side_a_percentage || 0) >= (caseData?.side_b_percentage || 0);
  const isTie = (caseData?.side_a_percentage || 0) === (caseData?.side_b_percentage || 0);
  const winnerName = isTie ? null : (sideAWins ? caseData?.side_a_name : caseData?.side_b_name);
  const winnerColor = isTie ? '#999999' : (sideAWins ? SIDE_A_COLOR : SIDE_B_COLOR);
  const topic = caseData?.topic;
  const summaryLine = extractFirstSentence(caseData?.explanation);
  const confidence = Math.max(caseData?.side_a_percentage || 0, caseData?.side_b_percentage || 0);

  const generateCard = useCallback(async () => {
    if (!cardRef.current) return;
    setRendering(true);

    try {
      // Give layout/fonts a moment before capture on mobile webviews
      await new Promise(r => setTimeout(r, 180));
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const rect = cardRef.current.getBoundingClientRect();
      const canvas = await html2canvas(cardRef.current, {
        scale: Math.min(window.devicePixelRatio || 2, 3),
        backgroundColor: '#FFFBF5',
        useCORS: true,
        allowTaint: true,
        logging: false,
        windowWidth: Math.ceil(rect.width),
        windowHeight: Math.ceil(rect.height),
      });

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        if (imageUrl) URL.revokeObjectURL(imageUrl);
        setImageBlob(blob);
        setImageUrl(URL.createObjectURL(blob));
      } else {
        throw new Error('Failed to create image blob');
      }
    } catch (err) {
      console.error('html2canvas error:', err);
      toast({ title: t('share.image_failed'), variant: 'destructive' });
    } finally {
      setRendering(false);
    }
  }, [format, imageUrl, t, toast]);

  // Generate when opened or format changes
  useEffect(() => {
    if (open) {
      // Reset previous image
      setImageBlob(null);
      setImageUrl(null);
      // Delay to let the hidden card render in DOM
      const timer = setTimeout(generateCard, 300);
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
      
      // Try sharing with file (image + text + url)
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
      
      // Fallback: share without file (just text + url)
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
      
      // Final fallback: save image
      handleSaveImage();
    } catch {
      /* user cancelled share dialog */
    }
  };

  const handleCopyLink = () => {
    const link = window.location.href;
    navigator.clipboard.writeText(link);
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

  const isStory = format === 'story';

  return (
    <>
      {/* Hidden card for html2canvas capture — rendered off-screen but in DOM */}
      <div style={{ 
        position: 'fixed', 
        left: '-9999px', 
        top: 0, 
        pointerEvents: 'none',
        opacity: open ? 1 : 0,
      }}>
        <div
          ref={cardRef}
          style={{
            width: 360,
            height: isStory ? 640 : 360,
            background: 'linear-gradient(170deg, #FFFBF5 0%, #FFF0E0 50%, #FFE8D6 100%)',
            borderRadius: 32,
            padding: isStory ? '40px 28px' : '28px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            fontFamily: 'Nunito, sans-serif',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* Decorative circles */}
          <div style={{
            position: 'absolute', top: -60, right: -60,
            width: 180, height: 180, borderRadius: '50%',
            background: `${SIDE_A_COLOR}12`,
          }} />
          <div style={{
            position: 'absolute', bottom: -40, left: -40,
            width: 140, height: 140, borderRadius: '50%',
            background: `${SIDE_B_COLOR}12`,
          }} />

          {/* Top: Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, position: 'relative', zIndex: 1 }}>
            <div style={{
              width: isStory ? 48 : 40, 
              height: isStory ? 48 : 40, 
              borderRadius: 12,
              background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: isStory ? 28 : 24,
            }}>
              🐱
            </div>
            <div>
              <div style={{ fontSize: isStory ? 24 : 20, fontWeight: 900, color: SIDE_A_COLOR }}>
                Verdikt
              </div>
              <div style={{ fontSize: 11, color: '#999', fontWeight: 600, letterSpacing: '0.05em' }}>
                THE CAT HAS DECIDED
              </div>
            </div>
          </div>

          {/* Middle: Verdict content */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: isStory ? 20 : 12, position: 'relative', zIndex: 1 }}>
            {topic && (
              <div style={{
                fontSize: 13,
                fontWeight: 700,
                color: SIDE_A_COLOR,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}>
                Re: {topic}
              </div>
            )}

            <div style={{
              fontSize: isStory ? 36 : 28,
              fontWeight: 900,
              lineHeight: 1.1,
              background: isTie
                ? 'linear-gradient(135deg, #FF416C, #9B7FE8)'
                : 'linear-gradient(135deg, #FF416C, #FF6B35)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}>
              {isTie ? 'You Tied!' : `${winnerName} wins.`}
            </div>

            {/* Score pills */}
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  background: SIDE_A_COLOR,
                  opacity: sideAWins || isTie ? 1 : 0.3,
                  color: 'white',
                  borderRadius: 999,
                  padding: '10px 24px',
                  fontSize: isStory ? 22 : 18,
                  fontWeight: 800,
                  minWidth: 80,
                }}>
                  {caseData?.side_a_percentage || 50}%
                </div>
                <div style={{ fontSize: 11, color: '#999', fontWeight: 600, marginTop: 4 }}>
                  {caseData?.side_a_name || 'A'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', fontSize: 20 }}>⚡</div>

              <div style={{ textAlign: 'center' }}>
                <div style={{
                  background: SIDE_B_COLOR,
                  opacity: !sideAWins || isTie ? 1 : 0.3,
                  color: 'white',
                  borderRadius: 999,
                  padding: '10px 24px',
                  fontSize: isStory ? 22 : 18,
                  fontWeight: 800,
                  minWidth: 80,
                }}>
                  {caseData?.side_b_percentage || 50}%
                </div>
                <div style={{ fontSize: 11, color: '#999', fontWeight: 600, marginTop: 4 }}>
                  {caseData?.side_b_name || 'B'}
                </div>
              </div>
            </div>

            {/* Confidence badge */}
            {!isTie && confidence >= 60 && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#FFFFFF',
                borderRadius: 999,
                padding: '6px 14px',
                alignSelf: 'flex-start',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              }}>
                <span style={{ fontSize: 14 }}>🔥</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#333' }}>
                  {confidence}% {t('share.confidence')}
                </span>
              </div>
            )}

            {/* Summary */}
            {summaryLine && isStory && (
              <div style={{
                fontSize: 14,
                color: '#555',
                lineHeight: 1.6,
                padding: '12px 16px',
                background: '#FFFFFF90',
                borderRadius: 16,
                borderLeft: `3px solid ${winnerColor}`,
              }}>
                "{summaryLine}"
              </div>
            )}
          </div>

          {/* Bottom: CTA */}
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{
              background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
              borderRadius: 999,
              padding: isStory ? '14px 24px' : '10px 20px',
              textAlign: 'center',
              color: 'white',
              fontWeight: 800,
              fontSize: isStory ? 16 : 14,
            }}>
              Settle YOUR argument → verdikt.app
            </div>
          </div>
        </div>
      </div>

      {/* Modal overlay */}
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
                {/* Primary: Share */}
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

                {/* Secondary row */}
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
    </>
  );
};

export default VerdictShareCard;
