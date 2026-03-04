import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { motion } from 'framer-motion';

interface SealedCardDialogProps {
  open: boolean;
  onClose: () => void;
  topic?: string;
  daysAgo: number;
}

const SealedCardDialog = ({ open, onClose, topic, daysAgo }: SealedCardDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm rounded-2xl border-2 border-border bg-card">
        <DialogHeader className="text-center items-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', bounce: 0.5 }}
            className="text-4xl mb-2"
          >
            📦
          </motion.div>
          <DialogTitle className="font-display text-lg font-extrabold text-foreground">
            You argued about this {daysAgo} days ago
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground font-body">
            {topic ? `Re: ${topic}` : 'Still feel the same?'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 mt-2">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-full text-primary-foreground font-bold text-sm"
            style={{ background: 'linear-gradient(135deg, hsl(var(--side-a)), hsl(var(--accent)))' }}
          >
            😌 Totally forgot
          </button>
          <button
            onClick={onClose}
            className="w-full py-3 rounded-full border-2 border-border text-foreground font-bold text-sm"
          >
            😤 Still not over it
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SealedCardDialog;
