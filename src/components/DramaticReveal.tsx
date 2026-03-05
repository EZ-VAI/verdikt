import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getJudgeAvatar, getSavedJudgeId } from '@/lib/judgeAvatars';
import { useLanguage } from '@/contexts/LanguageContext';

interface DramaticRevealProps {
  loserName: string;
  isTie: boolean;
  tieNameA?: string;
  tieNameB?: string;
  onComplete: () => void;
}

const DramaticReveal = ({ loserName, isTie, tieNameA, tieNameB, onComplete }: DramaticRevealProps) => {
  const { lang } = useLanguage();
  const [phase, setPhase] = useState<'silence' | 'name' | 'line' | 'exit'>('silence');
  const judgeAvatar = getJudgeAvatar(getSavedJudgeId());

  const tagline = isTie
    ? (lang === 'zh' ? '你们俩，都给我坐下。' : 'Both of you. Sit down.')
    : (lang === 'zh' ? '你给我过来。' : 'We need to talk.');

  const displayName = isTie
    ? `${tieNameA} & ${tieNameB}`
    : loserName;

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('name'), 500);
    const t2 = setTimeout(() => setPhase('line'), 1500);
    const t3 = setTimeout(() => setPhase('exit'), 3000);
    const t4 = setTimeout(onComplete, 3600);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== 'exit' ? (
        <motion.div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
          style={{ background: '#1A1A1A' }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
        >
          {/* Judge cat */}
          <motion.img
            src={judgeAvatar.src}
            alt="Judge"
            className="w-28 h-28 object-contain mb-8"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />

          {/* Loser name */}
          <AnimatePresence>
            {(phase === 'name' || phase === 'line') && (
              <motion.h1
                className="text-center font-black px-6"
                style={{
                  color: '#FFFFFF',
                  fontSize: isTie ? '28px' : '36px',
                  fontFamily: 'Nunito, sans-serif',
                  letterSpacing: '-0.02em',
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              >
                {displayName}
              </motion.h1>
            )}
          </AnimatePresence>

          {/* Tagline */}
          <AnimatePresence>
            {phase === 'line' && (
              <motion.p
                className="text-center mt-3 px-6"
                style={{
                  color: '#FF416C',
                  fontSize: '18px',
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 600,
                }}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              >
                {tagline}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default DramaticReveal;
