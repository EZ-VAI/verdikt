import { Link, useLocation } from 'react-router-dom';
import { Home, Clock, Palette, Settings } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BottomNav = () => {
  const location = useLocation();
  const [showThemes, setShowThemes] = useState(false);

  const links = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/history', icon: Clock, label: 'History' },
    { to: '/settings', icon: Settings, label: 'Settings' },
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
          {links.map(({ to, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`relative flex items-center justify-center w-12 h-12 rounded-xl transition-all ${
                  active
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-6 h-6" strokeWidth={active ? 2.5 : 2} />
                {active && (
                  <motion.div
                    className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-primary"
                    layoutId="nav-dot"
                    transition={{ duration: 0.2, type: 'spring' }}
                  />
                )}
              </Link>
            );
          })}
          <button
            onClick={() => setShowThemes(!showThemes)}
            className={`relative flex items-center justify-center w-12 h-12 rounded-xl transition-all ${
              showThemes
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Palette className="w-6 h-6" strokeWidth={showThemes ? 2.5 : 2} />
            {showThemes && (
              <motion.div
                className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-primary"
                layoutId="nav-dot"
                transition={{ duration: 0.2, type: 'spring' }}
              />
            )}
          </button>
        </div>
      </nav>
    </>
  );
};

export default BottomNav;
