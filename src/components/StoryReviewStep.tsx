import { useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Eye, ArrowRight, CheckCircle2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ReviewData {
  summary: string;
  pain_points: string[];
  emotional_undertones: string[];
}

interface StoryReviewStepProps {
  review: ReviewData;
  partnerPerspective: string | null;
  loadingPerspective: boolean;
  onRequestPerspective: () => void;
  onProceed: () => void;
}

const StoryReviewStep = ({
  review,
  partnerPerspective,
  loadingPerspective,
  onRequestPerspective,
  onProceed,
}: StoryReviewStepProps) => {
  const [showPerspective, setShowPerspective] = useState(false);

  const handleShowPerspective = () => {
    setShowPerspective(true);
    if (!partnerPerspective) onRequestPerspective();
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
          <h3 className="font-display text-base font-bold">Your Story — Reviewed</h3>
        </div>

        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Summary</p>
          <p className="text-sm font-body">{review.summary}</p>
        </div>

        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Pain Points</p>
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
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Emotional Undertones</p>
          <div className="flex flex-wrap gap-2">
            {review.emotional_undertones.map((emotion, i) => (
              <span key={i} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                {emotion}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Partner Perspective Option */}
      {!showPerspective ? (
        <button
          onClick={handleShowPerspective}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-secondary border-2 border-border text-sm font-bold hover:bg-accent transition-colors"
        >
          <Eye className="w-4 h-4" />
          See what AI thinks your partner might feel
        </button>
      ) : (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="p-4 rounded-2xl bg-accent/30 border-2 border-accent/50"
        >
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-primary" />
            <h3 className="font-display text-sm font-bold">What your partner might feel</h3>
          </div>
          {loadingPerspective ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing...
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
        onClick={onProceed}
        className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base btn-3d"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
        }}
      >
        <ArrowRight className="w-5 h-5" />
        Continue to Next Step
      </button>
    </motion.div>
  );
};

export default StoryReviewStep;
