import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { safeGoBack } from '@/lib/navigation';
import BottomNav from '@/components/BottomNav';
import { getJudgeAvatar } from '@/lib/judgeAvatars';
import { useLanguage } from '@/contexts/LanguageContext';
import JudgeAvatarPicker from '@/components/JudgeAvatarPicker';
import SEO from '@/components/SEO';

const FEATURES = [
  { icon: '📊', titleKey: 'premium.feat_pattern', descKey: 'premium.feat_pattern_desc' },
  { icon: '🎙️', titleKey: 'premium.feat_live', descKey: 'premium.feat_live_desc' },
  { icon: '⏱️', titleKey: 'premium.feat_30min', descKey: 'premium.feat_30min_desc' },
  { icon: '📖', titleKey: 'premium.feat_history', descKey: 'premium.feat_history_desc' },
  { icon: '📄', titleKey: 'premium.feat_pdf', descKey: 'premium.feat_pdf_desc' },
  { icon: '🏆', titleKey: 'premium.feat_milestone', descKey: 'premium.feat_milestone_desc' },
];

const Premium = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const wachuchu = getJudgeAvatar('witch');

  return (
    <div className="min-h-screen pb-24 bg-background">
      <SEO title="Verdikt Premium" description="Unlock deeper analysis, more context, and richer relationship insights with Verdikt Premium." path="/premium" />
      <div className="max-w-md mx-auto">
        {/* Hero */}
        <div
          className="relative px-6 pt-6 pb-14 rounded-b-[2.5rem]"
          style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
        >
          <button
            onClick={() => safeGoBack(navigate)}
            className="p-2 rounded-xl bg-primary-foreground/20 backdrop-blur mb-6"
          >
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>

          <div className="flex flex-col items-center text-center">
            <motion.div
              className="w-24 h-24 rounded-full overflow-hidden border-4 border-primary-foreground/30 shadow-xl mb-5"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', delay: 0.1 }}
            >
              <img src={wachuchu.src} alt={wachuchu.name} className="w-full h-full object-cover" />
            </motion.div>

            <motion.h1
              className="font-display text-2xl font-extrabold text-primary-foreground mb-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {t('premium.headline')}
            </motion.h1>

            <motion.div
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-foreground/20 backdrop-blur"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
              <span className="text-xs font-bold text-primary-foreground">
                {t('premium.beta_badge')}
              </span>
            </motion.div>
          </div>
        </div>

        {/* Beta notice */}
        <motion.div
          className="mx-4 -mt-5 p-4 rounded-2xl border border-border"
          style={{ background: 'hsl(30 60% 97.5%)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <p className="text-sm text-foreground font-display font-bold text-center mb-1">
            {t('premium.beta_title')}
          </p>
          <p className="text-xs text-muted-foreground font-body text-center leading-relaxed">
            {t('premium.beta_desc')}
          </p>
        </motion.div>

        {/* Judge avatar switcher hint */}
        <motion.div
          className="mx-4 mt-5 p-5 rounded-2xl border border-border"
          style={{ background: 'hsl(30 60% 97.5%)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <p className="text-sm text-foreground font-display font-bold text-center mb-3">
            {t('premium.try_judges')}
          </p>
          <JudgeAvatarPicker isPremium onLockedTap={() => {}} />
        </motion.div>

        {/* Feature cards */}
        <div className="px-4 mt-6 space-y-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.titleKey}
              className="flex items-start gap-3.5 p-4 rounded-2xl border border-border"
              style={{ background: 'hsl(30 60% 97.5%)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.06 }}
            >
              <span className="text-xl mt-0.5">{f.icon}</span>
              <div>
                <p className="font-display text-sm font-extrabold text-foreground">{t(f.titleKey)}</p>
                <p className="text-xs text-muted-foreground font-body mt-1 leading-relaxed">{t(f.descKey)}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Spacer */}
        <div className="h-6" />
      </div>
      <BottomNav />
    </div>
  );
};

export default Premium;
