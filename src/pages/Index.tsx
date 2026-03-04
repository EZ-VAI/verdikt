import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useAnimation } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import LanguagePicker from '@/components/LanguagePicker';
import { createCase } from '@/lib/api';
import judgeCatNew from '@/assets/judge-cat-new.png';
import quickSettleIcon from '@/assets/quick-settle-icon.png';
import realTalkIcon from '@/assets/real-talk-icon.png';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

const Index = () => {
  const [loading, setLoading] = useState<'quick' | 'real' | null>(null);
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user } = useAuth();
  const gavelControls = useAnimation();

  useEffect(() => {
    const interval = setInterval(() => {
      gavelControls.start({
        rotate: [0, -15, 0],
        transition: { duration: 0.3, ease: 'easeInOut' },
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [gavelControls]);

  const handleStart = async (mode: 'quick' | 'real_talk') => {
    setLoading(mode === 'quick' ? 'quick' : 'real');
    try {
      const newCase = await createCase('Partner A', mode, undefined, user?.id);
      navigate(`/case/${newCase.share_token}/side/a`);
    } catch {
      setLoading(null);
    }
  };

  const cardStyle = {
    background: '#FFFFFF',
    borderRadius: '16px',
    boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#FFFBF5' }}>
      <div className="absolute top-4 right-4 z-50">
        <LanguagePicker />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-32">
        {/* Hero mascot */}
        <motion.div
          className="mb-3"
          initial={{ opacity: 0, scale: 0.5, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, type: 'spring', bounce: 0.45 }}
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <motion.img
              src={judgeCatNew}
              alt="Verdikt Judge Cat"
              className="w-[220px] h-[220px] object-contain"
              animate={gavelControls}
            />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.h1
          className="text-4xl font-black mb-1"
          style={{ color: '#FF416C' }}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          Verdikt
        </motion.h1>

        {/* Tagline */}
        <motion.p
          className="text-base text-center mb-10"
          style={{ color: '#999999' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          {t('home.tagline')}
        </motion.p>

        {/* Mode cards */}
        <div className="w-full max-w-sm" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Quick Settle */}
          <motion.button
            onClick={() => handleStart('quick')}
            disabled={loading !== null}
            className="w-full flex items-center gap-4 p-5 text-left disabled:opacity-50 transition-all duration-150"
            style={cardStyle}
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5, duration: 0.4, ease: 'easeOut' }}
            whileTap={{ scale: 1.02, boxShadow: '0 4px 24px rgba(0,0,0,0.12)' }}
          >
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
              <img src={quickSettleIcon} alt={t('home.quick_settle')} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <p className="font-bold" style={{ fontSize: '20px', color: '#2C1810' }}>
                {loading === 'quick' ? t('home.opening') : t('home.quick_settle')}
              </p>
              <p className="text-sm mt-0.5" style={{ color: '#999999' }}>
                {t('home.quick_desc')}
              </p>
            </div>
          </motion.button>

          {/* Real Talk */}
          <motion.button
            onClick={() => handleStart('real_talk')}
            disabled={loading !== null}
            className="w-full flex items-center gap-4 p-5 text-left disabled:opacity-50 transition-all duration-150"
            style={cardStyle}
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.65, duration: 0.4, ease: 'easeOut' }}
            whileTap={{ scale: 1.02, boxShadow: '0 4px 24px rgba(0,0,0,0.12)' }}
          >
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
              <img src={realTalkIcon} alt={t('home.real_talk')} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <p className="font-semibold" style={{ fontSize: '17px', color: '#2C1810' }}>
                {loading === 'real' ? t('home.opening') : t('home.real_talk')}
              </p>
              <p className="text-sm mt-0.5" style={{ color: '#999999' }}>
                {t('home.real_desc')}
              </p>
            </div>
          </motion.button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Index;
