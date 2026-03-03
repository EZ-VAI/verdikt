import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Gavel, ArrowLeft, MessageSquare, Eye } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import JudgeCat from '@/components/JudgeCat';
import PercentageBar from '@/components/PercentageBar';
import CatReactionPicker from '@/components/CatReactionPicker';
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
      toast({ title: 'Error', description: 'Something went wrong', variant: 'destructive' });
    } finally {
      setJudging(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isJudged = caseData?.status === 'judged';
  const bothSubmitted = caseData?.side_a_story && caseData?.side_b_story;
  const formattedPerspective = formatBulletSections(caseData?.other_half_perspective, 3);
  const formattedExplanation = formatBulletSections(caseData?.explanation, 4);
  const formattedAdvice = formatBulletSections(caseData?.advice, 4);

  const stagger = { initial: { opacity: 0, y: 15 }, animate: { opacity: 1, y: 0 } };

  function formatBulletSections(raw?: string | null, maxPoints = 4) {
    if (!raw) return '';

    // Only skip if actual bullet lines already dominate (not just bold text)
    const bulletLines = (raw.match(/^\s*[-*]\s+\S/gm) || []).length;
    const totalLines = raw.split('\n').filter((l) => l.trim()).length;
    if (bulletLines > 0 && bulletLines / totalLines > 0.4) return raw;

    // Strip markdown headings (###) to just bold
    const cleaned = raw.replace(/^#{1,4}\s+/gm, '');

    const toSentences = (text: string) =>
      text
        .replace(/\*\*/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10)
        .slice(0, maxPoints);

    const chunks = cleaned.split(/\n\s*\n+/).map((c) => c.trim()).filter(Boolean);

    const formatted = chunks.map((chunk) => {
      // Match "To Partner A/B:" or "1. **Title:**" style headings
      const headingMatch = chunk.match(/^(?:To\s+Partner\s+[AB]:\s*[^\n]*|\d+\.\s*\*\*[^*]+\*\*:?)/i);
      const heading = headingMatch ? headingMatch[0].replace(/\*\*/g, '').replace(/^\d+\.\s*/, '').trim() : null;
      const body = heading ? chunk.slice(headingMatch![0].length).trim() : chunk;
      const points = toSentences(body || chunk);

      if (!points.length) return heading ? `**${heading}**` : '';

      const bullets = points.map((p) => `- ${p}`).join('\n');
      return heading ? `**${heading}**\n\n${bullets}` : bullets;
    }).filter(Boolean);

    return formatted.join('\n\n');
  }


  return (
    <div className="min-h-screen pb-20 bg-background">
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div className="flex items-center gap-3 mb-6" {...stagger}>
          <button onClick={() => navigate('/')} className="p-2 rounded-xl bg-secondary border-2 border-border btn-3d">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-extrabold">
              {isJudged ? 'The Verdict' : 'Case Room'}
            </h1>
            <p className="text-xs text-muted-foreground font-body">
              {isJudged ? 'The judge has spoken ⚖️' : 'Waiting for judgment...'}
            </p>
          </div>
          <JudgeCat size="sm" />
        </motion.div>

        {!bothSubmitted && (
          <motion.div className="text-center py-12" {...stagger}>
            <JudgeCat size="md" />
            <p className="mt-4 font-body text-sm text-muted-foreground">
              Waiting for both partners to submit their stories...
            </p>
          </motion.div>
        )}

        {bothSubmitted && !isJudged && !judging && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Story cards */}
            {[
              { label: caseData.side_a_name, story: caseData.side_a_story, color: 'side-a' },
              { label: caseData.side_b_name, story: caseData.side_b_story, color: 'side-b' },
            ].map(({ label, story, color }, i) => (
              <motion.div
                key={label}
                className="p-4 rounded-2xl bg-secondary border-2 border-border"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <p className={`text-sm font-display font-bold text-${color} mb-2`}>{label}'s Story</p>
                <p className="text-sm font-body text-foreground line-clamp-4">{story}</p>
              </motion.div>
            ))}

            <motion.button
              onClick={handleJudge}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold text-base btn-3d"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <Gavel className="w-5 h-5" />
              Get the Verdict!
            </motion.button>
          </motion.div>
        )}

        {judging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 space-y-4"
          >
            <JudgeCat size="lg" />
            <h2 className="font-display text-xl font-extrabold animate-pulse">Deliberating...</h2>
            <p className="text-sm text-muted-foreground font-body">This may take a moment ⚖️</p>
            <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
          </motion.div>
        )}

        {isJudged && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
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
            ].map(({ label, summary, color }, i) => summary && (
              <motion.div
                key={label}
                className="p-4 rounded-2xl bg-secondary border-2 border-border"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <p className={`text-xs font-display font-bold text-${color} mb-1`}>{label}'s Side</p>
                <div className="prose prose-sm max-w-none text-sm font-body text-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1 [&_li]:my-0.5">
                  <ReactMarkdown>{summary}</ReactMarkdown>
                </div>
              </motion.div>
            ))}

            {/* "What the other half might think" section */}
            {caseData.other_half_perspective && (
              <motion.div
                className="p-4 rounded-2xl bg-whisker/10 border-2 border-whisker/30"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="w-4 h-4 text-whisker" />
                  <h3 className="font-display text-sm font-bold">What your partner might be thinking</h3>
                </div>
                <div className="prose prose-sm max-w-none text-sm font-body text-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1 [&_li]:my-0.5">
                  <ReactMarkdown>{formattedPerspective}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            {/* Explanation */}
            <motion.div
              className="p-4 rounded-2xl bg-secondary border-2 border-border"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-4 h-4 text-primary" />
                <h3 className="font-display text-sm font-bold">The Explanation</h3>
              </div>
              <div className="prose prose-sm max-w-none text-sm font-body text-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1 [&_li]:my-0.5">
                <ReactMarkdown>{formattedExplanation}</ReactMarkdown>
              </div>
            </motion.div>

            {/* Advice */}
            {caseData.advice && (
              <motion.div
                className="p-4 rounded-2xl bg-primary/10 border-2 border-primary/20"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">💡</span>
                  <h3 className="font-display text-sm font-bold">Advice for You Both</h3>
                </div>
                <div className="prose prose-sm max-w-none text-sm font-body text-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1 [&_li]:my-0.5">
                  <ReactMarkdown>{formattedAdvice}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            <CatReactionPicker caseId={caseData.id} />
          </motion.div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default JudgmentResult;
