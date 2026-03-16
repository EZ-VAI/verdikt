// Judge-reactive hero animation
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Sparkles } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import LegalFooter from '@/components/LegalFooter';
import LanguagePicker from '@/components/LanguagePicker';
import UsageLimitModal from '@/components/UsageLimitModal';
import OnboardingScreen from '@/components/OnboardingScreen';
import OnboardingFlow, { ONBOARDING_FLOW_KEY } from '@/components/OnboardingFlow';
import AutoPlayVideo from '@/components/AutoPlayVideo';
import PeaceStreakPill from '@/components/PeaceStreakPill';
import JudgeAvatarPicker from '@/components/JudgeAvatarPicker';
import { createCase, getAllCases } from '@/lib/api';
import { canUseMode, incrementUsage } from '@/lib/premium';
import { getSavedJudgeId, getJudgeVideo, getJudgeAvatar, onJudgeChange, JUDGE_AVATARS, JUDGE_VIDEO_MAP } from '@/lib/judgeAvatars';
import mubabawuPoster from '@/assets/mubabawu-poster.jpeg';
import quickSettleIcon from '@/assets/quick-settle-icon.png';
import realTalkIcon from '@/assets/real-talk-icon.png';
import liveVerdiktIcon from '@/assets/live-verdikt-icon.png';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import SEO from '@/components/SEO';

const ONBOARDING_KEY = 'verdikt-onboarding-seen';
const MILESTONES = [3, 7, 14, 30];

