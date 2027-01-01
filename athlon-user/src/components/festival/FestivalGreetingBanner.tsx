'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, X, ArrowRight } from 'lucide-react';
import { FestivalAnimationDto, FESTIVAL_ANIMATION_OPTIONS } from '@/lib/api/festival';

interface FestivalGreetingBannerProps {
  festival: FestivalAnimationDto;
  onDismiss?: () => void;
  compact?: boolean;
}

export function FestivalGreetingBanner({
  festival,
  onDismiss,
  compact = false,
}: FestivalGreetingBannerProps) {
  const animMeta = FESTIVAL_ANIMATION_OPTIONS.find((o) => o.value === festival.animationType);
  const accent = festival.accentColor || 'var(--athlon-primary)';

  return (
    <div
      className={`relative w-full rounded-2xl border overflow-hidden shadow-sm transition-all ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3 sm:px-5 sm:py-3.5'
      } bg-card border-border/80`}
      style={{
        borderColor: `color-mix(in srgb, ${accent} 32%, var(--athlon-border))`,
      }}
    >
      {/* Subtle Accent Ambient Tint */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.07] dark:opacity-[0.12]"
        style={{
          background: `linear-gradient(120deg, ${accent}, transparent 65%)`,
        }}
      />

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 text-base sm:text-lg border"
            style={{
              backgroundColor: `color-mix(in srgb, ${accent} 14%, transparent)`,
              borderColor: `color-mix(in srgb, ${accent} 30%, transparent)`,
            }}
          >
            {festival.animationType === 'TRICOLOR_CONFETTI' ? (
              <svg viewBox="0 0 36 24" className="w-6 h-4 rounded-[3px] shadow-2xs" aria-label="Indian Flag">
                <rect width="36" height="8" y="0" fill="#FF9933" />
                <rect width="36" height="8" y="8" fill="#FFFFFF" />
                <rect width="36" height="8" y="16" fill="#138808" />
                <circle cx="18" cy="12" r="3" fill="none" stroke="#000080" strokeWidth="1" />
                <circle cx="18" cy="12" r="0.8" fill="#000080" />
              </svg>
            ) : (
              animMeta?.emoji || <Sparkles className="w-4 h-4 text-primary" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-black tracking-tight text-foreground truncate">
                {festival.greetingTitle}
              </h3>
              <span
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider"
                style={{
                  backgroundColor: `color-mix(in srgb, ${accent} 14%, transparent)`,
                  color: accent,
                }}
              >
                <Sparkles className="w-2.5 h-2.5" />
                Special Day
              </span>
            </div>
            {festival.greetingSubtitle && (
              <p className="text-[11px] sm:text-xs text-foreground/70 font-medium line-clamp-1 mt-0.5">
                {festival.greetingSubtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {festival.ctaLabel && festival.ctaUrl && (
            <Link
              href={festival.ctaUrl}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-[11px] font-bold hover:opacity-90 active:scale-95 transition whitespace-nowrap"
            >
              <span>{festival.ctaLabel}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss festival greeting"
              className="w-7 h-7 rounded-lg bg-surface hover:bg-surface-hover border border-border/80 flex items-center justify-center text-foreground/55 hover:text-foreground transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
