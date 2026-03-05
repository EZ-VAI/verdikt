import { useCallback, useEffect, useRef } from 'react';

type AutoPlayVideoProps = React.VideoHTMLAttributes<HTMLVideoElement>;

const AutoPlayVideo = ({ className = '', onCanPlay, onLoadedData, ...props }: AutoPlayVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  const tryPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.playsInline = true;
    video.setAttribute('playsinline', 'true');
    video.setAttribute('webkit-playsinline', 'true');

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay can be blocked by device settings (e.g. Low Power Mode).
      });
    }
  }, []);

  useEffect(() => {
    tryPlay();

    const unlockPlayback = () => tryPlay();
    const resumePlayback = () => tryPlay();

    window.addEventListener('touchstart', unlockPlayback, { passive: true });
    window.addEventListener('pointerdown', unlockPlayback, { passive: true });
    window.addEventListener('click', unlockPlayback, { passive: true });
    window.addEventListener('pageshow', resumePlayback);

    const onVisibility = () => {
      if (!document.hidden) {
        tryPlay();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('touchstart', unlockPlayback);
      window.removeEventListener('pointerdown', unlockPlayback);
      window.removeEventListener('click', unlockPlayback);
      window.removeEventListener('pageshow', resumePlayback);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [tryPlay]);

  return (
    <video
      ref={videoRef}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      controls={false}
      disablePictureInPicture
      controlsList="nodownload nofullscreen noremoteplayback"
      onCanPlay={(event) => {
        onCanPlay?.(event);
        tryPlay();
      }}
      onLoadedData={(event) => {
        onLoadedData?.(event);
        tryPlay();
      }}
      className={`autoplay-video ${className}`.trim()}
      {...props}
    />
  );
};

export default AutoPlayVideo;