const Index = () => {
  const [loading, setLoading] = useState<'quick' | 'real' | null>(null);
  const [limitModal, setLimitModal] = useState<{ open: boolean; reason: 'quick_limit' | 'real_talk_limit' }>({ open: false, reason: 'quick_limit' });
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem(ONBOARDING_KEY));
  const [showOnboardingFlow, setShowOnboardingFlow] = useState(() => !localStorage.getItem(ONBOARDING_FLOW_KEY));
  const [peaceStreak, setPeaceStreak] = useState<number | null>(null);
  const [judgeId, setJudgeId] = useState(getSavedJudgeId);
  const [showJudgePicker, setShowJudgePicker] = useState(false);
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const { isInstalled, triggerInstall } = useInstallPrompt();
  const { toast } = useToast();

  // Listen for judge avatar changes
  useEffect(() => onJudgeChange(setJudgeId), []);

  useEffect(() => {
    Object.values(JUDGE_VIDEO_MAP).forEach((src) => {
      const video = document.createElement('video');
      video.src = src;
      video.preload = 'auto';
      video.muted = true;
      video.playsInline = true;
    });
  }, []);

  // Calculate peace streak and check milestones
  useEffect(() => {
    const calculateStreak = async () => {
      if (!user) {
        setPeaceStreak(null);
        return;
      }

      try {
        // Get the most recent case
        const cases = await getAllCases(user.id);
        
        if (!cases || cases.length === 0) {
          setPeaceStreak(null);
          return;
        }

        // Find the most recent case timestamp
        const mostRecent = new Date(cases[0].created_at);
        const today = new Date();
        
        // Calculate days difference
        const diffTime = today.getTime() - mostRecent.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        setPeaceStreak(diffDays);

        // Check for milestone toasts
        if (MILESTONES.includes(diffDays)) {
          // Get shown milestones from profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('shown_peace_milestones')
            .eq('id', user.id)
            .single();

          const shownMilestones = profile?.shown_peace_milestones || [];

          if (!shownMilestones.includes(diffDays)) {
            // Show toast with custom styling
            const milestoneMessages: Record<number, { en: string; zh: string }> = {
              3: { en: "3 days. Not bad.", zh: "3天了，不错嘛" },
              7: { en: "A whole week. The cat is proud.", zh: "一整周。猫猫骄傲了" },
              14: { en: "2 weeks. You two are getting good at this.", zh: "两周了，你们越来越厉害了" },
              30: { en: "30 days. The cat is unemployed.", zh: "30天了。猫猫失业了" },
            };

            const message = milestoneMessages[diffDays];
            if (message) {
              setTimeout(() => {
                toast({
                  description: lang === 'zh' ? message.zh : message.en,
                  duration: 3000,
                  className: "bg-white border-0 shadow-[0_4px_20px_rgba(0,0,0,0.08)] rounded-2xl max-w-[300px] mx-auto",
                });
              }, 1000);
            }

            // Update shown milestones
            await supabase
              .from('profiles')
              .update({ shown_peace_milestones: [...shownMilestones, diffDays] })
              .eq('id', user.id);
          }
        }
      } catch (e) {
        console.error('Failed to calculate streak:', e);
        setPeaceStreak(null);
      }
    };

    calculateStreak();
  }, [user, lang, toast]);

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

  // Accent colors per mode
  const modeAccents = {
    quick: { ring: 'rgba(255, 120, 130, 0.35)', dot: '#FF7882', bg: 'hsl(30 60% 97.5%)' },
    real:  { ring: 'rgba(155, 127, 232, 0.30)', dot: '#9B7FE8', bg: 'hsl(30 60% 97.5%)' },
    live:  { ring: 'rgba(255, 170, 120, 0.30)', dot: '#FFAA78', bg: 'hsl(30 60% 97.5%)' },
  };

  const cardBase = {
    borderRadius: '20px',
    boxShadow: '0 2px 12px rgba(44, 24, 16, 0.05)',
  };

  const handleDismissOnboarding = () => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setShowOnboarding(false);
  };

  const handleOnboardingFlowComplete = () => {
    setShowOnboardingFlow(false);
  };

  const shouldShowHome = !showOnboarding && !showOnboardingFlow;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO />
      <AnimatePresence>
        {showOnboarding && <OnboardingScreen onDismiss={handleDismissOnboarding} />}
      </AnimatePresence>
      <AnimatePresence>
        {!showOnboarding && showOnboardingFlow && (
          <OnboardingFlow onComplete={handleOnboardingFlowComplete} />
        )}
      </AnimatePresence>

      {shouldShowHome && (
        <>
          <div className="flex-1 flex flex-col items-center justify-center px-6 pb-32">
            {/* Language picker above hero */}
            <div className="w-full max-w-sm flex justify-end mb-3">
              <LanguagePicker />
            </div>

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
                <div className="w-full h-full">
                <AutoPlayVideo
                  src={getJudgeVideo(judgeId)}
                  fallbackSrc={getJudgeAvatar(judgeId).src}
                  fallbackAlt={`${getJudgeAvatar(judgeId).name} idle`}
                  className="w-full h-full object-cover pointer-events-none"
                  style={judgeId === 'noir'
                    ? { filter: 'brightness(1.1) saturate(1.03)', transform: 'scale(1.035) translateX(-4px)' }
                    : judgeId === 'default'
                      ? undefined
                      : { filter: 'brightness(1.1) saturate(1.03)' }}
                />
                </div>
              </motion.div>
            </motion.div>

            {/* Small judge switcher button */}
            <motion.button
              onClick={() => setShowJudgePicker(!showJudgePicker)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border mb-1"
              style={{ background: 'hsl(30 60% 97.5%)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              whileTap={{ scale: 0.95 }}
            >
              <Sparkles className="w-3 h-3 text-primary" />
              <span className="text-[11px] font-display font-bold text-foreground/70">
                {getJudgeAvatar(judgeId).name}
              </span>
              <span className="text-[10px] text-muted-foreground">▾</span>
            </motion.button>

            <AnimatePresence>
              {showJudgePicker && (
                <motion.div
                  className="w-full max-w-sm mb-2"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="p-3 rounded-2xl border border-border" style={{ background: 'hsl(30 60% 97.5%)' }}>
                    <JudgeAvatarPicker isPremium onLockedTap={() => {}} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Brand name */}
            <motion.h1
              className="text-4xl font-black mb-0 text-primary"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              Verdikt
            </motion.h1>

            {/* Slogan */}
            <motion.p
              className="text-lg font-bold text-center mb-1 text-foreground"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
            >
              Let the cat decide.
            </motion.p>

            {/* Supporting line */}
            <motion.p
              className="text-xs text-center mb-5 text-muted-foreground/60"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38, duration: 0.4 }}
            >
              AI companion for relationship arguments.
            </motion.p>

            {/* Mode cards */}
            <div className="w-full max-w-sm flex flex-col gap-4">
              {/* Quick Settle */}
              <motion.button
                onClick={() => handleStart('quick')}
                disabled={loading !== null}
                className="w-full flex items-center gap-4 p-5 text-left disabled:opacity-50 transition-all duration-150"
                style={{ ...cardBase, background: modeAccents.quick.bg }}
                initial={{ opacity: 0, x: -40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, duration: 0.4, ease: 'easeOut' }}
                whileTap={{ scale: 1.02, boxShadow: '0 4px 24px rgba(0,0,0,0.10)' }}
              >
                <div
                  className="w-11 h-11 rounded-2xl overflow-hidden shrink-0"
                  style={{ boxShadow: `0 0 0 2.5px ${modeAccents.quick.ring}` }}
                >
                  <img src={quickSettleIcon} alt={t('home.quick_settle')} className="w-full h-full object-cover" style={{ filter: 'brightness(1.04) saturate(0.95)' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[17px] leading-snug text-foreground">
                    {loading === 'quick' ? t('home.opening') : t('home.quick_settle')}
                  </p>
                  <p className="text-[13px] mt-0.5 text-foreground/55 leading-snug">
                    {t('home.quick_desc')}
                  </p>
                </div>
                <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: modeAccents.quick.dot }} />
              </motion.button>

              {/* Real Talk */}
              <motion.button
                onClick={() => handleStart('real_talk')}
                disabled={loading !== null}
                className="w-full flex items-center gap-4 p-5 text-left disabled:opacity-50 transition-all duration-150"
                style={{ ...cardBase, background: modeAccents.real.bg }}
                initial={{ opacity: 0, x: -40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.65, duration: 0.4, ease: 'easeOut' }}
                whileTap={{ scale: 1.02, boxShadow: '0 4px 24px rgba(0,0,0,0.10)' }}
              >
                <div
                  className="w-11 h-11 rounded-2xl overflow-hidden shrink-0"
                  style={{ boxShadow: `0 0 0 2.5px ${modeAccents.real.ring}` }}
                >
                  <img src={realTalkIcon} alt={t('home.real_talk')} className="w-full h-full object-cover" style={{ filter: 'brightness(1.04) saturate(0.95)' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[17px] leading-snug text-foreground">
                    {loading === 'real' ? t('home.opening') : t('home.real_talk')}
                  </p>
                  <p className="text-[13px] mt-0.5 text-foreground/55 leading-snug">
                    {t('home.real_desc')}
                  </p>
                </div>
                <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: modeAccents.real.dot }} />
              </motion.button>

              {/* Live Verdikt */}
              <motion.button
                onClick={() => navigate('/live')}
                disabled={loading !== null}
                className="w-full flex items-center gap-4 p-5 text-left disabled:opacity-50 transition-all duration-150"
                style={{ ...cardBase, background: modeAccents.live.bg }}
                initial={{ opacity: 0, x: -40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8, duration: 0.4, ease: 'easeOut' }}
                whileTap={{ scale: 1.02, boxShadow: '0 4px 24px rgba(0,0,0,0.10)' }}
              >
                <div
                  className="w-11 h-11 rounded-2xl overflow-hidden shrink-0"
                  style={{ boxShadow: `0 0 0 2.5px ${modeAccents.live.ring}` }}
                >
                  <img src={liveVerdiktIcon} alt={t('home.live_verdikt')} className="w-full h-full object-cover" style={{ filter: 'brightness(1.04) saturate(0.95)' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[17px] leading-snug text-foreground">
                    {t('home.live_verdikt')}
                  </p>
                  <p className="text-[13px] mt-0.5 text-foreground/55 leading-snug">
                    {t('home.live_desc')}
                  </p>
                </div>
                <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: modeAccents.live.dot }} />
              </motion.button>
            </div>

            {/* Peace streak pill - only show if user has case history */}
            {peaceStreak !== null && (
              <div className="mt-6">
                <PeaceStreakPill days={peaceStreak} />
              </div>
            )}
          </div>

          {!isInstalled && (
            <motion.button
              onClick={triggerInstall}
              className="fixed bottom-24 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-full bg-primary text-primary-foreground shadow-lg cursor-pointer"
              initial={{ opacity: 0, x: 80 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.2, type: 'spring', damping: 20, stiffness: 200 }}
              whileTap={{ scale: 0.95 }}
            >
              <Download className="w-4 h-4 pointer-events-none" />
              <span className="text-sm font-display font-bold pointer-events-none">Install App</span>
            </motion.button>
          )}

          <LegalFooter />
          <BottomNav />
        </>
      )}

      <UsageLimitModal
        open={limitModal.open}
        onClose={() => setLimitModal({ ...limitModal, open: false })}
        reason={limitModal.reason}
      />
    </div>
  );
};

export default Index;
