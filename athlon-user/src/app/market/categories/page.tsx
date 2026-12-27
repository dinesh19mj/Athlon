'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Zap,
  Shield,
  Footprints,
  Shirt,
  Sparkles,
  Target,
  Flame,
  ShoppingBag,
  Layers,
  ArrowRight,
  Tag,
  X,
} from 'lucide-react';

interface SubCategory {
  id: string;
  name: string;
  desc: string;
  popularBrands?: string[];
  iconName: 'racket' | 'shoe' | 'bag' | 'ball' | 'gear' | 'apparel' | 'shield' | 'zap';
  itemCount: string;
  tag?: string;
}

interface SportCategoryGroup {
  id: string;
  sport: string;
  themeColor: string;
  themeGlow: string;
  badgeBg: string;
  tagline: string;
  iconType: 'badminton' | 'cricket' | 'football' | 'tennis' | 'pickleball' | 'basketball';
  heroPromo: {
    headline: string;
    subheadline: string;
    badgeText: string;
  };
  featuredBrands: string[];
  subcategories: SubCategory[];
}

const CATEGORY_GROUPS: SportCategoryGroup[] = [
  {
    id: 'badminton',
    sport: 'Badminton',
    themeColor: '#22C55E',
    themeGlow: 'rgba(34, 197, 94, 0.25)',
    badgeBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
    tagline: 'High repulsion strings, court shoes & precision rackets',
    iconType: 'badminton',
    heroPromo: {
      headline: 'PRO COURT ARENA',
      subheadline: 'Up to 35% Off Yonex, Victor & Li-Ning 2026 Collection',
      badgeText: 'AUTHENTICATED GEAR',
    },
    featuredBrands: ['Yonex', 'Victor', 'Li-Ning', 'Asics', 'Apacs', 'Mizuno'],
    subcategories: [
      {
        id: 'rackets',
        name: 'Rackets',
        desc: 'Astrox, Nanoflare, Arcsaber & Thruster series',
        popularBrands: ['Yonex', 'Victor', 'Li-Ning'],
        iconName: 'racket',
        itemCount: '180+ items',
        tag: 'BEST SELLER',
      },
      {
        id: 'shoes',
        name: 'Court Shoes',
        desc: 'Non-marking gum rubber sole & radial blade grip',
        popularBrands: ['Yonex', 'Asics', 'Victor'],
        iconName: 'shoe',
        itemCount: '95+ items',
        tag: 'POPULAR',
      },
      {
        id: 'bags',
        name: 'Tour Kitbags',
        desc: 'Thermo-guard multi-compartment & 6/9-racket tour bags',
        popularBrands: ['Yonex Pro', 'Li-Ning'],
        iconName: 'bag',
        itemCount: '45+ items',
      },
      {
        id: 'shuttles',
        name: 'Shuttlecocks',
        desc: 'Grade-1 goose feather & high durability nylon shuttles',
        popularBrands: ['Aerosensa', 'Mavis 350'],
        iconName: 'ball',
        itemCount: '60+ items',
        tag: 'MATCH READY',
      },
      {
        id: 'strings-grips',
        name: 'Strings & Grips',
        desc: 'BG65, BG80, Exbolt & tacky polyurethane overgrips',
        popularBrands: ['Yonex', 'Victor SuperGrip'],
        iconName: 'zap',
        itemCount: '120+ items',
      },
      {
        id: 'apparel',
        name: 'Apparel & Wear',
        desc: 'Quick-dry tournament tees, shorts & wristbands',
        popularBrands: ['Yonex', 'Athlon Teamwear'],
        iconName: 'apparel',
        itemCount: '80+ items',
      },
    ],
  },
  {
    id: 'cricket',
    sport: 'Cricket',
    themeColor: '#F59E0B',
    themeGlow: 'rgba(245, 158, 11, 0.25)',
    badgeBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    tagline: 'English willow bats, test match armor & spiked shoes',
    iconType: 'cricket',
    heroPromo: {
      headline: 'THE WILLOW VAULT',
      subheadline: 'Grade-1 English Willow Bats with Free Machine Knocking',
      badgeText: 'HAND-PICKED GRAINS',
    },
    featuredBrands: ['SS', 'SG', 'Kookaburra', 'MRF', 'Shrey', 'New Balance'],
    subcategories: [
      {
        id: 'bats',
        name: 'Cricket Bats',
        desc: 'Grade-1 English willow, Kashmir willow & tennis bats',
        popularBrands: ['SS', 'SG', 'Kookaburra', 'MRF'],
        iconName: 'gear',
        itemCount: '140+ items',
        tag: 'BEST SELLER',
      },
      {
        id: 'pads-gloves',
        name: 'Pads & Gloves',
        desc: 'High-density foam leg guards & split-finger batting gloves',
        popularBrands: ['SG Test', 'SS Matrix'],
        iconName: 'shield',
        itemCount: '85+ items',
      },
      {
        id: 'helmets-armor',
        name: 'Helmets & Armor',
        desc: 'Titanium grille concussion protection & thigh pads',
        popularBrands: ['Shrey', 'Masuri'],
        iconName: 'shield',
        itemCount: '50+ items',
        tag: 'SAFETY PRO',
      },
      {
        id: 'shoes',
        name: 'Turf & Spike Shoes',
        desc: 'Full metal spike & all-round rubber stud shoes',
        popularBrands: ['Asics', 'Adidas', 'Payntr'],
        iconName: 'shoe',
        itemCount: '65+ items',
      },
      {
        id: 'kitbags',
        name: 'Wheelie Kitbags',
        desc: 'Heavy-duty 1000D polyester with specialized bat caves',
        popularBrands: ['SG', 'SS Ton'],
        iconName: 'bag',
        itemCount: '40+ items',
      },
      {
        id: 'balls-accessories',
        name: 'Balls & Accessories',
        desc: 'Four-piece alum tanned leather & red/white match balls',
        popularBrands: ['Kookaburra Turf', 'SG Club'],
        iconName: 'ball',
        itemCount: '75+ items',
      },
    ],
  },
  {
    id: 'football',
    sport: 'Football',
    themeColor: '#38BDF8',
    themeGlow: 'rgba(56, 189, 248, 0.25)',
    badgeBg: 'bg-sky-500/15 border-sky-500/30 text-sky-400',
    tagline: 'Firm ground studs, FIFA match balls & pro grip gloves',
    iconType: 'football',
    heroPromo: {
      headline: 'STRIKE & SCORE',
      subheadline: 'Latest FG, AG & Turf Boots from Nike, Adidas & Puma',
      badgeText: 'FIFA VERIFIED',
    },
    featuredBrands: ['Nike', 'Adidas', 'Puma', 'Uhlsport', 'Reusch'],
    subcategories: [
      {
        id: 'boots',
        name: 'Football Boots',
        desc: 'FG firm ground, AG artificial turf & indoor futsal boots',
        popularBrands: ['Nike Mercurial', 'Adidas Predator', 'Puma Future'],
        iconName: 'shoe',
        itemCount: '160+ items',
        tag: 'HOT',
      },
      {
        id: 'balls',
        name: 'Match Balls',
        desc: 'FIFA Quality Pro thermally bonded match & training balls',
        popularBrands: ['Adidas Champions League', 'Nike Flight'],
        iconName: 'ball',
        itemCount: '70+ items',
      },
      {
        id: 'goalkeeper',
        name: 'Goalkeeper Gear',
        desc: '4mm contact latex grip gloves & padded protective jerseys',
        popularBrands: ['Uhlsport', 'Reusch', 'Adidas Predator'],
        iconName: 'shield',
        itemCount: '45+ items',
      },
      {
        id: 'apparel-guards',
        name: 'Jerseys & Guards',
        desc: 'Dri-FIT club kits, carbon fiber slip-in shin guards',
        popularBrands: ['Nike', 'Adidas', 'Athlon Kit'],
        iconName: 'apparel',
        itemCount: '110+ items',
      },
    ],
  },
  {
    id: 'tennis',
    sport: 'Tennis',
    themeColor: '#A3E635',
    themeGlow: 'rgba(163, 230, 53, 0.25)',
    badgeBg: 'bg-lime-500/15 border-lime-500/30 text-lime-400',
    tagline: 'Tour precision frames, all-court clay footwear & pressurized balls',
    iconType: 'tennis',
    heroPromo: {
      headline: 'GRAND SLAM READY',
      subheadline: 'Precision Racquets (Babolat Pure Aero, Wilson Blade & Head)',
      badgeText: 'TOUR PERFORMANCE',
    },
    featuredBrands: ['Babolat', 'Wilson', 'Head', 'Yonex', 'Asics', 'Luxilon'],
    subcategories: [
      {
        id: 'rackets',
        name: 'Tennis Racquets',
        desc: 'Spin, power & precision frames (Pure Aero, Clash, Blade)',
        popularBrands: ['Babolat', 'Wilson', 'Head'],
        iconName: 'racket',
        itemCount: '90+ items',
        tag: 'TOUR GRADE',
      },
      {
        id: 'shoes',
        name: 'All-Court Shoes',
        desc: 'Reinforced lateral toe-drag guard & herringbone clay soles',
        popularBrands: ['Asics Gel Resolution', 'Nike Vapor'],
        iconName: 'shoe',
        itemCount: '55+ items',
      },
      {
        id: 'balls-strings',
        name: 'Balls & Strings',
        desc: 'Tour pressurized felt balls & co-poly monofilament strings',
        popularBrands: ['Wilson US Open', 'Luxilon ALU Power'],
        iconName: 'ball',
        itemCount: '80+ items',
      },
      {
        id: 'bags',
        name: 'Racquet Bags',
        desc: '6-12 racquet thermal protection bags & backpacks',
        popularBrands: ['Head Tour', 'Wilson Team'],
        iconName: 'bag',
        itemCount: '35+ items',
      },
    ],
  },
  {
    id: 'pickleball',
    sport: 'Pickleball',
    themeColor: '#EC4899',
    themeGlow: 'rgba(236, 72, 153, 0.25)',
    badgeBg: 'bg-pink-500/15 border-pink-500/30 text-pink-400',
    tagline: 'USAPA approved carbon fiber paddles & outdoor tournament balls',
    iconType: 'pickleball',
    heroPromo: {
      headline: 'FASTEST GROWING SPORT',
      subheadline: 'Raw Carbon Fiber 16mm Control & Power Paddles',
      badgeText: 'USAPA APPROVED',
    },
    featuredBrands: ['Joola', 'Selkirk', 'CRBN', 'Franklin', 'Gearbox'],
    subcategories: [
      {
        id: 'paddles',
        name: 'Paddles',
        desc: 'Toray T700 raw carbon fiber surface & 16mm polymer cores',
        popularBrands: ['Joola', 'Selkirk', 'CRBN'],
        iconName: 'racket',
        itemCount: '65+ items',
        tag: 'TRENDING',
      },
      {
        id: 'balls-nets',
        name: 'Balls & Nets',
        desc: '40-hole outdoor seamless balls & regulation portable nets',
        popularBrands: ['Franklin X-40', 'Dura Fast 40'],
        iconName: 'ball',
        itemCount: '40+ items',
      },
      {
        id: 'shoes-bags',
        name: 'Shoes & Covers',
        desc: 'High traction court footwear & specialized paddle sling covers',
        popularBrands: ['K-Swiss', 'Selkirk Day Bag'],
        iconName: 'shoe',
        itemCount: '30+ items',
      },
    ],
  },
  {
    id: 'basketball',
    sport: 'Basketball',
    themeColor: '#F97316',
    themeGlow: 'rgba(249, 115, 22, 0.25)',
    badgeBg: 'bg-orange-500/15 border-orange-500/30 text-orange-400',
    tagline: 'Indoor composite leather balls, high-top ankle support shoes',
    iconType: 'basketball',
    heroPromo: {
      headline: 'HOOP HERITAGE',
      subheadline: 'High-Traction Signature Shoes & Official Composite Balls',
      badgeText: 'INDOOR / OUTDOOR',
    },
    featuredBrands: ['Nike', 'Jordan', 'Spalding', 'Wilson', 'Under Armour'],
    subcategories: [
      {
        id: 'shoes',
        name: 'Basketball Shoes',
        desc: 'Zoom air cushioning, herringbone traction & high-top lock',
        popularBrands: ['Nike LeBron', 'Jordan', 'Kyrie'],
        iconName: 'shoe',
        itemCount: '85+ items',
        tag: 'SIGNATURE',
      },
      {
        id: 'balls',
        name: 'Basketballs',
        desc: 'Composite leather indoor game balls & outdoor rubber balls',
        popularBrands: ['Spalding TF-1000', 'Wilson Evolution'],
        iconName: 'ball',
        itemCount: '50+ items',
      },
      {
        id: 'apparel-sleeves',
        name: 'Apparel & Sleeves',
        desc: 'Sleeveless jerseys, shooting sleeves & padded knee sleeves',
        popularBrands: ['Nike Pro', 'McDavid'],
        iconName: 'apparel',
        itemCount: '60+ items',
      },
    ],
  },
];

