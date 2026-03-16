import { AnimatePresence, motion } from 'framer-motion';
import AutoPlayVideo from '@/components/AutoPlayVideo';
import { JUDGE_AVATARS, getJudgeAvatar, getJudgeVideo } from '@/lib/judgeAvatars';

interface HeroJudgeShowcaseProps {
  judgeId: string;
}

const getJudgeVideoStyle = (id: string): React.CSSProperties | undefined => {
  if (id === 'noir') {
    return {
      filter: 'brightness(1.08) saturate(1.03)',
      transform: 'scale(1.14) translateX(10px)',
      transformOrigin: 'center center',
    };
  }

  if (id === 'default') {
    return undefined;
  }

  return {
    filter: 'brightness(1.1) saturate(1.03)',
  };
};

const HeroJudgeShowcase = ({ judgeId }: HeroJudgeShowcaseProps) => {
  return (
    <motion.div
      className="mb-3"
      initial={{ opacity: 0, scale: 0.5, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.6, type: 'spring', bounce: 0.45 }}
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-[220px] h-[220px] overflow-hidden rounded-[32px]"
        style={{ background: 'hsl(39 100% 98%)', WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
      >
        {JUDGE_AVATARS.map((judge) => {
          const isActive = judge.id === judgeId;
          const avatar = getJudgeAvatar(judge.id);

          return (
            <motion.div
              key={judge.id}
              className="absolute inset-0"
              initial={false}
              animate={{
                opacity: isActive ? 1 : 0,
                scale: isActive ? 1 : 1.035,
                filter: isActive ? 'blur(0px)' : 'blur(1px)',
              }}
              transition={{
                opacity: { duration: 0.32, ease: 'easeInOut' },
                scale: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                filter: { duration: 0.24, ease: 'easeOut' },
              }}
              style={{ pointerEvents: 'none', zIndex: isActive ? 2 : 1, willChange: 'opacity, transform, filter' }}
              aria-hidden={!isActive}
            >
              <AutoPlayVideo
                src={getJudgeVideo(judge.id)}
                fallbackSrc={avatar.src}
                fallbackAlt={`${avatar.name} idle`}
                className="w-full h-full object-cover pointer-events-none"
                style={getJudgeVideoStyle(judge.id)}
              />
            </motion.div>
          );
        })}

        <AnimatePresence initial={false}>
          <motion.div
            key={judgeId}
            className="absolute inset-0 rounded-[32px]"
            initial={{ opacity: 0.08, scale: 0.985 }}
            animate={{ opacity: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            style={{ pointerEvents: 'none', background: 'radial-gradient(circle at center, hsl(39 100% 98% / 0.12), transparent 70%)' }}
          />
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};

export default HeroJudgeShowcase;
