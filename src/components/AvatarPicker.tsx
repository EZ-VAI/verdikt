import { motion } from 'framer-motion';
import { CAT_AVATARS } from '@/lib/catAvatars';
import { useLanguage } from '@/contexts/LanguageContext';

interface AvatarPickerProps {
  selected: number;
  onSelect: (id: number) => void;
  label?: string;
}

const AvatarPicker = ({ selected, onSelect, label }: AvatarPickerProps) => {
  const { t } = useLanguage();

  return (
    <div className="space-y-2">
      <p className="text-xs font-body font-bold text-muted-foreground">
        {label || t('avatar.pick')}
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        {CAT_AVATARS.map((cat) => (
          <motion.button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            className={`relative rounded-full overflow-hidden border-[3px] transition-all ${
              selected === cat.id
                ? 'border-primary scale-110 shadow-lg'
                : 'border-border opacity-70 hover:opacity-100'
            }`}
            whileTap={{ scale: 0.9 }}
            animate={selected === cat.id ? { y: [0, -4, 0] } : {}}
            transition={selected === cat.id ? { duration: 1.5, repeat: Infinity } : {}}
            style={{ width: 56, height: 56 }}
          >
            <img
              src={cat.src}
              alt={cat.name}
              className="w-full h-full object-cover"
            />
            {selected === cat.id && (
              <motion.div
                className="absolute inset-0 bg-primary/20 rounded-full"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring' }}
              />
            )}
          </motion.button>
        ))}
      </div>
      <p className="text-center text-[10px] text-muted-foreground font-body">
        {CAT_AVATARS.find(c => c.id === selected)?.name}
      </p>
    </div>
  );
};

export default AvatarPicker;
