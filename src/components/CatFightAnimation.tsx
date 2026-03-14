import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import AutoPlayVideo from '@/components/AutoPlayVideo';
import deliberatingVideo from '@/assets/animations/deliberating.mp4';
import judgeDefault from '@/assets/judges-clean/judge-default.png';
import revealFallbackVideo from '@/assets/mubabawu_thinking.mp4';
import { getSavedJudgeId, getJudgeRevealVideo } from '@/lib/judgeAvatars';

interface CatFightAnimationProps {
  sideAAvatar?: number;
  sideBAvatar?: number;
  sideAName?: string;
  sideBName?: string;
}

const CatFightAnimation = (_props: CatFightAnimationProps) => {
  const { t } = useLanguage();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = 6500;
    const interval = 50;
    const steps = duration / interval;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const t = step / steps;
      const eased = 1 - Math.pow(1 - t, 2.5);
      setProgress(Math.min(eased * 98, 98));
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, []);

  // Preload reveal videos during deliberation for smoother transition
  useEffect(() => {
    const judgeId = getSavedJudgeId();
    const revealVideo = getJudgeRevealVideo(judgeId);
    const candidates = Array.from(new Set([revealVideo, revealFallbackVideo].filter(Boolean)));
    if (candidates.length === 0) return;

    const controller = new AbortController();
    const links: HTMLLinkElement[] = [];

    candidates.forEach((src) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'video';
      link.href = src;
      document.head.appendChild(link);
      links.push(link);

      fetch(src, { cache: 'force-cache', signal: controller.signal }).catch(() => {
        // no-op: best effort warm-up
      });
    });

    return () => {
      controller.abort();
      links.forEach((link) => link.remove());
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="flex flex-col items-center py-16 px-4"
    >
      {/* Video animation */}
      <motion.div
        className="w-[180px] h-[180px] rounded-[36px] overflow-hidden mb-10"
        style={{
          background: '#FFFBF5',
          boxShadow: '0 8px 40px rgba(255, 65, 108, 0.08)',
          WebkitMaskImage: '-webkit-radial-gradient(white, black)',
        }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
      >
        <AutoPlayVideo
          src={deliberatingVideo}
          fallbackSrc={judgeDefault}
          fallbackAlt="Deliberating"
          className="w-full h-full object-cover pointer-events-none"
          style={{ mixBlendMode: 'multiply' }}
        />
      </motion.div>

      {/* Text */}
      <motion.h2
        className="text-xl font-extrabold mb-2"
        style={{
          color: '#2C1810',
          fontFamily: 'Nunito, sans-serif',
          letterSpacing: '-0.01em',
        }}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.4 }}
      >
        {t('result.deliberating')}
      </motion.h2>

      <motion.p
        className="text-sm mb-8"
        style={{
          color: '#999999',
          fontFamily: 'Nunito, sans-serif',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.4 }}
      >
        {t('result.reviewing')}
      </motion.p>

      {/* Progress bar */}
      <motion.div
        className="w-full max-w-[200px]"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.4 }}
      >
        <div
          className="h-[5px] rounded-full overflow-hidden"
          style={{ background: 'rgba(255, 65, 108, 0.08)' }}
        >
          <motion.div
            className="h-full rounded-full"
            style={{
              background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
            }}
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CatFightAnimation;
