import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';

interface UsageLimitModalProps {
  open: boolean;
  onClose: () => void;
  reason: 'quick_limit' | 'real_talk_limit';
}

const UsageLimitModal = ({ open, onClose, reason }: UsageLimitModalProps) => {
  const message = reason === 'quick_limit'
    ? "You're out of Quick Settles for today. Come back tomorrow — or let Premium handle it."
    : "You've used all your Real Talks this month. Come back next month — or let Premium handle it.";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm rounded-2xl border-2 border-border bg-card">
        <DialogHeader className="text-center items-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', bounce: 0.5 }}
          >
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2">
              <Lock className="w-8 h-8 text-primary" />
            </div>
          </motion.div>
          <DialogTitle className="font-display text-lg font-extrabold text-foreground">
            Hold up!
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground font-body">
            {message}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 mt-2">
          <button
            className="w-full py-3 rounded-full text-primary-foreground font-bold text-sm"
            style={{ background: 'linear-gradient(135deg, hsl(var(--side-a)), hsl(var(--accent)))' }}
            onClick={() => {/* TODO: Stripe subscribe */}}
          >
            🔓 Unlock Premium — $4.99/mo
          </button>
          <button
            onClick={onClose}
            className="w-full py-3 rounded-full border-2 border-border text-muted-foreground font-bold text-sm"
          >
            Maybe Later
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UsageLimitModal;