// Vector Icon for Subcategories (theme-aware)
function SubcatVectorIcon({ type }: { type: SubCategory['iconName'] }) {
  const cls = 'w-4 h-4 text-primary';
  switch (type) {
    case 'racket':
      return <Sparkles className={cls} />;
    case 'shoe':
      return <Footprints className={cls} />;
    case 'bag':
      return <ShoppingBag className={cls} />;
    case 'ball':
      return <Target className={cls} />;
    case 'gear':
      return <Flame className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'apparel':
      return <Shirt className={cls} />;
    default:
      return <Layers className={cls} />;
  }
}

// Compact Sport Icon Badge
function SportBadgeIcon({ type, size = 'md' }: { type: SportCategoryGroup['iconType']; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'w-4 h-4 shrink-0' : 'w-6 h-6 shrink-0';
  switch (type) {
    case 'badminton':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={cls}>
          <circle cx="18" cy="18" r="16" fill="#22C55E" opacity="0.16" />
          <path d="M11 7 L15 22 L21 22 L25 7 Z" fill="#22C55E" opacity="0.8" />
          <circle cx="18" cy="27" r="3.5" fill="#22C55E" />
        </svg>
      );
    case 'cricket':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={cls}>
          <rect x="14" y="4" width="3" height="8" rx="1.5" fill="#F59E0B" opacity="0.65" />
          <rect x="12" y="12" width="7" height="18" rx="2" fill="#F59E0B" />
          <circle cx="26" cy="23" r="4.5" fill="#EF4444" />
        </svg>
      );
    case 'football':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={cls}>
          <circle cx="18" cy="18" r="13" stroke="#38BDF8" strokeWidth="2.5" fill="none" />
          <polygon points="18,13 22,16 20.5,21 15.5,21 14,16" fill="#38BDF8" />
        </svg>
      );
    case 'tennis':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={cls}>
          <circle cx="18" cy="18" r="13" fill="#A3E635" />
          <path d="M8 12 Q18 16 14 26" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
          <path d="M28 12 Q18 16 22 26" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'pickleball':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={cls}>
          <rect x="10" y="5" width="16" height="18" rx="5" fill="#EC4899" />
          <rect x="15.5" y="23" width="5" height="9" rx="1.5" fill="currentColor" opacity="0.6" />
          <circle cx="26" cy="22" r="4.5" fill="#FACC15" />
        </svg>
      );
    case 'basketball':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={cls}>
          <circle cx="18" cy="18" r="13" fill="#F97316" />
          <line x1="5" y1="18" x2="31" y2="18" stroke="#18181B" strokeWidth="1.5" />
          <line x1="18" y1="5" x2="18" y2="31" stroke="#18181B" strokeWidth="1.5" />
        </svg>
      );
    default:
      return <Layers className={cls} />;
  }
}

