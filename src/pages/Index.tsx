import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gavel, ArrowRight, Share2 } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import BottomNav from '@/components/BottomNav';
import { createCase } from '@/lib/api';

const steps = [
  { num: 1, text: 'Start a case & write your side of the story', icon: '🐾' },
  { num: 2, text: 'Share the link with your partner', icon: '🐾' },
  { num: 3, text: 'Judge Whiskers delivers the purrfect verdict!', icon: '🐾' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const Index = () => {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleCreateCase = async () => {
    setLoading(true);
    try {
      const newCase = await createCase(name || 'Partner A');
      navigate(`/case/${newCase.share_token}/side/a`);
    } catch {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-28" style={{ background: 'var(--gradient-hero)' }}>
      <div className="max-w-md mx-auto px-5 pt-16 pb-8 space-y-10">

        {/* Hero */}
        <motion.div
          className="text-center space-y-5"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          custom={0}
        >
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 scale-125 rounded-full bg-primary/10 blur-2xl" />
              <JudgeCat size="lg" />
            </div>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
              Judge Whiskers
            </h1>
            <p className="text-muted-foreground text-sm leading-relaxed max-w-[280px] mx-auto">
              The fluffiest, fairest judge for couple's quarrels. Each partner shares their side — the verdict awaits! 🐾
            </p>
          </div>
        </motion.div>

        {/* How it works — vertical stepper */}
        <motion.div
          className="space-y-4"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          custom={1}
        >
          <h2 className="text-lg font-extrabold text-center text-foreground">How it works</h2>
          <div className="relative pl-8">
            {/* Dotted connector line */}
            <div className="absolute left-[15px] top-4 bottom-4 w-px border-l-2 border-dotted border-primary/25" />

            <div className="space-y-5">
              {steps.map(({ num, text, icon }) => (
                <motion.div
                  key={num}
                  className="flex items-start gap-4 relative"
                  variants={fadeUp}
                  custom={1 + num * 0.3}
                >
                  {/* Numbered circle */}
                  <div className="absolute -left-8 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-primary-foreground gradient-primary shadow-md shrink-0">
                    {icon === '🐾' ? (
                      <span className="text-sm">{icon}</span>
                    ) : num}
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed pt-1">{text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Start form card */}
        <motion.div
          className="bg-card rounded-3xl p-6 fur-shadow space-y-4"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          custom={3}
        >
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-foreground">Start a New Case</h3>
            <p className="text-xs text-muted-foreground">Enter your name to begin</p>
          </div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name..."
            className="w-full p-3.5 rounded-2xl bg-secondary border-0 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
          />
          <motion.button
            onClick={handleCreateCase}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 p-4 rounded-full text-primary-foreground font-bold text-sm transition-all disabled:opacity-50 gradient-primary paw-shadow"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Gavel className="w-4 h-4" />
            {loading ? 'Creating case...' : 'Open a Case'}
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>

        {/* Join hint */}
        <motion.div
          className="bg-card rounded-3xl p-5 fur-shadow text-center space-y-1"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          custom={4}
        >
          <div className="flex items-center justify-center gap-2">
            <Share2 className="w-4 h-4 text-muted-foreground" />
            <p className="text-xs text-muted-foreground font-semibold">Got a link from your partner?</p>
          </div>
          <p className="text-xs text-muted-foreground">Just open it and write your side!</p>
        </motion.div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Index;
