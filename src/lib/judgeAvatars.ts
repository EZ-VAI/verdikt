import judgeClassic from '@/assets/judges/judge-classic.png';
import judgeWitch from '@/assets/judges/judge-witch.png';
import judgeNoir from '@/assets/judges/judge-noir.png';
import judgeRoyal from '@/assets/judges/judge-royal.png';
import judgeOfficer from '@/assets/judges/judge-officer.png';
import judgeCatNew from '@/assets/judge-cat-new.png';

export interface JudgeAvatar {
  id: string;
  src: string;
  name: string;
  premium: boolean;
}

export const JUDGE_AVATARS: JudgeAvatar[] = [
  { id: 'default', src: judgeCatNew, name: 'Judge Whiskers', premium: false },
  { id: 'classic', src: judgeClassic, name: 'Lord Pawsworth', premium: true },
  { id: 'witch', src: judgeWitch, name: 'Mystic Meow', premium: true },
  { id: 'noir', src: judgeNoir, name: 'Sir Midnight', premium: true },
  { id: 'royal', src: judgeRoyal, name: 'King Fluffington', premium: true },
  { id: 'officer', src: judgeOfficer, name: 'Officer Whiskers', premium: true },
];

export function getJudgeAvatar(id: string): JudgeAvatar {
  return JUDGE_AVATARS.find(j => j.id === id) || JUDGE_AVATARS[0];
}

export function getSavedJudgeId(): string {
  return localStorage.getItem('paw-judge-avatar') || 'default';
}

export function saveJudgeId(id: string) {
  localStorage.setItem('paw-judge-avatar', id);
}
