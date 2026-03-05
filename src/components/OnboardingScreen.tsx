import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import mubabawuIdle from '@/assets/mubabawu_idle.mp4';
import { useLanguage } from '@/contexts/LanguageContext';
import LanguagePicker from '@/components/LanguagePicker';

interface OnboardingScreenProps {
  onDismiss: () => void;
}

const OnboardingScreen = ({ onDismiss }: OnboardingScreenProps) => {
  const { t } = useLanguage();
  const [exiting, setExiting] = useState(false);

  const handleClick = () => {
    setExiting(true);
    setTimeout(() => onDismiss(), 900);
  };

  return (
    <AnimatePresence>
      {!exiting ? (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6"
          style={{ background: '#FFF5E4' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            className="absolute top-12 right-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <LanguagePicker />
          </motion.div>

          <motion.div
            className="w-[220px] h-[220px] overflow-hidden rounded-[32px] mb-8"
            style={{ background: '#FFFBF5', WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
            initial={{ opacity: 0, scale: 0.5, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, type: 'spring', bounce: 0.45 }}
          >
            <video
              src={mubabawuIdle}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              controlsList="nodownload nofullscreen noremoteplayback"
              controls={false}
              onLoadedData={(e) => {
                void e.currentTarget.play().catch(() => {});
              }}
              className="autoplay-video w-full h-full object-cover pointer-events-none"
              style={{ mixBlendMode: 'multiply' }}
            />
          </motion.div>

          <motion.h1
            className="text-center mb-3"
            style={{
              fontSize: '28px',
              fontWeight: 700,
              color: '#1A1A1A',
              fontFamily: 'Nunito, sans-serif',
            }}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {t('onboarding.title')}
          </motion.h1>

          <motion.p
            className="text-center mb-10"
            style={{
              fontSize: '16px',
              fontWeight: 400,
              color: '#999999',
              fontFamily: 'Nunito, sans-serif',
              maxWidth: '320px',
            }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            {t('onboarding.subtitle')}
          </motion.p>

          <motion.div
            className="w-full max-w-sm"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <button
              onClick={handleClick}
              className="w-full font-bold text-white"
              style={{
                background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                height: '56px',
                borderRadius: '999px',
                fontSize: '17px',
              }}
            >
              {t('onboarding.cta')}
            </button>
            <p
              className="text-center mt-4"
              style={{ fontSize: '12px', color: '#999999' }}
            >
              {t('onboarding.no_signup')}
            </p>
          </motion.div>
        </motion.div>
      ) : (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center"
          style={{ background: '#FFF5E4' }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeInOut', delay: 0.15 }}
        >
          {/* Radial glow burst */}
          <motion.div
            className="absolute rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(255,65,108,0.3) 0%, rgba(255,107,53,0.15) 40%, transparent 70%)',
            }}
            initial={{ width: 0, height: 0, opacity: 0.8 }}
            animate={{ width: 600, height: 600, opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />

          {/* Cat scales up and fades */}
          <motion.div
            className="w-[220px] h-[220px] overflow-hidden rounded-[32px]"
            style={{ background: '#FFFBF5', WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
            initial={{ scale: 1, opacity: 1 }}
            animate={{ scale: 1.15, opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          >
            <video
              src={mubabawuIdle}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              controlsList="nodownload nofullscreen noremoteplayback"
              controls={false}
              onLoadedData={(e) => {
                void e.currentTarget.play().catch(() => {});
              }}
              className="autoplay-video w-full h-full object-cover pointer-events-none"
              style={{ mixBlendMode: 'multiply' }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnboardingScreen;
