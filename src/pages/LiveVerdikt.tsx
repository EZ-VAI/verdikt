import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import LiveStartScreen from '@/components/live/LiveStartScreen';
import LiveSessionScreen, { type TranscriptEntry } from '@/components/live/LiveSessionScreen';
import TranscriptReviewScreen from '@/components/live/TranscriptReviewScreen';
import LiveResultScreen, { type LiveVerdictResult } from '@/components/live/LiveResultScreen';
import SEO from '@/components/SEO';

type Step = 'start' | 'session' | 'review' | 'loading' | 'result';

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

const LiveVerdikt = () => {
  const [step, setStep] = useState<Step>('start');
  const [nameA, setNameA] = useState('Person A');
  const [nameB, setNameB] = useState('Person B');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [result, setResult] = useState<LiveVerdictResult | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleStart = (a: string, b: string) => {
    setNameA(a);
    setNameB(b);
    setStep('session');
  };

  const handleSessionEnd = (entries: TranscriptEntry[]) => {
    setTranscript(entries);
    setStep('review');
  };

  const handleGenerate = async () => {
    setStep('loading');

    // Build transcript text
    const transcriptText = transcript
      .map(e => `[${e.speaker === 'a' ? nameA : nameB}]: ${e.text}`)
      .join('\n');

    try {
      const resp = await fetch(`${FUNCTIONS_URL}/live-verdict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ transcript: transcriptText, nameA, nameB }),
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
    setNameA('Person A');
    setNameB('Person B');
  };

  return (
    <>
      <SEO title="Live Verdikt | Verdikt" description="Settle arguments live with real-time transcription and AI analysis." />
      <AnimatePresence mode="wait">
        {step === 'start' && (
          <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <LiveStartScreen onStart={handleStart} />
          </motion.div>
        )}
        {step === 'session' && (
          <motion.div key="session" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-screen">
            <LiveSessionScreen nameA={nameA} nameB={nameB} onEnd={handleSessionEnd} />
          </motion.div>
        )}
        {step === 'review' && (
          <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <TranscriptReviewScreen
              transcript={transcript}
              nameA={nameA}
              nameB={nameB}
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
            <p className="text-base font-bold text-foreground mb-1">Analyzing your conversation...</p>
            <p className="text-sm text-muted-foreground">This usually takes a few seconds</p>
          </motion.div>
        )}
        {step === 'result' && result && (
          <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <LiveResultScreen result={result} nameA={nameA} nameB={nameB} onRestart={handleRestart} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default LiveVerdikt;
