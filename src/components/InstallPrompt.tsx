import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MoreVertical, PlusSquare, X, Smartphone, ChevronRight, Share2, Globe, ExternalLink } from 'lucide-react';
import { isInAppBrowser, openInSystemBrowser } from '@/lib/inAppBrowser';
import step1Img from '@/assets/install-guide/step1-menu.png';
import step2Img from '@/assets/install-guide/step2-share.png';
import step3Img from '@/assets/install-guide/step3-viewmore.jpg';
import step4Img from '@/assets/install-guide/step4-addhome.jpg';
import step5Img from '@/assets/install-guide/step5-confirm.jpg';
import chromeStep1 from '@/assets/install-guide/chrome-step1.jpg';
import chromeStep2 from '@/assets/install-guide/chrome-step2.jpg';
import chromeStep3 from '@/assets/install-guide/chrome-step3.jpg';
import chromeStep4 from '@/assets/install-guide/chrome-step4.jpg';

const VISIT_COUNT_KEY = 'verdikt-pwa-visit-count';
const DISMISS_COUNT_KEY = 'verdikt-pwa-dismiss-count';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type Platform = 'ios' | 'android' | 'macos_safari' | 'desktop';

function detectPlatform(): Platform {
  const ua = navigator.userAgent;

  // Standard iOS devices
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';

  // iPad desktop mode reports as Macintosh but is still iOS WebKit
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'ios';

  // Some iOS Safari variants can present unusual UA strings; fallback via Apple Mobile WebKit
  const isAppleMobileWebKit = /AppleWebKit/i.test(ua) && /Mobile/i.test(ua) && !/Android/i.test(ua);
  if (isAppleMobileWebKit) return 'ios';

  if (/android/i.test(ua)) return 'android';

  // macOS Safari (not Chrome/Firefox/Edge on Mac)
  if (/Macintosh/i.test(ua) && /Safari/i.test(ua) && !/Chrome|CriOS|Edg|Firefox|OPR/i.test(ua)) return 'macos_safari';

  return 'desktop';
}

function detectIOSBrowser(): 'chrome' | 'safari' {
  const ua = navigator.userAgent;
  if (/CriOS/i.test(ua)) return 'chrome';
  return 'safari';
}

