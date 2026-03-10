/**
 * Detects if the current browser is an in-app webview
 * (e.g. Instagram, WeChat, LINE, Facebook, iMessage preview, etc.)
 * Google blocks OAuth from these user agents.
 */
export function isInAppBrowser(): boolean {
  const ua = navigator.userAgent || '';
  const inAppPatterns = [
    /FBAN|FBAV/i,         // Facebook
    /Instagram/i,          // Instagram
    /MicroMessenger/i,     // WeChat
    /LINE/i,               // LINE
    /Twitter/i,            // Twitter/X
    /Snapchat/i,           // Snapchat
    /BytedanceWebview/i,   // TikTok
    /musical_ly/i,         // TikTok (old)
    /LinkedInApp/i,        // LinkedIn
    /DingTalk/i,           // DingTalk
    /Weibo/i,              // Weibo
  ];

  // iOS: Check for non-Safari webviews
  // Safari has "Safari" in UA, in-app browsers usually don't
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  if (isIOS && /AppleWebKit/.test(ua) && !/Safari/.test(ua)) {
    return true;
  }

  return inAppPatterns.some((pattern) => pattern.test(ua));
}

/**
 * Attempts to open the current page in the system browser.
 * Different strategies for different in-app browsers.
 */
export function openInSystemBrowser(url?: string): void {
  const targetUrl = url || window.location.href;
  const ua = navigator.userAgent || '';

  // Android: Use intent URL to force system browser
  if (/android/i.test(ua)) {
    window.location.href = `intent://${targetUrl.replace(/^https?:\/\//, '')}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
    return;
  }

  // iOS: Try multiple strategies
  // Strategy 1: Use universal link trick — open via a redirect page
  // Strategy 2: window.open with _system (works in some webviews)
  // Strategy 3: Copy URL and show instructions

  // Try window.open first (works in iMessage, some others)
  const win = window.open(targetUrl, '_blank');
  
  // If window.open was blocked or returned null, guide user to copy URL
  if (!win) {
    // Try location.href as last resort
    window.location.href = targetUrl;
  }
}

/**
 * If the PWA is installed, try to open the current URL in the installed PWA.
 * Uses the registered protocol handler or service worker scope.
 */
export function openInInstalledApp(url?: string): void {
  const targetUrl = url || window.location.href;
  
  // If already in standalone mode, no need to redirect
  if (window.matchMedia('(display-mode: standalone)').matches) return;
  if ((window.navigator as any).standalone === true) return;

  // On mobile browsers, navigating to the URL when PWA is installed
  // will trigger the "open in app" behavior via launch_handler
  window.location.href = targetUrl;
}
