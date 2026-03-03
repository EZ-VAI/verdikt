import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Gavel, ArrowLeft, MessageSquare, Eye } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import JudgeCat from '@/components/JudgeCat';
import PercentageBar from '@/components/PercentageBar';
import CategoryScores from '@/components/CategoryScores';
import CatReactionPicker from '@/components/CatReactionPicker';
import CatFightAnimation from '@/components/CatFightAnimation';
import FeedbackForm from '@/components/FeedbackForm';
import Confetti from '@/components/Confetti';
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

const mdClasses = "prose prose-sm max-w-none text-sm font-body [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_li]:my-1.5 [&_p]:my-1 [&_strong]:font-bold";

const cardStyle = {
  background: '#FFFFFF',
  borderRadius: '16px',
  boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
};

const JudgmentResult = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [caseData, setCaseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [judging, setJudging] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);
      setLoading(false);
      if (data.status === 'judged') setShowConfetti(true);
    }).catch(() => {
      toast({ title: 'Case not found', variant: 'destructive' });
      navigate('/');
    });
  }, [token]);

  useEffect(() => {
    if (!caseData?.id) return;
    const channel = subscribeToCaseChanges(caseData.id, (payload: any) => {
      setCaseData(payload.new);
      if (payload.new.status === 'judged') {
        setJudging(false);
        setShowConfetti(true);
      }
    });
    return () => { channel.unsubscribe(); };
  }, [caseData?.id]);

  const handleJudge = async () => {
    if (!caseData) return;
    setJudging(true);
    try {
      const result = await requestJudgment(caseData.id);
      setCaseData({ ...caseData, ...result, status: 'judged' });
      setShowConfetti(true);
    } catch {
      toast({ title: 'Error', description: 'Something went wrong', variant: 'destructive' });
    } finally {
      setJudging(false);
    }
  };

  const handleShare = async () => {
    const link = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Verdikt', text: `the cat has decided. ${link}`, url: link });
      } catch { /* cancelled */ }
    } else {
      navigator.clipboard.writeText(link);
      toast({ title: 'Link copied' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFFBF5' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#FF416C' }} />
      </div>
    );
  }

  const isJudged = caseData?.status === 'judged';
  const bothSubmitted = caseData?.side_a_story && caseData?.side_b_story;
  const isQuick = (caseData as any)?.mode === 'quick';

  const sideAWins = (caseData?.side_a_percentage || 0) >= (caseData?.side_b_percentage || 0);
  const winnerName = sideAWins ? caseData?.side_a_name : caseData?.side_b_name;
  const winnerAvatar = sideAWins ? (caseData?.side_a_avatar || 0) : (caseData?.side_b_avatar || 0);
  const loserAvatar = sideAWins ? (caseData?.side_b_avatar || 0) : (caseData?.side_a_avatar || 0);
  const winnerColor = sideAWins ? '#FF416C' : '#9B7FE8';
  const loserName = sideAWins ? caseData?.side_b_name : caseData?.side_a_name;

  return (
    <div className="min-h-screen pb-20" style={{ background: '#FFFBF5' }}>
      {showConfetti && <Confetti color={winnerColor} count={30} duration={2} />}

      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div
          className="flex items-center gap-3 mb-6"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-xl"
            style={{ ...cardStyle, borderRadius: '12px' }}
          >
            <ArrowLeft className="w-5 h-5" style={{ color: '#1A1A1A' }} />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-extrabold" style={{ color: '#1A1A1A', fontFamily: 'Nunito, sans-serif' }}>
              {isJudged ? (isQuick ? 'Verdict' : t('result.verdict')) : t('result.case_room')}
            </h1>
            <p className="text-xs" style={{ color: '#999999', fontFamily: 'Nunito, sans-serif' }}>
              {isJudged ? (isQuick ? "Here's what we think." : t('result.spoken')) : t('result.waiting_judgment')}
            </p>
          </div>
          <JudgeCat size="sm" />
        </motion.div>

        {!bothSubmitted && (
          <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <JudgeCat size="md" />
            <p className="mt-4 text-sm" style={{ color: '#999999' }}>{t('result.waiting_both')}</p>
          </motion.div>
        )}

        {bothSubmitted && !isJudged && !judging && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {[
              { label: caseData.side_a_name, story: caseData.side_a_story, color: '#FF416C' },
              { label: caseData.side_b_name, story: caseData.side_b_story, color: '#9B7FE8' },
            ].map(({ label, story, color }, i) => (
              <motion.div
                key={label}
                className="p-4"
                style={cardStyle}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <p className="text-sm font-bold mb-2" style={{ color }}>{label}'s Story</p>
                <p className="text-sm line-clamp-4" style={{ color: '#1A1A1A' }}>{story}</p>
              </motion.div>
            ))}

            <motion.button
              onClick={handleJudge}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-full font-extrabold text-base text-white"
              style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            {/* Avatars: winner large centered, loser small to side */}
            <motion.div
              className="flex justify-center items-end gap-4 pt-4"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
            >
              {/* Loser left (if A loses) or winner center */}
              {!sideAWins && (
                <div className="text-center mb-2">
                  <div
                    className="w-[52px] h-[52px] mx-auto rounded-full overflow-hidden"
                    style={{ filter: 'grayscale(100%)' }}
                  >
                    <img src={CAT_AVATARS[caseData?.side_a_avatar || 0]?.src} alt={caseData?.side_a_name} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#999999' }}>{caseData?.side_a_name}</p>
                </div>
              )}
              {/* Winner center */}
              <div className="text-center">
                <div
                  className="w-20 h-20 mx-auto rounded-full overflow-hidden"
                  style={{ boxShadow: '0 0 24px rgba(255,200,0,0.5)' }}
                >
                  <img src={CAT_AVATARS[winnerAvatar]?.src} alt={winnerName} className="w-full h-full object-cover" />
                </div>
                <p className="text-xs font-semibold mt-1" style={{ color: '#1A1A1A' }}>{winnerName}</p>
              </div>
              {/* Loser right (if B loses) */}
              {sideAWins && (
                <div className="text-center mb-2">
                  <div
                    className="w-[52px] h-[52px] mx-auto rounded-full overflow-hidden"
                    style={{ filter: 'grayscale(100%)' }}
                  >
                    <img src={CAT_AVATARS[caseData?.side_b_avatar || 0]?.src} alt={caseData?.side_b_name} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#999999' }}>{caseData?.side_b_name}</p>
                </div>
              )}
              {/* Loser left (if A wins, B is loser on right — already handled) */}
              {!sideAWins && null}
              {sideAWins && null}
            </motion.div>

            {/* Winner title bounces in from top */}
            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, type: 'spring', bounce: 0.5 }}
            >
              <h2 className="text-3xl font-black" style={{ color: '#1A1A1A', fontFamily: 'Nunito, sans-serif' }}>
                {winnerName} wins this one.
              </h2>
              {(caseData as any)?.topic && (
                <p className="text-sm mt-2" style={{ color: '#999999' }}>
                  Re: {(caseData as any).topic}
                </p>
              )}
            </motion.div>

            {/* Score pills animate from center outward */}
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.8, duration: 0.5 }}
              style={{ transformOrigin: 'center' }}
            >
              <PercentageBar
                sideAPercent={caseData.side_a_percentage || 50}
                sideBPercent={caseData.side_b_percentage || 50}
                sideAName={caseData.side_a_name}
                sideBName={caseData.side_b_name}
                highlightWinner
              />
            </motion.div>

            {/* Share button — immediately below score bar */}
            <motion.button
              onClick={handleShare}
              className="w-full py-4 rounded-full font-bold text-base text-white"
              style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0 }}
              whileTap={{ scale: 0.98 }}
            >
              Show them.
            </motion.button>

            {/* The Take card */}
            {caseData.explanation && (
              <motion.div
                className="p-5"
                style={cardStyle}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 }}
              >
                <p className="text-lg font-bold mb-2" style={{ color: '#1A1A1A', fontFamily: 'Nunito, sans-serif' }}>The Take</p>
                <div className={mdClasses} style={{ color: '#1A1A1A' }}>
                  <ReactMarkdown>{capBullets(caseData.explanation)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            {/* Advice card */}
            {caseData.advice && (
              <motion.div
                className="p-4"
                style={{ ...cardStyle, borderLeft: '3px solid #FF416C' }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.4 }}
              >
                <p className="text-sm font-bold mb-1" style={{ color: '#1A1A1A', fontFamily: 'Nunito, sans-serif' }}>Advice</p>
                <div className={mdClasses} style={{ color: '#1A1A1A' }}>
                  <ReactMarkdown>{capBullets(caseData.advice)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            <CatReactionPicker caseId={caseData.id} />
            <FeedbackForm caseId={caseData.id} />
          </motion.div>
        )}

        {/* ========== REAL TALK VERDICT ========== */}
        {isJudged && !isQuick && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            {/* Avatars: winner large, loser small */}
            <motion.div
              className="flex justify-center items-end gap-4 pt-4"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
            >
              {!sideAWins && (
                <div className="text-center mb-2">
                  <div className="w-[52px] h-[52px] mx-auto rounded-full overflow-hidden" style={{ filter: 'grayscale(100%)' }}>
                    <img src={CAT_AVATARS[caseData?.side_a_avatar || 0]?.src} alt={caseData?.side_a_name} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#999999' }}>{caseData?.side_a_name}</p>
                </div>
              )}
              <div className="text-center">
                <div className="w-20 h-20 mx-auto rounded-full overflow-hidden" style={{ boxShadow: '0 0 24px rgba(255,200,0,0.5)' }}>
                  <img src={CAT_AVATARS[winnerAvatar]?.src} alt={winnerName} className="w-full h-full object-cover" />
                </div>
                <p className="text-xs font-semibold mt-1" style={{ color: '#1A1A1A' }}>{winnerName}</p>
              </div>
              {sideAWins && (
                <div className="text-center mb-2">
                  <div className="w-[52px] h-[52px] mx-auto rounded-full overflow-hidden" style={{ filter: 'grayscale(100%)' }}>
                    <img src={CAT_AVATARS[caseData?.side_b_avatar || 0]?.src} alt={caseData?.side_b_name} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#999999' }}>{caseData?.side_b_name}</p>
                </div>
              )}
            </motion.div>

            {/* Score pills */}
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.8, duration: 0.5 }}
              style={{ transformOrigin: 'center' }}
            >
              <PercentageBar
                sideAPercent={caseData.side_a_percentage || 50}
                sideBPercent={caseData.side_b_percentage || 50}
                sideAName={caseData.side_a_name}
                sideBName={caseData.side_b_name}
                highlightWinner
              />
            </motion.div>

            {/* Share button — before content cards */}
            <motion.button
              onClick={handleShare}
              className="w-full py-4 rounded-full font-bold text-base text-white"
              style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0 }}
              whileTap={{ scale: 0.98 }}
            >
              Show them.
            </motion.button>

            {caseData.category_scores && (
              <motion.div
                className="p-4"
                style={cardStyle}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 }}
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
                  { label: caseData.side_a_name, summary: caseData.side_a_summary, color: '#FF416C' },
                  { label: caseData.side_b_name, summary: caseData.side_b_summary, color: '#9B7FE8' },
                ].map(({ label, summary, color }, i) => (
                  <motion.div
                    key={label}
                    className="p-3"
                    style={cardStyle}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.3 + i * 0.1 }}
                  >
                    <p className="text-xs font-bold mb-1" style={{ color }}>{label}</p>
                    <div className={mdClasses} style={{ color: '#1A1A1A' }}>
                      <ReactMarkdown>{capBullets(summary)}</ReactMarkdown>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {caseData.other_half_perspective && (
              <motion.div
                className="p-4"
                style={cardStyle}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="w-4 h-4" style={{ color: '#999999' }} />
                  <h3 className="text-sm font-bold" style={{ color: '#1A1A1A' }}>{t('result.partner_thinking')}</h3>
                </div>
                <div className={mdClasses} style={{ color: '#1A1A1A' }}>
                  <ReactMarkdown>{capBullets(caseData.other_half_perspective)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            {/* Explanation / The Take */}
            <motion.div
              className="p-4"
              style={cardStyle}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-4 h-4" style={{ color: '#FF416C' }} />
                <h3 className="text-sm font-bold" style={{ color: '#1A1A1A' }}>{t('result.explanation')}</h3>
              </div>
              <div className={mdClasses} style={{ color: '#1A1A1A' }}>
                <ReactMarkdown>{capBullets(caseData.explanation)}</ReactMarkdown>
              </div>
            </motion.div>

            {caseData.advice && (
              <motion.div
                className="p-4"
                style={{ ...cardStyle, borderLeft: '3px solid #FF416C' }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.4 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-sm font-bold" style={{ color: '#1A1A1A' }}>{t('result.advice')}</h3>
                </div>
                <div className={mdClasses} style={{ color: '#1A1A1A' }}>
                  <ReactMarkdown>{capBullets(caseData.advice)}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            <CatReactionPicker caseId={caseData.id} />
            <FeedbackForm caseId={caseData.id} />
          </motion.div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default JudgmentResult;
