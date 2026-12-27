'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Tag,
  Plus,
  Clock,
  IndianRupee,
  Building2,
  CheckCircle2,
  Sparkles,
  Layers,
  ChevronRight,
  Filter,
  XCircle,
  AlertCircle,
  RefreshCw,
  CalendarDays,
  SlidersHorizontal,
  Trash2,
  ArrowUpRight,
  TrendingUp,
  Sun,
  Moon,
  Calendar,
  Zap,
  Shield,
  Eye,
  Search
} from 'lucide-react';
import {
  venueApi,
  facilityApi,
  VenueDto,
  FacilityDto,
  FacilityPricingRule,
  PricingType
} from '@/lib/api/venue';
import { useVenueEntitlementsStore } from '@/store/useVenueEntitlementsStore';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';

export default function VenuePricingPage() {
  const params = useParams();
  const orgId = params?.orgId as string;

  const { loadEntitlements, hasFeature, openFeaturePaywall } = useVenueEntitlementsStore();

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [facilities, setFacilities] = useState<FacilityDto[]>([]);
  const [selectedFacility, setSelectedFacility] = useState<FacilityDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Desktop search & filter
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [desktopViewMode, setDesktopViewMode] = useState<'cards' | 'table'>('cards');
  const [deletingRuleIdx, setDeletingRuleIdx] = useState<number | null>(null);

  // Add Rule Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pricingType, setPricingType] = useState<PricingType>('PEAK');
  const [dayOfWeek, setDayOfWeek] = useState<string>('');
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('22:00');
  const [price, setPrice] = useState<number>(750);
  const [priority, setPriority] = useState<number>(5);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const orgVenues = await venueApi.getVenuesByOrganization(orgId);
        if (orgVenues.success && orgVenues.data && orgVenues.data.length > 0) {
          const v = orgVenues.data[0];
          setVenue(v);
          const facRes = await facilityApi.getFacilitiesByVenue(v.venueId);
          if (facRes.success && facRes.data) {
            setFacilities(facRes.data);
            if (facRes.data.length > 0) {
              setSelectedFacility(facRes.data[0]);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load pricing:', err);
      } finally {
        setLoading(false);
      }
    }
    if (orgId) {
      loadData();
      loadEntitlements(orgId);
    }
  }, [orgId, loadEntitlements]);

  const handleOpenAddPricingModal = () => {
    if (!hasFeature(orgId, 'VENUE_DYNAMIC_PRICING')) {
      openFeaturePaywall(
        orgId,
        'VENUE_DYNAMIC_PRICING',
        'Dynamic Peak & Weekend Slot Pricing',
        'Configure time-of-day peak surges, weekend multipliers, and off-peak discounts to maximize court revenue.'
      );
      return;
    }
    setPricingType('PEAK');
    setStartTime('18:00');
    setEndTime('22:00');
    setPrice(750);
    setPriority(5);
    setIsModalOpen(true);
  };

  const handleRefresh = async () => {
    if (!venue) return;
    setRefreshing(true);
    try {
      const facRes = await facilityApi.getFacilitiesByVenue(venue.venueId);
      if (facRes.success && facRes.data) {
        setFacilities(facRes.data);
        if (selectedFacility) {
          const current = facRes.data.find((f) => f.facilityId === selectedFacility.facilityId);
          if (current) setSelectedFacility(current);
        }
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddPricingRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacility || !venue) return;

    try {
      setSaving(true);
      const updatedRules = [
        ...(selectedFacility.pricingRules || []),
        {
          pricingType,
          dayOfWeek: dayOfWeek || undefined,
          startTime: `${startTime}:00`,
          endTime: `${endTime}:00`,
          price: Number(price),
          durationMinutes: selectedFacility.slotDurationMinutes || 60,
          priority: Number(priority),
          isActive: true,
        },
      ];

      const res = await facilityApi.updateFacility(selectedFacility.facilityUuid, {
        venueId: venue.venueId,
        name: selectedFacility.name,
        facilityType: selectedFacility.facilityType,
        indoorOutdoor: selectedFacility.indoorOutdoor,
        surfaceType: selectedFacility.surfaceType,
        slotDurationMinutes: selectedFacility.slotDurationMinutes,
        bookingEnabled: true,
        sports: selectedFacility.sports,
        pricingRules: updatedRules,
      });

      if (res.success) {
        setIsModalOpen(false);
        const facRes = await facilityApi.getFacilitiesByVenue(venue.venueId);
        if (facRes.success) {
          setFacilities(facRes.data);
          const current = facRes.data.find((f) => f.facilityId === selectedFacility.facilityId);
          if (current) setSelectedFacility(current);
        }
      }
    } catch (err) {
      console.error('Error adding pricing rule:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePricingRule = async (ruleIndex: number) => {
    if (!selectedFacility || !venue) return;
    try {
      setDeletingRuleIdx(ruleIndex);
      const updatedRules = (selectedFacility.pricingRules || []).filter((_, i) => i !== ruleIndex);
      const res = await facilityApi.updateFacility(selectedFacility.facilityUuid, {
        venueId: venue.venueId,
        name: selectedFacility.name,
        facilityType: selectedFacility.facilityType,
        indoorOutdoor: selectedFacility.indoorOutdoor,
        surfaceType: selectedFacility.surfaceType,
        slotDurationMinutes: selectedFacility.slotDurationMinutes,
        bookingEnabled: true,
        sports: selectedFacility.sports,
        pricingRules: updatedRules,
      });

      if (res.success) {
        const facRes = await facilityApi.getFacilitiesByVenue(venue.venueId);
        if (facRes.success) {
          setFacilities(facRes.data);
          const current = facRes.data.find((f) => f.facilityId === selectedFacility.facilityId);
          if (current) setSelectedFacility(current);
        }
      }
    } catch (err) {
      console.error('Error deleting pricing rule:', err);
    } finally {
      setDeletingRuleIdx(null);
    }
  };

  // Helper presets for modal
  const applyPreset = (preset: 'PRIME_EVENING' | 'WEEKEND_PRIME' | 'AFTERNOON_OFFPEAK' | 'MORNING_PEAK') => {
    if (preset === 'PRIME_EVENING') {
      setPricingType('PEAK');
      setStartTime('18:00');
      setEndTime('22:00');
      setDayOfWeek('');
      setPrice(750);
      setPriority(5);
    } else if (preset === 'WEEKEND_PRIME') {
      setPricingType('WEEKEND');
      setStartTime('07:00');
      setEndTime('22:00');
      setDayOfWeek('SATURDAY');
      setPrice(850);
      setPriority(6);
    } else if (preset === 'AFTERNOON_OFFPEAK') {
      setPricingType('OFF_PEAK');
      setStartTime('11:00');
      setEndTime('16:00');
      setDayOfWeek('');
      setPrice(400);
      setPriority(3);
    } else if (preset === 'MORNING_PEAK') {
      setPricingType('PEAK');
      setStartTime('06:00');
      setEndTime('09:00');
      setDayOfWeek('');
      setPrice(700);
      setPriority(4);
    }
  };

  // Metrics calculation
  const pricingMetrics = useMemo(() => {
    if (!selectedFacility) {
      return {
        rulesCount: 0,
        standardRate: 0,
        peakRate: 0,
        peakSpread: 0,
        offPeakRate: 0,
        offPeakDiscount: 0,
        highestPriority: 1,
      };
    }

    const rules = selectedFacility.pricingRules || [];
    const rulesCount = rules.length;
    const standardRule = rules.find((r) => r.pricingType === 'STANDARD');
    const standardRate = standardRule?.price || 0;

    const peakRules = rules.filter((r) => r.pricingType === 'PEAK');
    const peakRate = peakRules.length > 0 ? Math.max(...peakRules.map((r) => r.price)) : standardRate;
    const peakSpread = peakRate > standardRate ? peakRate - standardRate : 0;

    const offPeakRules = rules.filter((r) => r.pricingType === 'OFF_PEAK');
    const offPeakRate = offPeakRules.length > 0 ? Math.min(...offPeakRules.map((r) => r.price)) : standardRate;
    const offPeakDiscount = standardRate > offPeakRate ? standardRate - offPeakRate : 0;

    const highestPriority = rules.length > 0 ? Math.max(...rules.map((r) => r.priority || 1)) : 1;

    return {
      rulesCount,
      standardRate,
      peakRate,
      peakSpread,
      offPeakRate,
      offPeakDiscount,
      highestPriority,
    };
  }, [selectedFacility]);

  const formatTime12h = (timeStr?: string) => {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    const h = parseInt(hStr, 10);
    if (isNaN(h)) return timeStr.slice(0, 5);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    const mins = (mStr || '00').slice(0, 2);
    return `${hour12}:${mins} ${period}`;
  };

  // Hourly timeline blocks calculation (6 AM - 10 PM)
  const timelineHours = useMemo(() => {
    if (!selectedFacility) return [];
    const rules = [...(selectedFacility.pricingRules || [])].sort((a, b) => (b.priority || 1) - (a.priority || 1));
    const hours: { hour: string; label: string; price: number; type: PricingType }[] = [];

    for (let h = 6; h <= 22; h++) {
      const timeStr = `${h.toString().padStart(2, '0')}:00:00`;
      const period = h >= 12 ? 'PM' : 'AM';
      const hour12 = h % 12 || 12;
      const timeDisplay = `${hour12} ${period}`;

      // Find highest priority matching rule
      let matchedRule: FacilityPricingRule | undefined = undefined;
      for (const r of rules) {
        if (r.startTime <= timeStr && r.endTime > timeStr) {
          matchedRule = r;
          break;
        }
      }

      const standardRule = rules.find((r) => r.pricingType === 'STANDARD');
      const finalPrice = matchedRule?.price ?? standardRule?.price ?? 500;
      const finalType = matchedRule?.pricingType ?? standardRule?.pricingType ?? 'STANDARD';

      hours.push({
        hour: timeStr,
        label: timeDisplay,
        price: finalPrice,
        type: finalType,
      });
    }

    return hours;
  }, [selectedFacility]);

  // Filtered rules for display
  const filteredRules = useMemo(() => {
    if (!selectedFacility) return [];
    let list = [...(selectedFacility.pricingRules || [])];

    if (typeFilter !== 'ALL') {
      list = list.filter((r) => r.pricingType === typeFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((r) => {
        return (
          r.pricingType.toLowerCase().includes(q) ||
          r.dayOfWeek?.toLowerCase().includes(q) ||
          r.startTime?.toLowerCase().includes(q) ||
          r.endTime?.toLowerCase().includes(q) ||
          r.price.toString().includes(q)
        );
      });
    }

    return list;
  }, [selectedFacility, typeFilter, searchQuery]);

  const formatTime12H = (timeStr?: string) => {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    let h = parseInt(hStr, 10);
    const m = mStr || '00';
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  };

  return (
    <div className="px-3.5 sm:px-6 md:p-8 pt-3 md:pt-8 max-w-7xl mx-auto space-y-6">

      {/* ========================================================================= */}
      {/* 1. MOBILE VIEW (block md:hidden)                                          */}
      {/* ========================================================================= */}
      <div className="block md:hidden space-y-3.5 pb-28">
        {/* Unified Hero + 3-Column Inline Telemetry Card */}
        <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[16px] font-black tracking-tight text-foreground leading-tight whitespace-nowrap">
                  Slot Pricing
                </h1>
                <p className="text-[11px] font-semibold text-foreground/55 truncate mt-0.5">
                  Standard, peak &amp; weekend tariffs
                </p>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label="Refresh pricing"
              className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-primary active:scale-95 transition-all shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>

          {/* 3-Column Inline Telemetry Strip */}
          <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-foreground leading-none tabular-nums">
                {pricingMetrics.standardRate > 0 ? `₹${pricingMetrics.standardRate}` : '—'}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Base Rate
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-emerald-600 dark:text-emerald-400 leading-none tabular-nums">
                {pricingMetrics.peakRate > 0 ? `₹${pricingMetrics.peakRate}` : '—'}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Peak Rate
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-foreground leading-none tabular-nums">
                {pricingMetrics.rulesCount}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Rules
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Court Selector Pills */}
        {facilities.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            {facilities.map((fac) => {
              const isSelected = selectedFacility?.facilityId === fac.facilityId;
              return (
                <button
                  key={fac.facilityId}
                  onClick={() => setSelectedFacility(fac)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs font-black'
                      : 'border-border/80 bg-card text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{fac.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Mobile Pricing Rules List */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 rounded-[20px] bg-card border border-border/80" />
            ))}
          </div>
        ) : !selectedFacility ? (
          <div className="p-8 text-center rounded-[22px] bg-card border border-border/80 space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-black text-foreground">No Courts Configured</h3>
            <p className="text-xs text-muted-foreground">
              Add a court in Facilities first to set up pricing rules.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="text-xs font-black text-foreground tracking-tight">
                {selectedFacility.name} Rules
              </h3>
              <span className="text-[10px] font-semibold text-muted-foreground">
                Evaluated by priority
              </span>
            </div>

            {(!selectedFacility.pricingRules || selectedFacility.pricingRules.length === 0) ? (
              <div className="p-6 text-center rounded-[20px] bg-card border border-border/80 space-y-2.5">
                <p className="text-xs text-muted-foreground">No pricing rules configured for {selectedFacility.name}.</p>
                <button
                  onClick={handleOpenAddPricingModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Rule</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {selectedFacility.pricingRules.map((rule, idx) => {
                  let badgeColor = 'bg-primary/10 text-primary border-primary/25';
                  if (rule.pricingType === 'PEAK') badgeColor = 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25';
                  if (rule.pricingType === 'WEEKEND') badgeColor = 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/25';
                  if (rule.pricingType === 'OFF_PEAK') badgeColor = 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25';

                  return (
                    <div
                      key={idx}
                      className="rounded-[20px] bg-card border border-border/80 overflow-hidden shadow-sm transition-all hover:border-primary/40"
                    >
                      <div className="p-4 space-y-3">
                        {/* Top Row: Tier Badge + Priority + Delete */}
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider ${badgeColor}`}>
                            {String(rule.pricingType).replace('_', ' ')}
                          </span>

                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-surface border border-border/60 text-[10px] font-mono font-bold text-muted-foreground">
                              Priority #{rule.priority || 1}
                            </span>
                            {(selectedFacility.pricingRules?.length || 0) > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeletePricingRule(idx)}
                                disabled={deletingRuleIdx === idx}
                                aria-label="Delete rule"
                                className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-500/20 active:scale-95 transition-all disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Rate Hero */}
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-black font-mono text-foreground tracking-tight leading-none">
                            ₹{rule.price}
                          </span>
                          <span className="text-xs font-semibold text-muted-foreground">
                            / {rule.durationMinutes || 60} min
                          </span>
                        </div>
                      </div>

                      {/* Tinted Footer Band: 12H Time Window + Day Scope */}
                      <div className="px-4 py-2.5 bg-surface/60 border-t border-border/70 flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 font-mono font-bold text-foreground/85">
                          <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>
                            {formatTime12H(rule.startTime)} – {formatTime12H(rule.endTime)}
                          </span>
                        </div>

                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-card border border-border/70 text-[10px] font-bold text-foreground/75 shrink-0">
                          <CalendarDays className="w-3 h-3 text-primary" />
                          <span>{rule.dayOfWeek ? rule.dayOfWeek : 'All Days'}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Mobile Add Rule FAB */}
        {selectedFacility && (
          <Athlon3DFAB
            onClick={handleOpenAddPricingModal}
            label="Add Rule"
            title="Add Pricing Rule"
            ariaLabel="Add Pricing Rule"
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. DESKTOP VIEW (hidden md:block) - ATHLETIC YIELD COMMAND CENTER         */}
      {/* ========================================================================= */}
      <div className="hidden md:block space-y-5">
        {/* 1. Clean Top Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground truncate">
                Pricing &amp; Slot Rates
              </h1>
              {venue?.name && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-card border border-border/80 text-text-muted font-semibold">
                  {venue.name}
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-text-muted">
              Configure peak surges, weekend rates, and off-peak tariffs per facility
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddPricingModal}
            disabled={!selectedFacility}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 active:scale-[0.98] transition-all shadow-xs disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Rule</span>
          </button>
        </div>

        {/* 2. Facility Pills (Inline, Zero Empty Bar) */}
        {facilities.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 hide-scrollbar">
            {facilities.map((fac) => {
              const isSelected = selectedFacility?.facilityId === fac.facilityId;
              const ruleCount = fac.pricingRules?.length || 0;
              const standardRate = fac.pricingRules?.find((p) => p.pricingType === 'STANDARD')?.price;

              return (
                <button
                  key={fac.facilityId}
                  type="button"
                  onClick={() => setSelectedFacility(fac)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-card border-border/80 text-foreground hover:border-primary/40'
                  }`}
                >
                  <Building2 className={`w-3.5 h-3.5 ${isSelected ? '' : 'text-primary'}`} />
                  <span>{fac.name}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-bold tabular-nums leading-none ${
                      isSelected ? '' : 'bg-surface text-text-muted'
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                        : undefined
                    }
                  >
                    ₹{standardRate ?? 500} · {ruleCount} {ruleCount === 1 ? 'rule' : 'rules'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* 3. Sculpted 4-Card Tariff Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Active Rules</div>
              <div className="text-2xl font-extrabold tabular-nums text-foreground">{pricingMetrics.rulesCount}</div>
              <div className="text-[11px] text-text-muted truncate">Top priority #{pricingMetrics.highestPriority}</div>
            </div>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <Tag className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Standard Base</div>
              <div className="text-2xl font-extrabold tabular-nums text-foreground">₹{pricingMetrics.standardRate}</div>
              <div className="text-[11px] text-text-muted truncate">
                per {selectedFacility?.slotDurationMinutes || 60} min slot
              </div>
            </div>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Peak Rate</div>
              <div className="text-2xl font-extrabold tabular-nums text-foreground">₹{pricingMetrics.peakRate}</div>
              <div className="text-[11px] font-medium text-warning truncate">
                {pricingMetrics.peakSpread > 0 ? `+₹${pricingMetrics.peakSpread} surge` : 'Same as base'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-warning/12 text-warning flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Off-Peak Rate</div>
              <div className="text-2xl font-extrabold tabular-nums text-foreground">₹{pricingMetrics.offPeakRate}</div>
              <div className="text-[11px] font-medium text-sky-600 dark:text-sky-400 truncate">
                {pricingMetrics.offPeakDiscount > 0 ? `-₹${pricingMetrics.offPeakDiscount} discount` : 'Same as base'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Sun className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* 3. Daily Tariff Timeline (06:00 - 23:00) */}
        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-foreground">
                Daily Tariff Schedule ({selectedFacility?.name || 'Facility'})
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-medium text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-warning" />
                <span>Peak</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                <span>Off-Peak</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span>Standard</span>
              </span>
            </div>
          </div>

          <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
            {timelineHours.map((slot, i) => {
              const isPeak = slot.type === 'PEAK';
              const isOffPeak = slot.type === 'OFF_PEAK';
              const isWeekend = slot.type === 'WEEKEND';

              return (
                <div
                  key={i}
                  className={`flex-1 min-w-[52px] py-2 px-1.5 rounded-xl text-center border transition-colors cursor-default ${
                    isPeak
                      ? 'bg-warning/12 border-warning/30 text-warning'
                      : isOffPeak
                      ? 'bg-sky-500/12 border-sky-500/30 text-sky-600 dark:text-sky-400'
                      : isWeekend
                      ? 'bg-purple-500/12 border-purple-500/30 text-purple-600 dark:text-purple-300'
                      : 'bg-surface/60 border-border/70 text-foreground'
                  }`}
                  title={`${slot.label}: ₹${slot.price} (${slot.type})`}
                >
                  <div className="text-[10px] font-mono font-semibold opacity-75">{slot.label}</div>
                  <div className="text-xs font-extrabold mt-0.5 tabular-nums">₹{slot.price}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Unified Filter Command Bar */}
        <div className="p-3.5 rounded-2xl bg-card border border-border/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[200px] max-w-xs flex-1">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rule, time, price..."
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
                { key: 'PEAK', label: 'Peak' },
                { key: 'WEEKEND', label: 'Weekend' },
                { key: 'OFF_PEAK', label: 'Off-Peak' },
                { key: 'STANDARD', label: 'Standard' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    typeFilter === tab.key
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 justify-between lg:justify-end">
            <span className="text-xs text-text-muted font-medium tabular-nums">
              <strong className="text-foreground font-bold">{filteredRules.length}</strong>{' '}
              {filteredRules.length === 1 ? 'rule' : 'rules'}
            </span>

            <div className="flex items-center gap-1 p-1 bg-surface border border-border/70 rounded-xl">
              <button
                type="button"
                onClick={() => setDesktopViewMode('cards')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  desktopViewMode === 'cards'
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

        {/* 5. Content Display: Cards vs Table */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-card border border-border/70" />
            ))}
          </div>
        ) : filteredRules.length === 0 ? (
          <div className="p-14 text-center rounded-3xl bg-card border border-border/80 space-y-3 max-w-lg mx-auto">
            <div
              className="w-12 h-12 rounded-2xl text-primary flex items-center justify-center mx-auto"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <Tag className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">No Pricing Rules Found</h3>
              <p className="text-sm text-text-muted max-w-sm mx-auto leading-relaxed">
                {searchQuery || typeFilter !== 'ALL'
                  ? 'No rules match your active filter criteria.'
                  : `Add peak, weekend, or off-peak rate rules for ${selectedFacility?.name}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddPricingModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Rate Rule</span>
            </button>
          </div>
        ) : desktopViewMode === 'cards' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredRules.map((rule, idx) => {
              let badgeColor = 'bg-primary/10 text-primary border-primary/25';
              if (rule.pricingType === 'PEAK') {
                badgeColor = 'bg-warning/12 text-warning border-warning/25';
              } else if (rule.pricingType === 'WEEKEND') {
                badgeColor = 'bg-purple-500/12 text-purple-600 dark:text-purple-300 border-purple-500/25';
              } else if (rule.pricingType === 'OFF_PEAK') {
                badgeColor = 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25';
              }

              const standardRule = selectedFacility?.pricingRules?.find((r) => r.pricingType === 'STANDARD');
              const standardRate = standardRule?.price || rule.price;
              const delta = rule.price - standardRate;

              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold uppercase ${badgeColor}`}>
                        {rule.pricingType.replace('_', ' ')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface border border-border/70 text-text-muted tabular-nums">
                          Priority #{rule.priority || 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePricingRule(idx)}
                          disabled={deletingRuleIdx === idx}
                          title="Delete Rule"
                          className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <div className="text-2xl font-extrabold text-foreground tabular-nums">₹{rule.price}</div>
                        <span className="text-[11px] font-medium text-text-muted">
                          per {rule.durationMinutes || selectedFacility?.slotDurationMinutes || 60} min slot
                        </span>
                      </div>

                      {delta !== 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                            delta > 0
                              ? 'bg-warning/12 text-warning'
                              : 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                          }`}
                        >
                          {delta > 0 ? `+₹${delta} surge` : `-₹${Math.abs(delta)} disc`}
                        </span>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-surface/60 border border-border/70 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-text-muted inline-flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5 text-primary" />
                          <span>Active Hours</span>
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {formatTime12h(rule.startTime)} – {formatTime12h(rule.endTime)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/60">
                        <span className="text-text-muted inline-flex items-center gap-1.5 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          <span>Applicable Day</span>
                        </span>
                        <span className="font-bold text-foreground">
                          {rule.dayOfWeek || 'All Days'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px]">
                    <span className="text-text-muted inline-flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Active in booking engine</span>
                    </span>
                    <span className="text-text-muted font-mono">Rule #{idx + 1}</span>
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
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">Hours</th>
                    <th className="px-4 py-3">Day</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3 text-right">Rate</th>
                    <th className="px-4 py-3 text-right">Delta</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredRules.map((rule, idx) => {
                    const standardRule = selectedFacility?.pricingRules?.find((r) => r.pricingType === 'STANDARD');
                    const standardRate = standardRule?.price || rule.price;
                    const delta = rule.price - standardRate;

                    return (
                      <tr key={idx} className="hover:bg-surface/40 transition-colors">
                        <td className="px-4 py-3.5 font-mono font-bold text-primary">#{rule.priority || 1}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase text-primary border border-primary/20"
                            style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                          >
                            {rule.pricingType.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-foreground whitespace-nowrap">
                          {formatTime12h(rule.startTime)} – {formatTime12h(rule.endTime)}
                        </td>
                        <td className="px-4 py-3.5 text-foreground font-medium">{rule.dayOfWeek || 'All Days'}</td>
                        <td className="px-4 py-3.5 font-mono text-text-muted">
                          {rule.durationMinutes || selectedFacility?.slotDurationMinutes || 60}m
                        </td>
                        <td className="px-4 py-3.5 text-right font-extrabold tabular-nums text-foreground">
                          ₹{rule.price}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold tabular-nums">
                          {delta > 0 ? (
                            <span className="text-warning">+₹{delta}</span>
                          ) : delta < 0 ? (
                            <span className="text-sky-600 dark:text-sky-400">-₹{Math.abs(delta)}</span>
                          ) : (
                            <span className="text-text-muted font-medium">Base</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeletePricingRule(idx)}
                            disabled={deletingRuleIdx === idx}
                            className="p-1.5 rounded-lg border border-border/80 bg-surface hover:border-error/40 hover:text-error text-text-muted transition-colors cursor-pointer"
                            title="Delete Rule"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. ADD PRICING RULE MODAL                                                 */}
      {/* ========================================================================= */}
      {isModalOpen && selectedFacility && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card border border-border w-full max-w-lg rounded-3xl p-6 lg:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-lg font-black text-foreground">Add Slot Rate Rule</h3>
                <p className="text-xs text-muted-foreground">Configuring tariffs for {selectedFacility.name}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Quick Presets</label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset('PRIME_EVENING')}
                  className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-amber-400 border border-amber-500/20 transition-all"
                >
                  ⚡ Prime Evening (18:00 - 22:00)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('WEEKEND_PRIME')}
                  className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-purple-400 border border-purple-500/20 transition-all"
                >
                  🌟 Weekend Surge (Saturday)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('AFTERNOON_OFFPEAK')}
                  className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-blue-400 border border-blue-500/20 transition-all"
                >
                  ☀️ Afternoon Discount (11:00 - 16:00)
                </button>
              </div>
            </div>

            <form onSubmit={handleAddPricingRule} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Tier Type</label>
                <select
                  value={pricingType}
                  onChange={(e) => {
                    const t = e.target.value as PricingType;
                    setPricingType(t);
                    if (t === 'PEAK') setPriority(5);
                    if (t === 'WEEKEND') setPriority(4);
                    if (t === 'OFF_PEAK') setPriority(3);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  <option value="PEAK">Peak Hours (Evening/Prime Multiplier)</option>
                  <option value="WEEKEND">Weekend Rate (Sat/Sun Premium)</option>
                  <option value="OFF_PEAK">Off-Peak (Afternoon Discount)</option>
                  <option value="STANDARD">Standard Rate (Baseline)</option>
                  <option value="CUSTOM">Custom Override</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Start Time</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">End Time</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Price Rate (₹ / Slot)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-black font-mono text-emerald-400 outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Specific Day (Optional)</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="">All Applicable Days</option>
                    <option value="SATURDAY">Saturday Only</option>
                    <option value="SUNDAY">Sunday Only</option>
                    <option value="MONDAY">Monday Only</option>
                    <option value="FRIDAY">Friday Only</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Rule Priority (Higher overrides lower)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-border font-bold text-xs text-foreground hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:brightness-110 disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
                >
                  {saving ? 'Saving...' : 'Add Pricing Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
