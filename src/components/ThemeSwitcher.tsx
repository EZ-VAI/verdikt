import { useTheme } from '@/contexts/ThemeContext';
import { Cat, Dog, Moon } from 'lucide-react';

const ThemeSwitcher = () => {
  const { theme, setTheme } = useTheme();

  const themes = [
    { id: 'ragdoll' as const, label: 'Ragdoll', icon: Cat },
    { id: 'samoyed' as const, label: 'Samoyed', icon: Dog },
    { id: 'midnight' as const, label: 'Midnight', icon: Moon },
  ];

  return (
    <div className="flex gap-1 p-1 rounded-full bg-secondary">
      {themes.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => setTheme(id)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
            theme === id
              ? 'gradient-primary text-primary-foreground shadow-md'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
};

export default ThemeSwitcher;
