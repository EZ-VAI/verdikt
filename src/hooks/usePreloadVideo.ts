import { useEffect } from 'react';

/**
 * Preloads a video asset so it's instantly available from cache when needed.
 * Uses both <link rel="preload"> and fetch() warm-up for maximum compatibility.
 */
export function usePreloadVideo(src: string | undefined) {
  useEffect(() => {
    if (!src) return;

    // 1. Inject <link rel="preload"> for browser-level prioritisation
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'video';
    link.href = src;
    document.head.appendChild(link);

    // 2. Warm fetch cache so the video bytes are already in memory
    const controller = new AbortController();
    fetch(src, { cache: 'force-cache', signal: controller.signal }).catch(() => {});

    return () => {
      controller.abort();
      link.remove();
    };
  }, [src]);
}
