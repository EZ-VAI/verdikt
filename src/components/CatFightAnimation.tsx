import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { getAvatar } from '@/lib/catAvatars';
import { getSavedJudgeId, getJudgeAvatar } from '@/lib/judgeAvatars';
import AutoPlayVideo from '@/components/AutoPlayVideo';
import mubabawuThinking from '@/assets/mubabawu_thinking.mp4';
import { useLanguage } from '@/contexts/LanguageContext';

interface CatFightAnimationProps {
  sideAAvatar: number;
  sideBAvatar: number;
  sideAName?: string;
  sideBName?: string;
}

const CatFightAnimation = ({ sideAAvatar, sideBAvatar, sideAName, sideBName }: CatFightAnimationProps) => {
  const { t } = useLanguage();
  const catA = getAvatar(sideAAvatar);
  const catB = getAvatar(sideBAvatar);
  const judge = getJudgeAvatar(getSavedJudgeId());

  // Cycle which side the judge is "reviewing"
  const [reviewingSide, setReviewingSide] = useState<'left' | 'center' | 'right'>('center');

  useEffect(() => {
    const sequence = ['center', 'left', 'center', 'right', 'center'] as const;
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % sequence.length;
      setReviewingSide(sequence[i]);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  const isReviewingA = reviewingSide === 'left';
  const isReviewingB = reviewingSide === 'right';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center py-10 space-y-6"
    >
      {/* Deliberation scene */}
      <div className="relative flex items-center justify-center gap-6 w-full max-w-xs">
        {/* Partner A - left */}
        <div className="flex flex-col items-center space-y-1.5 z-10">
          <motion.div
            className="relative"
            animate={{
              y: isReviewingA ? [0, -3, 0] : 0,
              scale: isReviewingA ? 1.05 : 1,
            }}
            transition={{ duration: 1.2, ease: 'easeInOut' }}
          >
            {/* Soft glow when being reviewed */}
            <motion.div
              className="absolute -inset-1 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(255,65,108,0.15) 0%, transparent 70%)',
              }}
              animate={{ opacity: isReviewingA ? 1 : 0 }}
              transition={{ duration: 0.6 }}
            />
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#FFB5C5] shadow-sm bg-white/80">
              <img src={catA.src} alt={catA.name} className="w-full h-full object-cover" />
            </div>
          </motion.div>
          <span className="text-[10px] font-bold text-muted-foreground">{sideAName || 'A'}</span>
        </div>

        {/* Judge cat - center, larger */}
        <div className="flex flex-col items-center space-y-2 z-20">
          <motion.div
            className="relative"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Subtle thinking sparkle */}
            <motion.div
              className="absolute -top-1 -right-1 w-2 h-2 rounded-full"
              style={{ background: 'rgba(255, 200, 100, 0.8)' }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0.5, 1, 0.5],
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
            />
            <motion.div
              className="absolute -top-2 left-1 w-1.5 h-1.5 rounded-full"
              style={{ background: 'rgba(255, 180, 120, 0.6)' }}
              animate={{
                opacity: [0, 0.8, 0],
                scale: [0.5, 1, 0.5],
              }}
              transition={{ duration: 2.5, repeat: Infinity, delay: 1.2 }}
            />

            <motion.div
              className="w-24 h-24 rounded-2xl overflow-hidden shadow-md"
              style={{ backgroundColor: '#FFFBF5' }}
              animate={{
                rotate: isReviewingA ? -4 : isReviewingB ? 4 : 0,
              }}
              transition={{ duration: 0.8, ease: 'easeInOut' }}
            >
              <img src={judge.src} alt={judge.name} className="w-full h-full object-contain" />
            </motion.div>
          </motion.div>

          {/* Scan line effect */}
          <motion.div
            className="absolute top-1/2 h-[1px] rounded-full"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,65,108,0.12), transparent)',
              width: '110%',
            }}
            animate={{
              opacity: [0, 0.6, 0],
              x: isReviewingA ? [20, -20] : isReviewingB ? [-20, 20] : [0, 0],
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        {/* Partner B - right */}
        <div className="flex flex-col items-center space-y-1.5 z-10">
          <motion.div
            className="relative"
            animate={{
              y: isReviewingB ? [0, -3, 0] : 0,
              scale: isReviewingB ? 1.05 : 1,
            }}
            transition={{ duration: 1.2, ease: 'easeInOut' }}
          >
            {/* Soft glow when being reviewed */}
            <motion.div
              className="absolute -inset-1 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(155,127,232,0.15) 0%, transparent 70%)',
              }}
              animate={{ opacity: isReviewingB ? 1 : 0 }}
              transition={{ duration: 0.6 }}
            />
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#D4C5F9] shadow-sm bg-white/80">
              <img src={catB.src} alt={catB.name} className="w-full h-full object-cover" />
            </div>
          </motion.div>
          <span className="text-[10px] font-bold text-muted-foreground">{sideBName || 'B'}</span>
        </div>
      </div>

      {/* Text */}
      <div className="text-center space-y-1.5">
        <motion.h2
          className="font-display text-xl font-extrabold text-foreground"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          {t('result.deliberating')}
        </motion.h2>
        <p className="text-sm text-muted-foreground/70 font-body">
          Reviewing both sides fairly.
        </p>

        {/* Minimal dot loader */}
        <div className="flex items-center justify-center gap-1 pt-2">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary/40"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.1, 0.8] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default CatFightAnimation;
