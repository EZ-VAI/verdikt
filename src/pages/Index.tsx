import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { createCase } from '@/lib/api';
import judgeCat from '@/assets/judge-cat.jpg';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';
import { useTheme } from '@/contexts/ThemeContext';

const recentVerdicts = [
  {
    quote: "They said they'd be ready in 5 minutes. It was 45 minutes.",
    verdict: "78% guilty",
    emoji: "😼",
  },
  {
    quote: "Replying 'k' to a 3-paragraph text about feelings.",
    verdict: "92% guilty",
    emoji: "⚖️",
  },
  {
    quote: "They ate my leftovers. The ones I was SAVING.",
    verdict: "85% guilty",
    emoji: "🔥",
  },
];

const stats = [
  { value: '2,847', label: 'verdicts', emoji: '⚖️' },
  { value: '63%', label: 'guilty', emoji: '😼' },
  { value: '412', label: 'mutual Ls', emoji: '🤝' },
];

const Index = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const catImg = theme === 'samoyed' ? judgeSamoyed : judgeCat;

  const handleStart = async () => {
    setLoading(true);
    try {
      const newCase = await createCase('Partner A');
      navigate(`/case/${newCase.share_token}/side/a`);
    } catch {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero section */}
      <div className="px-5 pt-10 pb-6 max-w-md mx-auto">
        {/* Cat mascot + title */}
        <motion.div
          className="flex flex-col items-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, type: 'spring', bounce: 0.4 }}
        >
          <motion.div
            className="w-[100px] h-[100px] rounded-full overflow-hidden border-[5px] border-primary mb-4"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ boxShadow: '0 8px 0 0 hsl(var(--primary-dark))' }}
          >
            <img src={catImg} alt="Judge Whiskers" className="w-full h-full object-cover" />
          </motion.div>

          <div className="text-center">
            <h1 className="text-[34px] font-black text-foreground leading-none tracking-tight flex items-center justify-center gap-2">
              Judge Whiskers
              <motion.span
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
              >
                <Sparkles className="w-6 h-6 text-accent" />
              </motion.span>
            </h1>
            <p className="font-handwritten text-primary text-[22px] mt-1" style={{ transform: 'rotate(-1.5deg)' }}>
              settle it. fur real.
            </p>
          </div>
        </motion.div>

        {/* Recent verdicts - horizontal scroll */}
        <motion.div
          className="mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <p className="text-[11px] font-extrabold text-muted-foreground uppercase tracking-widest mb-3 px-1">
            Recent Verdicts
          </p>
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory" style={{ scrollbarWidth: 'none' }}>
            {recentVerdicts.map((v, i) => (
              <motion.div
                key={i}
                className="min-w-[260px] snap-center bg-card card-border rounded-2xl p-4 flex-shrink-0"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.3 + i * 0.1, type: 'spring' }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">{v.emoji}</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Judge says</span>
                </div>
                <p className="text-[15px] font-bold text-foreground leading-snug mb-3">
                  "{v.quote}"
                </p>
                <span className="inline-block text-xs font-extrabold text-primary-foreground bg-primary px-3 py-1.5 rounded-full btn-3d">
                  {v.verdict}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div
          className="grid grid-cols-3 gap-2.5 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          {stats.map((s, i) => (
            <motion.div
              key={i}
              className="bg-secondary rounded-2xl py-3 px-2 text-center card-border"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="text-lg block mb-0.5">{s.emoji}</span>
              <span className="text-base font-black text-foreground block">{s.value}</span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">{s.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Disclaimer */}
        <motion.div
          className="flex justify-center mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <div className="inline-flex items-center gap-1.5 bg-secondary rounded-full px-4 py-2 card-border">
            <span className="text-xs">🐾</span>
            <span className="text-[11px] text-muted-foreground font-bold">no couples were harmed in the making of this verdict</span>
          </div>
        </motion.div>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-16 left-0 right-0 z-30 px-5 pb-3 pt-6 bg-background">
        <motion.button
          onClick={handleStart}
          disabled={loading}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-2 py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold text-[17px] tracking-tight disabled:opacity-50 btn-3d shimmer"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98, y: 2 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          {loading ? (
            'opening case...'
          ) : (
            <>
              ⚖️🐱 settle this
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </motion.button>
      </div>

      <BottomNav />
    </div>
  );
};

export default Index;
