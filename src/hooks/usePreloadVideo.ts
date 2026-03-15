import { useEffect } from 'react';

const warmedVideoSrcSet = new Set<string>();

/**
 * Preloads a video asset so it's instantly available from cache when needed.
 * Uses both <link rel="preload"> and fetch() warm-up for maximum compatibility.
 */
export function usePreloadVideo(src: string | undefined) {
  useEffect(() => {
    if (!src || warmedVideoSrcSet.has(src)) return;

    warmedVideoSrcSet.add(src);

    const existingLink = document.querySelector(`link[rel="preload"][as="video"][href="${src}"]`);
    if (!existingLink) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'video';
      link.href = src;
      document.head.appendChild(link);
    }

    // Best-effort warm-up. Do not abort on unmount so downloads can continue
    // across deliberating -> reveal transitions.
    fetch(src, { cache: 'force-cache' }).catch(() => {});
  }, [src]);
}
