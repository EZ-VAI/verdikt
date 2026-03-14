import judgeClassic from '@/assets/judges-clean/judge-classic.png';
import judgeWitch from '@/assets/judges-clean/judge-witch.png';
import judgeNoir from '@/assets/judges-clean/judge-noir.png';
import judgeRoyal from '@/assets/judges-clean/judge-royal.png';
import judgeOfficer from '@/assets/judges-clean/judge-officer.png';
import judgeCatNew from '@/assets/judges-clean/judge-default.png';

import videoDefault from '@/assets/mubabawu_idle.mp4';
import videoWulalamu from '@/assets/animations/wulalamu.mp4';
import videoPolipupu from '@/assets/animations/polipupu.mp4';
import videoWowuwu from '@/assets/animations/wowuwu.mp4';
import videoBakaku from '@/assets/animations/bakaku.mp4';
import videoWachuchu from '@/assets/animations/wachuchu.mp4';

import revealDefault from '@/assets/mubabawu_thinking-2.mp4';
import revealWulalamu from '@/assets/animations/reveal-wulalamu.mp4';
import revealPolipupu from '@/assets/animations/reveal-polipupu.mp4';
import revealWowuwu from '@/assets/animations/reveal-wowuwu.mp4';
import revealBakaku from '@/assets/animations/reveal-bakaku.mp4';
import revealWachuchu from '@/assets/animations/reveal-wachuchu.mp4';

export const JUDGE_VIDEO_MAP: Record<string, string> = {
  default: videoDefault,
  classic: videoWulalamu,
  officer: videoPolipupu,
  royal: videoWowuwu,
  noir: videoBakaku,
  witch: videoWachuchu,
};

export const JUDGE_REVEAL_VIDEO_MAP: Record<string, string> = {
  default: revealDefault,
  classic: revealWulalamu,
  officer: revealPolipupu,
  royal: '', // placeholder — static image fallback
  noir: revealBakaku,
  witch: revealWachuchu,
};

export function getJudgeVideo(id: string): string {
  return JUDGE_VIDEO_MAP[id] || videoWulalamu;
}

export function getJudgeRevealVideo(id: string): string {
  return JUDGE_REVEAL_VIDEO_MAP[id] || revealDefault;
}

export interface JudgeAvatar {
  id: string;
  src: string;
  name: string;
  premium: boolean;
  personality: string;
  exampleLine: string;
}

export const JUDGE_AVATARS: JudgeAvatar[] = [
  {
    id: 'default',
    src: judgeCatNew,
    name: 'Mubabawu',
    premium: false,
    personality: 'Formal, old-fashioned, slightly dramatic. Speaks like a real courtroom.',
    exampleLine: 'Order in the court! The evidence has been weighed most solemnly.',
  },
  {
    id: 'classic',
    src: judgeClassic,
    name: 'Wulalamu',
    premium: false,
    personality: 'Wise, slow, speaks in short cryptic sentences. Every verdict sounds like ancient wisdom.',
    exampleLine: 'Both have spoken. The answer was always known.',
  },
  {
    id: 'officer',
    src: judgeOfficer,
    name: 'Polipupu',
    premium: false,
    personality: 'Blunt, zero patience, states facts and moves on. No fluff whatsoever.',
    exampleLine: 'Partner A is wrong. Case closed.',
  },
  {
    id: 'royal',
    src: judgeRoyal,
    name: 'Wowuwu',
    premium: false,
    personality: 'Passive aggressive, backhanded compliments, thinks everyone is beneath her.',
    exampleLine: 'Interesting attempt. Partner B tried, I suppose.',
  },
  {
    id: 'noir',
    src: judgeNoir,
    name: 'Bakaku',
    premium: false,
    personality: 'Overly logical, breaks everything down analytically, slightly robotic.',
    exampleLine: 'Data suggests Partner A. Confidence level: 87.3%.',
  },
  {
    id: 'witch',
    src: judgeWitch,
    name: 'Wachuchu',
    premium: false,
    personality: 'Unhinged, chaotic, verdict could go anywhere, references vibes and cosmic energy.',
    exampleLine: 'The vibes have been assessed. Wachuchu has felt things.',
  },
];

export function getJudgeAvatar(id: string): JudgeAvatar {
  return JUDGE_AVATARS.find(j => j.id === id) || JUDGE_AVATARS[0];
}

export function getSavedJudgeId(): string {
  return localStorage.getItem('paw-judge-avatar') || 'default';
}

// Simple event emitter for reactive judge changes
type Listener = (id: string) => void;
const listeners = new Set<Listener>();

export function onJudgeChange(cb: Listener) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function saveJudgeId(id: string) {
  localStorage.setItem('paw-judge-avatar', id);
  listeners.forEach(cb => cb(id));
}
