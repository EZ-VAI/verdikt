import catBlushy from '@/assets/cats/cat-blushy.png';
import catBow from '@/assets/cats/cat-bow.png';
import catLoading from '@/assets/cats/cat-loading.png';
import catTeary from '@/assets/cats/cat-teary.png';
import catCrying from '@/assets/cats/cat-crying.png';
import catSmug from '@/assets/cats/cat-smug.png';
import catFire from '@/assets/cats/cat-fire.png';
import catAngry from '@/assets/cats/cat-angry.png';
import catJudgy from '@/assets/cats/cat-judgy.png';
import catSmirk from '@/assets/cats/cat-smirk.png';

export interface CatAvatar {
  id: number;
  src: string;
  name: string;
}

export const CAT_AVATARS: CatAvatar[] = [
  { id: 0, src: catBlushy, name: 'Blushy' },
  { id: 1, src: catBow, name: 'Ribbon' },
  { id: 2, src: catLoading, name: 'Buffering' },
  { id: 3, src: catTeary, name: 'Teary' },
  { id: 4, src: catCrying, name: 'Sobby' },
  { id: 5, src: catSmug, name: 'Smuggy' },
  { id: 6, src: catFire, name: 'Fiery' },
  { id: 7, src: catAngry, name: 'Fuming' },
  { id: 8, src: catJudgy, name: 'Judgy' },
  { id: 9, src: catSmirk, name: 'Smirky' },
];

export function getAvatar(id: number): CatAvatar {
  return CAT_AVATARS[id] || CAT_AVATARS[0];
}
