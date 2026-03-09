import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import judgeCat from '@/assets/judge-cat-new.png';

interface CatLongTextReactionProps {
  charCount: number;
  threshold?: number;
}

/**
 * Animation 2: Cat surprised reaction when text exceeds threshold (200 chars).
 * Shows once per threshold crossing with a "surprised" tilt + speech bubble.
 */
const CatLongTextReaction = ({ charCount, threshold = 200 }: CatLongTextReactionProps) => {
  const [triggered, setTriggered] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const hasTriggered = useRef(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (charCount >= threshold && !hasTriggered.current) {
      hasTriggered.current = true;
      setTriggered(true);
      setShowBubble(true);

      // Hide bubble after 2.5s
      const timer = setTimeout(() => setShowBubble(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [charCount, threshold]);

  if (!triggered) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: -4,
        right: -4,
        pointerEvents: 'none',
        zIndex: 10,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 4,
      }}
    >
      {/* Speech bubble */}
      <div
        className="cat-long-text-bubble"
        style={{
          fontSize: 11,
          fontFamily: 'Nunito, sans-serif',
          fontWeight: 700,
          color: '#2C1810',
          background: '#FFF',
          borderRadius: 8,
          padding: '3px 8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          whiteSpace: 'nowrap',
          opacity: showBubble ? 1 : 0,
          transition: 'opacity 0.2s ease',
        }}
      >
        {t('cat.long_text')}
      </div>

      {/* Cat head */}
      <div className="cat-surprised-head">
        <img
          src={judgeCat}
          alt=""
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            objectFit: 'cover',
          }}
        />
      </div>
    </div>
  );
};

export default CatLongTextReaction;
