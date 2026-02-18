import { motion } from 'framer-motion';
import { useTheme } from '@/contexts/ThemeContext';
import judgeCat from '@/assets/judge-cat.jpg';
import judgeSamoyed from '@/assets/judge-samoyed.jpg';

interface JudgeCatProps {
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}

const JudgeCat = ({ size = 'md', animate = true }: JudgeCatProps) => {
  const { theme } = useTheme();
  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-28 h-28',
    lg: 'w-40 h-40',
  };

  const img = theme === 'samoyed' ? judgeSamoyed : judgeCat;

  return (
    <motion.div
      className={`${sizeClasses[size]} rounded-full overflow-hidden border-4 border-secondary paw-shadow`}
      animate={animate ? { y: [0, -6, 0] } : {}}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <img src={img} alt="Judge" className="w-full h-full object-cover" />
    </motion.div>
  );
};

export default JudgeCat;
