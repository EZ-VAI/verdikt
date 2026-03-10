import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, ChevronDown, ChevronUp } from 'lucide-react';
import { lovable } from '@/integrations/lovable/index';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { isInAppBrowser, openInSystemBrowser } from '@/lib/inAppBrowser';
import WeChatShareOverlay, { isWeChatBrowser } from '@/components/WeChatShareOverlay';
import { Loader2, ExternalLink } from 'lucide-react';

const SIDE_A_COLOR = '#FF416C';
const SIDE_B_COLOR = '#9B7FE8';
const BODY_COLOR = '#555555';

const cardStyle = {
  background: '#FFFFFF',
  borderRadius: '24px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
  padding: '20px',
};

interface FullStoriesSectionProps {
  sideAStory: string | null;
  sideBStory: string | null;
  sideAName: string;
  sideBName: string;
}

const FullStoriesSection = ({ sideAStory, sideBStory, sideAName, sideBName }: FullStoriesSectionProps) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [expandedSide, setExpandedSide] = useState<'a' | 'b' | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [wechatOverlay, setWechatOverlay] = useState(false);

  const inApp = isInAppBrowser();
  const isWeChat = isWeChatBrowser();

  const handleGoogle = async () => {
    if (inApp) {
      if (isWeChat) { setWechatOverlay(true); return; }
      openInSystemBrowser();
      return;
    }
    setGoogleLoading(true);
    const { error } = await lovable.auth.signInWithOAuth('google', {
      redirect_uri: window.location.href,
    });
    if (error) setGoogleLoading(false);
  };

  if (!sideAStory && !sideBStory) return null;

  // Logged in — show expandable stories
  if (user) {
    return (
      <div className="flex flex-col gap-3">
        {[
          { side: 'a' as const, name: sideAName, story: sideAStory, color: SIDE_A_COLOR },
          { side: 'b' as const, name: sideBName, story: sideBStory, color: SIDE_B_COLOR },
        ].filter(s => s.story).map(({ side, name, story, color }) => (
          <div key={side} style={cardStyle}>
            <button
              onClick={() => setExpandedSide(expandedSide === side ? null : side)}
              className="w-full flex items-center justify-between"
            >
              <p style={{
                fontSize: '13px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color,
                fontWeight: 700,
                fontFamily: 'Nunito, sans-serif',
              }}>
                {t('result.side_a_story').replace('{name}', name)}
              </p>
              {expandedSide === side ? (
                <ChevronUp className="w-4 h-4" style={{ color }} />
              ) : (
                <ChevronDown className="w-4 h-4" style={{ color }} />
              )}
            </button>
            {expandedSide === side && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-3"
                style={{ fontSize: '14px', color: BODY_COLOR, lineHeight: 1.7, fontFamily: 'Nunito, sans-serif' }}
              >
                {story}
              </motion.p>
            )}
          </div>
        ))}
      </div>
    );
  }

  // Not logged in — blurred teaser with login prompt
  return (
    <div className="relative overflow-hidden rounded-3xl">
      {/* Blurred preview */}
      <div style={{ filter: 'blur(6px)', pointerEvents: 'none', userSelect: 'none' }}>
        {[
          { name: sideAName, story: sideAStory, color: SIDE_A_COLOR },
          { name: sideBName, story: sideBStory, color: SIDE_B_COLOR },
        ].filter(s => s.story).map(({ name, story, color }, i) => (
          <div key={i} style={{ ...cardStyle, marginBottom: '12px' }}>
            <p style={{
              fontSize: '13px',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color,
              fontWeight: 700,
              fontFamily: 'Nunito, sans-serif',
              marginBottom: '8px',
            }}>
              {name}
            </p>
            <p style={{ fontSize: '14px', color: BODY_COLOR, lineHeight: 1.7, fontFamily: 'Nunito, sans-serif' }}>
              {(story || '').slice(0, 200)}...
            </p>
          </div>
        ))}
      </div>

      {/* Login overlay */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        style={{ background: 'rgba(255,251,245,0.6)' }}
      >
        <Lock className="w-5 h-5 mb-2" style={{ color: SIDE_B_COLOR }} />
        <p
          className="text-center font-bold mb-1"
          style={{ fontSize: '15px', color: '#2C1810', fontFamily: 'Nunito, sans-serif' }}
        >
          {t('verdict.login_stories_cta')}
        </p>
        <p
          className="text-center mb-4 px-6"
          style={{ fontSize: '12px', color: '#999', fontFamily: 'Nunito, sans-serif' }}
        >
          {t('verdict.login_stories_desc')}
        </p>

        {inApp ? (
          <button
            onClick={() => isWeChat ? setWechatOverlay(true) : openInSystemBrowser()}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm"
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
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm disabled:opacity-60"
            style={{
              background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
              color: '#FFFFFF',
              fontFamily: 'Nunito, sans-serif',
            }}
          >
            {googleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#fff" fillOpacity="0.9"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#fff" fillOpacity="0.8"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#fff" fillOpacity="0.7"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#fff" fillOpacity="0.85"/>
              </svg>
            )}
            {t('auth.google')}
          </button>
        )}

        <a
          href="/auth"
          className="mt-2 text-xs font-semibold underline"
          style={{ color: '#FF416C', fontFamily: 'Nunito, sans-serif' }}
        >
          {t('verdict.login_email')}
        </a>
      </div>
      <WeChatShareOverlay open={wechatOverlay} onClose={() => setWechatOverlay(false)} mode="open-browser" />
    </div>
  );
};

export default FullStoriesSection;
