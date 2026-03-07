import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Download } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import LanguagePicker from '@/components/LanguagePicker';
import UsageLimitModal from '@/components/UsageLimitModal';
import OnboardingScreen from '@/components/OnboardingScreen';
import AutoPlayVideo from '@/components/AutoPlayVideo';
import { createCase } from '@/lib/api';
import { canUseMode, incrementUsage } from '@/lib/premium';
import mubabawuIdle from '@/assets/mubabawu_idle.mp4';
import judgeDefault from '@/assets/judges-clean/judge-default.png';
import mubabawuPoster from '@/assets/mubabawu-poster.jpeg';
import quickSettleIcon from '@/assets/quick-settle-icon.png';
import realTalkIcon from '@/assets/real-talk-icon.png';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

const ONBOARDING_KEY = 'verdikt-onboarding-seen';

const Index = () => {
  const [loading, setLoading] = useState<'quick' | 'real' | null>(null);
  const [limitModal, setLimitModal] = useState<{ open: boolean; reason: 'quick_limit' | 'real_talk_limit' }>({ open: false, reason: 'quick_limit' });
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem(ONBOARDING_KEY));
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { isInstalled, triggerInstall } = useInstallPrompt();

  const handleStart = async (mode: 'quick' | 'real_talk') => {
    // Check usage limits if logged in
    if (user) {
      const { allowed, reason } = await canUseMode(user.id, mode);
      if (!allowed) {
        setLimitModal({ open: true, reason: reason as any });
        return;
      }
    }

    setLoading(mode === 'quick' ? 'quick' : 'real');
    try {
      const newCase = await createCase('Partner A', mode, undefined, user?.id);
      // Track usage
      if (user) {
        await incrementUsage(user.id, mode);
      }
      navigate(`/case/${newCase.share_token}/side/a`);
    } catch {
      setLoading(null);
    }
  };

  const cardStyle = {
    background: 'hsl(var(--card))',
    borderRadius: '16px',
    boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
  };

  const handleDismissOnboarding = () => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setShowOnboarding(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AnimatePresence>
        {showOnboarding && <OnboardingScreen onDismiss={handleDismissOnboarding} />}
      </AnimatePresence>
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
            className="w-[220px] h-[220px] overflow-hidden rounded-[32px]"
            style={{ background: '#FFFBF5', WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
          >
            <AutoPlayVideo
              src={mubabawuIdle}
              posterSrc={mubabawuPoster}
              fallbackSrc={judgeDefault}
              fallbackAlt="Mascot idle fallback"
              className="w-full h-full object-cover pointer-events-none"
              style={{ mixBlendMode: 'multiply' }}
            />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.h1
          className="text-4xl font-black mb-1 text-primary"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          Verdikt
        </motion.h1>

        {/* Tagline */}
        <motion.p
          className="text-base text-center mb-10 text-muted-foreground"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          {t('home.tagline')}
        </motion.p>

        {/* Mode cards */}
        <div className="w-full max-w-sm flex flex-col gap-4">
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
              <p className="font-bold text-xl text-foreground">
                {loading === 'quick' ? t('home.opening') : t('home.quick_settle')}
              </p>
              <p className="text-sm mt-0.5 text-muted-foreground">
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
              <p className="font-semibold text-[17px] text-foreground">
                {loading === 'real' ? t('home.opening') : t('home.real_talk')}
              </p>
              <p className="text-sm mt-0.5 text-muted-foreground">
                {t('home.real_desc')}
              </p>
            </div>
          </motion.button>

          {/* Install App prompt */}
          {!isInstalled && (
            <motion.button
              onClick={triggerInstall}
              className="w-full flex items-center gap-3 p-4 text-left transition-all duration-150"
              style={cardStyle}
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8, duration: 0.4, ease: 'easeOut' }}
              whileTap={{ scale: 1.02 }}
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 pointer-events-none">
                <Download className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 pointer-events-none">
                <p className="font-semibold text-sm text-foreground">📱 Install Verdikt</p>
                <p className="text-xs text-muted-foreground">Add to home screen for the best experience</p>
              </div>
            </motion.button>
          )}
        </div>
      </div>

      <UsageLimitModal
        open={limitModal.open}
        onClose={() => setLimitModal({ ...limitModal, open: false })}
        reason={limitModal.reason}
      />

      <BottomNav />
    </div>
  );
};

export default Index;
