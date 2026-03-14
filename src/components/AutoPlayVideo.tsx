import { useCallback, useEffect, useRef, useState } from 'react';

interface AutoPlayVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  fallbackSrc?: string;
  fallbackAlt?: string;
}

const AutoPlayVideo = ({
  className = '',
  onCanPlay,
  onLoadedData,
  fallbackSrc,
  fallbackAlt = 'Animated mascot',
  ...props
}: AutoPlayVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastProgressRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);

  const markAsPlaying = useCallback(() => {
    setIsPlaying(true);
    setHasPlayedOnce(true);
  }, []);

  const markAsNotPlaying = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const forcePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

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

  useEffect(() => {
    // Reset current playback state on source change
    setIsPlaying(false);
    setHasPlayedOnce(false);
    lastProgressRef.current = 0;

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

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ zIndex: 0 }}>
      {/* Invisible overlay to block native play button tap target */}
      <div className="absolute inset-0 z-30" style={{ background: 'transparent' }} />

      {/* Show fallback only before playback is confirmed to avoid visual overlap */}
      {fallbackSrc && !isPlaying && (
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
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
        onCanPlay={(event) => {
          onCanPlay?.(event);
          forcePlay();
        }}
        onLoadedData={(event) => {
          onLoadedData?.(event);
          forcePlay();
        }}
        className={`autoplay-video absolute inset-0 z-20 w-full h-full ${className}`.trim()}
        style={{
          ...props.style,
          // Only reveal video after verified active playback to avoid Safari false-positive overlap
          visibility: fallbackSrc ? (isPlaying ? 'visible' : 'hidden') : (isPlaying || hasPlayedOnce ? 'visible' : 'hidden'),
          opacity: fallbackSrc ? (isPlaying ? 1 : 0) : (isPlaying || hasPlayedOnce ? 1 : 0),
          transition: 'opacity 0.2s ease',
          WebkitAppearance: 'none' as any,
          pointerEvents: 'none' as const,
        }}
        {...props}
      />
    </div>
  );
};

export default AutoPlayVideo;
