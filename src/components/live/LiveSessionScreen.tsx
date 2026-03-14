import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, Mic, MicOff, WifiOff, ArrowLeft, Square, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useScribe, CommitStrategy } from '@elevenlabs/react';
import { supabase } from '@/integrations/supabase/client';

export interface TranscriptEntry {
  id: string;
  speaker: 'a' | 'b';
  text: string;
  final: boolean;
}

type ConnectionState = 'idle' | 'connecting' | 'listening' | 'paused' | 'disconnected' | 'mic_denied';

interface PipelineDebugState {
  micPermission: 'idle' | 'granted' | 'denied';
  backendConnected: boolean;
  scribeConnected: boolean;
  partialCount: number;
  committedCount: number;
  transcriptSaved: number;
  lastError: string | null;
}

const RESTART_CUTOFF_SECONDS = 90;
const SILENCE_FLUSH_MS = 700;

interface LiveSessionScreenProps {
  nameA: string;
  nameB: string;
  sessionId: string;
  language: string;
  maxDurationSeconds?: number;
  onEnd: (transcript: TranscriptEntry[]) => void;
  onBack: () => void;
  onRestart: () => void;
  onUsageCommit: () => void;
}

const LiveSessionScreen = ({ nameA, nameB, sessionId, language, maxDurationSeconds = 600, onEnd, onBack, onRestart, onUsageCommit }: LiveSessionScreenProps) => {
  const [activeSpeaker, setActiveSpeaker] = useState<'a' | 'b'>('a');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [interimText, setInterimText] = useState('');
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [pipelineDebug, setPipelineDebug] = useState<PipelineDebugState>({
    micPermission: 'idle',
    backendConnected: false,
    scribeConnected: false,
    partialCount: 0,
    committedCount: 0,
    transcriptSaved: 0,
    lastError: null,
  });

  const isTimerRunningRef = useRef(false);
  const usageCommittedRef = useRef(false);
  const activeSpeakerRef = useRef<'a' | 'b'>('a');
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const transcriptRef = useRef<TranscriptEntry[]>([]);
  const interimTextRef = useRef('');
  const isFlushingRef = useRef(false);
  const transcriptSavedRef = useRef(0);
  const partialCountRef = useRef(0);
  const committedCountRef = useRef(0);
  const handleEndRef = useRef<() => void>(() => {});

  const { lang } = useLanguage();

  const scribeLanguageCode: Partial<Record<string, string>> = {
    en: 'en',
    zh: 'zh',
    es: 'es',
    fr: 'fr',
    ja: 'ja',
    ko: 'ko',
    de: 'de',
    pt: 'pt',
  };

  const setDebugPatch = useCallback((patch: Partial<PipelineDebugState>) => {
    setPipelineDebug(prev => ({ ...prev, ...patch }));
  }, []);

  const saveTurnToDb = useCallback(async (entry: TranscriptEntry) => {
    const { error } = await supabase.from('transcript_turns').insert({
      session_id: sessionId,
      speaker: entry.speaker,
      speaker_source: 'manual',
      text: entry.text,
      is_final: entry.final,
    });

    if (error) {
      setDebugPatch({ lastError: `Save failed: ${error.message}` });
      console.error('Failed to save transcript turn:', error);
      return;
    }

    transcriptSavedRef.current += 1;
    setDebugPatch({ transcriptSaved: transcriptSavedRef.current });
  }, [sessionId, setDebugPatch]);

  const appendFinalEntry = useCallback((text: string, speaker: 'a' | 'b') => {
    const trimmed = text.trim();
    if (!trimmed) return;

    // Deduplicate: skip if last entry from same speaker has identical or containing text
    const last = transcriptRef.current[transcriptRef.current.length - 1];
    if (last?.speaker === speaker && (last.text === trimmed || last.text.includes(trimmed) || trimmed.includes(last.text))) {
      setInterimText('');
      interimTextRef.current = '';
      return;
    }

    const entry: TranscriptEntry = {
      id: `${Date.now()}-${Math.random()}`,
      speaker,
      text: trimmed,
      final: true,
    };

    setTranscript(prev => {
      const next = [...prev, entry];
      transcriptRef.current = next;
      return next;
    });

    setInterimText('');
    interimTextRef.current = '';
    void saveTurnToDb(entry);
  }, [saveTurnToDb]);

  // useScribe hook from ElevenLabs SDK
  const scribe = useScribe({
    modelId: 'scribe_v2_realtime',
    // Keep transcript language pinned to the selected session language.
    languageCode: scribeLanguageCode[language] ?? 'en',
    commitStrategy: CommitStrategy.VAD,
    onPartialTranscript: (data) => {
      partialCountRef.current += 1;
      setDebugPatch({ partialCount: partialCountRef.current });
      if (data.text?.trim()) {
        setInterimText(data.text);
        interimTextRef.current = data.text;
      }
    },
    onCommittedTranscript: (data) => {
      committedCountRef.current += 1;
      setDebugPatch({ committedCount: committedCountRef.current });
      if (!data.text?.trim()) return;
      appendFinalEntry(data.text, activeSpeakerRef.current);
    },
  });

  const flushPendingTranscript = useCallback(async () => {
    const pending = interimTextRef.current.trim();
    if (!pending || isFlushingRef.current) return;

    isFlushingRef.current = true;
    const committedBefore = committedCountRef.current;

    try {
      if (scribe.isConnected && typeof scribe.commit === 'function') {
        await scribe.commit();
        await new Promise(resolve => setTimeout(resolve, 350));
      }
    } catch (e: any) {
      setDebugPatch({ lastError: `Commit flush failed: ${e?.message ?? 'Unknown'}` });
    } finally {
      isFlushingRef.current = false;
    }

    if (committedCountRef.current === committedBefore) {
      appendFinalEntry(pending, activeSpeakerRef.current);
    }
  }, [appendFinalEntry, scribe, setDebugPatch]);

  // Keep refs in sync
  useEffect(() => { activeSpeakerRef.current = activeSpeaker; }, [activeSpeaker]);
  useEffect(() => { transcriptRef.current = transcript; }, [transcript]);
  useEffect(() => { interimTextRef.current = interimText; }, [interimText]);

  // Watch scribe.isConnected to update connectionState AND control timer
  useEffect(() => {
    if (scribe.isConnected) {
      setConnectionState('listening');
      isTimerRunningRef.current = true;
      setDebugPatch({ scribeConnected: true });
      return;
    }

    setDebugPatch({ scribeConnected: false });
    isTimerRunningRef.current = false;
    setConnectionState(prev => (
      prev === 'connecting' || prev === 'listening' ? 'disconnected' : prev
    ));
  }, [scribe.isConnected, setDebugPatch]);

  // Timer + auto-end at max duration + usage commit at 90s
  useEffect(() => {
    timerRef.current = setInterval(() => {
      if (isTimerRunningRef.current) {
        setElapsed(e => {
          const next = e + 1;
          if (next >= maxDurationSeconds) {
            handleEndRef.current();
          }
          // Commit usage at 90 seconds
          if (next >= RESTART_CUTOFF_SECONDS && !usageCommittedRef.current) {
            usageCommittedRef.current = true;
            onUsageCommit();
          }
          return next;
        });
      }
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [maxDurationSeconds, onUsageCommit]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [transcript, interimText]);

  // End current bubble quickly when speech pauses, to avoid cross-speaker mis-attribution.
  useEffect(() => {
    if (connectionState !== 'listening' || !interimText.trim()) return;

    const silenceTimer = window.setTimeout(() => {
      if (interimTextRef.current.trim()) {
        void flushPendingTranscript();
      }
    }, SILENCE_FLUSH_MS);

    return () => window.clearTimeout(silenceTimer);
  }, [connectionState, interimText, flushPendingTranscript]);

  // Safety flush: commit pending interim text every 3 seconds while recording
  useEffect(() => {
    if (connectionState !== 'listening') return;

    const interval = setInterval(() => {
      if (interimTextRef.current.trim()) {
        void flushPendingTranscript();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [connectionState, flushPendingTranscript]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const handleStartRecording = useCallback(async () => {
    setConnectionState('connecting');
    // Timer will start when scribe connects (via the isConnected effect)
    partialCountRef.current = 0;
    committedCountRef.current = 0;
    transcriptSavedRef.current = 0;
    setPipelineDebug({
      micPermission: 'idle',
      backendConnected: false,
      scribeConnected: false,
      partialCount: 0,
      committedCount: 0,
      transcriptSaved: 0,
      lastError: null,
    });

    // Request mic with far-field optimized constraints
    let micStream: MediaStream | null = null;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      setDebugPatch({ micPermission: 'granted' });
      // Release the test stream — SDK will open its own
      micStream.getTracks().forEach(t => t.stop());
    } catch (err: any) {
      setConnectionState('mic_denied');
      isTimerRunningRef.current = false;
      setDebugPatch({
        micPermission: 'denied',
        lastError: `Mic denied: ${err?.message ?? 'Unknown'}`,
      });
      return;
    }

    // Get token
    let token: string;
    try {
      const { data, error } = await supabase.functions.invoke('scribe-token', { body: {} });
      if (error) throw error;
      token = data?.token;
      if (!token) throw new Error('No token returned');
      setDebugPatch({ backendConnected: true });
    } catch (e: any) {
      console.error('Token fetch failed:', e);
      setConnectionState('disconnected');
      isTimerRunningRef.current = false;
      setDebugPatch({
        backendConnected: false,
        lastError: `Token failed: ${e?.message ?? 'Unknown'}`,
      });
      return;
    }

    // Connect via SDK with timeout
    try {
      const connectPromise = scribe.connect({
        token,
        microphone: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Race against a 12-second timeout
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Connection timed out after 12s')), 12000)
      );

      await Promise.race([connectPromise, timeoutPromise]);
    } catch (e: any) {
      console.error('Scribe connect failed:', e);
      setConnectionState('disconnected');
      isTimerRunningRef.current = false;
      setDebugPatch({
        scribeConnected: false,
        lastError: `Scribe connect failed: ${e?.message ?? 'Unknown'}`,
      });
    }
  }, [scribe, setDebugPatch]);

  const handleEnd = useCallback(async () => {
    isTimerRunningRef.current = false;
    await flushPendingTranscript();

    try {
      scribe.disconnect();
    } catch (e) {
      console.error('Scribe disconnect error:', e);
    }

    setConnectionState('disconnected');
    onEnd(transcriptRef.current);
  }, [flushPendingTranscript, scribe, onEnd]);

  useEffect(() => { handleEndRef.current = handleEnd; }, [handleEnd]);

  const togglePause = useCallback(async () => {
    if (connectionState === 'paused') {
      isTimerRunningRef.current = true;
      setConnectionState('listening');
      // Re-connect if needed
      if (!scribe.isConnected) {
        await handleStartRecording();
      }
      return;
    }

    isTimerRunningRef.current = false;
    await flushPendingTranscript();
    setConnectionState('paused');
    try {
      scribe.disconnect();
    } catch {}
  }, [connectionState, flushPendingTranscript, scribe, handleStartRecording]);

  const handleSpeakerSwitch = useCallback((speaker: 'a' | 'b') => {
    if (speaker === activeSpeakerRef.current) return;

    const previousSpeaker = activeSpeakerRef.current;

    // Immediately capture any pending interim text under the PREVIOUS speaker
    // before updating activeSpeakerRef, to avoid mis-attribution
    const pending = interimTextRef.current.trim();
    if (pending && connectionState === 'listening') {
      appendFinalEntry(pending, previousSpeaker);
      // Clear interim so the committed callback won't duplicate it
      setInterimText('');
      interimTextRef.current = '';
    }

    // Now switch speaker
    setActiveSpeaker(speaker);

    // Fire-and-forget: tell scribe to commit so its buffer resets,
    // but ignore the callback result since we already saved the text
    if (scribe.isConnected && typeof scribe.commit === 'function') {
      try { scribe.commit(); } catch {}
    }
  }, [connectionState, appendFinalEntry, scribe]);

  const speakerColor = (s: 'a' | 'b') => s === 'a'
    ? { bg: 'hsl(350 80% 95%)', border: 'hsl(350 100% 65%)', text: 'hsl(350 60% 35%)' }
    : { bg: 'hsl(258 60% 95%)', border: 'hsl(258 65% 71%)', text: 'hsl(258 40% 35%)' };

  const statusLabel = () => {
    switch (connectionState) {
      case 'idle': return 'Ready to start';
      case 'connecting': return 'Connecting...';
      case 'listening': return 'Verdikt is listening';
      case 'paused': return 'Paused';
      case 'disconnected': return 'Disconnected';
      case 'mic_denied': return 'Microphone access denied';
    }
  };

  const StatusIcon = () => {
    if (connectionState === 'idle') return <Mic className="w-3.5 h-3.5 text-muted-foreground" />;
    if (connectionState === 'listening') {
      return (
        <motion.div
          className="w-2 h-2 rounded-full bg-destructive"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      );
    }
    if (connectionState === 'mic_denied') return <MicOff className="w-3.5 h-3.5 text-destructive" />;
    if (connectionState === 'disconnected') return <WifiOff className="w-3.5 h-3.5 text-muted-foreground" />;
    if (connectionState === 'connecting') {
      return (
        <motion.div
          className="w-2 h-2 rounded-full bg-muted-foreground"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      );
    }
    return null;
  };

  const isPaused = connectionState === 'paused';
  const isIdle = connectionState === 'idle';
  const isRecording = connectionState === 'listening';
  const hasContent = transcript.length > 0 || !!interimText;
  const canRestart = elapsed < RESTART_CUTOFF_SECONDS && !isIdle;

  const handleRestart = useCallback(async () => {
    isTimerRunningRef.current = false;
    try { scribe.disconnect(); } catch {}
    setConnectionState('idle');
    setTranscript([]);
    transcriptRef.current = [];
    setInterimText('');
    interimTextRef.current = '';
    setElapsed(0);
    usageCommittedRef.current = false;
    onRestart();
  }, [scribe, onRestart]);

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top status bar */}
      <div className="px-4 py-2 flex items-center justify-between border-b border-border/50 bg-card/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="p-1.5 rounded-lg hover:bg-secondary/60 transition-colors">
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <StatusIcon />
          <span className="text-sm font-semibold text-foreground">
            {statusLabel()}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-secondary/80 px-3 py-1 rounded-xl">
            {isRecording && (
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-destructive"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
            )}
            <span className={`text-sm font-mono font-bold ${
              elapsed >= maxDurationSeconds - 60 ? 'text-destructive' : 'text-foreground'
            }`}>
              {formatTime(elapsed)}
              <span className="text-muted-foreground font-normal"> / {formatTime(maxDurationSeconds)}</span>
            </span>
          </div>
          <button
            onClick={handleEnd}
            className="flex items-center gap-1.5 bg-destructive/10 hover:bg-destructive/20 text-destructive px-3 py-1 rounded-xl font-bold text-sm transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            End
          </button>
        </div>
      </div>

      {/* Transcript region */}
      <div className={hasContent ? 'flex-1 min-h-0 px-3 pt-2 pb-1.5' : 'px-3 pt-3 pb-2'}>
        <div
          ref={scrollRef}
          className={`overflow-y-auto rounded-2xl border border-border/60 bg-card/40 px-3 py-2 space-y-2 ${
            hasContent ? 'h-full' : 'h-[clamp(280px,45vh,400px)]'
          }`}
        >
          {transcript.length === 0 && !interimText && (
            <div className="h-full flex items-center justify-center">
              <p className="text-xs text-muted-foreground/60 text-center">
                {isIdle ? 'Tap Start Recording below to begin.' : 'Your live conversation will appear here.'}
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
                    className="max-w-[80%] rounded-2xl px-3 py-2 border"
                    style={{ background: colors.bg, borderColor: colors.border + '40' }}
                  >
                    <p className="text-[10px] font-bold mb-0.5" style={{ color: colors.border }}>
                      {isA ? nameA : nameB}
                    </p>
                    <p className="text-sm leading-snug" style={{ color: colors.text }}>
                      {entry.text}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {interimText && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${activeSpeaker === 'a' ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className="max-w-[80%] rounded-2xl px-3 py-2 border"
                style={{
                  background: speakerColor(activeSpeaker).bg,
                  borderColor: speakerColor(activeSpeaker).border + '60',
                }}
              >
                <p className="text-[10px] font-bold mb-0.5" style={{ color: speakerColor(activeSpeaker).border }}>
                  {activeSpeaker === 'a' ? nameA : nameB}
                </p>
                <p className="text-sm leading-snug" style={{ color: speakerColor(activeSpeaker).text }}>
                  {interimText}
                  <motion.span
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                    className="inline-block w-0.5 h-3.5 ml-0.5 align-text-bottom rounded-full"
                    style={{ background: speakerColor(activeSpeaker).border }}
                  />
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Bottom controls */}
      <div className={hasContent ? 'sticky bottom-0 shrink-0 px-4 pb-2 pt-1.5 bg-card/95 backdrop-blur-sm border-t border-border/50 safe-area-bottom' : 'shrink-0 px-4 pb-2 pt-1.5'}>

        {/* Connection failed / disconnected state */}
        {(connectionState === 'disconnected' || connectionState === 'mic_denied') && transcript.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              {connectionState === 'mic_denied'
                ? <MicOff className="w-5 h-5 text-destructive" />
                : <WifiOff className="w-5 h-5 text-destructive" />
              }
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-foreground mb-1">
                {connectionState === 'mic_denied' ? 'Microphone access denied' : 'Connection failed'}
              </p>
              <p className="text-xs text-muted-foreground max-w-[260px]">
                {connectionState === 'mic_denied'
                  ? 'Please allow microphone access in your browser settings and try again.'
                  : pipelineDebug.lastError?.includes('timed out')
                    ? 'Connection timed out. Please check your internet and try again.'
                    : 'Something went wrong. Please try again.'
                }
              </p>
            </div>
            <motion.button
              onClick={handleStartRecording}
              className="px-6 py-2.5 rounded-2xl font-bold text-sm text-primary-foreground shadow-lg"
              style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
              whileTap={{ scale: 0.97 }}
            >
              <span className="flex items-center justify-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Retry
              </span>
            </motion.button>
          </div>
        ) : (
          <>
            {connectionState === 'connecting' ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-[11px] text-amber-500 dark:text-amber-400 text-center mb-1 font-semibold"
              >
                ⏳ Connecting… please don't speak yet
              </motion.p>
            ) : (
              <p className="text-[11px] text-muted-foreground text-center mb-1">
                Tap the person's name before they speak
              </p>
            )}

            {/* Speaker toggle */}
            <div className="flex gap-2 mb-1.5">
              {(['a', 'b'] as const).map(s => {
                const isActive = activeSpeaker === s;
                const colors = speakerColor(s);
                return (
                  <motion.button
                    key={s}
                    onClick={() => void handleSpeakerSwitch(s)}
                    className="flex-1 py-2 rounded-2xl font-bold text-sm transition-all border-2"
                    style={{
                      background: isActive ? colors.border : 'transparent',
                      color: isActive ? 'white' : colors.border,
                      borderColor: colors.border,
                    }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <span className="flex items-center justify-center gap-1.5">
                      {isActive && <Mic className="w-3.5 h-3.5" />}
                      {s === 'a' ? nameA : nameB}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              {isIdle ? (
                <motion.button
                  onClick={handleStartRecording}
                  className="flex-1 py-2.5 rounded-2xl font-bold text-sm text-primary-foreground shadow-lg transition-all active:scale-[0.97]"
                  style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
                  whileTap={{ scale: 0.97 }}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Mic className="w-4 h-4" />
                    Start Recording
                  </span>
                </motion.button>
              ) : (
                <>
                  {canRestart ? (
                    <button
                      onClick={handleRestart}
                      className="py-2 px-3 rounded-2xl font-semibold text-sm border-2 border-border text-muted-foreground flex items-center justify-center gap-1.5 transition-all active:scale-[0.97]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restart
                    </button>
                  ) : (
                    <button
                      onClick={togglePause}
                      className="py-2 px-3 rounded-2xl font-semibold text-sm border-2 border-border text-foreground flex items-center justify-center gap-1.5 transition-all active:scale-[0.97]"
                    >
                      {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      {isPaused ? 'Resume' : 'Pause'}
                    </button>
                  )}
                  <button
                    onClick={handleEnd}
                    disabled={transcript.length === 0 && !interimText.trim()}
                    className="flex-[2] py-2 rounded-2xl font-bold text-sm text-primary-foreground shadow-md disabled:opacity-40 transition-all active:scale-[0.97]"
                    style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
                  >
                    Generate Verdikt
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default LiveSessionScreen;
