import { motion } from 'framer-motion';
import { Pencil, UtensilsCrossed, MessageCircle, HeartHandshake, Zap, CalendarCheck } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

interface TopicPickerProps {
  onSelect: (topic: string) => void;
}

const TopicIcon = ({ children, bg = 'bg-primary/10', color = 'text-primary' }: { children: ReactNode; bg?: string; color?: string }) => (
  <div className={`w-10 h-10 rounded-full ${bg} flex items-center justify-center shrink-0`}>
    <span className={color}>{children}</span>
  </div>
);

const TopicPicker = ({ onSelect }: TopicPickerProps) => {
  const [custom, setCustom] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const { t } = useLanguage();

  const TOPICS = [
    { label: t('topic.dinner'), icon: <UtensilsCrossed className="w-[18px] h-[18px]" strokeWidth={2.2} />, bg: 'bg-[hsl(var(--paw-pink))]/12', color: 'text-[hsl(var(--paw-pink))]' },
    { label: t('topic.text'), icon: <MessageCircle className="w-[18px] h-[18px]" strokeWidth={2.2} />, bg: 'bg-primary/10', color: 'text-primary' },
    { label: t('topic.lazy'), icon: <HeartHandshake className="w-[18px] h-[18px]" strokeWidth={2.2} />, bg: 'bg-[hsl(var(--whisker-gold))]/12', color: 'text-[hsl(var(--whisker-gold))]' },
    { label: t('topic.outfit'), icon: <Zap className="w-[18px] h-[18px]" strokeWidth={2.2} />, bg: 'bg-destructive/10', color: 'text-destructive' },
    { label: t('topic.forgot'), icon: <CalendarCheck className="w-[18px] h-[18px]" strokeWidth={2.2} />, bg: 'bg-accent', color: 'text-primary' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3"
    >
      <div className="text-center space-y-1">
        <h2 className="font-display text-lg font-bold">{t('topic.what_debate')}</h2>
        <p className="text-xs font-body text-muted-foreground">{t('topic.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {TOPICS.map((topic, i) => (
          <motion.button
            key={topic.label}
            onClick={() => onSelect(topic.label)}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-secondary border-2 border-border hover:border-primary/50 transition-all text-left"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            whileTap={{ scale: 0.97 }}
          >
            <TopicIcon bg={topic.bg} color={topic.color}>{topic.icon}</TopicIcon>
            <span className="text-sm font-bold font-body">{topic.label}</span>
          </motion.button>
        ))}

        {!showCustom ? (
          <motion.button
            onClick={() => setShowCustom(true)}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-accent/20 border-2 border-dashed border-primary/30 hover:border-primary/60 transition-all text-left"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: TOPICS.length * 0.06 }}
            whileTap={{ scale: 0.97 }}
          >
            <TopicIcon bg="bg-primary/8" color="text-primary">
              <Pencil className="w-[18px] h-[18px]" strokeWidth={2.2} />
            </TopicIcon>
            <span className="text-sm font-bold font-body text-primary">{t('topic.custom')}</span>
          </motion.button>
        ) : (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="space-y-2"
          >
            <input
              type="text"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder={t('topic.custom_placeholder')}
              className="w-full p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
            />
            <button
              onClick={() => custom.trim() && onSelect(custom.trim())}
              disabled={!custom.trim()}
              className="w-full py-3 rounded-2xl text-primary-foreground font-bold text-sm disabled:opacity-50 btn-3d"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
              }}
            >
              {t('topic.go')}
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default TopicPicker;
