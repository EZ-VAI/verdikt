import { motion } from 'framer-motion';
import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

import topicDinner from '@/assets/topics/topic-dinner.png';
import topicReply from '@/assets/topics/topic-reply.png';
import topicApology from '@/assets/topics/topic-apology.png';
import topicJoke from '@/assets/topics/topic-joke.png';
import topicForgot from '@/assets/topics/topic-forgot.png';
import topicCustom from '@/assets/topics/topic-custom.png';

interface TopicPickerProps {
  onSelect: (topic: string) => void;
}

const TopicPicker = ({ onSelect }: TopicPickerProps) => {
  const [custom, setCustom] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const { t } = useLanguage();

  const TOPICS = [
    { label: t('topic.dinner'), icon: topicDinner },
    { label: t('topic.text'), icon: topicReply },
    { label: t('topic.lazy'), icon: topicApology },
    { label: t('topic.outfit'), icon: topicJoke },
    { label: t('topic.forgot'), icon: topicForgot },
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

      <div className="grid grid-cols-1 gap-2">
        {TOPICS.map((topic, i) => (
          <motion.button
            key={topic.label}
            onClick={() => onSelect(topic.label)}
            className="flex items-center gap-3.5 px-3 py-2.5 rounded-2xl bg-secondary border-2 border-border hover:border-primary/50 transition-all text-left"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            whileTap={{ scale: 0.97 }}
          >
            <img src={topic.icon} alt="" className="w-11 h-11 rounded-full shrink-0 object-cover" />
            <span className="text-sm font-bold font-body">{topic.label}</span>
          </motion.button>
        ))}

        {!showCustom ? (
          <motion.button
            onClick={() => setShowCustom(true)}
            className="flex items-center gap-3.5 px-3 py-2.5 rounded-2xl bg-accent/20 border-2 border-dashed border-primary/30 hover:border-primary/60 transition-all text-left"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: TOPICS.length * 0.06 }}
            whileTap={{ scale: 0.97 }}
          >
            <img src={topicCustom} alt="" className="w-11 h-11 rounded-full shrink-0 object-cover" />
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
