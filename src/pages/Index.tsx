import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { createCase } from '@/lib/api';
import judgeCat from '@/assets/judge-cat.jpg';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';
import { useTheme } from '@/contexts/ThemeContext';

const marqueeItems = [
  "you should've texted back. guilty.",
  "leaving the seat up? 60/40 against you.",
  "you both forgot. mutual L.",
  "they apologized first. 55/45.",
  "picking the restaurant IS a big deal.",
  "your tone was wrong. 50/50.",
  "3 hours to reply? guilty.",
];

const verdictCards = [
  {
    quote: "They said they'd be ready in 5 minutes. It was 45 minutes.",
    verdict: "78% guilty",
    time: "2 min ago",
  },
  {
    quote: "Replying 'k' to a 3-paragraph text about feelings.",
    verdict: "92% guilty",
    time: "just now",
  },
  {
    quote: "They ate my leftovers. The ones I was SAVING.",
    verdict: "85% guilty",
    time: "5 min ago",
  },
];

const Index = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const catImg = theme === 'samoyed' ? judgeSamoyed : judgeCat;
  const scrollRef = useRef<HTMLDivElement>(null);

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
    <div className="min-h-screen bg-background noise-bg relative">
      {/* Ambient gradient blobs */}
      <div className="fixed top-0 right-0 w-80 h-80 rounded-full opacity-30 blur-[100px] pointer-events-none" style={{ background: 'hsl(4 100% 67% / 0.3)' }} />
      <div className="fixed bottom-32 left-0 w-72 h-72 rounded-full opacity-20 blur-[100px] pointer-events-none" style={{ background: 'hsl(35 100% 60% / 0.25)' }} />

      <div className="relative z-10">

        {/* Marquee */}
        <div className="overflow-hidden py-2.5 bg-card/60 border-b border-border/50">
          <div className="marquee-track whitespace-nowrap">
            {[...marqueeItems, ...marqueeItems].map((v, i) => (
              <span key={i} className="inline-flex items-center text-xs text-muted-foreground font-medium mx-4">
                <span className="mr-1.5 text-[10px]">{String.fromCodePoint(0x1F43E)}</span>
                {v}
              </span>
            ))}
          </div>
        </div>

        <div className="max-w-md mx-auto px-5 pt-8 pb-44">

          {/* Cat avatar — the star */}
          <motion.div
            className="flex justify-center mb-5"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <motion.div
              className="w-[120px] h-[120px] rounded-full overflow-hidden border-4 border-card cat-glow"
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <img src={catImg} alt="Judge Whiskers" className="w-full h-full object-cover" />
            </motion.div>
          </motion.div>

          {/* Title */}
          <motion.div
            className="text-center mb-8"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <h1 className="text-[32px] font-black text-foreground leading-tight tracking-tight">
              Judge Whiskers
            </h1>
            <p className="font-handwritten text-primary text-2xl mt-1 inline-block" style={{ transform: 'rotate(-1.5deg)' }}>
              settle it. fur real.
            </p>
          </motion.div>

          {/* Verdict cards — horizontally scrollable */}
          <motion.div
            className="mb-6"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <div ref={scrollRef} className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
              {verdictCards.map((card, i) => (
                <motion.div
                  key={i}
                  className="min-w-[280px] snap-center bg-card rounded-2xl p-4 border-l-4 border-l-primary flex-shrink-0"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.25 + i * 0.12 }}
                >
                  <div className="flex items-start gap-2 mb-2">
                    <span className="text-lg leading-none">{String.fromCodePoint(0x1F63C)}</span>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Judge Whiskers says</p>
                  </div>
                  <p className="text-[15px] font-semibold text-foreground leading-snug italic mb-3">
                    &ldquo;{card.quote}&rdquo;
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary-foreground bg-primary px-2.5 py-1 rounded-full">
                      {card.verdict}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{card.time}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Stats row */}
          <motion.div
            className="flex gap-2 mb-6"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.4 }}
          >
            {[
              { emoji: String.fromCodePoint(0x1F525), label: '2,847 verdicts' },
              { emoji: String.fromCodePoint(0x2696, 0xFE0F), label: '63% guilty' },
              { emoji: String.fromCodePoint(0x1F63C), label: '412 mutual Ls' },
            ].map((stat, i) => (
              <div key={i} className="flex-1 flex items-center justify-center gap-1.5 bg-card rounded-xl py-2.5 px-2">
                <span className="text-sm">{stat.emoji}</span>
                <span className="text-[10px] font-bold text-foreground">{stat.label}</span>
              </div>
            ))}
          </motion.div>

          {/* Disclaimer badge */}
          <motion.div
            className="flex justify-center mb-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <div className="inline-flex items-center gap-1.5 bg-card rounded-full px-4 py-1.5">
              <span className="text-xs">{String.fromCodePoint(0x1F43E)}</span>
              <span className="text-[11px] text-muted-foreground font-medium">no couples were harmed in the making of this verdict</span>
            </div>
          </motion.div>

        </div>

        {/* Sticky CTA */}
        <div className="fixed bottom-14 left-0 right-0 z-30 px-5 pb-3 pt-8" style={{ background: 'linear-gradient(to top, hsl(var(--background)) 60%, transparent)' }}>
          <motion.button
            onClick={handleStart}
            disabled={loading}
            className="w-full max-w-md mx-auto flex items-center justify-center gap-2 py-4 rounded-full bg-primary text-primary-foreground font-bold text-base tracking-tight disabled:opacity-50 shimmer pulse-glow"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.35 }}
            style={{ boxShadow: '0 8px 28px -4px hsl(var(--primary) / 0.3), inset 0 1px 0 rgba(255,255,255,0.15)' }}
          >
            {loading ? (
              'opening case...'
            ) : (
              <>
                {String.fromCodePoint(0x2696, 0xFE0F)}{String.fromCodePoint(0x1F431)} settle this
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
