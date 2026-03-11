import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { getAvatar } from '@/lib/catAvatars';
import { normalizePercents } from '@/lib/utils';

interface PolaroidCardProps {
  caseData: any;
  index: number;
  isMilestone?: boolean;
  milestoneText?: string;
  isSealed?: boolean;
  isBlurred?: boolean;
  onTap: () => void;
  onSealedTap?: () => void;
}

const ROTATION_SEED = [1.2, -1.8, 0.7, -0.5, 2.0, -1.3, 0.9, -2.0, 1.5, -0.8];

const PolaroidCard = ({
  caseData,
  index,
  isMilestone,
  milestoneText,
  isSealed,
  isBlurred,
  onTap,
  onSealedTap,
}: PolaroidCardProps) => {
  const rotation = isMilestone ? 0 : ROTATION_SEED[index % ROTATION_SEED.length];
  const avatarA = getAvatar(caseData.side_a_avatar || 0);
  const avatarB = getAvatar(caseData.side_b_avatar || 0);
  const isTie = (caseData.side_a_percentage || 0) === (caseData.side_b_percentage || 0);
  const winnerIsA = (caseData.side_a_percentage || 0) >= (caseData.side_b_percentage || 0);
  const winnerName = winnerIsA ? caseData.side_a_name : caseData.side_b_name;
  const dateStr = new Date(caseData.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  // Get a one-sentence summary from explanation
  const summary = caseData.explanation
    ? caseData.explanation.split(/[.!?]/)[0]?.trim() + '.'
    : 'The verdict has been delivered.';

  if (isMilestone) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className="relative p-6 rounded-2xl text-center"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--side-a) / 0.15), hsl(var(--side-b) / 0.15))',
          border: '2px solid hsl(var(--border))',
        }}
      >
        <p className="text-2xl font-display font-black text-foreground">{milestoneText}</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="relative"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <button
        onClick={isSealed ? onSealedTap : onTap}
        className="w-full text-left"
      >
        <div
          className={`relative p-5 pb-4 rounded-xl transition-all ${isBlurred ? 'blur-[6px] pointer-events-none select-none' : ''}`}
          style={{
            background: 'hsl(var(--card))',
            border: '2px solid hsl(var(--border))',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          {/* Topic & date */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
              {caseData.topic || (caseData.mode === 'quick' ? '⚡ Quick Settle' : '💬 Real Talk')}
            </span>
            <span className="text-xs text-muted-foreground">{dateStr}</span>
          </div>

          {/* Winner */}
          <p className="font-display text-base font-extrabold mb-1" style={{
            color: isTie ? '#999999' : (winnerIsA ? 'hsl(var(--side-a))' : 'hsl(var(--side-b))')
          }}>
            {isTie ? 'You Tied' : `${winnerName} wins`}
          </p>

          {/* Summary */}
          <p className="text-sm text-muted-foreground font-body leading-snug mb-3 line-clamp-2">
            {summary}
          </p>

          {/* Avatars */}
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              <img src={avatarA.src} alt={avatarA.name} className="w-8 h-8 rounded-full border-2 border-card" />
              <img src={avatarB.src} alt={avatarB.name} className="w-8 h-8 rounded-full border-2 border-card" />
            </div>
            <span className="text-xs text-muted-foreground font-body">
              {caseData.side_a_name} vs {caseData.side_b_name}
            </span>
          </div>

          {/* Sealed stamp */}
          {isSealed && (
            <div className="absolute inset-0 flex items-center justify-center rounded-xl" style={{ background: 'hsl(var(--card) / 0.7)' }}>
              <div className="px-4 py-2 rounded-lg border-2 border-primary text-primary font-display font-black text-lg uppercase tracking-widest" style={{ transform: 'rotate(-12deg)' }}>
                Sealed
              </div>
            </div>
          )}
        </div>
      </button>

      {/* Blur overlay for non-premium */}
      {isBlurred && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-2 px-4 py-3 rounded-xl bg-card/90 border border-border">
            <Lock className="w-5 h-5 text-primary" />
            <p className="text-xs font-bold text-foreground text-center">Unlock full history with Premium</p>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default PolaroidCard;
