import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const REACTIONS = [
  { text: "Fine, you're right 🥹", emoji: '🥹' },
  { text: "Still not over it 😤", emoji: '😤' },
  { text: "We'll see about that 👀", emoji: '👀' },
];

interface CardReactionPickerProps {
  caseId: string;
  partnerUserId?: string; // the other partner's user_id
}

const CardReactionPicker = ({ caseId, partnerUserId }: CardReactionPickerProps) => {
  const { user } = useAuth();
  const [myReaction, setMyReaction] = useState<string | null>(null);
  const [partnerReaction, setPartnerReaction] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('case_reactions')
      .select('*')
      .eq('case_id', caseId)
      .then(({ data }) => {
        if (!data) return;
        const mine = data.find((r: any) => r.user_id === user.id);
        const theirs = data.find((r: any) => r.user_id !== user.id);
        if (mine) setMyReaction((mine as any).reaction_text);
        if (theirs) setPartnerReaction((theirs as any).reaction_text);
      });
  }, [caseId, user]);

  const handleReact = async (text: string) => {
    if (!user || saving) return;
    setSaving(true);
    setMyReaction(text);

    const { data: existing } = await supabase
      .from('case_reactions')
      .select('id')
      .eq('case_id', caseId)
      .eq('user_id', user.id)
      .single();

    if (existing) {
      await supabase
        .from('case_reactions')
        .update({ reaction_text: text } as any)
        .eq('id', (existing as any).id);
    } else {
      await supabase
        .from('case_reactions')
        .insert({ case_id: caseId, user_id: user.id, reaction_text: text } as any);
    }
    setSaving(false);
  };

  if (!user) return null;

  return (
    <div className="mt-3 space-y-2">
      {/* My reaction picker */}
      <div className="flex gap-1.5 flex-wrap">
        {REACTIONS.map((r) => (
          <button
            key={r.text}
            onClick={() => handleReact(r.text)}
            disabled={saving}
            className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
              myReaction === r.text
                ? 'border-primary bg-primary/10 text-foreground font-bold'
                : 'border-border text-muted-foreground hover:border-primary/40'
            }`}
          >
            {r.emoji} {myReaction === r.text ? 'You' : ''}
          </button>
        ))}
      </div>

      {/* Partner's reaction (visible only to other partner) */}
      <AnimatePresence>
        {partnerReaction && (
          <motion.p
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-muted-foreground italic"
          >
            Partner reacted: {partnerReaction}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CardReactionPicker;
