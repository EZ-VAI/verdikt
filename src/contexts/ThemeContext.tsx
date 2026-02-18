import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type ThemeName = 'ragdoll' | 'samoyed' | 'midnight';

interface ThemeContextType {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextType>({ theme: 'ragdoll', setTheme: () => {} });

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<ThemeName>(() => {
    return (localStorage.getItem('paw-theme') as ThemeName) || 'ragdoll';
  });

  useEffect(() => {
    localStorage.setItem('paw-theme', theme);
    document.documentElement.className = '';
    if (theme !== 'ragdoll') {
      document.documentElement.classList.add(`theme-${theme}`);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
