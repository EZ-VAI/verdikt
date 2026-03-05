import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gavel } from 'lucide-react';

interface CaseClosedStampProps {
  show: boolean;
  onDone: () => void;
}

const CaseClosedStamp = ({ show, onDone }: CaseClosedStampProps) => {
  return (
    <AnimatePresence onExitComplete={onDone}>
      {show && (
        <motion.div
          className="fixed inset-0 z-[9998] flex items-center justify-center pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Gavel slam */}
          <motion.div
            className="absolute"
            style={{ top: '35%' }}
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.6, times: [0, 0.2, 0.7, 1] }}
          >
            <Gavel className="w-12 h-12" style={{ color: '#FF416C' }} />
          </motion.div>

          {/* CASE CLOSED stamp */}
          <motion.div
            className="flex items-center justify-center"
            initial={{ scale: 2.5, opacity: 0, rotate: -15 }}
            animate={{ 
              scale: [2.5, 0.95, 1], 
              opacity: [0, 1, 1, 0], 
              rotate: [-15, -3, -3] 
            }}
            transition={{ 
              duration: 1.8, 
              times: [0, 0.15, 0.7, 1],
              ease: 'easeOut',
              delay: 0.2
            }}
          >
            <div
              className="px-8 py-4 font-black text-2xl tracking-widest uppercase"
              style={{
                border: '4px solid #FF416C',
                color: '#FF416C',
                fontFamily: 'Nunito, sans-serif',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.9)',
                boxShadow: '0 4px 30px rgba(255, 65, 108, 0.3)',
              }}
            >
              CASE CLOSED
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CaseClosedStamp;
