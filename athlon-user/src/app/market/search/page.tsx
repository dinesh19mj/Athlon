'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  ArrowLeft,
  SlidersHorizontal,
  X,
  ShoppingBag,
  RotateCcw,
  Tag,
} from 'lucide-react';
import { MarketProduct, MarketplaceApi } from '@/lib/api/marketplace';
import { MarketProductCard } from '@/components/market/MarketProductCard';

const SPORTS = ['All', 'Badminton', 'Cricket', 'Football', 'Tennis', 'Pickleball', 'Basketball'];

const CONDITIONS = [
  { value: '', label: 'Any' },
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'EXCELLENT', label: 'Excellent' },
  { value: 'GOOD', label: 'Good' },
  { value: 'USED', label: 'Pre-Owned' },
];

const SELLERS = [
  { value: '', label: 'All Sellers' },
  { value: 'INDIVIDUAL', label: 'Players' },
  { value: 'SHOP', label: 'Pro Shops' },
];

const QUICK_SEARCHES = ['Racket', 'Shoes', 'Kitbag', 'Bat', 'Football', 'Grip'];

function MarketSearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialSport = searchParams.get('sport') || 'All';
  const initialCondition = searchParams.get('condition') || '';
  const initialSellerType = searchParams.get('sellerType') || '';

  const [query, setQuery] = useState(initialQuery);
  const [sport, setSport] = useState(initialSport);
  const [condition, setCondition] = useState(initialCondition);
  const [sellerType, setSellerType] = useState(initialSellerType);
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [showFilters, setShowFilters] = useState(false);
  const [products, setProducts] = useState<MarketProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function fetchFiltered() {
      setLoading(true);
      try {
        const res = await MarketplaceApi.getProducts({
          search: query,
          sport: sport === 'All' ? undefined : sport,
          condition: condition || undefined,
          sellerType: sellerType || undefined,
          maxPrice,
        });
        if (active) setProducts(res);
      } catch (err) {
        console.error('Failed to search products:', err);
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchFiltered();
    return () => {
      active = false;
    };
  }, [query, sport, condition, sellerType, maxPrice]);

  const activeFilterCount =
    (condition ? 1 : 0) + (sellerType ? 1 : 0) + (maxPrice < 30000 ? 1 : 0);

  const hasAnyFilter =
    Boolean(query.trim()) || sport !== 'All' || activeFilterCount > 0;

  const handleResetFilters = () => {
    setQuery('');
    setSport('All');
    setCondition('');
    setSellerType('');
    setMaxPrice(30000);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-3 pb-24 space-y-3.5">
      {/* ─── 1. Top Search & Filter Bar ─── */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-10 h-10 rounded-xl bg-card border border-border/80 text-foreground/80 hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-xs cursor-pointer"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0 relative">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rackets, shoes, bats..."
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-card border border-border/80 text-xs sm:text-sm font-medium text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary shadow-xs transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-text-muted hover:text-foreground cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className={`relative w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-xs cursor-pointer ${
            showFilters || activeFilterCount > 0
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card border-border/80 text-foreground/80 hover:border-primary/40'
          }`}
          aria-label="Toggle filters"
          title="Filters"
        >
          <SlidersHorizontal className="w-4 h-4" />
          {activeFilterCount > 0 && !showFilters && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-foreground text-background text-[9px] font-black flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* ─── 2. Sport Filter Chips (1-Tap) ─── */}
      <div className="-mx-3.5 px-3.5 sm:mx-0 sm:px-0 flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
        {SPORTS.map((s) => {
          const isSelected = sport.toLowerCase() === s.toLowerCase();
          return (
            <button
              key={s}
              type="button"
              onClick={() => setSport(s)}
              className={`shrink-0 h-8 px-3 rounded-xl text-[11px] font-bold border transition-all active:scale-95 cursor-pointer ${
                isSelected
                  ? 'bg-primary text-primary-foreground border-primary font-black shadow-xs'
                  : 'bg-card border-border/80 text-text-secondary hover:text-foreground'
              }`}
            >
              {s === 'All' ? 'All Sports' : s}
            </button>
          );
        })}
      </div>

      {/* ─── 3. Collapsible Filter Panel (Condition, Seller, Price) ─── */}
      {showFilters && (
        <div className="p-3.5 rounded-2xl bg-card border border-border/80 shadow-xs space-y-3 animate-in fade-in duration-150">
          {/* Condition */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-text-muted block">
              Condition
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CONDITIONS.map((c) => {
                const isSelected = condition === c.value;
                return (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => setCondition(c.value)}
                    className={`h-7 px-2.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface border-border/80 text-text-secondary hover:text-foreground'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seller Type */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-text-muted block">
              Seller Type
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {SELLERS.map((s) => {
                const isSelected = sellerType === s.value;
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSellerType(s.value)}
                    className={`h-8 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface border-border/80 text-text-secondary hover:text-foreground'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Max Price */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-black uppercase tracking-wider text-text-muted">Max Price</span>
              <span className="font-mono font-black text-primary">
                ₹{maxPrice.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={30000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-border/60">
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] font-bold text-text-muted hover:text-foreground flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="h-7 px-3.5 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ─── 4. Results Summary Strip ─── */}
      <div className="flex items-center justify-between text-[11px] px-0.5">
        <span className="font-semibold text-text-muted">
          {loading ? (
            'Searching listings…'
          ) : (
            <>
              <strong className="text-foreground font-black">{products.length}</strong>{' '}
              {products.length === 1 ? 'product' : 'products'} found
            </>
          )}
        </span>

        {hasAnyFilter ? (
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-primary font-bold hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Clear filters
          </button>
        ) : (
          <span className="text-text-muted">Athlon Store</span>
        )}
      </div>

      {/* ─── 5. Products Grid / Empty State ─── */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="aspect-[4/5] rounded-2xl bg-card animate-pulse border border-border/60"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl bg-card border border-border/80 shadow-xs p-6 sm:p-10 text-center space-y-4">
          <div
            className="w-12 h-12 rounded-2xl border mx-auto flex items-center justify-center text-primary"
            style={{
              backgroundColor: 'var(--athlon-primary-soft)',
              borderColor: 'var(--athlon-primary)',
            }}
          >
            <ShoppingBag className="w-5 h-5" />
          </div>

          <div className="space-y-1">
            <h2 className="text-sm font-black text-foreground">No gear found</h2>
            <p className="text-xs text-text-muted max-w-xs mx-auto leading-relaxed">
              {hasAnyFilter
                ? 'Try clearing active filters or searching a different keyword.'
                : 'No listings are live yet. Be the first to list your sports gear!'}
            </p>
          </div>

          {/* Popular Quick Searches */}
          <div className="pt-1 space-y-2">
            <span className="text-[9.5px] font-black uppercase tracking-wider text-text-muted block">
              Popular searches
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {QUICK_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setSport('All');
                    setCondition('');
                    setSellerType('');
                    setQuery(term);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-semibold text-text-secondary hover:text-foreground transition-colors cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            {hasAnyFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer"
                style={{ boxShadow: '0 4px 14px var(--athlon-primary-glow)' }}
              >
                Reset Filters
              </button>
            )}
            <Link
              href="/market/sell"
              className="h-9 px-4 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-foreground text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <Tag className="w-3.5 h-3.5 text-primary" />
              <span>List Gear</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {products.map((product) => (
            <MarketProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MarketSearchPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-7xl mx-auto p-8 text-center text-xs text-text-muted">
          Loading search results...
        </div>
      }
    >
      <MarketSearchContent />
    </Suspense>
  );
}
