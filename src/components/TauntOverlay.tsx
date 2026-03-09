import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';

const TAUNT_CONFIG: Record<string, { labelEn: string; labelZh: string; emoji: string }> = {
  strut: { labelEn: 'The Strut', labelZh: '得意的步伐', emoji: '😏' },
  dance: { labelEn: 'The Dance', labelZh: '胜利之舞', emoji: '💃' },
  clap: { labelEn: 'Slow Clap', labelZh: '鼓掌', emoji: '👏' },
};

interface TauntOverlayProps {
  tauntType: string;
  onDismiss: () => void;
}

/** Strut: emoji slides across screen with bounce */
const StrutAnimation = () => (
  <motion.div
    className="text-8xl"
    initial={{ x: '50vw', rotate: 0 }}
    animate={{ x: '-50vw', rotate: [0, -5, 5, -5, 0] }}
    transition={{ duration: 3, ease: 'easeInOut', rotate: { duration: 0.5, repeat: 5 } }}
  >
    😏🐾
  </motion.div>
);

/** Dance: emoji wiggles in center */
const DanceAnimation = () => (
  <motion.div
    className="text-8xl"
    animate={{
      rotate: [0, -15, 15, -15, 15, -10, 10, 0],
      scale: [1, 1.1, 1, 1.1, 1, 1.05, 1],
      y: [0, -20, 0, -20, 0, -10, 0],
    }}
    transition={{ duration: 3, ease: 'easeInOut' }}
  >
    💃🐱
  </motion.div>
);

/** Clap: two paws come together repeatedly */
const ClapAnimation = () => (
  <div className="flex items-center justify-center">
    <motion.span
      className="text-7xl"
      animate={{ x: [30, 0, 30, 0, 30, 0] }}
      transition={{ duration: 3, ease: 'easeInOut' }}
    >
      🐾
    </motion.span>
    <motion.span
      className="text-5xl mx-2"
      animate={{ opacity: [0, 1, 0, 1, 0, 1] }}
      transition={{ duration: 3, ease: 'easeInOut' }}
    >
      👏
    </motion.span>
    <motion.span
      className="text-7xl"
      style={{ transform: 'scaleX(-1)' }}
      animate={{ x: [-30, 0, -30, 0, -30, 0] }}
      transition={{ duration: 3, ease: 'easeInOut' }}
    >
      🐾
    </motion.span>
  </div>
);

const ANIMATION_MAP: Record<string, React.FC> = {
  strut: StrutAnimation,
  dance: DanceAnimation,
  clap: ClapAnimation,
};

const TauntOverlay = ({ tauntType, onDismiss }: TauntOverlayProps) => {
  const { language } = useLanguage();
  const isZh = language === 'zh';
  const [animDone, setAnimDone] = useState(false);
  const config = TAUNT_CONFIG[tauntType] || TAUNT_CONFIG.strut;
  const AnimComponent = ANIMATION_MAP[tauntType] || StrutAnimation;

  useEffect(() => {
    const timer = setTimeout(() => setAnimDone(true), 3200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Animation container */}
      <div className="relative z-10 flex flex-col items-center gap-6 overflow-hidden w-full">
        <AnimComponent />

        <motion.p
          className="font-extrabold text-xl text-white"
          style={{ fontFamily: 'Nunito, sans-serif' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          {isZh ? config.labelZh : config.labelEn}
        </motion.p>

        {/* Dismiss button — appears after animation */}
        <AnimatePresence>
          {animDone && (
            <motion.button
              onClick={onDismiss}
              className="px-8 py-3 rounded-full font-bold text-sm"
              style={{
                background: 'rgba(255,255,255,0.15)',
                backdropFilter: 'blur(10px)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.2)',
                fontFamily: 'Nunito, sans-serif',
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              whileTap={{ scale: 0.95 }}
            >
              {isZh ? '行了行了...' : 'Yeah yeah...'}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default TauntOverlay;
