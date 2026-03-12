import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, Mic } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { LANGUAGES } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';

export interface TranscriptEntry {
  id: string;
  speaker: 'a' | 'b';
  text: string;
  final: boolean;
}

interface LiveSessionScreenProps {
  nameA: string;
  nameB: string;
  sessionId: string;
  onEnd: (transcript: TranscriptEntry[]) => void;
}

const LiveSessionScreen = ({ nameA, nameB, sessionId, onEnd }: LiveSessionScreenProps) => {
  const [activeSpeaker, setActiveSpeaker] = useState<'a' | 'b'>('a');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [interimText, setInterimText] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const recognitionRef = useRef<any>(null);
  const activeSpeakerRef = useRef<'a' | 'b'>('a');
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const { lang } = useLanguage();

  // Keep ref in sync
  useEffect(() => {
    activeSpeakerRef.current = activeSpeaker;
  }, [activeSpeaker]);

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      if (!isPaused) setElapsed(e => e + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isPaused]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [transcript, interimText]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const saveTurnToDb = useCallback(async (entry: TranscriptEntry) => {
    await supabase.from('transcript_turns').insert({
      session_id: sessionId,
      speaker: entry.speaker,
      speaker_source: 'manual',
      text: entry.text,
      is_final: entry.final,
    });
  }, [sessionId]);

  const startRecognition = useCallback(async () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
    } catch { return; }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;

    const langConfig = LANGUAGES.find(l => l.code === lang);
    recognition.lang = langConfig?.speechCode || 'en-US';

    recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          const entry: TranscriptEntry = {
            id: `${Date.now()}-${Math.random()}`,
            speaker: activeSpeakerRef.current,
            text: text.trim(),
            final: true,
          };
          setTranscript(prev => [...prev, entry]);
          setInterimText('');
          // Save to DB
          saveTurnToDb(entry);
        } else {
          interim = text;
        }
      }
      if (interim) setInterimText(interim);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => {
      if (!isPaused && recognitionRef.current) {
        try { recognition.start(); } catch { }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch { }
  }, [lang, isPaused, saveTurnToDb]);

  // Start listening on mount
  useEffect(() => {
    startRecognition();
    return () => {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    };
  }, []);

  const togglePause = () => {
    if (isPaused) {
      setIsPaused(false);
      startRecognition();
    } else {
      setIsPaused(true);
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsListening(false);
    }
  };

  const handleEnd = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
    onEnd(transcript);
  };

  const speakerColor = (s: 'a' | 'b') => s === 'a'
    ? { bg: 'hsl(350 80% 95%)', border: 'hsl(350 100% 65%)', text: 'hsl(350 60% 35%)' }
    : { bg: 'hsl(258 60% 95%)', border: 'hsl(258 65% 71%)', text: 'hsl(258 40% 35%)' };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top status bar */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-border/50 bg-card/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          {isListening && (
            <motion.div
              className="w-2 h-2 rounded-full bg-destructive"
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
          )}
          <span className="text-sm font-semibold text-foreground">
            {isPaused ? 'Paused' : 'Verdikt is listening'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-muted-foreground">{formatTime(elapsed)}</span>
          <button onClick={handleEnd} className="text-xs font-bold text-primary">End</button>
        </div>
      </div>

      {/* Conversation area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {transcript.length === 0 && !interimText && (
          <div className="flex-1 flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground/50 text-center">
              Your live conversation will appear here.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {transcript.map(entry => {
            const colors = speakerColor(entry.speaker);
            const isA = entry.speaker === 'a';
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 10, x: isA ? -10 : 10 }}
                animate={{ opacity: 1, y: 0, x: 0 }}
                className={`flex ${isA ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className="max-w-[80%] rounded-2xl px-4 py-2.5 border"
                  style={{ background: colors.bg, borderColor: colors.border + '40' }}
                >
                  <p className="text-[10px] font-bold mb-0.5" style={{ color: colors.border }}>
                    {isA ? nameA : nameB}
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: colors.text }}>
                    {entry.text}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Interim text */}
        {interimText && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            className={`flex ${activeSpeaker === 'a' ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className="max-w-[80%] rounded-2xl px-4 py-2.5 border border-dashed"
              style={{
                background: speakerColor(activeSpeaker).bg,
                borderColor: speakerColor(activeSpeaker).border + '30',
              }}
            >
              <p className="text-[10px] font-bold mb-0.5" style={{ color: speakerColor(activeSpeaker).border }}>
                {activeSpeaker === 'a' ? nameA : nameB}
              </p>
              <p className="text-sm italic text-muted-foreground">{interimText}</p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="px-4 pb-6 pt-3 bg-card/90 backdrop-blur-sm border-t border-border/50 safe-area-bottom">
        {/* Speaker toggle */}
        <div className="flex gap-2 mb-3">
          {(['a', 'b'] as const).map(s => {
            const isActive = activeSpeaker === s;
            const colors = speakerColor(s);
            return (
              <motion.button
                key={s}
                onClick={() => setActiveSpeaker(s)}
                className="flex-1 py-3 rounded-2xl font-bold text-sm transition-all border-2"
                style={{
                  background: isActive ? colors.border : 'transparent',
                  color: isActive ? 'white' : colors.border,
                  borderColor: colors.border,
                }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="flex items-center justify-center gap-1.5">
                  {isActive && <Mic className="w-3.5 h-3.5" />}
                  {s === 'a' ? nameA : nameB} speaking
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <button
            onClick={togglePause}
            className="flex-1 py-3 rounded-2xl font-semibold text-sm border-2 border-border text-foreground flex items-center justify-center gap-1.5 transition-all active:scale-[0.97]"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            onClick={handleEnd}
            disabled={transcript.length === 0}
            className="flex-[2] py-3 rounded-2xl font-bold text-sm text-primary-foreground shadow-md disabled:opacity-40 transition-all active:scale-[0.97]"
            style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
          >
            Generate Verdikt
          </button>
        </div>
      </div>
    </div>
  );
};

export default LiveSessionScreen;
