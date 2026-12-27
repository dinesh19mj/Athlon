'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FloatingBottomNav } from '@/components/navigation/FloatingBottomNav';
import {
  Building2,
  MapPin,
  Search,
  Filter,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Home,
  Tv,
  Trophy,
  Navigation,
  Star,
  SlidersHorizontal,
  X,
  Zap,
  Tag,
  ShieldCheck,
  Calendar,
  Phone,
  Compass,
  Flame,
  Check,
  Award,
  ChevronDown,
  LayoutGrid,
  List,
  Columns3,
  GraduationCap,
  Loader2,
} from 'lucide-react';
import { venueApi, VenueDto } from '@/lib/api/venue';
import { OrganizationService } from '@/lib/api/organization';
import { VenueMarketplaceCard } from '@/components/marketplace/VenueMarketplaceCard';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import { AthlonLogo } from '@/components/common/AthlonLogo';
import { ConsumerDesktopNavbar } from '@/components/navigation/ConsumerDesktopNavbar';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';

const POPULAR_CITIES = ['All Cities', 'Bangalore', 'Chennai', 'Hyderabad', 'Mumbai', 'Delhi NCR', 'Pune'];

const SPORTS_CATEGORIES = [
  { id: 'ALL', label: 'All Sports', icon: '⚡' },
  { id: 'Badminton', label: 'Badminton', icon: '🏸' },
  { id: 'Football Turf', label: 'Football Turf', icon: '⚽' },
  { id: 'Cricket Nets', label: 'Cricket Nets', icon: '🏏' },
  { id: 'Tennis', label: 'Tennis', icon: '🎾' },
  { id: 'Pickleball', label: 'Pickleball', icon: '🏓' },
  { id: 'Basketball', label: 'Basketball', icon: '🏀' },
];

const QUICK_AMENITIES = ['Floodlights', 'Air Conditioned', 'Parking', 'Equipment Rental', 'Showers', 'Cafeteria'];

