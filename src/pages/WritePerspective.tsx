import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Lightbulb, Loader2, ArrowLeft } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import BottomNav from '@/components/BottomNav';
import VoiceInputButton from '@/components/VoiceInputButton';
import StoryReviewStep from '@/components/StoryReviewStep';
import PartnerInputStep from '@/components/PartnerInputStep';
import AvatarPicker from '@/components/AvatarPicker';
import LanguagePicker from '@/components/LanguagePicker';
import TopicPicker from '@/components/TopicPicker';
import {
  getCaseByToken, submitStory, getWritingSuggestion,
  subscribeToCaseChanges, reviewStory, getPartnerPerspectiveGuess,
  updateCaseAvatar, updateCaseTopic,
} from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

type Step = 'topic' | 'avatar' | 'write' | 'review' | 'partner';

const WritePerspective = () => {
  const { token, side } = useParams<{ token: string; side: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [caseData, setCaseData] = useState<any>(null);
  const [name, setName] = useState('');
  const [story, setStory] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [sugLoading, setSugLoading] = useState(false);
  const [avatar, setAvatar] = useState(0);
  const [topic, setTopic] = useState('');

  const [step, setStep] = useState<Step>('avatar');
  const [reviewData, setReviewData] = useState<any>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [partnerPerspective, setPartnerPerspective] = useState<string | null>(null);
  const [perspectiveLoading, setPerspectiveLoading] = useState(false);
  const [partnerName, setPartnerName] = useState('');

  const isA = side === 'a';
  const mode: 'quick' | 'real_talk' = (caseData as any)?.mode === 'quick' ? 'quick' : 'real_talk';
  const isQuick = mode === 'quick';
  const minChars = isQuick ? 1 : 80;

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);
      const existingStory = isA ? data.side_a_story : data.side_b_story;
      if (existingStory) {
        setStory(existingStory);
        setStep('partner');
      } else {
        // Determine starting step
        const caseMode = (data as any).mode;
        if (caseMode === 'quick' && !(data as any).topic) {
          setStep('topic');
        } else {
          setStep('avatar');
        }
      }
      setName(isA ? data.side_a_name || '' : data.side_b_name || '');
      setPartnerName(isA ? data.side_b_name || '' : data.side_a_name || '');
      setAvatar(isA ? (data.side_a_avatar || 0) : (data.side_b_avatar || 0));
      setTopic((data as any)?.topic || '');
      setLoading(false);
    }).catch(() => {
      toast({ title: 'Case not found', variant: 'destructive' });
      navigate('/');
    });
  }, [token]);

  useEffect(() => {
    if (!caseData?.id) return;
    const channel = subscribeToCaseChanges(caseData.id, (payload: any) => {
      const updated = payload.new;
      setCaseData(updated);
      if (updated.status === 'judged') {
        navigate(`/case/${token}/result`);
      }
    });
    return () => { channel.unsubscribe(); };
  }, [caseData?.id]);

  const shareLink = `${window.location.origin}/case/${token}/side/b`;

  const handleTopicSelect = async (selectedTopic: string) => {
    setTopic(selectedTopic);
    if (caseData) {
      try { await updateCaseTopic(caseData.id, selectedTopic); } catch { /* non-critical */ }
    }
    setStep('avatar');
  };

  const handleAvatarConfirm = async () => {
    if (caseData) {
      try {
        await updateCaseAvatar(caseData.id, side as 'a' | 'b', avatar);
      } catch { /* non-critical */ }
    }
    setStep('write');
  };

  const handleSubmit = async () => {
    if (!story.trim() || !caseData) return;
    if (story.trim().length < minChars) return;
    setSubmitting(true);
    try {
      const updated = await submitStory(caseData.id, side as 'a' | 'b', story, name);
      setCaseData(updated);

      if (updated.status === 'ready') {
        navigate(`/case/${token}/result`);
        return;
      }

      toast({ title: t('write.submitted') });

      // Skip review for quick mode or very short stories
      if (isQuick || story.trim().length < 20) {
        setStep('partner');
      } else {
        setStep('review');
        setReviewLoading(true);
        try {
          const review = await reviewStory(story, name);
          setReviewData(review);
        } catch {
          toast({ title: 'Could not generate review', variant: 'destructive' });
          setStep('partner');
        } finally {
          setReviewLoading(false);
        }
      }
    } catch {
      toast({ title: 'Error', description: 'Could not submit story', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestPerspective = async () => {
    setPerspectiveLoading(true);
    try {
      const data = await getPartnerPerspectiveGuess(story, name);
      setPartnerPerspective(data.perspective);
    } catch {
      toast({ title: 'Could not load perspective', variant: 'destructive' });
    } finally {
      setPerspectiveLoading(false);
    }
  };

  const handleSubmitPartnerStory = async (partnerStory: string) => {
    if (!partnerStory.trim() || !caseData) return;
    setSubmitting(true);
    try {
      const otherSide = isA ? 'b' : 'a';
      const partnerAvatarId = isA ? (caseData.side_b_avatar || 0) : (caseData.side_a_avatar || 0);
      try {
        await updateCaseAvatar(caseData.id, otherSide, partnerAvatarId);
      } catch { /* non-critical */ }
      const updated = await submitStory(caseData.id, otherSide, partnerStory, partnerName);
      setCaseData(updated);
      navigate(`/case/${token}/result`);
    } catch {
      toast({ title: 'Error', description: 'Could not submit partner story', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGetSuggestion = useCallback(async () => {
    if (!story.trim() || story.length < 20) return;
    setSugLoading(true);
    try {
      const data = await getWritingSuggestion(story);
      setSuggestion(data.suggestion);
    } catch { /* silently fail */ }
    finally { setSugLoading(false); }
  }, [story]);

  useEffect(() => {
    if (isQuick || step !== 'write' || story.length < 50) {
      setSuggestion('');
      return;
    }
    const timer = setTimeout(handleGetSuggestion, 3000);
    return () => clearTimeout(timer);
  }, [story, step, isQuick]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const allSteps: Step[] = isQuick
    ? ['topic', 'avatar', 'write', 'partner']
    : ['avatar', 'write', 'review', 'partner'];
  const stepLabels = isQuick
    ? ['Topic', 'Avatar', t('steps.write'), t('steps.partner')]
    : ['Avatar', t('steps.write'), t('steps.review'), t('steps.partner')];

  return (
    <div className="min-h-screen pb-20 bg-background">
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Language picker */}
        <div className="flex justify-end mb-2">
          <LanguagePicker />
        </div>

        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-4">
          {allSteps.map((s, i) => {
            const stepIndex = allSteps.indexOf(step);
            const isActive = i === stepIndex;
            const isDone = i < stepIndex;
            return (
              <div key={s} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={`h-1.5 w-full rounded-full transition-all duration-300 ${
                    isActive ? 'bg-primary' : isDone ? 'bg-primary/60' : 'bg-border'
                  }`}
                />
                <span className={`text-[10px] font-medium uppercase tracking-wide ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}>
                  {stepLabels[i]}
                </span>
              </div>
            );
          })}
        </div>

        {/* Header */}
        <motion.div
          className="flex items-center gap-3 mb-6"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button onClick={() => navigate('/')} className="p-2 rounded-xl bg-secondary border-2 border-border btn-3d">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">
              {step === 'topic' ? '🎮 Pick a topic' : step === 'avatar' ? t('avatar.pick') : step === 'write' ? (isQuick ? '⚡ Quick take' : t('write.title')) : step === 'review' ? t('review.title') : t('partner.title')}
            </h1>
            <p className="text-xs text-muted-foreground font-body">
              {step === 'topic' ? 'What are we settling?' : step === 'avatar' ? '🐱' : step === 'write' ? (isQuick && topic ? topic : t('write.subtitle')) : step === 'review' ? t('review.subtitle') : t('partner.subtitle')}
            </p>
          </div>
          <JudgeCat size="sm" />
        </motion.div>

        {/* Step: Topic (Quick Settle only) */}
        {step === 'topic' && (
          <TopicPicker onSelect={handleTopicSelect} />
        )}

        {/* Step: Avatar */}
        {step === 'avatar' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <AvatarPicker selected={avatar} onSelect={setAvatar} />
            <button
              onClick={handleAvatarConfirm}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base btn-3d"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
              }}
            >
              {t('write.title')} →
            </button>
          </motion.div>
        )}

        {/* Step: Write */}
        {step === 'write' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div>
              <label className="text-xs font-body font-bold text-muted-foreground mb-1 block">{t('write.name')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('write.name_placeholder')}
                className="w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-body font-bold text-muted-foreground">
                  {isQuick ? 'Your hot take' : t('write.story_label')}
                </label>
                <VoiceInputButton onTranscript={(text) => setStory((prev) => prev + (prev ? ' ' : '') + text)} />
              </div>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder={isQuick ? 'Keep it short and spicy...' : t('write.story_placeholder')}
                className={`w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-primary ${isQuick ? 'h-24' : 'h-40'}`}
              />
              <div className="flex justify-between items-center mt-1">
                <p className="text-xs text-muted-foreground font-body">{story.length} {t('write.chars')}</p>
                {!isQuick && story.trim().length > 0 && story.trim().length < minChars && (
                  <p className="text-xs text-destructive font-body">
                    {minChars - story.trim().length} more needed — the more detail, the fairer the verdict
                  </p>
                )}
              </div>
            </div>

            {suggestion && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-3 rounded-xl bg-accent/30 border-2 border-accent/50">
                <div className="flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-body font-bold mb-1">{t('write.tip')}</p>
                    <p className="text-xs font-body text-muted-foreground">{suggestion}</p>
                  </div>
                </div>
              </motion.div>
            )}
            {sugLoading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-body">
                <Loader2 className="w-3 h-3 animate-spin" />
                {t('write.thinking')}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={submitting || !story.trim() || story.trim().length < minChars}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base disabled:opacity-50 btn-3d"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
              }}
            >
              <Send className="w-5 h-5" />
              {submitting ? t('write.submitting') : t('write.submit')}
            </button>
          </motion.div>
        )}

        {/* Step: Review (Real Talk only) */}
        {step === 'review' && (
          reviewLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground font-body">Analyzing your story...</p>
            </div>
          ) : reviewData ? (
            <StoryReviewStep
              review={reviewData}
              partnerPerspective={partnerPerspective}
              loadingPerspective={perspectiveLoading}
              onRequestPerspective={handleRequestPerspective}
              onProceed={() => setStep('partner')}
            />
          ) : null
        )}

        {/* Step: Partner input */}
        {step === 'partner' && (
          <PartnerInputStep
            shareLink={shareLink}
            partnerName={partnerName}
            onPartnerNameChange={setPartnerName}
            onSubmitPartnerStory={handleSubmitPartnerStory}
            submitting={submitting}
            partnerAvatar={isA ? (caseData?.side_b_avatar || 0) : (caseData?.side_a_avatar || 0)}
            onPartnerAvatarChange={async (id) => {
              if (caseData) {
                const otherSide = isA ? 'b' : 'a';
                setCaseData({ ...caseData, [`side_${otherSide}_avatar`]: id });
                try { await updateCaseAvatar(caseData.id, otherSide, id); } catch { /* non-critical */ }
              }
            }}
            mode={mode}
          />
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default WritePerspective;