function SubCategoryCard({ sport, sub }: { sport: string; sub: SubCategory }) {
  return (
    <Link
      href={`/market/search?sport=${encodeURIComponent(sport)}&category=${encodeURIComponent(sub.name)}`}
      className="group p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/50 flex flex-col justify-between gap-2.5 shadow-xs transition-all active:scale-[0.98]"
    >
      {/* Top Row: Icon + Tag/Count */}
      <div className="flex items-start justify-between gap-2">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
          style={{
            backgroundColor: 'var(--athlon-primary-soft)',
            borderColor: 'color-mix(in srgb, var(--athlon-primary) 22%, transparent)',
          }}
        >
          <SubcatVectorIcon type={sub.iconName} />
        </div>

        {sub.tag ? (
          <span
            className="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md truncate max-w-[88px]"
            style={{
              backgroundColor: 'var(--athlon-primary-soft)',
              color: 'var(--athlon-primary)',
            }}
          >
            {sub.tag}
          </span>
        ) : (
          <span className="text-[10px] font-mono font-bold text-text-muted shrink-0">
            {sub.itemCount.replace(' items', '')}
          </span>
        )}
      </div>

      {/* Middle: Name + Short Desc */}
      <div className="space-y-0.5 min-w-0">
        <h3 className="text-[13px] font-black text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-1">
          {sub.name}
        </h3>
        <p className="text-[11px] text-text-muted leading-snug line-clamp-1">
          {sub.desc}
        </p>
      </div>

      {/* Bottom: Brands + Arrow */}
      <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-1.5">
        <span className="text-[10px] font-semibold text-text-muted truncate">
          {sub.popularBrands?.slice(0, 2).join(' · ') || sub.itemCount}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
      </div>
    </Link>
  );
}

