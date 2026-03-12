import { useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Lock, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

interface PatternData {
  patterns: string[];
  triggers: string[];
  growth: string | null;
}

interface PatternAnalysisCardProps {
  patterns: PatternData | null;
  verdictCount: number;
  needsMore: number;
  isPremium: boolean;
  userId: string;
  loading?: boolean;
  onReveal?: () => void;
  onRefresh?: (data: PatternData) => void;
}

const PatternAnalysisCard = ({
  patterns,
  verdictCount,
  needsMore,
  isPremium,
  userId,
  loading = false,
  onReveal,
  onRefresh,
}: PatternAnalysisCardProps) => {
  const { t, lang } = useLanguage();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const { data, error } = await supabase.functions.invoke('analyze-patterns', {
        body: { userId, lang, forceRefresh: true },
      });
      if (!error && data?.patterns && onRefresh) {
        onRefresh(data.patterns);
      }
    } catch (e) {
      console.error('Refresh failed:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Not enough verdicts
  if (needsMore > 0) {
    const progress = ((5 - needsMore) / 5) * 100;
    return (
      <motion.div
        className="relative overflow-hidden rounded-3xl p-5 mb-6"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary) / 0.1), hsl(var(--primary-glow) / 0.1))',
          border: '1px solid hsl(var(--border))',
        }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Lock className="w-4 h-4 text-muted-foreground" />
          <h3 className="font-display font-bold text-foreground">
            {lang === 'zh' ? '你们的吵架套路' : 'Your Pattern'}
          </h3>
        </div>
        <p className="text-sm text-muted-foreground mb-3">
          {lang === 'zh'
            ? `再判${needsMore}次解锁争吵模式分析`
            : `Judge ${needsMore} more to unlock pattern analysis`}
        </p>
        <Progress value={progress} className="h-2" />
        <p className="text-xs text-muted-foreground mt-2">
          {verdictCount}/5
        </p>
      </motion.div>
    );
  }

  // Ready but not yet revealed - show CTA button
  if (!patterns && !loading) {
    return (
      <motion.div
        className="relative overflow-hidden rounded-3xl p-5 mb-6 cursor-pointer active:scale-[0.98] transition-transform"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary) / 0.12), hsl(var(--primary-glow) / 0.08))',
          border: '1px solid hsl(var(--border))',
        }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={onReveal}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-foreground mb-1">
              {lang === 'zh' ? '你们的吵架套路' : 'Your Pattern'}
            </h3>
            <p className="text-sm text-muted-foreground">
              {lang === 'zh' ? '点击查看 AI 分析你们的争吵模式' : 'Tap to reveal your argument patterns'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
            <span className="text-lg">🔍</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          {lang === 'zh' ? `基于${verdictCount}次裁决` : `Based on ${verdictCount} verdicts`}
        </p>
      </motion.div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <motion.div
        className="relative overflow-hidden rounded-3xl p-5 mb-6"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary) / 0.1), hsl(var(--primary-glow) / 0.1))',
          border: '1px solid hsl(var(--border))',
        }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-center gap-2 py-4">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground font-body">
            {lang === 'zh' ? '正在分析你们的模式...' : 'Analyzing your patterns...'}
          </span>
        </div>
      </motion.div>
    );
  }

  if (!patterns) return null;

  const SectionHeader = ({ children }: { children: React.ReactNode }) => (
    <p
      className="text-xs font-bold uppercase tracking-wider mb-2"
      style={{ letterSpacing: '0.08em', color: '#FF416C' }}
    >
      {children}
    </p>
  );

  const InsightPill = ({ text, blurred = false }: { text: string; blurred?: boolean }) => (
    <div
      className={`px-3 py-2 rounded-xl bg-card border border-border text-sm text-foreground ${blurred ? 'blur-sm select-none' : ''}`}
    >
      {text}
    </div>
  );

  const showBlur = !isPremium;
  const visiblePatterns = showBlur ? patterns.patterns.slice(0, 1) : patterns.patterns;
  const blurredPatterns = showBlur ? patterns.patterns.slice(1) : [];

  return (
    <motion.div
      className="relative overflow-hidden rounded-3xl p-5 mb-6"
      style={{
        background: 'linear-gradient(135deg, hsl(var(--primary) / 0.15), hsl(var(--primary-glow) / 0.1))',
        border: '1px solid hsl(var(--border))',
      }}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-lg text-foreground">
          {lang === 'zh' ? '你们的吵架套路' : 'Your Pattern'}
        </h3>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="p-2 rounded-full hover:bg-secondary/50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-muted-foreground ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Patterns */}
      {patterns.patterns.length > 0 && (
        <div className="mb-4">
          <SectionHeader>{lang === 'zh' ? '模式' : 'PATTERNS'}</SectionHeader>
          <div className="space-y-2">
            {visiblePatterns.map((p, i) => (
              <InsightPill key={i} text={p} />
            ))}
            {blurredPatterns.map((p, i) => (
              <InsightPill key={`blur-${i}`} text={p} blurred />
            ))}
          </div>
        </div>
      )}

      {/* Triggers */}
      {patterns.triggers.length > 0 && (
        <div className={`mb-4 ${showBlur ? 'blur-sm select-none' : ''}`}>
          <SectionHeader>{lang === 'zh' ? '导火索' : 'TRIGGER MAP'}</SectionHeader>
          <div className="space-y-2">
            {patterns.triggers.map((t, i) => (
              <InsightPill key={i} text={t} />
            ))}
          </div>
        </div>
      )}

      {/* Growth */}
      {patterns.growth && (
        <div className={showBlur ? 'blur-sm select-none' : ''}>
          <SectionHeader>{lang === 'zh' ? '成长' : 'GROWTH'}</SectionHeader>
          <InsightPill text={patterns.growth} />
        </div>
      )}

      {/* Premium overlay */}
      {showBlur && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[2px] rounded-3xl">
          <div className="text-center px-6">
            <Lock className="w-6 h-6 mx-auto mb-2 text-primary" />
            <p className="font-bold text-foreground mb-1">
              {lang === 'zh' ? '解锁完整分析' : 'Unlock full analysis'}
            </p>
            <p className="text-sm text-muted-foreground">
              {lang === 'zh' ? '升级查看所有洞察' : 'Upgrade to see all insights'}
            </p>
          </div>
        </div>
      )}

      {/* Footer */}
      <p className="text-xs text-muted-foreground mt-4 text-center">
        {lang === 'zh' ? `基于${verdictCount}次裁决` : `Based on ${verdictCount} verdicts`}
      </p>
    </motion.div>
  );
};

export default PatternAnalysisCard;
