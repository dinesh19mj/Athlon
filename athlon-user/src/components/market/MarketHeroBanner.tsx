'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingBag, Store, Tag } from 'lucide-react';

interface BannerSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SLIDES: BannerSlide[] = [
  {
    id: 'slide-1',
    badge: 'Featured',
    title: 'Play Better For Less',
    subtitle: 'Pre-owned & new gear from Athlon',
    ctaText: 'Shop Now',
    ctaLink: '/market/search?condition=USED',
    image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?q=80&w=1000&auto=format&fit=crop',
    icon: ShoppingBag,
  },
  {
    id: 'slide-2',
    badge: 'Pro Shops',
    title: 'Official Sports Shops',
    subtitle: 'Verified local stores & warranties',
    ctaText: 'Explore',
    ctaLink: '/market/categories',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=1000&auto=format&fit=crop',
    icon: Store,
  },
  {
    id: 'slide-3',
    badge: 'Zero Fee',
    title: 'Sell Your Used Gear',
    subtitle: 'Free listing for active players',
    ctaText: 'Sell Gear',
    ctaLink: '/market/sell',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=1000&auto=format&fit=crop',
    icon: Tag,
  },
];

export function MarketHeroBanner() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const slide = SLIDES[activeIdx];
  const SlideIcon = slide.icon;

  return (
    <div className="w-full select-none">
      <div className="w-full rounded-[20px] overflow-hidden border border-border/80 bg-card shadow-md transition-all">
        {/* Top Media Frame (16:9 style clean full-bleed photo) */}
        <Link
          href={slide.ctaLink}
          className="relative block w-full aspect-[16/9] max-h-[210px] overflow-hidden bg-surface group"
        >
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.title}
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03] animate-in fade-in duration-300"
          />
        </Link>

        {/* Bottom Info & Action Strip (JioHotstar Spotlight Card Style) */}
        <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 bg-card border-t border-border/60">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {/* Rounded Square Brand / Category Icon Tile */}
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 text-primary shadow-xs"
              style={{
                backgroundColor: 'var(--athlon-primary-soft)',
                borderColor: 'var(--athlon-primary)',
              }}
            >
              <SlideIcon className="w-4.5 h-4.5" />
            </div>

            {/* Badge (Line 1) + Title (Line 2) */}
            <div className="min-w-0 flex-1 space-y-1">
              <span
                className="inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider leading-none"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  color: 'var(--athlon-primary)',
                }}
              >
                {slide.badge}
              </span>
              <h2 className="text-[13px] sm:text-sm font-black text-foreground truncate leading-tight">
                {slide.title}
              </h2>
            </div>
          </div>

          {/* Right CTA Pill */}
          <Link
            href={slide.ctaLink}
            className="shrink-0 h-8 sm:h-9 px-3.5 rounded-xl bg-surface hover:bg-primary hover:text-primary-foreground border border-border/80 hover:border-primary text-foreground text-[11px] font-bold tracking-tight flex items-center justify-center active:scale-95 transition-all"
          >
            {slide.ctaText}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default MarketHeroBanner;
