import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { normalizePercents } from '@/lib/utils';

interface CategoryScore {
  topic: string;
  side_a_pct: number;
  side_b_pct: number;
  reason?: string;
}

interface CategoryScoresProps {
  scores: CategoryScore[];
  sideAName: string;
  sideBName: string;
}

const CategoryScores = ({ scores, sideAName, sideBName }: CategoryScoresProps) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!scores || scores.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">📊</span>
        <h3 className="font-display text-sm font-bold">Topic Breakdown</h3>
      </div>

      <div className="flex justify-between text-xs font-display font-bold px-1">
        <span className="text-side-a">{sideAName}</span>
        <span className="text-side-b">{sideBName}</span>
      </div>

      {scores.map((cat, i) => {
        const [normA, normB] = normalizePercents(cat.side_a_pct, cat.side_b_pct);
        return (
        <motion.div
          key={cat.topic}
          className="space-y-1 cursor-pointer"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 * i }}
          onClick={() => setExpandedIndex(expandedIndex === i ? null : i)}
        >
          <p className="text-xs font-body text-muted-foreground text-center flex items-center justify-center gap-1">
            {cat.topic}
            <span className="text-[10px] text-muted-foreground/50">tap for why</span>
          </p>
          <div className="relative h-7 rounded-full overflow-hidden bg-muted border border-border active:scale-[0.98] transition-transform">
            <motion.div
              className="absolute left-0 top-0 h-full bg-side-a rounded-l-full flex items-center justify-end pr-2"
              initial={{ width: 0 }}
              animate={{ width: `${cat.side_a_pct}%` }}
              transition={{ duration: 1, ease: 'easeOut', delay: 0.15 * i }}
            >
              {cat.side_a_pct >= 20 && (
                <span className="text-primary-foreground font-display text-[11px]">{cat.side_a_pct}%</span>
              )}
            </motion.div>
            <motion.div
              className="absolute right-0 top-0 h-full bg-side-b rounded-r-full flex items-center justify-start pl-2"
              initial={{ width: 0 }}
              animate={{ width: `${cat.side_b_pct}%` }}
              transition={{ duration: 1, ease: 'easeOut', delay: 0.15 * i + 0.2 }}
            >
              {cat.side_b_pct >= 20 && (
                <span className="text-primary-foreground font-display text-[11px]">{cat.side_b_pct}%</span>
              )}
            </motion.div>
          </div>

          <AnimatePresence>
            {expandedIndex === i && cat.reason && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-xs font-body text-muted-foreground text-center italic px-2"
              >
                {cat.reason}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      ))}
    </div>
  );
};

export default CategoryScores;
