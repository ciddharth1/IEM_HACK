import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false, className = '' }) => {
  const { theme, setTheme } = useTheme();

  const isDark = theme === 'dark';

  const handleKeyDown = (e: React.KeyboardEvent, targetTheme: 'dark' | 'light') => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setTheme(targetTheme);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Theme selection"
      className={`theme-toggle-container ${className}`}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        padding: '3px',
        borderRadius: '9999px',
        border: '1px solid var(--glass-border-light)',
        boxShadow: 'var(--glass-shadow)',
        userSelect: 'none',
      }}
    >
      {/* Sliding Active Pill Background */}
      <div
        style={{
          position: 'absolute',
          top: '3px',
          bottom: '3px',
          left: '3px',
          width: 'calc(50% - 3px)',
          transform: isDark ? 'translateX(0%)' : 'translateX(100%)',
          background: 'linear-gradient(135deg, var(--cyan-primary), var(--cyan-bright))',
          borderRadius: '9999px',
          boxShadow: '0 2px 10px var(--cyan-glow)',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          pointerEvents: 'none',
        }}
      />

      {/* Dark Button */}
      <button
        type="button"
        role="radio"
        aria-checked={isDark}
        aria-label="Switch to Dark theme"
        tabIndex={0}
        onClick={() => setTheme('dark')}
        onKeyDown={(e) => handleKeyDown(e, 'dark')}
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: compact ? '0' : '0.375rem',
          padding: compact ? '0.35rem 0.55rem' : '0.4rem 0.75rem',
          borderRadius: '9999px',
          border: 'none',
          background: 'transparent',
          color: isDark ? 'var(--text-inverse)' : 'var(--text-muted)',
          fontWeight: isDark ? 700 : 500,
          fontSize: '0.75rem',
          cursor: 'pointer',
          transition: 'color 0.25s ease',
          outline: 'none',
        }}
      >
        <Moon size={compact ? 14 : 15} strokeWidth={isDark ? 2.5 : 2} />
        {!compact && <span>Dark</span>}
      </button>

      {/* Light Button */}
      <button
        type="button"
        role="radio"
        aria-checked={!isDark}
        aria-label="Switch to Light theme"
        tabIndex={0}
        onClick={() => setTheme('light')}
        onKeyDown={(e) => handleKeyDown(e, 'light')}
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: compact ? '0' : '0.375rem',
          padding: compact ? '0.35rem 0.55rem' : '0.4rem 0.75rem',
          borderRadius: '9999px',
          border: 'none',
          background: 'transparent',
          color: !isDark ? 'var(--text-inverse)' : 'var(--text-muted)',
          fontWeight: !isDark ? 700 : 500,
          fontSize: '0.75rem',
          cursor: 'pointer',
          transition: 'color 0.25s ease',
          outline: 'none',
        }}
      >
        <Sun size={compact ? 14 : 15} strokeWidth={!isDark ? 2.5 : 2} />
        {!compact && <span>Light</span>}
      </button>
    </div>
  );
};
