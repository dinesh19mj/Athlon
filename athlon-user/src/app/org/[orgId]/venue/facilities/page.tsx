'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Building2,
  Plus,
  Edit2,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Layers,
  Tag,
  Shield,
  Search,
  IndianRupee,
  Filter,
  Check,
  RefreshCw,
  CalendarDays,
  ExternalLink,
  SlidersHorizontal,
  Eye,
  ArrowRight,
  Sun,
  Umbrella,
  Waves,
  Trophy,
  Compass
} from 'lucide-react';
import {
  venueApi,
  facilityApi,
  VenueDto,
  FacilityDto,
  FacilityType,
  SurfaceType,
  FacilityStatus
} from '@/lib/api/venue';
import { SubscriptionService, VenueEntitlementSummary } from '@/lib/api/subscription';
import { FeaturePaywallModal } from '@/components/venue/FeaturePaywallModal';
import { VenueProfileEditor } from '@/components/venue/VenueProfileEditor';
import { useVenueEntitlementsStore } from '@/store/useVenueEntitlementsStore';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';

export default function VenueFacilitiesPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orgId = params?.orgId as string;

  const initialTab = searchParams?.get('tab');
  const [activeSection, setActiveSection] = useState<'courts' | 'setup'>(
    initialTab === 'amenities' || initialTab === 'hours' || initialTab === 'rules' || initialTab === 'setup'
      ? 'setup'
      : 'courts'
  );

  const {
    entitlementsByOrg,
    loadEntitlements: loadStoreEntitlements,
    refreshEntitlements: refreshStoreEntitlements,
  } = useVenueEntitlementsStore();
  const storeEntitlements = orgId ? entitlementsByOrg[orgId] : null;

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [facilities, setFacilities] = useState<FacilityDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState<FacilityDto | null>(null);
  const [inspectedFacility, setInspectedFacility] = useState<FacilityDto | null>(null);
  const [localEntitlements, setEntitlements] = useState<VenueEntitlementSummary | null>(null);
  const entitlements = storeEntitlements || localEntitlements;
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);

  // Desktop filtering & views
  const [searchQuery, setSearchQuery] = useState('');
  const [desktopTypeFilter, setDesktopTypeFilter] = useState<string>('ALL');
  const [desktopEnvironmentFilter, setDesktopEnvironmentFilter] = useState<string>('ALL');
  const [desktopSurfaceFilter, setDesktopSurfaceFilter] = useState<string>('ALL');
  const [desktopViewMode, setDesktopViewMode] = useState<'grid' | 'table'>('grid');

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [facilityType, setFacilityType] = useState<FacilityType>('COURT');
  const [indoorOutdoor, setIndoorOutdoor] = useState<'INDOOR' | 'OUTDOOR'>('INDOOR');
  const [surfaceType, setSurfaceType] = useState<SurfaceType>('SYNTHETIC');
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(60);
  const [standardPrice, setStandardPrice] = useState(500);
  const [selectedSports, setSelectedSports] = useState<string[]>(['Badminton']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableSports = [
    'Badminton', 'Tennis', 'Pickleball', 'Squash',
    'Cricket', 'Football', 'Basketball', 'Table Tennis', 'Volleyball', 'Swimming'
  ];

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        let orgVenues = await venueApi.getVenuesByOrganization(orgId);
        let v = orgVenues?.data && orgVenues.data.length > 0 ? orgVenues.data[0] : null;

        if (!v) {
          // Auto-create initial default venue for this workspace if not present
          const createRes = await venueApi.createVenue({
            organizationUuid: orgId,
            name: 'Main Sports Complex',
            venueType: 'MIXED',
            bookingEnabled: true,
            status: 'ACTIVE' as any,
          });
          if (createRes?.success && createRes.data) {
            v = createRes.data;
          }
        }

        if (v) {
          setVenue(v);
          await loadFacilities(v.venueId);
        }

        const entRes = await loadStoreEntitlements(orgId);
        if (entRes) {
          setEntitlements(entRes);
        }
      } catch (err: any) {
        console.error('Failed to load facilities:', err);
        setError(err?.message || 'Failed to load venue facilities');
      } finally {
        setLoading(false);
      }
    }
    if (orgId) {
      loadData();
    }
  }, [orgId]);

  const loadFacilities = async (venueId: number) => {
    try {
      const res = await facilityApi.getFacilitiesByVenue(venueId);
      if (res?.success && res.data) {
        setFacilities(res.data);
      }
    } catch (err: any) {
      console.error('Failed to load facility list:', err);
    }
  };

  const handleRefresh = async () => {
    if (!venue) return;
    setRefreshing(true);
    try {
      await Promise.all([
        loadFacilities(venue.venueId),
        SubscriptionService.getVenueEntitlements(orgId).then((res) => {
          if (res?.data) setEntitlements(res.data);
        }).catch(() => null)
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const openCreateModal = () => {
    if (entitlements && !entitlements.canAddFacility) {
      setIsPaywallOpen(true);
      return;
    }
    setEditingFacility(null);
    setName('');
    setDescription('');
    setFacilityType('COURT');
    setIndoorOutdoor('INDOOR');
    setSurfaceType('SYNTHETIC');
    setSlotDurationMinutes(60);
    setStandardPrice(500);
    setSelectedSports(['Badminton']);
    setError(null);
    setIsModalOpen(true);
  };

  const openCreateModalWithPreset = (preset: {
    name: string;
    facilityType: FacilityType;
    indoorOutdoor: 'INDOOR' | 'OUTDOOR';
    surfaceType: SurfaceType;
    sport: string;
  }) => {
    if (entitlements && !entitlements.canAddFacility) {
      setIsPaywallOpen(true);
      return;
    }
    setEditingFacility(null);
    setName(preset.name);
    setDescription('');
    setFacilityType(preset.facilityType);
    setIndoorOutdoor(preset.indoorOutdoor);
    setSurfaceType(preset.surfaceType);
    setSlotDurationMinutes(60);
    setStandardPrice(500);
    setSelectedSports([preset.sport]);
    setError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (fac: FacilityDto) => {
    setEditingFacility(fac);
    setName(fac.name || '');
    setDescription(fac.description || '');
    setFacilityType(fac.facilityType || 'COURT');
    setIndoorOutdoor((fac.indoorOutdoor as any) || 'INDOOR');
    setSurfaceType(fac.surfaceType || 'SYNTHETIC');
    setSlotDurationMinutes(fac.slotDurationMinutes || 60);
    const primaryPricing = fac.pricingRules?.find(p => p.pricingType === 'STANDARD');
    setStandardPrice(primaryPricing?.price || 500);
    setSelectedSports(fac.sports?.map(s => s.sportName) || ['Badminton']);
    setError(null);
    setIsModalOpen(true);
  };

  const toggleSport = (sport: string) => {
    if (selectedSports.includes(sport)) {
      if (selectedSports.length > 1) {
        setSelectedSports(selectedSports.filter(s => s !== sport));
      }
    } else {
      setSelectedSports([...selectedSports, sport]);
    }
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !name.trim()) {
      setError('Facility name is required.');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      let currentVenue = venue;
      if (!currentVenue) {
        const orgVenues = await venueApi.getVenuesByOrganization(orgId);
        if (orgVenues?.data && orgVenues.data.length > 0) {
          currentVenue = orgVenues.data[0];
          setVenue(currentVenue);
        } else {
          const createRes = await venueApi.createVenue({
            organizationUuid: orgId,
            name: 'Main Sports Complex',
            venueType: 'MIXED',
            bookingEnabled: true,
            status: 'ACTIVE' as any,
          });
          if (createRes?.success && createRes.data) {
            currentVenue = createRes.data;
            setVenue(currentVenue);
          }
        }
      }

      if (!currentVenue) {
        setError('Venue profile not found. Please refresh the page and try again.');
        return;
      }

      const payload = {
        venueId: currentVenue.venueId,
        venueUuid: currentVenue.venueUuid,
        name: name.trim(),
        description: description?.trim() || '',
        facilityType,
        indoorOutdoor,
        surfaceType,
        slotDurationMinutes: Number(slotDurationMinutes) || 60,
        bookingEnabled: true,
        sports: selectedSports.map((s, idx) => ({
          sportName: s,
          isPrimary: idx === 0,
        })),
        pricingRules: [
          {
            pricingType: 'STANDARD',
            startTime: '06:00:00',
            endTime: '23:00:00',
            price: Number(standardPrice) || 0,
            durationMinutes: Number(slotDurationMinutes) || 60,
            priority: 1,
            isActive: true,
          },
        ],
      };

      if (editingFacility) {
        await facilityApi.updateFacility(editingFacility.facilityUuid, payload);
      } else {
        await facilityApi.createFacility(payload);
      }

      setIsModalOpen(false);
      await Promise.all([
        loadFacilities(currentVenue.venueId),
        refreshStoreEntitlements(orgId).then((ent) => {
          if (ent) setEntitlements(ent);
        }),
      ]);
    } catch (err: any) {
      console.error('Error saving facility:', err);
      setError(err?.message || 'Failed to save facility. Please check all fields.');
    } finally {
      setSaving(false);
    }
  };

  // Helper metadata
  const getSportEmoji = (sportName?: string) => {
    const s = (sportName || '').toLowerCase();
    if (s.includes('badminton')) return '🏸';
    if (s.includes('tennis') && !s.includes('table')) return '🎾';
    if (s.includes('pickleball')) return '🏓';
    if (s.includes('table tennis') || s.includes('tt')) return '🏓';
    if (s.includes('squash')) return '🎾';
    if (s.includes('cricket')) return '🏏';
    if (s.includes('football') || s.includes('soccer')) return '⚽';
    if (s.includes('basketball')) return '🏀';
    if (s.includes('volleyball')) return '🏐';
    if (s.includes('swim')) return '🏊';
    return '🏆';
  };

  const getSurfaceLabel = (surface?: SurfaceType) => {
    switch (surface) {
      case 'SYNTHETIC':
        return 'Synthetic Mat';
      case 'WOODEN':
        return 'Wooden Floor';
      case 'ACRYLIC':
        return 'Acrylic Hardcourt';
      case 'CLAY':
        return 'Clay Court';
      case 'ARTIFICIAL_TURF':
        return 'Artificial Turf';
      case 'NATURAL_GRASS':
        return 'Natural Grass';
      case 'CONCRETE':
        return 'Concrete';
      case 'RUBBER':
        return 'Rubberized';
      default:
        return surface ? String(surface).replace(/_/g, ' ') : 'Standard Surface';
    }
  };

  // Metrics calculation
  const metrics = useMemo(() => {
    const total = facilities.length;
    const indoorCount = facilities.filter(f => f.indoorOutdoor === 'INDOOR').length;
    const outdoorCount = facilities.filter(f => f.indoorOutdoor === 'OUTDOOR').length;

    const allSportsSet = new Set<string>();
    facilities.forEach(f => {
      f.sports?.forEach(s => {
        if (s.sportName) allSportsSet.add(s.sportName);
      });
    });

    const rates: number[] = [];
    facilities.forEach(f => {
      const p = f.pricingRules?.find(rule => rule.pricingType === 'STANDARD')?.price;
      if (typeof p === 'number' && p > 0) rates.push(p);
    });

    const avgRate = rates.length > 0 ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : 0;
    const maxRate = rates.length > 0 ? Math.max(...rates) : 0;
    const minRate = rates.length > 0 ? Math.min(...rates) : 0;

    const bookingEnabledCount = facilities.filter(f => f.bookingEnabled).length;
    const quotaMax = entitlements?.limits?.MAX_FACILITIES ?? 5;

    return {
      total,
      indoorCount,
      outdoorCount,
      sportsCount: allSportsSet.size,
      avgRate,
      maxRate,
      minRate,
      bookingEnabledCount,
      quotaMax
    };
  }, [facilities, entitlements]);

  // Filtered facilities for desktop
  const filteredFacilities = useMemo(() => {
    return facilities.filter((fac) => {
      if (desktopTypeFilter !== 'ALL' && fac.facilityType !== desktopTypeFilter) return false;
      if (desktopEnvironmentFilter !== 'ALL' && fac.indoorOutdoor !== desktopEnvironmentFilter) return false;
      if (desktopSurfaceFilter !== 'ALL' && fac.surfaceType !== desktopSurfaceFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = fac.name?.toLowerCase().includes(q);
        const matchDesc = fac.description?.toLowerCase().includes(q);
        const matchType = fac.facilityType?.toLowerCase().includes(q);
        const matchSurface = fac.surfaceType?.toLowerCase().includes(q);
        const matchSport = fac.sports?.some(s => s.sportName.toLowerCase().includes(q));
        if (!matchName && !matchDesc && !matchType && !matchSurface && !matchSport) return false;
      }

      return true;
    });
  }, [facilities, desktopTypeFilter, desktopEnvironmentFilter, desktopSurfaceFilter, searchQuery]);

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* ========================================================================= */}
      {/* 1. MOBILE VIEW (block md:hidden)                                          */}
      {/* ========================================================================= */}
      <div className="block md:hidden space-y-3.5 pb-28">
        {/* Unified Hero + 3-Column Inline Telemetry Card */}
        <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[16px] font-black tracking-tight text-foreground leading-tight truncate">
                  {venue?.name ? `${venue.name} Courts` : 'Courts & Turfs'}
                </h1>
                <p className="text-[11px] font-semibold text-foreground/55 truncate mt-0.5">
                  Courts, hours, amenities &amp; rules
                </p>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label="Refresh facilities"
              className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-primary active:scale-95 transition-all shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>

          {/* 3-Column Inline Telemetry Strip */}
          <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-foreground leading-none tabular-nums">
                {metrics.total}
                <span className="text-[11px] font-bold text-foreground/45">/{metrics.quotaMax}</span>
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Courts
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-primary leading-none tabular-nums">
                {metrics.sportsCount}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Sports
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-emerald-600 dark:text-emerald-400 leading-none tabular-nums">
                {metrics.avgRate > 0 ? `₹${metrics.avgRate}` : '—'}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Avg / hr
              </div>
            </div>
          </div>
        </div>

        {/* Standalone Segmented Section Switcher */}
        <div className="p-1 rounded-2xl bg-card border border-border/80 shadow-xs grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setActiveSection('courts')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSection === 'courts'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/60 hover:text-foreground'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Courts</span>
            <span
              className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${
                activeSection === 'courts'
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-foreground/10 text-foreground/60'
              }`}
            >
              {metrics.total}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('setup')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSection === 'setup'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/60 hover:text-foreground'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Venue Setup</span>
          </button>
        </div>

        {/* Mobile Active Section Content */}
        {activeSection === 'setup' ? (
          <div className="animate-in fade-in duration-200">
            <VenueProfileEditor orgId={orgId} />
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 gap-3 animate-pulse">
            {[1, 2].map(i => (
              <div key={i} className="h-36 rounded-[22px] bg-card border border-border/80" />
            ))}
          </div>
        ) : facilities.length === 0 ? (
          <div className="rounded-[22px] bg-card border border-border/80 p-5 shadow-sm space-y-4">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-foreground tracking-tight">
                Set Up Your First Court
              </h3>
              <p className="text-xs text-muted-foreground max-w-[260px] mx-auto leading-relaxed">
                Add at least one bookable court or turf to go live on Athlon Bookings.
              </p>
            </div>

            {/* Quick-Start 1-Tap Presets */}
            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block px-0.5">
                Quick Templates
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    emoji: '🏸',
                    label: 'Badminton Court',
                    sub: 'Indoor · Synthetic',
                    preset: { name: 'Badminton Court 1', facilityType: 'COURT' as FacilityType, indoorOutdoor: 'INDOOR' as const, surfaceType: 'SYNTHETIC' as SurfaceType, sport: 'Badminton' },
                  },
                  {
                    emoji: '⚽',
                    label: 'Football Turf',
                    sub: 'Outdoor · Turf',
                    preset: { name: 'Football Turf 1', facilityType: 'TURF' as FacilityType, indoorOutdoor: 'OUTDOOR' as const, surfaceType: 'ARTIFICIAL_TURF' as SurfaceType, sport: 'Football' },
                  },
                  {
                    emoji: '🏏',
                    label: 'Cricket Pitch',
                    sub: 'Outdoor · Net/Turf',
                    preset: { name: 'Cricket Pitch 1', facilityType: 'PITCH' as FacilityType, indoorOutdoor: 'OUTDOOR' as const, surfaceType: 'ARTIFICIAL_TURF' as SurfaceType, sport: 'Cricket' },
                  },
                  {
                    emoji: '🏓',
                    label: 'Pickleball Court',
                    sub: 'Outdoor · Acrylic',
                    preset: { name: 'Pickleball Court 1', facilityType: 'COURT' as FacilityType, indoorOutdoor: 'OUTDOOR' as const, surfaceType: 'ACRYLIC' as SurfaceType, sport: 'Pickleball' },
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => openCreateModalWithPreset(item.preset)}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface/70 hover:bg-surface border border-border/70 hover:border-primary/40 text-left transition-all active:scale-[0.98]"
                  >
                    <span className="w-8 h-8 rounded-lg bg-card border border-border/60 flex items-center justify-center text-base shrink-0">
                      {item.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-black text-foreground truncate">{item.label}</div>
                      <div className="text-[9.5px] font-semibold text-muted-foreground truncate">{item.sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={openCreateModal}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 active:scale-[0.98] transition-all shadow-sm shadow-primary/25"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Custom Facility</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {facilities.map((fac) => {
              const standardRate = fac.pricingRules?.find(p => p.pricingType === 'STANDARD')?.price;
              const primarySport = fac.sports?.[0]?.sportName;
              return (
                <div
                  key={fac.facilityId}
                  className="rounded-[20px] bg-card border border-border/80 hover:border-primary/40 shadow-sm overflow-hidden transition-all"
                >
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-xl shrink-0">
                          {getSportEmoji(primarySport)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-foreground truncate tracking-tight">
                            {fac.name}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10.5px] font-semibold text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              {fac.indoorOutdoor === 'INDOOR' ? (
                                <Umbrella className="w-3 h-3 text-primary" />
                              ) : (
                                <Sun className="w-3 h-3 text-amber-500" />
                              )}
                              {fac.indoorOutdoor === 'INDOOR' ? 'Indoor' : 'Outdoor'}
                            </span>
                            <span>•</span>
                            <span className="truncate">{getSurfaceLabel(fac.surfaceType)}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => openEditModal(fac)}
                        aria-label={`Edit ${fac.name}`}
                        className="w-8 h-8 rounded-xl bg-surface border border-border/70 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 active:scale-95 transition-all shrink-0"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {fac.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {fac.description}
                      </p>
                    )}

                    {/* Sport Badges */}
                    {fac.sports && fac.sports.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {fac.sports.map((s, idx) => (
                          <span
                            key={s.id || `${s.sportName}-${idx}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-extrabold text-primary"
                          >
                            <span>{getSportEmoji(s.sportName)}</span>
                            <span>{s.sportName}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer Band */}
                  <div className="px-4 py-2.5 bg-surface/55 border-t border-border/70 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-muted-foreground font-semibold text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <span>{fac.slotDurationMinutes} min slot</span>
                    </div>

                    <div className="flex items-baseline gap-0.5">
                      <span className="text-sm font-black text-foreground font-mono">
                        {standardRate ? `₹${standardRate}` : 'Custom'}
                      </span>
                      {standardRate && (
                        <span className="text-[10px] font-semibold text-muted-foreground">/slot</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Mobile Add Court FAB */}
        {activeSection === 'courts' && (
          <Athlon3DFAB
            onClick={openCreateModal}
            label="Add Court"
            title="Add Court / Facility"
            ariaLabel="Add Court / Facility"
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. DESKTOP VIEW (hidden md:block) - ATHLETIC STADIUM ASSET COMMAND CENTER */}
      {/* ========================================================================= */}
      <div className="hidden md:block space-y-5">
        {/* 1. Clean Top Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground truncate">
                Facilities &amp; Courts
              </h1>
              {venue?.name && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-card border border-border/80 text-text-muted font-semibold">
                  {venue.name}
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-text-muted">
              Manage courts, sport mappings, amenities, operating hours, and court rules
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="p-1 rounded-xl bg-card border border-border/80 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveSection('courts')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeSection === 'courts'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Courts ({metrics.total})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('setup')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeSection === 'setup'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Amenities, Hours &amp; Rules</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 active:scale-[0.98] transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Facility</span>
            </button>
          </div>
        </div>

        {activeSection === 'setup' ? (
          <div className="animate-in fade-in duration-200">
            <VenueProfileEditor orgId={orgId} />
          </div>
        ) : (
          <>
            {/* 2. Sleek Divided 4-Column Telemetry Strip */}
            <div className="rounded-2xl border border-border/80 bg-card shadow-xs grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border/60 overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-text-muted">Facilities</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-extrabold tabular-nums text-foreground">{metrics.total}</span>
                    <span className="text-[11px] text-text-muted tabular-nums">/ {metrics.quotaMax} capacity</span>
                  </div>
                </div>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0"
                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                >
                  <Building2 className="w-4 h-4" />
                </div>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-text-muted">Sports Mapped</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-extrabold tabular-nums text-foreground">{metrics.sportsCount}</span>
                    <span className="text-[11px] text-text-muted">
                      {metrics.indoorCount} indoor · {metrics.outdoorCount} outdoor
                    </span>
                  </div>
                </div>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0"
                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                >
                  <Compass className="w-4 h-4" />
                </div>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-text-muted">Avg Base Tariff</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-extrabold tabular-nums text-foreground">₹{metrics.avgRate}</span>
                    <span className="text-[11px] text-text-muted tabular-nums">
                      ₹{metrics.minRate}–₹{metrics.maxRate}
                    </span>
                  </div>
                </div>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0"
                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                >
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-text-muted">Online Status</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-extrabold tabular-nums text-foreground">{metrics.bookingEnabledCount}</span>
                    <span className="text-[11px] text-text-muted">of {metrics.total} bookable</span>
                  </div>
                </div>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0"
                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* 3. Unified Filter Command Bar */}
            <div className="p-3.5 rounded-2xl bg-card border border-border/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative min-w-[200px] max-w-xs flex-1">
                  <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search court, sport..."
                    className="w-full pl-9 pr-7 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground placeholder:text-text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground text-xs font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 p-1 bg-surface border border-border/70 rounded-xl">
                  {[
                    { key: 'ALL', label: 'All' },
                    { key: 'COURT', label: 'Courts' },
                    { key: 'TURF', label: 'Turfs' },
                    { key: 'PITCH', label: 'Pitches' },
                    { key: 'PRACTICE_NET', label: 'Nets' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setDesktopTypeFilter(tab.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        desktopTypeFilter === tab.key
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <select
                  value={desktopEnvironmentFilter}
                  onChange={(e) => setDesktopEnvironmentFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-surface border border-border/80 text-xs font-semibold text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  <option value="ALL">All Environments</option>
                  <option value="INDOOR">Indoor</option>
                  <option value="OUTDOOR">Outdoor</option>
                </select>

                <select
                  value={desktopSurfaceFilter}
                  onChange={(e) => setDesktopSurfaceFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-surface border border-border/80 text-xs font-semibold text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  <option value="ALL">All Surfaces</option>
                  <option value="SYNTHETIC">Synthetic Mat</option>
                  <option value="WOODEN">Wooden Flooring</option>
                  <option value="ACRYLIC">Acrylic Hardcourt</option>
                  <option value="CLAY">Clay</option>
                  <option value="ARTIFICIAL_TURF">Artificial Turf</option>
                  <option value="NATURAL_GRASS">Natural Grass</option>
                </select>
              </div>

              <div className="flex items-center gap-3 shrink-0 justify-between lg:justify-end">
                <span className="text-xs text-text-muted font-medium tabular-nums">
                  <strong className="text-foreground font-bold">{filteredFacilities.length}</strong> of {facilities.length}
                </span>

                <div className="flex items-center gap-1 p-1 bg-surface border border-border/70 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setDesktopViewMode('grid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      desktopViewMode === 'grid'
                        ? 'bg-card text-foreground shadow-xs border border-border/70'
                        : 'text-text-muted hover:text-foreground border border-transparent'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopViewMode('table')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      desktopViewMode === 'table'
                        ? 'bg-card text-foreground shadow-xs border border-border/70'
                        : 'text-text-muted hover:text-foreground border border-transparent'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Table</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 4. Content Display: Grid vs Table */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-60 rounded-2xl bg-card border border-border/70" />
                ))}
              </div>
            ) : filteredFacilities.length === 0 ? (
              <div className="p-14 text-center rounded-3xl bg-card border border-border/80 space-y-3 max-w-lg mx-auto">
                <div
                  className="w-12 h-12 rounded-2xl text-primary flex items-center justify-center mx-auto"
                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                >
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-foreground">No Facilities Found</h3>
                  <p className="text-sm text-text-muted max-w-sm mx-auto leading-relaxed">
                    {searchQuery || desktopTypeFilter !== 'ALL' || desktopEnvironmentFilter !== 'ALL' || desktopSurfaceFilter !== 'ALL'
                      ? 'No courts or facilities match your active filter criteria.'
                      : 'Get started by adding your first court or turf unit.'}
                  </p>
                </div>
                {searchQuery || desktopTypeFilter !== 'ALL' || desktopEnvironmentFilter !== 'ALL' || desktopSurfaceFilter !== 'ALL' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDesktopTypeFilter('ALL');
                      setDesktopEnvironmentFilter('ALL');
                      setDesktopSurfaceFilter('ALL');
                    }}
                    className="px-4 py-2 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 transition-all cursor-pointer"
                  >
                    Reset Filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add First Facility</span>
                  </button>
                )}
              </div>
            ) : desktopViewMode === 'grid' ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredFacilities.map((fac) => {
                  const standardRate = fac.pricingRules?.find((p) => p.pricingType === 'STANDARD')?.price;

                  return (
                    <div
                      key={fac.facilityId}
                      className="p-5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 transition-all flex flex-col justify-between gap-4 shadow-xs"
                    >
                      <div className="space-y-3.5">
                        {/* Top Row */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-full text-primary border border-primary/20"
                                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                              >
                                {fac.facilityType}
                              </span>
                              <span className="text-[11px] font-semibold text-text-muted inline-flex items-center gap-1">
                                {fac.indoorOutdoor === 'INDOOR' ? (
                                  <Sun className="w-3 h-3 text-primary" />
                                ) : (
                                  <Umbrella className="w-3 h-3 text-primary" />
                                )}
                                <span className="capitalize">{(fac.indoorOutdoor || 'Indoor').toLowerCase()}</span>
                              </span>
                            </div>
                            <h3 className="text-base font-extrabold text-foreground truncate pt-0.5">{fac.name}</h3>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setInspectedFacility(fac)}
                              className="p-2 rounded-lg border border-border/70 bg-surface hover:border-primary/40 text-text-muted hover:text-foreground transition-all cursor-pointer"
                              title="Inspect Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(fac)}
                              className="p-2 rounded-lg border border-border/70 bg-surface hover:border-primary/40 text-text-muted hover:text-primary transition-all cursor-pointer"
                              title="Edit Facility"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Surface & Status */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border/70 text-[11px] font-semibold text-foreground inline-flex items-center gap-1.5">
                            <Shield className="w-3 h-3 text-primary" />
                            <span>{getSurfaceLabel(fac.surfaceType)}</span>
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[11px] font-bold inline-flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Online Bookable</span>
                          </span>
                        </div>

                        {fac.description && (
                          <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">{fac.description}</p>
                        )}

                        {/* Supported Sports */}
                        {fac.sports && fac.sports.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {fac.sports.map((s) => (
                              <span
                                key={s.id}
                                className="px-2.5 py-0.5 rounded-full bg-surface border border-border/70 text-[11px] font-semibold text-text-muted"
                              >
                                {s.sportName}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Timing & Pricing Footer */}
                      <div className="space-y-3 pt-3 border-t border-border/60">
                        <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface/60 border border-border/70">
                          <div>
                            <div className="text-[10.5px] font-semibold text-text-muted flex items-center gap-1">
                              <Clock className="w-3 h-3 text-primary" />
                              <span>Slot Duration</span>
                            </div>
                            <div className="text-xs font-extrabold text-foreground mt-0.5 tabular-nums">
                              {fac.slotDurationMinutes} mins
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-[10.5px] font-semibold text-text-muted">Standard Rate</div>
                            <div className="text-xs font-extrabold text-primary mt-0.5 tabular-nums">
                              {standardRate ? `₹${standardRate} / slot` : 'Custom Rates'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-0.5">
                          <Link
                            href={`/org/${orgId}/venue/calendar`}
                            className="font-semibold text-text-muted hover:text-primary transition-colors inline-flex items-center gap-1"
                          >
                            <CalendarDays className="w-3.5 h-3.5" />
                            <span>View Calendar</span>
                          </Link>

                          <Link
                            href={`/org/${orgId}/venue/pricing`}
                            className="font-bold text-primary hover:underline inline-flex items-center gap-1"
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                            <span>Configure Pricing</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-border/80 bg-surface text-text-muted font-bold">
                        <th className="px-4 py-3">Facility</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Surface</th>
                        <th className="px-4 py-3">Sports</th>
                        <th className="px-4 py-3">Duration</th>
                        <th className="px-4 py-3 text-right">Rate</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {filteredFacilities.map((fac) => {
                        const standardRate = fac.pricingRules?.find((p) => p.pricingType === 'STANDARD')?.price;

                        return (
                          <tr key={fac.facilityId} className="hover:bg-surface/40 transition-colors">
                            <td className="px-4 py-3.5">
                              <div className="font-bold text-foreground">{fac.name}</div>
                              <div className="text-[11px] text-text-muted font-mono">#{fac.facilityId}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-foreground">{fac.facilityType}</div>
                              <div className="text-[11px] text-text-muted capitalize">
                                {(fac.indoorOutdoor || 'Indoor').toLowerCase()}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-medium text-foreground">
                              {getSurfaceLabel(fac.surfaceType)}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {fac.sports?.map((s) => (
                                  <span
                                    key={s.id}
                                    className="px-2 py-0.5 rounded-full bg-surface border border-border/70 text-[10.5px] font-semibold text-text-muted"
                                  >
                                    {s.sportName}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono font-bold text-foreground whitespace-nowrap">
                              {fac.slotDurationMinutes}m
                            </td>
                            <td className="px-4 py-3.5 text-right font-extrabold tabular-nums text-foreground whitespace-nowrap">
                              {standardRate ? `₹${standardRate}` : 'Custom'}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 inline-flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                <span>Active</span>
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInspectedFacility(fac)}
                                  title="Inspect Facility"
                                  className="p-1.5 rounded-lg border border-border/80 bg-surface hover:border-primary/40 text-text-muted hover:text-foreground cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(fac)}
                                  title="Edit Facility"
                                  className="p-1.5 rounded-lg border border-border/80 bg-surface hover:border-primary/40 text-primary cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <Link
                                  href={`/org/${orgId}/venue/calendar`}
                                  title="Open Calendar"
                                  className="p-1.5 rounded-lg border border-border/80 bg-surface hover:border-primary/40 text-text-muted hover:text-foreground"
                                >
                                  <CalendarDays className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. DESKTOP SLIDE-OVER FACILITY DETAILS DRAWER                              */}
      {/* ========================================================================= */}
      {inspectedFacility && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end animate-in fade-in">
          <div className="w-full max-w-xl bg-card border-l border-border h-full p-6 lg:p-8 flex flex-col justify-between overflow-y-auto space-y-6">
            <div className="space-y-6">
              {/* Drawer Top */}
              <div className="flex items-start justify-between border-b border-border pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                      {inspectedFacility.facilityType}
                    </span>
                    <span className="text-xs font-mono text-muted-foreground">
                      #{inspectedFacility.facilityId}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-foreground">{inspectedFacility.name}</h2>
                  <p className="text-xs text-muted-foreground">{getSurfaceLabel(inspectedFacility.surfaceType)}</p>
                </div>

                <button
                  onClick={() => setInspectedFacility(null)}
                  className="p-2 rounded-xl hover:bg-white/10 text-muted-foreground hover:text-foreground transition-all"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              {/* Status and Environment Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-background border border-border space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Environment</span>
                  <div className="text-sm font-black text-foreground flex items-center gap-1.5">
                    {inspectedFacility.indoorOutdoor === 'INDOOR' ? <Sun className="w-4 h-4 text-amber-400" /> : <Umbrella className="w-4 h-4 text-blue-400" />}
                    <span>{inspectedFacility.indoorOutdoor}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    Protected arena
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-background border border-border space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Slot Schedule Duration</span>
                  <div className="text-sm font-black text-foreground flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-primary" />
                    <span>{inspectedFacility.slotDurationMinutes} min</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    Per reservation booking
                  </div>
                </div>
              </div>

              {/* Supported Sports */}
              <div className="p-4 rounded-2xl bg-background border border-border space-y-2">
                <label className="text-xs font-bold text-foreground uppercase tracking-wider">Mapped Sports Disciplines</label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {inspectedFacility.sports?.map((s) => (
                    <span
                      key={s.id}
                      className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-bold text-foreground flex items-center gap-1.5 shadow-sm"
                    >
                      <span className="text-sm">{getSportEmoji(s.sportName)}</span>
                      <span>{s.sportName}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Description */}
              {inspectedFacility.description && (
                <div className="p-4 rounded-2xl bg-background border border-border space-y-1.5">
                  <span className="text-xs font-bold text-foreground">Infrastructure Specifications</span>
                  <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {inspectedFacility.description}
                  </p>
                </div>
              )}

              {/* Pricing Rules Overview */}
              <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4 text-emerald-400" /> Configured Tariff Rules
                  </span>
                  <Link
                    href={`/org/${orgId}/venue/pricing`}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    Adjust in Pricing Engine <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {inspectedFacility.pricingRules && inspectedFacility.pricingRules.length > 0 ? (
                  <div className="divide-y divide-border/60 rounded-xl border border-border/80 overflow-hidden">
                    {inspectedFacility.pricingRules.map((rule, idx) => (
                      <div key={idx} className="p-2.5 text-xs flex items-center justify-between">
                        <div>
                          <div className="font-bold text-foreground">{rule.pricingType}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">
                            {rule.startTime} - {rule.endTime}
                          </div>
                        </div>
                        <div className="font-black text-emerald-400 font-mono text-sm">
                          ₹{rule.price}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground">Standard pricing not set.</div>
                )}
              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
              <Link
                href={`/org/${orgId}/venue/calendar`}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-foreground transition-all flex items-center gap-1.5"
              >
                <CalendarDays className="w-3.5 h-3.5 text-primary" /> Matrix Calendar
              </Link>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const target = inspectedFacility;
                    setInspectedFacility(null);
                    openEditModal(target);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:brightness-110 transition-all"
                >
                  Edit Configuration
                </button>
                <button
                  onClick={() => setInspectedFacility(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-foreground transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODALS (Add / Edit Facility + Paywall)                                  */}
      {/* ========================================================================= */}

      {/* Add / Edit Facility Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border w-full max-w-xl rounded-3xl p-6 lg:p-7 shadow-2xl space-y-6 max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-black text-foreground">
                  {editingFacility ? 'Edit Facility Unit' : 'Add New Facility Unit'}
                </h3>
                <p className="text-xs text-muted-foreground">Configure court dimensions, surface materials, and supported sports</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveFacility} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Facility / Court Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Court 1 - Wooden Floor"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm font-medium text-foreground outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Facility Type</label>
                  <select
                    value={facilityType}
                    onChange={(e) => setFacilityType(e.target.value as FacilityType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="COURT">Court</option>
                    <option value="TURF">Turf</option>
                    <option value="FIELD">Field / Ground</option>
                    <option value="PITCH">Pitch</option>
                    <option value="PRACTICE_NET">Practice Net</option>
                    <option value="POOL">Swimming Pool</option>
                    <option value="TABLE">Table (TT/Pool)</option>
                    <option value="HALL">Indoor Hall</option>
                    <option value="MULTI_PURPOSE">Multi-Purpose</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Indoor / Outdoor</label>
                  <select
                    value={indoorOutdoor}
                    onChange={(e) => setIndoorOutdoor(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="INDOOR">Indoor</option>
                    <option value="OUTDOOR">Outdoor</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Surface Type</label>
                  <select
                    value={surfaceType}
                    onChange={(e) => setSurfaceType(e.target.value as SurfaceType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="SYNTHETIC">Synthetic Mat</option>
                    <option value="WOODEN">Wooden Flooring</option>
                    <option value="ACRYLIC">Acrylic Hardcourt</option>
                    <option value="CLAY">Clay</option>
                    <option value="ARTIFICIAL_TURF">Artificial Turf</option>
                    <option value="NATURAL_GRASS">Natural Grass</option>
                    <option value="CONCRETE">Concrete</option>
                    <option value="RUBBER">Rubberized</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Slot Duration (Min)</label>
                  <select
                    value={slotDurationMinutes}
                    onChange={(e) => setSlotDurationMinutes(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value={30}>30 Minutes</option>
                    <option value={60}>60 Minutes (Standard)</option>
                    <option value={90}>90 Minutes</option>
                    <option value={120}>120 Minutes (2 Hours)</option>
                  </select>
                </div>
              </div>

              {/* Supported Sports */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground">Supported Sports</label>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {selectedSports.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableSports.map((sport) => {
                    const active = selectedSports.includes(sport);
                    return (
                      <button
                        key={sport}
                        type="button"
                        onClick={() => toggleSport(sport)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${active
                          ? 'border-primary bg-primary/10 text-primary shadow-sm'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                          }`}
                      >
                        <span>{getSportEmoji(sport)}</span>
                        <span>{sport}</span>
                        {active && <Check className="w-3 h-3 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Standard Base Price */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Standard Base Price (₹ / Slot)</label>
                <div className="relative">
                  <IndianRupee className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    required
                    min={0}
                    value={standardPrice}
                    onChange={(e) => setStandardPrice(Number(e.target.value))}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-background border border-border text-sm font-black text-emerald-400 font-mono outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Specifications & Notes (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="e.g. 8-LED anti-glare floodlights, BWF approved court dimensions, changing rooms nearby..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-primary resize-none transition-colors"
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-border font-bold text-xs text-foreground hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:brightness-110 disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
                >
                  {saving ? 'Saving...' : editingFacility ? 'Update Facility' : 'Create Facility'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quota Paywall Modal */}
      <FeaturePaywallModal
        isOpen={isPaywallOpen}
        onClose={() => setIsPaywallOpen(false)}
        orgId={orgId}
        featureName="Facility Quota Limit"
        currentPlan={entitlements?.planName || 'Current Plan'}
        requiredPlan="Professional"
        isQuotaLimit={true}
        limitInfo={{
          label: 'Facilities / Courts',
          current: entitlements?.usage?.FACILITIES_USED ?? facilities.length,
          max: entitlements?.limits?.MAX_FACILITIES ?? 1,
        }}
      />
    </div>
  );
}
