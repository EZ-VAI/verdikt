import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const VISIT_COUNT_KEY = 'verdikt-pwa-visit-count';
const DISMISS_COUNT_KEY = 'verdikt-pwa-dismiss-count';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const InstallPrompt = () => {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Track visits
    const visits = parseInt(localStorage.getItem(VISIT_COUNT_KEY) || '0', 10) + 1;
    localStorage.setItem(VISIT_COUNT_KEY, String(visits));

    // Don't show if dismissed twice or fewer than 2 visits
    const dismissCount = parseInt(localStorage.getItem(DISMISS_COUNT_KEY) || '0', 10);
    if (dismissCount >= 2 || visits < 2) return;

    // Check if already installed (standalone mode)
    if (window.matchMedia('(display-mode: standalone)').matches) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShow(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // For iOS (no beforeinstallprompt), show manual prompt
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as any).MSStream;
    if (isIOS) {
      // Show after a short delay on iOS
      const timer = setTimeout(() => setShow(true), 2000);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('beforeinstallprompt', handler);
      };
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShow(false);
      }
      setDeferredPrompt(null);
    } else {
      // iOS fallback — just dismiss with a hint
      setShow(false);
    }
  }, [deferredPrompt]);

  const handleDismiss = useCallback(() => {
    const count = parseInt(localStorage.getItem(DISMISS_COUNT_KEY) || '0', 10) + 1;
    localStorage.setItem(DISMISS_COUNT_KEY, String(count));
    setShow(false);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed bottom-0 left-0 right-0 z-[90] px-4 pb-4"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        >
          <div
            className="w-full max-w-sm mx-auto p-5 flex flex-col gap-3"
            style={{
              background: '#FFFFFF',
              borderRadius: '16px 16px 12px 12px',
              boxShadow: '0 -4px 30px rgba(0,0,0,0.12)',
            }}
          >
            <p
              style={{
                fontFamily: 'Nunito, sans-serif',
                fontWeight: 700,
                fontSize: '16px',
                color: '#1A1A1A',
                textAlign: 'center',
              }}
            >
              Add Verdikt to your home screen
            </p>

            <div className="flex gap-3">
              <button
                onClick={handleDismiss}
                className="flex-1 font-semibold"
                style={{
                  height: '44px',
                  borderRadius: '999px',
                  fontSize: '15px',
                  color: '#999',
                  background: '#F5F5F5',
                }}
              >
                Maybe later
              </button>
              <button
                onClick={handleInstall}
                className="flex-1 font-bold text-white"
                style={{
                  height: '44px',
                  borderRadius: '999px',
                  fontSize: '15px',
                  background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
                }}
              >
                Install
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default InstallPrompt;
