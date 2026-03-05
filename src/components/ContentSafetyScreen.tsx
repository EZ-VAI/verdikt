import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const ContentSafetyScreen = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center space-y-6">
        <ShieldAlert className="w-16 h-16 mx-auto text-destructive" />
        <h1 className="font-display text-xl font-bold">
          {t('safety.text')}
        </h1>
        <p className="text-sm text-muted-foreground font-body">
          {t('safety.text').includes('please reach out') ? 'If you\'re not safe, please reach out.' : ''}
        </p>
        <div className="p-4 rounded-2xl bg-secondary border-2 border-border">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
            National Domestic Violence Hotline
          </p>
          <a
            href="tel:1-800-799-7233"
            className="text-lg font-display font-bold text-primary"
          >
            1-800-799-7233
          </a>
        </div>
        <button
          onClick={() => navigate('/')}
          className="w-full py-4 rounded-2xl text-white font-bold text-base"
          style={{
            background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
          }}
        >
          {t('safety.button')}
        </button>
      </div>
    </div>
  );
};

export default ContentSafetyScreen;
