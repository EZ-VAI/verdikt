import { Link, useLocation } from 'react-router-dom';
import { Home, Clock, Palette } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BottomNav = () => {
  const location = useLocation();
  const [showThemes, setShowThemes] = useState(false);

  const links = [
    { to: '/', icon: Home },
    { to: '/history', icon: Clock },
  ];

  return (
    <>
      <AnimatePresence>
        {showThemes && (
          <motion.div
            className="fixed bottom-16 left-0 right-0 z-50 flex justify-center px-4 pb-2"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
          >
            <div className="glass-card rounded-xl p-2.5 fur-shadow">
              <ThemeSwitcher />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <nav className="fixed bottom-0 left-0 right-0 z-40 glass-nav safe-area-bottom">
        <div className="flex items-center justify-around px-8 py-3 max-w-md mx-auto">
          {links.map(({ to, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`p-2 rounded-lg transition-colors ${
                  active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 1.5} />
              </Link>
            );
          })}
          <button
            onClick={() => setShowThemes(!showThemes)}
            className={`p-2 rounded-lg transition-colors ${
              showThemes ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Palette className="w-5 h-5" strokeWidth={showThemes ? 2.5 : 1.5} />
          </button>
        </div>
      </nav>
    </>
  );
};

export default BottomNav;
