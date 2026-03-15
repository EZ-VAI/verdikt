import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { JUDGE_AVATARS, getSavedJudgeId, saveJudgeId, JudgeAvatar } from '@/lib/judgeAvatars';
import { useState } from 'react';

interface JudgeAvatarPickerProps {
  isPremium: boolean;
  onLockedTap?: (judge: JudgeAvatar) => void;
}

const JudgeAvatarPicker = forwardRef<HTMLDivElement, JudgeAvatarPickerProps>(({ isPremium, onLockedTap }, ref) => {
  const [selected, setSelected] = useState(getSavedJudgeId());

  const handleSelect = (judge: JudgeAvatar) => {
    if (judge.premium && !isPremium) {
      onLockedTap?.(judge);
      return;
    }
    setSelected(judge.id);
    saveJudgeId(judge.id);
  };

  return (
    <div ref={ref} className="space-y-3">
      <div className="flex flex-wrap gap-3 justify-center">
        {JUDGE_AVATARS.map((judge) => {
          const locked = judge.premium && !isPremium;
          return (
            <motion.button
              key={judge.id}
              type="button"
              onClick={() => handleSelect(judge)}
              className={`relative rounded-full overflow-hidden border-[3px] transition-all ${
                selected === judge.id
                  ? 'border-primary scale-110 shadow-lg'
                  : 'border-border opacity-70 hover:opacity-100'
              }`}
              whileTap={{ scale: 0.9 }}
              animate={selected === judge.id ? { y: [0, -4, 0] } : {}}
              transition={selected === judge.id ? { duration: 1.5, repeat: Infinity } : {}}
              style={{ width: 56, height: 56, backgroundColor: '#FFFBF5' }}
            >
              <img
                src={judge.src}
                alt={judge.name}
                className={`w-full h-full object-contain ${locked ? 'opacity-40 blur-[1px]' : ''}`}
              />
              {locked && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/30">
                  <Lock className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
              {selected === judge.id && (
                <motion.div
                  className="absolute inset-0 bg-primary/20 rounded-full"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring' }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
      {(() => {
        const selectedJudge = JUDGE_AVATARS.find(j => j.id === selected);
        return selectedJudge ? (
          <div className="text-center space-y-1">
            <p className="text-[11px] text-foreground font-display font-extrabold">
              {selectedJudge.name}
            </p>
            <p className="text-[10px] text-muted-foreground font-body italic leading-snug px-4">
              "{selectedJudge.exampleLine}"
            </p>
          </div>
        ) : null;
      })()}
      <p className="text-[9px] text-center text-muted-foreground/70 font-body">
        Every judge has their own personality — and their own way of delivering the verdict.
      </p>
    </div>
  );
});

JudgeAvatarPicker.displayName = 'JudgeAvatarPicker';

export default JudgeAvatarPicker;
