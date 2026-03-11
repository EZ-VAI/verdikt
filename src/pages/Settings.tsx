import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, X, Crown, FlaskConical, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { safeGoBack } from '@/lib/navigation';
import BottomNav from '@/components/BottomNav';
import JudgeCat from '@/components/JudgeCat';
import JudgeAvatarPicker from '@/components/JudgeAvatarPicker';
import JudgeUnlockSheet from '@/components/JudgeUnlockSheet';
import { getReactionImages, upsertReactionImage, deleteReactionImage, uploadReactionFile } from '@/lib/reactions-api';
import { DEFAULT_REACTION_SLOTS } from '@/lib/defaultReactions';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { checkPremiumStatus, getPremiumTestOverride, setPremiumTestOverride } from '@/lib/premium';
import { JudgeAvatar } from '@/lib/judgeAvatars';
import LanguagePicker from '@/components/LanguagePicker';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

const DEFAULT_LABELS = ['cooked', 'serious', 'angry', 'happy'];

interface SlotState {
  image_url: string | null;
  label: string;
  loading: boolean;
}

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [isPremium, setIsPremium] = useState(() => getPremiumTestOverride() ?? false);
  const [lockedJudge, setLockedJudge] = useState<JudgeAvatar | null>(null);
  const { canInstall, isInstalled, triggerInstall } = useInstallPrompt();

  useEffect(() => {
    const override = getPremiumTestOverride();
    if (override !== null) {
      setIsPremium(override);
      return;
    }
    if (user) checkPremiumStatus(user.id).then(setIsPremium);
  }, [user]);

  const togglePremium = async () => {
    const newVal = !isPremium;
    setPremiumTestOverride(newVal);

    if (!user) {
      setIsPremium(newVal);
      toast({ title: newVal ? '🎉 Premium test mode activated!' : 'Premium test mode deactivated' });
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ is_premium: newVal, premium_until: newVal ? '2099-12-31' : null })
      .eq('id', user.id);

    if (!error) {
      setIsPremium(newVal);
      toast({ title: newVal ? '🎉 Premium activated!' : 'Premium deactivated' });
    }
  };
  const [slots, setSlots] = useState<SlotState[]>(
    DEFAULT_LABELS.map((l) => ({ image_url: null, label: l, loading: false }))
  );
  const fileRefs = useRef<(HTMLInputElement | null)[]>([null, null, null, null]);

  useEffect(() => {
    getReactionImages().then((images) => {
      setSlots((prev) =>
        prev.map((slot, i) => {
          const img = images.find((im) => im.slot_index === i);
          return img ? { ...slot, image_url: img.image_url, label: img.label } : slot;
        })
      );
    });
  }, []);

  const handleFileChange = async (index: number, file: File | null) => {
    if (!file) return;
    const valid = ['image/png', 'image/gif', 'image/jpeg', 'image/webp'];
    if (!valid.includes(file.type)) {
      toast({ title: 'Invalid file type', variant: 'destructive' });
      return;
    }
    setSlots((prev) => prev.map((s, i) => i === index ? { ...s, loading: true } : s));
    try {
      const url = await uploadReactionFile(file, index);
      await upsertReactionImage(index, slots[index].label, url);
      setSlots((prev) => prev.map((s, i) => i === index ? { ...s, image_url: url, loading: false } : s));
      toast({ title: 'Reaction image uploaded' });
    } catch {
      toast({ title: 'Upload failed', variant: 'destructive' });
      setSlots((prev) => prev.map((s, i) => i === index ? { ...s, loading: false } : s));
    }
  };

  const handleLabelChange = async (index: number, label: string) => {
    setSlots((prev) => prev.map((s, i) => i === index ? { ...s, label } : s));
    if (slots[index].image_url) {
      try {
        await upsertReactionImage(index, label, slots[index].image_url!);
      } catch { /* ignore */ }
    }
  };

  const handleDelete = async (index: number) => {
    try {
      await deleteReactionImage(index);
      setSlots((prev) =>
        prev.map((s, i) =>
          i === index ? { image_url: null, label: DEFAULT_LABELS[i], loading: false } : s
        )
      );
      toast({ title: 'Reaction removed' });
    } catch {
      toast({ title: 'Failed to remove', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen pb-20 bg-background">
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div
          className="flex items-center gap-3 mb-6"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button
            onClick={() => safeGoBack(navigate)}
            className="p-2 rounded-xl bg-card border border-border"
            style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-extrabold text-foreground">{t('settings.title')}</h1>
            <p className="text-xs text-muted-foreground font-body">{t('settings.subtitle')}</p>
          </div>
          <LanguagePicker />
          <JudgeCat size="sm" />
        </motion.div>

        {/* Judge Persona Picker */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-display text-base font-extrabold text-foreground">Judge Persona</h2>
            <Crown className="w-4 h-4 text-accent" />
          </div>
          <p className="text-xs text-muted-foreground font-body mb-4">Pick who judges your case</p>
          <JudgeAvatarPicker
            isPremium={isPremium}
            onLockedTap={(judge) => setLockedJudge(judge)}
          />
          {!isPremium && (
            <button
              onClick={() => navigate('/premium')}
              className="mt-3 w-full text-center text-[11px] font-display font-bold text-primary hover:underline"
            >
              See all Premium features →
            </button>
          )}
        </motion.div>

        {/* Install App */}
        {!isInstalled && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mb-8"
          >
            <button
              onClick={triggerInstall}
              className="w-full flex items-center gap-3 p-4 rounded-2xl bg-card border border-border hover:bg-muted/50 transition-colors cursor-pointer"
              style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 pointer-events-none">
                <Download className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 text-left pointer-events-none">
                <p className="font-display text-sm font-extrabold text-foreground">Install Verdikt</p>
                <p className="text-[11px] text-muted-foreground font-body">Add to your home screen for the full experience</p>
              </div>
            </button>
          </motion.div>
        )}

        {/* Dev: Premium Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-8 p-4 rounded-2xl border-2 border-dashed border-accent/40 bg-accent/5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-accent" />
              <span className="text-xs font-display font-extrabold text-foreground">Test Mode: Premium</span>
            </div>
            <button
              onClick={togglePremium}
              className={`relative w-11 h-6 rounded-full transition-colors ${isPremium ? 'bg-primary' : 'bg-muted'}`}
            >
              <span className={`block w-5 h-5 rounded-full bg-background shadow-lg transition-transform ${isPremium ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 font-body">Toggle to test premium features without payment</p>
        </motion.div>

        {/* Customize Reactions */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="font-display text-base font-extrabold text-foreground mb-1">{t('settings.reactions')}</h2>
          <p className="text-xs text-muted-foreground font-body mb-4">{t('settings.reactions_desc')}</p>

          <div className="grid grid-cols-4 gap-3 mb-6">
            {slots.map((slot, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <button
                  onClick={() => fileRefs.current[i]?.click()}
                  className="relative w-full aspect-square rounded-2xl border border-dashed border-border flex flex-col items-center justify-center gap-1 bg-card hover:bg-muted/50 transition-colors overflow-hidden"
                >
                  {slot.loading ? (
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  ) : slot.image_url ? (
                    <>
                      <img
                        src={slot.image_url}
                        alt={slot.label}
                        className="absolute inset-0 w-full h-full object-cover rounded-2xl"
                      />
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(i); }}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center z-10"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5 text-muted-foreground" />
                      <span className="text-[9px] text-muted-foreground font-body font-bold uppercase">add</span>
                    </>
                  )}
                </button>
                <input
                  ref={(el) => { fileRefs.current[i] = el; }}
                  type="file"
                  accept=".png,.gif,.jpg,.jpeg,.webp"
                  className="hidden"
                  onChange={(e) => handleFileChange(i, e.target.files?.[0] || null)}
                />
                <input
                  type="text"
                  value={slot.label}
                  onChange={(e) => handleLabelChange(i, e.target.value)}
                  placeholder={DEFAULT_LABELS[i]}
                  className="w-full text-center text-[10px] font-display font-extrabold uppercase bg-transparent border-b border-border focus:border-primary outline-none py-1 text-foreground placeholder:text-muted-foreground"
                  maxLength={12}
                />
              </div>
            ))}
          </div>

          {/* Live preview */}
          <div
            className="p-4 rounded-2xl bg-card"
            style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}
          >
            <p className="text-xs font-display font-extrabold mb-3 text-muted-foreground">{t('settings.preview')}</p>
            <div className="flex items-center justify-around">
              {slots.map((slot, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <div
                    className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center bg-card border-2 border-border"
                  >
                    {slot.image_url ? (
                      <img src={slot.image_url} alt={slot.label} className="w-full h-full object-cover" />
                    ) : (
                      <img src={DEFAULT_REACTION_SLOTS[i]?.src} alt={slot.label} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <span className="text-[10px] font-display font-extrabold uppercase text-muted-foreground">
                    {slot.label || '?'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      <JudgeUnlockSheet
        open={!!lockedJudge}
        onClose={() => setLockedJudge(null)}
        judge={lockedJudge}
      />
      <BottomNav />
    </div>
  );
};

export default Settings;
