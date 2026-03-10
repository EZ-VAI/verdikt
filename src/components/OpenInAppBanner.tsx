import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Smartphone } from 'lucide-react';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

/**
 * Shows a banner prompting users to open in the installed PWA or install it.
 * Only shows on partner sharing routes when NOT already in standalone mode.
 */
const OpenInAppBanner = () => {
  const [show, setShow] = useState(false);
  const { canInstall, isInstalled, triggerInstall } = useInstallPrompt();

  useEffect(() => {
    // Don't show if already in standalone / installed PWA
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if ((window.navigator as any).standalone === true) return;

    // Only on partner/result routes
    const isRelevantPath = /^\/case\/[^/]+\/(side\/[ab]|result)$/.test(window.location.pathname);
    if (!isRelevantPath) return;

    const dismissed = sessionStorage.getItem('verdikt-open-in-app-dismissed');
    if (dismissed) return;

    // Show if PWA is installed (to offer "Open in App") or if install prompt available
    if (!isInstalled && !canInstall) return;

    const timer = setTimeout(() => setShow(true), 1500);
    return () => clearTimeout(timer);
  }, [isInstalled, canInstall]);

  const handleAction = async () => {
    setShow(false);
    if (isInstalled) {
      // PWA is installed — navigate to same URL which triggers launch_handler
      // to open in the installed app
      window.location.href = window.location.href;
    } else {
      await triggerInstall();
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem('verdikt-open-in-app-dismissed', 'true');
    setShow(false);
  };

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
                {isInstalled ? 'Open in Verdikt' : 'Install Verdikt'}
              </p>
              <p className="font-body text-xs text-muted-foreground">
                {isInstalled ? 'Continue in the app' : 'Add to home screen for the best experience'}
              </p>
            </div>

            <button
              onClick={handleAction}
              className="flex-shrink-0 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold"
            >
              {isInstalled ? 'Open' : 'Install'}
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
