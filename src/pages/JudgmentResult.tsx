import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { safeGoBack } from '@/lib/navigation';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { Loader2, Gavel, ArrowLeft, Eye, Share2, MessageCircleQuestion } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import FullStoriesSection from '@/components/FullStoriesSection';
import PercentageBar from '@/components/PercentageBar';
import CategoryScores from '@/components/CategoryScores';
import CatReactionPicker from '@/components/CatReactionPicker';
import CatFightAnimation from '@/components/CatFightAnimation';
import FeedbackForm from '@/components/FeedbackForm';
import Confetti from '@/components/Confetti';
import DramaticReveal from '@/components/DramaticReveal';
import BottomNav from '@/components/BottomNav';
import OpenInAppBanner from '@/components/OpenInAppBanner';
import VerdictShareCard from '@/components/VerdictShareCard';
import PartnerPerspectiveCard from '@/components/PartnerPerspectiveCard';
import CaseClosedStamp from '@/components/CaseClosedStamp';
import TauntSelectionSheet from '@/components/TauntSelectionSheet';
import TauntOverlay from '@/components/TauntOverlay';
import CatLopsidedReaction from '@/components/CatLopsidedReaction';
import VerdictLoginWall from '@/components/VerdictLoginWall';
import { getCaseByToken, requestJudgment, subscribeToCaseChanges, detectClarification, updateCaseClarification } from '@/lib/api';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { CAT_AVATARS } from '@/lib/catAvatars';
import LanguagePicker from '@/components/LanguagePicker';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { normalizePercents } from '@/lib/utils';
import { getSavedJudgeId, getJudgeRevealVideo, getJudgeAvatar } from '@/lib/judgeAvatars';
import { usePreloadVideo } from '@/hooks/usePreloadVideo';
import deliberatingVideo from '@/assets/animations/deliberating.mp4';

const TEXT_COLOR = '#2C1810';
const BODY_COLOR = '#555555';
const SIDE_A_COLOR = '#FF416C';
const SIDE_B_COLOR = '#9B7FE8';

const cardStyle = {
  background: '#FFFFFF',
  borderRadius: '24px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
  padding: '24px',
};

const sectionTitle = {
  fontSize: '13px',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.08em',
  color: SIDE_A_COLOR,
  fontWeight: 700,
  fontFamily: 'Nunito, sans-serif',
};

const JUDGE_STYLE_MAP: Record<string, {
  accent: string;
  tint: string;
  border: string;
  labelEn: string;
  labelZh: string;
  verbEn: 'found' | 'believes';
  verbZh: '认为' | '判断';
}> = {
  default: {
    accent: '#FF6B35',
    tint: 'rgba(255, 107, 53, 0.08)',
    border: 'rgba(255, 107, 53, 0.16)',
    labelEn: 'Mubabawu',
    labelZh: 'Mubabawu',
    verbEn: 'believes',
    verbZh: '认为',
  },
  classic: {
    accent: '#C08457',
    tint: 'rgba(192, 132, 87, 0.09)',
    border: 'rgba(192, 132, 87, 0.18)',
    labelEn: 'Wulalamu',
    labelZh: 'Wulalamu',
    verbEn: 'believes',
    verbZh: '认为',
  },
  officer: {
    accent: '#E56B6F',
    tint: 'rgba(229, 107, 111, 0.08)',
    border: 'rgba(229, 107, 111, 0.18)',
    labelEn: 'Polipupu',
    labelZh: 'Polipupu',
    verbEn: 'found',
    verbZh: '判断',
  },
  royal: {
    accent: '#D4A373',
    tint: 'rgba(212, 163, 115, 0.1)',
    border: 'rgba(212, 163, 115, 0.2)',
    labelEn: 'Wowuwu',
    labelZh: 'Wowuwu',
    verbEn: 'believes',
    verbZh: '认为',
  },
  noir: {
    accent: '#6D6875',
    tint: 'rgba(109, 104, 117, 0.1)',
    border: 'rgba(109, 104, 117, 0.2)',
    labelEn: 'Bakaku',
    labelZh: 'Bakaku',
    verbEn: 'found',
    verbZh: '判断',
  },
  witch: {
    accent: '#9C6644',
    tint: 'rgba(156, 102, 68, 0.1)',
    border: 'rgba(156, 102, 68, 0.2)',
    labelEn: 'Wachuchu',
    labelZh: 'Wachuchu',
    verbEn: 'believes',
    verbZh: '认为',
  },
};

/** Scroll-reveal wrapper */
const ScrollReveal = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{ duration: 0.5, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  );
};

