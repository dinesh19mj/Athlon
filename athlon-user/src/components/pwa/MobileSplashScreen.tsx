'use client';

import React, { useEffect, useState } from 'react';

const SPLASH_SESSION_KEY = 'athlon_mobile_splash_shown';

export function MobileSplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'hidden'>('visible');

  useEffect(() => {
    try {
      if (window.innerWidth >= 768 || sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
        setPhase('hidden');
        return;
      }
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }

    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, 1100);

    const hideTimer = window.setTimeout(() => {
      setPhase('hidden');
      try {
        document.documentElement.dataset.splashDone = '1';
      } catch {
        // Ignore
      }
    }, 1450);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === 'hidden') return null;

  return (
    <div
      id="athlon-mobile-splash"
      aria-label="Loading Athlon"
      className={`fixed inset-0 z-[9999] md:hidden bg-[#EEF6EE] flex items-center justify-center overflow-hidden transition-opacity duration-350 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src="/icons/first-page.png"
        alt="Athlon"
        className="w-full h-full object-cover object-center select-none"
        draggable={false}
      />
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <div className="w-28 h-1 rounded-full bg-emerald-900/15 overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-emerald-600 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
