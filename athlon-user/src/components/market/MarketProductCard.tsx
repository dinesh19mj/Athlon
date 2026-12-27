'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { MarketProduct, MarketplaceApi } from '@/lib/api/marketplace';

interface MarketProductCardProps {
  product: MarketProduct;
  onWishlistChange?: (productId: string, isSaved: boolean) => void;
  className?: string;
}

export function MarketProductCard({
  product,
  onWishlistChange,
  className = '',
}: MarketProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState<boolean>(() =>
    MarketplaceApi.isWishlisted(product.id)
  );

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nextState = await MarketplaceApi.toggleWishlist(product.id);
    setIsWishlisted(nextState);
    onWishlistChange?.(product.id, nextState);
  };

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <Link
      href={`/market/product/${product.id}`}
      className={`group flex flex-col rounded-[18px] sm:rounded-2xl overflow-hidden border transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] select-none relative backdrop-blur-xl ${className}`}
      style={{
        backgroundColor: 'var(--athlon-card, #0B1410)',
        borderColor: 'var(--athlon-border, rgba(255, 255, 255, 0.08))',
        boxShadow:
          '0 6px 18px -4px rgba(0, 0, 0, 0.5), inset 0 1px 1px 0 rgba(255, 255, 255, 0.1)',
      }}
    >
      {/* ─── Top Laser Accent Rim ─── */}
      <div
        className="absolute top-0 inset-x-0 h-[1.5px] opacity-40 group-hover:opacity-100 transition-opacity z-20 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--athlon-primary, #22C55E) 50%, transparent 100%)',
        }}
      />

      {/* ─── Compact Hero Image Chamber ─── */}
      <div className="relative aspect-[1.05/1] w-full overflow-hidden bg-black/50">
        <img
          src={product.primaryImage}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
          loading="lazy"
        />

        {/* Ambient Top Glass Vignette */}
        <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/60 to-transparent pointer-events-none z-0" />

        {/* Wishlist Frosted Heart (Top Right) */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          className="absolute top-2 right-2 z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 hover:scale-110 active:scale-90 transition-all shadow-sm"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 transition-all ${
              isWishlisted
                ? 'text-red-500 fill-red-500 drop-shadow-[0_0_6px_rgba(239,68,68,0.9)] scale-110'
                : 'text-white'
            }`}
            strokeWidth={isWishlisted ? 2.5 : 2}
          />
        </button>
      </div>

      {/* ─── Compact Content Body ─── */}
      <div className="p-2 sm:p-2.5 flex flex-col justify-between gap-1.5">
        {/* Title */}
        <h3 className="text-[11.5px] sm:text-[12.5px] font-bold text-foreground leading-[1.25] line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>

        {/* Price & Discount Row */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-baseline gap-1 min-w-0">
            <span className="text-[12px] sm:text-[13px] font-black font-mono text-foreground tracking-tight">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[9.5px] font-mono text-foreground/45 line-through">
                ₹{product.originalPrice >= 1000 ? `${(product.originalPrice / 1000).toFixed(1)}k` : product.originalPrice}
              </span>
            )}
          </div>

          {discountPercent > 0 ? (
            <span className="px-1.5 py-0.5 rounded-md text-[8px] font-black font-mono bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35 shrink-0">
              {discountPercent}% OFF
            </span>
          ) : product.negotiable ? (
            <span className="px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35 shrink-0">
              Offer
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export default MarketProductCard;
