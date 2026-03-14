import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Brain, Heart, HandHeart } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface PartnerPerspectiveCardProps {
  perspective: string;
}

/** Parse the AI perspective text into 3 buckets based on markdown headers or bullet patterns */
function parsePerspective(raw: string): { thinking: string[]; hurt: string[]; needs: string[] } {
  const lines = raw
    .split('\n')
    .map(l => l.replace(/^[-*]\s+/, '').replace(/\*\*/g, '').trim())
    .filter(l => l.length > 0 && !l.startsWith('#'));

  // Try to split by headers: "thinking", "hurt/pain", "need"
  const thinkingKeywords = ['thinking', 'think', '想', '在想', '可能在想'];
  const hurtKeywords = ['hurt', 'pain', 'feel', '受伤', '痛', '感受'];
  const needKeywords = ['need', 'want', '需要', '希望', '期望'];

  const result = { thinking: [] as string[], hurt: [] as string[], needs: [] as string[] };

  // Simple heuristic: split lines roughly into thirds
  const total = lines.length;
  if (total <= 3) {
    result.thinking = lines.slice(0, 1);
    result.hurt = lines.slice(1, 2);
    result.needs = lines.slice(2, 3);
  } else {
    const third = Math.ceil(total / 3);
    result.thinking = lines.slice(0, third);
    result.hurt = lines.slice(third, third * 2);
    result.needs = lines.slice(third * 2);
  }

  return result;
}

const SECTION_CONFIG = [
  {
    key: 'thinking' as const,
    icon: Brain,
    titleKey: 'perspective.thinking',
    fallbackEn: 'What they might be thinking',
    fallbackZh: '他们可能在想什么',
    gradient: 'linear-gradient(135deg, hsl(258 40% 97%), hsl(258 30% 94%))',
    iconColor: 'hsl(258 50% 60%)',
  },
  {
    key: 'hurt' as const,
    icon: Heart,
    titleKey: 'perspective.hurt',
    fallbackEn: 'Where they might feel hurt',
    fallbackZh: '他们可能受伤的点',
    gradient: 'linear-gradient(135deg, hsl(350 50% 97%), hsl(350 40% 94%))',
    iconColor: 'hsl(350 60% 60%)',
  },
  {
    key: 'needs' as const,
    icon: HandHeart,
    titleKey: 'perspective.needs',
    fallbackEn: 'What they might need from you',
    fallbackZh: '他们更需要什么',
    gradient: 'linear-gradient(135deg, hsl(155 40% 96%), hsl(155 30% 93%))',
    iconColor: 'hsl(155 50% 40%)',
  },
];

const PartnerPerspectiveCard = ({ perspective }: PartnerPerspectiveCardProps) => {
  const [expanded, setExpanded] = useState(false);
  const { t, lang } = useLanguage();
  const parsed = parsePerspective(perspective);

  const getTitle = (section: typeof SECTION_CONFIG[0]) => {
    const translated = t(section.titleKey);
    if (translated !== section.titleKey) return translated;
    return lang === 'zh' ? section.fallbackZh : section.fallbackEn;
  };

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '24px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      padding: '24px',
    }}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between"
      >
        <p style={{
          fontSize: '13px',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: '#FF416C',
          fontWeight: 700,
          fontFamily: 'Nunito, sans-serif',
        }}>
          {t('result.partner_feels')}
        </p>
        <Eye className="w-4 h-4" style={{ color: '#FF416C' }} />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 space-y-4"
          >
            {SECTION_CONFIG.map((section, idx) => {
              const items = parsed[section.key];
              if (!items || items.length === 0) return null;
              const Icon = section.icon;

              return (
                <motion.div
                  key={section.key}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="rounded-2xl p-4"
                  style={{ background: section.gradient }}
                >
                  <div className="flex items-center gap-2 mb-2.5">
                    <Icon className="w-4 h-4" style={{ color: section.iconColor }} />
                    <p className="text-xs font-bold" style={{ color: section.iconColor }}>
                      {getTitle(section)}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {items.map((item, i) => (
                      <p
                        key={i}
                        className="text-sm leading-relaxed"
                        style={{
                          color: '#555555',
                          fontFamily: 'Nunito, sans-serif',
                          fontWeight: 500,
                        }}
                      >
                        {item}
                      </p>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PartnerPerspectiveCard;
