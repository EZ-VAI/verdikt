import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { safeGoBack } from '@/lib/navigation';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/BottomNav';
import { getJudgeAvatar } from '@/lib/judgeAvatars';
import { useLanguage } from '@/contexts/LanguageContext';
import SEO from '@/components/SEO';

const FEATURES = [
  { icon: '⚖️', title: 'Unlimited Quick Settle and Real Talk', desc: 'No daily caps. Argue freely.' },
  { icon: '🐱', title: 'All 6 judges', desc: 'Mubabawu, Wulalamu, Polipupu, Wowuwu, Bakaku, Wachuchu' },
  { icon: '👀', title: "See your partner's full story", desc: 'Read exactly what they submitted.' },
  { icon: '📖', title: 'Complete verdict history', desc: 'Every case, from day one.' },
  { icon: '⏪', title: 'Verdict replay', desc: 'Re-read original submissions with timestamps.' },
  { icon: '📊', title: 'Monthly report card', desc: 'Who won more. The data speaks.' },
  { icon: '✏️', title: 'Custom judge name', desc: 'Rename your judge. Make it personal.' },
  { icon: '📄', title: 'PDF verdict memoir', desc: 'Export your entire case history.' },
  { icon: '🏆', title: 'Milestone cards', desc: 'Celebrate surviving each other.' },
];

const Premium = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const wachuchu = getJudgeAvatar('witch');

  return (
    <div className="min-h-screen pb-24 bg-background">
      <SEO title="Verdikt Premium – More Insight" description="Unlock deeper analysis, more context, and richer relationship insights with Verdikt Premium." path="/premium" />
      <div className="max-w-md mx-auto">
        {/* Hero */}
        <div
          className="relative px-6 pt-6 pb-10 rounded-b-[2rem]"
          style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
        >
          <button
            onClick={() => safeGoBack(navigate)}
            className="p-2 rounded-xl bg-primary-foreground/20 backdrop-blur mb-4"
          >
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>

          <div className="flex flex-col items-center text-center">
            <motion.div
              className="w-28 h-28 rounded-full overflow-hidden border-4 border-primary-foreground/30 shadow-xl mb-4"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', delay: 0.1 }}
            >
              <img src={wachuchu.src} alt={wachuchu.name} className="w-full h-full object-cover" />
            </motion.div>

            <motion.h1
              className="font-display text-2xl font-extrabold text-primary-foreground mb-1"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {t('premium.headline')}
            </motion.h1>

            <motion.p
              className="text-sm text-primary-foreground/80 font-body"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {t('premium.price')}
            </motion.p>
          </div>
        </div>

        {/* Feature cards */}
        <div className="px-4 -mt-4 space-y-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              className="flex items-start gap-3 p-4 rounded-2xl bg-card border border-border"
              style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
            >
              <span className="text-xl mt-0.5">{f.icon}</span>
              <div>
                <p className="font-display text-sm font-extrabold text-foreground">{f.title}</p>
                <p className="text-xs text-muted-foreground font-body mt-0.5">{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* CTA */}
        <div className="px-4 mt-8">
          <Button
            className="w-full h-14 rounded-2xl font-display font-extrabold text-base text-primary-foreground border-0"
            style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
            onClick={() => {
              navigate('/settings');
            }}
          >
            {t('premium.unlock')}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground font-body mt-3">
            {t('premium.cancel')}
          </p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Premium;
