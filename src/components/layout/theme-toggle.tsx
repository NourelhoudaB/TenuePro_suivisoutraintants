'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
  const [dark, setDark] = React.useState(false);

  React.useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDark(isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('tenuepro-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('tenuepro-theme', 'light');
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title={dark ? 'Mode clair' : 'Mode sombre'}
      aria-label={dark ? 'Activer le mode clair' : 'Activer le mode sombre'}
      className="inline-flex items-center justify-center rounded-md border border-gray-200 p-2 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
    >
      {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
