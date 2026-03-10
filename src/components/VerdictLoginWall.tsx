import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { lovable } from '@/integrations/lovable/index';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, ExternalLink, Flame, Clock, Sparkles } from 'lucide-react';
import { isInAppBrowser, openInSystemBrowser } from '@/lib/inAppBrowser';
import WeChatShareOverlay, { isWeChatBrowser } from '@/components/WeChatShareOverlay';
import judgeCat from '@/assets/judge-cat-new.png';

const FREE_PEEK_KEY = 'verdikt-free-peek-used';

interface VerdictLoginWallProps {
  children: React.ReactNode;
}

/**
 * Wraps gated verdict content. Shows blurred content with a login overlay
 * when user is not authenticated. First-time users can skip once.
 */
const VerdictLoginWall = ({ children }: VerdictLoginWallProps) => {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [wechatOverlay, setWechatOverlay] = useState(false);
  const [skipped, setSkipped] = useState(false);

  const inApp = isInAppBrowser();
  const isWeChat = isWeChatBrowser();

  const hasUsedFreePeek = localStorage.getItem(FREE_PEEK_KEY) === 'true';
  const canSkip = !hasUsedFreePeek;

  const handleSkip = () => {
    localStorage.setItem(FREE_PEEK_KEY, 'true');
    setSkipped(true);
  };

  const handleGoogle = async () => {
    if (inApp) {
      openInSystemBrowser();
      return;
    }
    setGoogleLoading(true);
    const { error } = await lovable.auth.signInWithOAuth('google', {
      redirect_uri: window.location.href,
    });
    if (error) setGoogleLoading(false);
  };

  if (authLoading) return <>{children}</>;

  // If user is logged in or has skipped, show content
  if (user || skipped) {
    return (
      <div
        style={{
          filter: 'none',
          transition: 'filter 0.3s ease',
        }}
      >
        {children}
      </div>
    );
  }

  const benefits = [
    { icon: Flame, text: t('verdict.benefit_streak') },
    { icon: Clock, text: t('verdict.benefit_history') },
    { icon: Sparkles, text: t('verdict.benefit_judges') },
  ];

  return (
    <div className="relative">
      <AnimatePresence>
        {!user && (
          <motion.div
            key="login-wall"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 z-20 flex items-start justify-center"
            style={{ paddingTop: '40px' }}
          >
            {/* Blur overlay */}
            <div
              className="absolute inset-0"
              style={{
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                background: 'rgba(255, 251, 245, 0.4)',
              }}
            />

            {/* Login card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="relative z-10 w-full max-w-sm mx-4"
              style={{
                background: '#FFFFFF',
                borderRadius: '24px',
                boxShadow: '0 8px 40px rgba(0,0,0,0.12)',
                padding: '28px 24px',
              }}
            >
              {/* Cat avatar */}
              <div className="flex justify-center mb-4">
                <img
                  src={judgeCat}
                  alt=""
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    boxShadow: '0 4px 16px rgba(255,65,108,0.2)',
                  }}
                />
              </div>

              <p
                className="text-center font-extrabold mb-3"
                style={{
                  fontSize: '17px',
                  color: '#2C1810',
                  fontFamily: 'Nunito, sans-serif',
                  lineHeight: 1.4,
                }}
              >
                {t('verdict.login_cta')}
              </p>

              {/* Benefits */}
              <div className="flex flex-col gap-1.5 mb-5">
                {benefits.map(({ icon: Icon, text }, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#FF416C' }} />
                    <span style={{ fontSize: '13px', color: '#666', fontFamily: 'Nunito, sans-serif' }}>{text}</span>
                  </div>
                ))}
              </div>

              {/* Google sign-in or Open in Browser */}
              {inApp ? (
                <button
                  onClick={() => isWeChat ? setWechatOverlay(true) : openInSystemBrowser()}
                  className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-sm transition-colors"
                  style={{
                    background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                    color: '#FFFFFF',
                    fontFamily: 'Nunito, sans-serif',
                  }}
                >
                  <ExternalLink className="w-4 h-4" />
                  {t('auth.open_in_browser')}
                </button>
              ) : (
                <button
                  onClick={handleGoogle}
                  disabled={googleLoading}
                  className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-sm transition-colors disabled:opacity-60"
                  style={{
                    background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                    color: '#FFFFFF',
                    fontFamily: 'Nunito, sans-serif',
                  }}
                >
                  {googleLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#fff" fillOpacity="0.9"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#fff" fillOpacity="0.8"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#fff" fillOpacity="0.7"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#fff" fillOpacity="0.85"/>
                    </svg>
                  )}
                  {t('auth.google')}
                </button>
              )}

              {/* Email option */}
              <p className="text-center mt-3">
                <a
                  href="/auth"
                  className="text-xs font-semibold underline"
                  style={{ color: '#FF416C', fontFamily: 'Nunito, sans-serif' }}
                >
                  {t('verdict.login_email')}
                </a>
              </p>

              {/* Skip option (first time only) */}
              {canSkip && (
                <button
                  onClick={handleSkip}
                  className="w-full mt-3 text-center"
                  style={{
                    fontSize: '13px',
                    color: '#AAAAAA',
                    fontFamily: 'Nunito, sans-serif',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {t('verdict.skip_this_time')}
                </button>
              )}

              {/* Bottom text */}
              <p
                className="text-center mt-3"
                style={{
                  fontSize: '12px',
                  color: '#999999',
                  fontFamily: 'Nunito, sans-serif',
                }}
              >
                {t('verdict.login_quick')}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content — always rendered, blurred when not logged in */}
      <div
        style={{
          filter: user ? 'none' : 'blur(6px)',
          transition: 'filter 0.3s ease',
          pointerEvents: user ? 'auto' : 'none',
          userSelect: user ? 'auto' : 'none',
        }}
      >
        {children}
      </div>
      <WeChatShareOverlay open={wechatOverlay} onClose={() => setWechatOverlay(false)} mode="open-browser" />
    </div>
  );
};

export default VerdictLoginWall;
