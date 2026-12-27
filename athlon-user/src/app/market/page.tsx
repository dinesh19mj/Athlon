'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ScanLine,
  ChevronRight,
  Sparkles,
  ShoppingBag,
  Store,
  Tag,
  RefreshCw,
  SlidersHorizontal,
  ArrowRight,
  Shield,
  ShieldCheck,
  Lock,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import { AppModeSwitcher } from '@/components/navigation/AppModeSwitcher';
import { MarketCategoryPills } from '@/components/market/MarketCategoryPills';
import { MarketHeroBanner } from '@/components/market/MarketHeroBanner';
import { MarketProductCard } from '@/components/market/MarketProductCard';
import { MarketShopCard } from '@/components/market/MarketShopCard';
import {
  MarketProduct,
  MarketShop,
  MarketplaceApi,
} from '@/lib/api/marketplace';

export default function MarketHomePage() {
  const router = useRouter();
  const [selectedSport, setSelectedSport] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<MarketProduct[]>([]);
  const [shops, setShops] = useState<MarketShop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setLoading(true);
      const [prods, shps] = await Promise.all([
        MarketplaceApi.getProducts({ sport: selectedSport }),
        MarketplaceApi.getShops(),
      ]);
      if (isMounted) {
        setProducts(prods);
        setShops(shps);
        setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [selectedSport]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/market/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/market/search');
    }
  };

  const preOwnedProducts = products.filter((p) => p.productType === 'USED' || p.condition !== 'NEW');
  const newArrivals = products.filter((p) => p.condition === 'NEW' || p.condition === 'LIKE_NEW');
  const dealsProducts = products.filter((p) => p.originalPrice && p.originalPrice > p.price);

  return (
    <div className="w-full">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (hidden on md and above) - 100% UNTOUCHED
          ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden w-full max-w-7xl mx-auto px-4 sm:px-6 safe-header pb-8">
        {/* ─── 1. PWA Mobile Top Notch Mode Switcher (Visible on Mobile only) ─── */}
        <div className="flex justify-center pt-1 pb-0">
          <AppModeSwitcher />
        </div>

        <div className="space-y-6 mt-2">
          {/* ─── 2. Spotlight Market Hero Banner ─── */}
          <div>
            <MarketHeroBanner />
          </div>

          {/* ─── 3. Quick Action Squircle Tiles (Matching Athlon Home Page) ─── */}
          <section className="flex items-center justify-between w-full pt-1 pb-1 px-1">
            {[
              { id: 'shop', label: 'Buy Gear', icon: ShoppingBag, href: '/market/search' },
              { id: 'sell', label: 'Sell Gear', icon: Tag, href: '/market/sell' },
              { id: 'shops', label: 'Pro Shops', icon: Store, href: '/market/search?sellerType=SHOP' },
              { id: 'pre-owned', label: 'Pre-Owned', icon: RefreshCw, href: '/market/search?condition=USED' },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.id}
                  href={action.href}
                  className="flex flex-col items-center gap-1.5 shrink-0 group"
                >
                  <div
                    className="relative w-[68px] h-[68px] rounded-[18px] flex flex-col items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 border overflow-hidden"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                      boxShadow: '0 6px 20px -2px var(--athlon-primary-soft), 0 2px 6px var(--athlon-shadow)',
                    }}
                  >
                    <div className="absolute inset-x-0 top-0 h-[35%] bg-gradient-to-b from-foreground/[0.04] to-transparent pointer-events-none" />
                    <Icon className="w-7 h-7 text-primary transition-transform group-hover:scale-110" strokeWidth={1.75} />
                  </div>
                  <span
                    className="text-[10px] font-bold text-center tracking-tight transition-colors group-hover:text-primary"
                    style={{ color: 'var(--athlon-text-secondary)' }}
                  >
                    {action.label}
                  </span>
                </Link>
              );
            })}
          </section>

          {/* ─── 4. Search Bar with Scan QR ─── */}
          <form onSubmit={handleSearchSubmit} className="w-full">
            <div
              className="flex items-center px-4 py-3 rounded-2xl border shadow-inner transition-all group focus-within:ring-1 focus-within:ring-primary"
              style={{
                backgroundColor: 'var(--athlon-input, #0B1310)',
                borderColor: 'var(--athlon-border, rgba(255, 255, 255, 0.08))',
              }}
            >
              <Search className="w-5 h-5 text-foreground/40 group-focus-within:text-primary transition-colors mr-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sports gear, brands, shops..."
                className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-foreground/35"
                style={{ color: 'var(--athlon-text, #FFF)' }}
              />
              <button
                type="button"
                onClick={() => router.push('/market/search')}
                className="p-1 text-foreground/40 hover:text-foreground transition-colors ml-2 shrink-0"
                title="Search Filters"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => alert('Camera QR/Barcode scanner ready for product tags.')}
                className="p-1 text-foreground/40 hover:text-foreground transition-colors ml-1.5 shrink-0"
                title="Scan QR or Barcode"
              >
                <ScanLine className="w-5 h-5" />
              </button>
            </div>
          </form>

          {/* ─── 5. Sport Categories Pill Row ─── */}
          <div>
            <MarketCategoryPills
              selectedSport={selectedSport}
              onSelectSport={setSelectedSport}
            />
          </div>

          {/* ─── 6. PRE-OWNED GEAR SECTION ─── */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <RefreshCw className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs sm:text-sm font-black tracking-wider text-foreground uppercase">
                  Pre-Owned Gear
                </h2>
              </div>
              <Link
                href="/market/search?condition=USED"
                className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-primary hover:underline"
                style={{ color: 'var(--athlon-primary, #22C55E)' }}
              >
                <span>See All</span>
                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="aspect-[4/3] rounded-2xl bg-card animate-pulse border border-white/5"
                  />
                ))}
              </div>
            ) : preOwnedProducts.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-white/10 bg-card">
                <p className="text-xs text-foreground/50">No pre-owned gear found for {selectedSport}.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {preOwnedProducts.slice(0, 4).map((product) => (
                  <MarketProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>

          {/* ─── 8. SPORTS SHOPS SECTION ─── */}
          {(loading || shops.length > 0) && (
            <section className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-xs sm:text-sm font-black tracking-wider text-foreground uppercase">
                    Sports Shops
                  </h2>
                </div>
                <Link
                  href="/market/search?sellerType=SHOP"
                  className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-primary hover:underline"
                  style={{ color: 'var(--athlon-primary, #22C55E)' }}
                >
                  <span>See All</span>
                  <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </Link>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="aspect-[4/3] rounded-2xl bg-card animate-pulse border border-white/5"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                  {shops.map((shop) => (
                    <MarketShopCard key={shop.id} shop={shop} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ─── 9. NEW ARRIVALS SECTION ─── */}
          <section className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs sm:text-sm font-black tracking-wider text-foreground uppercase">
                  New Arrivals
                </h2>
              </div>
              <Link
                href="/market/search?sort=newest"
                className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-primary hover:underline"
                style={{ color: 'var(--athlon-primary, #22C55E)' }}
              >
                <span>See All</span>
                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="aspect-[4/3] rounded-2xl bg-card animate-pulse border border-white/5"
                  />
                ))}
              </div>
            ) : newArrivals.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-white/10 bg-card space-y-2">
                <Tag className="w-8 h-8 text-foreground/30 mx-auto" />
                <p className="text-xs text-foreground/60">No new gear listings found.</p>
                <Link
                  href="/market/sell"
                  className="inline-block text-[11px] font-bold text-primary hover:underline"
                >
                  List Sports Gear Now &rarr;
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {newArrivals.slice(0, 4).map((product) => (
                  <MarketProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
          ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block w-full">
        {/* ── 1. Full-Width Desktop Hero Section (Matching Athlon Home Page) ── */}
        <section
          className="relative w-full border-b overflow-hidden"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Ambient Lighting & Glow Backdrop */}
          <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            <div className="absolute top-0 right-1/4 w-[600px] h-[400px] bg-primary/10 rounded-full blur-[120px]" />
            <div className="absolute bottom-0 left-1/4 w-[500px] h-[350px] bg-emerald-500/10 rounded-full blur-[100px]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.1),rgba(255,255,255,0))]" />
            <div
              className="absolute inset-0 opacity-[0.03]"
              style={{
                backgroundImage: `linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)`,
                backgroundSize: '48px 48px',
              }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-12 gap-10 items-center">
            {/* Left 7 Columns */}
            <div className="col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest bg-primary/10 border border-primary/25 text-primary">
                <Sparkles className="w-4 h-4" />
                <span>Next-Gen Sports Marketplace &amp; Gear Exchange</span>
              </div>

              <h1 className="text-4xl lg:text-5xl xl:text-6xl font-black leading-[1.1] tracking-tight uppercase text-foreground">
                BUY. SELL. <br />
                <span className="bg-gradient-to-r from-primary via-emerald-400 to-amber-300 bg-clip-text text-transparent">
                  PLAY BETTER.
                </span>
              </h1>

              <p className="text-base lg:text-lg text-foreground/75 leading-relaxed max-w-xl">
                Discover authentic sports gear, list your pre-owned equipment, and shop verified pro stores with guaranteed quality inspection.
              </p>

              <div className="flex items-center gap-4 pt-2">
                <Link
                  href="/market/search"
                  className="flex items-center gap-2 text-sm font-black px-7 py-4 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-xl"
                  style={{
                    backgroundColor: 'var(--athlon-primary)',
                    color: 'var(--athlon-primary-foreground)',
                    boxShadow: '0 8px 30px var(--athlon-primary-glow)',
                  }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Shop Gear</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/market/sell"
                  className="flex items-center gap-2 border text-foreground text-sm font-bold px-6 py-4 rounded-2xl hover:bg-foreground/5 active:scale-95 transition-all"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <Tag className="w-4 h-4 text-primary" />
                  <span>Sell Gear</span>
                </Link>
              </div>

              {/* 3 Metric Pills */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-foreground/10 max-w-lg">
                <div>
                  <div className="text-2xl font-black font-mono text-primary">1,000+</div>
                  <div className="text-[11px] text-foreground/50 font-bold uppercase mt-0.5">Verified Products</div>
                </div>
                <div>
                  <div className="text-2xl font-black font-mono text-emerald-400">150+</div>
                  <div className="text-[11px] text-foreground/50 font-bold uppercase mt-0.5">Pro Sport Stores</div>
                </div>
                <div>
                  <div className="text-2xl font-black font-mono text-amber-400">100%</div>
                  <div className="text-[11px] text-foreground/50 font-bold uppercase mt-0.5">Quality Inspected</div>
                </div>
              </div>
            </div>

            {/* Right 5 Columns */}
            <div className="col-span-5 space-y-4">
              {/* App Mode Switcher directly above discovery card */}
              <div className="w-full flex justify-end pb-1">
                <div className="w-full max-w-[380px]">
                  <AppModeSwitcher />
                </div>
              </div>

              {/* Matching Luxury Marketplace Discovery Card */}
              <div
                className="w-full rounded-[32px] border p-8 shadow-2xl backdrop-blur-2xl space-y-5"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                  boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
                }}
              >
                <div className="flex items-center gap-2 text-primary font-black text-xs uppercase tracking-wider">
                  <Shield className="w-4 h-4" />
                  <span>Athlon Verified Guarantee</span>
                </div>
                <h3 className="text-2xl font-black text-foreground leading-snug">
                  Pro Equipment, Verified Stores &amp; Secure Escrow
                </h3>
                <p className="text-sm text-foreground/70 leading-relaxed">
                  Discover tournament-grade badminton rackets, English willow bats, turf footwear, and verified store deals with buyer protection.
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <Link
                    href="/market/search?sellerType=SHOP"
                    className="inline-flex items-center gap-1.5 text-xs font-black text-primary hover:underline"
                  >
                    <span>Explore Pro Shops</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                  <span className="text-foreground/30">•</span>
                  <Link
                    href="/market/search?condition=USED"
                    className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-400 hover:underline"
                  >
                    <span>Pre-Owned Gear</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. Top E-Commerce Sports Department Strip (Decathlon / Flipkart style) ── */}
        <div
          className="border-b sticky top-20 z-40 backdrop-blur-xl py-3.5 shadow-sm transition-all"
          style={{
            backgroundColor: 'var(--athlon-navigation, rgba(7, 13, 10, 0.9))',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <MarketCategoryPills
              selectedSport={selectedSport}
              onSelectSport={setSelectedSport}
            />
          </div>
        </div>

        {/* ── 3. Desktop Main Content Container ── */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8 space-y-10">
          {/* Flagship E-Commerce Hero Stage (8-Col Banner Slider + 4-Col Quick Action Deals Hub) */}
          <div className="grid grid-cols-12 gap-6 items-stretch">
            {/* Left 8 Columns: Dynamic Promotional Carousel Slider */}
            <div className="col-span-8 h-full">
              <MarketHeroBanner />
            </div>

            {/* Right 4 Columns: 4 E-Commerce Action Hub Cards (2x2 Grid) */}
            <div className="col-span-4 grid grid-cols-2 gap-3.5 h-full">
              {[
                {
                  id: 'shop',
                  badge: '1,000+ DROPS',
                  badgeColor: 'text-primary bg-primary/10 border-primary/25',
                  label: 'Buy Gear',
                  sub: 'Verified Rackets & Kits',
                  icon: ShoppingBag,
                  href: '/market/search',
                },
                {
                  id: 'sell',
                  badge: '0% COMMISSION',
                  badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
                  label: 'Sell Gear',
                  sub: 'List in 60s & Cash Out',
                  icon: Tag,
                  href: '/market/sell',
                },
                {
                  id: 'shops',
                  badge: 'AUTHORIZED',
                  badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
                  label: 'Pro Stores',
                  sub: 'Certified Retail Warranty',
                  icon: Store,
                  href: '/market/search?sellerType=SHOP',
                },
                {
                  id: 'pre-owned',
                  badge: 'UP TO 70% OFF',
                  badgeColor: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
                  label: 'Pre-Owned',
                  sub: 'Referee Inspected Gear',
                  icon: RefreshCw,
                  href: '/market/search?condition=USED',
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.id}
                    href={action.href}
                    className="relative flex flex-col justify-between p-4 rounded-2xl border transition-all duration-300 hover:scale-[1.02] active:scale-98 group cursor-pointer overflow-hidden shadow-md hover:shadow-xl"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    {/* Neon Top Rail Glow on Hover */}
                    <div
                      className="absolute top-0 inset-x-0 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ backgroundColor: 'var(--athlon-primary)' }}
                    />

                    {/* Header with Icon and Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-transform group-hover:scale-110 shadow-inner"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <Icon className="w-5 h-5 text-primary" strokeWidth={2} />
                      </div>
                      <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${action.badgeColor}`}>
                        {action.badge}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-foreground group-hover:text-primary transition-colors">
                          {action.label}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-foreground/40 group-hover:text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-[11px] text-text-muted mt-0.5 line-clamp-1">
                        {action.sub}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* E-Commerce Trust & Guarantee Value Strip (Decathlon / Amazon hallmark) */}
          <div
            className="grid grid-cols-4 divide-x rounded-2xl p-4 border shadow-sm backdrop-blur-md"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center gap-3.5 px-4" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black uppercase text-foreground">100% Inspected Gear</div>
                <div className="text-[11px] text-text-muted">Authenticity & wear-grade checked</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-4" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black uppercase text-foreground">Secure Player Escrow</div>
                <div className="text-[11px] text-text-muted">Funds protected until delivery</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-4" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black uppercase text-foreground">Authorized Pro Stores</div>
                <div className="text-[11px] text-text-muted">Direct manufacturer warranties</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-4" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400 shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black uppercase text-foreground">7-Day Easy Returns</div>
                <div className="text-[11px] text-text-muted">Hassle-free buyer protection</div>
              </div>
            </div>
          </div>

          {/* E-Commerce Search Console with Trending Tags */}
          <div className="space-y-2.5">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
              {/* Category Indicator Pill */}
              <div
                className="flex items-center gap-2 px-4 py-3 rounded-2xl border text-xs font-black uppercase tracking-wider text-foreground shrink-0 shadow-sm"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                <span>{selectedSport === 'All' ? 'All Sports' : selectedSport}</span>
              </div>

              {/* Search Bar Input */}
              <div
                className="flex-1 flex items-center px-4 py-3 rounded-2xl border shadow-inner transition-all group focus-within:ring-2 focus-within:ring-primary"
                style={{
                  backgroundColor: 'var(--athlon-input, #0B1310)',
                  borderColor: 'var(--athlon-border, rgba(255, 255, 255, 0.08))',
                }}
              >
                <Search className="w-5 h-5 text-foreground/40 group-focus-within:text-primary transition-colors mr-3 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search badminton racquets, cricket bats, football boots, verified pro shops..."
                  className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-foreground/40 font-medium"
                  style={{ color: 'var(--athlon-text, #FFF)' }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-foreground/50 hover:text-foreground px-2"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Search Submit Button */}
              <button
                type="submit"
                className="px-8 py-3 rounded-2xl text-sm font-black transition-all shadow-lg hover:scale-105 active:scale-95 shrink-0 uppercase tracking-wider cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-primary)',
                  color: 'var(--athlon-primary-foreground)',
                  boxShadow: '0 4px 20px var(--athlon-primary-glow)',
                }}
              >
                Search
              </button>
            </form>

            {/* Trending Search Chips */}
            <div className="flex items-center gap-2 flex-wrap text-xs text-text-muted">
              <span className="font-bold flex items-center gap-1 text-primary">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Trending:</span>
              </span>
              {[
                'Yonex Astrox',
                'English Willow Bat',
                'Nike Mercurial',
                'Badminton Shoes',
                'Tennis Racquets',
                'Leather Cricket Ball',
                'Under ₹999',
              ].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSearchQuery(tag);
                    router.push(`/market/search?q=${encodeURIComponent(tag)}`);
                  }}
                  className="px-3 py-1 rounded-full border border-border/80 bg-surface/50 hover:bg-primary/10 hover:border-primary/40 hover:text-primary text-[11px] font-semibold transition-all cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Pre-Owned Gear Section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black tracking-wider text-foreground uppercase">
                    Pre-Owned Gear
                  </h2>
                  <p className="text-xs text-text-muted">Quality certified used gear from local players</p>
                </div>
              </div>
              <Link
                href="/market/search?condition=USED"
                className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                <span>See All</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="aspect-[4/3] rounded-2xl bg-card animate-pulse border border-white/5"
                  />
                ))}
              </div>
            ) : preOwnedProducts.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border border-dashed border-white/10 bg-card">
                <p className="text-sm text-foreground/50">No pre-owned gear found for {selectedSport}.</p>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-6">
                {preOwnedProducts.slice(0, 4).map((product) => (
                  <MarketProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>

          {/* Sports Shops Section */}
          {(loading || shops.length > 0) && (
            <section className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-black tracking-wider text-foreground uppercase">
                      Sports Shops
                    </h2>
                    <p className="text-xs text-text-muted">Authorized stores and multi-brand retailers</p>
                  </div>
                </div>
                <Link
                  href="/market/search?sellerType=SHOP"
                  className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  <span>See All</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {loading ? (
                <div className="grid grid-cols-4 gap-6">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="aspect-[4/3] rounded-2xl bg-card animate-pulse border border-white/5"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-6">
                  {shops.map((shop) => (
                    <MarketShopCard key={shop.id} shop={shop} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* New Arrivals Section */}
          <section className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black tracking-wider text-foreground uppercase">
                    New Arrivals
                  </h2>
                  <p className="text-xs text-text-muted">Freshly listed gear from today</p>
                </div>
              </div>
              <Link
                href="/market/search?sort=newest"
                className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                <span>See All</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="aspect-[4/3] rounded-2xl bg-card animate-pulse border border-white/5"
                  />
                ))}
              </div>
            ) : newArrivals.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border border-dashed border-white/10 bg-card space-y-2">
                <Tag className="w-8 h-8 text-foreground/30 mx-auto" />
                <p className="text-sm text-foreground/60">No new gear listings found.</p>
                <Link
                  href="/market/sell"
                  className="inline-block text-xs font-bold text-primary hover:underline"
                >
                  List Sports Gear Now &rarr;
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-6">
                {newArrivals.slice(0, 4).map((product) => (
                  <MarketProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
