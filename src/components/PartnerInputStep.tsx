import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Share2, Loader2, CheckCircle2, ArrowRight, Copy, Check, Clock, Link2, RefreshCw } from 'lucide-react';
import InviteShareCard from '@/components/InviteShareCard';
import VoiceInputButton from '@/components/VoiceInputButton';

import AvatarPicker from '@/components/AvatarPicker';
import WaitingRoomGame from '@/components/WaitingRoomGame';
import { reviewStory } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface ReviewData {
  summary: string;
  pain_points: string[];
  emotional_undertones: string[];
}

interface PartnerInputStepProps {
  shareLink: string;
  partnerName: string;
  onPartnerNameChange: (name: string) => void;
  onSubmitPartnerStory: (story: string) => void;
  submitting: boolean;
  partnerAvatar: number;
  onPartnerAvatarChange: (id: number) => void;
  mode?: 'quick' | 'real_talk';
  shareText?: string;
  inviteSummary?: string;
  onRefreshCheck?: () => Promise<void>;
}

const WAITING_TIPS = [
  "💡 Did you know? Most couples argue about the same 5 topics over and over.",
  "🐱 The judge cat is stretching and preparing for your case...",
  "💬 Tip: The more detail you gave, the better the verdict!",
  "⚖️ Fun fact: 68% of relationship conflicts are perpetual and never fully resolved.",
  "🎯 Remember: It's not about winning — it's about understanding.",
  "🐱 Judge Mubabawu has reviewed over 10,000 cases... in cat years.",
  "💝 Couples who argue constructively are 31% more likely to stay together.",
  "✨ Your partner's perspective might surprise you!",
];

