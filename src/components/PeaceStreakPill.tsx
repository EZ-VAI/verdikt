import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';

interface PeaceStreakPillProps {
  days: number;
}

const PeaceStreakPill = ({ days }: PeaceStreakPillProps) => {
  const { lang } = useLanguage();
  const [displayCount, setDisplayCount] = useState(0);

  // Count-up animation over 0.5 seconds
  useEffect(() => {
    if (days === 0) {
      setDisplayCount(0);
      return;
    }

    const duration = 500; // 0.5 seconds
    const steps = Math.min(days, 30);
    const stepDuration = duration / steps;
    let current = 0;

    const interval = setInterval(() => {
      current++;
      setDisplayCount(Math.round((current / steps) * days));
      if (current >= steps) {
        clearInterval(interval);
        setDisplayCount(days);
      }
    }, stepDuration);

    return () => clearInterval(interval);
  }, [days]);

  const getText = () => {
    if (lang === 'zh') {
      return `${displayCount}天没吵架`;
    }
    return `${displayCount} days without an argument`;
  };

  return (
    <motion.div
      className="inline-flex items-center px-4 py-2 rounded-full"
      style={{ backgroundColor: '#F5F0E8' }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.3 }}
    >
      <span 
        className="text-[13px] font-medium"
        style={{ color: '#999' }}
      >
        {getText()}
      </span>
    </motion.div>
  );
};

export default PeaceStreakPill;
