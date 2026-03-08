import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CAT_AVATARS } from '@/lib/catAvatars';
import { useLanguage } from '@/contexts/LanguageContext';

/**
 * "Catch the Cat" — a simple tap game for the waiting room.
 * A cat avatar appears at random positions. Tap it to score.
 * Keeps the user engaged while waiting for their partner.
 */

const WaitingRoomGame = () => {
  const { t } = useLanguage();
  const [score, setScore] = useState(0);
  const [catPos, setCatPos] = useState({ x: 50, y: 50 });
  const [currentCat, setCurrentCat] = useState(0);
  const [popping, setPopping] = useState(false);
  const [showSplash, setShowSplash] = useState<{ x: number; y: number } | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('verdikt-catch-highscore');
    return saved ? parseInt(saved, 10) : 0;
  });

  const spawnCat = useCallback(() => {
    const x = 10 + Math.random() * 70; // 10-80% to keep in bounds
    const y = 10 + Math.random() * 60; // 10-70%
    const catIdx = Math.floor(Math.random() * CAT_AVATARS.length);
    setCatPos({ x, y });
    setCurrentCat(catIdx);
    setPopping(true);
  }, []);

  // Auto-spawn every 2.5s once game starts
  useEffect(() => {
    if (!gameStarted) return;
    spawnCat();
    const interval = setInterval(() => {
      spawnCat();
    }, 2500);
    return () => clearInterval(interval);
  }, [gameStarted, spawnCat]);

  // Disappear after 2s if not tapped
  useEffect(() => {
    if (!popping) return;
    const timer = setTimeout(() => setPopping(false), 2000);
    return () => clearTimeout(timer);
  }, [popping, catPos]);

  const handleTap = () => {
    if (!popping) return;
    setPopping(false);
    const newScore = score + 1;
    setScore(newScore);
    setShowSplash({ x: catPos.x, y: catPos.y });
    setTimeout(() => setShowSplash(null), 600);

    if (newScore > highScore) {
      setHighScore(newScore);
      localStorage.setItem('verdikt-catch-highscore', String(newScore));
    }

    // Respawn quickly after catch
    setTimeout(spawnCat, 400);
  };

  if (!gameStarted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 rounded-2xl bg-secondary/50 border-2 border-border text-center space-y-3"
      >
        <p className="text-sm font-bold font-display">{t('waiting.game_title')}</p>
        <p className="text-xs text-muted-foreground font-body">{t('waiting.game_desc')}</p>
        <div className="flex justify-center gap-2">
          {CAT_AVATARS.slice(0, 4).map((cat, i) => (
            <motion.img
              key={cat.id}
              src={cat.src}
              alt={cat.name}
              className="w-10 h-10 rounded-full"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 0.8, delay: i * 0.15, repeat: Infinity, repeatDelay: 1 }}
            />
          ))}
        </div>
        <button
          onClick={() => setGameStarted(true)}
          className="px-6 py-2.5 rounded-full text-sm font-bold text-primary-foreground btn-3d"
          style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
        >
          {t('waiting.game_start')}
        </button>
        {highScore > 0 && (
          <p className="text-xs text-muted-foreground font-body">
            🏆 {t('waiting.game_best')}: {highScore}
          </p>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative w-full rounded-2xl bg-secondary/30 border-2 border-border overflow-hidden"
      style={{ height: 220 }}
    >
      {/* Score display */}
      <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
          🐱 {score}
        </span>
        {highScore > 0 && (
          <span className="px-2 py-1 rounded-full bg-muted text-muted-foreground text-[10px] font-bold">
            🏆 {highScore}
          </span>
        )}
      </div>

      {/* The cat to tap */}
      <AnimatePresence>
        {popping && (
          <motion.button
            key={`${catPos.x}-${catPos.y}`}
            onClick={handleTap}
            className="absolute z-10 cursor-pointer"
            style={{ left: `${catPos.x}%`, top: `${catPos.y}%` }}
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 20 }}
            transition={{ type: 'spring', damping: 12, stiffness: 300 }}
          >
            <img
              src={CAT_AVATARS[currentCat].src}
              alt="catch me!"
              className="w-14 h-14 rounded-full border-2 border-primary/30 shadow-lg"
              draggable={false}
            />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Tap splash effect */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="splash"
            className="absolute z-20 pointer-events-none"
            style={{ left: `${showSplash.x}%`, top: `${showSplash.y}%` }}
            initial={{ scale: 0.5, opacity: 1 }}
            animate={{ scale: 2, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-2xl">✨</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background decoration */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none">
        <span className="text-8xl">🐾</span>
      </div>
    </motion.div>
  );
};

export default WaitingRoomGame;
