'use client';

import React from 'react';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';

const THEME_LOGO_MAP: Record<string, string> = {
  algae: '/logo/ATHLON_ALGAE_GREEN.png',
  berry: '/logo/ATHLON_BERRY.png',
  cyan: '/logo/ATHLON_CYAN.png',
  fire: '/logo/ATHLON_FIRE.png',
  forest: '/logo/ATHLON_FOREST.png',
  pulse: '/logo/ATHLON_PULSE.png',
  slate: '/logo/ATHLON_SLATE.png',
  wine: '/logo/ATHLON_WINE.png',
};

interface AthlonLogoProps {
  className?: string;
  height?: number;
  collapsed?: boolean;
  alt?: string;
}

export function AthlonLogo({
  className = '',
  height = 44,
  collapsed = false,
  alt = 'Athlon Sports',
}: AthlonLogoProps) {
  let themeKey = 'algae';
  try {
    const themeContext = useAthlonTheme();
    if (themeContext?.themeKey && THEME_LOGO_MAP[themeContext.themeKey]) {
      themeKey = themeContext.themeKey;
    }
  } catch {
    // fallback to algae
  }

  const logoSrc = THEME_LOGO_MAP[themeKey] || '/logo/ATHLON_ALGAE_GREEN.png';

  if (collapsed) {
    return (
      <div
        className={`w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center p-1 border shadow-xs transition-transform hover:scale-105 shrink-0 ${className}`}
        style={{
          backgroundColor: 'var(--athlon-surface)',
          borderColor: 'var(--athlon-border)',
        }}
        title={alt}
      >
        <div className="relative w-full h-full overflow-hidden flex items-center justify-start rounded-lg">
          <img
            src={logoSrc}
            alt={alt}
            className="h-full w-auto max-w-none object-left object-cover scale-[2.2] translate-x-[-10%]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative inline-flex items-center select-none ${className}`}>
      <img
        src={logoSrc}
        alt={alt}
        style={{ height: `${height}px`, width: 'auto' }}
        className="object-contain block max-w-full drop-shadow-xs"
      />
    </div>
  );
}

export default AthlonLogo;

