import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, ArrowLeft, Loader2, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { lovable } from '@/integrations/lovable/index';
import { isInAppBrowser, openInSystemBrowser } from '@/lib/inAppBrowser';
import WeChatShareOverlay, { isWeChatBrowser } from '@/components/WeChatShareOverlay';
import judgeCat from '@/assets/judge-cat-new.png';

const LiveLoginWall = () => {
  const navigate = useNavigate();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [wechatOverlay, setWechatOverlay] = useState(false);
  const inApp = isInAppBrowser();
  const isWeChat = isWeChatBrowser();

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

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-5 py-10 relative">
      {/* Back button */}
      <button
        onClick={() => navigate('/')}
        className="absolute top-5 left-5 p-2 rounded-xl bg-secondary/60 hover:bg-secondary transition-colors"
      >
        <ArrowLeft className="w-5 h-5 text-foreground" />
      </button>

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-8"
      >
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Mic className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-3xl font-black text-foreground mb-2">Settle it live</h1>
        <p className="text-muted-foreground text-base max-w-xs mx-auto leading-relaxed">
          Tap who is speaking. Verdikt will organize both sides in real time.
        </p>
      </motion.div>

      {/* Login card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="w-full max-w-sm rounded-3xl bg-card border border-border/50 shadow-lg p-7"
      >
        <div className="flex justify-center mb-4">
          <img
            src={judgeCat}
            alt=""
            className="w-14 h-14 rounded-full object-cover"
            style={{ boxShadow: '0 4px 16px rgba(255,65,108,0.2)' }}
          />
        </div>

        <p className="text-center font-extrabold text-foreground text-base mb-1">
          Sign in to start a live session
        </p>
        <p className="text-center text-muted-foreground text-sm mb-5">
          3 free sessions per month — takes 5 seconds
        </p>

        {inApp ? (
          <button
            onClick={() => isWeChat ? setWechatOverlay(true) : openInSystemBrowser()}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-sm text-primary-foreground transition-colors"
            style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
          >
            <ExternalLink className="w-4 h-4" />
            Open in browser
          </button>
        ) : (
          <button
            onClick={handleGoogle}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-sm text-primary-foreground transition-colors disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, hsl(350 100% 65%), hsl(24 100% 57%))' }}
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
            Continue with Google
          </button>
        )}

        <p className="text-center mt-3">
          <a href="/auth" className="text-xs font-semibold underline text-primary">
            Sign in with email instead
          </a>
        </p>
      </motion.div>

      <WeChatShareOverlay open={wechatOverlay} onClose={() => setWechatOverlay(false)} mode="open-browser" />
    </div>
  );
};

export default LiveLoginWall;
