import catBlushy from '@/assets/cats/cat-blushy.png';
import catBow from '@/assets/cats/cat-bow.png';
import catLoading from '@/assets/cats/cat-loading.png';
import catTeary from '@/assets/cats/cat-teary.png';
import catCrying from '@/assets/cats/cat-crying.png';
import catSmug from '@/assets/cats/cat-smug.png';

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
];

export function getAvatar(id: number): CatAvatar {
  return CAT_AVATARS[id] || CAT_AVATARS[0];
}
