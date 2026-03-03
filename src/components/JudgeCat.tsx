import { motion } from 'framer-motion';
import { useTheme } from '@/contexts/ThemeContext';
import judgeCatNew from '@/assets/judge-cat-new.png';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';

interface JudgeCatProps {
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}

const JudgeCat = ({ size = 'md', animate = true }: JudgeCatProps) => {
  const { theme } = useTheme();
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-24 h-24',
    lg: 'w-40 h-40',
  };

  const img = theme === 'samoyed' ? judgeSamoyed : judgeCatNew;
  const isSamoyed = theme === 'samoyed';

  return (
    <motion.div
      className={`${sizeClasses[size]} ${isSamoyed ? 'rounded-full overflow-hidden border-2 border-border' : ''}`}
      animate={animate ? { y: [0, -5, 0] } : {}}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <img src={img} alt="Judge" className="w-full h-full object-contain" />
    </motion.div>
  );
};

export default JudgeCat;
