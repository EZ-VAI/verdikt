import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { JudgeAvatar } from '@/lib/judgeAvatars';

interface JudgeUnlockSheetProps {
  open: boolean;
  onClose: () => void;
  judge: JudgeAvatar | null;
}

const JudgeUnlockSheet = ({ open, onClose, judge }: JudgeUnlockSheetProps) => {
  const navigate = useNavigate();

  if (!judge) return null;

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl px-6 pb-8 pt-4 border-t border-border bg-background">
        <div className="mx-auto w-10 h-1 rounded-full bg-border mb-6" />

        <div className="flex flex-col items-center text-center">
          {/* Avatar */}
          <motion.div
            className="w-24 h-24 rounded-full overflow-hidden border-[3px] border-primary shadow-lg mb-4"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', duration: 0.5 }}
          >
            <img src={judge.src} alt={judge.name} className="w-full h-full object-cover" />
          </motion.div>

          {/* Name */}
          <h3 className="font-display text-lg font-extrabold text-foreground mb-2">{judge.name}</h3>

          {/* Example line */}
          <p className="text-sm text-foreground/80 font-body italic mb-3 max-w-[260px]">
            "{judge.exampleLine}"
          </p>

          {/* Personality */}
          <p className="text-xs text-muted-foreground font-body mb-6 max-w-[240px]">
            {judge.personality}
          </p>

          {/* Premium badge */}
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-display font-bold uppercase tracking-wide text-primary-foreground mb-6"
            style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
          >
            Premium
          </span>

          {/* CTA */}
          <Button
            className="w-full h-12 rounded-2xl font-display font-extrabold text-sm text-primary-foreground border-0"
            style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
            onClick={() => { onClose(); navigate('/premium'); }}
          >
            Unlock all judges
          </Button>

          {/* Dismiss */}
          <button
            onClick={onClose}
            className="mt-3 text-xs text-muted-foreground font-body hover:text-foreground transition-colors"
          >
            Stay with Mubabawu
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default JudgeUnlockSheet;
