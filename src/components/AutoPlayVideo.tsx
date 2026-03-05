import { useCallback, useEffect, useRef, useState } from 'react';

interface AutoPlayVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  fallbackSrc?: string;
  fallbackAlt?: string;
  posterSrc?: string;
}

const AutoPlayVideo = ({
  className = '',
  onCanPlay,
  onLoadedData,
  fallbackSrc,
  fallbackAlt = 'Animated mascot',
  posterSrc,
  ...props
}: AutoPlayVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [useFallback, setUseFallback] = useState(false);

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
          setUseFallback(false);
        })
        .catch(() => {
          setUseFallback(true);
        });
    }
  }, []);

  useEffect(() => {
    forcePlay();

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
      window.removeEventListener('touchstart', unlockPlayback);
      window.removeEventListener('pointerdown', unlockPlayback);
      window.removeEventListener('click', unlockPlayback);
      window.removeEventListener('pageshow', unlockPlayback);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [forcePlay]);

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
    <div className="relative w-full h-full">
      {fallbackSrc && useFallback && (
        <img
          src={fallbackSrc}
          alt={fallbackAlt}
          className="autoplay-fallback-animation w-full h-full object-cover pointer-events-none"
          draggable={false}
          loading="eager"
        />
      )}

      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster={posterSrc}
        controls={false}
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback"
        onCanPlay={(event) => {
          onCanPlay?.(event);
          forcePlay();
        }}
        onLoadedData={(event) => {
          onLoadedData?.(event);
          forcePlay();
        }}
        className={`autoplay-video ${className}`.trim()}
        style={{ visibility: useFallback && !isPlaying ? 'hidden' : 'visible' }}
        {...props}
      />
    </div>
  );
};

export default AutoPlayVideo;
