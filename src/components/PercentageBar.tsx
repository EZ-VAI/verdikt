import { motion } from 'framer-motion';

interface PercentageBarProps {
  sideAPercent: number;
  sideBPercent: number;
  sideAName: string;
  sideBName: string;
}

const PercentageBar = ({ sideAPercent, sideBPercent, sideAName, sideBName }: PercentageBarProps) => {
  return (
    <div className="w-full space-y-3">
      <div className="flex justify-between font-body text-sm font-semibold">
        <span className="text-side-a">{sideAName}</span>
        <span className="text-side-b">{sideBName}</span>
      </div>
      <div className="relative h-10 rounded-full overflow-hidden bg-muted border border-border">
        <motion.div
          className="absolute left-0 top-0 h-full bg-side-a rounded-l-full flex items-center justify-end pr-3"
          initial={{ width: 0 }}
          animate={{ width: `${sideAPercent}%` }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        >
          <span className="text-primary-foreground font-display text-sm">{sideAPercent}%</span>
        </motion.div>
        <motion.div
          className="absolute right-0 top-0 h-full bg-side-b rounded-r-full flex items-center justify-start pl-3"
          initial={{ width: 0 }}
          animate={{ width: `${sideBPercent}%` }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
        >
          <span className="text-primary-foreground font-display text-sm">{sideBPercent}%</span>
        </motion.div>
      </div>
    </div>
  );
};

export default PercentageBar;
