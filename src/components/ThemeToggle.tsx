'use client';

import { Moon, Sun } from 'lucide-react';
import styles from './ThemeToggle.module.css';

export default function ThemeToggle({ className, label }: { className: string; label?: string }) {
  function toggleTheme() {
    const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('strot-theme', theme); } catch { /* Theme still applies for this page. */ }
  }

  return (
    <button type="button" className={className} title="Switch color theme" onClick={toggleTheme}>
      {label}
      <span className={'sr-only ' + styles.switchToLight}>Switch to light mode</span>
      <span className={'sr-only ' + styles.switchToDark}>Switch to dark mode</span>
      <span className={styles.icon} aria-hidden="true">
        <Moon className={styles.moon} size={17} />
        <Sun className={styles.sun} size={17} />
      </span>
    </button>
  );
}
