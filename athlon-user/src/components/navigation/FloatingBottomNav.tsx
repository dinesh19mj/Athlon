'use client';

import React from 'react';
import Link from 'next/link';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';

export interface FloatingBottomNavItem {
  label: string;
  href?: string;
  onClick?: () => void;
  iconType: React.ComponentProps<typeof Athlon3DIcon>['type'];
  active?: boolean;
  accent?: 'primary' | 'live';
}

export interface FloatingBottomNavProps {
  leftItems: FloatingBottomNavItem[];
  rightItems: FloatingBottomNavItem[];
  centerHref?: string;
  hasLiveMatch?: boolean;
  zIndexClass?: string;
  breakpointClass?: string;
}

export function FloatingBottomNav({
  leftItems,
  rightItems,
  centerHref = '/practice',
  hasLiveMatch = false,
  zIndexClass = 'z-50',
  breakpointClass = 'md:hidden',
}: FloatingBottomNavProps) {
  const renderNavItem = (item: FloatingBottomNavItem) => {
    const isActive = Boolean(item.active);
    const isLiveAccent = item.accent === 'live';

    const activePillClass = isActive
      ? isLiveAccent
        ? 'floating-pill-item-active-live'
        : 'floating-pill-item-active'
      : 'floating-pill-item-inactive hover:bg-foreground/[0.05]';

    const labelClass = isActive
      ? isLiveAccent
        ? 'text-[10.5px] font-extrabold leading-none tracking-tight text-red-400'
        : 'text-[10.5px] font-extrabold leading-none tracking-tight text-primary'
      : 'text-[10.5px] font-semibold leading-none tracking-tight floating-pill-label-inactive group-hover:text-foreground transition-colors';

    const labelStyle: React.CSSProperties | undefined =
      isActive && !isLiveAccent ? { color: 'var(--athlon-primary)' } : undefined;

    const content = (
      <>
        <div
          className={`transition-transform duration-200 group-hover:scale-105 flex items-center justify-center ${
            isActive ? '' : 'floating-pill-icon-inactive'
          }`}
        >
          <Athlon3DIcon type={item.iconType} size={27} active={isActive} />
        </div>
        <span className={labelClass} style={labelStyle}>
          {item.label}
        </span>
      </>
    );

    const baseClasses = `
      flex-1 min-w-0 h-[48px] flex flex-col items-center justify-center gap-0.5
      rounded-[11px] px-1 transition-all duration-200 active:scale-95 group relative cursor-pointer
      ${activePillClass}
    `;

    if (item.onClick && !item.href) {
      return (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          className={baseClasses}
          aria-current={isActive ? 'page' : undefined}
        >
          {content}
        </button>
      );
    }

    return (
      <Link
        key={item.label}
        href={item.href || '/'}
        className={baseClasses}
        aria-current={isActive ? 'page' : undefined}
      >
        {content}
      </Link>
    );
  };

  return (
    <>
      {/* Edge-to-edge bottom safe-area backdrop so page content doesn't peek beneath the floating dock */}
      <div
        aria-hidden="true"
        className={`${breakpointClass} fixed inset-x-0 bottom-0 pointer-events-none select-none ${zIndexClass}`}
        style={{
          height: 'calc(36px + env(safe-area-inset-bottom, 0px))',
          background: 'linear-gradient(to top, var(--athlon-background) 55%, transparent 100%)',
        }}
      />
      <div
        className={`${breakpointClass} fixed inset-x-0 px-3 pointer-events-none select-none ${zIndexClass}`}
        style={{
          bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))',
          transform: 'translate3d(0, 0, 0)',
          WebkitTransform: 'translate3d(0, 0, 0)',
        }}
      >
        <nav
          aria-label="Primary mobile navigation"
          className="floating-pill-dock pointer-events-auto relative max-w-[440px] mx-auto h-[62px] rounded-[16px] px-1.5 flex items-center justify-between gap-1 backdrop-blur-2xl transition-all"
        >
          {/* Left 2 Navigation Items */}
          <div className="flex items-center flex-1 min-w-0 gap-1">
            {leftItems.map(renderNavItem)}
          </div>

          {/* Sleek Centered Umpire FAB */}
          <div className="relative -top-4 shrink-0 mx-1 flex items-center justify-center">
            <Link
              href={centerHref}
              aria-label="Umpire & Practice Scoring"
              className={`floating-pill-fab ${
                hasLiveMatch ? 'floating-pill-fab-live' : ''
              } w-[52px] h-[52px] rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 group relative`}
            >
              {/* Subtle top sheen */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/30 via-transparent to-black/15 pointer-events-none" />

              <img
                src="/umpire.png"
                alt="Umpire"
                className="w-7 h-7 object-contain relative z-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] transition-transform duration-200 group-hover:scale-110"
              />

              {hasLiveMatch && (
                <>
                  <span className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-red-500 border-2 border-white animate-ping z-20" />
                  <span className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-red-500 border-2 border-white z-20" />
                </>
              )}
            </Link>
          </div>

          {/* Right 2 Navigation Items */}
          <div className="flex items-center flex-1 min-w-0 gap-1">
            {rightItems.map(renderNavItem)}
          </div>
        </nav>
      </div>
    </>
  );
}

export default FloatingBottomNav;
