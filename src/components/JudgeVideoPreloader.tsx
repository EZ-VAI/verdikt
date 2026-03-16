import { JUDGE_VIDEO_MAP } from '@/lib/judgeAvatars';
import { usePreloadVideo } from '@/hooks/usePreloadVideo';

const JudgeVideoWarmItem = ({ src }: { src: string }) => {
  usePreloadVideo(src);
  return null;
};

const JudgeVideoPreloader = () => {
  return (
    <>
      {Object.values(JUDGE_VIDEO_MAP).map((src) => (
        <JudgeVideoWarmItem key={src} src={src} />
      ))}
    </>
  );
};

export default JudgeVideoPreloader;
