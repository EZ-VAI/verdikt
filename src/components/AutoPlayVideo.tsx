import { useEffect, useRef } from 'react';

interface AutoPlayVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  fallbackSrc?: string;
  fallbackAlt?: string;
}

// Global one-time unlock: on first user interaction, play ALL videos on the page
let unlockRegistered = false;
function registerGlobalUnlock() {
  if (unlockRegistered) return;
  unlockRegistered = true;

  const unlock = () => {
    document.querySelectorAll('video').forEach((v) => {
      v.muted = true;
      v.play().catch(() => {});
    });
    window.removeEventListener('touchstart', unlock);
    window.removeEventListener('click', unlock);
    window.removeEventListener('pointerdown', unlock);
  };

  window.addEventListener('touchstart', unlock, { once: true, passive: true });
  window.addEventListener('click', unlock, { once: true, passive: true });
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
}

const AutoPlayVideo = ({
  className = '',
  fallbackSrc,
  fallbackAlt: _fallbackAlt,
  ...props
}: AutoPlayVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    registerGlobalUnlock();

    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.playsInline = true;
    video.play().catch(() => {});
  }, []);

  return (
    <video
      ref={videoRef}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      poster={fallbackSrc}
      controls={false}
      disablePictureInPicture
      controlsList="nodownload nofullscreen noremoteplayback"
      className={`autoplay-video ${className}`.trim()}
      {...props}
    />
  );
};

export default AutoPlayVideo;
