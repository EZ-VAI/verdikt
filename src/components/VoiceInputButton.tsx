import { useState, useRef, useCallback } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { LANGUAGES } from '@/lib/i18n';

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
  onListeningChange?: (listening: boolean) => void;
  disabled?: boolean;
}

const VoiceInputButton = ({ onTranscript, onInterim, onListeningChange, disabled }: VoiceInputButtonProps) => {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();
  const { lang } = useLanguage();

  const toggle = useCallback(async () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      onListeningChange?.(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: 'Voice input not supported in this browser. Try Chrome or Safari.', variant: 'destructive' });
      return;
    }

    // Request microphone permission explicitly first
    // This is critical for partner B users who open via shared link
    let permStream: MediaStream | null = null;
    try {
      permStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        toast({ title: 'Microphone access denied. Please allow mic access in your browser settings.', variant: 'destructive' });
      } else if (err.name === 'NotFoundError') {
        toast({ title: 'No microphone found on this device.', variant: 'destructive' });
      } else {
        toast({ title: 'Could not access microphone. Try opening this link in Chrome or Safari.', variant: 'destructive' });
      }
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    // Use the speech code for the selected language
    const langConfig = LANGUAGES.find(l => l.code === lang);
    recognition.lang = langConfig?.speechCode || 'en-US';

    // Track interim vs final results for smoother UX
    let finalTranscript = '';
    let lastInterim = '';

    recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += text + ' ';
        } else {
          interim = text;
        }
      }
      lastInterim = interim;
      // Show interim text live as user speaks
      if (onInterim) {
        onInterim(interim);
      }
      // Send final transcript chunks as they arrive
      if (finalTranscript.trim()) {
        onTranscript(finalTranscript.trim());
        finalTranscript = '';
        lastInterim = '';
        // Clear interim when final arrives
        if (onInterim) onInterim('');
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setListening(false);
      onListeningChange?.(false);
      if (event.error === 'not-allowed') {
        toast({ title: 'Microphone access denied. Check browser settings.', variant: 'destructive' });
      } else if (event.error === 'network') {
        toast({ title: 'Network error during speech recognition. Check your connection.', variant: 'destructive' });
      }
    };

    recognition.onend = () => {
      // Safari often ends without marking results as isFinal
      // Flush any remaining interim or accumulated text
      const pendingText = (finalTranscript + lastInterim).trim();
      if (pendingText) {
        onTranscript(pendingText);
        finalTranscript = '';
        lastInterim = '';
      }
      setListening(false);
      onListeningChange?.(false);
      if (onInterim) onInterim('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
      onListeningChange?.(true);
      // Release the permission stream after recognition has started
      if (permStream) {
        permStream.getTracks().forEach(track => track.stop());
      }
    } catch (e) {
      console.error('Failed to start speech recognition:', e);
      if (permStream) {
        permStream.getTracks().forEach(track => track.stop());
      }
      toast({ title: 'Could not start voice input. Try again.', variant: 'destructive' });
    }
  }, [listening, onTranscript, onListeningChange, toast, lang]);

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      className={`p-2.5 rounded-xl border-2 transition-all ${
        listening
          ? 'bg-destructive/10 border-destructive text-destructive animate-pulse'
          : 'bg-secondary border-border text-muted-foreground hover:text-foreground'
      } disabled:opacity-50`}
      title={listening ? 'Stop recording' : 'Voice input'}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
};

export default VoiceInputButton;
