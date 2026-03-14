import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '@/contexts/ThemeContext';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';
import { getJudgeAvatar, getSavedJudgeId, onJudgeChange } from '@/lib/judgeAvatars';
import catSmug from '@/assets/cats/cat-smug.png';
import catTeary from '@/assets/cats/cat-teary.png';
import catLoading from '@/assets/cats/cat-loading.png';

interface JudgeCatProps {
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
  /** Override expression based on verdict margin */
  verdictMood?: 'landslide' | 'close' | 'tie' | null;
}

const JudgeCat = ({ size = 'md', animate = true, verdictMood = null }: JudgeCatProps) => {
  const { theme } = useTheme();
  const [judgeId, setJudgeId] = useState(getSavedJudgeId);

  useEffect(() => onJudgeChange(setJudgeId), []);

  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-24 h-24',
    lg: 'w-40 h-40',
  };

  const savedJudge = getJudgeAvatar(judgeId);
  const isSamoyed = theme === 'samoyed';

  // Determine image based on mood override (never apply mood variants to header-sized avatar)
  let img: string;
  if (isSamoyed) {
    img = judgeSamoyed;
  } else if (size !== 'sm' && verdictMood === 'landslide') {
    img = catSmug;   // smug, slightly judgy
  } else if (size !== 'sm' && verdictMood === 'close') {
    img = catTeary;  // unsure, slightly apologetic
  } else if (size !== 'sm' && verdictMood === 'tie') {
    img = catLoading; // exhausted
  } else {
    img = savedJudge.src;
  }

  return (
    <motion.div
      className={`${sizeClasses[size]} ${size === 'sm' ? 'rounded-xl overflow-hidden' : ''} ${size !== 'sm' && isSamoyed ? 'rounded-full overflow-hidden' : ''}`}
      style={{ backgroundColor: '#FFFBF5' }}
      animate={animate ? { y: [0, -5, 0] } : {}}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <img src={img} alt="Judge" className="w-full h-full object-contain" />
    </motion.div>
  );
};

export default JudgeCat;
