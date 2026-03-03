import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Lightbulb, Loader2, ArrowLeft } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import BottomNav from '@/components/BottomNav';
import ShareSheet from '@/components/ShareSheet';
import { getCaseByToken, submitStory, getWritingSuggestion, subscribeToCaseChanges } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const WritePerspective = () => {
  const { token, side } = useParams<{ token: string; side: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [caseData, setCaseData] = useState<any>(null);
  const [name, setName] = useState('');
  const [story, setStory] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [sugLoading, setSugLoading] = useState(false);
  const [waitingForPartner, setWaitingForPartner] = useState(false);

  const isA = side === 'a';

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);
      const existingStory = isA ? data.side_a_story : data.side_b_story;
      if (existingStory) {
        setStory(existingStory);
        setSubmitted(true);
      }
      setName(isA ? data.side_a_name || '' : data.side_b_name || '');
      setLoading(false);
    }).catch(() => {
      toast({ title: 'Case not found', variant: 'destructive' });
      navigate('/');
    });
  }, [token]);

  useEffect(() => {
    if (!caseData?.id) return;
    const channel = subscribeToCaseChanges(caseData.id, (payload: any) => {
      const updated = payload.new;
      setCaseData(updated);
      if (updated.status === 'judged') {
        navigate(`/case/${token}/result`);
      }
    });
    return () => { channel.unsubscribe(); };
  }, [caseData?.id]);

  const shareLink = `${window.location.origin}/case/${token}/side/b`;

  const handleSubmit = async () => {
    if (!story.trim() || !caseData) return;
    setSubmitting(true);
    try {
      const updated = await submitStory(caseData.id, side as 'a' | 'b', story, name);
      setCaseData(updated);
      setSubmitted(true);
      if (updated.status === 'ready') {
        navigate(`/case/${token}/result`);
      } else {
        setWaitingForPartner(true);
      }
      toast({ title: '✅ Story submitted!' });
    } catch {
      toast({ title: 'Error', description: 'Could not submit story', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGetSuggestion = useCallback(async () => {
    if (!story.trim() || story.length < 20) return;
    setSugLoading(true);
    try {
      const data = await getWritingSuggestion(story);
      setSuggestion(data.suggestion);
    } catch {
      // silently fail
    } finally {
      setSugLoading(false);
    }
  }, [story]);

  useEffect(() => {
    if (submitted || story.length < 50) {
      setSuggestion('');
      return;
    }
    const timer = setTimeout(handleGetSuggestion, 3000);
    return () => clearTimeout(timer);
  }, [story, submitted]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-background">
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div
          className="flex items-center gap-3 mb-6"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button onClick={() => navigate('/')} className="p-2 rounded-xl bg-secondary border-2 border-border btn-3d">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-extrabold">Your Side</h1>
            <p className="text-xs text-muted-foreground font-body">Tell us what happened</p>
          </div>
          <JudgeCat size="sm" />
        </motion.div>

        {/* After submission: share or wait */}
        {submitted && waitingForPartner ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6 mt-4"
          >
            <div className="text-center">
              <JudgeCat size="md" />
              <h2 className="font-display text-xl font-extrabold mt-4">Story submitted! 🎉</h2>
              <p className="text-sm text-muted-foreground font-body mt-1">
                Now share the link with your partner so they can tell their side.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-secondary border-2 border-border">
              <p className="text-sm font-display font-bold mb-3">📤 Send to your partner</p>
              <ShareSheet shareLink={shareLink} />
            </div>
          </motion.div>
        ) : !submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Name input */}
            <div>
              <label className="text-xs font-body font-bold text-muted-foreground mb-1 block">Your name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name..."
                className="w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Story textarea */}
            <div>
              <label className="text-xs font-body font-bold text-muted-foreground mb-1 block">What happened?</label>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Tell your side of the story... Be honest and detailed!"
                className="w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body resize-none h-40 focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-muted-foreground font-body mt-1">{story.length} characters</p>
            </div>

            {/* AI Suggestion */}
            {suggestion && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="p-3 rounded-xl bg-whisker/10 border-2 border-whisker/30"
              >
                <div className="flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-whisker mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-body font-bold text-foreground mb-1">Writing Tip</p>
                    <p className="text-xs font-body text-muted-foreground">{suggestion}</p>
                  </div>
                </div>
              </motion.div>
            )}
            {sugLoading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-body">
                <Loader2 className="w-3 h-3 animate-spin" />
                Thinking...
              </div>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting || !story.trim()}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold text-base disabled:opacity-50 btn-3d"
            >
              <Send className="w-5 h-5" />
              {submitting ? 'Submitting...' : 'Submit My Side'}
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center mt-8"
          >
            <p className="font-body text-sm text-muted-foreground">Your story has been submitted!</p>
            <button
              onClick={() => navigate(`/case/${token}/result`)}
              className="mt-4 px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-body font-extrabold text-sm btn-3d"
            >
              View Result
            </button>
          </motion.div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default WritePerspective;
