import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Smartphone } from 'lucide-react';

/**
 * Shows a banner prompting users to open the current link in the PWA.
 * Only shows on partner sharing routes (/case/:token/side/:side) or verdict routes.
 */
const OpenInAppBanner = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Only show if NOT already in standalone mode (i.e. user is in browser)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as any).standalone === true;

    if (isStandalone) return; // Already in the app

    // Check if the path is a partner link or verdict link
    const isRelevantPath = /^\/case\/[^/]+\/(side\/[ab]|result)$/.test(window.location.pathname);
    if (!isRelevantPath) return;

    // Check if user has previously dismissed this banner in this session
    const dismissed = sessionStorage.getItem('verdikt-open-in-app-dismissed');
    if (dismissed) return;

    // Show after a short delay for any user visiting via browser
    // The PWA may not be installed but this provides awareness
    const timer = setTimeout(() => setShow(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleOpenInApp = () => {
    // Try to trigger PWA by navigating to the same URL
    // On Android, if PWA is installed with matching scope, it may intercept
    // On iOS, PWAs don't support URL interception, so we just inform
    window.location.href = window.location.href;
    setShow(false);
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
            className="max-w-sm mx-auto p-3.5 rounded-2xl flex items-center gap-3"
            style={{
              background: '#FFFBF5',
              border: '1.5px solid #FFE0D0',
              boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
            }}
          >
            <div
              className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
            >
              <Smartphone className="w-5 h-5 text-white" />
            </div>

            <div className="flex-1 min-w-0">
              <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 14, color: '#1A1A1A' }}>
                Open in Verdikt app?
              </p>
              <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 11, color: '#999' }}>
                For a better experience
              </p>
            </div>

            <button
              onClick={handleOpenInApp}
              className="flex-shrink-0 px-4 py-2 rounded-xl text-white text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)', fontFamily: 'Nunito, sans-serif' }}
            >
              Open
            </button>

            <button onClick={handleDismiss} className="flex-shrink-0 p-1">
              <X className="w-4 h-4" style={{ color: '#CCC' }} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OpenInAppBanner;
