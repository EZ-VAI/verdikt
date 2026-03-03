import { motion } from 'framer-motion';

interface PercentageBarProps {
  sideAPercent: number;
  sideBPercent: number;
  sideAName: string;
  sideBName: string;
  highlightWinner?: boolean;
}

const PercentageBar = ({ sideAPercent, sideBPercent, sideAName, sideBName, highlightWinner }: PercentageBarProps) => {
  const aWins = sideAPercent >= sideBPercent;

  return (
    <div className="w-full space-y-3">
      <div className="flex justify-between font-body text-sm">
        <span className={`text-side-a ${highlightWinner && aWins ? 'font-extrabold' : 'font-semibold'}`}>{sideAName}</span>
        <span className={`text-side-b ${highlightWinner && !aWins ? 'font-extrabold' : 'font-semibold'}`}>{sideBName}</span>
      </div>
      <div className="relative h-10 rounded-full overflow-hidden bg-muted border border-border">
        <motion.div
          className="absolute left-0 top-0 h-full bg-side-a rounded-l-full flex items-center justify-end pr-3"
          initial={{ width: 0 }}
          animate={{ width: `${sideAPercent}%` }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        >
          <span className={`text-primary-foreground font-display text-sm ${highlightWinner && aWins ? 'font-extrabold' : ''}`}>{sideAPercent}%</span>
        </motion.div>
        <motion.div
          className="absolute right-0 top-0 h-full bg-side-b rounded-r-full flex items-center justify-start pl-3"
          initial={{ width: 0 }}
          animate={{ width: `${sideBPercent}%` }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
        >
          <span className={`text-primary-foreground font-display text-sm ${highlightWinner && !aWins ? 'font-extrabold' : ''}`}>{sideBPercent}%</span>
        </motion.div>
      </div>
    </div>
  );
};

export default PercentageBar;
