import { useState } from 'react';
import { motion } from 'framer-motion';
import judgeCatNew from '@/assets/judge-cat-new.png';
import { useLanguage } from '@/contexts/LanguageContext';
import Confetti from '@/components/Confetti';
import LanguagePicker from '@/components/LanguagePicker';

interface OnboardingScreenProps {
  onDismiss: () => void;
}

const OnboardingScreen = ({ onDismiss }: OnboardingScreenProps) => {
  const { t } = useLanguage();
  const [showConfetti, setShowConfetti] = useState(false);

  const handleClick = () => {
    setShowConfetti(true);
    setTimeout(() => onDismiss(), 800);
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6"
      style={{ background: '#FFFBF5' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {showConfetti && (
        <>
          <Confetti color="#FF416C" count={25} duration={1.5} />
          <Confetti color="#FF6B35" count={20} duration={1.5} />
          <Confetti color="#FFD700" count={15} duration={1.5} />
        </>
      )}

      <motion.div
        className="absolute top-12 right-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <LanguagePicker />
      </motion.div>

      <motion.img
        src={judgeCatNew}
        alt="Mubabawu the Judge Cat"
        className="w-[200px] h-[200px] object-contain mb-8"
        initial={{ opacity: 0, scale: 0.5, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.6, type: 'spring', bounce: 0.45 }}
      />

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
  );
};

export default OnboardingScreen;
