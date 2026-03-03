import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConfettiProps {
  color?: string;
  count?: number;
  duration?: number;
}

const Confetti = ({ color = '#FF416C', count = 30, duration = 2 }: ConfettiProps) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), duration * 1000);
    return () => clearTimeout(timer);
  }, [duration]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {Array.from({ length: count }).map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.5;
        const size = 6 + Math.random() * 6;
        const rotation = Math.random() * 360;
        const opacity = 0.7 + Math.random() * 0.3;

        return (
          <motion.div
            key={i}
            className="absolute rounded-sm"
            style={{
              left: `${left}%`,
              top: -10,
              width: size,
              height: size * (0.6 + Math.random() * 0.8),
              backgroundColor: color,
              opacity,
            }}
            initial={{ y: -20, rotate: 0, opacity: 1 }}
            animate={{
              y: window.innerHeight + 20,
              rotate: rotation + 360,
              opacity: 0,
              x: (Math.random() - 0.5) * 120,
            }}
            transition={{
              duration: 1.5 + Math.random(),
              delay,
              ease: 'easeIn',
            }}
          />
        );
      })}
    </div>
  );
};

export default Confetti;
