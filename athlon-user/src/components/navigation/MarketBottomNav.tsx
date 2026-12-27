'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShoppingBag,
  LayoutGrid,
  Plus,
  Heart,
  Store,
} from 'lucide-react';

interface MarketNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties; strokeWidth?: number }>;
  active: boolean;
  fillOnActive?: boolean;
}

export function MarketBottomNav() {
  const pathname = usePathname();

  const isMarketHome = pathname === '/market';
  const isCategories = Boolean(pathname?.startsWith('/market/categories'));
  const isSell = Boolean(pathname?.startsWith('/market/sell'));
  const isWishlist = Boolean(pathname?.startsWith('/market/wishlist'));
  const isMyMarket = Boolean(
    pathname?.startsWith('/market/my') || pathname?.startsWith('/market/manage')
  );

  const leftItems: MarketNavItem[] = [
    { label: 'Store', href: '/market', icon: ShoppingBag, active: isMarketHome },
    { label: 'Categories', href: '/market/categories', icon: LayoutGrid, active: isCategories },
  ];

  const rightItems: MarketNavItem[] = [
    { label: 'Wishlist', href: '/market/wishlist', icon: Heart, active: isWishlist, fillOnActive: true },
    { label: 'My Store', href: '/market/my', icon: Store, active: isMyMarket },
  ];

  const renderNavItem = (item: MarketNavItem) => {
    const Icon = item.icon;
    const isActive = item.active;

    return (
      <Link
        key={item.label}
        href={item.href}
        aria-current={isActive ? 'page' : undefined}
        className={`
          flex-1 min-w-0 h-[48px] flex flex-col items-center justify-center gap-0.5
          rounded-[11px] px-1 transition-all duration-200 active:scale-95 group relative cursor-pointer
          ${
            isActive
              ? 'floating-pill-item-active'
              : 'floating-pill-item-inactive hover:bg-foreground/[0.05]'
          }
        `}
      >
        <div
          className={`transition-transform duration-200 group-hover:scale-105 flex items-center justify-center ${
            isActive ? '' : 'floating-pill-icon-inactive'
          }`}
        >
          <Icon
            className={`w-[21px] h-[21px] ${
              isActive ? '' : 'floating-pill-label-inactive'
            }`}
            style={{
              color: isActive ? 'var(--athlon-primary)' : undefined,
              fill: isActive && item.fillOnActive ? 'var(--athlon-primary)' : 'none',
            }}
            strokeWidth={isActive ? 2.3 : 1.9}
          />
        </div>
        <span
          className={`text-[10.5px] leading-none tracking-tight truncate ${
            isActive
              ? 'font-extrabold text-primary'
              : 'font-semibold floating-pill-label-inactive group-hover:text-foreground transition-colors'
          }`}
          style={isActive ? { color: 'var(--athlon-primary)' } : undefined}
        >
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 pointer-events-none select-none"
        style={{
          height: 'calc(36px + env(safe-area-inset-bottom, 0px))',
          background: 'linear-gradient(to top, var(--athlon-background) 55%, transparent 100%)',
        }}
      />
      <div
        className="md:hidden fixed inset-x-0 px-3 z-40 pointer-events-none select-none"
        style={{
          bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))',
          transform: 'translate3d(0, 0, 0)',
          WebkitTransform: 'translate3d(0, 0, 0)',
        }}
      >
        <nav
          aria-label="Market mobile navigation"
          className="floating-pill-dock pointer-events-auto relative max-w-[440px] mx-auto h-[62px] rounded-[16px] px-1.5 flex items-center justify-between gap-1 backdrop-blur-2xl transition-all"
        >
          {/* Left 2 Navigation Items */}
          <div className="flex items-center flex-1 min-w-0 gap-1">
            {leftItems.map(renderNavItem)}
          </div>

          {/* Sleek Centered Sell FAB */}
          <div className="relative -top-4 shrink-0 mx-1 flex items-center justify-center">
            <Link
              href="/market/sell"
              aria-label="Sell on Athlon Market"
              aria-current={isSell ? 'page' : undefined}
              className={`floating-pill-fab w-[52px] h-[52px] rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 group relative ${
                isSell ? 'scale-105' : ''
              }`}
            >
              {/* Subtle top sheen */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/30 via-transparent to-black/15 pointer-events-none" />

              <Plus
                className="w-6 h-6 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] relative z-10 transition-transform duration-200 group-hover:rotate-90 group-hover:scale-110"
                strokeWidth={3}
              />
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

export default MarketBottomNav;
