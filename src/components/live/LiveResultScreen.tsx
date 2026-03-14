import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Trophy, Share2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PercentageBar from '@/components/PercentageBar';
import LiveShareCard from '@/components/live/LiveShareCard';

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
  lang?: string;
  onRestart: () => void;
}

const UI_STRINGS: Record<string, Record<string, string>> = {
  en: {
    home: 'Home',
    new: 'New',
    verdict: 'The Verdict',
    eachMeans: 'What each person means',
    mainConflict: 'Main conflict',
    strongerFacts: 'Who is stronger on facts',
    triggers: 'Emotional triggers',
    sayNext: 'What to say next',
    restart: 'Start new session',
    share: 'Share Result',
  },
  zh: {
    home: '首页',
    new: '新建',
    verdict: '判定结果',
    eachMeans: '双方真正的意思',
    mainConflict: '核心矛盾',
    strongerFacts: '谁更有事实依据',
    triggers: '情绪触发点',
    sayNext: '接下来可以这样说',
    restart: '开始新一轮',
    share: '分享结果',
  },
  es: {
    home: 'Inicio',
    new: 'Nuevo',
    verdict: 'El Veredicto',
    eachMeans: 'Lo que cada uno quiere decir',
    mainConflict: 'Conflicto principal',
    strongerFacts: 'Quién tiene más razón',
    triggers: 'Detonantes emocionales',
    sayNext: 'Qué decir después',
    restart: 'Nueva sesión',
    share: 'Compartir',
  },
  fr: {
    home: 'Accueil',
    new: 'Nouveau',
    verdict: 'Le Verdict',
    eachMeans: 'Ce que chacun veut dire',
    mainConflict: 'Conflit principal',
    strongerFacts: 'Qui a les meilleurs arguments',
    triggers: 'Déclencheurs émotionnels',
    sayNext: 'Quoi dire ensuite',
    restart: 'Nouvelle session',
    share: 'Partager',
  },
  ja: {
    home: 'ホーム', new: '新規', verdict: '判定', eachMeans: 'それぞれの本音',
    mainConflict: '根本的な対立', strongerFacts: '事実に基づいているのは',
    triggers: '感情のトリガー', sayNext: '次に言うべきこと', restart: '新しいセッション', share: '共有',
  },
  ko: {
    home: '홈', new: '새로', verdict: '판정', eachMeans: '각자의 진심',
    mainConflict: '핵심 갈등', strongerFacts: '사실에 근거한 쪽',
    triggers: '감정적 트리거', sayNext: '다음에 할 말', restart: '새 세션 시작', share: '공유',
  },
  de: {
    home: 'Start', new: 'Neu', verdict: 'Das Urteil', eachMeans: 'Was jeder meint',
    mainConflict: 'Hauptkonflikt', strongerFacts: 'Wer hat die besseren Fakten',
    triggers: 'Emotionale Auslöser', sayNext: 'Was man als Nächstes sagen sollte', restart: 'Neue Sitzung', share: 'Teilen',
  },
  pt: {
    home: 'Início', new: 'Novo', verdict: 'O Veredito', eachMeans: 'O que cada um quer dizer',
    mainConflict: 'Conflito principal', strongerFacts: 'Quem tem mais razão',
    triggers: 'Gatilhos emocionais', sayNext: 'O que dizer a seguir', restart: 'Nova sessão', share: 'Compartilhar',
  },
};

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

const LiveResultScreen = ({ result, nameA, nameB, lang = 'en', onRestart }: LiveResultScreenProps) => {
  const navigate = useNavigate();
  const [showShareCard, setShowShareCard] = useState(false);
  const s = UI_STRINGS[lang] || UI_STRINGS.en;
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
            <ArrowLeft className="w-4 h-4" /> {s.home}
          </button>
          <h2 className="text-base font-bold text-foreground">Live Verdikt</h2>
          <button onClick={onRestart} className="flex items-center gap-1 text-sm font-semibold text-primary">
            <RotateCcw className="w-3.5 h-3.5" /> {s.new}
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
                <h3 className={titleStyle + ' mb-0'}>{s.verdict}</h3>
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

        {/* Share button */}
        <ScrollReveal delay={0.03}>
          <button
            onClick={() => setShowShareCard(true)}
            className="w-full py-3.5 rounded-2xl font-bold text-sm text-primary-foreground flex items-center justify-center gap-2 mb-4 transition-all active:scale-[0.97]"
            style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow, var(--primary))))' }}
          >
            <Share2 className="w-4 h-4" />
            {s.share}
          </button>
        </ScrollReveal>

        <ScrollReveal delay={0.05}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>{s.eachMeans}</h3>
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
        <ScrollReveal delay={0.1}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>{s.mainConflict}</h3>
            {result.mainConflict.map((item, i) => (
              <div key={i} className="rounded-xl bg-secondary/50 px-3.5 py-2.5 mb-2 last:mb-0">
                <p className="text-sm text-foreground/80 leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>

        {/* Who is stronger on facts */}
        <ScrollReveal delay={0.15}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>{s.strongerFacts}</h3>
            <div className="rounded-xl px-4 py-3" style={{
              background: 'linear-gradient(135deg, hsl(350 40% 96%), hsl(258 40% 96%))',
            }}>
              <p className="text-sm text-foreground/80 leading-relaxed">{result.strongerOnFacts.summary}</p>
            </div>
          </div>
        </ScrollReveal>

        {/* Emotional triggers */}
        <ScrollReveal delay={0.2}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>{s.triggers}</h3>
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
        <ScrollReveal delay={0.25}>
          <div className={cardStyle}>
            <h3 className={titleStyle}>{s.sayNext}</h3>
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
        <ScrollReveal delay={0.3}>
          <button
            onClick={onRestart}
            className="w-full py-3.5 rounded-2xl font-semibold text-sm border-2 border-border text-foreground flex items-center justify-center gap-2 transition-all active:scale-[0.97]"
          >
            <RotateCcw className="w-4 h-4" />
            {s.restart}
          </button>
        </ScrollReveal>
      </div>

      <LiveShareCard
        open={showShareCard}
        onClose={() => setShowShareCard(false)}
        result={result}
        nameA={nameA}
        nameB={nameB}
        lang={lang}
      />
    </div>
  );
};

export default LiveResultScreen;
