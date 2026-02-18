import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Lightbulb, Copy, Check, Loader2, ArrowLeft } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import BottomNav from '@/components/BottomNav';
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
  const [copied, setCopied] = useState(false);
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

  // Subscribe to realtime changes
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

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({ title: '🔗 Link copied!' });
    setTimeout(() => setCopied(false), 2000);
  };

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
      toast({ title: '🐾 Story submitted!' });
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

  // Debounced suggestion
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
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--gradient-hero)' }}>
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const sideColor = isA ? 'side-a' : 'side-b';

  return (
    <div className="min-h-screen pb-20" style={{ background: 'var(--gradient-hero)' }}>
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate('/')} className="p-2 rounded-full bg-card border border-border">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-lg">Your Side of the Story</h1>
            <p className="text-xs text-muted-foreground font-body">Tell Judge Whiskers what happened</p>
          </div>
          <JudgeCat size="sm" />
        </div>

        {/* Share link (only for side A) */}
        {isA && !submitted && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 rounded-xl bg-side-a-light border border-border"
          >
            <p className="text-xs font-body font-semibold text-foreground mb-2">📤 Share this link with your partner:</p>
            <div className="flex gap-2">
              <input
                readOnly
                value={shareLink}
                className="flex-1 p-2 rounded-lg bg-background border border-input text-xs font-body truncate"
              />
              <button
                onClick={handleCopy}
                className="p-2 rounded-lg bg-primary text-primary-foreground"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </motion.div>
        )}

        {submitted && waitingForPartner ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-4 mt-12"
          >
            <JudgeCat size="md" />
            <h2 className="font-display text-xl">Waiting for your partner...</h2>
            <p className="text-sm text-muted-foreground font-body">
              Once they submit their side, Judge Whiskers will deliberate! 🐾
            </p>
            {isA && (
              <div className="mt-4 p-3 rounded-xl bg-card border border-border">
                <p className="text-xs font-body text-muted-foreground mb-2">Share this link:</p>
                <div className="flex gap-2">
                  <input readOnly value={shareLink} className="flex-1 p-2 rounded-lg bg-background border border-input text-xs font-body truncate" />
                  <button onClick={handleCopy} className="p-2 rounded-lg bg-primary text-primary-foreground">
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        ) : !submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Name input */}
            <div>
              <label className="text-xs font-body font-semibold text-muted-foreground mb-1 block">Your name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name..."
                className="w-full p-3 rounded-xl bg-card border border-input text-sm font-body focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Story textarea */}
            <div>
              <label className="text-xs font-body font-semibold text-muted-foreground mb-1 block">What happened?</label>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Tell your side of the story... Be honest and detailed!"
                className="w-full p-3 rounded-xl bg-card border border-input text-sm font-body resize-none h-40 focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <p className="text-xs text-muted-foreground font-body mt-1">{story.length} characters</p>
            </div>

            {/* AI Suggestion */}
            {suggestion && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="p-3 rounded-xl bg-whisker/10 border border-whisker/30"
              >
                <div className="flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-whisker mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-body font-semibold text-foreground mb-1">Writing Tip from Judge Whiskers</p>
                    <p className="text-xs font-body text-muted-foreground">{suggestion}</p>
                  </div>
                </div>
              </motion.div>
            )}
            {sugLoading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-body">
                <Loader2 className="w-3 h-3 animate-spin" />
                Judge Whiskers is reading...
              </div>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting || !story.trim()}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl text-primary-foreground font-body font-bold text-sm transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: 'var(--gradient-primary)' }}
            >
              <Send className="w-4 h-4" />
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
              className="mt-4 px-6 py-2 rounded-full bg-primary text-primary-foreground font-body font-semibold text-sm"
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