const InstallPrompt = () => {
  const [show, setShow] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const platform = detectPlatform();

  const isPartnerBRoute = /\/case\/[^/]+\/side\/b/.test(window.location.pathname);

  useEffect(() => {
    // Always register the show-install-guide listener so explicit user clicks work immediately
    const showGuideHandler = () => {
      setShowGuide(true);
    };
    window.addEventListener('show-install-guide', showGuideHandler);

    // Always register beforeinstallprompt so we capture it regardless of visit count
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Auto-show banner logic (gated by visits/dismisses)
    if (!isPartnerBRoute) {
      const visits = parseInt(localStorage.getItem(VISIT_COUNT_KEY) || '0', 10) + 1;
      localStorage.setItem(VISIT_COUNT_KEY, String(visits));
      const dismissCount = parseInt(localStorage.getItem(DISMISS_COUNT_KEY) || '0', 10);

      if (dismissCount < 2 && visits >= 2 && !window.matchMedia('(display-mode: standalone)').matches) {
        if (platform === 'ios') {
          const timer = setTimeout(() => setShow(true), 2000);
          return () => {
            clearTimeout(timer);
            window.removeEventListener('beforeinstallprompt', handler);
            window.removeEventListener('show-install-guide', showGuideHandler);
          };
        }
        // For Android/desktop, the beforeinstallprompt handler above will set deferredPrompt,
        // and we show the banner when it fires
        const autoShowHandler = (e: Event) => {
          setShow(true);
        };
        window.addEventListener('beforeinstallprompt', autoShowHandler);
        return () => {
          window.removeEventListener('beforeinstallprompt', handler);
          window.removeEventListener('beforeinstallprompt', autoShowHandler);
          window.removeEventListener('show-install-guide', showGuideHandler);
        };
      }
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('show-install-guide', showGuideHandler);
    };
  }, []);

  const handleInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setShow(false);
      setDeferredPrompt(null);
    } else {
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
      {showGuide && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleDismiss} />
          <motion.div
            className="relative w-full max-w-sm mx-4 mb-6 p-6 rounded-2xl bg-card border border-border overflow-y-auto max-h-[85vh]"
            style={{ boxShadow: '0 -4px 30px rgba(0,0,0,0.2)' }}
            initial={{ y: 200, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 200, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <button
              onClick={handleDismiss}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-muted hover:bg-muted/80 transition-colors"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>

            {/* Header */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                <Smartphone className="w-7 h-7 text-primary" />
              </div>
              <p className="font-display text-lg font-extrabold text-foreground text-center">
                Install Verdikt
              </p>
              <p className="text-xs text-muted-foreground font-body text-center mt-1">
                Add to your home screen in a few easy steps
              </p>
            </div>

             {isInAppBrowser() ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary flex items-center justify-center mt-1">
                    <span className="text-xs font-display font-extrabold text-primary-foreground">!</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-body font-semibold text-foreground leading-snug mb-2">
                      You're in an in-app browser — open in your real browser first
                    </p>
                    <p className="text-xs text-muted-foreground mb-3">
                      Apps like Instagram, Facebook, and TikTok use a built-in browser that can't install PWAs. Tap below to open in Safari or Chrome.
                    </p>
                    <button
                      onClick={() => openInSystemBrowser()}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-display font-bold text-sm text-primary-foreground"
                      style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' }}
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open in browser
                    </button>
                  </div>
                </div>
                <div className="border-t border-border pt-3">
                  <p className="text-xs text-muted-foreground text-center">
                    Then follow the install steps in your browser
                  </p>
                </div>
              </div>
            ) : platform === 'ios' ? (
              detectIOSBrowser() === 'chrome' ? (
                <div className="space-y-4">
                  <ImageGuideStep
                    number={1}
                    image={chromeStep1}
                    instruction='Tap the Share icon (⬆) at the top-right of Chrome'
                    caption="It's the square with an arrow, next to the address bar"
                  />
                  <ImageGuideStep
                    number={2}
                    image={chromeStep2}
                    instruction='Tap "View More" in the share sheet'
                    caption="It's the down arrow (⌄) at the bottom-right"
                  />
                  <ImageGuideStep
                    number={3}
                    image={chromeStep3}
                    instruction='Scroll down and tap "Add to Home Screen"'
                    caption="It's in the expanded actions list below"
                  />
                  <ImageGuideStep
                    number={4}
                    image={chromeStep4}
                    instruction='Tap the blue "Add" button — done!'
                    caption="Verdikt will appear on your home screen as an app"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <ImageGuideStep
                    number={1}
                    image={step1Img}
                    instruction='Tap the ••• menu at the bottom of Safari'
                    caption="It's the three dots next to the address bar"
                  />
                  <ImageGuideStep
                    number={2}
                    image={step2Img}
                    instruction='Tap "Share" from the popup menu'
                    caption="It's the first option highlighted at the top"
                  />
                  <ImageGuideStep
                    number={3}
                    image={step3Img}
                    instruction='Tap the "View More" button in the share sheet'
                    caption="It's the down arrow (⌄) at the bottom-right"
                  />
                  <ImageGuideStep
                    number={4}
                    image={step4Img}
                    instruction='Scroll down and tap "Add to Home Screen"'
                    caption="It's at the bottom of the expanded list"
                  />
                  <ImageGuideStep
                    number={5}
                    image={step5Img}
                    instruction='Tap the blue "Add" button — done!'
                    caption="Verdikt will appear on your home screen as an app"
                  />
                </div>
              )
            ) : platform === 'macos_safari' ? (
              <div className="space-y-3">
                <GuideStep
                  number={1}
                  visual={
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/60 border border-border">
                      <Share2 className="w-5 h-5 text-foreground" />
                      <span className="text-sm font-bold text-foreground">Share</span>
                    </div>
                  }
                  instruction={"Click the Share button (⬆) in Safari's toolbar"}
                />
                <GuideStep
                  number={2}
                  visual={
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/60 border border-border">
                      <PlusSquare className="w-5 h-5 text-foreground" />
                      <span className="text-sm font-bold text-foreground">Add to Dock</span>
                    </div>
                  }
                  instruction='Click "Add to Dock" from the dropdown'
                  hint={
                    <span className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <ChevronRight className="w-3 h-3" /> Requires macOS Sonoma (14) or later
                    </span>
                  }
                />
                <GuideStep
                  number={3}
                  visual={
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 border border-primary/20">
                      <span className="text-base">✅</span>
                      <span className="text-sm font-bold text-primary">Add</span>
                    </div>
                  }
                  instruction="Click Add to confirm — that's it!"
                />
              </div>
            ) : (
              <div className="space-y-3">
                <GuideStep
                  number={1}
                  visual={
                    <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/60 border border-border">
                      <MoreVertical className="w-5 h-5 text-foreground" />
                      <span className="text-sm font-bold text-foreground">⋮ Menu</span>
                    </div>
                  }
                  instruction="Click the 3-dot menu in your browser's top-right corner"
                />
                <GuideStep
                  number={2}
                  visual={
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/60 border border-border">
                      <PlusSquare className="w-5 h-5 text-foreground" />
                      <span className="text-sm font-bold text-foreground">Install app</span>
                    </div>
                  }
                  instruction='Look for "Install app" or "Add to Home screen"'
                  hint={
                    <span className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <ChevronRight className="w-3 h-3" /> The wording varies by browser
                    </span>
                  }
                />
                <GuideStep
                  number={3}
                  visual={
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 border border-primary/20">
                      <span className="text-base">✅</span>
                      <span className="text-sm font-bold text-primary">Install</span>
                    </div>
                  }
                  instruction="Click Install to confirm — that's it!"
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

      {/* Auto-show banner */}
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

const GuideStep = ({
  number,
  visual,
  instruction,
  hint,
}: {
  number: number;
  visual: React.ReactNode;
  instruction: string;
  hint?: React.ReactNode;
}) => (
  <div className="flex items-start gap-3">
    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary flex items-center justify-center mt-1">
      <span className="text-xs font-display font-extrabold text-primary-foreground">{number}</span>
    </div>
    <div className="flex-1">
      <p className="text-sm font-body font-semibold text-foreground leading-snug mb-1.5">
        {instruction}
      </p>
      {visual}
      {hint}
    </div>
  </div>
);

const ImageGuideStep = ({
  number,
  image,
  instruction,
  caption,
}: {
  number: number;
  image: string;
  instruction: string;
  caption?: string;
}) => (
  <div className="flex items-start gap-3">
    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary flex items-center justify-center mt-1">
      <span className="text-xs font-display font-extrabold text-primary-foreground">{number}</span>
    </div>
    <div className="flex-1">
      <p className="text-sm font-body font-semibold text-foreground leading-snug mb-2">
        {instruction}
      </p>
      <img
        src={image}
        alt={instruction}
        className="w-full rounded-xl border border-border shadow-sm"
        loading="lazy"
      />
      {caption && (
        <p className="text-xs text-muted-foreground mt-1.5">{caption}</p>
      )}
    </div>
  </div>
);

export default InstallPrompt;
