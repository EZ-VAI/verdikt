import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Home, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PercentageBar from '@/components/PercentageBar';

interface ResultSection {
  title: string;
  icon: string;
  items: string[];
  tags?: string[];
}

export interface LiveVerdictResult {
  personAMeans: string[];
  personBMeans: string[];
  mainConflict: string[];
  strongerOnFacts: { summary: string; leader: string };
  winner?: { personAPercent: number; personBPercent: number; winnerSide: string; summary: string };
  emotionalTriggers: string[];
  whatToSayNext: string[];
  tags: Record<string, string[]>;
}

interface LiveResultScreenProps {
  result: LiveVerdictResult;
  nameA: string;
  nameB: string;
  onRestart: () => void;
}

const ScrollReveal = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-20px' }}
    transition={{ delay, duration: 0.4 }}
  >
    {children}
  </motion.div>
);

const TagChip = ({ label, variant }: { label: string; variant: 'fact' | 'assumption' | 'escalation' | 'repair' }) => {
  const styles: Record<string, { bg: string; text: string }> = {
    fact: { bg: 'hsl(155 50% 92%)', text: 'hsl(155 70% 30%)' },
    assumption: { bg: 'hsl(40 80% 92%)', text: 'hsl(40 70% 30%)' },
    escalation: { bg: 'hsl(350 60% 93%)', text: 'hsl(350 60% 40%)' },
    repair: { bg: 'hsl(258 40% 93%)', text: 'hsl(258 50% 40%)' },
  };
  const s = styles[variant] || styles.fact;
  return (
    <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold mr-1.5 mb-1.5"
      style={{ background: s.bg, color: s.text }}>
      {label}
    </span>
  );
};

const LiveResultScreen = ({ result, nameA, nameB, onRestart }: LiveResultScreenProps) => {
  const navigate = useNavigate();
  const cardStyle = 'rounded-2xl p-5 bg-card shadow-sm border border-border/30 mb-4';
  const titleStyle = 'text-base font-bold text-foreground mb-3';

  const tagTypeMap: Record<string, 'fact' | 'assumption' | 'escalation' | 'repair'> = {
    'Fact-based': 'fact',
    'Assumption': 'assumption',
    'Escalation point': 'escalation',
    'Repair opportunity': 'repair',
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="px-4 py-4 border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <button onClick={() => navigate('/')} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> Home
          </button>
          <h2 className="text-base font-bold text-foreground">Live Verdikt</h2>
          <button onClick={onRestart} className="flex items-center gap-1 text-sm font-semibold text-primary">
            <RotateCcw className="w-3.5 h-3.5" /> New
          </button>
        </div>
      </div>

      <div className="px-4 py-5 max-w-lg mx-auto pb-24">
        {/* Winner section */}
        {result.winner && (
          <ScrollReveal>
            <div className={cardStyle}>
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-4 h-4 text-primary" />
                <h3 className={titleStyle + ' mb-0'}>The Verdict</h3>
              </div>
              <PercentageBar
                sideAPercent={result.winner.personAPercent}
                sideBPercent={result.winner.personBPercent}
                sideAName={nameA}
                sideBName={nameB}
                highlightWinner
              />
              {result.winner.summary && (
                <p className="text-sm text-foreground/80 leading-relaxed mt-3">{result.winner.summary}</p>
              )}
            </div>
          </ScrollReveal>
        )}
        <ScrollReveal delay={0.05}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>What each person means</h3>
            <div className="space-y-3">
              {/* Person A */}
              <div className="rounded-xl p-3" style={{ background: 'hsl(350 80% 96%)' }}>
                <p className="text-[10px] font-bold mb-1.5" style={{ color: 'hsl(350 100% 65%)' }}>{nameA}</p>
                {result.personAMeans.map((item, i) => (
                  <div key={i} className="rounded-xl bg-white/70 px-3 py-2 mb-1.5 last:mb-0">
                    <p className="text-sm text-foreground/80 leading-relaxed">{item}</p>
                  </div>
                ))}
                {result.tags?.personA?.map((tag, i) => (
                  <TagChip key={i} label={tag} variant={tagTypeMap[tag] || 'fact'} />
                ))}
              </div>

              {/* Person B */}
              <div className="rounded-xl p-3" style={{ background: 'hsl(258 50% 96%)' }}>
                <p className="text-[10px] font-bold mb-1.5" style={{ color: 'hsl(258 65% 71%)' }}>{nameB}</p>
                {result.personBMeans.map((item, i) => (
                  <div key={i} className="rounded-xl bg-white/70 px-3 py-2 mb-1.5 last:mb-0">
                    <p className="text-sm text-foreground/80 leading-relaxed">{item}</p>
                  </div>
                ))}
                {result.tags?.personB?.map((tag, i) => (
                  <TagChip key={i} label={tag} variant={tagTypeMap[tag] || 'fact'} />
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Main conflict */}
        <ScrollReveal delay={0.05}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>Main conflict</h3>
            {result.mainConflict.map((item, i) => (
              <div key={i} className="rounded-xl bg-secondary/50 px-3.5 py-2.5 mb-2 last:mb-0">
                <p className="text-sm text-foreground/80 leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>

        {/* Who is stronger on facts */}
        <ScrollReveal delay={0.1}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>Who is stronger on facts</h3>
            <div className="rounded-xl px-4 py-3" style={{
              background: 'linear-gradient(135deg, hsl(350 40% 96%), hsl(258 40% 96%))',
            }}>
              <p className="text-sm text-foreground/80 leading-relaxed">{result.strongerOnFacts.summary}</p>
            </div>
          </div>
        </ScrollReveal>

        {/* Emotional triggers */}
        <ScrollReveal delay={0.15}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>Emotional triggers</h3>
            <div className="flex flex-wrap gap-2">
              {result.emotionalTriggers.map((trigger, i) => (
                <div key={i} className="rounded-xl bg-secondary/50 px-3.5 py-2.5">
                  <p className="text-sm text-foreground/80">{trigger}</p>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* What to say next */}
        <ScrollReveal delay={0.2}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>What to say next</h3>
            <div className="space-y-2">
              {result.whatToSayNext.map((suggestion, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-2xl px-4 py-3 border-2 border-border/30"
                  style={{
                    background: i === 0
                      ? 'linear-gradient(135deg, hsl(350 80% 96%), hsl(350 60% 94%))'
                      : 'hsl(var(--card))',
                  }}
                >
                  <p className="text-sm text-foreground/85 leading-relaxed">{suggestion}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* Restart */}
        <ScrollReveal delay={0.25}>
          <button
            onClick={onRestart}
            className="w-full py-3.5 rounded-2xl font-semibold text-sm border-2 border-border text-foreground flex items-center justify-center gap-2 transition-all active:scale-[0.97]"
          >
            <RotateCcw className="w-4 h-4" />
            Start new session
          </button>
        </ScrollReveal>
      </div>
    </div>
  );
};

export default LiveResultScreen;
