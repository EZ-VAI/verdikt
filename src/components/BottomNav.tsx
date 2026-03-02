import { Link, useLocation } from 'react-router-dom';
import { Home, History, Palette } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BottomNav = () => {
  const location = useLocation();
  const [showThemes, setShowThemes] = useState(false);

  const links = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/history', icon: History, label: 'History' },
  ];

  return (
    <>
      <AnimatePresence>
        {showThemes && (
          <motion.div
            className="fixed bottom-20 left-0 right-0 z-50 flex justify-center px-4 pb-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
          >
            <div className="glass-card rounded-2xl p-3 fur-shadow">
              <ThemeSwitcher />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <nav className="fixed bottom-0 left-0 right-0 z-40 glass-nav border-t border-border/50 safe-area-bottom">
        <div className="flex items-center justify-around px-4 py-2.5 max-w-md mx-auto">
          {links.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center gap-0.5 px-5 py-1.5 rounded-2xl transition-all ${
                  active ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 1.8} />
                <span className="text-[10px] font-bold">{label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setShowThemes(!showThemes)}
            className={`flex flex-col items-center gap-0.5 px-5 py-1.5 rounded-2xl transition-all ${
              showThemes ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <Palette className="w-5 h-5" strokeWidth={showThemes ? 2.5 : 1.8} />
            <span className="text-[10px] font-bold">Theme</span>
          </button>
        </div>
      </nav>
    </>
  );
};

export default BottomNav;
