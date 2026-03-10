import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { safeGoBack } from '@/lib/navigation';
import { motion } from 'framer-motion';
import { Mail, Loader2, ArrowLeft, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { isInAppBrowser, openInSystemBrowser } from '@/lib/inAppBrowser';
import WeChatShareOverlay, { isWeChatBrowser } from '@/components/WeChatShareOverlay';

const Auth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { user } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [wechatOverlay, setWechatOverlay] = useState(false);
  const isWeChat = isWeChatBrowser();

  useEffect(() => {
    if (user) navigate('/history');
  }, [user]);

  const handleEmailAuth = async () => {
    if (!email || !password) return;
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast({ title: t('auth.check_email') });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/history');
      }
    } catch (e: any) {
      toast({ title: e.message || t('error.something_wrong'), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const inApp = isInAppBrowser();

  const handleGoogleAuth = async () => {
    if (inApp) {
      openInSystemBrowser();
      return;
    }
    const { error } = await lovable.auth.signInWithOAuth('google', {
      redirect_uri: window.location.origin,
    });
    if (error) {
      toast({ title: (error as any).message || t('error.something_wrong'), variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#FFFBF5' }}>
      <div className="max-w-md mx-auto w-full px-6 pt-8">
        <button onClick={() => safeGoBack(navigate)} className="p-2 rounded-xl bg-white border border-border mb-6" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
          <ArrowLeft className="w-5 h-5" style={{ color: '#2C1810' }} />
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-black" style={{ color: '#2C1810' }}>
              {mode === 'login' ? t('auth.login') : t('auth.signup')}
            </h1>
            <p className="text-sm mt-1" style={{ color: '#999' }}>
              {t('auth.subtitle')}
            </p>
          </div>

          {/* Google */}
          {inApp ? (
            <button
              onClick={() => isWeChat ? setWechatOverlay(true) : openInSystemBrowser()}
              className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-white border-2 border-border font-bold text-sm transition-colors hover:border-primary/50"
              style={{ color: '#2C1810' }}
            >
              <ExternalLink className="w-5 h-5" />
              {t('auth.open_in_browser')}
            </button>
          ) : (
            <button
              onClick={handleGoogleAuth}
              className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-white border-2 border-border font-bold text-sm transition-colors hover:border-primary/50"
              style={{ color: '#2C1810' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
              {t('auth.google')}
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">{t('auth.or')}</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Email form */}
          <div className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.email_placeholder')}
              className="w-full p-3 rounded-xl bg-white border-2 border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.password_placeholder')}
              className="w-full p-3 rounded-xl bg-white border-2 border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              onClick={handleEmailAuth}
              disabled={loading || !email || !password}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-white font-bold text-sm disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              {mode === 'login' ? t('auth.login') : t('auth.signup')}
            </button>
          </div>

          <p className="text-center text-sm" style={{ color: '#999' }}>
            {mode === 'login' ? t('auth.no_account') : t('auth.have_account')}{' '}
            <button
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="font-bold underline"
              style={{ color: '#FF416C' }}
            >
              {mode === 'login' ? t('auth.signup') : t('auth.login')}
            </button>
          </p>
        </motion.div>
      </div>
      <WeChatShareOverlay open={wechatOverlay} onClose={() => setWechatOverlay(false)} mode="open-browser" />
    </div>
  );
};

export default Auth;