export default function MarketCategoriesPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSportId, setActiveSportId] = useState<string>(CATEGORY_GROUPS[0].id);

  const isSearching = searchQuery.trim().length > 0;

  const activeGroup = useMemo(
    () => CATEGORY_GROUPS.find((g) => g.id === activeSportId) ?? CATEGORY_GROUPS[0],
    [activeSportId]
  );

  // Filter across all sports when searching
  const filteredGroups = useMemo(() => {
    if (!isSearching) return [];
    const q = searchQuery.toLowerCase().trim();

    return CATEGORY_GROUPS.map((g) => {
      const matchSport = g.sport.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q);
      const filteredSubs = g.subcategories.filter(
        (sub) =>
          sub.name.toLowerCase().includes(q) ||
          sub.desc.toLowerCase().includes(q) ||
          sub.popularBrands?.some((b) => b.toLowerCase().includes(q))
      );

      return {
        ...g,
        isSportMatch: matchSport,
        subcategories: matchSport ? g.subcategories : filteredSubs,
      };
    }).filter((g) => g.isSportMatch || g.subcategories.length > 0);
  }, [isSearching, searchQuery]);

  return (
    <div className="w-full max-w-4xl mx-auto px-3.5 sm:px-6 pt-3 pb-28 sm:pb-16 space-y-4 select-none animate-in fade-in duration-200">
      {/* ─── 1. Compact Header Row ─── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-card border border-border/80 text-foreground/80 hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-xs cursor-pointer"
            aria-label="Back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-black text-foreground tracking-tight leading-tight">
              Categories
            </h1>
            <p className="text-[11px] text-text-muted leading-tight">
              Browse gear by sport &amp; brand
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg bg-surface border border-border/80 text-[10.5px] font-bold text-text-muted shrink-0">
          {CATEGORY_GROUPS.length} Sports
        </span>
      </div>

      {/* ─── 2. Slim Search Input ─── */}
      <div className="flex items-center h-11 px-3.5 rounded-xl bg-card border border-border/80 focus-within:border-primary/60 shadow-xs transition-all">
        <Search className="w-4 h-4 text-text-muted mr-2.5 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search rackets, shoes, brands..."
          className="flex-1 bg-transparent text-[13px] text-foreground placeholder:text-text-muted focus:outline-none min-w-0"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="p-1 rounded-lg text-text-muted hover:text-foreground transition-colors cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* ─── 3. Search Results OR Sport Tabs View ─── */}
      {isSearching ? (
        filteredGroups.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-border bg-card space-y-2">
            <div className="w-10 h-10 rounded-xl bg-surface border border-border/80 flex items-center justify-center mx-auto text-text-muted">
              <Search className="w-4.5 h-4.5" />
            </div>
            <p className="text-sm font-black text-foreground">
              No categories for &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-xs text-text-muted">
              Try searching for &ldquo;Rackets&rdquo;, &ldquo;Shoes&rdquo;, &ldquo;Bats&rdquo;, or &ldquo;Yonex&rdquo;.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredGroups.map((group) => (
              <div key={group.id} className="space-y-2.5">
                <div className="flex items-center justify-between px-0.5">
                  <div className="flex items-center gap-2">
                    <SportBadgeIcon type={group.iconType} size="sm" />
                    <span className="text-xs font-black uppercase tracking-wider text-foreground">
                      {group.sport}
                    </span>
                    <span className="text-[10.5px] font-semibold text-text-muted">
                      ({group.subcategories.length})
                    </span>
                  </div>
                  <Link
                    href={`/market/search?sport=${encodeURIComponent(group.sport)}`}
                    className="text-[11px] font-bold text-primary inline-flex items-center gap-0.5"
                  >
                    View all
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {group.subcategories.map((sub) => (
                    <SubCategoryCard key={`${group.id}-${sub.id}`} sport={group.sport} sub={sub} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {/* Horizontal Sport Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-0.5 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
            {CATEGORY_GROUPS.map((group) => {
              const isSelected = group.id === activeGroup.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setActiveSportId(group.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-all active:scale-95 shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-card border-border/80 text-foreground/80 hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-primary-foreground/15' : 'bg-surface'
                    }`}
                  >
                    <SportBadgeIcon type={group.iconType} size="sm" />
                  </span>
                  <span>{group.sport}</span>
                </button>
              );
            })}
          </div>

          {/* Active Sport Compact Banner */}
          <div className="p-3.5 rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border/80 flex items-center justify-center shrink-0">
                <SportBadgeIcon type={activeGroup.iconType} size="md" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[14px] font-black text-foreground leading-tight">
                    {activeGroup.sport}
                  </h2>
                  <span
                    className="text-[9.5px] font-bold px-2 py-0.5 rounded-md"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    {activeGroup.subcategories.length} Categories
                  </span>
                </div>
                <p className="text-[11.5px] text-text-muted leading-snug mt-0.5">
                  {activeGroup.heroPromo.subheadline}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/market/search?sport=${encodeURIComponent(activeGroup.sport)}`}
                className="flex-1 h-9 px-3 rounded-xl bg-primary text-primary-foreground text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 active:scale-[0.98] hover:brightness-110 transition-all shadow-xs"
              >
                <span>Shop All {activeGroup.sport}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href={`/market/search?sport=${encodeURIComponent(activeGroup.sport)}&condition=USED`}
                className="h-9 px-3.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-foreground text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all shrink-0"
              >
                <Tag className="w-3.5 h-3.5 text-primary" />
                <span>Pre-Owned</span>
              </Link>
            </div>
          </div>

          {/* Subcategories Grid (Flat, 2-col mobile / 3-col desktop) */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
            {activeGroup.subcategories.map((sub) => (
              <SubCategoryCard key={sub.id} sport={activeGroup.sport} sub={sub} />
            ))}
          </div>

          {/* Top Brands Strip */}
          <div className="space-y-2 pt-1">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-text-muted px-0.5 block">
              Top {activeGroup.sport} Brands
            </span>
            <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-0.5 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
              {activeGroup.featuredBrands.map((brand) => (
                <Link
                  key={brand}
                  href={`/market/search?sport=${encodeURIComponent(activeGroup.sport)}&q=${encodeURIComponent(brand)}`}
                  className="px-3 py-1.5 rounded-xl bg-card border border-border/80 hover:border-primary/50 hover:text-primary text-[11.5px] font-bold text-foreground transition-all active:scale-95 shrink-0"
                >
                  {brand}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
