import { motion, AnimatePresence } from 'framer-motion';
import { getJudgeAvatar, getSavedJudgeId } from '@/lib/judgeAvatars';
import { useLanguage } from '@/contexts/LanguageContext';

interface ShortInputWarningProps {
  show: boolean;
  onContinue: () => void;
}

const ShortInputWarning = ({ show, onContinue }: ShortInputWarningProps) => {
  const { lang } = useLanguage();
  const judgeAvatar = getJudgeAvatar(getSavedJudgeId());

  const warningText = lang === 'zh'
    ? '就这？就这点话？'
    : "That's it? That's all you have to say?";

  const continueText = lang === 'zh' ? '就这样，继续' : 'Continue anyway';

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="flex flex-col items-center gap-3 py-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
        >
          <motion.img
            src={judgeAvatar.src}
            alt="Judge"
            className="w-14 h-14 object-contain rounded-2xl"
            animate={{ rotate: [0, -5, 5, 0] }}
            transition={{ duration: 0.5, delay: 0.2 }}
          />
          <p
            className="text-sm font-bold text-center italic"
            style={{ color: '#FF416C', fontFamily: 'Nunito, sans-serif' }}
          >
            "{warningText}"
          </p>
          <button
            onClick={onContinue}
            className="text-xs font-medium underline"
            style={{ color: '#999999', fontFamily: 'Nunito, sans-serif' }}
          >
            {continueText}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ShortInputWarning;
