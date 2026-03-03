import { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Share2, Loader2 } from 'lucide-react';
import ShareSheet from '@/components/ShareSheet';
import VoiceInputButton from '@/components/VoiceInputButton';
import JudgeCat from '@/components/JudgeCat';

interface PartnerInputStepProps {
  shareLink: string;
  partnerName: string;
  onPartnerNameChange: (name: string) => void;
  onSubmitPartnerStory: (story: string) => void;
  submitting: boolean;
}

const PartnerInputStep = ({
  shareLink,
  partnerName,
  onPartnerNameChange,
  onSubmitPartnerStory,
  submitting,
}: PartnerInputStepProps) => {
  const [mode, setMode] = useState<'choose' | 'share' | 'type'>('choose');
  const [partnerStory, setPartnerStory] = useState('');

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
          How would you like to get your partner's perspective?
        </p>
      </div>

      {mode === 'choose' && (
        <div className="space-y-3">
          <button
            onClick={() => setMode('share')}
            className="w-full flex items-center gap-3 p-4 rounded-2xl bg-secondary border-2 border-border hover:border-primary/50 transition-colors text-left"
          >
            <Share2 className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-bold">Send them a link</p>
              <p className="text-xs text-muted-foreground">They'll write their own side privately</p>
            </div>
          </button>

          <button
            onClick={() => setMode('type')}
            className="w-full flex items-center gap-3 p-4 rounded-2xl bg-secondary border-2 border-border hover:border-primary/50 transition-colors text-left"
          >
            <Send className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-bold">Type their story here</p>
              <p className="text-xs text-muted-foreground">If you know their side, enter it now</p>
            </div>
          </button>
        </div>
      )}

      {mode === 'share' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="p-4 rounded-2xl bg-secondary border-2 border-border">
            <p className="text-sm font-bold mb-3">📤 Send to your partner</p>
            <ShareSheet shareLink={shareLink} />
          </div>
          <button
            onClick={() => setMode('choose')}
            className="text-xs text-muted-foreground underline"
          >
            ← Back to options
          </button>
        </motion.div>
      )}

      {mode === 'type' && (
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
              <label className="text-xs font-body font-bold text-muted-foreground">Their side of the story</label>
              <VoiceInputButton
                onTranscript={(text) => setPartnerStory((prev) => prev + (prev ? ' ' : '') + text)}
              />
            </div>
            <textarea
              value={partnerStory}
              onChange={(e) => setPartnerStory(e.target.value)}
              placeholder="Type what they would say happened..."
              className="w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body resize-none h-36 focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="text-xs text-muted-foreground font-body mt-1">{partnerStory.length} characters</p>
          </div>

          <button
            onClick={() => onSubmitPartnerStory(partnerStory)}
            disabled={submitting || !partnerStory.trim()}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base disabled:opacity-50 btn-3d"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
            }}
          >
            <Send className="w-5 h-5" />
            {submitting ? 'Submitting...' : 'Submit & Get Judgment'}
          </button>

          <button
            onClick={() => setMode('choose')}
            className="text-xs text-muted-foreground underline block mx-auto"
          >
            ← Back to options
          </button>
        </motion.div>
      )}
    </motion.div>
  );
};

export default PartnerInputStep;
