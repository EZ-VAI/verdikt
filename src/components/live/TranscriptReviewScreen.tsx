import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit3, ArrowRight, Loader2, Check, X, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { TranscriptEntry } from './LiveSessionScreen';

interface TranscriptReviewScreenProps {
  transcript: TranscriptEntry[];
  nameA: string;
  nameB: string;
  sessionId: string | null;
  onGenerate: () => void;
  onBack: () => void;
}

const TranscriptReviewScreen = ({ transcript: initialTranscript, nameA, nameB, sessionId, onGenerate, onBack }: TranscriptReviewScreenProps) => {
  const [transcript, setTranscript] = useState<TranscriptEntry[]>(initialTranscript);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const editRef = useRef<HTMLTextAreaElement>(null);

  // Fetch from DB if sessionId exists
  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    supabase
      .from('transcript_turns')
      .select('*')
      .eq('session_id', sessionId)
      .eq('is_final', true)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setTranscript(data.map(t => ({
            id: t.id,
            speaker: t.speaker as 'a' | 'b',
            text: t.text,
            final: t.is_final,
          })));
        }
        setLoading(false);
      });
  }, [sessionId]);

  // Focus textarea when editing starts
  useEffect(() => {
    if (editingId && editRef.current) {
      editRef.current.focus();
      editRef.current.setSelectionRange(editRef.current.value.length, editRef.current.value.length);
    }
  }, [editingId]);

  const startEdit = (entry: TranscriptEntry) => {
    setEditingId(entry.id);
    setEditText(entry.text);
  };

  const saveEdit = async () => {
    if (!editingId || !editText.trim()) return;
    
    // Update local state
    setTranscript(prev => prev.map(t => 
      t.id === editingId ? { ...t, text: editText.trim() } : t
    ));

    // Persist to DB if possible
    if (sessionId) {
      await supabase
        .from('transcript_turns')
        .update({ text: editText.trim() } as any)
        .eq('id', editingId);
    }

    setEditingId(null);
    setEditText('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const deleteBubble = async (id: string) => {
    setTranscript(prev => prev.filter(t => t.id !== id));
    if (sessionId) {
      await supabase
        .from('transcript_turns')
        .delete()
        .eq('id', id);
    }
    if (editingId === id) cancelEdit();
  };

  const speakerColor = (s: 'a' | 'b') => s === 'a'
    ? { bg: 'hsl(350 80% 95%)', accent: 'hsl(350 100% 65%)' }
    : { bg: 'hsl(258 60% 95%)', accent: 'hsl(258 65% 71%)' };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="px-4 py-4 border-b border-border/50">
        <div className="flex items-center justify-between">
          <button onClick={onBack} className="text-sm font-semibold text-muted-foreground">Back</button>
          <h2 className="text-base font-bold text-foreground">Review transcript</h2>
          <div className="w-10" />
        </div>
        <p className="text-xs text-muted-foreground/60 text-center mt-1">
          {transcript.length} turns captured
        </p>
      </div>

      {/* Edit hint */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mx-4 mt-3 px-3 py-2 rounded-xl bg-accent/30 border border-accent/50 flex items-center gap-2"
      >
        <Pencil className="w-3.5 h-3.5 text-primary flex-shrink-0" />
        <p className="text-[11px] font-body text-muted-foreground">
          Tap any bubble to fix mistakes before generating your Verdikt
        </p>
      </motion.div>

      {/* Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          transcript.map((entry, i) => {
            const colors = speakerColor(entry.speaker);
            const isA = entry.speaker === 'a';
            const isEditing = editingId === entry.id;
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-start gap-3"
              >
                {/* Timeline dot */}
                <div className="flex flex-col items-center pt-1">
                  <div className="w-3 h-3 rounded-full" style={{ background: colors.accent }} />
                  {i < transcript.length - 1 && (
                    <div className="w-px flex-1 min-h-[20px] bg-border/50" />
                  )}
                </div>

                {/* Bubble */}
                <div
                  className={`flex-1 rounded-2xl px-4 py-2.5 mb-1 transition-all ${
                    isEditing ? 'ring-2 ring-primary/50' : 'cursor-pointer hover:brightness-95 active:scale-[0.99]'
                  }`}
                  style={{ background: colors.bg }}
                  onClick={() => !isEditing && startEdit(entry)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold" style={{ color: colors.accent }}>
                      {isA ? nameA : nameB}
                    </span>
                    {isEditing ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteBubble(entry.id); }}
                          className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); saveEdit(); }}
                          className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5 text-primary" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); cancelEdit(); }}
                          className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5 text-destructive" />
                        </button>
                      </div>
                    ) : (
                      <Edit3 className="w-3 h-3 text-muted-foreground/40" />
                    )}
                  </div>
                  {isEditing ? (
                    <textarea
                      ref={editRef}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveEdit(); }
                        if (e.key === 'Escape') cancelEdit();
                      }}
                      className="w-full text-sm text-foreground/80 leading-relaxed bg-transparent border-none outline-none resize-none font-body"
                      rows={Math.max(2, Math.ceil(editText.length / 40))}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <p className="text-sm text-foreground/80 leading-relaxed">{entry.text}</p>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Bottom */}
      <div className="px-4 pb-6 pt-3 bg-card/90 border-t border-border/50 safe-area-bottom">
        <motion.button
          onClick={onGenerate}
          disabled={transcript.length === 0 || !!editingId}
          className="w-full py-4 rounded-2xl font-bold text-base text-primary-foreground shadow-lg transition-all active:scale-[0.98] disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
          whileTap={{ scale: 0.97 }}
        >
          <span className="flex items-center justify-center gap-2">
            Generate Verdikt
            <ArrowRight className="w-5 h-5" />
          </span>
        </motion.button>
      </div>
    </div>
  );
};

export default TranscriptReviewScreen;
