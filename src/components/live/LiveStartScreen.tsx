import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, ArrowRight, ArrowLeft, Users, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LANGUAGES, Lang } from '@/lib/i18n';
import { useLanguage } from '@/contexts/LanguageContext';

interface LiveStartScreenProps {
  onStart: (nameA: string, nameB: string, language: string) => void;
  usageCount: number;
  usageLimit: number;
  isAtLimit: boolean;
}

const LiveStartScreen = ({ onStart, usageCount, usageLimit, isAtLimit }: LiveStartScreenProps) => {
  const [nameA, setNameA] = useState('');
  const [nameB, setNameB] = useState('');
  const { lang } = useLanguage();
  const [selectedLang, setSelectedLang] = useState<string>(lang);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-5 py-10 relative">
      {/* Back button */}
      <button
        onClick={() => navigate('/')}
        className="absolute top-5 left-5 p-2 rounded-xl bg-secondary/60 hover:bg-secondary transition-colors"
      >
        <ArrowLeft className="w-5 h-5 text-foreground" />
      </button>
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-8"
      >
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Mic className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-3xl font-black text-foreground mb-2">Settle it live</h1>
        <p className="text-muted-foreground text-base max-w-xs mx-auto leading-relaxed">
          Tap who is speaking. Verdikt will organize both sides in real time.
        </p>
      </motion.div>

      {/* Person cards */}
      <motion.div
        className="w-full max-w-sm flex flex-col gap-3 mb-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
      >
        <div className="rounded-2xl p-4 bg-card shadow-sm border border-border/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(350 80% 72%))' , color: 'white' }}>
              A
            </div>
            <span className="text-sm font-semibold text-muted-foreground">Person A</span>
          </div>
          <input
            value={nameA}
            onChange={e => setNameA(e.target.value)}
            placeholder="Name (optional)"
            className="w-full bg-secondary/50 rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <div className="rounded-2xl p-4 bg-card shadow-sm border border-border/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, hsl(258 65% 71%), hsl(258 55% 78%))', color: 'white' }}>
              B
            </div>
            <span className="text-sm font-semibold text-muted-foreground">Person B</span>
          </div>
          <input
            value={nameB}
            onChange={e => setNameB(e.target.value)}
            placeholder="Name (optional)"
            className="w-full bg-secondary/50 rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>
      </motion.div>

      {/* Language selection */}
      <motion.div
        className="w-full max-w-sm mb-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.5 }}
      >
        <div className="rounded-2xl p-4 bg-card shadow-sm border border-border/50">
          <div className="flex items-center gap-2 mb-2.5">
            <Globe className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-muted-foreground">What language will you speak?</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LANGUAGES.map(l => (
              <button
                key={l.code}
                onClick={() => setSelectedLang(l.code)}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                  selectedLang === l.code
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-secondary/60 text-muted-foreground hover:bg-secondary'
                }`}
              >
                <span className="mr-1">{l.flag}</span>
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Helper text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex items-center gap-2 mb-8"
      >
        <Users className="w-3.5 h-3.5 text-muted-foreground/50" />
        <p className="text-xs text-muted-foreground/60">Best results when people speak one at a time.</p>
      </motion.div>

      {/* Usage indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.32 }}
        className="w-full max-w-sm mb-4"
      >
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-muted-foreground">
            {usageCount}/{usageLimit} sessions used this month
          </span>
          <span className="text-xs font-semibold text-muted-foreground">
            {usageLimit - usageCount} left
          </span>
        </div>
        <div className="mt-1 h-1.5 rounded-full bg-secondary overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{
              background: isAtLimit
                ? 'hsl(var(--destructive))'
                : 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))',
              width: `${(usageCount / usageLimit) * 100}%`,
            }}
            initial={{ width: 0 }}
            animate={{ width: `${(usageCount / usageLimit) * 100}%` }}
            transition={{ delay: 0.4, duration: 0.5 }}
          />
        </div>
      </motion.div>

      {/* CTA */}
      <motion.button
        onClick={() => onStart(nameA || 'Person A', nameB || 'Person B', selectedLang)}
        disabled={isAtLimit}
        className="w-full max-w-sm py-4 rounded-2xl font-bold text-lg text-primary-foreground shadow-lg transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.4 }}
        whileTap={{ scale: isAtLimit ? 1 : 0.97 }}
      >
        <span className="flex items-center justify-center gap-2">
          {isAtLimit ? 'Limit reached this month' : 'Start live session'}
          {!isAtLimit && <ArrowRight className="w-5 h-5" />}
        </span>
      </motion.button>
    </div>
  );
};

export default LiveStartScreen;
