import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share, MoreVertical, PlusSquare, X } from 'lucide-react';

const VISIT_COUNT_KEY = 'verdikt-pwa-visit-count';
const DISMISS_COUNT_KEY = 'verdikt-pwa-dismiss-count';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type Platform = 'ios' | 'android' | 'desktop';

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

const InstallPrompt = () => {
  const [show, setShow] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const platform = detectPlatform();

  // Suppress install prompt on Partner B's writing page — they should participate frictionlessly
  const isPartnerBRoute = /\/case\/[^/]+\/side\/b/.test(window.location.pathname);

  useEffect(() => {
    if (isPartnerBRoute) return; // Never auto-show for Partner B

    const visits = parseInt(localStorage.getItem(VISIT_COUNT_KEY) || '0', 10) + 1;
    localStorage.setItem(VISIT_COUNT_KEY, String(visits));

    const dismissCount = parseInt(localStorage.getItem(DISMISS_COUNT_KEY) || '0', 10);
    if (dismissCount >= 2 || visits < 2) return;
    if (window.matchMedia('(display-mode: standalone)').matches) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShow(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    const showGuideHandler = () => {
      setShow(true);
      setShowGuide(true);
    };
    window.addEventListener('show-install-guide', showGuideHandler);

    // iOS / fallback — show manual guide prompt
    if (platform === 'ios') {
      const timer = setTimeout(() => setShow(true), 2000);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('beforeinstallprompt', handler);
        window.removeEventListener('show-install-guide', showGuideHandler);
      };
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('show-install-guide', showGuideHandler);
    };
  }, []); // remove platform dep so listener is always registered on mount

  const handleInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setShow(false);
      setDeferredPrompt(null);
    } else {
      // No native prompt — show step-by-step guide
      setShowGuide(true);
    }
  }, [deferredPrompt]);

  const handleDismiss = useCallback(() => {
    const count = parseInt(localStorage.getItem(DISMISS_COUNT_KEY) || '0', 10) + 1;
    localStorage.setItem(DISMISS_COUNT_KEY, String(count));
    setShow(false);
    setShowGuide(false);
  }, []);

  return (
    <AnimatePresence>
      {/* Step-by-step guide overlay */}
      {showGuide && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/50" onClick={handleDismiss} />
          <motion.div
            className="relative w-full max-w-sm mx-4 mb-6 p-6 rounded-2xl bg-card border border-border"
            style={{ boxShadow: '0 -4px 30px rgba(0,0,0,0.15)' }}
            initial={{ y: 200, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 200, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <button
              onClick={handleDismiss}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-muted"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>

            <p className="font-display text-lg font-extrabold text-foreground text-center mb-1">
              Install Verdikt
            </p>
            <p className="text-xs text-muted-foreground font-body text-center mb-5">
              Get the full app experience
            </p>

            {platform === 'ios' ? (
              <div className="space-y-4">
                <Step
                  number={1}
                  icon={<Share className="w-5 h-5 text-primary" />}
                  text={<>Tap the <strong>Share</strong> button in Safari's toolbar</>}
                />
                <Step
                  number={2}
                  icon={<PlusSquare className="w-5 h-5 text-primary" />}
                  text={<>Scroll down and tap <strong>"Add to Home Screen"</strong></>}
                />
                <Step
                  number={3}
                  icon={<span className="text-lg">✅</span>}
                  text={<>Tap <strong>"Add"</strong> — done!</>}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <Step
                  number={1}
                  icon={<MoreVertical className="w-5 h-5 text-primary" />}
                  text={<>Tap the <strong>⋮ menu</strong> in your browser</>}
                />
                <Step
                  number={2}
                  icon={<PlusSquare className="w-5 h-5 text-primary" />}
                  text={<>Tap <strong>"Add to Home screen"</strong> or <strong>"Install app"</strong></>}
                />
                <Step
                  number={3}
                  icon={<span className="text-lg">✅</span>}
                  text={<>Confirm — done!</>}
                />
              </div>
            )}

            <button
              onClick={handleDismiss}
              className="mt-6 w-full h-11 rounded-full font-display font-bold text-sm text-primary-foreground"
              style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' }}
            >
              Got it!
            </button>
          </motion.div>
        </motion.div>
      )}

      {/* Initial banner */}
      {show && !showGuide && (
        <motion.div
          className="fixed bottom-0 left-0 right-0 z-[90] px-4 pb-4"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        >
          <div
            className="w-full max-w-sm mx-auto p-5 flex flex-col gap-3 bg-card border border-border"
            style={{
              borderRadius: '16px 16px 12px 12px',
              boxShadow: '0 -4px 30px rgba(0,0,0,0.12)',
            }}
          >
            <p className="font-display text-base font-extrabold text-foreground text-center">
              📱 Add Verdikt to your home screen
            </p>

            <div className="flex gap-3">
              <button
                onClick={handleDismiss}
                className="flex-1 h-11 rounded-full text-sm font-display font-semibold text-muted-foreground bg-muted"
              >
                Maybe later
              </button>
              <button
                onClick={handleInstall}
                className="flex-1 h-11 rounded-full text-sm font-display font-bold text-primary-foreground"
                style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' }}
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

const Step = ({ number, icon, text }: { number: number; icon: React.ReactNode; text: React.ReactNode }) => (
  <div className="flex items-start gap-3">
    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
      {icon}
    </div>
    <div className="flex-1 pt-1">
      <p className="text-sm font-body text-foreground leading-snug">
        <span className="font-display font-extrabold text-primary mr-1">{number}.</span>
        {text}
      </p>
    </div>
  </div>
);

export default InstallPrompt;