const PartnerInputStep = ({
  shareLink,
  partnerName,
  onPartnerNameChange,
  onSubmitPartnerStory,
  submitting,
  partnerAvatar,
  onPartnerAvatarChange,
  mode = 'real_talk',
  shareText,
  inviteSummary,
  onRefreshCheck,
}: PartnerInputStepProps) => {
  const [refreshing, setRefreshing] = useState(false);
  const [currentMode, setCurrentMode] = useState<'choose' | 'share' | 'waiting' | 'avatar' | 'type' | 'review'>('choose');
  const [partnerStory, setPartnerStory] = useState('');
  const [interimVoice, setInterimVoice] = useState('');
  const [voiceListening, setVoiceListening] = useState(false);
  const partnerTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [inviteCardOpen, setInviteCardOpen] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const isQuick = mode === 'quick';
  const minChars = isQuick ? 1 : 80;

  const resolvedShareText = (shareText || (isQuick ? t('partner.share_text_quick') : t('partner.share_text'))).replace('{link}', shareLink);

  useEffect(() => {
    if (currentMode !== 'waiting') return;
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % WAITING_TIPS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [currentMode]);

  const triggerNativeShare = useCallback(async () => {
    if (!navigator.share) {
      setCurrentMode('share');
      return false;
    }

    try {
      await navigator.share({
        title: t('partner.invite_link_title'),
        text: resolvedShareText,
      });
      toast({ title: '✅ ' + (t('partner.card_sent') || 'Message sent successfully!') });
      setCurrentMode('waiting');
      return true;
    } catch {
      // User cancelled share — don't transition
      return false;
    }
  }, [shareLink, resolvedShareText, t]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({ title: '🔗 ' + (t('share.copied') || 'Copied') });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReviewStory = async () => {
    if (!partnerStory.trim()) return;
    if (partnerStory.trim().length < minChars) return;
    if (isQuick || partnerStory.trim().length < 20) {
      onSubmitPartnerStory(partnerStory);
      return;
    }
    setReviewLoading(true);
    setCurrentMode('review');
    try {
      const review = await reviewStory(partnerStory, partnerName);
      setReviewData(review);
    } catch {
      toast({ title: t('error.review_failed'), variant: 'destructive' });
      setCurrentMode('type');
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <InviteShareCard
        open={inviteCardOpen}
        onClose={() => {
          setInviteCardOpen(false);
          // After sharing card, show success toast and go to waiting
          toast({ title: '✅ ' + (t('partner.card_sent') || 'Message sent successfully!') });
          setCurrentMode('waiting');
        }}
        shareLink={shareLink}
        shareText={resolvedShareText}
        shareSummary={inviteSummary}
      />

      <div className="text-center">
        <h2 className="font-display text-lg font-bold">{t('partner.now')}</h2>
        <p className="mt-1 font-body text-xs text-muted-foreground">
          {currentMode === 'review' ? t('partner.reviewed') : currentMode === 'waiting' ? t('partner.waiting_desc') : t('partner.how')}
        </p>
      </div>

      {currentMode === 'choose' && (
        <div className="space-y-3">
          <button
            onClick={() => setInviteCardOpen(true)}
            className="w-full rounded-[28px] border border-primary/15 bg-card p-4 text-left shadow-sm transition-all hover:border-primary/30 hover:shadow-md"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary/70">
                  {t('partner.invite_card_label')}
                </p>
                <h3 className="text-base font-bold text-foreground">{t('partner.share_card_primary')}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t('partner.share_card_primary_desc')}</p>
              </div>
              <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                <Share2 className="h-5 w-5" />
              </div>
            </div>
            <div
              className="btn-3d flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-primary-foreground"
              style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
            >
              <Share2 className="h-4 w-4" />
              {t('partner.invite_card_cta')}
            </div>
          </button>

          <button
            onClick={() => setCurrentMode('share')}
            className="w-full rounded-[28px] border border-border bg-secondary/60 p-4 text-left transition-colors hover:border-primary/25"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  {t('partner.invite_link_label')}
                </p>
                <h3 className="text-base font-bold text-foreground">{t('partner.share_link_secondary')}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t('partner.share_link_secondary_desc')}</p>
              </div>
              <div className="rounded-2xl bg-background p-3 text-muted-foreground shadow-sm">
                <Link2 className="h-5 w-5" />
              </div>
            </div>
          </button>

          <p className="px-4 text-center font-body text-xs text-muted-foreground">
            🔒 {t('briefing.privacy_note')}
          </p>

          <button
            onClick={() => setCurrentMode('avatar')}
            className="w-full flex items-center gap-3 rounded-2xl border-2 border-border bg-secondary p-4 text-left transition-colors hover:border-primary/50"
          >
            <Send className="h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-bold">{t('partner.type_it')}</p>
              <p className="text-xs text-muted-foreground">{t('partner.type_desc')}</p>
            </div>
          </button>
        </div>
      )}

      {currentMode === 'share' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="rounded-[28px] border border-border bg-card p-4 shadow-sm">
            <div className="mb-4">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {t('partner.invite_link_label')}
              </p>
              <h3 className="text-base font-bold text-foreground">{t('partner.invite_link_title')}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t('partner.invite_link_panel_desc')}</p>
            </div>

            <div className="mb-3 flex gap-2">
              <input
                readOnly
                value={shareLink}
                className="flex-1 rounded-2xl border border-border bg-muted px-4 py-3 text-xs font-body text-foreground focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className="rounded-2xl border border-border bg-background px-4 text-foreground transition-colors hover:bg-accent"
                aria-label={t('share.copy_link')}
              >
                {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <div className="space-y-2">
              {navigator.share && (
                <button
                  onClick={triggerNativeShare}
                  className="btn-3d flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-primary-foreground"
                  style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
                >
                  <Share2 className="h-4 w-4" />
                  {t('partner.share_link_cta')}
                </button>
              )}
              <button
                onClick={() => setCurrentMode('waiting')}
                className="w-full rounded-2xl border-2 border-border bg-secondary py-3 text-sm font-bold transition-colors hover:bg-accent"
              >
                {t('partner.link_sent')}
              </button>
            </div>
          </div>

          <button
            onClick={() => setCurrentMode('choose')}
            className="mx-auto block text-xs text-muted-foreground underline"
          >
            {t('partner.back')}
          </button>
        </motion.div>
      )}

      {currentMode === 'waiting' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          <div className="flex flex-col items-center py-6">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10"
            >
              <Clock className="h-10 w-10 text-primary" />
            </motion.div>
            <h3 className="font-display text-base font-bold text-foreground">
              {t('partner.waiting_title')}
            </h3>
            <p className="mt-1 max-w-[260px] text-center font-body text-xs text-muted-foreground">
              {t('partner.waiting_subtitle')}
            </p>
            {onRefreshCheck && (
              <button
                onClick={async () => {
                  setRefreshing(true);
                  try { await onRefreshCheck(); } catch { /* handled by parent */ }
                  setTimeout(() => setRefreshing(false), 800);
                }}
                disabled={refreshing}
                className="mt-4 w-full max-w-[280px] flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl border-2 border-primary/30 bg-primary/10 text-sm font-bold text-primary hover:bg-primary/20 active:scale-[0.97] transition-all"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Checking...' : '🔄 Check if partner submitted'}
              </button>
            )}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tipIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl border-2 border-border bg-secondary p-4 text-center"
            >
              <p className="text-sm font-body text-foreground">{WAITING_TIPS[tipIndex]}</p>
            </motion.div>
          </AnimatePresence>

          <div className="flex justify-center gap-1.5">
            {WAITING_TIPS.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${i === tipIndex ? 'bg-primary' : 'bg-border'}`}
              />
            ))}
          </div>

          <WaitingRoomGame />

          <div className="flex gap-2">
            <input
              readOnly
              value={shareLink}
              className="flex-1 rounded-xl border border-border bg-muted p-3 text-xs font-body truncate focus:outline-none"
            />
            <button
              onClick={handleCopy}
              className="rounded-xl bg-muted p-3 text-muted-foreground transition-colors hover:bg-accent"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setCurrentMode('share')}
              className="flex-1 rounded-2xl border-2 border-border bg-secondary py-3 text-sm font-bold transition-colors hover:bg-accent"
            >
              {t('partner.reshare')}
            </button>
            <button
              onClick={() => setCurrentMode('avatar')}
              className="flex-1 rounded-2xl border-2 border-border bg-secondary py-3 text-sm font-bold transition-colors hover:bg-accent"
            >
              {t('partner.type_instead')}
            </button>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="fixed bottom-24 left-0 right-0 z-40 flex justify-center px-4"
          >
            <button
              onClick={() => setCurrentMode('avatar')}
              className="btn-3d flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
                boxShadow: '0 8px 24px -4px hsl(var(--primary) / 0.4)',
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              {t('partner.done_sharing') || 'Done sharing — type their side'}
            </button>
          </motion.div>
        </motion.div>
      )}

      {currentMode === 'avatar' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="text-center">
            <h3 className="font-display text-base font-bold mb-1">{t('partner.pick_avatar')}</h3>
            <p className="text-xs text-muted-foreground font-body">{t('partner.pick_avatar_desc')}</p>
          </div>
          <AvatarPicker selected={partnerAvatar} onSelect={onPartnerAvatarChange} />
          <button
            onClick={() => setCurrentMode('type')}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base btn-3d"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
            }}
          >
            {t('partner.write_story')}
          </button>
          <button
            onClick={() => setCurrentMode('choose')}
            className="text-xs text-muted-foreground underline block mx-auto"
          >
            {t('partner.back')}
          </button>
        </motion.div>
      )}

      {currentMode === 'type' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div>
            <label className="text-xs font-body font-bold text-muted-foreground mb-1 block">{t('partner.name')}</label>
            <input
              type="text"
              value={partnerName}
              onChange={(e) => onPartnerNameChange(e.target.value)}
              placeholder={t('partner.name_placeholder')}
              className="w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-body font-bold text-muted-foreground">
                {isQuick ? t('partner.quick_label') : t('partner.story_label')}
              </label>
              <VoiceInputButton
                onTranscript={(text) => setPartnerStory((prev) => prev + (prev ? ' ' : '') + text)}
                onInterim={(text) => {
                  setInterimVoice(text);
                  requestAnimationFrame(() => {
                    if (partnerTextareaRef.current) {
                      partnerTextareaRef.current.scrollTop = partnerTextareaRef.current.scrollHeight;
                    }
                  });
                }}
                onListeningChange={setVoiceListening}
              />
            </div>
            <textarea
              ref={partnerTextareaRef}
              value={interimVoice ? partnerStory + (partnerStory ? ' ' : '') + interimVoice : partnerStory}
              onChange={(e) => {
                setPartnerStory(e.target.value);
                setInterimVoice('');
              }}
              placeholder={isQuick ? t('partner.quick_placeholder') : t('partner.story_placeholder')}
              className={`w-full p-3 rounded-xl bg-secondary border-2 text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-primary ${isQuick ? 'h-24' : 'h-36'} ${voiceListening ? 'border-destructive/60 animate-pulse' : 'border-border'}`}
            />
            {voiceListening && (
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                <span className="text-xs text-destructive font-body">Listening…</span>
              </div>
            )}
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-muted-foreground font-body">{partnerStory.length} {t('write.chars')}</p>
              {!isQuick && partnerStory.trim().length > 0 && partnerStory.trim().length < minChars && (
                <p className="text-xs text-destructive font-body">
                  {minChars - partnerStory.trim().length} {t('partner.more_needed')}
                </p>
              )}
            </div>
            <p className="text-xs font-body" style={{ color: '#999999', fontSize: '12px' }}>{t('write.helper')}</p>
          </div>

          <button
            onClick={handleReviewStory}
            disabled={!partnerStory.trim() || partnerStory.trim().length < minChars}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base disabled:opacity-50 btn-3d"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
            }}
          >
            <Send className="w-5 h-5" />
            {isQuick ? t('partner.quick_submit') : t('partner.review_submit')}
          </button>

          <button
            onClick={() => setCurrentMode('choose')}
            className="text-xs text-muted-foreground underline block mx-auto"
          >
            {t('partner.back')}
          </button>
        </motion.div>
      )}

      {currentMode === 'review' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          {reviewLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground font-body">{t('partner.analyzing')}</p>
            </div>
          ) : reviewData ? (
            <>
              <div className="p-4 rounded-2xl bg-secondary border-2 border-border space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <h3 className="font-display text-base font-bold">
                    {partnerName ? `${partnerName}${t('result.story_label')}` : t('partner.story_reviewed')}
                  </h3>
                </div>

                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">{t('review.summary')}</p>
                  <p className="text-sm font-body">{reviewData.summary}</p>
                </div>

                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">{t('review.pain_points')}</p>
                  <ul className="space-y-1.5">
                    {reviewData.pain_points.map((point, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm font-body">
                        <span className="text-destructive mt-0.5 shrink-0">•</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">{t('review.emotional')}</p>
                  <div className="flex flex-wrap gap-2">
                    {reviewData.emotional_undertones.map((emotion, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {emotion}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCurrentMode('type')}
                  className="flex-1 py-3.5 rounded-2xl bg-secondary border-2 border-border text-sm font-bold hover:bg-accent transition-colors"
                >
                  {t('partner.edit')}
                </button>
                <button
                  onClick={() => onSubmitPartnerStory(partnerStory)}
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl text-primary-foreground font-bold text-sm disabled:opacity-50 btn-3d"
                  style={{
                    background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
                  }}
                >
                  <ArrowRight className="w-4 h-4" />
                  {submitting ? t('write.submitting') : t('partner.get_judgment')}
                </button>
              </div>
            </>
          ) : null}
        </motion.div>
      )}
    </motion.div>
  );
};

export default PartnerInputStep;
