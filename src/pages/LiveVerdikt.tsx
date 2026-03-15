import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import LiveStartScreen from '@/components/live/LiveStartScreen';
import LiveSessionScreen, { type TranscriptEntry } from '@/components/live/LiveSessionScreen';
import TranscriptReviewScreen from '@/components/live/TranscriptReviewScreen';
import LiveResultScreen, { type LiveVerdictResult } from '@/components/live/LiveResultScreen';
import LiveLoginWall from '@/components/live/LiveLoginWall';
import CatFightAnimation from '@/components/CatFightAnimation';
import DramaticReveal from '@/components/DramaticReveal';
import SEO from '@/components/SEO';
import { getSavedJudgeId, getJudgeRevealVideo } from '@/lib/judgeAvatars';
import { usePreloadVideo } from '@/hooks/usePreloadVideo';
import deliberatingVideo from '@/assets/animations/deliberating.mp4';

type Step = 'start' | 'session' | 'review' | 'deliberating' | 'reveal' | 'result';

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;
const FREE_LIVE_PER_MONTH = 3;
const PREMIUM_LIVE_PER_MONTH = 20;
const FREE_MAX_DURATION = 600; // 10 minutes
const PREMIUM_MAX_DURATION = 1800; // 30 minutes

const LiveVerdikt = () => {
  const [step, setStep] = useState<Step>('start');
  const [nameA, setNameA] = useState('Person A');
  const [nameB, setNameB] = useState('Person B');
  const [sessionLang, setSessionLang] = useState('en');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [result, setResult] = useState<LiveVerdictResult | null>(null);
  const [monthlyUsage, setMonthlyUsage] = useState<number | null>(null);
  const pendingResultRef = useRef<LiveVerdictResult | null>(null);
  const deliberateStartRef = useRef<number>(0);
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  // Preload deliberating + reveal videos as early as possible for stability.
  usePreloadVideo(deliberatingVideo);
  usePreloadVideo(getJudgeRevealVideo(getSavedJudgeId()));

  // Fetch monthly usage for logged-in user
  useEffect(() => {
    if (!user) {
      setMonthlyUsage(null);
      return;
    }

    const fetchUsage = async () => {
      const today = new Date();
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

      const { data } = await supabase
        .from('usage_tracking')
        .select('live_verdikt_count')
        .eq('user_id', user.id)
        .gte('usage_date', monthStart)
        .lte('usage_date', monthEnd);

      const total = data?.reduce((sum, row) => sum + (row.live_verdikt_count || 0), 0) ?? 0;
      setMonthlyUsage(total);
    };

    fetchUsage();
  }, [user, step]);

  const incrementUsage = async () => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];

    const { data: existing } = await supabase
      .from('usage_tracking')
      .select('id, live_verdikt_count')
      .eq('user_id', user.id)
      .eq('usage_date', today)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('usage_tracking')
        .update({ live_verdikt_count: (existing.live_verdikt_count || 0) + 1 })
        .eq('id', existing.id);
    } else {
      await supabase
        .from('usage_tracking')
        .insert({ user_id: user.id, usage_date: today, live_verdikt_count: 1 });
    }
  };

  const handleStart = async (a: string, b: string, language: string) => {
    if (!user) return;

    const { data: profile } = await supabase.from('profiles').select('is_premium').eq('id', user.id).single();
    const userIsPremium = profile?.is_premium === true;
    const limit = userIsPremium ? PREMIUM_LIVE_PER_MONTH : FREE_LIVE_PER_MONTH;
    if (monthlyUsage !== null && monthlyUsage >= limit) {
      toast({ title: `You've used all ${limit} live sessions this month.`, variant: 'destructive' });
      return;
    }

    setNameA(a);
    setNameB(b);
    setSessionLang(language);

    const { data, error } = await supabase
      .from('live_sessions')
      .insert({ name_a: a, name_b: b, status: 'active', user_id: user.id })
      .select('id')
      .single();

    if (error || !data) {
      toast({ title: 'Failed to start session', variant: 'destructive' });
      return;
    }

    setSessionId(data.id);
    setStep('session');
  };

  const handleSessionEnd = async (entries: TranscriptEntry[]) => {
    setTranscript(entries);

    if (sessionId) {
      await supabase
        .from('live_sessions')
        .update({ status: 'review', ended_at: new Date().toISOString() })
        .eq('id', sessionId);
    }

    setStep('review');
  };

  const handleGenerate = async () => {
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

    setStep('deliberating');
    deliberateStartRef.current = Date.now();
    pendingResultRef.current = null;

    let turns = transcript;
    if (sessionId) {
      const { data } = await supabase
        .from('transcript_turns')
        .select('*')
        .eq('session_id', sessionId)
        .eq('is_final', true)
        .order('created_at', { ascending: true });

      if (data && data.length > 0) {
        turns = data.map(t => ({
          id: t.id,
          speaker: t.speaker as 'a' | 'b',
          text: t.text,
          final: t.is_final,
        }));
      }
    }

    const transcriptText = turns
      .map(e => `[${e.speaker === 'a' ? nameA : nameB}]: ${e.text}`)
      .join('\n');

    try {
      const resp = await fetch(`${FUNCTIONS_URL}/live-verdict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ transcript: transcriptText, nameA, nameB, language: sessionLang, judgeId: getSavedJudgeId() }),
      });

      if (resp.status === 429) {
        toast({ title: 'Rate limit reached. Please try again in a moment.', variant: 'destructive' });
        setStep('review');
        return;
      }
      if (resp.status === 402) {
        toast({ title: 'AI usage limit reached. Please add credits.', variant: 'destructive' });
        setStep('review');
        return;
      }
      if (!resp.ok) throw new Error('Failed');

      const data = await resp.json();

      if (sessionId) {
        await supabase
          .from('live_sessions')
          .update({ status: 'completed' })
          .eq('id', sessionId);
      }

      // Ensure minimum 6.5s deliberation
      const elapsed = Date.now() - deliberateStartRef.current;
      const remaining = Math.max(0, 6500 - elapsed);

      if (remaining > 0) {
        pendingResultRef.current = data;
        setTimeout(() => {
          setResult(pendingResultRef.current);
          setStep('reveal');
        }, remaining);
      } else {
        setResult(data);
        setStep('reveal');
      }
    } catch {
      toast({ title: 'Something went wrong generating the verdikt.', variant: 'destructive' });
      setStep('review');
    }
  };

  const handleRevealComplete = () => {
    setStep('result');
  };

  const handleRestart = () => {
    setStep('start');
    setTranscript([]);
    setResult(null);
    setSessionId(null);
    setNameA('Person A');
    setNameB('Person B');
    setSessionLang('en');
  };

  const showLoginWall = !authLoading && !user && step === 'start';
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from('profiles').select('is_premium').eq('id', user.id).single().then(({ data }) => {
      setIsPremium(data?.is_premium === true);
    });
  }, [user]);

  const currentLimit = isPremium ? PREMIUM_LIVE_PER_MONTH : FREE_LIVE_PER_MONTH;
  const isAtLimit = monthlyUsage !== null && monthlyUsage >= currentLimit;
  const maxDuration = isPremium ? PREMIUM_MAX_DURATION : FREE_MAX_DURATION;

  // Determine loser name for dramatic reveal
  const getRevealProps = () => {
    if (!result?.winner) {
      return { winnerName: nameA, isTie: true, tieNameA: nameA, tieNameB: nameB };
    }
    const aWins = result.winner.personAPercent > result.winner.personBPercent;
    const isTie = result.winner.personAPercent === result.winner.personBPercent;
    return {
      winnerName: aWins ? nameA : nameB,
      isTie,
      tieNameA: nameA,
      tieNameB: nameB,
    };
  };

  return (
    <>
      <SEO title="Live Verdikt | Verdikt" description="Settle arguments live with real-time transcription and AI analysis." />
      <AnimatePresence mode="wait">
        {step === 'start' && (
          <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {showLoginWall ? (
              <LiveLoginWall />
            ) : (
              <LiveStartScreen
                onStart={handleStart}
                usageCount={monthlyUsage ?? 0}
                usageLimit={currentLimit}
                isAtLimit={isAtLimit}
              />
            )}
          </motion.div>
        )}
        {step === 'session' && sessionId && (
          <motion.div key="session" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-screen">
            <LiveSessionScreen
              nameA={nameA}
              nameB={nameB}
              sessionId={sessionId}
              language={sessionLang}
              maxDurationSeconds={maxDuration}
              onEnd={handleSessionEnd}
              onBack={() => setStep('start')}
              onRestart={() => {
                if (sessionId) {
                  supabase.from('live_sessions').delete().eq('id', sessionId);
                  supabase.from('transcript_turns').delete().eq('session_id', sessionId);
                }
                setSessionId(null);
                setTranscript([]);
                setStep('start');
              }}
              onUsageCommit={incrementUsage}
            />
          </motion.div>
        )}
        {step === 'review' && (
          <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <TranscriptReviewScreen
              transcript={transcript}
              nameA={nameA}
              nameB={nameB}
              sessionId={sessionId}
              onGenerate={handleGenerate}
              onBack={() => setStep('session')}
            />
          </motion.div>
        )}
        {step === 'deliberating' && (
          <motion.div key="deliberating" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="min-h-screen flex items-center justify-center" style={{ background: '#FFFBF5' }}>
            <CatFightAnimation />
          </motion.div>
        )}
        {step === 'reveal' && result && (
          <DramaticReveal
            {...getRevealProps()}
            onComplete={handleRevealComplete}
          />
        )}
        {step === 'result' && result && (
          <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <LiveResultScreen result={result} nameA={nameA} nameB={nameB} lang={sessionLang} onRestart={handleRestart} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default LiveVerdikt;
