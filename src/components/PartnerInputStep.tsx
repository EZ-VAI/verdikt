import { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Share2, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';
import ShareSheet from '@/components/ShareSheet';
import VoiceInputButton from '@/components/VoiceInputButton';
import JudgeCat from '@/components/JudgeCat';
import AvatarPicker from '@/components/AvatarPicker';
import { reviewStory } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface ReviewData {
  summary: string;
  pain_points: string[];
  emotional_undertones: string[];
}

interface PartnerInputStepProps {
  shareLink: string;
  partnerName: string;
  onPartnerNameChange: (name: string) => void;
  onSubmitPartnerStory: (story: string) => void;
  submitting: boolean;
  partnerAvatar: number;
  onPartnerAvatarChange: (id: number) => void;
  mode?: 'quick' | 'real_talk';
}

const PartnerInputStep = ({
  shareLink,
  partnerName,
  onPartnerNameChange,
  onSubmitPartnerStory,
  submitting,
  partnerAvatar,
  onPartnerAvatarChange,
  mode = 'real_talk',
}: PartnerInputStepProps) => {
  const [currentMode, setCurrentMode] = useState<'choose' | 'share' | 'avatar' | 'type' | 'review'>('choose');
  const [partnerStory, setPartnerStory] = useState('');
  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const { toast } = useToast();

  const isQuick = mode === 'quick';
  const minChars = isQuick ? 1 : 80;

  const shareText = isQuick
    ? "My AI judge needs your side of the story 👀"
    : "I've shared my side. Now it's your turn!";

  const handleReviewStory = async () => {
    if (!partnerStory.trim()) return;
    if (partnerStory.trim().length < minChars) return;
    // Skip review for quick mode or short stories
    if (isQuick || partnerStory.trim().length < 20) {
      onSubmitPartnerStory(partnerStory);
      return;
    }
    setReviewLoading(true);
    setCurrentMode('review');
    try {
      const review = await reviewStory(partnerStory, partnerName);
      setReviewData(review);
    } catch {
      toast({ title: 'Could not generate review', variant: 'destructive' });
      setCurrentMode('type');
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="text-center">
        <JudgeCat size="sm" />
        <h2 className="font-display text-lg font-bold mt-3">Now, their side</h2>
        <p className="text-xs text-muted-foreground font-body mt-1">
          {currentMode === 'review' ? "Here's their story — reviewed" : "How would you like to get your partner's perspective?"}
        </p>
      </div>

      {currentMode === 'choose' && (
        <div className="space-y-3">
          <button
            onClick={() => setCurrentMode('share')}
            className="w-full flex items-center gap-3 p-4 rounded-2xl bg-secondary border-2 border-border hover:border-primary/50 transition-colors text-left"
          >
            <Share2 className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-bold">Send them a link</p>
              <p className="text-xs text-muted-foreground">They'll write their own side privately</p>
            </div>
          </button>

          <button
            onClick={() => setCurrentMode('avatar')}
            className="w-full flex items-center gap-3 p-4 rounded-2xl bg-secondary border-2 border-border hover:border-primary/50 transition-colors text-left"
          >
            <Send className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-bold">Type their story here</p>
              <p className="text-xs text-muted-foreground">Pick their avatar & enter their side</p>
            </div>
          </button>
        </div>
      )}

      {currentMode === 'share' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="p-4 rounded-2xl bg-secondary border-2 border-border">
            <p className="text-sm font-bold mb-3">📤 Send to your partner</p>
            <ShareSheet shareLink={shareLink} text={shareText} />
          </div>
          <button
            onClick={() => setCurrentMode('choose')}
            className="text-xs text-muted-foreground underline"
          >
            ← Back to options
          </button>
        </motion.div>
      )}

      {currentMode === 'avatar' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="text-center">
            <h3 className="font-display text-base font-bold mb-1">Pick their avatar 🐱</h3>
            <p className="text-xs text-muted-foreground font-body">Choose a cat that represents your partner</p>
          </div>
          <AvatarPicker selected={partnerAvatar} onSelect={onPartnerAvatarChange} />
          <button
            onClick={() => setCurrentMode('type')}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base btn-3d"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
            }}
          >
            Write their story →
          </button>
          <button
            onClick={() => setCurrentMode('choose')}
            className="text-xs text-muted-foreground underline block mx-auto"
          >
            ← Back to options
          </button>
        </motion.div>
      )}

      {currentMode === 'type' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div>
            <label className="text-xs font-body font-bold text-muted-foreground mb-1 block">Partner's name</label>
            <input
              type="text"
              value={partnerName}
              onChange={(e) => onPartnerNameChange(e.target.value)}
              placeholder="Their name..."
              className="w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-body font-bold text-muted-foreground">
                {isQuick ? 'Their hot take' : 'Their side of the story'}
              </label>
              <VoiceInputButton
                onTranscript={(text) => setPartnerStory((prev) => prev + (prev ? ' ' : '') + text)}
              />
            </div>
            <textarea
              value={partnerStory}
              onChange={(e) => setPartnerStory(e.target.value)}
              placeholder={isQuick ? "What's their take?" : 'Type what they would say happened...'}
              className={`w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-primary ${isQuick ? 'h-24' : 'h-36'}`}
            />
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-muted-foreground font-body">{partnerStory.length} characters</p>
              {!isQuick && partnerStory.trim().length > 0 && partnerStory.trim().length < minChars && (
                <p className="text-xs text-destructive font-body">
                  {minChars - partnerStory.trim().length} more needed
                </p>
              )}
            </div>
          </div>

          <button
            onClick={handleReviewStory}
            disabled={!partnerStory.trim() || partnerStory.trim().length < minChars}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base disabled:opacity-50 btn-3d"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
            }}
          >
            <Send className="w-5 h-5" />
            {isQuick ? 'Submit & Judge' : 'Review & Submit'}
          </button>

          <button
            onClick={() => setCurrentMode('choose')}
            className="text-xs text-muted-foreground underline block mx-auto"
          >
            ← Back to options
          </button>
        </motion.div>
      )}

      {currentMode === 'review' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          {reviewLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground font-body">Analyzing their story...</p>
            </div>
          ) : reviewData ? (
            <>
              <div className="p-4 rounded-2xl bg-secondary border-2 border-border space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <h3 className="font-display text-base font-bold">
                    {partnerName ? `${partnerName}'s Story` : "Partner's Story"} — Reviewed
                  </h3>
                </div>

                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Summary</p>
                  <p className="text-sm font-body">{reviewData.summary}</p>
                </div>

                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Pain Points</p>
                  <ul className="space-y-1.5">
                    {reviewData.pain_points.map((point, i) => (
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
                    {reviewData.emotional_undertones.map((emotion, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {emotion}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCurrentMode('type')}
                  className="flex-1 py-3.5 rounded-2xl bg-secondary border-2 border-border text-sm font-bold hover:bg-accent transition-colors"
                >
                  ← Edit Story
                </button>
                <button
                  onClick={() => onSubmitPartnerStory(partnerStory)}
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl text-primary-foreground font-bold text-sm disabled:opacity-50 btn-3d"
                  style={{
                    background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
                  }}
                >
                  <ArrowRight className="w-4 h-4" />
                  {submitting ? 'Submitting...' : 'Get Judgment'}
                </button>
              </div>
            </>
          ) : null}
        </motion.div>
      )}
    </motion.div>
  );
};

export default PartnerInputStep;
