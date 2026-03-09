import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import judgeCat from '@/assets/judge-cat-new.png';

interface CatLopsidedReactionProps {
  winnerPercent: number;
  show: boolean;
}

/**
 * Animation 4: Cat slow head shake next to score pill when 80%+ split.
 * After head shake finishes, "not even close" text fades in.
 */
const CatLopsidedReaction = ({ winnerPercent, show }: CatLopsidedReactionProps) => {
  const [showLabel, setShowLabel] = useState(false);
  const { t } = useLanguage();

  const isLopsided = winnerPercent >= 80;

  useEffect(() => {
    if (!show || !isLopsided) return;
    // Head shake animation is 1.6s (0.4s × 4 half-swings), show label after
    const timer = setTimeout(() => setShowLabel(true), 1800);
    return () => clearTimeout(timer);
  }, [show, isLopsided]);

  if (!show || !isLopsided) return null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        pointerEvents: 'none',
        marginTop: 4,
        justifyContent: 'center',
      }}
    >
      <div className="cat-head-shake">
        <img
          src={judgeCat}
          alt=""
          style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            objectFit: 'cover',
          }}
        />
      </div>
      <span
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: '#999999',
          fontFamily: 'Nunito, sans-serif',
          opacity: showLabel ? 1 : 0,
          transition: 'opacity 0.2s ease',
        }}
      >
        {t('cat.lopsided')}
      </span>
    </div>
  );
};

export default CatLopsidedReaction;
