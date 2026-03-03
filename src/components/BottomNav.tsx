import { Link, useLocation } from 'react-router-dom';
import ThemeSwitcher from './ThemeSwitcher';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BottomNav = () => {
  const location = useLocation();
  const [showThemes, setShowThemes] = useState(false);

  const links = [
    { to: '/', emoji: '🏠', label: 'HOME' },
    { to: '/history', emoji: '📜', label: 'CASES' },
  ];

  return (
    <>
      <AnimatePresence>
        {showThemes && (
          <motion.div
            className="fixed bottom-[68px] left-0 right-0 z-50 flex justify-center px-4 pb-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.15 }}
          >
            <div className="bg-card card-border rounded-2xl p-3 fur-shadow">
              <ThemeSwitcher />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t-2 border-border safe-area-bottom">
        <div className="flex items-center justify-around px-6 py-2 max-w-md mx-auto">
          {links.map(({ to, emoji, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`relative flex flex-col items-center justify-center gap-0.5 w-16 h-14 rounded-xl transition-all ${
                  active
                    ? 'bg-primary/15 text-primary card-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="text-xl">{emoji}</span>
                <span className="text-[10px] uppercase tracking-wider">{label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setShowThemes(!showThemes)}
            className={`relative flex flex-col items-center justify-center gap-0.5 w-16 h-14 rounded-xl transition-all ${
              showThemes
                ? 'bg-primary/15 text-primary card-border'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <span className="text-xl">🎨</span>
            <span className="text-[10px] uppercase tracking-wider">THEME</span>
          </button>
        </div>
      </nav>
    </>
  );
};

export default BottomNav;
