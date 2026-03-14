import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface AutoPlayVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  fallbackSrc?: string;
  fallbackAlt?: string;
}

const AutoPlayVideo = ({
  className = '',
  onCanPlay,
  onLoadedData,
  onLoadedMetadata,
  fallbackSrc,
  fallbackAlt = 'Animated mascot',
  poster: _ignoredPoster,
  controls: _ignoredControls,
  ...props
}: AutoPlayVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastProgressRef = useRef(0);
  const srcKey = String(props.src ?? '');
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);
  const [playingSrcKey, setPlayingSrcKey] = useState<string | null>(null);

  const markAsPlaying = useCallback(() => {
    setIsPlaying(true);
    setHasPlayedOnce(true);
    setPlayingSrcKey(srcKey);
  }, [srcKey]);

  const markAsNotPlaying = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const forcePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    video.removeAttribute('poster');
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.playsInline = true;
    video.setAttribute('playsinline', 'true');
    video.setAttribute('webkit-playsinline', 'true');

    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          window.setTimeout(() => {
            const current = videoRef.current;
            if (!current) return;

            const hasAdvanced =
              current.currentTime > lastProgressRef.current || current.currentTime > 0.04;
            const isActivelyPlaying =
              !current.paused && !current.ended && current.readyState >= 2 && hasAdvanced;

            if (isActivelyPlaying) {
              lastProgressRef.current = current.currentTime;
              markAsPlaying();
            } else {
              markAsNotPlaying();
            }
          }, 120);
        })
        .catch(() => {
          markAsNotPlaying();
        });
    }
  }, [markAsPlaying, markAsNotPlaying]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePlaying = () => {
      lastProgressRef.current = video.currentTime;
      markAsPlaying();
    };

    const handleTimeUpdate = () => {
      if (video.currentTime > lastProgressRef.current) {
        lastProgressRef.current = video.currentTime;
        markAsPlaying();
      }
    };

    const handlePauseLike = () => {
      if (!document.hidden) markAsNotPlaying();
    };

    video.addEventListener('playing', handlePlaying);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('pause', handlePauseLike);
    video.addEventListener('ended', handlePauseLike);
    video.addEventListener('stalled', handlePauseLike);
    video.addEventListener('waiting', handlePauseLike);

    return () => {
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('pause', handlePauseLike);
      video.removeEventListener('ended', handlePauseLike);
      video.removeEventListener('stalled', handlePauseLike);
      video.removeEventListener('waiting', handlePauseLike);
    };
  }, [markAsPlaying, markAsNotPlaying, props.src]);

  useLayoutEffect(() => {
    setIsPlaying(false);
    setHasPlayedOnce(false);
    setPlayingSrcKey(null);
    lastProgressRef.current = 0;

    const video = videoRef.current;
    if (!video) return;

    video.pause();
    video.currentTime = 0;
    video.removeAttribute('poster');
    video.load();
  }, [props.src]);

  useEffect(() => {
    const kickstart = requestAnimationFrame(() => forcePlay());
    const unlockPlayback = () => forcePlay();

    window.addEventListener('touchstart', unlockPlayback, { passive: true });
    window.addEventListener('pointerdown', unlockPlayback, { passive: true });
    window.addEventListener('click', unlockPlayback, { passive: true });
    window.addEventListener('pageshow', unlockPlayback);

    const onVisibility = () => {
      if (!document.hidden) forcePlay();
    };

    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(kickstart);
      window.removeEventListener('touchstart', unlockPlayback);
      window.removeEventListener('pointerdown', unlockPlayback);
      window.removeEventListener('click', unlockPlayback);
      window.removeEventListener('pageshow', unlockPlayback);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [forcePlay, props.src]);

  useEffect(() => {
    if (isPlaying) return;

    const retryInterval = window.setInterval(() => {
      if (!document.hidden) forcePlay();
    }, 700);

    const stopRetries = window.setTimeout(() => {
      window.clearInterval(retryInterval);
    }, 15000);

    return () => {
      window.clearInterval(retryInterval);
      window.clearTimeout(stopRetries);
    };
  }, [isPlaying, forcePlay]);

  const shouldShowVideo = fallbackSrc
    ? playingSrcKey === srcKey && (isPlaying || hasPlayedOnce)
    : true;

  // Use clip-path to visually hide the video while keeping it in the viewport
  // (required for iOS autoplay). Native controls are fully clipped away.
  // Once playing is confirmed, remove clip-path to reveal the video.

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ zIndex: 0 }}>
      <div className="absolute inset-0 z-30 pointer-events-none" style={{ background: 'transparent' }} />

      {fallbackSrc && !shouldShowVideo && (
        <img
          src={fallbackSrc}
          alt={fallbackAlt}
          className={`absolute inset-0 z-0 ${className}`}
          draggable={false}
          loading="eager"
          style={{
            ...props.style,
          }}
        />
      )}

      <video
        ref={videoRef}
        {...props}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        controls={false}
        poster={undefined}
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
        onCanPlay={(event) => {
          onCanPlay?.(event);
          forcePlay();
        }}
        onLoadedMetadata={(event) => {
          onLoadedMetadata?.(event);
          forcePlay();
        }}
        onLoadedData={(event) => {
          onLoadedData?.(event);
          forcePlay();
        }}
        className={`autoplay-video absolute inset-0 z-20 h-full w-full ${className}`.trim()}
        style={{
          ...props.style,
          clipPath: shouldShowVideo ? 'none' : 'inset(100%)',
          WebkitClipPath: shouldShowVideo ? 'none' : 'inset(100%)',
          WebkitAppearance: 'none' as any,
          pointerEvents: 'none' as const,
        }}
      />
    </div>
  );
};

export default AutoPlayVideo;
