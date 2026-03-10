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
 * On iOS in-app browsers, window.open usually works.
 */
export function openInSystemBrowser(): void {
  const url = window.location.href;
  // Try intent URL for Android
  if (/android/i.test(navigator.userAgent)) {
    window.location.href = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;end`;
    return;
  }
  // Fallback: just open (on iOS this sometimes opens Safari)
  window.open(url, '_blank');
}
