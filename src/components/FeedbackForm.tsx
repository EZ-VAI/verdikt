import { useState } from 'react';
import { Star, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { submitFeedback } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface FeedbackFormProps {
  caseId: string;
}

const FeedbackForm = ({ caseId }: FeedbackFormProps) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [suggestion, setSuggestion] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (rating === 0) return;
    setLoading(true);
    try {
      await submitFeedback(caseId, rating, suggestion || undefined);
      setSubmitted(true);
      toast({ title: '🐾 Thanks for your feedback!' });
    } catch {
      toast({ title: 'Oops!', description: 'Failed to submit feedback', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center p-4 rounded-2xl bg-secondary"
      >
        <p className="font-display text-lg">🐾 Thank mew!</p>
        <p className="text-sm text-muted-foreground font-body mt-1">Your feedback helps Judge Whiskers improve!</p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3 p-4 rounded-2xl bg-secondary/50 border border-border">
      <p className="font-display text-sm">Rate the judgment</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            onClick={() => setRating(star)}
            className="transition-transform hover:scale-125"
          >
            <Star
              className={`w-7 h-7 ${
                star <= (hoverRating || rating)
                  ? 'fill-whisker text-whisker'
                  : 'text-muted-foreground'
              }`}
            />
          </button>
        ))}
      </div>
      <AnimatePresence>
        {rating > 0 && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="space-y-2">
            <textarea
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              placeholder="Any suggestions for Judge Whiskers? 🐱"
              className="w-full p-3 rounded-xl bg-background border border-input text-sm font-body resize-none h-20 focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground font-body font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {loading ? 'Sending...' : 'Send Feedback'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FeedbackForm;
