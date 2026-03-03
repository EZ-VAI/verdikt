import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Gavel, ArrowLeft, MessageSquare, Eye, Trophy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import JudgeCat from '@/components/JudgeCat';
import PercentageBar from '@/components/PercentageBar';
import CategoryScores from '@/components/CategoryScores';
import CatReactionPicker from '@/components/CatReactionPicker';
import CatFightAnimation from '@/components/CatFightAnimation';
import FeedbackForm from '@/components/FeedbackForm';
import BottomNav from '@/components/BottomNav';
import { getCaseByToken, requestJudgment, subscribeToCaseChanges } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { CAT_AVATARS } from '@/lib/catAvatars';

function capBullets(raw?: string | null, maxWords = 15) {
  if (!raw) return '';
  return raw
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('**') || trimmed.startsWith('#')) return line;
      if (/^[-*]\s+/.test(trimmed)) {
        const prefix = trimmed.match(/^[-*]\s+/)![0];
        const text = trimmed.slice(prefix.length);
        const words = text.split(/\s+/).slice(0, maxWords);
        let capped = words.join(' ');
        if (!/[.!?]$/.test(capped)) capped += '.';
        return prefix + capped;
      }
      return line;
    })
    .join('\n');
}

const mdClasses = "prose prose-sm max-w-none text-sm font-body text-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_li]:my-1.5 [&_p]:my-1 [&_strong]:text-foreground";

const JudgmentResult = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();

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
  const isQuick = (caseData as any)?.mode === 'quick';

  const stagger = { initial: { opacity: 0, y: 15 }, animate: { opacity: 1, y: 0 } };

  // Determine winner for quick settle
  const winnerName = (caseData?.side_a_percentage || 0) >= (caseData?.side_b_percentage || 0)
    ? caseData?.side_a_name : caseData?.side_b_name;
  const winnerAvatar = (caseData?.side_a_percentage || 0) >= (caseData?.side_b_percentage || 0)
    ? (caseData?.side_a_avatar || 0) : (caseData?.side_b_avatar || 0);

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
              {isJudged ? (isQuick ? '🏆 Verdict' : t('result.verdict')) : t('result.case_room')}
            </h1>
            <p className="text-xs text-muted-foreground font-body">
              {isJudged ? (isQuick ? 'The people have spoken!' : t('result.spoken')) : t('result.waiting_judgment')}
            </p>
          </div>
          <JudgeCat size="sm" />
        </motion.div>

        {!bothSubmitted && (
          <motion.div className="text-center py-12" {...stagger}>
            <JudgeCat size="md" />
            <p className="mt-4 font-body text-sm text-muted-foreground">
              {t('result.waiting_both')}
            </p>
          </motion.div>
        )}

        {bothSubmitted && !isJudged && !judging && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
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
              {t('result.get_verdict')}
            </motion.button>
          </motion.div>
        )}

        {judging && (
          <CatFightAnimation
            sideAAvatar={caseData?.side_a_avatar || 0}
            sideBAvatar={caseData?.side_b_avatar || 0}
            sideAName={caseData?.side_a_name}
            sideBName={caseData?.side_b_name}
          />
        )}

        {/* ========== QUICK SETTLE VERDICT ========== */}
        {isJudged && isQuick && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Big winner announcement */}
            <motion.div
              className="text-center py-6"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', bounce: 0.5 }}
            >
              <div className="w-24 h-24 mx-auto mb-4 rounded-full overflow-hidden border-4 border-primary">
                <img
                  src={CAT_AVATARS[winnerAvatar]?.src}
                  alt="Winner"
                  className="w-full h-full object-cover"
                />
              </div>
              <h2 className="font-display text-3xl font-black">
                {winnerName} wins this one.
              </h2>
              {(caseData as any)?.topic && (
                <p className="text-sm text-muted-foreground font-body mt-2">
                  Re: {(caseData as any).topic}
                </p>
              )}
            </motion.div>

            {/* Big percentage bar */}
            <PercentageBar
              sideAPercent={caseData.side_a_percentage || 50}
              sideBPercent={caseData.side_b_percentage || 50}
              sideAName={caseData.side_a_name}
              sideBName={caseData.side_b_name}
            />

            {/* Punchy explanation */}
            {caseData.explanation && (
              <motion.div
                className="p-5 rounded-2xl bg-secondary border-2 border-border text-center"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <p className="text-lg font-display font-bold">The Take</p>
                <div className={`${mdClasses} mt-2`}>
                  <ReactMarkdown>{capBullets(caseData.explanation)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            {caseData.advice && (
              <motion.div
                className="p-4 rounded-2xl bg-primary/10 border-2 border-primary/20 text-center"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <p className="text-sm font-display font-bold">Advice</p>
                <div className={`${mdClasses} mt-1`}>
                  <ReactMarkdown>{capBullets(caseData.advice)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            <CatReactionPicker caseId={caseData.id} />

            {/* Feedback at the bottom, always visible */}
            <FeedbackForm caseId={caseData.id} />
          </motion.div>
        )}

        {/* ========== REAL TALK VERDICT ========== */}
        {isJudged && !isQuick && (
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

            {caseData.category_scores && (
              <motion.div
                className="p-4 rounded-2xl bg-secondary border-2 border-border"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <CategoryScores
                  scores={caseData.category_scores}
                  sideAName={caseData.side_a_name}
                  sideBName={caseData.side_b_name}
                />
              </motion.div>
            )}

            {(caseData.side_a_summary || caseData.side_b_summary) && (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: caseData.side_a_name, summary: caseData.side_a_summary, color: 'side-a' },
                  { label: caseData.side_b_name, summary: caseData.side_b_summary, color: 'side-b' },
                ].map(({ label, summary, color }, i) => (
                  <motion.div
                    key={label}
                    className="p-3 rounded-2xl bg-secondary border-2 border-border"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <p className={`text-xs font-display font-bold text-${color} mb-1`}>{label}</p>
                    <div className={mdClasses}>
                      <ReactMarkdown>{capBullets(summary)}</ReactMarkdown>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {caseData.other_half_perspective && (
              <motion.div
                className="p-4 rounded-2xl bg-whisker/10 border-2 border-whisker/30"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="w-4 h-4 text-whisker" />
                  <h3 className="font-display text-sm font-bold">{t('result.partner_thinking')}</h3>
                </div>
                <div className={mdClasses}>
                  <ReactMarkdown>{capBullets(caseData.other_half_perspective)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            <motion.div
              className="p-4 rounded-2xl bg-secondary border-2 border-border"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-4 h-4 text-primary" />
                <h3 className="font-display text-sm font-bold">{t('result.explanation')}</h3>
              </div>
              <div className={mdClasses}>
                <ReactMarkdown>{capBullets(caseData.explanation)}</ReactMarkdown>
              </div>
            </motion.div>

            {caseData.advice && (
              <motion.div
                className="p-4 rounded-2xl bg-primary/10 border-2 border-primary/20"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">💡</span>
                  <h3 className="font-display text-sm font-bold">{t('result.advice')}</h3>
                </div>
                <div className={mdClasses}>
                  <ReactMarkdown>{capBullets(caseData.advice)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            <CatReactionPicker caseId={caseData.id} />

            {/* Feedback always visible at bottom */}
            <FeedbackForm caseId={caseData.id} />
          </motion.div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default JudgmentResult;
