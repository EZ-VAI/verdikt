import { useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Eye, ArrowRight, CheckCircle2, MessageCircleQuestion } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useLanguage } from '@/contexts/LanguageContext';

interface ReviewData {
  summary: string;
  pain_points: string[];
  emotional_undertones: string[];
  clarification_question?: string | null;
}

interface StoryReviewStepProps {
  review: ReviewData;
  partnerPerspective: string | null;
  loadingPerspective: boolean;
  onRequestPerspective: () => void;
  onProceed: (clarificationAnswer?: string) => void;
}

const StoryReviewStep = ({
  review,
  partnerPerspective,
  loadingPerspective,
  onRequestPerspective,
  onProceed,
}: StoryReviewStepProps) => {
  const [showPerspective, setShowPerspective] = useState(false);
  const [clarificationAnswer, setClarificationAnswer] = useState('');
  const [clarificationSkipped, setClarificationSkipped] = useState(false);
  const { t } = useLanguage();

  const handleShowPerspective = () => {
    setShowPerspective(true);
    if (!partnerPerspective) onRequestPerspective();
  };

  const hasClarification = !!review.clarification_question;
  const showClarificationCard = hasClarification && !clarificationSkipped;

  const handleProceed = () => {
    onProceed(clarificationAnswer.trim() || undefined);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      {/* Review Summary */}
      <div className="p-4 rounded-2xl bg-secondary border-2 border-border space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-primary" />
          <h3 className="font-display text-base font-bold">{t('review.your_story')}</h3>
        </div>

        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">{t('review.summary')}</p>
          <p className="text-sm font-body">{review.summary}</p>
        </div>

        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">{t('review.pain_points')}</p>
          <ul className="space-y-1.5">
            {review.pain_points.map((point, i) => (
              <li key={i} className="flex items-start gap-2 text-sm font-body">
                <span className="text-destructive mt-0.5 shrink-0">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">{t('review.emotional')}</p>
          <div className="flex flex-wrap gap-2">
            {review.emotional_undertones.map((emotion, i) => (
              <span key={i} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                {emotion}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Clarification Question Card */}
      {showClarificationCard && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-4 rounded-2xl bg-accent/20 border-2 border-accent/40 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <MessageCircleQuestion className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm font-body text-foreground leading-relaxed">
              {review.clarification_question}
            </p>
          </div>
          <textarea
            value={clarificationAnswer}
            onChange={(e) => setClarificationAnswer(e.target.value)}
            placeholder={t('review.clarification_placeholder') || 'Add a quick note if you want...'}
            className="w-full min-h-[72px] p-3 rounded-xl bg-background border border-border text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground/60"
          />
          <button
            onClick={() => setClarificationSkipped(true)}
            className="text-xs text-muted-foreground font-medium hover:text-foreground transition-colors"
          >
            {t('review.skip_clarification') || 'Skip this'}
          </button>
        </motion.div>
      )}

      {/* Partner Perspective Option */}
      {!showPerspective ? (
        <button
          onClick={handleShowPerspective}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-secondary border-2 border-border text-sm font-bold hover:bg-accent transition-colors"
        >
          <Eye className="w-4 h-4" />
          {t('review.see_perspective')}
        </button>
      ) : (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="p-4 rounded-2xl bg-accent/30 border-2 border-accent/50"
        >
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-primary" />
            <h3 className="font-display text-sm font-bold">{t('review.partner_feel')}</h3>
          </div>
          {loadingPerspective ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              {t('review.analyzing')}
            </div>
          ) : partnerPerspective ? (
            <div className="text-sm font-body prose prose-sm max-w-none">
              <ReactMarkdown>{partnerPerspective}</ReactMarkdown>
            </div>
          ) : null}
        </motion.div>
      )}

      {/* Proceed button */}
      <button
        onClick={handleProceed}
        className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base btn-3d"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
        }}
      >
        <ArrowRight className="w-5 h-5" />
        {t('review.continue')}
      </button>
    </motion.div>
  );
};

export default StoryReviewStep;
