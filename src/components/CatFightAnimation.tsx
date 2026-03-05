import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { getAvatar } from '@/lib/catAvatars';
import { Loader2 } from 'lucide-react';
import mubabawuThinking from '@/assets/mubabawu_thinking.mp4';
import { useLanguage } from '@/contexts/LanguageContext';

interface CatFightAnimationProps {
  sideAAvatar: number;
  sideBAvatar: number;
  sideAName?: string;
  sideBName?: string;
}

const FIGHT_WORDS = ['POW!', 'BONK!', 'HISS!', 'MEOW!', 'SCRATCH!', 'BOP!', 'WHAP!', 'NYA~!'];

const CatFightAnimation = ({ sideAAvatar, sideBAvatar, sideAName, sideBName }: CatFightAnimationProps) => {
  const { t } = useLanguage();
  const [fightWord, setFightWord] = useState(FIGHT_WORDS[0]);
  const [wordIndex, setWordIndex] = useState(0);
  const catA = getAvatar(sideAAvatar);
  const catB = getAvatar(sideBAvatar);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => {
        const next = (prev + 1) % FIGHT_WORDS.length;
        setFightWord(FIGHT_WORDS[next]);
        return next;
      });
    }, 800);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center py-8 space-y-4"
    >
      {/* Fight arena */}
      <div className="relative w-72 h-44 flex items-center justify-center">
        {/* Thinking judge cat video */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center z-0"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.3, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <video
            src={mubabawuThinking}
            autoPlay
            loop
            muted
            playsInline
            className="w-24 h-24 object-contain rounded-full"
          />
        </motion.div>

        {/* Cat A - attacking from left */}
        <motion.div
          className="absolute left-4"
          animate={{
            x: [0, 40, 0, 30, 0],
            y: [0, -15, 5, -10, 0],
            rotate: [0, 15, -5, 10, 0],
          }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="relative">
            <motion.div
              className="w-20 h-20 rounded-full overflow-hidden border-[3px] border-side-a shadow-lg"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              <img src={catA.src} alt={catA.name} className="w-full h-full object-cover" />
            </motion.div>
            {/* Little stars when hitting */}
            <motion.span
              className="absolute -top-2 -right-2 text-lg"
              animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5], rotate: [0, 20, -20] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: 0.3 }}
            >
              ⭐
            </motion.span>
          </div>
          <p className="text-[10px] font-bold text-center mt-1 text-side-a">{sideAName || 'Cat A'}</p>
        </motion.div>

        {/* Cat B - attacking from right */}
        <motion.div
          className="absolute right-4"
          animate={{
            x: [0, -40, 0, -30, 0],
            y: [0, -10, 10, -15, 0],
            rotate: [0, -15, 5, -10, 0],
          }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        >
          <div className="relative">
            <motion.div
              className="w-20 h-20 rounded-full overflow-hidden border-[3px] border-side-b shadow-lg"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: 0.4 }}
            >
              <img src={catB.src} alt={catB.name} className="w-full h-full object-cover" />
            </motion.div>
            <motion.span
              className="absolute -top-2 -left-2 text-lg"
              animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5], rotate: [0, -20, 20] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: 0.7 }}
            >
              💥
            </motion.span>
          </div>
          <p className="text-[10px] font-bold text-center mt-1 text-side-b">{sideBName || 'Cat B'}</p>
        </motion.div>

        {/* Fight word bubble */}
        <AnimatePresence mode="wait">
          <motion.div
            key={fightWord}
            className="absolute top-0 z-10"
            initial={{ opacity: 0, scale: 0, rotate: -10 }}
            animate={{ opacity: 1, scale: 1, rotate: Math.random() * 20 - 10 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ type: 'spring', damping: 10, stiffness: 300 }}
          >
            <span
              className="font-display text-2xl font-black px-3 py-1 rounded-xl"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                textShadow: 'none',
              }}
            >
              {fightWord}
            </span>
          </motion.div>
        </AnimatePresence>

        {/* Flying particles */}
        {[...Array(6)].map((_, i) => (
          <motion.span
            key={i}
            className="absolute text-xs"
            style={{ left: `${30 + Math.random() * 40}%`, top: `${20 + Math.random() * 60}%` }}
            animate={{
              opacity: [0, 1, 0],
              y: [0, -20 - Math.random() * 20],
              x: [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 50],
              rotate: [0, Math.random() * 360],
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: i * 0.3,
              ease: 'easeOut',
            }}
          >
            {['✨', '💢', '🐾', '😾', '⚡', '🙀'][i]}
          </motion.span>
        ))}
      </div>

      {/* Text */}
      <div className="text-center space-y-2">
        <h2 className="font-display text-xl font-extrabold animate-pulse">
          {t('result.deliberating')}
        </h2>
        <p className="text-sm text-muted-foreground font-body">{t('result.take_moment')}</p>
        <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
      </div>
    </motion.div>
  );
};

export default CatFightAnimation;
