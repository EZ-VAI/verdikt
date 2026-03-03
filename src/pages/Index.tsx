import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import LanguagePicker from '@/components/LanguagePicker';
import { createCase } from '@/lib/api';
import judgeCat from '@/assets/judge-cat.jpg';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

const Index = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { t } = useLanguage();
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
      {/* Language picker top-right */}
      <div className="absolute top-4 right-4 z-50">
        <LanguagePicker />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-32">
        {/* Big cat mascot */}
        <motion.div
          className="mb-6"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, type: 'spring', bounce: 0.5 }}
        >
          <motion.div
            className="w-[160px] h-[160px] rounded-full overflow-hidden border-[6px] border-primary"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ boxShadow: '0 10px 0 0 hsl(var(--primary-dark))' }}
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
              className="text-[40px] leading-none inline-block"
              style={{
                fontFamily: "'Nunito', sans-serif",
                fontWeight: 900,
                letterSpacing: '-0.5px',
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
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

        {/* Tagline */}
        <motion.p
          className="text-muted-foreground text-[15px] text-center tracking-wide uppercase font-medium"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          {t('home.tagline')}
        </motion.p>
      </div>

      {/* Fixed bottom CTA */}
      <div className="fixed bottom-16 left-0 right-0 z-30 px-6 pb-4">
        <motion.button
          onClick={handleStart}
          disabled={loading}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-2.5 py-4 rounded-2xl text-primary-foreground font-bold text-lg tracking-wide uppercase disabled:opacity-50 shimmer"
          style={{
            background: 'linear-gradient(135deg, hsl(350 82% 58%), hsl(20 100% 60%))',
            boxShadow: '0 4px 0 0 hsl(350 82% 40%), 0 8px 24px -4px hsl(350 82% 58% / 0.4)',
          }}
          whileTap={{ scale: 0.97, y: 2 }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.4, type: 'spring' }}
        >
          {loading ? (
            t('home.loading')
          ) : (
            <>
              {t('home.cta')}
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
