import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Edit3, ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { TranscriptEntry } from './LiveSessionScreen';

interface TranscriptReviewScreenProps {
  transcript: TranscriptEntry[];
  nameA: string;
  nameB: string;
  sessionId: string | null;
  onGenerate: () => void;
  onBack: () => void;
}

const TranscriptReviewScreen = ({ transcript: initialTranscript, nameA, nameB, sessionId, onGenerate, onBack }: TranscriptReviewScreenProps) => {
  const [transcript, setTranscript] = useState<TranscriptEntry[]>(initialTranscript);
  const [loading, setLoading] = useState(false);

  // Fetch from DB if sessionId exists
  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    supabase
      .from('transcript_turns')
      .select('*')
      .eq('session_id', sessionId)
      .eq('is_final', true)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setTranscript(data.map(t => ({
            id: t.id,
            speaker: t.speaker as 'a' | 'b',
            text: t.text,
            final: t.is_final,
          })));
        }
        setLoading(false);
      });
  }, [sessionId]);

  const speakerColor = (s: 'a' | 'b') => s === 'a'
    ? { bg: 'hsl(350 80% 95%)', accent: 'hsl(350 100% 65%)' }
    : { bg: 'hsl(258 60% 95%)', accent: 'hsl(258 65% 71%)' };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="px-4 py-4 border-b border-border/50">
        <div className="flex items-center justify-between">
          <button onClick={onBack} className="text-sm font-semibold text-muted-foreground">Back</button>
          <h2 className="text-base font-bold text-foreground">Review transcript</h2>
          <div className="w-10" />
        </div>
        <p className="text-xs text-muted-foreground/60 text-center mt-1">
          {transcript.length} turns captured
        </p>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          transcript.map((entry, i) => {
            const colors = speakerColor(entry.speaker);
            const isA = entry.speaker === 'a';
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-start gap-3"
              >
                {/* Timeline dot */}
                <div className="flex flex-col items-center pt-1">
                  <div className="w-3 h-3 rounded-full" style={{ background: colors.accent }} />
                  {i < transcript.length - 1 && (
                    <div className="w-px flex-1 min-h-[20px] bg-border/50" />
                  )}
                </div>

                {/* Bubble */}
                <div className="flex-1 rounded-2xl px-4 py-2.5 mb-1" style={{ background: colors.bg }}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold" style={{ color: colors.accent }}>
                      {isA ? nameA : nameB}
                    </span>
                    <Edit3 className="w-3 h-3 text-muted-foreground/30" />
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed">{entry.text}</p>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Bottom */}
      <div className="px-4 pb-6 pt-3 bg-card/90 border-t border-border/50 safe-area-bottom">
        <motion.button
          onClick={onGenerate}
          disabled={transcript.length === 0}
          className="w-full py-4 rounded-2xl font-bold text-base text-primary-foreground shadow-lg transition-all active:scale-[0.98] disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
          whileTap={{ scale: 0.97 }}
        >
          <span className="flex items-center justify-center gap-2">
            Generate Verdikt
            <ArrowRight className="w-5 h-5" />
          </span>
        </motion.button>
      </div>
    </div>
  );
};

export default TranscriptReviewScreen;
