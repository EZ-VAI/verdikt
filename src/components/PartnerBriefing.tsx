import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Zap, MessageCircle, Loader2 } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

interface PartnerBriefingProps {
  partnerAName: string;
  topic: string | null;
  mode: 'quick' | 'real_talk';
  onContinue: () => void;
  sideAStory?: string | null;
}

const SPEECH_BUBBLES_EN = [
  "I've heard one side. Now it's your turn.",
  "The evidence is building. What's your take?",
  "Your partner has spoken. Time for your side.",
  "Let's hear your perspective.",
];

const SPEECH_BUBBLES_ZH = [
  "听了一方的说法，现在轮到你了。",
  "证据越来越多了，你怎么看？",
  "对方已经提交了，该你了。",
  "请陈述你的观点。",
];

const PartnerBriefing = ({ partnerAName, topic, mode, onContinue, sideAStory }: PartnerBriefingProps) => {
  const { t, lang } = useLanguage();
  const isQuick = mode === 'quick';

  const displayName = partnerAName?.trim() || t('briefing.someone');
  
  const [isRefining, setIsRefining] = useState(false);
  const [refinedTopic, setRefinedTopic] = useState<{ title?: string; summary?: string; refined?: string } | null>(null);

  const bubbles = lang === 'zh' ? SPEECH_BUBBLES_ZH : SPEECH_BUBBLES_EN;
  const [bubble] = useState(() => bubbles[Math.floor(Math.random() * bubbles.length)]);

  // For Quick Settle: show A's actual story directly
  // For Real Talk: summarize A's story via refine-topic
  const contentToRefine = isQuick ? null : (sideAStory || topic);

  useEffect(() => {
    // Quick Settle doesn't need refining — show A's story directly
    if (isQuick) return;
    
    const refineTopic = async () => {
      const text = contentToRefine?.trim();
      if (!text) return;
      
      // Skip AI call for short, clear inputs (≤5 words / ≤30 chars)
      const wordCount = text.split(/\s+/).length;
      if (wordCount <= 5 && text.length <= 30) {
        setRefinedTopic({ refined: text });
        return;
      }
      
      setIsRefining(true);
      try {
        const { data, error } = await supabase.functions.invoke('refine-topic', {
          body: { topic: text, lang },
        });
        
        if (!error && data) {
          setRefinedTopic(data);
        }
      } catch (e) {
        console.error('Failed to refine topic:', e);
      } finally {
        setIsRefining(false);
      }
    };

    refineTopic();
  }, [contentToRefine, lang, isQuick]);

  // Determine what to display
  const getTopicDisplay = () => {
    // Quick Settle: show A's actual story text
    if (isQuick) {
      const storyText = sideAStory?.trim();
      if (storyText) {
        return {
          label: t('briefing.their_take'),
          title: null,
          text: storyText,
          isLoading: false,
        };
      }
      // Fallback to topic
      return {
        label: t('briefing.the_argument'),
        title: null,
        text: topic?.trim() || t('briefing.generic_topic'),
        isLoading: false,
      };
    }

    // Real Talk: show refined summary
    if (isRefining) {
      return {
        label: t('briefing.the_argument'),
        title: null,
        text: topic?.trim() || t('briefing.generic_topic'),
        isLoading: true,
      };
    }
    
    if (refinedTopic?.title && refinedTopic?.summary) {
      return { label: t('briefing.the_argument'), title: refinedTopic.title, text: refinedTopic.summary, isLoading: false };
    }
    
    if (refinedTopic?.refined) {
      return { label: t('briefing.the_argument'), title: null, text: refinedTopic.refined, isLoading: false };
    }
    
    return { label: t('briefing.the_argument'), title: null, text: topic?.trim() || t('briefing.generic_topic'), isLoading: false };
  };

  const topicDisplay = getTopicDisplay();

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

        {/* Topic / Story card */}
        <motion.div
          className="p-5 rounded-3xl bg-card"
          style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            {topicDisplay.label}
          </p>
          
          {topicDisplay.isLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              <p className="text-lg font-display text-muted-foreground">{topicDisplay.text}</p>
            </div>
          ) : (
            <>
              {topicDisplay.title && (
                <p className="text-xl font-display font-bold text-foreground mb-1">
                  {topicDisplay.title}
                </p>
              )}
              <p className={`font-display ${topicDisplay.title ? 'text-base text-muted-foreground' : 'text-xl font-semibold text-foreground'}`}>
                {topicDisplay.text}
              </p>
            </>
          )}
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
