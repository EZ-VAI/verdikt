import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PawPrint } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import { getReactionImages, getReactionCounts, addReaction, ReactionImage } from '@/lib/reactions-api';
import { DEFAULT_REACTION_SLOTS } from '@/lib/defaultReactions';
import { supabase } from '@/integrations/supabase/client';

interface CatReactionPickerProps {
  caseId: string;
}

const CatReactionPicker = ({ caseId }: CatReactionPickerProps) => {
  const [images, setImages] = useState<ReactionImage[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({ 0: 0, 1: 0, 2: 0, 3: 0 });
  const [selected, setSelected] = useState<number | null>(null);
  const [floatingSlot, setFloatingSlot] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getReactionImages(), getReactionCounts(caseId)]).then(([imgs, cts]) => {
      setImages(imgs);
      setCounts(cts);
      setLoading(false);
    });
  }, [caseId]);

  // Realtime subscription for reaction counts
  useEffect(() => {
    const channel = supabase
      .channel(`reactions-${caseId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'verdict_reactions',
        filter: `case_id=eq.${caseId}`,
      }, (payload: any) => {
        setCounts((prev) => ({
          ...prev,
          [payload.new.slot_index]: (prev[payload.new.slot_index] || 0) + 1,
        }));
      })
      .subscribe();
    return () => { channel.unsubscribe(); };
  }, [caseId]);

  const handleTap = async (slotIndex: number) => {
    if (selected === slotIndex) return;
    setSelected(slotIndex);
    setFloatingSlot(slotIndex);
    setTimeout(() => setFloatingSlot(null), 700);
    try {
      await addReaction(caseId, slotIndex);
    } catch { /* ignore */ }
  };

  const totalReactions = Object.values(counts).reduce((a, b) => a + b, 0);
  // Always show reactions — merge DB images over built-in defaults
  const mergedSlots = DEFAULT_REACTION_SLOTS.map((def, i) => {
    const dbImg = images.find((im) => im.slot_index === i);
    return dbImg || { slot_index: i, label: def.label, image_url: def.src, id: `default-${i}`, created_at: '' };
  });
  const hasImages = true;

  if (loading) return null;

  return (
    <div className="space-y-3 p-4 rounded-2xl" style={{
      background: 'white',
      border: '2.5px solid #F0E8E4',
      borderBottom: '5px solid #E8DAD4',
      borderRadius: '16px',
    }}>
      {/* Header */}
      <div className="flex items-center gap-2">
        <JudgeCat size="sm" />
        <h3 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '15px' }} className="text-foreground">
          how's the ruling?
        </h3>
      </div>

      {!hasImages ? (
        /* Placeholder state */
        <div className="text-center py-3">
          <div className="flex items-center justify-around mb-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center"
                  style={{
                    border: '2.5px solid #F0E8E4',
                    borderBottom: '5px solid #E8DAD4',
                    background: 'white',
                  }}
                >
                  <PawPrint className="w-5 h-5 text-muted-foreground" />
                </div>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '11px' }} className="uppercase text-muted-foreground">
                  ?
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground font-body">reactions coming soon 🐾</p>
        </div>
      ) : (
        /* Reaction buttons */
        <>
          <div className="flex items-center justify-around">
            {[0, 1, 2, 3].map((slotIndex) => {
              const img = images.find((im) => im.slot_index === slotIndex);
              const isSelected = selected === slotIndex;
              const label = img?.label || defaultLabels[slotIndex];

              return (
                <div key={slotIndex} className="flex flex-col items-center gap-1.5 relative">
                  {/* Floating +1 */}
                  <AnimatePresence>
                    {floatingSlot === slotIndex && (
                      <motion.span
                        initial={{ opacity: 1, y: 0 }}
                        animate={{ opacity: 0, y: -24 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className="absolute -top-4 text-xs font-extrabold z-10"
                        style={{ color: '#FF6240', fontFamily: 'Nunito, sans-serif' }}
                      >
                        +1
                      </motion.span>
                    )}
                  </AnimatePresence>

                  <motion.button
                    onClick={() => handleTap(slotIndex)}
                    whileTap={{ scale: 0.92 }}
                    animate={isSelected ? {
                      scale: [1, 1.2, 1],
                      transition: { duration: 0.4, type: 'spring', stiffness: 400, damping: 10 },
                    } : { scale: 1 }}
                    className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center transition-all"
                    style={{
                      border: isSelected ? '2.5px solid #FF6240' : '2.5px solid #F0E8E4',
                      borderBottom: isSelected ? '5px solid #FF6240' : '5px solid #E8DAD4',
                      background: isSelected ? 'rgba(255, 98, 64, 0.08)' : 'white',
                      borderRadius: '16px',
                    }}
                  >
                    {img?.image_url ? (
                      <img
                        src={img.image_url}
                        alt={label}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <PawPrint className="w-5 h-5 text-muted-foreground" />
                    )}
                  </motion.button>

                  <span
                    className="uppercase transition-colors"
                    style={{
                      fontFamily: 'Nunito, sans-serif',
                      fontWeight: 800,
                      fontSize: '11px',
                      color: isSelected ? '#FF6240' : 'hsl(var(--muted-foreground))',
                    }}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-center text-[11px] text-muted-foreground font-body">
            {totalReactions} reaction{totalReactions !== 1 ? 's' : ''}
          </p>
        </>
      )}
    </div>
  );
};

export default CatReactionPicker;
