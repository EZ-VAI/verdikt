import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { createCase, getAllCases } from '@/lib/api';
import judgeCat from '@/assets/judge-cat.jpg';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';
import { useTheme } from '@/contexts/ThemeContext';

const Index = () => {
  const [loading, setLoading] = useState(false);
  const [trending, setTrending] = useState<any>(null);
  const [stats, setStats] = useState({ total: 0, mutual: 0, avgGuilty: 0 });
  const navigate = useNavigate();
  const { theme } = useTheme();
  const catImg = theme === 'samoyed' ? judgeSamoyed : judgeCat;

  useEffect(() => {
    getAllCases().then(cases => {
      const judged = cases.filter(c => c.status === 'judged');
      const total = judged.length;
      const mutual = judged.filter(c => {
        const a = c.side_a_percentage ?? 50;
        const b = c.side_b_percentage ?? 50;
        return Math.abs(a - b) < 20;
      }).length;
      const avgGuilty = total > 0
        ? Math.round(judged.reduce((sum, c) => sum + Math.max(c.side_a_percentage ?? 50, c.side_b_percentage ?? 50), 0) / total)
        : 0;
      setStats({ total, mutual, avgGuilty });
      if (judged.length > 0) setTrending(judged[0]);
    }).catch(() => {});
  }, []);

  const handleStart = async () => {
    setLoading(true);
    try {
      const newCase = await createCase('Partner A');
      navigate(`/case/${newCase.share_token}/side/a`);
    } catch {
      setLoading(false);
    }
  };

  const guiltyPercent = trending
    ? Math.max(trending.side_a_percentage ?? 50, trending.side_b_percentage ?? 50)
    : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col items-center px-5 pt-8 pb-40 max-w-md mx-auto w-full">
        {/* Mascot */}
        <motion.div
          className="mb-6"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, type: 'spring', bounce: 0.5 }}
        >
          <motion.div
            className="w-[120px] h-[120px] rounded-full overflow-hidden border-4 border-primary"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ boxShadow: '0 8px 0 0 hsl(var(--primary-dark))' }}
          >
            <img src={catImg} alt="Verdikt Judge" className="w-full h-full object-cover" />
          </motion.div>
        </motion.div>

        {/* Trending verdict card */}
        {trending && trending.side_a_summary && (
          <motion.div
            className="w-full bg-card card-border rounded-2xl p-5 mb-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                ⚖️ Trending Verdict
              </span>
              <span className="text-xs text-muted-foreground">just now</span>
            </div>
            <p className="text-foreground text-lg leading-snug mb-4">
              "{trending.side_a_summary?.slice(0, 80)}..."
            </p>
            {/* Progress bar */}
            <div className="relative h-3 rounded-full overflow-hidden bg-muted mb-3">
              <motion.div
                className="absolute left-0 top-0 h-full rounded-full bg-accent"
                initial={{ width: 0 }}
                animate={{ width: `${guiltyPercent}%` }}
                transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
              />
              <div className="absolute right-0 top-0 h-full w-[15%] rounded-full bg-muted-foreground/30" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-accent text-2xl">
                {guiltyPercent}% <span className="text-sm uppercase tracking-wider">guilty</span>
              </span>
              <span className="text-2xl">🔥</span>
            </div>
          </motion.div>
        )}

        {/* Stats row */}
        <motion.div
          className="w-full grid grid-cols-3 gap-2 mb-5"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          {[
            { emoji: '⚖️', value: stats.total > 999 ? `${(stats.total / 1000).toFixed(1)}K` : stats.total, label: 'CASES' },
            { emoji: '🤝', value: stats.mutual, label: 'MUTUAL Ls' },
            { emoji: '😼', value: `${stats.avgGuilty}%`, label: 'GUILTY' },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              className="bg-card card-border rounded-2xl p-4 flex flex-col items-center gap-1"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.08, type: 'spring' }}
            >
              <span className="text-2xl">{s.emoji}</span>
              <span className="text-primary text-sm">{s.value} {s.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Tagline */}
        <motion.p
          className="font-handwritten text-muted-foreground text-lg mb-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
        >
          no couples were harmed 🐾
        </motion.p>
      </div>

      {/* Fixed bottom CTA */}
      <div className="fixed bottom-16 left-0 right-0 z-30 px-5 pb-4">
        <motion.button
          onClick={handleStart}
          disabled={loading}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-2.5 py-4 rounded-2xl bg-primary text-primary-foreground text-lg uppercase tracking-wider disabled:opacity-50 btn-3d shimmer"
          whileTap={{ scale: 0.97, y: 2 }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.4, type: 'spring' }}
        >
          {loading ? (
            'opening case...'
          ) : (
            <>
              Settle This ⚖️
            </>
          )}
        </motion.button>
      </div>

      <BottomNav />
    </div>
  );
};

export default Index;
