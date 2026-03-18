import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import AutoPlayVideo from '@/components/AutoPlayVideo';
import deliberatingVideo from '@/assets/animations/deliberating.mp4';
import revealFallbackVideo from '@/assets/mubabawu_thinking.mp4';
import { getSavedJudgeId, getJudgeRevealVideo } from '@/lib/judgeAvatars';
import { usePreloadVideo } from '@/hooks/usePreloadVideo';

interface CatFightAnimationProps {
  sideAAvatar?: number;
  sideBAvatar?: number;
  sideAName?: string;
  sideBName?: string;
}

const DELIBERATING_LINES: Record<string, { en: string; zh: string }> = {
  default: { en: 'Weighing both sides carefully...', zh: '正在仔细衡量双方...' },
  classic: { en: 'Seeking the deeper truth...', zh: '正在探寻更深的真相...' },
  officer: { en: 'Reviewing the evidence...', zh: '正在审查证据...' },
  royal: { en: 'The court is deliberating...', zh: '本庭正在审议...' },
  noir: { en: 'Analyzing the logic...', zh: '正在分析逻辑链...' },
  witch: { en: 'The stars are aligning...', zh: '星象正在汇聚...' },
};

const CatFightAnimation = (_props: CatFightAnimationProps) => {
  const { t, lang } = useLanguage();
  const [progress, setProgress] = useState(0);
  const judgeId = getSavedJudgeId();
  const revealVideo = getJudgeRevealVideo(judgeId);
  const deliberatingLine = DELIBERATING_LINES[judgeId] || DELIBERATING_LINES.default;

  // Keep reveal assets warming while deliberating (and don't cancel on unmount).
  usePreloadVideo(revealVideo);
  usePreloadVideo(revealFallbackVideo);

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
          background: '#FFF5E4',
          boxShadow: '0 8px 40px rgba(255, 65, 108, 0.08)',
          WebkitMaskImage: '-webkit-radial-gradient(white, black)',
        }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
      >
        <AutoPlayVideo
          src={deliberatingVideo}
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
        {lang === 'zh' ? deliberatingLine.zh : deliberatingLine.en}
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
