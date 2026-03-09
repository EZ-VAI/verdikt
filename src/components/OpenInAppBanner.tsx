import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Smartphone } from 'lucide-react';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useLanguage } from '@/contexts/LanguageContext';

/**
 * Detects if the PWA is installed using getInstalledRelatedApps (Android Chrome)
 * or display-mode: standalone.
 */
async function isPWAInstalled(): Promise<boolean> {
  // Check standalone mode first
  if (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true
  ) {
    return true;
  }

  // Android Chrome: check related apps
  if ('getInstalledRelatedApps' in navigator) {
    try {
      const apps = await (navigator as any).getInstalledRelatedApps();
      if (apps && apps.length > 0) return true;
    } catch {
      // Not supported or failed
    }
  }

  return false;
}

function isWeChatBrowser(): boolean {
  return /MicroMessenger/i.test(navigator.userAgent);
}

/**
 * Shows a banner prompting users to open the current link in the PWA.
 * On Android with installed PWA: attempts to open in app directly.
 * In WeChat: shows guidance to open in external browser first.
 */
const OpenInAppBanner = () => {
  const [show, setShow] = useState(false);
  const [mode, setMode] = useState<'open' | 'wechat' | 'install'>('open');
  const { triggerInstall } = useInstallPrompt();
  const { t } = useLanguage();

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) return;

    const isRelevantPath = /^\/case\/[^/]+\/(side\/[ab]|result)$/.test(window.location.pathname);
    if (!isRelevantPath) return;

    const dismissed = sessionStorage.getItem('verdikt-open-in-app-dismissed');
    if (dismissed) return;

    // Determine mode
    if (isWeChatBrowser()) {
      setMode('wechat');
      const timer = setTimeout(() => setShow(true), 1500);
      return () => clearTimeout(timer);
    }

    // Check if PWA is installed
    isPWAInstalled().then((installed) => {
      setMode(installed ? 'open' : 'install');
      setTimeout(() => setShow(true), 1500);
    });
  }, []);

  const handleOpenInApp = async () => {
    if (mode === 'wechat') {
      // Can't do anything in WeChat — just show the guidance
      // The UI already shows the WeChat instructions
      return;
    }

    if (mode === 'open') {
      // PWA is (likely) installed — try to trigger it by navigating to the same URL.
      // With launch_handler: navigate-existing, Android Chrome should open the PWA.
      const currentUrl = window.location.href;
      setShow(false);

      // Use a small delay then navigate — on Android Chrome with an installed PWA
      // and launch_handler, this triggers opening in the app.
      window.location.href = currentUrl;
      return;
    }

    // mode === 'install' — not installed, show install guidance
    setShow(false);
    await triggerInstall();
  };

  const handleDismiss = () => {
    sessionStorage.setItem('verdikt-open-in-app-dismissed', 'true');
    setShow(false);
  };

  // WeChat overlay: full screen guidance to open in external browser
  if (mode === 'wechat' && show) {
    return (
      <AnimatePresence>
        <motion.div
          className="fixed inset-0 z-[200] bg-black/60 flex flex-col items-end pt-4 pr-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleDismiss}
        >
          {/* Arrow pointing to top-right (WeChat "more" button) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col items-end gap-3 mr-2"
          >
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <path d="M20 35V8M20 8L10 18M20 8L30 18" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="bg-white rounded-2xl p-4 max-w-[260px] text-center">
              <p className="text-sm font-bold text-foreground mb-1">
                {t('share.wechat_open_browser') || 'Tap ··· then "Open in Browser"'}
              </p>
              <p className="text-xs text-muted-foreground">
                {t('share.wechat_open_browser_desc') || 'Then you can open or install the Verdikt app'}
              </p>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed top-0 left-0 right-0 z-[100] px-4 pt-3"
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -80, opacity: 0 }}
          transition={{ type: 'spring', damping: 22, stiffness: 260 }}
        >
          <div
            className="max-w-sm mx-auto p-3.5 rounded-2xl flex items-center gap-3 bg-card border border-border"
            style={{ boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }}
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center bg-primary">
              <Smartphone className="w-5 h-5 text-primary-foreground" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-sm text-foreground">
                {mode === 'open'
                  ? (t('banner.open_in_app') || 'Open in Verdikt app')
                  : (t('banner.install_app') || 'Install Verdikt app')}
              </p>
              <p className="font-body text-xs text-muted-foreground">
                {mode === 'open'
                  ? (t('banner.open_in_app_desc') || 'View this in the app')
                  : (t('banner.install_app_desc') || 'Add to home screen for the best experience')}
              </p>
            </div>

            <button
              onClick={handleOpenInApp}
              className="flex-shrink-0 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold"
            >
              {mode === 'open' ? (t('banner.open') || 'Open') : (t('banner.install') || 'Install')}
            </button>

            <button onClick={handleDismiss} className="flex-shrink-0 p-1">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OpenInAppBanner;
