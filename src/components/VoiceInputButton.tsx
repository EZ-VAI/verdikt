import { useState, useRef, useCallback } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { LANGUAGES } from '@/lib/i18n';

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

const VoiceInputButton = ({ onTranscript, disabled }: VoiceInputButtonProps) => {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();
  const { lang } = useLanguage();

  const toggle = useCallback(() => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: 'Voice input not supported in this browser', variant: 'destructive' });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;

    // Use the speech code for the selected language
    const langConfig = LANGUAGES.find(l => l.code === lang);
    recognition.lang = langConfig?.speechCode || 'en-US';

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript;
        }
      }
      if (transcript) onTranscript(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setListening(false);
      if (event.error === 'not-allowed') {
        toast({ title: 'Microphone access denied', variant: 'destructive' });
      }
    };

    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }, [listening, onTranscript, toast, lang]);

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
