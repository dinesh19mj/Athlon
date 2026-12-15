'use client';

import React from 'react';
import Link from 'next/link';
import { Plus, Sparkles } from 'lucide-react';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';

export interface Athlon3DFABProps {
  onClick?: () => void;
  href?: string;
  label?: string;
  icon?: React.ReactNode;
  className?: string;
  title?: string;
  ariaLabel?: string;
  showSparkle?: boolean;
}

export function Athlon3DFAB({
  onClick,
  href,
  label,
  icon,
  className = 'fixed bottom-24 right-5 md:bottom-8 md:right-8 z-40',
  title = 'Add New',
  ariaLabel,
  showSparkle = true,
}: Athlon3DFABProps) {
  let themeMode: 'light' | 'dark' = 'dark';
  try {
    const themeCtx = useAthlonTheme();
    if (themeCtx) {
      themeMode = themeCtx.mode;
    }
  } catch {
    // fallback if outside AthlonThemeProvider
  }

  const resolvedAriaLabel = ariaLabel || label || title;

  const content = (
    <div className={`flex items-center gap-2.5 group ${className}`}>
      {/* Hover Tooltip Label */}
      {label && (
        <span
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-black text-foreground shadow-xl backdrop-blur-md opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-200 pointer-events-none"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {showSparkle && <Sparkles className="w-3.5 h-3.5 text-primary" />}
          <span>{label}</span>
        </span>
      )}

      {/* Clean Circular Floating Action Button */}
      <div
        className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center cursor-pointer transition-all duration-200 hover:brightness-110 hover:scale-105 active:scale-95 focus:outline-none shadow-lg shadow-primary/30 ring-2 ring-card/80 group/btn"
        title={title}
        aria-label={resolvedAriaLabel}
      >
        {icon ? (
          <div className="relative z-10 flex items-center justify-center transition-transform duration-200 group-hover/btn:scale-105">
            {icon}
          </div>
        ) : (
          <Plus className="w-6 h-6 sm:w-6 sm:h-6 stroke-[2.75] relative z-10 transition-transform duration-200 group-hover/btn:rotate-90" />
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="focus:outline-none">
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className="focus:outline-none border-0 p-0 bg-transparent">
      {content}
    </button>
  );
}
