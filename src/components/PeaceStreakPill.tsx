import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';

interface PeaceStreakPillProps {
  days: number;
}

const PeaceStreakPill = ({ days }: PeaceStreakPillProps) => {
  const { t, lang } = useLanguage();
  const [displayCount, setDisplayCount] = useState(0);

  // Count-up animation
  useEffect(() => {
    if (days === 0) {
      setDisplayCount(0);
      return;
    }

    const duration = Math.min(days * 50, 1000); // Cap at 1 second
    const steps = Math.min(days, 20);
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
    if (days === 0) {
      return lang === 'zh' ? '今天刚判过' : 'Judged today';
    }
    if (lang === 'zh') {
      return `和平了${displayCount}天`;
    }
    return `${displayCount} ${displayCount === 1 ? 'day' : 'days'} of peace`;
  };

  return (
    <motion.div
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/50 border border-border"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.3 }}
    >
      <span className="text-base">☮️</span>
      <span className="text-sm font-medium text-muted-foreground">
        {getText()}
      </span>
    </motion.div>
  );
};

export default PeaceStreakPill;
