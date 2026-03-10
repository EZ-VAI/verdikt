import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

type OverlayMode = 'share' | 'open-browser';

interface WeChatShareOverlayProps {
  open: boolean;
  onClose: () => void;
  mode?: OverlayMode;
}

export function isWeChatBrowser(): boolean {
  const ua = navigator.userAgent.toLowerCase();
  return /micromessenger/i.test(ua);
}

const WeChatShareOverlay = ({ open, onClose, mode = 'share' }: WeChatShareOverlayProps) => {
  const isOpenBrowser = mode === 'open-browser';
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[9999] flex flex-col"
          style={{ background: 'rgba(0,0,0,0.85)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          {/* Arrow pointing to top right */}
          <motion.div
            className="self-end mr-6 mt-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <svg width="60" height="80" viewBox="0 0 60 80" fill="none">
              <path
                d="M30 80 L30 20 L10 40"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M30 20 L50 40"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </motion.div>

          <motion.div
            className="self-end mr-4 mt-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <p className="text-white text-center font-bold text-lg" style={{ fontFamily: 'Nunito, sans-serif' }}>
              点击右上角 <span className="text-2xl tracking-wider">···</span>
            </p>
            <p className="text-white text-center font-bold text-lg" style={{ fontFamily: 'Nunito, sans-serif' }}>
              {isOpenBrowser ? '选择「在浏览器中打开」' : '选择「分享给朋友」'}
            </p>
            {isOpenBrowser && (
              <p className="text-white/70 text-center text-sm mt-2" style={{ fontFamily: 'Nunito, sans-serif' }}>
                WeChat内无法直接登录，需在浏览器中打开
              </p>
            )}
          </motion.div>

          {/* Close button */}
          <motion.button
            className="absolute bottom-12 left-1/2 -translate-x-1/2 p-3 rounded-full bg-white/20"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            <X className="w-6 h-6 text-white" />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WeChatShareOverlay;
