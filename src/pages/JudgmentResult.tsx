import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Gavel, ArrowLeft, MessageSquare } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import JudgeCat from '@/components/JudgeCat';
import PercentageBar from '@/components/PercentageBar';
import FeedbackForm from '@/components/FeedbackForm';
import BottomNav from '@/components/BottomNav';
import { getCaseByToken, requestJudgment, subscribeToCaseChanges } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const JudgmentResult = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [caseData, setCaseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [judging, setJudging] = useState(false);

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);
      setLoading(false);
    }).catch(() => {
      toast({ title: 'Case not found', variant: 'destructive' });
      navigate('/');
    });
  }, [token]);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!caseData?.id) return;
    const channel = subscribeToCaseChanges(caseData.id, (payload: any) => {
      setCaseData(payload.new);
      if (payload.new.status === 'judged') setJudging(false);
    });
    return () => { channel.unsubscribe(); };
  }, [caseData?.id]);

  const handleJudge = async () => {
    if (!caseData) return;
    setJudging(true);
    try {
      const result = await requestJudgment(caseData.id);
      setCaseData({ ...caseData, ...result, status: 'judged' });
    } catch {
      toast({ title: 'Error', description: 'Judge Whiskers had a hairball 🐱', variant: 'destructive' });
    } finally {
      setJudging(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--gradient-hero)' }}>
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isJudged = caseData?.status === 'judged';
  const isReady = caseData?.status === 'ready';
  const bothSubmitted = caseData?.side_a_story && caseData?.side_b_story;

  return (
    <div className="min-h-screen pb-20" style={{ background: 'var(--gradient-hero)' }}>
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate('/')} className="p-2 rounded-full bg-card border border-border">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-lg">
              {isJudged ? 'The Verdict is In!' : 'Case Room'}
            </h1>
            <p className="text-xs text-muted-foreground font-body">
              {isJudged ? 'Judge Whiskers has spoken 🐾' : 'Waiting for judgment...'}
            </p>
          </div>
          <JudgeCat size="sm" />
        </div>

        {!bothSubmitted && (
          <div className="text-center py-12">
            <JudgeCat size="md" />
            <p className="mt-4 font-body text-sm text-muted-foreground">
              Waiting for both partners to submit their stories...
            </p>
          </div>
        )}

        {bothSubmitted && !isJudged && !judging && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* Summaries */}
            {[
              { label: caseData.side_a_name, story: caseData.side_a_story, summary: caseData.side_a_summary, color: 'side-a' },
              { label: caseData.side_b_name, story: caseData.side_b_story, summary: caseData.side_b_summary, color: 'side-b' },
            ].map(({ label, story, summary, color }) => (
              <div key={label} className={`p-4 rounded-2xl border border-border bg-${color}-light/50`}>
                <h3 className={`font-display text-sm text-${color} mb-2`}>{label}'s Story</h3>
                {summary && (
                  <div className="mb-2 p-2 rounded-lg bg-card/50 border border-border">
                    <p className="text-[10px] font-body font-semibold text-muted-foreground uppercase tracking-wide mb-1">Summary</p>
                    <p className="text-xs font-body">{summary}</p>
                  </div>
                )}
                <p className="text-xs font-body text-muted-foreground line-clamp-4">{story}</p>
              </div>
            ))}

            <button
              onClick={handleJudge}
              className="w-full flex items-center justify-center gap-2 p-4 rounded-xl text-primary-foreground font-display text-sm transition-all hover:opacity-90"
              style={{ background: 'var(--gradient-primary)' }}
            >
              <Gavel className="w-5 h-5" />
              Let Judge Whiskers Decide!
            </button>
          </motion.div>
        )}

        {judging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 space-y-4"
          >
            <JudgeCat size="lg" />
            <h2 className="font-display text-xl animate-pulse">Judge Whiskers is deliberating...</h2>
            <p className="text-sm text-muted-foreground font-body">This may take a moment 🐾</p>
            <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
          </motion.div>
        )}

        {isJudged && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Verdict */}
            <div className="text-center">
              <JudgeCat size="md" />
            </div>

            <PercentageBar
              sideAPercent={caseData.side_a_percentage || 50}
              sideBPercent={caseData.side_b_percentage || 50}
              sideAName={caseData.side_a_name}
              sideBName={caseData.side_b_name}
            />

            {/* Summaries */}
            {[
              { label: caseData.side_a_name, summary: caseData.side_a_summary, color: 'side-a' },
              { label: caseData.side_b_name, summary: caseData.side_b_summary, color: 'side-b' },
            ].map(({ label, summary, color }) => summary && (
              <div key={label} className={`p-3 rounded-xl bg-${color}-light/30 border border-border`}>
                <p className={`text-xs font-display text-${color} mb-1`}>{label}'s Side (Summary)</p>
                <p className="text-xs font-body">{summary}</p>
              </div>
            ))}

            {/* Explanation */}
            <div className="p-4 rounded-2xl fur-shadow" style={{ background: 'var(--gradient-card)' }}>
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-4 h-4 text-primary" />
                <h3 className="font-display text-sm">Judge Whiskers' Explanation</h3>
              </div>
              <div className="prose prose-sm max-w-none text-xs font-body text-foreground">
                <ReactMarkdown>{caseData.explanation || ''}</ReactMarkdown>
              </div>
            </div>

            {/* Advice */}
            {caseData.advice && (
              <div className="p-4 rounded-2xl bg-whisker/10 border border-whisker/30">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">💡</span>
                  <h3 className="font-display text-sm">Advice for You Both</h3>
                </div>
                <div className="prose prose-sm max-w-none text-xs font-body text-foreground">
                  <ReactMarkdown>{caseData.advice}</ReactMarkdown>
                </div>
              </div>
            )}

            {/* Feedback */}
            <FeedbackForm caseId={caseData.id} />
          </motion.div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default JudgmentResult;
