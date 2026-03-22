import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Lightbulb, Loader2, ArrowLeft, Heart } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import mubabawuClassic from '@/assets/mubabawu-classic.png';
import BottomNav from '@/components/BottomNav';
import VoiceInputButton from '@/components/VoiceInputButton';
import StoryReviewStep from '@/components/StoryReviewStep';
import PartnerInputStep from '@/components/PartnerInputStep';
import PartnerBriefing from '@/components/PartnerBriefing';
import AvatarPicker from '@/components/AvatarPicker';
import LanguagePicker from '@/components/LanguagePicker';
import TopicPicker from '@/components/TopicPicker';
import ContentSafetyScreen from '@/components/ContentSafetyScreen';
import SessionIntake from '@/components/SessionIntake';
import ShortInputWarning from '@/components/ShortInputWarning';

import CatPartnerJoinedToast from '@/components/CatPartnerJoinedToast';
import OpenInAppBanner from '@/components/OpenInAppBanner';
import { detectUnsafeContent } from '@/lib/contentSafety';
import {
  getCaseByToken, submitStory, getWritingSuggestion,
  subscribeToCaseChanges, reviewStory, reviewStoryWithSummary, getPartnerPerspectiveGuess,
  updateCaseAvatar, updateCaseTopic, updateCaseTrueIntent,
  updateCaseInviteSummary,
} from '@/lib/api';
import { subscribeToPush, sendPushNotification } from '@/lib/pushNotifications';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { safeGoBack } from '@/lib/navigation';

type Step = 'intake' | 'briefing' | 'topic' | 'avatar' | 'write' | 'intent' | 'review' | 'partner';

