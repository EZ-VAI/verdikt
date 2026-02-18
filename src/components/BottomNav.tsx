import { Link, useLocation } from 'react-router-dom';
import { Home, History, Palette } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import { useState } from 'react';

const BottomNav = () => {
  const location = useLocation();
  const [showThemes, setShowThemes] = useState(false);

  const links = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/history', icon: History, label: 'History' },
  ];

  return (
    <>
      {showThemes && (
        <div className="fixed bottom-20 left-0 right-0 z-50 flex justify-center px-4 pb-2">
          <div className="glass-card rounded-2xl p-3">
            <ThemeSwitcher />
          </div>
        </div>
      )}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-lg border-t border-border safe-area-bottom">
        <div className="flex items-center justify-around px-4 py-2 max-w-md mx-auto">
          {links.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl transition-all ${
                  active ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-body font-semibold">{label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setShowThemes(!showThemes)}
            className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl transition-all ${
              showThemes ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <Palette className="w-5 h-5" />
            <span className="text-[10px] font-body font-semibold">Theme</span>
          </button>
        </div>
      </nav>
    </>
  );
};

export default BottomNav;
