import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { getSavedJudgeId, getJudgeRevealVideo, getJudgeAvatar } from '@/lib/judgeAvatars';
import revealFallbackVideo from '@/assets/mubabawu_thinking.mp4';

interface DramaticRevealProps {
  winnerName: string;
  isTie: boolean;
  tieNameA?: string;
  tieNameB?: string;
  onComplete: () => void;
}

const DramaticReveal = ({ winnerName, isTie, tieNameA, tieNameB, onComplete }: DramaticRevealProps) => {
  const { lang } = useLanguage();
  const [phase, setPhase] = useState<'silence' | 'thinking' | 'name' | 'line' | 'exit'>('silence');
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const videoRef = useRef<HTMLVideoElement>(null);
  const playAttemptsRef = useRef(0);
  const [videoReady, setVideoReady] = useState(false);
  const [playFailed, setPlayFailed] = useState(false);

  const judgeId = getSavedJudgeId();
  const revealVideo = getJudgeRevealVideo(judgeId);
  const judgeAvatar = getJudgeAvatar(judgeId);
  const [activeVideoSrc, setActiveVideoSrc] = useState(revealVideo || revealFallbackVideo);

  const videoReadyRef = useRef(false);
  const activeVideoSrcRef = useRef(activeVideoSrc);
  activeVideoSrcRef.current = activeVideoSrc;

  const tryPlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || videoReadyRef.current) return;

    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', 'true');
    v.setAttribute('webkit-playsinline', 'true');

    const p = v.play();
    if (p?.then) {
      p.then(() => {
        playAttemptsRef.current = 0;
        videoReadyRef.current = true;
        setVideoReady(true);
        setPlayFailed(false);
      }).catch(() => {
        playAttemptsRef.current += 1;
        if (playAttemptsRef.current >= 3) {
          if (activeVideoSrcRef.current !== revealFallbackVideo) {
            setActiveVideoSrc(revealFallbackVideo);
            playAttemptsRef.current = 0;
          } else {
            setPlayFailed(true);
          }
        }
      });
    }
  }, []);

  const REVEAL_TAGLINES: Record<string, { en: string; zh: string; enTie: string; zhTie: string }> = {
    default: { en: 'Congratulations! 🎉', zh: '恭喜你！🎉', enTie: 'Both of you. It\'s a tie.', zhTie: '你们俩，打平了。' },
    classic: { en: 'The truth has surfaced.', zh: '真相已浮出水面。', enTie: 'Neither was wrong. Neither was right.', zhTie: '没有对错，只有理解。' },
    officer: { en: 'Case closed.', zh: '案件已结。', enTie: 'Insufficient evidence to determine a winner.', zhTie: '证据不足，无法判定。' },
    royal: { en: 'The crown has spoken.', zh: '本宫已裁。', enTie: 'How... evenly matched. How boring.', zhTie: '旗鼓相当……倒也无趣。' },
    noir: { en: 'The data is conclusive.', zh: '数据已出，结论明确。', enTie: 'Statistically indistinguishable. A true 50/50.', zhTie: '统计意义上不分伯仲。' },
    witch: { en: 'The universe has spoken.', zh: '宇宙已揭晓答案。', enTie: 'The cosmos could not choose. A rare equilibrium.', zhTie: '天意无法抉择，罕见的平衡。' },
  };

  const revealTagline = REVEAL_TAGLINES[judgeId] || REVEAL_TAGLINES.default;
  const tagline = isTie
    ? (lang === 'zh' ? revealTagline.zhTie : revealTagline.enTie)
    : (lang === 'zh' ? revealTagline.zh : revealTagline.en);

  const displayName = isTie
    ? `${tieNameA} & ${tieNameB}`
    : winnerName;

  useEffect(() => {
    videoReadyRef.current = false;
    setVideoReady(false);
    setPlayFailed(false);
    playAttemptsRef.current = 0;
    setActiveVideoSrc(revealVideo || revealFallbackVideo);
  }, [revealVideo]);

  useEffect(() => {
    // 0.5s silence → thinking → 1.5s name → 2.5s tagline → 0.8s exit → complete
    const t0 = setTimeout(() => setPhase('thinking'), 500);
    const t1 = setTimeout(() => setPhase('name'), 1200);
    const t2 = setTimeout(() => setPhase('line'), 2700);
    const t3 = setTimeout(() => setPhase('exit'), 5500);
    const t4 = setTimeout(() => onCompleteRef.current(), 6300);

    const retry = setInterval(() => {
      if (!document.hidden) tryPlay();
    }, 350);

    const unlock = () => tryPlay();
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });

    return () => {
      clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4);
      clearInterval(retry);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('click', unlock);
    };
  }, [tryPlay]);

  return (
    <AnimatePresence>
      {phase !== 'exit' ? (
        <motion.div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
          style={{ background: '#1A1A1A' }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
        >
          {/* Judge reveal animation */}
          <motion.div
            className="relative w-[160px] h-[160px] overflow-hidden rounded-[32px] mb-8"
            style={{ background: 'hsl(39 100% 95%)', WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
          {/* Fallback image — hidden once video is confirmed playing */}
            {!videoReady && (
              <motion.img
                src={judgeAvatar.src}
                alt={judgeAvatar.name}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                draggable={false}
                style={{ mixBlendMode: 'multiply' }}
                animate={playFailed ? { scale: [1, 1.03, 1], rotate: [0, -1, 0] } : undefined}
                transition={playFailed ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : undefined}
              />
            )}
            {/* Video on top — fallback src + retries for iOS/in-app browsers */}
            {activeVideoSrc && (
              <video
                ref={videoRef}
                src={activeVideoSrc}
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
                onCanPlay={tryPlay}
                onLoadedData={tryPlay}
                onSuspend={tryPlay}
                onError={() => {
                  if (activeVideoSrc !== revealFallbackVideo) {
                    setActiveVideoSrc(revealFallbackVideo);
                    videoReadyRef.current = false;
                    setVideoReady(false);
                    setPlayFailed(false);
                    playAttemptsRef.current = 0;
                  } else {
                    setPlayFailed(true);
                  }
                }}
                onPlaying={() => {
                  videoReadyRef.current = true;
                  setVideoReady(true);
                  setPlayFailed(false);
                }}
                onTimeUpdate={() => {
                  const v = videoRef.current;
                  if (v && v.currentTime > 0.05 && !videoReadyRef.current) {
                    videoReadyRef.current = true;
                    setVideoReady(true);
                    setPlayFailed(false);
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                style={{
                  mixBlendMode: 'multiply',
                  opacity: videoReady ? 1 : 0,
                  transition: 'opacity 0.15s ease-in',
                }}
              />
            )}
          </motion.div>

          {/* Loser name */}
          <AnimatePresence>
            {(phase === 'name' || phase === 'line') && (
              <motion.h1
                className="text-center font-black px-6"
                style={{
                  color: '#FFFFFF',
                  fontSize: isTie ? '28px' : '36px',
                  fontFamily: 'Nunito, sans-serif',
                  letterSpacing: '-0.02em',
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              >
                {displayName}
              </motion.h1>
            )}
          </AnimatePresence>

          {/* Tagline */}
          <AnimatePresence>
            {phase === 'line' && (
              <motion.p
                className="text-center mt-3 px-6"
                style={{
                  color: '#FF416C',
                  fontSize: '18px',
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 600,
                }}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              >
                {tagline}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default DramaticReveal;
