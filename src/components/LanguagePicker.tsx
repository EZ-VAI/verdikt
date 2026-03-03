import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGES, Lang } from '@/lib/i18n';
import { useLanguage } from '@/contexts/LanguageContext';

const LanguagePicker = () => {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find(l => l.code === lang);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary border-2 border-border text-sm font-body hover:border-primary/50 transition-colors"
      >
        <Globe className="w-4 h-4 text-muted-foreground" />
        <span>{current?.flag}</span>
        <span className="text-xs font-bold">{current?.label}</span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -5, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -5, scale: 0.95 }}
              className="absolute top-full mt-1 right-0 z-50 bg-card border-2 border-border rounded-2xl p-2 shadow-lg min-w-[160px]"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => { setLang(l.code as Lang); setOpen(false); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-body transition-colors ${
                    lang === l.code ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-secondary'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span>{l.label}</span>
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LanguagePicker;
