import { motion } from 'framer-motion';

interface PercentageBarProps {
  sideAPercent: number;
  sideBPercent: number;
  sideAName: string;
  sideBName: string;
  highlightWinner?: boolean;
}

const PercentageBar = ({ sideAPercent: rawA, sideBPercent: rawB, sideAName, sideBName, highlightWinner }: PercentageBarProps) => {
  // IRON LAW: percentages must always total exactly 100
  const rawTotal = rawA + rawB;
  const sideAPercent = rawTotal > 0 ? Math.round((rawA / rawTotal) * 100) : 50;
  const sideBPercent = rawTotal > 0 ? 100 - sideAPercent : 50;
  const aWins = sideAPercent >= sideBPercent;
  const colorA = '#FF416C';
  const colorB = '#9B7FE8';

  return (
    <div className="w-full space-y-3">
      <div className="flex justify-between text-sm" style={{ fontFamily: 'Nunito, sans-serif' }}>
        <span style={{ color: colorA, fontWeight: highlightWinner && aWins ? 800 : 600 }}>{sideAName}</span>
        <span style={{ color: colorB, fontWeight: highlightWinner && !aWins ? 800 : 600 }}>{sideBName}</span>
      </div>
      <div className="flex gap-2 items-center" style={{ height: '52px' }}>
        {/* Side A pill */}
        <motion.div
          className="flex items-center justify-center"
          style={{
            backgroundColor: aWins ? colorA : `${colorA}40`,
            overflow: 'hidden',
            borderRadius: '999px',
            minWidth: sideAPercent < 20 ? '52px' : undefined,
          }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(sideAPercent, 15)}%` }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        >
          <span
            style={{
              color: aWins ? '#FFFFFF' : colorA,
              fontWeight: 700,
              fontSize: sideAPercent < 20 ? '18px' : '22px',
              fontFamily: 'Nunito, sans-serif',
              whiteSpace: 'nowrap',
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
            minWidth: sideBPercent < 20 ? '52px' : undefined,
          }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(sideBPercent, 15)}%` }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.15 }}
        >
          <span
            style={{
              color: !aWins ? '#FFFFFF' : colorB,
              fontWeight: 700,
              fontSize: sideBPercent < 20 ? '18px' : '22px',
              fontFamily: 'Nunito, sans-serif',
              whiteSpace: 'nowrap',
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
