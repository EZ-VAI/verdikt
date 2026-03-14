import { useState, useEffect } from 'react';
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
import SEO from '@/components/SEO';

type Step = 'start' | 'session' | 'review' | 'loading' | 'result';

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
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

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

    // Check monthly limit (premium users get 20, free users get 3)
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

    // Create live_sessions row
    const { data, error } = await supabase
      .from('live_sessions')
      .insert({ name_a: a, name_b: b, status: 'active', user_id: user.id })
      .select('id')
      .single();

    if (error || !data) {
      toast({ title: 'Failed to start session', variant: 'destructive' });
      return;
    }

    // Usage is now deferred — incremented at 90s via onUsageCommit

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
    setStep('loading');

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
        body: JSON.stringify({ transcript: transcriptText, nameA, nameB, language: sessionLang }),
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
      setResult(data);

      if (sessionId) {
        await supabase
          .from('live_sessions')
          .update({ status: 'completed' })
          .eq('id', sessionId);
      }

      setStep('result');
    } catch {
      toast({ title: 'Something went wrong generating the verdikt.', variant: 'destructive' });
      setStep('review');
    }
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

  // Show login wall on start screen for guests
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
                // Clean up session and go back to start without counting usage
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
        {step === 'loading' && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="h-screen bg-background flex flex-col items-center justify-center px-6">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 rounded-full border-3 border-border border-t-primary mb-4"
              style={{ borderWidth: '3px' }}
            />
            <p className="text-base font-bold text-foreground mb-1">
              {sessionLang === 'zh' ? '正在分析你们的对话...' : sessionLang === 'es' ? 'Analizando su conversación...' : sessionLang === 'fr' ? 'Analyse de votre conversation...' : 'Analyzing your conversation...'}
            </p>
            <p className="text-sm text-muted-foreground">
              {sessionLang === 'zh' ? '通常只需几秒钟' : sessionLang === 'es' ? 'Esto suele tardar unos segundos' : sessionLang === 'fr' ? 'Cela ne prend que quelques secondes' : 'This usually takes a few seconds'}
            </p>
          </motion.div>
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
