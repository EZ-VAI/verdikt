import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { createCase } from '@/lib/api';
import judgeCat from '@/assets/judge-cat.jpg';
import { useTheme } from '@/contexts/ThemeContext';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';

const verdicts = [
  '"you should've texted back. verdict: guilty." 🐱‍⚖️',
  '"leaving the toilet seat up AGAIN? 60/40 against you." 💀',
  '"you both forgot the anniversary. mutual L." 😭',
  '"they said sorry first. that counts. 55/45." ✨',
  '"no, picking the restaurant IS a big deal." 🍕',
  '"you were right but your tone was wrong. 50/50." 🎭',
  '"replying with 'k' is emotional violence. guilty." 📱',
  '"3 hours to reply? in this economy? guilty." ⏰',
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
    <div className="min-h-screen bg-background noise-overlay relative flex flex-col">
      <div className="relative z-10 flex-1 flex flex-col">

        {/* Verdict marquee ticker */}
        <div className="overflow-hidden border-b border-border py-2.5">
          <div className="marquee whitespace-nowrap">
            {[...verdicts, ...verdicts].map((v, i) => (
              <span key={i} className="inline-block text-xs text-muted-foreground font-medium mx-6">
                {v}
              </span>
            ))}
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 px-5 pt-8 pb-40">

          {/* Header: avatar + title */}
          <motion.div
            className="flex items-start gap-3.5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <motion.div
              className="w-14 h-14 rounded-full overflow-hidden border-2 border-primary shrink-0"
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <img src={catImg} alt="Judge Whiskers" className="w-full h-full object-cover" />
            </motion.div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-[32px] font-black text-foreground leading-none tracking-tight">
                  Judge Whiskers
                </h1>
                <motion.span
                  className="text-lg animate-sparkle"
                  animate={{ rotate: [0, 12, -12, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  ✨
                </motion.span>
              </div>
              <p className="text-sm text-muted-foreground font-medium mt-0.5">
                settle it. fur real.
              </p>
            </div>
          </motion.div>

          {/* Example verdict card */}
          <motion.div
            className="mt-8"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <div className="bg-card rounded-xl p-4 relative">
              {/* Chat bubble tail */}
              <div className="absolute -top-2 left-6 w-4 h-4 bg-card rotate-45 rounded-sm" />
              <div className="relative">
                <p className="text-xs font-bold text-primary uppercase tracking-wider mb-1.5">
                  latest verdict
                </p>
                <p className="text-sm font-semibold text-foreground leading-relaxed">
                  "They said they'd be ready in 5 minutes. It was 45 minutes."
                </p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                  <span className="text-xs font-bold text-primary">78% guilty</span>
                  <span className="text-xs text-muted-foreground">2 min ago</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Second verdict card */}
          <motion.div
            className="mt-3"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <div className="bg-card rounded-xl p-4">
              <p className="text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
                trending case
              </p>
              <p className="text-sm font-semibold text-foreground leading-relaxed">
                "Replying 'k' to a 3-paragraph text about feelings."
              </p>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                <span className="text-xs font-bold text-accent">92% guilty</span>
                <span className="text-xs text-muted-foreground">just now</span>
              </div>
            </div>
          </motion.div>

          {/* Social proof */}
          <motion.div
            className="mt-6 flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
          >
            <div className="flex -space-x-2">
              {['🧑', '👩', '🧑‍🦱', '👨'].map((e, i) => (
                <div key={i} className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-xs border-2 border-background">
                  {e}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              2,847 verdicts delivered today
            </p>
          </motion.div>

          {/* Micro copy */}
          <motion.p
            className="mt-6 text-[10px] text-muted-foreground/60 font-medium"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
          >
            no couples were harmed in the making of this verdict
          </motion.p>
        </div>

        {/* Sticky CTA */}
        <div className="fixed bottom-14 left-0 right-0 z-30 px-5 pb-3 pt-6 bg-gradient-to-t from-background via-background to-transparent">
          <motion.button
            onClick={handleStart}
            disabled={loading}
            className="w-full max-w-md mx-auto flex items-center justify-center gap-2 py-4 rounded-full bg-primary text-primary-foreground font-extrabold text-[15px] tracking-tight paw-shadow disabled:opacity-50"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            {loading ? (
              'opening case...'
            ) : (
              <>
                ⚖️🐱 settle this
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </motion.button>
        </div>

      </div>
      <BottomNav />
    </div>
  );
};

export default Index;
