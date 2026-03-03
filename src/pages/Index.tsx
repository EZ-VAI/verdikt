import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Scale, MessageCircleHeart, Sparkles } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { createCase } from '@/lib/api';
import judgeCat from '@/assets/judge-cat.jpg';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';
import { useTheme } from '@/contexts/ThemeContext';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};
const popUp = {
  hidden: { opacity: 0, y: 24, scale: 0.92 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring' as const, bounce: 0.45, duration: 0.6 } },
};

const Index = () => {
  const [loading, setLoading] = useState(false);
  const [ctaPressed, setCtaPressed] = useState(false);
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
    <div className="min-h-screen bg-background flex flex-col">
      <motion.div
        className="flex-1 flex flex-col items-center px-5 pt-10 pb-44 max-w-md mx-auto w-full"
        variants={stagger}
        initial="hidden"
        animate="show"
      >
        {/* Mascot */}
        <motion.div variants={popUp} className="mb-5">
          <motion.div
            className="w-[120px] h-[120px] rounded-full overflow-hidden"
            style={{
              border: '5px solid hsl(var(--primary))',
              boxShadow: '0 5px 0 0 hsl(var(--primary-dark))',
            }}
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <img src={catImg} alt="Judge mascot" className="w-full h-full object-cover" />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.div variants={popUp} className="text-center mb-1">
          <h1
            className="text-foreground leading-none"
            style={{
              fontFamily: "'Nunito', sans-serif",
              fontWeight: 900,
              fontSize: '40px',
              letterSpacing: '-1.5px',
            }}
          >
            verdikt
          </h1>
        </motion.div>

        {/* Tagline */}
        <motion.p
          variants={popUp}
          className="text-muted-foreground text-xs tracking-[0.2em] uppercase font-semibold mb-8"
          style={{ fontFamily: "'Nunito', sans-serif" }}
        >
          settle it. fairly.
        </motion.p>

        {/* Live indicator chip */}
        <motion.div
          variants={popUp}
          className="flex items-center gap-2 px-4 py-2 rounded-full mb-6"
          style={{
            background: 'hsl(var(--primary) / 0.08)',
            border: '2px solid hsl(var(--primary) / 0.2)',
          }}
        >
          <motion.div
            className="w-2 h-2 rounded-full bg-primary"
            animate={{ scale: [1, 1.4, 1], opacity: [1, 0.6, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span
            className="text-xs font-bold tracking-wider uppercase text-primary"
            style={{ fontFamily: "'Nunito', sans-serif" }}
          >
            2,847 cases settled
          </span>
        </motion.div>

        {/* Feature cards */}
        <div className="w-full space-y-3 mb-8">
          {[
            { icon: Scale, title: 'AI JUDGE', desc: 'Unbiased verdict on who\'s right', color: 'primary' },
            { icon: MessageCircleHeart, title: 'BOTH SIDES', desc: 'Each partner tells their story', color: 'primary' },
            { icon: Sparkles, title: 'REAL ADVICE', desc: 'Actionable tips to move forward', color: 'accent' },
          ].map((card, i) => (
            <motion.div
              key={card.title}
              variants={popUp}
              className="flex items-center gap-4 p-4 rounded-2xl bg-card"
              style={{
                border: '2px solid hsl(var(--card-border, var(--border)))',
                borderBottom: '5px solid hsl(var(--card-shadow, var(--border)))',
              }}
              whileTap={{ y: 2, borderBottomWidth: '2px' }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: card.color === 'accent'
                    ? 'hsl(var(--accent) / 0.15)'
                    : 'hsl(var(--primary) / 0.12)',
                }}
              >
                <card.icon
                  className={card.color === 'accent' ? 'text-accent' : 'text-primary'}
                  size={24}
                  strokeWidth={2.5}
                />
              </div>
              <div>
                <h3
                  className="text-foreground text-sm tracking-wider"
                  style={{ fontFamily: "'Nunito', sans-serif", fontWeight: 900 }}
                >
                  {card.title}
                </h3>
                <p className="text-muted-foreground text-sm" style={{ fontFamily: "'Nunito', sans-serif", fontWeight: 600 }}>
                  {card.desc}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Stats row */}
        <motion.div variants={popUp} className="flex gap-3 w-full mb-4">
          {[
            { icon: Flame, label: 'STREAK', value: '12', bg: 'accent' },
            { icon: Scale, label: 'SETTLED', value: '89%', bg: 'primary' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex-1 flex items-center gap-3 p-3 rounded-2xl bg-card"
              style={{
                border: '2px solid hsl(var(--card-border, var(--border)))',
                borderBottom: '5px solid hsl(var(--card-shadow, var(--border)))',
              }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  background: stat.bg === 'accent'
                    ? 'hsl(var(--accent) / 0.15)'
                    : 'hsl(var(--primary) / 0.12)',
                }}
              >
                <stat.icon
                  className={stat.bg === 'accent' ? 'text-accent' : 'text-primary'}
                  size={20}
                  strokeWidth={2.5}
                />
              </div>
              <div>
                <p
                  className="text-foreground text-lg leading-none"
                  style={{ fontFamily: "'Nunito', sans-serif", fontWeight: 900 }}
                >
                  {stat.value}
                </p>
                <p
                  className="text-muted-foreground text-[10px] tracking-widest uppercase"
                  style={{ fontFamily: "'Nunito', sans-serif", fontWeight: 700 }}
                >
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </motion.div>
      </motion.div>

      {/* Fixed CTA */}
      <div className="fixed bottom-16 left-0 right-0 z-30 px-5 pb-4">
        <motion.button
          onClick={handleStart}
          disabled={loading}
          onPointerDown={() => setCtaPressed(true)}
          onPointerUp={() => setCtaPressed(false)}
          onPointerLeave={() => setCtaPressed(false)}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-2.5 py-4 rounded-2xl text-primary-foreground font-bold text-base tracking-widest uppercase disabled:opacity-50 shimmer"
          style={{
            fontFamily: "'Nunito', sans-serif",
            fontWeight: 900,
            background: 'hsl(var(--primary))',
            borderBottom: ctaPressed ? '2px solid hsl(var(--primary-dark))' : '5px solid hsl(var(--primary-dark))',
            transform: ctaPressed ? 'translateY(3px)' : 'translateY(0)',
            transition: 'all 0.08s ease',
          }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.4, type: 'spring' }}
        >
          {loading ? (
            'opening case...'
          ) : (
            <>
              settle this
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
