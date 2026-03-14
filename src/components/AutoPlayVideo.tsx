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
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);
  const [forceVisible, setForceVisible] = useState(false);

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
          setIsPlaying(true);
          setHasPlayedOnce(true);
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    // Don't reset isPlaying on source change if we've played before — prevents flash
    if (!hasPlayedOnce) setIsPlaying(false);

    // Immediately attempt playback on source change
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

    // After 1.5s if still not playing, force visible (video loaded but play() didn't resolve)
    const forceShow = window.setTimeout(() => {
      setForceVisible(true);
    }, 1500);

    const stopRetries = window.setTimeout(() => {
      window.clearInterval(retryInterval);
    }, 15000);

    return () => {
      window.clearInterval(retryInterval);
      window.clearTimeout(forceShow);
      window.clearTimeout(stopRetries);
    };
  }, [isPlaying, forcePlay]);

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ zIndex: 0 }}>
      {/* Invisible overlay to block native play button tap target */}
      <div className="absolute inset-0 z-10" style={{ background: 'transparent' }} />
      {/* Only show fallback on first-ever load; never flash poster during judge switching */}
      {fallbackSrc && !hasPlayedOnce && (
        <img
          src={fallbackSrc}
          alt={fallbackAlt}
          className={`absolute inset-0 ${className}`}
          draggable={false}
          loading="eager"
          style={{
            ...props.style,
            opacity: isPlaying ? 0 : 1,
            transition: 'opacity 0.3s ease',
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
        poster={hasPlayedOnce ? undefined : (fallbackSrc || undefined)}
        onCanPlay={(event) => {
          onCanPlay?.(event);
          forcePlay();
        }}
        onLoadedData={(event) => {
          onLoadedData?.(event);
          forcePlay();
        }}
        className={`autoplay-video absolute inset-0 w-full h-full ${className}`.trim()}
        style={{
          ...props.style,
          opacity: !fallbackSrc ? 1 : (isPlaying || hasPlayedOnce ? 1 : 0),
          transition: 'opacity 0.3s ease',
          WebkitAppearance: 'none' as any,
        }}
        {...props}
      />
    </div>
  );
};

export default AutoPlayVideo;
