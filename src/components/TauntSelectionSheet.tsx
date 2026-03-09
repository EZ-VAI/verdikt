import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';

interface TauntOption {
  id: string;
  labelEn: string;
  labelZh: string;
  emoji: string;
}

const TAUNT_OPTIONS: TauntOption[] = [
  { id: 'strut', labelEn: 'The Strut', labelZh: '得意的步伐', emoji: '😏' },
  { id: 'dance', labelEn: 'The Dance', labelZh: '胜利之舞', emoji: '💃' },
  { id: 'clap', labelEn: 'Slow Clap', labelZh: '鼓掌', emoji: '👏' },
];

interface TauntSelectionSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (tauntType: string) => void;
  sending: boolean;
}

const TauntSelectionSheet = ({ open, onClose, onSelect, sending }: TauntSelectionSheetProps) => {
  const { language } = useLanguage();
  const isZh = language === 'zh';

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/40 z-[90]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {/* Sheet */}
          <motion.div
            className="fixed bottom-0 left-0 right-0 z-[91] px-4 pb-8"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          >
            <div
              className="max-w-md mx-auto rounded-3xl overflow-hidden"
              style={{
                background: '#FFFFFF',
                boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
              }}
            >
              <div className="p-5">
                <h3
                  className="text-center font-extrabold text-lg mb-1"
                  style={{ fontFamily: 'Nunito, sans-serif', color: '#2C1810' }}
                >
                  {isZh ? '选一个嘚瑟动画' : 'Pick your taunt'}
                </h3>
                <p
                  className="text-center text-xs mb-5"
                  style={{ fontFamily: 'Nunito, sans-serif', color: '#999999' }}
                >
                  {isZh ? '对方会在全屏看到这个动画 😈' : 'They\'ll see this fullscreen 😈'}
                </p>

                <div className="flex gap-3">
                  {TAUNT_OPTIONS.map((opt) => (
                    <motion.button
                      key={opt.id}
                      onClick={() => !sending && onSelect(opt.id)}
                      disabled={sending}
                      className="flex-1 flex flex-col items-center gap-2 p-4 rounded-2xl transition-colors"
                      style={{
                        background: '#FFF8F3',
                        border: '2px solid #F0E8E4',
                      }}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <span className="text-3xl">{opt.emoji}</span>
                      <span
                        className="font-bold text-xs"
                        style={{ fontFamily: 'Nunito, sans-serif', color: '#2C1810' }}
                      >
                        {isZh ? opt.labelZh : opt.labelEn}
                      </span>
                    </motion.button>
                  ))}
                </div>

                <button
                  onClick={onClose}
                  className="w-full mt-4 py-3 text-sm font-semibold rounded-full"
                  style={{ color: '#999999', fontFamily: 'Nunito, sans-serif' }}
                >
                  {isZh ? '算了' : 'Nevermind'}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default TauntSelectionSheet;
