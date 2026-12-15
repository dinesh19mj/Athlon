'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  MapPin,
  Search,
  Filter,
  Sparkles,
  ChevronRight,
  Clock,
  Layers,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Trophy,
  Star,
  X,
  Zap,
  Tag,
  ShieldCheck,
  Calendar,
  Phone,
  Compass,
  Flame,
  Check,
  ChevronDown,
  LayoutGrid,
  RefreshCw,
  Ticket,
  CreditCard,
  ArrowUpRight,
  TicketCheck,
  List,
  GalleryHorizontal,
  QrCode,
} from 'lucide-react';
import { venueApi, facilityApi, bookingApi, BookingDto } from '@/lib/api/venue';
import { OrganizationService } from '@/lib/api/organization';
import { VenueMarketplaceCard } from '@/components/marketplace/VenueMarketplaceCard';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';

const POPULAR_CITIES = [
  'All Cities',
  'Bangalore',
  'Chennai',
  'Hyderabad',
  'Mumbai',
  'Delhi NCR',
  'Pune',
  'Kochi',
  'Kozhikode',
  'Coimbatore',
];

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

export default function LoggedInVenuesPage() {
  const router = useRouter();
  const { userUuid, userId } = useAuthStore();
  const { mode } = useAthlonTheme();

  const [activeTab, setActiveTab] = useState<'venues' | 'my-bookings'>('venues');
  const [venues, setVenues] = useState<any[]>([]);
  const [myBookings, setMyBookings] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSport, setSelectedSport] = useState('ALL');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'courts'>('recommended');
  const [quickFilter, setQuickFilter] = useState<'all' | 'instant' | 'ac' | 'floodlight'>('all');
  const [mobileViewMode, setMobileViewMode] = useState<'list' | 'slide'>('list');
  const [venueMediaMap, setVenueMediaMap] = useState<Record<string, { banner?: string; logo?: string; city?: string }>>({});

  const formatSlotTime12H = (timeStr?: string) => {
    if (!timeStr) return '';
    const parts = String(timeStr).split(':');
    let h = parseInt(parts[0], 10);
    const m = parts[1] || '00';
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
  };

  const loadVenuesAndBookings = async () => {
    try {
      setLoading(true);

      // 1. Fetch organizations to filter out non-venue workspaces and map COURT/VENUE org profiles
      const orgRes = await OrganizationService.getAll().catch(() => ({ data: [] }));
      const orgList = Array.isArray(orgRes) ? orgRes : orgRes?.data || [];
      const nonVenueOrgUuids = new Set<string>();
      const nonVenueOrgIds = new Set<string>();
      const nonVenueOrgNames = new Set<string>();

      const venueOrgByUuid = new Map<string, any>();
      const venueOrgById = new Map<string, any>();
      const venueOrgByName = new Map<string, any>();

      orgList.forEach((o: any) => {
        const type = (o.type || '').toUpperCase();
        if (type === 'COURT' || type === 'VENUE' || type === 'VENUE_MANAGER') {
          if (o.uuid) venueOrgByUuid.set(String(o.uuid).toLowerCase(), o);
          if (o.organizationUuid) venueOrgByUuid.set(String(o.organizationUuid).toLowerCase(), o);
          if (o.id) venueOrgById.set(String(o.id).toLowerCase(), o);
          if (o.orgId) venueOrgById.set(String(o.orgId).toLowerCase(), o);
          if (o.organizationId) venueOrgById.set(String(o.organizationId).toLowerCase(), o);
          if (o.name) venueOrgByName.set(o.name.trim().toLowerCase(), o);
        } else {
          if (o.uuid) nonVenueOrgUuids.add(String(o.uuid).toLowerCase());
          if (o.organizationUuid) nonVenueOrgUuids.add(String(o.organizationUuid).toLowerCase());
          if (o.id) nonVenueOrgIds.add(String(o.id).toLowerCase());
          if (o.orgId) nonVenueOrgIds.add(String(o.orgId).toLowerCase());
          if (o.organizationId) nonVenueOrgIds.add(String(o.organizationId).toLowerCase());
          if (o.name) nonVenueOrgNames.add(o.name.trim().toLowerCase());
        }
      });

      const cityParam = cityFilter === 'All Cities' ? undefined : cityFilter;
      const todayStr = new Date().toISOString().split('T')[0];
      const [res, bookingsRes] = await Promise.allSettled([
        venueApi.getPublicVenues(cityParam),
        userUuid ? bookingApi.getMyBookings(userUuid) : Promise.resolve(null as any),
      ]);

      const nextMediaMap: Record<string, { banner?: string; logo?: string; city?: string }> = {};

      if (res.status === 'fulfilled' && res.value?.success && Array.isArray(res.value.data)) {
        const rawList = res.value.data.filter((v: any) => {
          if (v.bookingEnabled === false) return false;
          const vType = (v.venueType || v.type || '').toUpperCase();
          if (
            vType === 'ACADEMY' ||
            vType === 'COACH' ||
            vType === 'CLUB' ||
            vType === 'ORGANIZER' ||
            vType === 'ASSOCIATION'
          )
            return false;

          const orgUuid = String(v.organizationUuid || v.uuid || '').toLowerCase();
          const orgId = String(v.organizationId || v.id || v.orgId || '').toLowerCase();
          if (orgUuid && nonVenueOrgUuids.has(orgUuid)) return false;
          if (orgId && nonVenueOrgIds.has(orgId)) return false;

          const vName = (v.name || '').toLowerCase().trim();
          if (vName && nonVenueOrgNames.has(vName)) return false;

          const count = v.totalFacilities || v.facilities?.length || 0;
          if (count <= 0) return false;

          return true;
        });

        // Enrich every venue with real facilities, sports, today's availability, pricing & org profile media
        const enriched = await Promise.all(
          rawList.map(async (v: any, idx: number) => {
            const venueId = v.venueId || v.id;
            let facilities: any[] = Array.isArray(v.facilities) ? v.facilities : [];

            if (facilities.length === 0 && venueId) {
              try {
                const facRes = await facilityApi.getFacilitiesByVenue(venueId);
                facilities = Array.isArray(facRes?.data) ? facRes.data : Array.isArray(facRes) ? facRes : [];
              } catch {
                facilities = [];
              }
            }

            // Sports strictly from real facility sports & venue sportsOffered
            const sportsSet = new Set<string>();
            facilities.forEach((f: any) => {
              if (Array.isArray(f.sports)) {
                f.sports.forEach((s: any) => {
                  if (typeof s === 'string') sportsSet.add(s);
                  else if (s?.sportName) sportsSet.add(s.sportName);
                  else if (s?.name) sportsSet.add(s.name);
                  else if (s?.sport) sportsSet.add(s.sport);
                });
              }
              if (f.sportName) sportsSet.add(f.sportName);
              if (f.sport) sportsSet.add(f.sport);
              if (f.sportType) sportsSet.add(f.sportType);
            });
            if (Array.isArray(v.sportsOffered)) {
              v.sportsOffered.forEach((s: string) => sportsSet.add(s));
            } else if (typeof v.sportsOffered === 'string') {
              v.sportsOffered.split(',').forEach((s: string) => sportsSet.add(s.trim()));
            }

            // Org profile media (banner, logo, city, address)
            const matchedOrg =
              (v.organizationUuid && venueOrgByUuid.get(String(v.organizationUuid).toLowerCase())) ||
              (v.organizationId && venueOrgById.get(String(v.organizationId).toLowerCase())) ||
              (v.name && venueOrgByName.get(String(v.name).trim().toLowerCase())) ||
              null;
            const resolvedOrgUuid = v.organizationUuid || matchedOrg?.uuid || matchedOrg?.organizationUuid || '';
            let orgProfile: any = matchedOrg?.profile || null;
            if (!orgProfile && resolvedOrgUuid) {
              try {
                const pRes = await OrganizationService.getProfileByOrgUuid(resolvedOrgUuid);
                orgProfile = pRes?.data || pRes || null;
              } catch {
                orgProfile = null;
              }
            }

            // Real today's slots & lowest hourly price
            let slotsToday: string[] = [];
            let minPrice: number | undefined = undefined;
            if (venueId) {
              try {
                const availRes = await venueApi.getVenueAvailability(venueId, todayStr);
                const availFacs = availRes?.data?.facilities || [];
                const openSlots = availFacs.flatMap((fac: any) =>
                  (fac.slots || []).filter((s: any) => s.isAvailable)
                );
                const prices = openSlots
                  .map((s: any) => Number(s.price))
                  .filter((p: number) => !isNaN(p) && p > 0);
                if (prices.length > 0) minPrice = Math.min(...prices);
                slotsToday = Array.from(
                  new Set(openSlots.map((s: any) => formatSlotTime12H(s.startTime)).filter(Boolean))
                ) as string[];
              } catch {
                // keep empty
              }
            }

            const bannerRaw = v.banner || orgProfile?.banner || matchedOrg?.banner || '';
            const logoRaw = v.logo || orgProfile?.logo || matchedOrg?.logo || '';
            const cityResolved = v.city || orgProfile?.city || matchedOrg?.city || '';
            const mediaEntry = {
              banner: bannerRaw ? OrganizationService.getBannerUrl(bannerRaw) : (v.images?.[0]?.imageUrl || undefined),
              logo: logoRaw ? OrganizationService.getLogoUrl(logoRaw) : undefined,
              city: cityResolved || undefined,
            };
            if (v.venueUuid) nextMediaMap[v.venueUuid] = mediaEntry;
            if (venueId) nextMediaMap[String(venueId)] = mediaEntry;
            if (v.name) nextMediaMap[String(v.name).trim().toLowerCase()] = mediaEntry;

            return {
              ...v,
              venueId,
              organizationUuid: resolvedOrgUuid || v.organizationUuid,
              banner: bannerRaw || undefined,
              logo: logoRaw || undefined,
              city: cityResolved || v.city,
              addressLine1: v.addressLine1 || orgProfile?.address || matchedOrg?.address || undefined,
              profile: orgProfile || v.profile,
              facilities,
              totalFacilities: facilities.length > 0 ? facilities.length : (v.totalFacilities || 0),
              slotsToday,
              startingPrice: minPrice ?? v.startingPrice,
              reviewCount: v.reviewCount || 0,
              sportsOffered: Array.from(sportsSet).filter(Boolean),
              featured: v.featured ?? idx === 0,
              image: v.images?.[0]?.imageUrl || v.image || '',
            };
          })
        );

        setVenueMediaMap(nextMediaMap);
        setVenues(enriched);
      } else {
        setVenues([]);
      }

      if (bookingsRes.status === 'fulfilled' && bookingsRes.value?.data && Array.isArray(bookingsRes.value.data)) {
        setMyBookings(bookingsRes.value.data);
      } else {
        setMyBookings([]);
      }
    } catch (err) {
      console.error('Failed to load venues or bookings:', err);
      setVenues([]);
      setMyBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadVenuesAndBookings();
  }, [cityFilter, userUuid]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    loadVenuesAndBookings();
  };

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
          const matchesSport =
            Array.isArray(v.sportsOffered) && v.sportsOffered.some((s: string) => s.toLowerCase().includes(q));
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

        // Amenity Filter
        if (selectedAmenities.length > 0) {
          const venueAmenities = (v.amenities || []).map((a: any) =>
            typeof a === 'string' ? a.toLowerCase() : (a.amenityName || '').toLowerCase()
          );
          const matchAll = selectedAmenities.every((amenity) =>
            venueAmenities.some((va: string) => va.includes(amenity.toLowerCase()))
          );
          if (!matchAll) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') {
          return (Number(a.startingPrice) || 0) - (Number(b.startingPrice) || 0);
        }
        if (sortBy === 'price_desc') {
          return (Number(b.startingPrice) || 0) - (Number(a.startingPrice) || 0);
        }
        if (sortBy === 'courts') {
          return (b.facilities?.length || b.courts || 0) - (a.facilities?.length || a.courts || 0);
        }
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
      });
  }, [venues, cityFilter, searchTerm, selectedSport, quickFilter, selectedAmenities, sortBy]);

  // Telemetry counts
  const instantBookingCount = useMemo(() => {
    return venues.filter((v) => v.bookingEnabled).length;
  }, [venues]);

  const floodlitCount = useMemo(() => {
    return venues.filter((v) =>
      v.amenities?.some((a: any) =>
        (typeof a === 'string' ? a : a.amenityName || '').toLowerCase().includes('floodlight')
      )
    ).length;
  }, [venues]);

  const acCount = useMemo(() => {
    return venues.filter((v) =>
      v.amenities?.some((a: any) =>
        (typeof a === 'string' ? a : a.amenityName || '').toLowerCase().includes('air conditioned')
      )
    ).length;
  }, [venues]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-24">
        {/* Sleek Sticky Mobile Header */}
        <header className="px-4 py-3 border-b border-border/70 bg-card/90 backdrop-blur-xl sticky top-0 z-20 flex justify-between items-center safe-header">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/home"
              className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/80 hover:text-foreground active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-sm font-black tracking-tight flex items-center gap-1.5 text-foreground truncate">
                <TicketCheck className="w-4 h-4 text-primary shrink-0" />
                <span>Venues &amp; Turfs</span>
              </h1>
              <p className="text-foreground/55 font-semibold text-[10.5px] leading-tight truncate">
                Court booking &amp; digital passes
              </p>
            </div>
          </div>

          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            aria-label="Refresh venues"
            className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/65 hover:text-foreground active:scale-95 transition-all shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-primary' : ''}`} />
          </button>
        </header>

        {/* Unified Segmented Pill Control */}
        <div className="px-3.5 pt-3.5">
          <div className="p-1 rounded-2xl bg-surface border border-border/70 grid grid-cols-2 gap-1">
            <button
              onClick={() => setActiveTab('venues')}
              className={`py-2 px-3 rounded-xl text-xs font-black tracking-wide transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'venues'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-foreground/65 hover:text-foreground'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Explore</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                  activeTab === 'venues' ? 'bg-black/15 text-primary-foreground' : 'bg-foreground/10 text-foreground/60'
                }`}
              >
                {filteredVenues.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('my-bookings')}
              className={`py-2 px-3 rounded-xl text-xs font-black tracking-wide transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'my-bookings'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-foreground/65 hover:text-foreground'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>My Passes</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                  activeTab === 'my-bookings' ? 'bg-black/15 text-primary-foreground' : 'bg-foreground/10 text-foreground/60'
                }`}
              >
                {myBookings.length}
              </span>
            </button>
          </div>
        </div>

        {/* Compact Filter Deck for Explore Tab */}
        {activeTab === 'venues' && (
          <div className="px-3.5 pt-3 pb-3 space-y-2.5">
            {/* Search Bar + Slide/List Toggle */}
            <div className="flex items-center gap-2">
              <div
                className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl border text-xs"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <Search className="w-4 h-4 text-foreground/40 shrink-0" />
                <input
                  type="text"
                  placeholder="Search arena, turf, sport..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent text-xs text-foreground placeholder:text-foreground/45 focus:outline-none w-full"
                />
                {searchTerm && (
                  <button onClick={() => setSearchTerm('')} className="text-foreground/40 p-0.5">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Slide / List Segmented Pill Toggle */}
              <div
                className="flex items-center p-0.5 rounded-full border shrink-0"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <button
                  type="button"
                  onClick={() => setMobileViewMode('list')}
                  aria-label="List view"
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    mobileViewMode === 'list'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/55 hover:text-foreground'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileViewMode('slide')}
                  aria-label="Slide view"
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    mobileViewMode === 'slide'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/55 hover:text-foreground'
                  }`}
                >
                  <GalleryHorizontal className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* City Selector & Sport Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
              <div className="relative shrink-0">
                <MapPin className="w-3 h-3 text-primary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="pl-7 pr-6 py-1.5 rounded-full border text-[11px] font-bold bg-card text-foreground focus:outline-none focus:border-primary border-border/80 appearance-none cursor-pointer"
                >
                  {POPULAR_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-foreground/50 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {SPORTS_CATEGORIES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSport(s.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition-all border flex items-center gap-1 cursor-pointer ${
                    selectedSport === s.id
                      ? 'bg-primary text-primary-foreground border-primary font-black shadow-xs'
                      : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
                  }`}
                >
                  <span>{s.icon}</span>
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Mobile Content Feed */}
        <main className="px-3.5 pb-4 space-y-4">
          {activeTab === 'venues' ? (
            loading ? (
              <div className="space-y-4 py-2">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="rounded-[22px] border p-4 animate-pulse space-y-3"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="h-40 rounded-xl bg-foreground/10" />
                    <div className="h-4 w-2/3 bg-foreground/10 rounded" />
                    <div className="h-3 w-1/2 bg-foreground/10 rounded" />
                  </div>
                ))}
              </div>
            ) : filteredVenues.length > 0 ? (
              mobileViewMode === 'slide' ? (
                <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x snap-mandatory hide-scrollbar -mx-3.5 px-3.5">
                  {filteredVenues.map((v) => (
                    <div key={v.venueUuid || v.id} className="snap-start shrink-0 w-[88vw] max-w-[360px]">
                      <VenueMarketplaceCard venue={v} className="h-full shadow-md" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredVenues.map((v) => (
                    <VenueMarketplaceCard key={v.venueUuid || v.id} venue={v} className="shadow-md" />
                  ))}
                </div>
              )
            ) : (
              <div
                className="p-8 rounded-[22px] border text-center space-y-3"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-black text-foreground">No Venues Found</h3>
                <p className="text-xs text-foreground/60 max-w-xs mx-auto leading-relaxed">
                  No sports arenas match your current filter. Try clearing your filters.
                </p>
                <button
                  onClick={() => {
                    setCityFilter('All Cities');
                    setSelectedSport('ALL');
                    setSearchTerm('');
                  }}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-xs"
                >
                  Reset Filters
                </button>
              </div>
            )
          ) : (
            /* Redesigned Perforated Entry Ticket Cards for My Passes Tab */
            <div className="space-y-3.5 pt-3.5">
              {myBookings.length > 0 ? (
                myBookings.map((b) => {
                  const media =
                    (b.venueUuid && venueMediaMap[b.venueUuid]) ||
                    (b.venueId && venueMediaMap[String(b.venueId)]) ||
                    (b.venueName && venueMediaMap[b.venueName.trim().toLowerCase()]) ||
                    {};
                  const isCancelled = b.bookingStatus === 'CANCELLED';
                  const isConfirmed = b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN';

                  return (
                    <div
                      key={b.bookingUuid || b.bookingId}
                      className="rounded-[22px] border overflow-hidden shadow-sm transition-all hover:border-primary/40"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="p-4 space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-xl border border-border/80 bg-surface overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
                            {media.logo ? (
                              <img src={media.logo} alt={b.venueName || 'Venue'} className="w-full h-full object-cover" />
                            ) : media.banner ? (
                              <img src={media.banner} alt={b.venueName || 'Venue'} className="w-full h-full object-cover" />
                            ) : (
                              <Building2 className="w-5 h-5 text-primary" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-[15px] font-black text-foreground tracking-tight truncate leading-tight">
                                {b.venueName || 'Sports Venue'}
                              </h3>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0 ${
                                  isCancelled
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                                    : isConfirmed
                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                                    : 'bg-primary/10 text-primary border-primary/25'
                                }`}
                              >
                                {b.bookingStatus}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground/60 flex-wrap">
                              {b.facilityName && <span>{b.facilityName}</span>}
                              {b.facilityName && b.sportName && <span className="opacity-35">•</span>}
                              {b.sportName && (
                                <span className="text-[10px] font-extrabold text-primary">{b.sportName}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Date & Time Strip */}
                        <div
                          className="grid grid-cols-2 gap-2 px-3 py-2 rounded-xl border text-[11px] font-mono font-bold text-foreground/85"
                          style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span className="truncate">{b.bookingDate}</span>
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0 justify-end">
                            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">
                              {formatSlotTime12H(b.startTime)} – {formatSlotTime12H(b.endTime)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Perforated Ticket Notch Divider */}
                      <div className="relative flex items-center">
                        <div
                          className="w-4 h-4 rounded-full bg-background border -ml-2 shrink-0 z-10"
                          style={{ borderColor: 'var(--athlon-border)' }}
                        />
                        <div
                          className="flex-1 border-t border-dashed mx-1"
                          style={{ borderColor: 'var(--athlon-border)' }}
                        />
                        <div
                          className="w-4 h-4 rounded-full bg-background border -mr-2 shrink-0 z-10"
                          style={{ borderColor: 'var(--athlon-border)' }}
                        />
                      </div>

                      {/* Stub Footer */}
                      <div
                        className="px-4 py-2.5 flex items-center justify-between gap-3"
                        style={{ backgroundColor: 'var(--athlon-surface)' }}
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-black font-mono text-foreground block leading-tight">
                            ₹{b.totalAmount}
                          </span>
                          <span className="text-[9.5px] font-mono font-bold text-foreground/50 block truncate">
                            #{b.bookingNumber || b.bookingId}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href="/my-bookings"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground font-black text-[11px] hover:brightness-110 active:scale-95 transition-all shadow-xs"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>View Pass</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  className="p-8 rounded-[22px] border text-center space-y-3"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
                    <Ticket className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-black text-foreground">No Court Passes Yet</h3>
                  <p className="text-xs text-foreground/60 max-w-xs mx-auto leading-relaxed">
                    You have no active court reservations. Browse available arenas to book your slot.
                  </p>
                  <button
                    onClick={() => setActiveTab('venues')}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-xs"
                  >
                    Browse Venues
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
             - TELEMETRY HUD + 3-COLUMN BOOKINGS GRID (NO STICKY NAVBAR)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen pb-24 bg-background">
        {/* Ambient Desktop Hero Banner & Telemetry HUD */}
        <section
          className="relative w-full border-b overflow-hidden"
          style={{
            backgroundColor: 'var(--athlon-surface)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Subtle Ambient Glows */}
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-8 space-y-6">
            {/* Header + Telemetry Row */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              {/* Left Title Area */}
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2">
                  <Link
                    href="/home"
                    className="w-9 h-9 rounded-xl border flex items-center justify-center transition-all shadow-xs active:scale-95 shrink-0 hover:bg-white/5 cursor-pointer text-foreground/80 hover:text-foreground mr-1"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                    title="Return to Athlete Workspace"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Link>

                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/10 border border-primary/25 text-primary">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                    Athlete Court &amp; Turf Bookings
                  </div>

                  <button
                    onClick={handleManualRefresh}
                    disabled={refreshing}
                    className="w-9 h-9 rounded-xl border flex items-center justify-center transition-all active:scale-95 cursor-pointer hover:bg-white/5"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                    title="Sync real-time court availability"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                      style={{ color: 'var(--athlon-primary)' }}
                    />
                  </button>
                </div>

                <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight uppercase">
                  Venues &amp; Turf Bookings
                </h1>
                <p className="text-sm text-foreground/60 leading-relaxed font-medium">
                  Discover verified sports arenas, book hourly courts, reserve floodlit turfs, and manage your court passes.
                </p>
              </div>

              {/* Right: 4 Telemetry HUD Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                {/* Total Venues */}
                <div
                  className="p-4 rounded-2xl border flex flex-col justify-between min-w-[130px] shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-foreground/50">Total</span>
                    <Building2 className="w-4 h-4 text-primary" />
                  </div>
                  <div className="text-2xl font-black font-mono text-foreground">{venues.length}</div>
                  <span className="text-[10px] text-foreground/50 font-medium">Verified arenas</span>
                </div>

                {/* Instant Booking */}
                <div
                  className="p-4 rounded-2xl border flex flex-col justify-between min-w-[130px] shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">Instant</span>
                    <Zap className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-black font-mono text-emerald-400">{instantBookingCount}</div>
                  <span className="text-[10px] text-foreground/50 font-medium">Slot checkout active</span>
                </div>

                {/* Floodlit Turfs */}
                <div
                  className="p-4 rounded-2xl border flex flex-col justify-between min-w-[130px] shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">Floodlights</span>
                    <Flame className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-black font-mono text-foreground">{floodlitCount}</div>
                  <span className="text-[10px] text-foreground/50 font-medium">Night play arenas</span>
                </div>

                {/* My Bookings */}
                <div
                  className="p-4 rounded-2xl border flex flex-col justify-between min-w-[130px] shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-400">My Passes</span>
                    <Ticket className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="text-2xl font-black font-mono text-foreground">{myBookings.length}</div>
                  <span className="text-[10px] text-foreground/50 font-medium">Court reservations</span>
                </div>
              </div>
            </div>

            {/* Segmented Control: Browse Venues vs My Bookings */}
            <div className="pt-2 flex items-center justify-between gap-4 flex-wrap border-t border-foreground/5">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('venues')}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 border ${
                    activeTab === 'venues'
                      ? 'bg-primary text-black border-primary shadow-sm shadow-primary/20 scale-[1.02]'
                      : 'text-foreground/70 hover:text-foreground hover:bg-white/5'
                  }`}
                  style={{
                    backgroundColor: activeTab === 'venues' ? 'var(--athlon-primary)' : 'var(--athlon-card)',
                    borderColor: activeTab === 'venues' ? 'var(--athlon-primary)' : 'var(--athlon-border)',
                  }}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Explore Sports Venues</span>
                  <span
                    className="text-[10px] font-mono px-1.5 py-0.2 rounded-md font-bold"
                    style={{
                      backgroundColor: activeTab === 'venues' ? 'rgba(0,0,0,0.2)' : 'var(--athlon-surface)',
                      color: activeTab === 'venues' ? '#000' : 'var(--athlon-text-muted)',
                    }}
                  >
                    {filteredVenues.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('my-bookings')}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 border ${
                    activeTab === 'my-bookings'
                      ? 'bg-primary text-black border-primary shadow-sm shadow-primary/20 scale-[1.02]'
                      : 'text-foreground/70 hover:text-foreground hover:bg-white/5'
                  }`}
                  style={{
                    backgroundColor: activeTab === 'my-bookings' ? 'var(--athlon-primary)' : 'var(--athlon-card)',
                    borderColor: activeTab === 'my-bookings' ? 'var(--athlon-primary)' : 'var(--athlon-border)',
                  }}
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>My Court Passes</span>
                  <span
                    className="text-[10px] font-mono px-1.5 py-0.2 rounded-md font-bold"
                    style={{
                      backgroundColor: activeTab === 'my-bookings' ? 'rgba(0,0,0,0.2)' : 'var(--athlon-surface)',
                      color: activeTab === 'my-bookings' ? '#000' : 'var(--athlon-text-muted)',
                    }}
                  >
                    {myBookings.length}
                  </span>
                </button>
              </div>

              {/* Search Bar when on Venues Tab */}
              {activeTab === 'venues' && (
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl border w-72 shadow-xs transition-colors focus-within:border-primary/50"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <Search className="w-3.5 h-3.5 text-foreground/40 shrink-0" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search arena, turf, landmark..."
                      className="bg-transparent text-xs text-foreground placeholder:text-foreground/40 focus:outline-none w-full"
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="text-foreground/40 hover:text-foreground p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Sub-Filters: Sport Categories & City (Venues Tab Only) */}
            {activeTab === 'venues' && (
              <div className="pt-2 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                {/* Sports Pills */}
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
                  {SPORTS_CATEGORIES.map((s) => {
                    const active = selectedSport === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setSelectedSport(s.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 border shrink-0 ${
                          active
                            ? 'bg-primary text-black border-primary shadow-xs'
                            : 'text-foreground/70 hover:text-foreground hover:bg-white/5'
                        }`}
                        style={{
                          backgroundColor: active ? 'var(--athlon-primary)' : 'var(--athlon-card)',
                          borderColor: active ? 'var(--athlon-primary)' : 'var(--athlon-border)',
                        }}
                      >
                        <span>{s.icon}</span>
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* City & Sort Controls */}
                <div className="flex items-center gap-3 shrink-0">
                  <select
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border text-xs font-bold text-foreground focus:outline-none cursor-pointer"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    {POPULAR_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="px-3 py-1.5 rounded-xl border text-xs font-bold text-foreground focus:outline-none cursor-pointer"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <option value="recommended">Featured First</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="courts">Most Courts Available</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Desktop Main Content Feed */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8 space-y-8">
          {activeTab === 'venues' ? (
            /* Venues Grid */
            loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="p-5 rounded-3xl border animate-pulse space-y-4"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="h-48 rounded-2xl bg-foreground/10" />
                    <div className="h-5 w-3/4 bg-foreground/10 rounded" />
                    <div className="h-4 w-1/2 bg-foreground/10 rounded" />
                    <div className="h-10 bg-foreground/10 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : filteredVenues.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVenues.map((venue) => (
                  <VenueMarketplaceCard key={venue.venueUuid || venue.venueId || venue.id} venue={venue} />
                ))}
              </div>
            ) : (
              /* Empty Venues State */
              <div
                className="p-12 rounded-3xl border text-center flex flex-col items-center justify-center max-w-lg mx-auto shadow-xs space-y-4"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center border"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-border)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  <Building2 className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-black uppercase tracking-tight text-foreground">
                    No Sports Arenas Found
                  </h3>
                  <p className="text-xs text-foreground/60 max-w-xs leading-relaxed font-medium">
                    {searchTerm
                      ? `No venues matching "${searchTerm}". Try searching for another locality or clear your filters.`
                      : 'No venues found for the selected city or sport discipline.'}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setCityFilter('All Cities');
                    setSelectedSport('ALL');
                    setSearchTerm('');
                    setQuickFilter('all');
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-primary text-black transition-all active:scale-95 cursor-pointer shadow-sm"
                >
                  Reset All Filters
                </button>
              </div>
            )
          ) : (
            /* My Bookings Desktop Feed */
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black uppercase tracking-tight text-foreground">
                    Confirmed Court Passes &amp; Reservations ({myBookings.length})
                  </h2>
                  <p className="text-xs text-foreground/50">
                    Your scheduled match slots, facility reservations, and check-in codes
                  </p>
                </div>
              </div>

              {myBookings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myBookings.map((b) => (
                    <div
                      key={b.bookingUuid || b.bookingId}
                      className="p-6 rounded-3xl border relative overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-all group"
                      style={{
                        backgroundColor: 'var(--athlon-card)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      {/* Top Accent Line */}
                      <div className="h-1 w-full bg-emerald-500 absolute top-0 left-0 right-0" />

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-bold uppercase text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
                            {b.bookingNumber || `#${b.bookingId}`}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                              b.bookingStatus === 'CONFIRMED'
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                                : 'bg-primary/15 text-primary border-primary/25'
                            }`}
                          >
                            {b.bookingStatus}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-black text-foreground truncate">
                            {b.venueName || 'Sports Venue'}
                          </h3>
                          {b.facilityName && (
                            <p className="text-xs text-foreground/60 font-medium mt-0.5">
                              {b.facilityName} {b.sportName ? `• ${b.sportName}` : ''}
                            </p>
                          )}
                        </div>

                        {/* Date & Time Capsule */}
                        <div
                          className="p-3.5 rounded-2xl border space-y-1.5"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-foreground/50 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-primary" /> Date
                            </span>
                            <span className="text-foreground font-mono">{b.bookingDate}</span>
                          </div>

                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-foreground/50 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-primary" /> Time Slot
                            </span>
                            <span className="text-foreground font-mono">
                              {b.startTime} - {b.endTime}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs font-semibold pt-1 border-t border-foreground/5">
                            <span className="text-foreground/50">Amount Paid</span>
                            <span className="text-primary font-mono font-bold">₹{b.totalAmount}</span>
                          </div>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div
                        className="pt-4 mt-4 border-t flex items-center justify-between text-xs"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        <span className="text-emerald-400 font-mono font-bold">Paid ✓</span>
                        <Link
                          href={`/venues/${b.venueUuid}`}
                          className="flex items-center gap-1.5 text-primary font-bold hover:underline"
                        >
                          <span>Open Venue Console</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Empty Bookings State */
                <div
                  className="p-12 rounded-3xl border text-center flex flex-col items-center justify-center max-w-lg mx-auto shadow-xs space-y-4"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center border"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      borderColor: 'var(--athlon-border)',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    <Ticket className="w-8 h-8" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-black uppercase tracking-tight text-foreground">
                      No Active Court Passes
                    </h3>
                    <p className="text-xs text-foreground/60 max-w-xs leading-relaxed font-medium">
                      You don't have any active court bookings. Reserve an hourly court or turf session to receive your match day pass.
                    </p>
                  </div>

                  <button
                    onClick={() => setActiveTab('venues')}
                    className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-primary text-black transition-all active:scale-95 cursor-pointer shadow-sm"
                  >
                    Browse Available Venues
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `,
        }}
      />
    </div>
  );
}