const WritePerspective = () => {
  const { token, side } = useParams<{ token: string; side: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { user } = useAuth();

  const [caseData, setCaseData] = useState<any>(null);
  const [name, setName] = useState('');
  const [story, setStory] = useState('');
  const [interimVoice, setInterimVoice] = useState('');
  const [voiceListening, setVoiceListening] = useState(false);
  const storyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [sugLoading, setSugLoading] = useState(false);
  const [avatar, setAvatar] = useState(0);
  const [topic, setTopic] = useState('');
  const [trueIntent, setTrueIntent] = useState('');

  const [step, setStep] = useState<Step>('avatar');
  const [reviewData, setReviewData] = useState<any>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [partnerPerspective, setPartnerPerspective] = useState<string | null>(null);
  const [perspectiveLoading, setPerspectiveLoading] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [inviteSummary, setInviteSummary] = useState('');
  const [showSafetyScreen, setShowSafetyScreen] = useState(false);
  const [showShortWarning, setShowShortWarning] = useState(false);
  const [showPartnerJoinedToast, setShowPartnerJoinedToast] = useState(false);

  const isA = side === 'a';
  const mode: 'quick' | 'real_talk' = (caseData as any)?.mode === 'quick' ? 'quick' : 'real_talk';
  const isQuick = mode === 'quick';
  const minChars = isQuick ? 1 : 80;

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);

      // Edge case: verdict already exists — skip to result
      if (data.status === 'judged') {
        navigate(`/case/${token}/result`);
        return;
      }

      const existingStory = isA ? data.side_a_story : data.side_b_story;
      if (existingStory) {
        if (!isA) {
          // Partner B already submitted — show waiting state or go to result
          if (data.status === 'ready') {
            navigate(`/case/${token}/result`);
            return;
          }
        }
        setStory(existingStory);
        setStep('partner');
      } else if (!isA) {
        // Partner B hasn't submitted yet — show briefing first
        setStep('briefing');
      } else {
        // Side A — show intake first
        setStep('intake');
      }
      setName(isA ? data.side_a_name || '' : data.side_b_name || '');
      setPartnerName(isA ? data.side_b_name || '' : data.side_a_name || '');
      setAvatar(isA ? (data.side_a_avatar || 0) : (data.side_b_avatar || 0));
      setTopic((data as any)?.topic || '');
      setInviteSummary((data as any)?.invite_summary || '');
      setLoading(false);
      // Store which side this user is viewing for dramatic reveal logic
      if (side) localStorage.setItem(`verdikt-side-${token}`, side);
    }).catch(() => {
      toast({ title: t('error.case_not_found'), variant: 'destructive' });
      navigate('/');
    });
  }, [token]);

  const [verdictReady, setVerdictReady] = useState(false);
  const [partnerSubmitted, setPartnerSubmitted] = useState(false);

   useEffect(() => {
    if (!caseData?.id) return;
    const channel = subscribeToCaseChanges(caseData.id, (payload: any) => {
      const updated = payload.new;
      setCaseData(updated);
      if (updated.status === 'judged') {
        setVerdictReady(true);
        setPartnerSubmitted(false);
      } else if (updated.status === 'ready') {
        // Both sides submitted — auto-navigate to mutual review
        navigate(`/case/${token}/review`);
        return;
      }
      // Detect partner B joining (side_b_story just appeared)
      const prev = caseData;
      if (!prev?.side_b_story && updated.side_b_story && isA) {
        setShowPartnerJoinedToast(true);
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

    if (detectUnsafeContent(story)) {
      setShowSafetyScreen(true);
      return;
    }

    // Short input warning for stories under 20 chars
    if (story.trim().length < 20 && !showShortWarning) {
      setShowShortWarning(true);
      return;
    }
    setShowShortWarning(false);

    // For Real Talk mode, show the "what I really want" step first
    if (!isQuick && step === 'write') {
      setStep('intent');
      return;
    }

    await doSubmit();
  };

  const doSubmit = async () => {
    if (!caseData) return;
    setSubmitting(true);
    try {
      // Save true intent if provided
      if (trueIntent.trim() && caseData) {
        try { await updateCaseTrueIntent(caseData.id, trueIntent.trim()); } catch { /* non-critical */ }
      }

      const updated = await submitStory(caseData.id, side as 'a' | 'b', story, name);
      setCaseData(updated);

      if (updated.status === 'ready') {
        // Both sides submitted — go to mutual review
        if (!isA && caseData?.id) {
          sendPushNotification(caseData.id, 'Verdikt 🐱⚖️', 'Your partner submitted their side! Time to review together.').catch(() => {});
        }
        navigate(`/case/${token}/review`);
        return;
      }

      toast({ title: t('write.submitted') });

      // Subscribe Partner A to push notifications
      if (isA && caseData?.id) {
        subscribeToPush(caseData.id, 'a').catch(() => { /* non-critical */ });
      }

      if (isQuick || story.trim().length < 20) {
        setStep('partner');

        // Generate invite summary in background for Side A (cheap flash-lite call)
        if (isA && story.trim().length >= 20) {
          reviewStoryWithSummary(story, name, topic || caseData?.topic || undefined, trueIntent.trim() || undefined).then(async (data) => {
            if (data.invite_summary) {
              setInviteSummary(data.invite_summary);
              try { await updateCaseInviteSummary(caseData.id, data.invite_summary); } catch { /* non-critical */ }
            }
          }).catch(() => { /* non-critical */ });
        }
      } else {
        setStep('review');
        setReviewLoading(true);
        try {
          // Side A: combined review + invite_summary in ONE AI call
          if (isA) {
            const review = await reviewStoryWithSummary(story, name, topic || caseData?.topic || undefined, trueIntent.trim() || undefined);
            setReviewData(review);
            if (review.invite_summary) {
              setInviteSummary(review.invite_summary);
              try { await updateCaseInviteSummary(caseData.id, review.invite_summary); } catch { /* non-critical */ }
            }
          } else {
            // Side B: just review, no invite summary needed
            const review = await reviewStory(story, name);
            setReviewData(review);
          }
        } catch {
          toast({ title: t('error.review_failed'), variant: 'destructive' });
          setStep('partner');
        } finally {
          setReviewLoading(false);
        }
      }
    } catch {
      toast({ title: t('error.submit_failed'), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestPerspective = async () => {
    setPerspectiveLoading(true);
    try {
      const data = await getPartnerPerspectiveGuess(story, name, trueIntent || undefined);
      setPartnerPerspective(data.perspective);
    } catch {
      toast({ title: t('error.perspective_failed'), variant: 'destructive' });
    } finally {
      setPerspectiveLoading(false);
    }
  };

  const handleSubmitPartnerStory = async (partnerStory: string) => {
    if (!partnerStory.trim() || !caseData) return;

    if (detectUnsafeContent(story, partnerStory)) {
      setShowSafetyScreen(true);
      return;
    }

    setSubmitting(true);
    try {
      const otherSide = isA ? 'b' : 'a';
      const partnerAvatarId = isA ? (caseData.side_b_avatar || 0) : (caseData.side_a_avatar || 0);
      try {
        await updateCaseAvatar(caseData.id, otherSide, partnerAvatarId);
      } catch { /* non-critical */ }
      const updated = await submitStory(caseData.id, otherSide, partnerStory, partnerName);
      setCaseData(updated);
      navigate(`/case/${token}/review`);
    } catch {
      toast({ title: t('error.submit_failed'), variant: 'destructive' });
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

  if (showSafetyScreen) {
    return <ContentSafetyScreen />;
  }

  // Intake step — full-screen takeover for Side A
  if (step === 'intake') {
    return (
      <SessionIntake
        onComplete={async (data) => {
          // Save to case
          if (caseData?.id) {
            try {
              await supabase
                .from('cases')
                .update({ relationship_type: data.relationshipType, session_goal: data.sessionGoal } as any)
                .eq('id', caseData.id);
            } catch { /* non-critical */ }
          }
          const caseMode = (caseData as any)?.mode;
          if (caseMode === 'quick' && !(caseData as any)?.topic) {
            setStep('topic');
          } else {
            setStep('avatar');
          }
        }}
        onBack={() => safeGoBack(navigate)}
      />
    );
  }

  // Briefing step — full-screen takeover for Partner B
  if (step === 'briefing') {
    return (
      <PartnerBriefing
        partnerAName={caseData?.side_a_name || ''}
        topic={caseData?.topic || null}
        mode={mode}
        onContinue={() => setStep('avatar')}
        sideAStory={caseData?.side_a_story || null}
      />
    );
  }

  const allSteps: Step[] = isQuick
    ? ['topic', 'avatar', 'write', 'partner']
    : ['avatar', 'write', 'intent', 'review', 'partner'];
  const stepLabels = isQuick
    ? [t('steps.topic'), 'Avatar', t('steps.write'), t('steps.partner')]
    : ['Avatar', t('steps.write'), '💭', t('steps.review'), t('steps.partner')];

  const caseTopic = topic || caseData?.topic || '';
  const shareText = (isQuick ? t('partner.share_text_quick') : t('partner.share_text')).replace('{topic}', caseTopic || (isQuick ? 'this' : 'something'));

  return (
    <div className="min-h-screen pb-20 bg-background">
      <CatPartnerJoinedToast show={showPartnerJoinedToast} onDone={() => setShowPartnerJoinedToast(false)} />
      <OpenInAppBanner />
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
          <button onClick={() => {
            if (step === 'topic') setStep('intake');
            else if (step === 'avatar') {
              if (!isA) setStep('briefing');
              else if (isQuick && caseData?.topic === null) setStep('topic');
              else setStep('intake');
            }
            else if (step === 'write') setStep('avatar');
            else if (step === 'intent') setStep('write');
            else if (step === 'review') setStep(isQuick ? 'write' : 'intent');
            else if (step === 'partner') setStep(isQuick ? 'write' : 'review');
            else safeGoBack(navigate);
          }} className="p-2 rounded-xl bg-secondary border-2 border-border btn-3d">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">
              {step === 'topic' ? t('write.pick_topic') : step === 'avatar' ? t('avatar.pick') : step === 'write' ? (isQuick ? t('write.quick_title') : t('write.title')) : step === 'intent' ? t('intent.title') : step === 'review' ? t('review.title') : t('partner.title')}
            </h1>
            <p className="text-xs text-muted-foreground font-body">
              {step === 'topic' ? t('write.what_settling') : step === 'avatar' ? '🐱' : step === 'write' ? (isQuick && topic ? topic : t('write.subtitle')) : step === 'intent' ? t('intent.subtitle') : step === 'review' ? t('review.subtitle') : t('partner.subtitle')}
            </p>
          </div>
          {step === 'topic' ? (
            <img src={mubabawuClassic} alt="" className="w-14 h-14 rounded-full object-cover shrink-0 animate-float" />
          ) : (
            <JudgeCat size="sm" />
          )}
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
                  {isQuick ? t('write.quick_take') : t('write.story_label')}
                </label>
                <VoiceInputButton
                  onTranscript={(text) => setStory((prev) => prev + (prev ? ' ' : '') + text)}
                  onInterim={(text) => {
                    setInterimVoice(text);
                    requestAnimationFrame(() => {
                      if (storyTextareaRef.current) {
                        storyTextareaRef.current.scrollTop = storyTextareaRef.current.scrollHeight;
                      }
                    });
                  }}
                  onListeningChange={setVoiceListening}
                />
              </div>
              <div>
                <textarea
                  ref={storyTextareaRef}
                  value={interimVoice ? story + (story ? ' ' : '') + interimVoice : story}
                  onChange={(e) => {
                    setStory(e.target.value);
                    setInterimVoice('');
                  }}
                  placeholder={isQuick ? t('write.quick_placeholder') : t('write.story_placeholder')}
                  className={`w-full p-3 rounded-xl bg-secondary border-2 text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-primary ${isQuick ? 'h-24' : 'h-40'} ${voiceListening ? 'border-destructive/60 animate-pulse' : 'border-border'}`}
                />
                {voiceListening && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                    <span className="text-xs text-destructive font-body">Listening…</span>
                  </div>
                )}
              </div>
              <div className="flex justify-between items-center mt-1">
                <p className="text-xs text-muted-foreground font-body">{story.length} {t('write.chars')}</p>
                {!isQuick && story.trim().length > 0 && story.trim().length < minChars && (
                  <p className="text-xs text-destructive font-body">
                    {minChars - story.trim().length} {t('write.more_needed')}
                  </p>
                )}
              </div>
              <p className="text-xs font-body" style={{ color: '#999999', fontSize: '12px' }}>{t('write.helper')}</p>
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

            <ShortInputWarning
              show={showShortWarning}
              onContinue={() => {
                setShowShortWarning(false);
                handleSubmit();
              }}
            />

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

        {/* Step: Intent (Real Talk only) — "What do you really want?" */}
        {step === 'intent' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            <div className="text-center py-4">
              <Heart className="w-10 h-10 mx-auto mb-3" style={{ color: '#FF416C' }} />
              <h2 className="font-display text-lg font-bold mb-1">{t('intent.question')}</h2>
              <p className="text-xs text-muted-foreground font-body">{t('intent.hint')}</p>
            </div>

            <textarea
              value={trueIntent}
              onChange={(e) => setTrueIntent(e.target.value)}
              placeholder={t('intent.placeholder')}
              className="w-full p-4 rounded-xl bg-secondary border-2 border-border text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-primary h-24"
            />

            <div className="space-y-3">
              <button
                onClick={doSubmit}
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base disabled:opacity-50 btn-3d"
                style={{
                  background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
                }}
              >
                <Send className="w-5 h-5" />
                {submitting ? t('write.submitting') : (trueIntent.trim() ? t('intent.submit_with') : t('intent.skip'))}
              </button>
            </div>
          </motion.div>
        )}

        {/* Step: Review (Real Talk only) */}
        {step === 'review' && (
          reviewLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground font-body">{t('write.analyzing')}</p>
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
            shareText={shareText}
            inviteSummary={inviteSummary}
            onRefreshCheck={async () => {
              if (!caseData?.id) return;
              const fresh = await getCaseByToken(token!);
              setCaseData(fresh);
              if (fresh.status === 'ready') {
                navigate(`/case/${token}/review`);
              }
            }}
          />
        )}
      </div>

      {/* Partner submitted banner — shown when both sides are ready */}
      <AnimatePresence>
        {partnerSubmitted && !verdictReady && (
          <motion.div
            className="fixed bottom-20 left-0 right-0 z-[80] px-4"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', damping: 22, stiffness: 260 }}
          >
            <div className="max-w-sm mx-auto p-4 rounded-2xl bg-card border border-border"
              style={{ boxShadow: '0 -4px 30px rgba(0,0,0,0.12)' }}>
              <p className="text-sm font-display font-bold text-foreground text-center mb-1">
                {t('banner.partner_submitted')}
              </p>
              <button
                onClick={() => navigate(`/case/${token}/result`)}
                className="w-full mt-3 h-11 rounded-full font-display font-bold text-sm text-primary-foreground"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' }}
              >
                {t('banner.get_verdict')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Verdict ready banner — shown via realtime when judge finishes */}
      <AnimatePresence>
        {verdictReady && (
          <motion.div
            className="fixed bottom-20 left-0 right-0 z-[80] px-4"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', damping: 22, stiffness: 260 }}
          >
            <div className="max-w-sm mx-auto p-4 rounded-2xl bg-card border border-border"
              style={{ boxShadow: '0 -4px 30px rgba(0,0,0,0.12)' }}>
              <p className="text-sm font-display font-bold text-foreground text-center mb-1">
                {t('banner.verdict_ready')}
              </p>
              <button
                onClick={() => navigate(`/case/${token}/result`)}
                className="w-full mt-3 h-11 rounded-full font-display font-bold text-sm text-primary-foreground"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' }}
              >
                {t('banner.see_verdict')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
};

export default WritePerspective;
