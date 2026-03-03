import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import quickSettleCat from '@/assets/quick-settle-cat.png';
import realTalkCat from '@/assets/real-talk-cat.png';
import LanguagePicker from '@/components/LanguagePicker';
import { createCase } from '@/lib/api';
import judgeCat from '@/assets/judge-cat.jpg';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

/* Hand-drawn style doodles */
const Doodle = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <motion.span
    className={`absolute text-xl select-none pointer-events-none ${className}`}
    initial={{ opacity: 0, scale: 0 }}
    animate={{ opacity: 1, scale: 1, rotate: [0, 8, -8, 0] }}
    transition={{ duration: 0.6, delay: Math.random() * 0.4 + 0.5, type: 'spring' }}
  >
    {children}
  </motion.span>
);

const Index = () => {
  const [loading, setLoading] = useState<'quick' | 'real' | null>(null);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const catImg = theme === 'samoyed' ? judgeSamoyed : judgeCat;

  const handleStart = async (mode: 'quick' | 'real_talk') => {
    setLoading(mode === 'quick' ? 'quick' : 'real');
    try {
      const newCase = await createCase('Partner A', mode);
      navigate(`/case/${newCase.share_token}/side/a`);
    } catch {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="absolute top-4 right-4 z-50">
        <LanguagePicker />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-32">
        {/* Cat mascot — sticker style */}
        <motion.div
          className="mb-6"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, type: 'spring', bounce: 0.5 }}
        >
          <motion.div
            className="w-[140px] h-[140px] rounded-full overflow-hidden border-[6px] border-foreground bg-card"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ boxShadow: '4px 4px 0 0 hsl(var(--foreground))' }}
          >
            <img src={catImg} alt="Verdikt Judge" className="w-full h-full object-cover" />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.div
          className="text-center mb-2 flex justify-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          {'Verdikt'.split('').map((letter, i) => (
            <motion.span
              key={i}
              className="text-[40px] leading-none inline-block text-foreground"
              style={{
                fontFamily: "'Nunito', sans-serif",
                fontWeight: 900,
                letterSpacing: '-0.5px',
              }}
              animate={{
                y: [0, -4, 0],
                rotate: [0, i % 2 === 0 ? 2 : -2, 0],
                scale: [1, 1.05, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.12,
              }}
            >
              {letter}
            </motion.span>
          ))}
        </motion.div>

        {/* Tagline — chunky rounded font, no uppercase */}
        <motion.p
          className="text-muted-foreground text-[17px] text-center font-semibold mb-8"
          style={{ fontFamily: "'Fredoka', sans-serif" }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          {t('home.tagline')}
        </motion.p>

        {/* Two mode cards */}
        <div className="w-full max-w-sm space-y-4 relative">
          {/* Doodles around cards */}
          <Doodle className="-top-4 -left-3">⭐</Doodle>
          <Doodle className="-top-2 -right-4">💥</Doodle>
          <Doodle className="top-[45%] -left-6">💖</Doodle>
          <Doodle className="top-[55%] -right-5">✨</Doodle>
          <Doodle className="-bottom-3 left-6">⚡</Doodle>
          <Doodle className="-bottom-2 right-8">🌟</Doodle>

          {/* Quick Settle — warm, energetic, slightly tilted */}
          <motion.button
            onClick={() => handleStart('quick')}
            disabled={loading !== null}
            className="w-full flex items-center gap-4 p-5 rounded-2xl border-l-[5px] transition-all text-left disabled:opacity-50"
            style={{
              backgroundColor: '#FFE8F0',
              borderLeftColor: '#FF4D6D',
              boxShadow: '3px 3px 0 0 #FF4D6D',
            }}
            initial={{ opacity: 0, y: 20, rotate: -1 }}
            animate={{ opacity: 1, y: 0, rotate: -1 }}
            transition={{ delay: 0.45, duration: 0.4 }}
            whileHover={{ rotate: 0, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border-[3px] border-foreground"
              style={{ boxShadow: '2px 2px 0 0 hsl(var(--foreground))' }}>
              <img src={quickSettleCat} alt="Quick Settle" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <p className="text-base font-extrabold text-foreground" style={{ fontFamily: "'Nunito', sans-serif" }}>
                {loading === 'quick' ? 'Opening...' : 'Quick Settle'}
              </p>
              <p className="text-xs text-muted-foreground font-medium mt-0.5" style={{ fontFamily: "'Fredoka', sans-serif" }}>
                Settle the small stuff — fast & fun
              </p>
            </div>
          </motion.button>

          {/* Real Talk — serious, darker tone */}
          <motion.button
            onClick={() => handleStart('real_talk')}
            disabled={loading !== null}
            className="w-full flex items-center gap-4 p-5 rounded-2xl border-l-[5px] transition-all text-left disabled:opacity-50"
            style={{
              backgroundColor: '#E8EAFF',
              borderLeftColor: '#5A6ABF',
              boxShadow: '3px 3px 0 0 #5A6ABF',
            }}
            initial={{ opacity: 0, y: 20, rotate: 1 }}
            animate={{ opacity: 1, y: 0, rotate: 1 }}
            transition={{ delay: 0.55, duration: 0.4 }}
            whileHover={{ rotate: 0, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border-[3px] border-foreground"
              style={{ boxShadow: '2px 2px 0 0 hsl(var(--foreground))' }}>
              <img src={realTalkCat} alt="Real Talk" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <p className="text-base font-extrabold text-foreground" style={{ fontFamily: "'Nunito', sans-serif" }}>
                {loading === 'real' ? 'Opening...' : 'Real Talk'}
              </p>
              <p className="text-xs text-muted-foreground font-medium mt-0.5" style={{ fontFamily: "'Fredoka', sans-serif" }}>
                For when it actually matters
              </p>
            </div>
          </motion.button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Index;
