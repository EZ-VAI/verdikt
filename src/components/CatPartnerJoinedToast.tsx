import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import judgeCat from '@/assets/judge-cat-new.png';

interface CatPartnerJoinedToastProps {
  show: boolean;
  onDone?: () => void;
}

/**
 * Animation 3: Cat bounce toast when partner joins.
 * Slides in from top, cat does a quick bounce, stays 3s, slides back up.
 */
const CatPartnerJoinedToast = ({ show, onDone }: CatPartnerJoinedToastProps) => {
  const [visible, setVisible] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (!show) return;
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, 3500);
    return () => clearTimeout(timer);
  }, [show, onDone]);

  if (!show && !visible) return null;

  return (
    <div
      className="cat-partner-toast"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        padding: '12px 16px',
        transform: visible ? 'translateY(0)' : 'translateY(-120%)',
        transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: '#FFFFFF',
          borderRadius: 16,
          padding: '10px 16px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
          maxWidth: 300,
        }}
      >
        <div className={visible ? 'cat-bounce-perk' : ''}>
          <img
            src={judgeCat}
            alt=""
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              objectFit: 'cover',
            }}
          />
        </div>
        <span
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: '#2C1810',
            fontFamily: 'Nunito, sans-serif',
          }}
        >
          {t('cat.partner_joined')}
        </span>
      </div>
    </div>
  );
};

export default CatPartnerJoinedToast;
