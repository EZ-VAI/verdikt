import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit3, Check, X, Trash2, ArrowLeft, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getCaseByToken, requestJudgment, subscribeToCaseChanges } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import JudgeCat from '@/components/JudgeCat';
import BottomNav from '@/components/BottomNav';
import { safeGoBack } from '@/lib/navigation';

const MutualReview = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, lang } = useLanguage();

  const [caseData, setCaseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingField, setEditingField] = useState<'a' | 'b' | null>(null);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);
  const editRef = useRef<HTMLTextAreaElement>(null);

  // Determine which side this viewer is
  const viewerSide = (() => {
    const stored = localStorage.getItem(`verdikt-side-${token}`);
    if (stored === 'a' || stored === 'b') return stored;
    return 'a'; // fallback
  })();

  const isA = viewerSide === 'a';

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);
      setLoading(false);
      // If already judged, go to result
      if (data.status === 'judged') {
        navigate(`/case/${token}/result`);
      }
    }).catch(() => {
      toast({ title: 'Case not found', variant: 'destructive' });
      navigate('/');
    });
  }, [token]);

  // Realtime sync — use ref to avoid stale closures
  const navigateRef = useRef(navigate);
  const tokenRef = useRef(token);
  navigateRef.current = navigate;
  tokenRef.current = token;
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    if (!caseData?.id) return;
    const channel = subscribeToCaseChanges(caseData.id, (payload: any) => {
      const updated = payload.new;
      setCaseData(updated);
      // If status moved to deliberating/judging/judged, navigate to result
      if (updated.status === 'deliberating' || updated.status === 'judging' || updated.status === 'judged') {
        navigateRef.current(`/case/${tokenRef.current}/result`);
      }
      // If both sides are now ready (passive device sees partner confirm), trigger verdict
      if (updated.side_a_ready && updated.side_b_ready && updated.status === 'ready') {
        // Small delay to let the active device claim first
        setTimeout(() => {
          supabase
            .from('cases')
            .update({ status: 'deliberating' } as any)
            .eq('id', caseData.id)
            .eq('status', 'ready')
            .select('id')
            .then(({ data: claimed }) => {
              if (claimed && claimed.length > 0) {
                const savedJudgeId = localStorage.getItem('paw-judge-avatar') || 'default';
                requestJudgment(caseData.id, savedJudgeId, langRef.current).catch(() => {});
              }
            });
          navigateRef.current(`/case/${tokenRef.current}/result`);
        }, 500);
      }
    });
    return () => { channel.unsubscribe(); };
  }, [caseData?.id]);

  // Focus textarea when editing
  useEffect(() => {
    if (editingField && editRef.current) {
      editRef.current.focus();
      editRef.current.setSelectionRange(editRef.current.value.length, editRef.current.value.length);
    }
  }, [editingField]);

  const myReady = isA ? caseData?.side_a_ready : caseData?.side_b_ready;
  const theirReady = isA ? caseData?.side_b_ready : caseData?.side_a_ready;

  const startEdit = (side: 'a' | 'b') => {
    if (side !== viewerSide) return; // can only edit own
    const text = side === 'a' ? caseData?.side_a_story : caseData?.side_b_story;
    setEditingField(side);
    setEditText(text || '');
  };

  const saveEdit = async () => {
    if (!editingField || !editText.trim() || !caseData?.id) return;
    setSaving(true);
    const field = editingField === 'a' ? 'side_a_story' : 'side_b_story';
    const { error } = await supabase
      .from('cases')
      .update({ [field]: editText.trim() } as any)
      .eq('id', caseData.id);
    if (!error) {
      setCaseData((prev: any) => ({ ...prev, [field]: editText.trim() }));
      toast({ title: '✅ Updated' });
    }
    setSaving(false);
    setEditingField(null);
    setEditText('');
  };

  const cancelEdit = () => {
    setEditingField(null);
    setEditText('');
  };

  const triggerVerdict = async () => {
    if (!caseData?.id) return;
    // Atomic claim: only one device transitions ready → deliberating
    const { data: claimed } = await supabase
      .from('cases')
      .update({ status: 'deliberating' } as any)
      .eq('id', caseData.id)
      .eq('status', 'ready')
      .select('id');

    if (claimed && claimed.length > 0) {
      const savedJudgeId = localStorage.getItem('paw-judge-avatar') || 'default';
      requestJudgment(caseData.id, savedJudgeId, lang).catch(() => {
        toast({ title: 'Could not start verdict', variant: 'destructive' });
      });
    }
    navigate(`/case/${token}/result`);
  };

  const handleReady = async () => {
    if (!caseData?.id) return;
    const field = isA ? 'side_a_ready' : 'side_b_ready';
    await supabase
      .from('cases')
      .update({ [field]: true } as any)
      .eq('id', caseData.id);
    setCaseData((prev: any) => ({ ...prev, [field]: true }));

    // If the other side is already ready, both are now ready — trigger verdict immediately
    const otherReady = isA ? caseData?.side_b_ready : caseData?.side_a_ready;
    if (otherReady) {
      triggerVerdict();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const nameA = caseData?.side_a_name || 'Partner A';
  const nameB = caseData?.side_b_name || 'Partner B';
  const storyA = caseData?.side_a_story || '';
  const storyB = caseData?.side_b_story || '';

  const renderStoryBubble = (side: 'a' | 'b') => {
    const name = side === 'a' ? nameA : nameB;
    const story = side === 'a' ? storyA : storyB;
    const isMine = side === viewerSide;
    const isEditing = editingField === side;
    const colors = side === 'a'
      ? { bg: 'hsl(350 80% 95%)', accent: 'hsl(350 100% 65%)' }
      : { bg: 'hsl(258 60% 95%)', accent: 'hsl(258 65% 71%)' };

    return (
      <motion.div
        key={side}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: side === 'a' ? 0.1 : 0.2 }}
        className="space-y-2"
      >
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ background: colors.accent }} />
          <span className="text-xs font-bold" style={{ color: colors.accent }}>
            {name} {isMine ? '(you)' : ''}
          </span>
          {isMine && !isEditing && (
            <button
              onClick={() => startEdit(side)}
              className="ml-auto text-xs text-muted-foreground/60 flex items-center gap-1 hover:text-primary transition-colors"
            >
              <Edit3 className="w-3 h-3" /> Edit
            </button>
          )}
        </div>

        <div
          className={`rounded-2xl px-4 py-3 transition-all ${
            isEditing ? 'ring-2 ring-primary/50' : isMine ? 'cursor-pointer hover:brightness-95' : ''
          }`}
          style={{ background: colors.bg }}
          onClick={() => isMine && !isEditing && startEdit(side)}
        >
          {isEditing ? (
            <>
              <textarea
                ref={editRef}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveEdit(); }
                  if (e.key === 'Escape') cancelEdit();
                }}
                className="w-full text-sm text-foreground/80 leading-relaxed bg-transparent border-none outline-none resize-none font-body min-h-[80px]"
                rows={Math.max(3, Math.ceil(editText.length / 40))}
              />
              <div className="flex items-center gap-2 mt-2 justify-end">
                <button
                  onClick={saveEdit}
                  disabled={saving}
                  className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center gap-1"
                >
                  <Check className="w-3 h-3" /> Save
                </button>
                <button
                  onClick={cancelEdit}
                  className="px-3 py-1.5 rounded-full bg-destructive/10 text-destructive text-xs font-bold flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> Cancel
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">{story}</p>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen pb-20 bg-background">
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div
          className="flex items-center gap-3 mb-6"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button
            onClick={() => safeGoBack(navigate)}
            className="p-2 rounded-xl bg-secondary border-2 border-border btn-3d"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">Review Together</h1>
            <p className="text-xs text-muted-foreground font-body">
              Both sides are in — review before the verdict
            </p>
          </div>
          <JudgeCat size="sm" />
        </motion.div>

        {/* Topic */}
        {caseData?.topic && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 text-center"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-accent/30 text-xs font-bold text-primary">
              {caseData.topic}
            </span>
          </motion.div>
        )}

        {/* Stories */}
        <div className="space-y-5 mb-8">
          {renderStoryBubble('a')}
          {renderStoryBubble('b')}
        </div>

        {/* Ready buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <p className="text-center text-xs text-muted-foreground font-body">
            Both of you must confirm you're done reviewing
          </p>

          <div className="flex gap-3">
            {/* Button A */}
            <motion.button
              onClick={() => viewerSide === 'a' && !myReady && handleReady()}
              disabled={viewerSide !== 'a' || myReady}
              className={`flex-1 py-4 rounded-2xl font-bold text-sm transition-all relative overflow-hidden ${
                (isA ? myReady : theirReady)
                  ? 'text-primary-foreground shadow-lg'
                  : 'bg-secondary/60 text-muted-foreground border-2 border-border'
              }`}
              style={(isA ? myReady : theirReady) ? {
                background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))',
              } : undefined}
              whileTap={viewerSide === 'a' && !myReady ? { scale: 0.97 } : undefined}
            >
              <span className="flex items-center justify-center gap-2">
                {(isA ? myReady : theirReady) && <Check className="w-4 h-4" />}
                {nameA}
              </span>
              {(isA ? myReady : theirReady) && (
                <motion.div
                  className="absolute inset-0 bg-white/10"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.3, 0] }}
                  transition={{ duration: 1, repeat: Infinity, repeatDelay: 2 }}
                />
              )}
            </motion.button>

            {/* Button B */}
            <motion.button
              onClick={() => viewerSide === 'b' && !myReady && handleReady()}
              disabled={viewerSide !== 'b' || myReady}
              className={`flex-1 py-4 rounded-2xl font-bold text-sm transition-all relative overflow-hidden ${
                (isA ? theirReady : myReady)
                  ? 'text-primary-foreground shadow-lg'
                  : 'bg-secondary/60 text-muted-foreground border-2 border-border'
              }`}
              style={(isA ? theirReady : myReady) ? {
                background: 'linear-gradient(135deg, hsl(258 65% 71%), hsl(258 50% 55%))',
              } : undefined}
              whileTap={viewerSide === 'b' && !myReady ? { scale: 0.97 } : undefined}
            >
              <span className="flex items-center justify-center gap-2">
                {(isA ? theirReady : myReady) && <Check className="w-4 h-4" />}
                {nameB}
              </span>
              {(isA ? theirReady : myReady) && (
                <motion.div
                  className="absolute inset-0 bg-white/10"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.3, 0] }}
                  transition={{ duration: 1, repeat: Infinity, repeatDelay: 2 }}
                />
              )}
            </motion.button>
          </div>

          {/* Status text & See Verdict */}
          <AnimatePresence mode="wait">
             {myReady && theirReady && (
              <motion.p
                key="both-ready"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center text-xs text-primary font-bold font-body flex items-center justify-center gap-2"
              >
                <Loader2 className="w-3 h-3 animate-spin" />
                Heading to verdict...
              </motion.p>
            )}
            {myReady && !theirReady && (
              <motion.p
                key="waiting"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center text-xs text-muted-foreground font-body"
              >
                ⏳ Waiting for {isA ? nameB : nameA} to finish reviewing...
              </motion.p>
            )}
            {!myReady && theirReady && (
              <motion.p
                key="partner-ready"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center text-xs text-primary font-bold font-body"
              >
                ✅ {isA ? nameB : nameA} is ready! Tap your button when you're done.
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
      <BottomNav />
    </div>
  );
};

export default MutualReview;
