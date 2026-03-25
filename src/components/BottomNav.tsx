import { Link, useLocation } from 'react-router-dom';
import { Home, BookHeart, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

const BottomNav = () => {
  const location = useLocation();

  const links = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/history', icon: BookHeart, label: 'Our Story' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t-2 border-border" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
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
      </div>
    </nav>
  );
};

export default BottomNav;
