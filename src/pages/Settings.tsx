import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Mail, LogOut, Crown, Globe, Gavel, Smile, Download, FlaskConical, Info, HelpCircle, MessageSquare, Bug, FileText, Shield, ExternalLink, Plus, X, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { safeGoBack } from '@/lib/navigation';
import BottomNav from '@/components/BottomNav';
import JudgeCat from '@/components/JudgeCat';
import JudgeAvatarPicker from '@/components/JudgeAvatarPicker';
import JudgeUnlockSheet from '@/components/JudgeUnlockSheet';
import SettingsSection from '@/components/settings/SettingsSection';
import SettingsRow from '@/components/settings/SettingsRow';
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
import { shouldHideInstallButton } from '@/lib/platform';
import { useAdminCheck } from '@/hooks/useAdminCheck';
import { LANGUAGES } from '@/lib/i18n';

const DEFAULT_LABELS = ['cooked', 'serious', 'angry', 'happy'];
const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';

interface SlotState {
  image_url: string | null;
  label: string;
  loading: boolean;
}

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, lang } = useLanguage();
  const { user, signOut } = useAuth();
  const [isPremium, setIsPremium] = useState(false);
  const [lockedJudge, setLockedJudge] = useState<JudgeAvatar | null>(null);
  const { isInstalled, triggerInstall } = useInstallPrompt();
  const [showJudgePicker, setShowJudgePicker] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const { isAdmin } = useAdminCheck();

  useEffect(() => {
    if (!user) {
      setIsPremium(false);
      return;
    }
    const override = getPremiumTestOverride();
    if (override !== null) {
      setIsPremium(override);
      return;
    }
    checkPremiumStatus(user.id).then(setIsPremium);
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

  // Reactions state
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

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
    toast({ title: 'Signed out' });
  };

  const currentLang = LANGUAGES.find(l => l.code === lang);
  const userEmail = user?.email ?? 'Guest';
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Guest';
  const signInMethod = user?.app_metadata?.provider === 'google' ? 'Google'
    : user?.app_metadata?.provider === 'apple' ? 'Apple'
    : user ? 'Email' : '—';

  return (
    <div className="min-h-screen pb-20 bg-background" style={{ paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }}>
      <div className="max-w-md mx-auto px-4 pb-8 safe-area-top" style={{ paddingTop: 'calc(1.5rem + env(safe-area-inset-top, 0px))' }}>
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
          <JudgeCat size="sm" />
        </motion.div>

        {/* Section 1: Profile */}
        <SettingsSection title="Profile" delay={0.05}>
          <SettingsRow icon={<User className="w-4 h-4" />} label="Display Name" value={displayName} />
          <SettingsRow icon={<Mail className="w-4 h-4" />} label="Email" value={userEmail} />
          <SettingsRow icon={<Shield className="w-4 h-4" />} label="Sign-in Method" value={signInMethod} />
          <SettingsRow
            icon={<Crown className="w-4 h-4" />}
            label="Plan"
            value={isPremium ? 'Premium' : 'Free'}
            onClick={() => navigate('/premium')}
            chevron
          />
          {user ? (
            <SettingsRow icon={<LogOut className="w-4 h-4" />} label="Log Out" onClick={handleSignOut} danger />
          ) : (
            <SettingsRow icon={<LogOut className="w-4 h-4" />} label="Sign In" onClick={() => navigate('/auth')} chevron />
          )}
        </SettingsSection>

        {/* Section 2: Preferences */}
        <SettingsSection title="Preferences" delay={0.1}>
          <SettingsRow icon={<Globe className="w-4 h-4" />} label="Language">
            <LanguagePicker />
          </SettingsRow>
          <SettingsRow
            icon={<Gavel className="w-4 h-4" />}
            label="Judge Persona"
            onClick={() => setShowJudgePicker(!showJudgePicker)}
            chevron={!showJudgePicker}
          />
          {showJudgePicker && (
            <div className="px-4 py-4 bg-muted/30">
              <JudgeAvatarPicker
                isPremium={true}
                onLockedTap={() => {}}
              />
            </div>
          )}
          <SettingsRow
            icon={<Smile className="w-4 h-4" />}
            label="Customize Reactions"
            onClick={() => setShowReactions(!showReactions)}
            chevron={!showReactions}
          />
          {showReactions && (
            <div className="px-4 py-4 bg-muted/30">
              <div className="grid grid-cols-4 gap-3 mb-4">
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
                          <img src={slot.image_url} alt={slot.label} className="absolute inset-0 w-full h-full object-cover rounded-2xl" />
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
              {/* Preview */}
              <div className="p-3 rounded-xl bg-card border border-border">
                <p className="text-[10px] font-display font-extrabold mb-2 text-muted-foreground">{t('settings.preview')}</p>
                <div className="flex items-center justify-around">
                  {slots.map((slot, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center bg-card border-2 border-border">
                        {slot.image_url ? (
                          <img src={slot.image_url} alt={slot.label} className="w-full h-full object-cover" />
                        ) : (
                          <img src={DEFAULT_REACTION_SLOTS[i]?.src} alt={slot.label} className="w-full h-full object-cover" />
                        )}
                      </div>
                      <span className="text-[9px] font-display font-extrabold uppercase text-muted-foreground">
                        {slot.label || '?'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </SettingsSection>

        {/* Section 3: App */}
        <SettingsSection title="App" delay={0.15}>
          {!isInstalled && !shouldHideInstallButton() && (
            <SettingsRow
              icon={<Download className="w-4 h-4" />}
              label="Install Verdikt"
              value="Add to home screen"
              onClick={triggerInstall}
              chevron
            />
          )}
          <SettingsRow
            icon={<Crown className="w-4 h-4" />}
            label="Premium"
            value={isPremium ? 'Active' : 'Upgrade'}
            onClick={() => navigate('/premium')}
            chevron
          />
          <SettingsRow icon={<FlaskConical className="w-4 h-4" />} label="Test Mode: Premium">
            <button
              onClick={togglePremium}
              className={`relative w-11 h-6 rounded-full transition-colors ${isPremium ? 'bg-primary' : 'bg-muted'}`}
            >
              <span className={`block w-5 h-5 rounded-full bg-background shadow-lg transition-transform ${isPremium ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </button>
          </SettingsRow>
          <SettingsRow icon={<Info className="w-4 h-4" />} label="App Version" value={APP_VERSION} />
          {isAdmin && (
            <SettingsRow
              icon={<Shield className="w-4 h-4" />}
              label="Admin Dashboard"
              value="Manage app"
              onClick={() => navigate('/admin')}
              chevron
            />
          )}
        </SettingsSection>

        {/* Section 4: Help & Contact */}
        <SettingsSection title="Help & Contact" delay={0.2}>
          <SettingsRow
            icon={<MessageSquare className="w-4 h-4" />}
            label="Contact Support"
            onClick={() => window.open('mailto:support@getverdikt.app')}
            chevron
          />
          <SettingsRow
            icon={<Bug className="w-4 h-4" />}
            label="Report a Bug"
            onClick={() => window.open('mailto:support@getverdikt.app?subject=Bug%20Report')}
            chevron
          />
          <SettingsRow
            icon={<HelpCircle className="w-4 h-4" />}
            label="Send Feedback"
            onClick={() => window.open('mailto:support@getverdikt.app?subject=Feedback')}
            chevron
          />
          <SettingsRow
            icon={<ExternalLink className="w-4 h-4" />}
            label="Visit getverdikt.app"
            onClick={() => window.open('https://getverdikt.app', '_blank')}
            chevron
          />
          <SettingsRow
            icon={<Shield className="w-4 h-4" />}
            label="Privacy Policy"
            onClick={() => navigate('/privacy')}
            chevron
          />
          <SettingsRow
            icon={<FileText className="w-4 h-4" />}
            label="Terms of Service"
            onClick={() => navigate('/terms')}
            chevron
          />
        </SettingsSection>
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
