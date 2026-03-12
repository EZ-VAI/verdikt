import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, Mic, MicOff, WifiOff, ArrowLeft, Square } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

export interface TranscriptEntry {
  id: string;
  speaker: 'a' | 'b';
  text: string;
  final: boolean;
}

type ConnectionState = 'idle' | 'connecting' | 'listening' | 'paused' | 'disconnected' | 'mic_denied';

type MicPermissionState = 'idle' | 'granted' | 'denied';

interface PipelineDebugState {
  micPermission: MicPermissionState;
  recordingStarted: boolean;
  backendConnected: boolean;
  elevenlabsConnected: boolean;
  audioChunksCaptured: number;
  audioDetected: boolean;
  transcriptReceived: number;
  transcriptSaved: number;
  lastError: string | null;
}

interface LiveSessionScreenProps {
  nameA: string;
  nameB: string;
  sessionId: string;
  onEnd: (transcript: TranscriptEntry[]) => void;
  onBack: () => void;
}

const LiveSessionScreen = ({ nameA, nameB, sessionId, onEnd, onBack }: LiveSessionScreenProps) => {
  const [activeSpeaker, setActiveSpeaker] = useState<'a' | 'b'>('a');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [interimText, setInterimText] = useState('');
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [pipelineDebug, setPipelineDebug] = useState<PipelineDebugState>({
    micPermission: 'idle',
    recordingStarted: false,
    backendConnected: false,
    elevenlabsConnected: false,
    audioChunksCaptured: 0,
    audioDetected: false,
    transcriptReceived: 0,
    transcriptSaved: 0,
    lastError: null,
  });
  const isTimerRunningRef = useRef(false);

  const activeSpeakerRef = useRef<'a' | 'b'>('a');
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sampleRateRef = useRef(16000);
  const audioChunkCountRef = useRef(0);
  const transcriptCountRef = useRef(0);
  const transcriptSavedRef = useRef(0);
  const audioDetectedRef = useRef(false);
  const isPausedRef = useRef(false);
  const transcriptRef = useRef<TranscriptEntry[]>([]);

  const { lang } = useLanguage();

  // Map app language to ElevenLabs language codes
  const scribeLanguageCode: Record<string, string> = {
    en: 'en', zh: 'zh', es: 'es', fr: 'fr',
    ja: 'ja', ko: 'ko', de: 'de', pt: 'pt',
  };

  // Keep refs in sync
  useEffect(() => { activeSpeakerRef.current = activeSpeaker; }, [activeSpeaker]);
  useEffect(() => { transcriptRef.current = transcript; }, [transcript]);

  // Timer - only runs when listening
  useEffect(() => {
    timerRef.current = setInterval(() => {
      if (isTimerRunningRef.current) setElapsed(e => e + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [transcript, interimText]);

  const setDebugPatch = useCallback((patch: Partial<PipelineDebugState>) => {
    setPipelineDebug(prev => ({ ...prev, ...patch }));
  }, []);

  const resetPipelineDebug = useCallback(() => {
    audioChunkCountRef.current = 0;
    transcriptCountRef.current = 0;
    transcriptSavedRef.current = 0;
    audioDetectedRef.current = false;
    setPipelineDebug({
      micPermission: 'idle',
      recordingStarted: false,
      backendConnected: false,
      elevenlabsConnected: false,
      audioChunksCaptured: 0,
      audioDetected: false,
      transcriptReceived: 0,
      transcriptSaved: 0,
      lastError: null,
    });
  }, []);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const saveTurnToDb = useCallback(async (entry: TranscriptEntry) => {
    const { error } = await supabase.from('transcript_turns').insert({
      session_id: sessionId,
      speaker: entry.speaker,
      speaker_source: 'manual',
      text: entry.text,
      is_final: entry.final,
    });

    if (error) {
      setDebugPatch({ lastError: `Transcript save failed: ${error.message}` });
      console.error('Failed to save transcript turn:', error);
      return false;
    }

    transcriptSavedRef.current += 1;
    setDebugPatch({ transcriptSaved: transcriptSavedRef.current });
    return true;
  }, [sessionId, setDebugPatch]);

  const addFinalTranscript = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const entry: TranscriptEntry = {
      id: `${Date.now()}-${Math.random()}`,
      speaker: activeSpeakerRef.current,
      text: trimmed,
      final: true,
    };
    setTranscript(prev => [...prev, entry]);
    setInterimText('');
    await saveTurnToDb(entry);
  }, [saveTurnToDb]);

  const connectScribe = useCallback(async () => {
    resetPipelineDebug();
    setConnectionState('connecting');
    isPausedRef.current = false;
    isTimerRunningRef.current = true;
    setDebugPatch({ recordingStarted: true });

    // Get mic access
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setDebugPatch({ micPermission: 'granted' });
    } catch (err: any) {
      setConnectionState('mic_denied');
      isTimerRunningRef.current = false;
      setDebugPatch({
        micPermission: 'denied',
        recordingStarted: false,
        lastError: `Mic permission denied: ${err?.message ?? 'Unknown error'}`,
      });
      return;
    }

    // Get token
    let token: string;
    try {
      const { data, error } = await supabase.functions.invoke('scribe-token', { body: {} });
      if (error) throw error;
      token = data?.token;
      if (!token) throw new Error('No token');
      setDebugPatch({ backendConnected: true });
    } catch (e: any) {
      console.error('Failed to get scribe token:', e);
      setConnectionState('disconnected');
      isTimerRunningRef.current = false;
      setDebugPatch({
        backendConnected: false,
        recordingStarted: false,
        lastError: `Backend token fetch failed: ${e?.message ?? 'Unknown error'}`,
      });
      mediaStreamRef.current?.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
      return;
    }

    // Connect WebSocket
    const ws = new WebSocket(`wss://api.elevenlabs.io/v1/speech-to-text/realtime?model_id=scribe_v2_realtime&token=${token}&language_code=${scribeLanguageCode[lang] || 'en'}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionState('listening');
      setDebugPatch({ elevenlabsConnected: true });

      // Set up audio capture
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      sampleRateRef.current = audioContext.sampleRate;

      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (isPausedRef.current || ws.readyState !== WebSocket.OPEN) return;

        const inputData = e.inputBuffer.getChannelData(0);
        audioChunkCountRef.current += 1;

        let sumSquares = 0;
        for (let i = 0; i < inputData.length; i += 8) {
          sumSquares += inputData[i] * inputData[i];
        }
        const rms = Math.sqrt(sumSquares / Math.max(1, Math.floor(inputData.length / 8)));
        if (rms > 0.01) {
          audioDetectedRef.current = true;
        }

        if (audioChunkCountRef.current % 10 === 0) {
          setDebugPatch({
            audioChunksCaptured: audioChunkCountRef.current,
            audioDetected: audioDetectedRef.current,
          });
        }

        // Convert float32 to int16
        const int16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]));
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        // Base64 encode
        const bytes = new Uint8Array(int16.buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);

        ws.send(JSON.stringify({
          type: 'input_audio_chunk',
          audio_event: {
            audio_base_64: base64,
            encoding: 'pcm_s16le',
            sample_rate: sampleRateRef.current,
          },
        }));
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'partial_transcript') {
          const text = msg.text || '';
          if (text.trim()) {
            transcriptCountRef.current += 1;
            setDebugPatch({ transcriptReceived: transcriptCountRef.current });
            setInterimText(text);
          }
        } else if (msg.type === 'committed_transcript') {
          const text = msg.text || '';
          if (text.trim()) {
            transcriptCountRef.current += 1;
            setDebugPatch({ transcriptReceived: transcriptCountRef.current });
          }
          void addFinalTranscript(text);
        } else if (msg.type === 'error') {
          console.error('Scribe realtime error:', msg);
          setConnectionState('disconnected');
          isTimerRunningRef.current = false;
          setDebugPatch({ lastError: `ElevenLabs error: ${msg?.message ?? 'Unknown error'}` });
        }
      } catch (e: any) {
        console.error('WS message parse error:', e);
        setDebugPatch({ lastError: `WS message parse error: ${e?.message ?? 'Unknown error'}` });
      }
    };

    ws.onerror = (e) => {
      console.error('WS error:', e);
      setDebugPatch({ lastError: 'WebSocket error while streaming to ElevenLabs' });
    };

    ws.onclose = (event) => {
      setDebugPatch({ elevenlabsConnected: false });
      if (!isPausedRef.current) {
        setConnectionState('disconnected');
      }
      if (!event.wasClean && !isPausedRef.current) {
        setDebugPatch({ lastError: `WebSocket closed unexpectedly (code ${event.code})` });
      }
    };
  }, [addFinalTranscript, resetPipelineDebug, setDebugPatch]);

  const cleanupAudio = useCallback(() => {
    processorRef.current?.disconnect();
    processorRef.current = null;
    audioContextRef.current?.close();
    audioContextRef.current = null;
    mediaStreamRef.current?.getTracks().forEach(t => t.stop());
    mediaStreamRef.current = null;
  }, []);

  const closeWs = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }
    wsRef.current = null;
    setDebugPatch({ elevenlabsConnected: false });
  }, [setDebugPatch]);

  // Do NOT auto-connect on mount; user clicks Start
  useEffect(() => {
    return () => {
      closeWs();
      cleanupAudio();
    };
  }, []);

  const handleStartRecording = useCallback(() => {
    connectScribe();
  }, [connectScribe]);

  const togglePause = useCallback(() => {
    if (isPausedRef.current) {
      // Resume
      isPausedRef.current = false;
      isTimerRunningRef.current = true;
      setConnectionState('listening');
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        connectScribe();
      }
    } else {
      // Pause
      isPausedRef.current = true;
      isTimerRunningRef.current = false;
      setConnectionState('paused');
    }
  }, [connectScribe]);

  const handleEnd = useCallback(async () => {
    isTimerRunningRef.current = false;

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ type: 'flush' }));
        await new Promise(resolve => setTimeout(resolve, 700));
      } catch (e: any) {
        setDebugPatch({ lastError: `Flush failed: ${e?.message ?? 'Unknown error'}` });
      }
    }

    closeWs();
    cleanupAudio();
    setConnectionState('disconnected');
    setDebugPatch({ recordingStarted: false });
    onEnd(transcriptRef.current);
  }, [closeWs, cleanupAudio, onEnd, setDebugPatch]);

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
            <span className="text-sm font-mono font-bold text-foreground">{formatTime(elapsed)}</span>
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

      {/* Middle transcript region — conditional layout */}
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

          {/* Interim text */}
          {interimText && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              className={`flex ${activeSpeaker === 'a' ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className="max-w-[80%] rounded-2xl px-3 py-2 border border-dashed"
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
      </div>

      {/* Bottom controls — sticky when content, normal flow when empty */}
      <div className={hasContent ? 'sticky bottom-0 shrink-0 px-4 pb-2 pt-1.5 bg-card/95 backdrop-blur-sm border-t border-border/50 safe-area-bottom' : 'shrink-0 px-4 pb-2 pt-1.5'}>
        <p className="text-[11px] text-muted-foreground text-center mb-1">
          Tap the person's name before they speak
        </p>

        <div className="mb-2 rounded-xl border border-border/60 bg-secondary/40 px-3 py-2">
          <p className="text-[11px] font-semibold text-foreground mb-1">Live STT Debug</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
            <span className="text-muted-foreground">Mic permission</span>
            <span className="text-foreground">{pipelineDebug.micPermission}</span>

            <span className="text-muted-foreground">Recording started</span>
            <span className="text-foreground">{pipelineDebug.recordingStarted ? 'yes' : 'no'}</span>

            <span className="text-muted-foreground">Backend connected</span>
            <span className="text-foreground">{pipelineDebug.backendConnected ? 'yes' : 'no'}</span>

            <span className="text-muted-foreground">ElevenLabs connected</span>
            <span className="text-foreground">{pipelineDebug.elevenlabsConnected ? 'yes' : 'no'}</span>

            <span className="text-muted-foreground">Audio chunks</span>
            <span className="text-foreground">{pipelineDebug.audioChunksCaptured}</span>

            <span className="text-muted-foreground">Audio detected</span>
            <span className="text-foreground">{pipelineDebug.audioDetected ? 'yes' : 'no'}</span>

            <span className="text-muted-foreground">Transcripts received</span>
            <span className="text-foreground">{pipelineDebug.transcriptReceived}</span>

            <span className="text-muted-foreground">Transcripts saved</span>
            <span className="text-foreground">{pipelineDebug.transcriptSaved}</span>
          </div>
          {pipelineDebug.lastError && (
            <p className="mt-1 text-[11px] text-destructive break-words">{pipelineDebug.lastError}</p>
          )}
        </div>

        {/* Speaker toggle */}
        <div className="flex gap-2 mb-1.5">
          {(['a', 'b'] as const).map(s => {
            const isActive = activeSpeaker === s;
            const colors = speakerColor(s);
            return (
              <motion.button
                key={s}
                onClick={() => setActiveSpeaker(s)}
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
              <button
                onClick={togglePause}
                className="flex-1 py-2 rounded-2xl font-semibold text-sm border-2 border-border text-foreground flex items-center justify-center gap-1.5 transition-all active:scale-[0.97]"
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {isPaused ? 'Resume' : 'Pause'}
              </button>
              <button
                onClick={handleEnd}
                disabled={transcript.length === 0}
                className="flex-[2] py-2 rounded-2xl font-bold text-sm text-primary-foreground shadow-md disabled:opacity-40 transition-all active:scale-[0.97]"
                style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
              >
                Generate Verdikt
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveSessionScreen;

