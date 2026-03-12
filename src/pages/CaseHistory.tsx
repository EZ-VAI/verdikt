import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { safeGoBack } from '@/lib/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, LogIn, Loader2, BookHeart, Crown } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import PolaroidCard from '@/components/PolaroidCard';
import CardReactionPicker from '@/components/CardReactionPicker';
import SealedCardDialog from '@/components/SealedCardDialog';
import PatternAnalysisCard from '@/components/PatternAnalysisCard';
import { getAllCases } from '@/lib/api';
import { checkPremiumStatus } from '@/lib/premium';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import LanguagePicker from '@/components/LanguagePicker';
import SEO from '@/components/SEO';
import { supabase } from '@/integrations/supabase/client';

const MILESTONE_COUNTS = [1, 10, 30, 50];
const getMilestoneTexts = (t: (key: string) => string): Record<number, string> => ({
  1: "1st verdict. The journey begins. 🐱",
  10: t('history.milestone_10'),
  30: "30 verdicts. At this point the cat knows you. 🧠",
  50: "50 verdicts. Legendary couple. 👑",
});

const FREE_HISTORY_LIMIT = 10;

interface PatternData {
  patterns: string[];
  triggers: string[];
  growth: string | null;
}

const CaseHistory = () => {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [sealedDialog, setSealedDialog] = useState<{ open: boolean; topic?: string; daysAgo: number }>({ open: false, daysAgo: 0 });
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  
  // Pattern analysis state
  const [patternData, setPatternData] = useState<PatternData | null>(null);
  const [patternVerdictCount, setPatternVerdictCount] = useState(0);
  const [patternNeedsMore, setPatternNeedsMore] = useState(5);
  const [patternLoading, setPatternLoading] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    const load = async () => {
      const [data, premium] = await Promise.all([
        getAllCases(user.id),
        checkPremiumStatus(user.id),
      ]);
      const judgedCases = data.filter((c: any) => c.status === 'judged');
      setCases(judgedCases);
      setIsPremium(premium);
      setLoading(false);

      // Set verdict count for pattern card teaser
      setPatternVerdictCount(judgedCases.length);
      setPatternNeedsMore(Math.max(0, 5 - judgedCases.length));
    };
    load();
  }, [user, authLoading, lang]);

  const judgedCount = cases.length;

  // Build display items: interleave milestone cards
  const displayItems: { type: 'card' | 'milestone'; data?: any; milestoneNum?: number }[] = [];
  let cardIndex = 0;
  cases.forEach((c, i) => {
    const position = judgedCount - i; // count from oldest
    // Check if this position triggers a milestone
    if (MILESTONE_COUNTS.includes(position)) {
      displayItems.push({ type: 'milestone', milestoneNum: position });
    }
    displayItems.push({ type: 'card', data: c });
    cardIndex++;
  });

  // Not logged in
  if (!authLoading && !user) {
    return (
      <div className="min-h-screen pb-20 bg-background">
        <SEO title="Verdikt History – Shared Context" description="Look back on shared context, past patterns, and relationship history before making sense of a conflict with Verdikt." path="/history" />
        <div className="max-w-md mx-auto px-4 pt-6 pb-8">
          <motion.div className="flex items-center gap-3 mb-6" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
             <button onClick={() => safeGoBack(navigate)} className="p-2 rounded-xl bg-card border border-border" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div>
              <h1 className="font-display text-xl font-extrabold text-foreground">{t('history.title')}</h1>
              <p className="text-xs text-muted-foreground font-body">{t('history.subtitle')}</p>
            </div>
          </motion.div>

          <motion.div className="text-center py-16 space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <LogIn className="w-10 h-10 mx-auto text-primary" />
            <p className="text-sm text-muted-foreground font-body">{t('history.login_required')}</p>
            <button
              onClick={() => navigate('/auth')}
              className="px-8 py-3 rounded-full text-primary-foreground font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, hsl(var(--side-a)), hsl(var(--accent)))' }}
            >
              {t('auth.login')}
            </button>
          </motion.div>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-background">
      <SEO title="Verdikt History – Shared Context" description="Look back on shared context, past patterns, and relationship history before making sense of a conflict with Verdikt." path="/history" />
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div className="flex items-center justify-between mb-6" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3">
            <button onClick={() => safeGoBack(navigate)} className="p-2 rounded-xl bg-card border border-border" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div>
              <h1 className="font-display text-xl font-extrabold text-foreground flex items-center gap-2">
                <BookHeart className="w-5 h-5 text-primary" /> {t('history.title')}
              </h1>
              <p className="text-xs text-muted-foreground font-body">{t('history.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguagePicker />
            {isPremium && (
              <button
                onClick={() => navigate('/report')}
                className="p-2 rounded-xl bg-card border border-border"
                style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}
              >
                <Crown className="w-5 h-5 text-accent" />
              </button>
            )}
          </div>
        </motion.div>

        {loading || authLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : cases.length === 0 ? (
          <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-sm text-muted-foreground font-body mb-4">{t('history.empty')}</p>
            <button onClick={() => navigate('/')} className="px-6 py-3 rounded-full text-primary-foreground font-body font-extrabold text-sm" style={{ background: 'linear-gradient(135deg, hsl(var(--side-a)), hsl(var(--accent)))' }}>
              {t('history.start')}
            </button>
          </motion.div>
        ) : (
          <div className="space-y-5">
            {/* Pattern Analysis Card */}
            {user && (
              <PatternAnalysisCard
                patterns={patternData}
                verdictCount={patternVerdictCount}
                needsMore={patternNeedsMore}
                isPremium={isPremium}
                userId={user.id}
                loading={patternLoading}
                onReveal={async () => {
                  setPatternLoading(true);
                  try {
                    const { data: patternResult, error } = await supabase.functions.invoke('analyze-patterns', {
                      body: { userId: user.id, lang },
                    });
                    if (!error && patternResult) {
                      setPatternData(patternResult.patterns);
                      setPatternVerdictCount(patternResult.verdictCount || cases.length);
                      setPatternNeedsMore(patternResult.needsMore || 0);
                    }
                  } catch (e) {
                    console.error('Failed to fetch patterns:', e);
                  } finally {
                    setPatternLoading(false);
                  }
                }}
                onRefresh={(newPatterns) => setPatternData(newPatterns)}
              />
            )}

            {displayItems.map((item, i) => {
              if (item.type === 'milestone') {
                return (
                  <PolaroidCard
                    key={`milestone-${item.milestoneNum}`}
                    caseData={{}}
                    index={i}
                    isMilestone
                    milestoneText={getMilestoneTexts(t)[item.milestoneNum!]}
                    onTap={() => {}}
                  />
                );
              }

              const c = item.data;
              const cardPosition = displayItems.filter((d, j) => d.type === 'card' && j <= i).length;
              const isOverLimit = !isPremium && cardPosition > FREE_HISTORY_LIMIT;
              const daysSinceCreated = Math.floor((Date.now() - new Date(c.created_at).getTime()) / (1000 * 60 * 60 * 24));
              const isSealed = daysSinceCreated >= 30;

              return (
                <div key={c.id}>
                  <PolaroidCard
                    caseData={c}
                    index={i}
                    isSealed={isSealed}
                    isBlurred={isOverLimit}
                    onTap={() => {
                      if (!isOverLimit) {
                        setExpandedCard(expandedCard === c.id ? null : c.id);
                      }
                    }}
                    onSealedTap={() => {
                      setSealedDialog({ open: true, topic: c.topic, daysAgo: daysSinceCreated });
                    }}
                  />

                  {/* Expanded: reactions */}
                  {expandedCard === c.id && !isOverLimit && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="px-2"
                    >
                      <CardReactionPicker caseId={c.id} />
                      <button
                        onClick={() => navigate(`/case/${c.share_token}/result`)}
                        className="mt-2 text-xs text-primary font-bold"
                      >
                        View full verdict →
                      </button>
                    </motion.div>
                  )}
                </div>
              );
            })}

            {/* Premium upsell at bottom if free */}
            {!isPremium && cases.length > FREE_HISTORY_LIMIT && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-6 space-y-3"
              >
                <button
                  className="px-8 py-3 rounded-full text-primary-foreground font-bold text-sm"
                  style={{ background: 'linear-gradient(135deg, hsl(var(--side-a)), hsl(var(--accent)))' }}
                >
                  🔓 Unlock Full History — $4.99/mo
                </button>
              </motion.div>
            )}
          </div>
        )}
      </div>

      <SealedCardDialog
        open={sealedDialog.open}
        onClose={() => setSealedDialog({ ...sealedDialog, open: false })}
        topic={sealedDialog.topic}
        daysAgo={sealedDialog.daysAgo}
      />

      <BottomNav />
    </div>
  );
};

export default CaseHistory;