/** Turn markdown bullet text into an array of plain sentences */
function extractSentences(raw?: string | null, max = 3): string[] {
  if (!raw) return [];
  const lines = raw
    .split('\n')
    .map((l) => l.replace(/^[-*]\s+/, '').replace(/^#+\s+/, '').replace(/\*\*/g, '').trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
  return lines.slice(0, max);
}

/** Trim text to N words — finds last complete sentence within limit */
function trimWords(raw?: string | null, maxWords = 35): string {
  if (!raw) return '';
  const plain = raw.replace(/^[-*#]+\s*/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim();
  const words = plain.split(/\s+/);
  if (words.length <= maxWords) {
    let result = words.join(' ');
    if (!/[.!?]$/.test(result)) result += '.';
    return result;
  }
  const capped = words.slice(0, maxWords).join(' ');
  const lastSentenceEnd = Math.max(capped.lastIndexOf('.'), capped.lastIndexOf('!'), capped.lastIndexOf('?'));
  if (lastSentenceEnd > 0) {
    return capped.slice(0, lastSentenceEnd + 1);
  }
  return capped + '.';
}

const JudgmentResult = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, lang } = useLanguage();
  const isZh = lang === 'zh';

  const [caseData, setCaseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [judging, setJudging] = useState(false);
  const judgingStartRef = useRef<number>(0);
  const pendingResultRef = useRef<any>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [_showPartnerFeelings, _setShowPartnerFeelings] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [showReveal, setShowReveal] = useState(false);
  const [revealDone, setRevealDone] = useState(false);
  const [showStamp, setShowStamp] = useState(false);
  const [showPostInstall, setShowPostInstall] = useState(false);
  const [showTauntSheet, setShowTauntSheet] = useState(false);
  const [tauntSending, setTauntSending] = useState(false);
  const [tauntDelivered, setTauntDelivered] = useState(false);
  const [showTauntOverlay, setShowTauntOverlay] = useState(false);
  const [showRubItIn, setShowRubItIn] = useState(false);
  const [clarificationQuestion, setClarificationQuestion] = useState<string | null>(null);
  const [clarificationAnswer, setClarificationAnswer] = useState('');
  const [clarificationSkipped, setClarificationSkipped] = useState(false);
  const [clarificationLoading, setClarificationLoading] = useState(false);
  const clarificationCheckedRef = useRef(false);
  const { isInstalled, triggerInstall } = useInstallPrompt();
  // Preload deliberating + reveal videos as early as possible for stability.
  usePreloadVideo(deliberatingVideo);
  usePreloadVideo(getJudgeRevealVideo(getSavedJudgeId()));
  // Detect which side the current viewer is based on localStorage marker
  const viewerSide = (() => {
    const stored = localStorage.getItem(`verdikt-side-${token}`);
    if (stored === 'a' || stored === 'b') return stored;
    return null;
  })();

  const revealSeenKey = token ? `verdikt-reveal-seen-${token}` : null;

  const shouldPlayDramaticReveal = useCallback((_data: any) => {
    // Always play dramatic reveal for every verdict
    return true;
  }, []);

  // Show post-submission install banner for Partner B after a short delay
  useEffect(() => {
    if (viewerSide === 'b' && !isInstalled && !window.matchMedia('(display-mode: standalone)').matches) {
      const timer = setTimeout(() => setShowPostInstall(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [viewerSide, isInstalled]);

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);
      setLoading(false);

      if (data.status === 'deliberating' || data.status === 'judging') {
        if (!judgingStartRef.current) judgingStartRef.current = Date.now();
        setJudging(true);
        return;
      }

      if (data.status !== 'judged') return;

      const alreadySeen = revealSeenKey ? sessionStorage.getItem(revealSeenKey) === '1' : false;
      if (!alreadySeen && shouldPlayDramaticReveal(data)) {
        setShowReveal(true);
        setRevealDone(false);
        setShowConfetti(false);
      } else {
        setShowReveal(false);
        setRevealDone(true);
        setShowConfetti(true);
      }
    }).catch(() => {
      toast({ title: t('error.case_not_found'), variant: 'destructive' });
      navigate('/');
    });
  }, [token, navigate, t, toast, revealSeenKey, shouldPlayDramaticReveal]);

  useEffect(() => {
    if (!caseData?.id) return;
    const channel = subscribeToCaseChanges(caseData.id, (payload: any) => {
      if (payload.new.status === 'deliberating' || payload.new.status === 'judging') {
        setCaseData(payload.new);
        if (!judgingStartRef.current) judgingStartRef.current = Date.now();
        setJudging(true);
      } else if (payload.new.status === 'judged') {
        const elapsed = judgingStartRef.current ? Date.now() - judgingStartRef.current : 6500;
        const remaining = Math.max(0, 6500 - elapsed);
        setTimeout(() => {
          setCaseData(payload.new);
          setJudging(false);
          const alreadySeen = revealSeenKey ? sessionStorage.getItem(revealSeenKey) === '1' : false;
          if (!alreadySeen && shouldPlayDramaticReveal(payload.new)) {
            setShowReveal(true);
            setRevealDone(false);
            setShowConfetti(false);
          } else {
            setShowReveal(false);
            setRevealDone(true);
            setShowConfetti(true);
          }
        }, remaining);
      } else {
        setCaseData(payload.new);
      }

      // Realtime taunt delivery: if taunt_type just appeared and viewer is loser
      if (payload.new.taunt_type && !payload.old?.taunt_type && !payload.new.taunt_seen) {
        const aWins = (payload.new.side_a_percentage || 0) > (payload.new.side_b_percentage || 0);
        const viewerIsLoser = viewerSide === 'a' ? !aWins : viewerSide === 'b' ? aWins : false;
        if (viewerIsLoser) {
          setShowTauntOverlay(true);
        }
      }
    });
    return () => { channel.unsubscribe(); };
  }, [caseData?.id, revealSeenKey, shouldPlayDramaticReveal, viewerSide]);

  // Show "Rub it in" button 2s after verdict loads (winner only, non-tie, no prior taunt)
  useEffect(() => {
    if (!caseData || caseData.status !== 'judged' || !revealDone) return;
    const aP = caseData.side_a_percentage || 0;
    const bP = caseData.side_b_percentage || 0;
    if (aP === bP) return; // tie
    if (caseData.taunt_type) { setTauntDelivered(true); return; }
    const aWins = aP > bP;
    const viewerIsWinner = (viewerSide === 'a' && aWins) || (viewerSide === 'b' && !aWins);
    if (!viewerIsWinner) return;
    const timer = setTimeout(() => setShowRubItIn(true), 2000);
    return () => clearTimeout(timer);
  }, [caseData?.status, revealDone, caseData?.taunt_type]);

  // On initial load: if loser and taunt exists but not seen, show overlay
  useEffect(() => {
    if (!caseData || caseData.status !== 'judged' || !revealDone) return;
    if (!caseData.taunt_type || caseData.taunt_seen) return;
    const aP = caseData.side_a_percentage || 0;
    const bP = caseData.side_b_percentage || 0;
    if (aP === bP) return;
    const aWins = aP > bP;
    const viewerIsLoser = (viewerSide === 'a' && !aWins) || (viewerSide === 'b' && aWins);
    if (viewerIsLoser) setShowTauntOverlay(true);
  }, [caseData?.status, revealDone]);

  // Detect clarification when both stories are ready
  useEffect(() => {
    if (!caseData || caseData.status === 'judged' || clarificationCheckedRef.current) return;
    if (!caseData.side_a_story || !caseData.side_b_story) return;
    clarificationCheckedRef.current = true;
    setClarificationLoading(true);
    detectClarification(
      caseData.side_a_story,
      caseData.side_b_story,
      caseData.side_a_name,
      caseData.side_b_name,
      caseData.topic
    ).then((result) => {
      setClarificationQuestion(result.clarification_question || null);
    }).catch(() => {
      // Non-critical
    }).finally(() => {
      setClarificationLoading(false);
    });
  }, [caseData?.id, caseData?.side_a_story, caseData?.side_b_story]);

  const handleSendTaunt = async (tauntType: string) => {
    if (!caseData?.id) return;
    setTauntSending(true);
    try {
      await supabase.from('cases').update({ taunt_type: tauntType }).eq('id', caseData.id);
      setCaseData((prev: any) => ({ ...prev, taunt_type: tauntType }));
      setTauntDelivered(true);
      setShowTauntSheet(false);
    } catch { /* ignore */ }
    setTauntSending(false);
  };

  const handleDismissTaunt = async () => {
    setShowTauntOverlay(false);
    if (caseData?.id) {
      await supabase.from('cases').update({ taunt_seen: true }).eq('id', caseData.id);
      setCaseData((prev: any) => ({ ...prev, taunt_seen: true }));
    }
  };

  const handleJudge = async () => {
    if (!caseData) return;

    // Save clarification answer if provided
    if (clarificationAnswer.trim() && clarificationQuestion && caseData.id) {
      try {
        await updateCaseClarification(caseData.id, clarificationQuestion, clarificationAnswer.trim());
      } catch { /* non-critical */ }
    }

    // Prime reveal playback from direct user gesture for stricter mobile browsers
    const revealSrc = getJudgeRevealVideo(getSavedJudgeId());
    if (revealSrc) {
      const primer = document.createElement('video');
      primer.src = revealSrc;
      primer.muted = true;
      primer.defaultMuted = true;
      primer.playsInline = true;
      primer.setAttribute('playsinline', 'true');
      primer.setAttribute('webkit-playsinline', 'true');
      primer.preload = 'auto';
      primer.style.position = 'fixed';
      primer.style.width = '1px';
      primer.style.height = '1px';
      primer.style.opacity = '0';
      primer.style.pointerEvents = 'none';
      document.body.appendChild(primer);
      primer.play().catch(() => {});
      window.setTimeout(() => {
        primer.pause();
        primer.remove();
      }, 1200);
    }

    setJudging(true);
    judgingStartRef.current = Date.now();
    pendingResultRef.current = null;
    try {
      const savedJudgeId = localStorage.getItem('paw-judge-avatar') || 'default';
      const result = await requestJudgment(caseData.id, savedJudgeId, lang);
      const merged = { ...caseData, ...result, status: 'judged' };
      const elapsed = Date.now() - judgingStartRef.current;
      const remaining = Math.max(0, 6500 - elapsed);
      setTimeout(() => {
        setCaseData(merged);
        setJudging(false);
        const alreadySeen = revealSeenKey ? sessionStorage.getItem(revealSeenKey) === '1' : false;
        if (!alreadySeen && shouldPlayDramaticReveal(merged)) {
          setShowReveal(true);
          setRevealDone(false);
          setShowConfetti(false);
        } else {
          setShowReveal(false);
          setRevealDone(true);
          setShowConfetti(true);
        }
      }, remaining);
    } catch {
      toast({ title: t('error.something_wrong'), variant: 'destructive' });
      setJudging(false);
    }
  };

  const handleShare = () => {
    setShowShareCard(true);
    setShowStamp(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFFBF5' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: SIDE_A_COLOR }} />
      </div>
    );
  }

  const isTransitioningToVerdict = caseData?.status === 'deliberating' || caseData?.status === 'judging';
  const isJudged = caseData?.status === 'judged' && revealDone;
  const bothSubmitted = caseData?.side_a_story && caseData?.side_b_story;
  const isQuick = (caseData as any)?.mode === 'quick';
  const judgeId = getSavedJudgeId();
  const judge = getJudgeAvatar(judgeId);
  const judgeStyle = JUDGE_STYLE_MAP[judgeId] || JUDGE_STYLE_MAP.default;
  const judgeDisplayName = isZh ? judgeStyle.labelZh : judgeStyle.labelEn;
  const judgeVerb = isZh ? judgeStyle.verbZh : t(`result.judge_${judgeStyle.verbEn}`);
  const judgeTakePrefix = `${judgeDisplayName} ${judgeVerb}`;

  // IRON LAW: percentages must always total exactly 100
  const [sideAPercent, sideBPercent] = normalizePercents(
    caseData?.side_a_percentage || 0,
    caseData?.side_b_percentage || 0
  );
  const isTie = sideAPercent === sideBPercent;
  const sideAWins = sideAPercent >= sideBPercent;
  const winnerName = isTie ? null : (sideAWins ? caseData?.side_a_name : caseData?.side_b_name);
  const winnerAvatar = sideAWins ? (caseData?.side_a_avatar || 0) : (caseData?.side_b_avatar || 0);
  const winnerColor = isTie ? '#999999' : (sideAWins ? SIDE_A_COLOR : SIDE_B_COLOR);
  const winnerPercent = Math.max(sideAPercent, sideBPercent);

  // Judge mood based on verdict margin
  const judgeMood: 'landslide' | 'close' | 'tie' | null = !isJudged ? null
    : sideAPercent === sideBPercent ? 'tie'
    : winnerPercent >= 75 ? 'landslide'
    : winnerPercent <= 55 ? 'close'
    : null;

  /** Guess pill dot color from sentence content */
  const getPillDotColor = (sentence: string) => {
    const nameA = (caseData?.side_a_name || '').toLowerCase();
    const nameB = (caseData?.side_b_name || '').toLowerCase();
    const lower = sentence.toLowerCase();
    if (nameA && lower.includes(nameA)) return SIDE_A_COLOR;
    if (nameB && lower.includes(nameB)) return SIDE_B_COLOR;
    return '#CCCCCC';
  };

  return (
    <div className="min-h-screen" style={{ background: '#FFFBF5', paddingBottom: '40px' }}>
      {showConfetti && <Confetti color={winnerColor} count={30} duration={2} />}
      <VerdictShareCard open={showShareCard} onClose={() => setShowShareCard(false)} caseData={caseData} />
      <CaseClosedStamp show={showStamp} onDone={() => setShowStamp(false)} />
      <TauntSelectionSheet
        open={showTauntSheet}
        onClose={() => setShowTauntSheet(false)}
        onSelect={handleSendTaunt}
        sending={tauntSending}
      />
      <AnimatePresence>
        {showTauntOverlay && caseData?.taunt_type && (
          <TauntOverlay tauntType={caseData.taunt_type} onDismiss={handleDismissTaunt} />
        )}
      </AnimatePresence>

      {showReveal && caseData?.status === 'judged' && (
        <DramaticReveal
          loserName={sideAWins ? (caseData?.side_b_name || 'Partner B') : (caseData?.side_a_name || 'Partner A')}
          isTie={(caseData?.side_a_percentage || 0) === (caseData?.side_b_percentage || 0)}
          tieNameA={caseData?.side_a_name || 'Partner A'}
          tieNameB={caseData?.side_b_name || 'Partner B'}
          onComplete={() => {
            if (revealSeenKey) sessionStorage.setItem(revealSeenKey, '1');
            setShowReveal(false);
            setRevealDone(true);
            setShowConfetti(true);
          }}
        />
      )}

      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        <motion.div
          className="mb-6 flex items-start gap-3"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button
            onClick={() => safeGoBack(navigate)}
            className="p-2 rounded-xl"
            style={{ background: '#FFFFFF', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
          >
            <ArrowLeft className="w-5 h-5" style={{ color: TEXT_COLOR }} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 pr-1">
                <h1 className="text-xl font-extrabold" style={{ color: TEXT_COLOR, fontFamily: 'Nunito, sans-serif' }}>
                  {isJudged ? (isQuick ? t('result.verdict_title') : t('result.verdict')) : t('result.case_room')}
                </h1>
                <p className="text-xs" style={{ color: '#999999', fontFamily: 'Nunito, sans-serif' }}>
                  {isJudged ? (isQuick ? t('result.verdict_subtitle') : t('result.spoken')) : t('result.waiting_judgment')}
                </p>
              </div>
              <div className="flex shrink-0 items-start gap-2 pl-1">
                <LanguagePicker />
                <div className="pt-0.5">
                  <JudgeCat size="sm" verdictMood={judgeMood} />
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {!bothSubmitted && (
          <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <JudgeCat size="md" />
            <p className="mt-4 text-sm" style={{ color: '#999999' }}>{t('result.waiting_both')}</p>
          </motion.div>
        )}

        {bothSubmitted && !isJudged && !judging && !isTransitioningToVerdict && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {[
              { label: caseData.side_a_name, story: caseData.side_a_story, color: SIDE_A_COLOR },
              { label: caseData.side_b_name, story: caseData.side_b_story, color: SIDE_B_COLOR },
            ].map(({ label, story, color }, i) => (
              <motion.div
                key={label}
                style={cardStyle}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <p className="text-sm font-bold mb-2" style={{ color }}>{label}{t('result.story_label')}</p>
                <p className="text-sm line-clamp-4" style={{ color: TEXT_COLOR }}>{story}</p>
              </motion.div>
            ))}

            {/* Clarification Card */}
            <AnimatePresence>
              {clarificationLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{ ...cardStyle, padding: '16px' }}
                  className="flex items-center gap-2 justify-center"
                >
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: SIDE_A_COLOR }} />
                  <span className="text-xs" style={{ color: '#999' }}>{t('review.analyzing')}</span>
                </motion.div>
              )}
              {!clarificationLoading && clarificationQuestion && !clarificationSkipped && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  style={{ ...cardStyle, padding: '16px', border: `1.5px solid rgba(255, 107, 53, 0.2)` }}
                  className="space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <MessageCircleQuestion className="w-5 h-5 shrink-0 mt-0.5" style={{ color: '#FF6B35' }} />
                    <p className="text-sm leading-relaxed" style={{ color: TEXT_COLOR, fontFamily: 'Nunito, sans-serif' }}>
                      {clarificationQuestion}
                    </p>
                  </div>
                  <textarea
                    value={clarificationAnswer}
                    onChange={(e) => setClarificationAnswer(e.target.value)}
                    placeholder={t('review.clarification_placeholder')}
                    className="w-full min-h-[68px] p-3 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/30"
                    style={{
                      background: '#FFF8F2',
                      border: '1px solid rgba(255, 107, 53, 0.15)',
                      color: TEXT_COLOR,
                      fontFamily: 'Nunito, sans-serif',
                    }}
                  />
                  <button
                    onClick={() => setClarificationSkipped(true)}
                    className="text-xs font-medium transition-colors hover:opacity-80"
                    style={{ color: '#999' }}
                  >
                    {t('review.skip_clarification')}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            <motion.button
              onClick={handleJudge}
              className="w-full flex items-center justify-center gap-2 font-extrabold text-white"
              style={{
                background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                height: '56px',
                borderRadius: '999px',
                fontSize: '17px',
              }}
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

        {/* ========== JUDGED VERDICT ========== */}
        {isJudged && (
          <div className="flex flex-col" style={{ gap: '24px' }}>

            {/* === Avatars === */}
            {isTie ? (
              /* ---- TIE: Both avatars equal, with see-saw balance animation ---- */
              <motion.div
                className="flex flex-col items-center pt-4"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <div className="flex items-center gap-6">
                  <motion.div
                    className="text-center"
                    animate={{ y: [0, -8, 0, 8, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <div className="w-[68px] h-[68px] mx-auto rounded-full overflow-hidden" style={{ boxShadow: `0 0 20px ${SIDE_A_COLOR}40` }}>
                      <img src={CAT_AVATARS[caseData?.side_a_avatar || 0]?.src} alt={caseData?.side_a_name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-xs font-semibold mt-1" style={{ color: SIDE_A_COLOR }}>{caseData?.side_a_name}</p>
                  </motion.div>

                  {/* Scales of justice icon */}
                  <motion.div
                    animate={{ rotate: [0, -8, 0, 8, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex flex-col items-center"
                  >
                    <span style={{ fontSize: '32px' }}>⚖️</span>
                  </motion.div>

                  <motion.div
                    className="text-center"
                    animate={{ y: [0, 8, 0, -8, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <div className="w-[68px] h-[68px] mx-auto rounded-full overflow-hidden" style={{ boxShadow: `0 0 20px ${SIDE_B_COLOR}40` }}>
                      <img src={CAT_AVATARS[caseData?.side_b_avatar || 0]?.src} alt={caseData?.side_b_name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-xs font-semibold mt-1" style={{ color: SIDE_B_COLOR }}>{caseData?.side_b_name}</p>
                  </motion.div>
                </div>
              </motion.div>
            ) : (
              /* ---- NORMAL: Winner big, loser small grayscale ---- */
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
                <motion.div
                  className="text-center"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <div className="w-20 h-20 mx-auto rounded-full overflow-hidden" style={{ boxShadow: '0 0 24px rgba(255,200,0,0.5)' }}>
                    <img src={CAT_AVATARS[winnerAvatar]?.src} alt={winnerName} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-xs font-semibold mt-1" style={{ color: TEXT_COLOR }}>{winnerName}</p>
                </motion.div>
                {sideAWins && (
                  <div className="text-center mb-2">
                    <div className="w-[52px] h-[52px] mx-auto rounded-full overflow-hidden" style={{ filter: 'grayscale(100%)' }}>
                      <img src={CAT_AVATARS[caseData?.side_b_avatar || 0]?.src} alt={caseData?.side_b_name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-xs mt-1" style={{ color: '#999999' }}>{caseData?.side_b_name}</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* === Winner/Tie title === */}
            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, type: 'spring', bounce: 0.5 }}
            >
              <h2 style={{
                fontSize: '36px',
                fontWeight: 900,
                color: 'transparent',
                background: isTie
                  ? 'linear-gradient(135deg, #FF416C, #9B7FE8)'
                  : 'linear-gradient(135deg, #FF416C, #FF6B35)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                fontFamily: 'Nunito, sans-serif',
              }}>
                {isTie ? t('result.you_tied') : `${winnerName} ${t('result.wins')}`}
              </h2>
              {(caseData as any)?.topic && (
                <p className="text-sm mt-2" style={{ color: SIDE_A_COLOR }}>
                  Re: {(caseData as any).topic}
                </p>
              )}
            </motion.div>

            {/* === Score pills === */}
            <ScrollReveal>
              <PercentageBar
                sideAPercent={caseData.side_a_percentage || 50}
                sideBPercent={caseData.side_b_percentage || 50}
                sideAName={caseData.side_a_name}
                sideBName={caseData.side_b_name}
                highlightWinner
              />
            </ScrollReveal>

            {/* === Lopsided verdict cat reaction === */}
            <CatLopsidedReaction winnerPercent={winnerPercent} show={isJudged && !isTie} />

            {/* === Share Verdict button === */}
            <ScrollReveal delay={0.1}>
              <motion.button
                onClick={handleShare}
                className="w-full font-bold text-white flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                  height: '56px',
                  borderRadius: '999px',
                  fontSize: '17px',
                  fontFamily: 'Nunito, sans-serif',
                }}
                whileTap={{ scale: 0.98 }}
              >
                <Share2 className="w-5 h-5" />
                {t('result.show_them')}
              </motion.button>
            </ScrollReveal>

            {/* === Rub it in button (winner only, non-tie) === */}
            {!isTie && (
              <AnimatePresence>
                {showRubItIn && !tauntDelivered && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <button
                      onClick={() => setShowTauntSheet(true)}
                      className="w-full py-3 rounded-full font-bold text-sm"
                      style={{
                        border: '2px solid #F0E8E4',
                        color: '#2C1810',
                        fontFamily: 'Nunito, sans-serif',
                        background: 'transparent',
                      }}
                    >
                      {isZh ? '去对面嘚瑟一下' : 'Rub it in'}
                    </button>
                  </motion.div>
                )}
                {tauntDelivered && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center text-xs font-semibold"
                    style={{ color: '#999999', fontFamily: 'Nunito, sans-serif' }}
                  >
                    {isZh ? '✅ 已送达' : '✅ Delivered.'}
                  </motion.p>
                )}
              </AnimatePresence>
            )}

            {/* === Star rating === */}
            <ScrollReveal delay={0.15}>
              <FeedbackForm caseId={caseData.id} />
            </ScrollReveal>

            {/* === GATED CONTENT — requires login === */}
            <VerdictLoginWall>
              {/* === Story Recap === */}
              {(caseData as any)?.story_recap && (
                <ScrollReveal delay={0.1}>
                  <div style={cardStyle}>
                    <p style={sectionTitle} className="mb-2">{t('result.story_recap')}</p>
                    <p style={{ fontSize: '15px', color: BODY_COLOR, lineHeight: 1.7, fontFamily: 'Nunito, sans-serif' }}>
                      {(caseData as any).story_recap}
                    </p>
                  </div>
                </ScrollReveal>
              )}

              {caseData.explanation && (
                <ScrollReveal delay={0.1}>
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <p style={sectionTitle}>{t('result.the_take')}</p>
                      <div
                        className="rounded-full border px-3 py-1 text-[11px] font-bold"
                        style={{
                          color: judgeStyle.accent,
                          background: judgeStyle.tint,
                          borderColor: judgeStyle.border,
                          fontFamily: 'Nunito, sans-serif',
                        }}
                      >
                        {judgeDisplayName}
                      </div>
                    </div>
                    <div className="flex flex-col" style={{ gap: '14px' }}>
                      {extractSentences(caseData.explanation, 3).map((sentence, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3"
                          style={{
                            background: i === 0 ? judgeStyle.tint : '#FFFFFF',
                            borderRadius: '12px',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                            padding: '16px 18px',
                            border: `1px solid ${i === 0 ? judgeStyle.border : 'rgba(0,0,0,0.04)'}`,
                          }}
                        >
                          <div
                            className="flex-shrink-0 mt-1"
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              backgroundColor: i === 0 ? judgeStyle.accent : getPillDotColor(sentence),
                            }}
                          />
                          <p style={{ fontSize: '15px', color: BODY_COLOR, lineHeight: 1.6, fontFamily: 'Nunito, sans-serif' }}>
                            {i === 0 ? `${judgeTakePrefix} ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}` : sentence}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </ScrollReveal>
              )}

              {(caseData as any)?.reasoning && (
                <ScrollReveal delay={0.1}>
                  <div style={{ ...cardStyle, borderTop: `3px solid ${judgeStyle.accent}` }}>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p style={sectionTitle}>
                        {isQuick ? t('result.heres_why') : t('result.why_verdict')}
                      </p>
                      <div
                        className="rounded-full border px-3 py-1 text-[11px] font-bold"
                        style={{
                          color: judgeStyle.accent,
                          background: judgeStyle.tint,
                          borderColor: judgeStyle.border,
                          fontFamily: 'Nunito, sans-serif',
                        }}
                      >
                        {judgeDisplayName}
                      </div>
                    </div>
                    <p style={{
                      fontSize: '14px',
                      color: BODY_COLOR,
                      lineHeight: 1.8,
                      fontFamily: 'Nunito, sans-serif',
                    }}>
                      <span style={{ color: judgeStyle.accent, fontWeight: 800 }}>{judgeTakePrefix}</span>{' '}
                      {(caseData as any).reasoning.charAt(0).toLowerCase() + (caseData as any).reasoning.slice(1)}
                    </p>
                  </div>
                </ScrollReveal>
              )}

              {/* === Category scores (real talk only) === */}
              {!isQuick && caseData.category_scores && (
                <ScrollReveal delay={0.1}>
                  <div style={cardStyle}>
                    <CategoryScores
                      scores={caseData.category_scores}
                      sideAName={caseData.side_a_name}
                      sideBName={caseData.side_b_name}
                    />
                  </div>
                </ScrollReveal>
              )}

              {/* === What your partner thinks & feels === */}
              {caseData.other_half_perspective && (
                <ScrollReveal delay={0.1}>
                  <PartnerPerspectiveCard perspective={caseData.other_half_perspective} />
                </ScrollReveal>
              )}

              {/* === Full Submitted Stories (login-gated) === */}
              <ScrollReveal delay={0.1}>
                <FullStoriesSection
                  sideAStory={caseData?.side_a_story}
                  sideBStory={caseData?.side_b_story}
                  sideAName={caseData?.side_a_name || 'Partner A'}
                  sideBName={caseData?.side_b_name || 'Partner B'}
                />
              </ScrollReveal>

              {/* === Advice card === */}
              {caseData.advice && (
                <ScrollReveal delay={0.1}>
                  <div style={{ ...cardStyle, borderLeft: `3px solid ${SIDE_A_COLOR}` }}>
                    <p style={{ ...sectionTitle, color: '#999999', fontWeight: 400 }} className="mb-2">{t('result.advice')}</p>
                    {(() => {
                      const lines = caseData.advice.split('\n').filter((l: string) => l.trim());
                      if (lines.length > 1) {
                        return (
                          <div className="space-y-3">
                            {lines.map((line: string, i: number) => (
                              <div key={i} className="flex gap-3 items-start">
                                <span style={{ 
                                  minWidth: '24px', height: '24px', borderRadius: '50%', 
                                  background: 'linear-gradient(135deg, #FF416C, #FF6B35)', 
                                  color: '#fff', fontSize: '12px', fontWeight: 700,
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  flexShrink: 0, marginTop: '1px'
                                }}>
                                  {i + 1}
                                </span>
                                <p style={{ fontSize: '15px', color: BODY_COLOR, lineHeight: 1.6, fontFamily: 'Nunito, sans-serif' }}>
                                  {line.replace(/^\d+[\.\)]\s*/, '').trim()}
                                </p>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return (
                        <p style={{ fontSize: '15px', color: BODY_COLOR, lineHeight: 1.6, fontFamily: 'Nunito, sans-serif' }}>
                          {trimWords(caseData.advice, 20)}
                        </p>
                      );
                    })()}
                  </div>
                </ScrollReveal>
              )}
            </VerdictLoginWall>

            <ScrollReveal delay={0.1}>
              <CatReactionPicker caseId={caseData.id} />
            </ScrollReveal>
          </div>
        )}
      </div>

      {/* Post-submission install banner for Partner B */}
      {showPostInstall && (
        <motion.div
          className="fixed bottom-20 left-0 right-0 z-[80] px-4"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 22, stiffness: 260 }}
        >
          <div className="max-w-sm mx-auto p-4 rounded-2xl bg-card border border-border"
            style={{ boxShadow: '0 -4px 30px rgba(0,0,0,0.12)' }}>
            <p className="text-sm font-display font-bold text-foreground text-center mb-1">
              📱 Add Verdikt to your home screen for next time
            </p>
            <div className="flex gap-3 mt-3">
              <button
                onClick={() => setShowPostInstall(false)}
                className="flex-1 h-11 rounded-full text-sm font-display font-semibold text-muted-foreground bg-muted"
              >
                Skip
              </button>
              <button
                onClick={() => { triggerInstall(); setShowPostInstall(false); }}
                className="flex-1 h-11 rounded-full text-sm font-display font-bold text-primary-foreground"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' }}
              >
                Install
              </button>
            </div>
          </div>
        </motion.div>
      )}

      <OpenInAppBanner />
      <BottomNav />
    </div>
  );
};

export default JudgmentResult;