export default function PublicVenuesDiscoveryPage() {
  const router = useRouter();
  const { mode, themeKey } = useAthlonTheme();
  const { isAuthenticated } = useAuthStore();

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(isAuthenticated ? '/home' : '/');
    }
  };
  const [venues, setVenues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSport, setSelectedSport] = useState('ALL');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'courts'>('recommended');
  const [quickFilter, setQuickFilter] = useState<'all' | 'instant' | 'ac' | 'floodlight'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'compact'>('grid');
  const [desktopViewMode, setDesktopViewMode] = useState<'scroll' | 'grid'>('scroll');
  const desktopScrollRef = useRef<HTMLDivElement>(null);

  const scrollDesktopRail = (direction: 'left' | 'right') => {
    if (!desktopScrollRef.current) return;
    desktopScrollRef.current.scrollBy({
      left: direction === 'left' ? -400 : 400,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    async function loadVenues() {
      try {
        setLoading(true);

        // Fetch organizations to identify and filter out non-venue workspaces (coaches/academies)
        const orgRes = await OrganizationService.getAll().catch(() => ({ data: [] }));
        const orgList = Array.isArray(orgRes) ? orgRes : orgRes?.data || [];
        const nonVenueOrgUuids = new Set<string>();
        const nonVenueOrgIds = new Set<string>();
        const nonVenueOrgNames = new Set<string>();

        orgList.forEach((o: any) => {
          const type = (o.type || '').toUpperCase();
          if (type !== 'COURT' && type !== 'VENUE' && type !== 'VENUE_MANAGER') {
            if (o.uuid) nonVenueOrgUuids.add(String(o.uuid).toLowerCase());
            if (o.organizationUuid) nonVenueOrgUuids.add(String(o.organizationUuid).toLowerCase());
            if (o.id) nonVenueOrgIds.add(String(o.id).toLowerCase());
            if (o.orgId) nonVenueOrgIds.add(String(o.orgId).toLowerCase());
            if (o.organizationId) nonVenueOrgIds.add(String(o.organizationId).toLowerCase());
            if (o.name) nonVenueOrgNames.add(o.name.trim().toLowerCase());
          }
        });

        const cityParam = cityFilter === 'All Cities' ? undefined : cityFilter;
        const res = await venueApi.getPublicVenues(cityParam);
        if (res?.success && Array.isArray(res.data)) {
          const rawList = res.data.filter((v: any) => {
            if (v.bookingEnabled === false) return false;
            const vType = (v.venueType || v.type || '').toUpperCase();
            if (vType === 'ACADEMY' || vType === 'COACH' || vType === 'CLUB' || vType === 'ORGANIZER' || vType === 'ASSOCIATION') return false;

            const orgUuid = String(v.organizationUuid || v.uuid || '').toLowerCase();
            const orgId = String(v.organizationId || v.id || v.orgId || '').toLowerCase();
            if (orgUuid && nonVenueOrgUuids.has(orgUuid)) return false;
            if (orgId && nonVenueOrgIds.has(orgId)) return false;

            const vName = (v.name || '').toLowerCase().trim();
            if (vName && nonVenueOrgNames.has(vName)) return false;

            return true;
          });

          const merged = rawList.map((v: any, idx: number) => ({
            ...v,
            rating: v.rating || '4.8',
            reviewCount: v.reviewCount || 0,
            sportsOffered: v.sportsOffered || (v.facilities?.map((f: any) => f.sportType).filter(Boolean) || ['Badminton']),
            featured: v.featured ?? (idx === 0),
            image: v.images?.[0]?.imageUrl || v.image || '/venue-placeholder.jpg',
          }));
          setVenues(merged);
        } else {
          setVenues([]);
        }
      } catch (err) {
        console.error('Failed to load public venues:', err);
        setVenues([]);
      } finally {
        setLoading(false);
      }
    }
    loadVenues();
  }, [cityFilter]);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const filteredVenues = useMemo(() => {
    return venues
      .filter((v) => {
        // City Filter
        if (cityFilter !== 'All Cities') {
          const vCity = (v.city || '').toLowerCase();
          const target = cityFilter.toLowerCase();
          if (!vCity.includes(target) && !target.includes(vCity)) return false;
        }

        // Search Term Filter
        if (searchTerm.trim() !== '') {
          const q = searchTerm.toLowerCase();
          const matchesName = v.name?.toLowerCase().includes(q);
          const matchesCity = v.city?.toLowerCase().includes(q);
          const matchesAddress = v.addressLine1?.toLowerCase().includes(q);
          const matchesDesc = v.description?.toLowerCase().includes(q);
          const matchesSport = Array.isArray(v.sportsOffered) && v.sportsOffered.some((s: string) => s.toLowerCase().includes(q));
          if (!matchesName && !matchesCity && !matchesAddress && !matchesDesc && !matchesSport) return false;
        }

        // Sport Category Filter
        if (selectedSport !== 'ALL') {
          const hasSport =
            (Array.isArray(v.sportsOffered) && v.sportsOffered.includes(selectedSport)) ||
            v.name?.toLowerCase().includes(selectedSport.toLowerCase());
          if (!hasSport) return false;
        }

        // Quick Filter Pills
        if (quickFilter === 'instant' && !v.bookingEnabled) return false;
        if (quickFilter === 'ac') {
          const hasAC = v.amenities?.some((a: any) =>
            (typeof a === 'string' ? a : a.amenityName || '').toLowerCase().includes('air conditioned')
          );
          if (!hasAC) return false;
        }
        if (quickFilter === 'floodlight') {
          const hasFlood = v.amenities?.some((a: any) =>
            (typeof a === 'string' ? a : a.amenityName || '').toLowerCase().includes('floodlight')
          );
          if (!hasFlood) return false;
        }

        // Amenities Filter
        if (selectedAmenities.length > 0) {
          const vAmenities: string[] = (v.amenities || []).map((a: any) =>
            (typeof a === 'string' ? a : a.amenityName || '').toLowerCase()
          );
          const matchesAll = selectedAmenities.every((req) =>
            vAmenities.some((va) => va.includes(req.toLowerCase()))
          );
          if (!matchesAll) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') {
          const pA = parseInt(String(a.startingPrice || '0').replace(/[^0-9]/g, ''), 10) || 0;
          const pB = parseInt(String(b.startingPrice || '0').replace(/[^0-9]/g, ''), 10) || 0;
          return pA - pB;
        }
        if (sortBy === 'price_desc') {
          const pA = parseInt(String(a.startingPrice || '0').replace(/[^0-9]/g, ''), 10) || 0;
          const pB = parseInt(String(b.startingPrice || '0').replace(/[^0-9]/g, ''), 10) || 0;
          return pB - pA;
        }
        if (sortBy === 'courts') {
          return (b.totalFacilities || 1) - (a.totalFacilities || 1);
        }
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (parseFloat(b.rating || '4.8') - parseFloat(a.rating || '4.8'));
      });
  }, [venues, cityFilter, searchTerm, selectedSport, quickFilter, selectedAmenities, sortBy]);

  const isFiltered =
    cityFilter !== 'All Cities' ||
    searchTerm.trim().length > 0 ||
    selectedSport !== 'ALL' ||
    quickFilter !== 'all' ||
    selectedAmenities.length > 0;

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedSport('ALL');
    setCityFilter('All Cities');
    setQuickFilter('all');
    setSelectedAmenities([]);
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - 100% UNTOUCHED ORIGINAL DESIGN
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-24">
        {/* ── SLEEK MOBILE-FIRST HEADER & SEARCH HUB ── */}
        <section className="relative overflow-hidden border-b border-border/80 bg-gradient-to-b from-card/90 via-surface/60 to-background safe-header pb-4 sm:pb-6 px-3.5 sm:px-6">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 right-1/4 w-72 h-72 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 left-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4 relative z-10">
            {/* Top Bar: Back Button, Title, and View Mode Switcher */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={handleBack}
                  title="Go Back"
                  className="w-9 h-9 rounded-xl border border-border/80 bg-surface/80 hover:bg-surface text-foreground/80 hover:text-foreground flex items-center justify-center transition-all active:scale-95 shadow-xs shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-[9px] font-black uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      Athlon Venues
                    </span>
                    <span className="hidden xs:inline-block text-[10px] text-foreground/40 font-semibold">•</span>
                    <span className="hidden xs:inline-block text-[10px] text-foreground/50 font-bold truncate">
                      Courts &amp; Turfs
                    </span>
                  </div>
                  <h1 className="text-base sm:text-xl md:text-2xl font-black text-foreground tracking-tight truncate mt-0.5">
                    Courts, Turfs &amp; Arenas
                  </h1>
                </div>
              </div>

              {/* View Mode Switcher (Grid / List) */}
              <div className="flex items-center p-1 rounded-xl bg-surface/80 border border-border/80 shrink-0 shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title="Grid Card View"
                  className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-primary text-black font-black shadow-xs scale-105'
                      : 'text-foreground/50 hover:text-foreground'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  title="Compact List View"
                  className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                    viewMode === 'compact'
                      ? 'bg-primary text-black font-black shadow-xs scale-105'
                      : 'text-foreground/50 hover:text-foreground'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Hub Switcher Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pt-0.5">
              <Link
                href="/venues"
                className="px-3 py-1.5 rounded-xl text-[11px] font-black bg-primary text-black flex items-center gap-1.5 shadow-xs shrink-0"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Courts &amp; Turfs</span>
              </Link>
              <Link
                href="/academies"
                className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-foreground/70 hover:text-foreground border border-border/70 hover:bg-surface flex items-center gap-1.5 shrink-0 transition-all"
              >
                <GraduationCap className="w-3.5 h-3.5 text-primary" />
                <span>Academies</span>
              </Link>
              <Link
                href="/coaches"
                className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-foreground/70 hover:text-foreground border border-border/70 hover:bg-surface flex items-center gap-1.5 shrink-0 transition-all"
              >
                <Award className="w-3.5 h-3.5 text-amber-500" />
                <span>Coaches</span>
              </Link>
            </div>

            {/* Search & City Input Bar */}
            <div className="flex items-center gap-2">
              {/* City Selector Pill */}
              <div className="relative shrink-0">
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="appearance-none pl-7 pr-6 py-2 rounded-xl text-xs font-bold border border-border/80 bg-surface/80 hover:bg-surface text-foreground shadow-inner outline-none focus:border-primary transition-all cursor-pointer"
                >
                  {POPULAR_CITIES.map((c) => (
                    <option key={c} value={c} className="bg-card text-foreground">
                      {c}
                    </option>
                  ))}
                </select>
                <MapPin className="w-3.5 h-3.5 text-primary absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <ChevronDown className="w-3 h-3 text-foreground/50 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Search Input Bar */}
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search court name, area, turf..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-surface/80 border border-border/80 rounded-xl pl-8.5 pr-8 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 placeholder:text-foreground/35 font-medium transition-all shadow-inner"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-foreground/10 text-foreground/60 flex items-center justify-center hover:bg-foreground/20 text-[10px]"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Filter Chips Carousel (Horizontal scroll on mobile) */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5 pt-0.5">
              {SPORTS_CATEGORIES.map((cat) => {
                const isSelected = selectedSport === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedSport(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 border active:scale-95 flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-primary text-black border-primary shadow-xs font-black'
                        : 'bg-surface/70 border-border/70 text-foreground/70 hover:bg-surface hover:text-foreground'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}

              <div className="w-[1px] h-5 bg-border/80 shrink-0 mx-0.5" />

              {/* Quick Filter Tags */}
              <button
                onClick={() => setQuickFilter(quickFilter === 'instant' ? 'all' : 'instant')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 border active:scale-95 flex items-center gap-1 ${
                  quickFilter === 'instant'
                    ? 'bg-primary text-black border-primary shadow-xs font-black'
                    : 'bg-surface/70 border-border/70 text-foreground/70 hover:bg-surface hover:text-foreground'
                }`}
              >
                <Zap className="w-3 h-3 text-amber-500" />
                <span>Instant Slot</span>
              </button>

              <button
                onClick={() => setQuickFilter(quickFilter === 'ac' ? 'all' : 'ac')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 border active:scale-95 flex items-center gap-1 ${
                  quickFilter === 'ac'
                    ? 'bg-primary text-black border-primary shadow-xs font-black'
                    : 'bg-surface/70 border-border/70 text-foreground/70 hover:bg-surface hover:text-foreground'
                }`}
              >
                <span>❄️ AC Courts</span>
              </button>

              <button
                onClick={() => setQuickFilter(quickFilter === 'floodlight' ? 'all' : 'floodlight')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 border active:scale-95 flex items-center gap-1 ${
                  quickFilter === 'floodlight'
                    ? 'bg-primary text-black border-primary shadow-xs font-black'
                    : 'bg-surface/70 border-border/70 text-foreground/70 hover:bg-surface hover:text-foreground'
                }`}
              >
                <span>💡 Floodlights</span>
              </button>

              {/* Extra Amenities Toggle */}
              {QUICK_AMENITIES.filter((a) => !['Floodlights', 'Air Conditioned'].includes(a)).map((amenity) => {
                const active = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    onClick={() => toggleAmenity(amenity)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 border active:scale-95 flex items-center gap-1 ${
                      active
                        ? 'bg-primary text-black border-primary shadow-xs font-black'
                        : 'bg-surface/70 border-border/70 text-foreground/70 hover:bg-surface hover:text-foreground'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 text-black" />}
                    <span>{amenity}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── VENUES DIRECTORY LIST / GRID ── */}
        <main className="max-w-7xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
          {/* Results Counter & Sort Bar */}
          <div className="flex items-center justify-between text-xs gap-2">
            <div className="flex items-center gap-1.5 text-foreground/80 font-bold min-w-0">
              <Building2 className="w-4 h-4 text-primary shrink-0" />
              <span className="text-xs font-black text-foreground truncate">
                {loading
                  ? 'Discovering venues...'
                  : `${filteredVenues.length} ${filteredVenues.length === 1 ? 'Venue' : 'Venues'} Available`}
              </span>
              {cityFilter !== 'All Cities' && (
                <span className="text-foreground/50 text-[11px] hidden xs:inline truncate">in {cityFilter}</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isFiltered && (
                <button
                  onClick={resetFilters}
                  className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Reset</span>
                </button>
              )}

              {/* Sort Dropdown */}
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="text-[11px] font-bold bg-surface/80 border border-border/80 rounded-xl px-2.5 py-1 text-foreground outline-none cursor-pointer shadow-xs"
              >
                <option value="recommended">⚡ Best Match</option>
                <option value="price_asc">💰 Price: Low to High</option>
                <option value="price_desc">💎 Price: High to Low</option>
                <option value="courts">🏟️ Most Courts</option>
              </select>
            </div>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="py-16 sm:py-24 flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
              <p className="text-xs font-bold text-foreground/50">Discovering courts &amp; turfs...</p>
            </div>
          ) : venues.length === 0 ? (
            /* Empty Directory State */
            <div className="py-12 sm:py-16 text-center space-y-3 bg-surface/50 border border-border/80 rounded-3xl p-6 sm:p-8 max-w-md mx-auto shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary mx-auto">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-black text-foreground">No Venues Registered Yet</h3>
                <p className="text-xs text-foreground/60 leading-relaxed max-w-xs mx-auto">
                  There are currently no sports arenas or turf complexes registered in the directory. Verified courts will appear here once onboarded.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href={isAuthenticated ? '/home' : '/'}
                  className="px-4 py-2 rounded-xl bg-primary text-black text-xs font-black uppercase tracking-wider shadow-sm hover:brightness-110 inline-flex items-center gap-2 active:scale-95 transition-all"
                >
                  <span>Back to Home</span>
                </Link>
              </div>
            </div>
          ) : filteredVenues.length === 0 ? (
            /* Search / Filter Mismatch State */
            <div className="py-12 sm:py-16 text-center space-y-3 bg-surface/50 border border-border/80 rounded-3xl p-6 sm:p-8 max-w-md mx-auto shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-foreground/5 border border-border/80 flex items-center justify-center text-foreground/40 mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-foreground">No Venues Found</h3>
                <p className="text-xs text-foreground/50 leading-relaxed max-w-xs mx-auto">
                  No arenas match your filters in {cityFilter}. Try resetting filters or choosing &quot;All Cities&quot;.
                </p>
              </div>
              <button
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-primary text-black text-xs font-black uppercase tracking-wider shadow-sm hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : viewMode === 'compact' ? (
            /* Compact List View (Mobile-First) */
            <div className="space-y-2.5 max-w-2xl mx-auto">
              {filteredVenues.map((venue: any) => (
                <div key={venue.venueUuid || venue.venueId || venue.id}>
                  <VenueMarketplaceCard venue={venue} variant="compact" />
                </div>
              ))}
            </div>
          ) : (
            /* Grid View (Mobile-Optimized Cards) */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredVenues.map((venue: any) => (
                <div key={venue.venueUuid || venue.venueId || venue.id} className="h-full">
                  <VenueMarketplaceCard venue={venue} variant="card" className="h-full shadow-xs" />
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Mobile Floating Pill Bottom Nav */}
        <FloatingBottomNav
          leftItems={[
            { label: 'Home', href: '/', iconType: 'home', active: false },
            { label: 'Events', href: '/tournaments', iconType: 'tournaments', active: false },
          ]}
          rightItems={[
            { label: 'Venues', href: '/venues', iconType: 'facilities', active: true },
            { label: 'Profile', href: isAuthenticated ? '/home' : '/login', iconType: 'profile', active: false },
          ]}
        />
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (>= md) - REDESIGNED VENUES DIRECTORY
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block bg-background pb-16">
        {/* Desktop Top Navbar (Logged-in Consumer Navbar or Public Marketing Navbar) */}
        {isAuthenticated ? (
          <ConsumerDesktopNavbar />
        ) : (
        <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/85 backdrop-blur-xl transition-all">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-[76px] flex items-center justify-between gap-6">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center shrink-0">
              <AthlonLogo height={96} className="-my-2" />
            </Link>

            {/* Center Navigation Capsule */}
            <nav className="flex items-center gap-1 p-1 rounded-2xl bg-card/80 border border-border/80 shadow-xs">
              <Link
                href="/"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Home className="w-3.5 h-3.5 text-primary" />
                <span>Home</span>
              </Link>

              <Link
                href="/venues"
                className="px-4 py-2 rounded-xl text-[13px] font-bold bg-primary text-primary-foreground transition-all flex items-center gap-2 shadow-xs"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Venues &amp; Turfs</span>
              </Link>

              <Link
                href="/academies"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <GraduationCap className="w-3.5 h-3.5 text-primary" />
                <span>Academies</span>
              </Link>

              <Link
                href="/tournaments"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Trophy className="w-3.5 h-3.5 text-primary" />
                <span>Tournaments</span>
              </Link>

              <Link
                href="/live-score"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Tv className="w-3.5 h-3.5 text-primary" />
                <span>Live Arena</span>
              </Link>
            </nav>

            {/* Right Action CTAs */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/subscription"
                className="h-10 px-4 rounded-xl bg-card border border-border/80 hover:border-primary/50 text-foreground text-[13px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
              >
                <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>List Venue</span>
              </Link>

              <Link
                href={isAuthenticated ? '/home' : '/login'}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-[13px] font-bold inline-flex items-center gap-1.5 hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
              >
                <span>{isAuthenticated ? 'Go to App' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          </div>
        </header>
        )}

        {/* Desktop Compact Editorial Header + Search Console */}
        <section className="relative w-full border-b border-border/70 bg-card/40 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div
              className="absolute -top-24 right-1/4 w-[480px] h-[300px] rounded-full blur-[110px] opacity-30"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-12 space-y-6">
            <div className="flex items-end justify-between gap-8">
              <div className="space-y-2.5 max-w-2xl">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Courts &amp; Floodlit Turfs</span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                  Book Courts, Turfs &amp; <span className="text-primary">Sports Arenas</span>
                </h1>
                <p className="text-sm lg:text-[15px] text-text-muted leading-relaxed">
                  Check real-time hourly availability for badminton courts, football turfs, cricket nets, tennis, and pickleball arenas near you.
                </p>
              </div>

              {/* Right Quick Trust Pills */}
              <div className="hidden lg:flex items-center gap-2.5 shrink-0 pb-1">
                <div className="px-3.5 py-2.5 rounded-xl bg-card border border-border/80 flex items-center gap-2 shadow-xs">
                  <Zap className="w-4 h-4 text-primary shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-black text-foreground">Instant Slots</div>
                    <div className="text-[10.5px] text-text-muted">Live availability</div>
                  </div>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-card border border-border/80 flex items-center gap-2 shadow-xs">
                  <Clock className="w-4 h-4 text-primary shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-black text-foreground">Hourly Rates</div>
                    <div className="text-[10.5px] text-text-muted">Transparent pricing</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Unified Search Bar */}
            <div className="p-2 rounded-2xl bg-card border border-border/80 shadow-sm flex items-center gap-2">
              {/* City Selector */}
              <div className="relative min-w-[190px]">
                <MapPin className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="w-full h-11 appearance-none pl-10 pr-8 rounded-xl text-[13px] font-bold bg-surface border border-border/70 text-foreground outline-none focus:border-primary/60 transition-colors cursor-pointer"
                >
                  {POPULAR_CITIES.map((c) => (
                    <option key={c} value={c} className="bg-card text-foreground">
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Search Keyword Input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search venue name, locality, or surface type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-11 bg-surface border border-border/70 rounded-xl pl-10 pr-9 text-[13px] text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 font-medium transition-colors"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-card border border-border/80 text-text-muted hover:text-foreground flex items-center justify-center cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Instant Slot Toggle */}
              <button
                type="button"
                onClick={() => setQuickFilter(quickFilter === 'instant' ? 'all' : 'instant')}
                className={`h-11 px-4 rounded-xl text-[13px] font-bold flex items-center gap-2 border transition-all cursor-pointer shrink-0 ${
                  quickFilter === 'instant'
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-surface border-border/70 text-foreground/80 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Zap className={`w-4 h-4 ${quickFilter === 'instant' ? '' : 'text-primary'}`} />
                <span>Instant Slot</span>
              </button>
            </div>
          </div>
        </section>

        {/* Sticky Filter & Sort Ribbon */}
        <div className="border-b border-border/70 bg-background/90 backdrop-blur-xl sticky top-[76px] z-40">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            {/* Left: Sports & Quick Amenity Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
              {SPORTS_CATEGORIES.map((cat) => {
                const isSelected = selectedSport === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedSport(cat.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                        : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}

              <div className="w-[1px] h-5 bg-border/80 shrink-0 mx-1" />

              <button
                type="button"
                onClick={() => setQuickFilter(quickFilter === 'ac' ? 'all' : 'ac')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                  quickFilter === 'ac'
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                AC Courts
              </button>

              <button
                type="button"
                onClick={() => setQuickFilter(quickFilter === 'floodlight' ? 'all' : 'floodlight')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                  quickFilter === 'floodlight'
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                Floodlights
              </button>
            </div>

            {/* Right: Count, Sort & Grid/List Switcher */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-bold text-text-muted tabular-nums">
                {loading
                  ? 'Loading...'
                  : `${filteredVenues.length} ${filteredVenues.length === 1 ? 'Venue' : 'Venues'}`}
              </span>

              {isFiltered && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}

              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="h-8 text-xs font-bold bg-card border border-border/80 rounded-xl px-3 text-foreground outline-none focus:border-primary/60 cursor-pointer"
              >
                <option value="recommended">Best Match</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="courts">Most Courts</option>
              </select>

              <div className="flex items-center p-0.5 rounded-xl bg-card border border-border/80">
                <button
                  type="button"
                  onClick={() => setDesktopViewMode('scroll')}
                  title="Scrolling Cards"
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    desktopViewMode === 'scroll'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDesktopViewMode('grid')}
                  title="Grid View"
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    desktopViewMode === 'grid'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Content Directory Grid */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8 space-y-6">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-[320px] rounded-2xl bg-card border border-border/70 animate-pulse" />
              ))}
            </div>
          ) : venues.length === 0 ? (
            <div className="py-16 text-center space-y-3 border border-dashed border-border rounded-3xl bg-card p-10 max-w-xl mx-auto shadow-xs">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                  color: 'var(--athlon-primary)',
                }}
              >
                <Building2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-foreground">No Venues Registered Yet</h3>
                <p className="text-sm text-text-muted leading-relaxed max-w-md mx-auto">
                  Verified courts and turf complexes will appear here as soon as they are onboarded.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href={isAuthenticated ? '/home' : '/'}
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-black inline-flex items-center gap-2 hover:brightness-110 transition-all"
                >
                  <span>Back to Home</span>
                </Link>
              </div>
            </div>
          ) : filteredVenues.length === 0 ? (
            <div className="py-16 text-center space-y-3 border border-dashed border-border rounded-3xl bg-card p-10 max-w-xl mx-auto shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-surface border border-border/80 flex items-center justify-center text-text-muted mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-foreground">No Matching Venues</h3>
                <p className="text-sm text-text-muted leading-relaxed max-w-md mx-auto">
                  No arenas match your current filters in {cityFilter}. Try resetting filters or switching to &quot;All Cities&quot;.
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-black hover:brightness-110 transition-all cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            </div>
          ) : desktopViewMode === 'scroll' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Browse Venues
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollDesktopRail('left')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll venues left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollDesktopRail('right')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll venues right"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div
                ref={desktopScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-3 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredVenues.map((venue: any) => (
                  <div
                    key={venue.venueUuid || venue.venueId || venue.id}
                    className="snap-start shrink-0 w-[350px] lg:w-[370px] flex"
                  >
                    <VenueMarketplaceCard venue={venue} variant="card" className="w-full h-full shadow-xs hover:shadow-md transition-all" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVenues.map((venue: any) => (
                <div key={venue.venueUuid || venue.venueId || venue.id} className="h-full">
                  <VenueMarketplaceCard venue={venue} variant="card" className="h-full shadow-xs hover:shadow-md transition-all" />
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
