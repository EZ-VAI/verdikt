import { motion } from 'framer-motion';
import { Zap, MessageCircle } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import { useLanguage } from '@/contexts/LanguageContext';

interface PartnerBriefingProps {
  partnerAName: string;
  topic: string | null;
  mode: 'quick' | 'real_talk';
  onContinue: () => void;
}

const SPEECH_BUBBLES_EN = [
  "Hmm... I've heard one side. Now convince me. 🐱",
  "Order in the court! Your turn to speak. ⚖️",
  "The evidence is piling up... what's YOUR story?",
  "I've got my gavel ready. Don't disappoint me.",
  "*adjusts tiny glasses* ...Proceed.",
];

const SPEECH_BUBBLES_ZH = [
  "嗯...我已经听了一方的说法。现在轮到你了 🐱",
  "肃静！该你发言了 ⚖️",
  "证据越来越多了...你的故事是什么？",
  "我的小锤子已经准备好了，别让我失望。",
  "*推了推小眼镜* ...请继续。",
];

const PartnerBriefing = ({ partnerAName, topic, mode, onContinue }: PartnerBriefingProps) => {
  const { t, language } = useLanguage();
  const isQuick = mode === 'quick';

  const displayName = partnerAName?.trim() || t('briefing.someone');
  const topicText = topic?.trim() || t('briefing.generic_topic');

  const bubbles = language === 'zh' ? SPEECH_BUBBLES_ZH : SPEECH_BUBBLES_EN;
  const bubble = bubbles[Math.floor(Math.random() * bubbles.length)];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8" style={{ backgroundColor: 'hsl(var(--background))' }}>
      <motion.div
        className="w-full max-w-sm space-y-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        {/* Judge cat with speech bubble */}
        <motion.div
          className="flex flex-col items-center"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.3 }}
        >
          <JudgeCat size="md" />

          {/* Speech bubble */}
          <motion.div
            className="relative mt-3 px-4 py-3 rounded-2xl bg-card border-2 border-border max-w-[280px]"
            style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
            initial={{ opacity: 0, scale: 0.8, y: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.35, type: 'spring', damping: 15 }}
          >
            {/* Bubble tail pointing up to cat */}
            <div
              className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-card border-l-2 border-t-2 border-border rotate-45"
            />
            <p className="text-sm font-body text-foreground text-center relative z-10 italic">
              {bubble}
            </p>
          </motion.div>
        </motion.div>

        {/* Context line */}
        <motion.h1
          className="text-center font-display text-2xl font-bold leading-snug"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.3 }}
        >
          <span style={{ color: '#FF416C' }}>{displayName}</span>{' '}
          {t('briefing.context_suffix')}
        </motion.h1>

        {/* Topic card */}
        <motion.div
          className="p-5 rounded-3xl bg-card"
          style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            {t('briefing.the_argument')}
          </p>
          <p className="text-xl font-display font-semibold text-foreground">
            {topicText}
          </p>
        </motion.div>

        {/* Explainer */}
        <motion.p
          className="text-center text-sm font-body leading-relaxed text-muted-foreground px-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.3 }}
        >
          {t('briefing.explainer')}
        </motion.p>

        {/* Mode pill */}
        <motion.div
          className="flex justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.28, duration: 0.3 }}
        >
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-secondary text-secondary-foreground border border-border">
            {isQuick ? (
              <><Zap className="w-3.5 h-3.5" /> {t('briefing.mode_quick')}</>
            ) : (
              <><MessageCircle className="w-3.5 h-3.5" /> {t('briefing.mode_real')}</>
            )}
          </span>
        </motion.div>

        {/* CTA */}
        <motion.button
          onClick={onContinue}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base btn-3d"
          style={{
            background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.3 }}
        >
          {t('briefing.cta')}
        </motion.button>

        {/* Footer */}
        <motion.p
          className="text-center text-xs font-body text-muted-foreground/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.3 }}
        >
          {t('briefing.footer')}
        </motion.p>
      </motion.div>
    </div>
  );
};

export default PartnerBriefing;
