import reactionCooked from '@/assets/reactions/reaction-cooked.png';
import reactionSerious from '@/assets/reactions/reaction-serious.png';
import reactionAngry from '@/assets/reactions/reaction-angry.png';
import reactionHappy from '@/assets/reactions/reaction-happy.png';

export interface DefaultReactionSlot {
  label: string;
  src: string;
}

export const DEFAULT_REACTION_SLOTS: DefaultReactionSlot[] = [
  { label: 'cooked', src: reactionCooked },
  { label: 'serious', src: reactionSerious },
  { label: 'angry', src: reactionAngry },
  { label: 'happy', src: reactionHappy },
];
