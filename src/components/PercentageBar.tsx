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
  const colorA = '#FF416C';
  const colorB = '#9B7FE8';

  return (
    <div className="w-full space-y-3">
      <div className="flex justify-between text-sm" style={{ fontFamily: 'Nunito, sans-serif' }}>
        <span style={{ color: colorA, fontWeight: highlightWinner && aWins ? 800 : 600 }}>{sideAName}</span>
        <span style={{ color: colorB, fontWeight: highlightWinner && !aWins ? 800 : 600 }}>{sideBName}</span>
      </div>
      <div className="flex gap-2" style={{ height: '52px' }}>
        {/* Side A pill */}
        <motion.div
          className="flex items-center justify-center"
          style={{
            backgroundColor: aWins ? colorA : `${colorA}40`,
            overflow: 'hidden',
            borderRadius: '999px',
          }}
          initial={{ width: 0 }}
          animate={{ width: `${sideAPercent}%` }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        >
          <span
            style={{
              color: aWins ? '#FFFFFF' : colorA,
              fontWeight: 700,
              fontSize: '22px',
              fontFamily: 'Nunito, sans-serif',
            }}
          >
            {sideAPercent}%
          </span>
        </motion.div>
        {/* Side B pill */}
        <motion.div
          className="flex items-center justify-center"
          style={{
            backgroundColor: !aWins ? colorB : `${colorB}40`,
            overflow: 'hidden',
            borderRadius: '999px',
          }}
          initial={{ width: 0 }}
          animate={{ width: `${sideBPercent}%` }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.15 }}
        >
          <span
            style={{
              color: !aWins ? '#FFFFFF' : colorB,
              fontWeight: 700,
              fontSize: '22px',
              fontFamily: 'Nunito, sans-serif',
            }}
          >
            {sideBPercent}%
          </span>
        </motion.div>
      </div>
    </div>
  );
};

export default PercentageBar;
