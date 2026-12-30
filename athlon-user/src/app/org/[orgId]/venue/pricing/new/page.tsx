'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Tag,
  Clock,
  AlertCircle,
  Building2,
  Check,
} from 'lucide-react';
import {
  venueApi,
  facilityApi,
  VenueDto,
  FacilityDto,
  PricingType,
  SlotDto,
} from '@/lib/api/venue';

function NewPricingRuleContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orgId = (params?.orgId as string) || '';
  const initialFacilityIdParam = searchParams?.get('facilityId');

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [facilities, setFacilities] = useState<FacilityDto[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const [scheduleType, setScheduleType] = useState<'ALL_DAYS' | 'WEEKDAYS' | 'WEEKEND'>('ALL_DAYS');
  const [facilitySlots, setFacilitySlots] = useState<SlotDto[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotKeys, setSelectedSlotKeys] = useState<string[]>([]);
  const [slotPeriod, setSlotPeriod] = useState<'ALL' | 'morning' | 'afternoon' | 'evening'>('ALL');
  const [price, setPrice] = useState<number>(750);
  const [priority, setPriority] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const orgVenues = await venueApi.getVenuesByOrganization(orgId);
        if (orgVenues.success && orgVenues.data && orgVenues.data.length > 0) {
          const v = orgVenues.data[0];
          setVenue(v);
          const facRes = await facilityApi.getFacilitiesByVenue(v.venueId);
          if (facRes.success && facRes.data && facRes.data.length > 0) {
            setFacilities(facRes.data);
            const paramId = initialFacilityIdParam ? Number(initialFacilityIdParam) : 0;
            const matched = facRes.data.find((f) => f.facilityId === paramId);
            setSelectedFacilityId(matched ? matched.facilityId : facRes.data[0].facilityId);
          }
        }
      } catch (err) {
        console.error('Failed to load venue courts:', err);
        setErrorMessage('Failed to load courts for this venue.');
      } finally {
        setLoading(false);
      }
    }
    if (orgId) {
      loadData();
    }
  }, [orgId, initialFacilityIdParam]);

  const selectedFacility = facilities.find((f) => f.facilityId === selectedFacilityId) || null;

  const usedPriorities = useMemo(() => {
    const set = new Set<number>();
    (selectedFacility?.pricingRules || []).forEach((r) => {
      if (typeof r.priority === 'number') set.add(r.priority);
    });
    return set;
  }, [selectedFacility]);

  const availablePriorities = useMemo(
    () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => !usedPriorities.has(n)),
    [usedPriorities]
  );

  const nextAvailablePriority = availablePriorities[0] ?? 1;

  useEffect(() => {
    if (selectedFacilityId && availablePriorities.length > 0) {
      setPriority(availablePriorities[0]);
    }
  }, [selectedFacilityId, availablePriorities]);

  useEffect(() => {
    if (!selectedFacilityId) return;
    let cancelled = false;

    const buildFallbackSlots = (durationMins: number): SlotDto[] => {
      const list: SlotDto[] = [];
      const step = durationMins > 0 ? durationMins : 60;
      for (let m = 6 * 60; m + step <= 23 * 60; m += step) {
        const sh = String(Math.floor(m / 60)).padStart(2, '0');
        const sm = String(m % 60).padStart(2, '0');
        const emTotal = m + step;
        const eh = String(Math.floor(emTotal / 60)).padStart(2, '0');
        const em = String(emTotal % 60).padStart(2, '0');
        list.push({
          startTime: `${sh}:${sm}:00`,
          endTime: `${eh}:${em}:00`,
          isAvailable: true,
          status: 'AVAILABLE',
          price: 500,
          pricingType: 'STANDARD',
        });
      }
      return list;
    };

    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setSelectedSlotKeys([]);
        const now = new Date();
        const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const res = await facilityApi.getFacilityAvailability(selectedFacilityId, todayIso);
        if (!cancelled) {
          if (res.success && res.data?.slots && res.data.slots.length > 0) {
            setFacilitySlots(res.data.slots);
          } else {
            const fac = facilities.find((f) => f.facilityId === selectedFacilityId);
            setFacilitySlots(buildFallbackSlots(fac?.slotDurationMinutes || 60));
          }
        }
      } catch (err) {
        console.error('Failed to load court slots:', err);
        if (!cancelled) {
          const fac = facilities.find((f) => f.facilityId === selectedFacilityId);
          setFacilitySlots(buildFallbackSlots(fac?.slotDurationMinutes || 60));
        }
      } finally {
        if (!cancelled) {
          setLoadingSlots(false);
        }
      }
    };

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [selectedFacilityId, facilities]);

  const getSlotKey = (slot: SlotDto) => `${slot.startTime}-${slot.endTime}`;

  const filteredSlots = useMemo(() => {
    if (slotPeriod === 'ALL') return facilitySlots;
    return facilitySlots.filter((s) => {
      const hour = parseInt((s.startTime || '0').split(':')[0], 10);
      if (slotPeriod === 'morning') return hour < 12;
      if (slotPeriod === 'afternoon') return hour >= 12 && hour < 17;
      return hour >= 17;
    });
  }, [facilitySlots, slotPeriod]);

  const selectedSlots = useMemo(() => {
    const keySet = new Set(selectedSlotKeys);
    return facilitySlots
      .filter((s) => keySet.has(getSlotKey(s)))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [facilitySlots, selectedSlotKeys]);

  const toggleSlot = (slot: SlotDto) => {
    const key = getSlotKey(slot);
    setErrorMessage(null);
    setSelectedSlotKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const formatCompactTime = (t?: string) => {
    if (!t) return '';
    const [hStr, mStr] = t.split(':');
    let h = parseInt(hStr, 10);
    if (isNaN(h)) return t.slice(0, 5);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return mStr && mStr !== '00' ? `${h}:${mStr.slice(0, 2)} ${ampm}` : `${h} ${ampm}`;
  };

  const ensureSeconds = (t: string) => (t.length === 5 ? `${t}:00` : t);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacility || !venue) return;

    if (selectedSlots.length === 0) {
      setErrorMessage('Please select at least one time slot.');
      return;
    }

    if (availablePriorities.length === 0 || usedPriorities.has(priority)) {
      setErrorMessage('Selected priority is already in use. Please choose an available priority.');
      return;
    }

    try {
      setSaving(true);
      setErrorMessage(null);

      // Merge contiguous selected slots into clean [startTime, endTime] ranges
      const ranges: { startTime: string; endTime: string }[] = [];
      for (const slot of selectedSlots) {
        const sTime = ensureSeconds(slot.startTime);
        const eTime = ensureSeconds(slot.endTime);
        const last = ranges[ranges.length - 1];
        if (last && last.endTime === sTime) {
          last.endTime = eTime;
        } else {
          ranges.push({ startTime: sTime, endTime: eTime });
        }
      }

      const newRules = ranges.flatMap((range) =>
        scheduleType === 'WEEKDAYS'
          ? (['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'] as const).map((dow) => ({
              pricingType: 'STANDARD' as PricingType,
              dayOfWeek: dow as string | undefined,
              startTime: range.startTime,
              endTime: range.endTime,
              price: Number(price),
              durationMinutes: selectedFacility.slotDurationMinutes || 60,
              priority: Number(priority),
              isActive: true,
            }))
          : [
              {
                pricingType: (scheduleType === 'WEEKEND' ? 'WEEKEND' : 'STANDARD') as PricingType,
                dayOfWeek: undefined as string | undefined,
                startTime: range.startTime,
                endTime: range.endTime,
                price: Number(price),
                durationMinutes: selectedFacility.slotDurationMinutes || 60,
                priority: Number(priority),
                isActive: true,
              },
            ]
      );

      const updatedRules = [...(selectedFacility.pricingRules || []), ...newRules];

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
        router.push(`/org/${orgId}/venue/pricing`);
      } else {
        setErrorMessage(res.message || 'Failed to save pricing rule.');
      }
    } catch (err: any) {
      console.error('Error adding pricing rule:', err);
      setErrorMessage(err?.message || 'Failed to save pricing rule.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-28 md:pb-12">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-20 bg-background/90 backdrop-blur-md border-b border-border/70">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/org/${orgId}/venue/pricing`}
              className="w-9 h-9 rounded-full bg-card border border-border/80 hover:border-primary/50 flex items-center justify-center text-text-muted hover:text-foreground transition-colors shrink-0 shadow-xs"
              aria-label="Back to pricing"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground truncate">
                  Add Slot Rate Rule
                </h1>
                {selectedFacility && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-[11px] font-semibold text-text-muted">
                    <Building2 className="w-3 h-3 text-primary" />
                    {selectedFacility.name}
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-text-muted truncate">
                {selectedFacility
                  ? `Tariff rule for ${selectedFacility.name}`
                  : 'Configure dynamic slot pricing'}
              </p>
            </div>
          </div>

          <div className="w-9 h-9 rounded-2xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
            <Tag className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {loading ? (
          <div className="h-[480px] rounded-3xl bg-card border border-border/80 animate-pulse" />
        ) : (
          <form onSubmit={handleSubmit} className="bg-card border border-border/80 rounded-3xl p-4 sm:p-6 shadow-xs space-y-5">
            {/* Court Selector (when multiple courts exist) */}
            {facilities.length > 1 && (
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-bold uppercase tracking-wider text-text-muted">
                  Facility / Court
                </label>
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5 hide-scrollbar">
                  {facilities.map((fac) => {
                    const active = fac.facilityId === selectedFacilityId;
                    return (
                      <button
                        key={fac.facilityId}
                        type="button"
                        onClick={() => setSelectedFacilityId(fac.facilityId)}
                        className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                          active
                            ? 'bg-primary/12 border-primary text-primary ring-1 ring-primary/25'
                            : 'bg-surface/60 border-border/80 text-text-muted hover:text-foreground'
                        }`}
                      >
                        {fac.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Day Schedule Selector: All Days, Weekdays, Weekend */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Rate Schedule</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'ALL_DAYS', label: 'All Days', sub: 'Mon – Sun', defaultPrio: 1 },
                    { value: 'WEEKDAYS', label: 'Weekdays', sub: 'Mon – Fri', defaultPrio: 3 },
                    { value: 'WEEKEND', label: 'Weekend', sub: 'Sat – Sun', defaultPrio: 5 },
                  ] as const
                ).map((opt) => {
                  const active = scheduleType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setScheduleType(opt.value);
                      }}
                      className={`py-2.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-primary/12 border-primary text-primary ring-1 ring-primary/25'
                          : 'bg-surface/60 border-border/80 text-foreground hover:border-primary/40'
                      }`}
                    >
                      <div className={`text-xs font-extrabold leading-tight ${active ? 'text-primary' : 'text-foreground'}`}>
                        {opt.label}
                      </div>
                      <div className="text-[10px] font-semibold text-text-muted mt-0.5">
                        {opt.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slot Selection + Price Group */}
            <div className="rounded-2xl bg-surface/50 border border-border/70 p-3.5 space-y-3">
              {/* Slot Picker Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-extrabold text-foreground">Select Slots</span>
                  {selectedSlots.length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/12 text-primary tabular-nums">
                      {selectedSlots.length} selected
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {selectedSlots.length < filteredSlots.length && filteredSlots.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const allKeys = new Set(selectedSlotKeys);
                        filteredSlots.forEach((s) => allKeys.add(getSlotKey(s)));
                        setSelectedSlotKeys(Array.from(allKeys));
                      }}
                      className="text-[10.5px] font-bold text-primary cursor-pointer"
                    >
                      Select All
                    </button>
                  )}
                  {selectedSlots.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSlotKeys([])}
                      className="text-[10.5px] font-bold text-text-muted hover:text-foreground cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Segmented Period Filter */}
              <div className="p-0.5 rounded-xl bg-card/80 border border-border/60 grid grid-cols-4 gap-0.5">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'morning', label: 'Morning' },
                    { id: 'afternoon', label: 'Afternoon' },
                    { id: 'evening', label: 'Evening' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSlotPeriod(p.id)}
                    className={`py-1 rounded-lg text-[10.5px] font-bold text-center transition-all cursor-pointer ${
                      slotPeriod === p.id
                        ? 'bg-primary/12 text-primary ring-1 ring-primary/25'
                        : 'text-text-muted hover:text-foreground'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Compact 4-Column Slot Grid */}
              {loadingSlots ? (
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <div key={n} className="h-10 rounded-xl bg-card animate-pulse" />
                  ))}
                </div>
              ) : filteredSlots.length === 0 ? (
                <div className="py-5 text-center text-xs text-text-muted">
                  No slots in this time window.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1.5">
                  {filteredSlots.map((slot) => {
                    const key = getSlotKey(slot);
                    const isSelected = selectedSlotKeys.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleSlot(slot)}
                        className={`relative px-1.5 py-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary/12 border-primary ring-1 ring-primary/30'
                            : 'bg-card border-border/80 hover:border-primary/40 active:scale-[0.97]'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-primary text-white flex items-center justify-center shadow-xs">
                            <Check className="w-2 h-2 stroke-[3]" />
                          </span>
                        )}
                        <div
                          className={`text-[10.5px] font-extrabold leading-tight tabular-nums ${
                            isSelected ? 'text-primary' : 'text-foreground'
                          }`}
                        >
                          {formatCompactTime(slot.startTime)}
                        </div>
                        <div className="mt-0.5 leading-none">
                          <span
                            className={`text-[9.5px] font-bold tabular-nums ${
                              isSelected ? 'text-primary' : 'text-text-muted'
                            }`}
                          >
                            ₹{Number(slot.price || 0)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Price Rate */}
              <div className="space-y-1 pt-2 border-t border-border/60">
                <label className="text-[11px] font-bold text-text-muted">Rate per Slot</label>
                <div className="flex items-center rounded-xl bg-card border border-border/80 focus-within:border-primary overflow-hidden">
                  <span className="pl-3.5 text-sm font-extrabold text-primary">₹</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-2 py-2.5 bg-transparent text-sm font-black text-foreground tabular-nums outline-none"
                  />
                  <span className="pr-3.5 text-[11px] font-semibold text-text-muted shrink-0">/ slot</span>
                </div>
              </div>
            </div>

            {/* Rule Priority Selector (1-10, disables already-used priorities) */}
            <div className="rounded-2xl bg-surface/50 border border-border/70 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-foreground">Rule Priority</div>
                  <div className="text-[10.5px] text-text-muted">Higher number overrides lower (1–10)</div>
                </div>
                {usedPriorities.size > 0 && (
                  <span className="text-[10px] font-semibold text-text-muted shrink-0">
                    {usedPriorities.size} in use
                  </span>
                )}
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const isUsed = usedPriorities.has(num);
                  const isSelected = !isUsed && priority === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={isUsed}
                      title={isUsed ? `Priority ${num} is already used` : `Set priority ${num}`}
                      onClick={() => setPriority(num)}
                      className={`h-8 rounded-xl border text-xs font-extrabold tabular-nums transition-all ${
                        isUsed
                          ? 'bg-surface/40 border-dashed border-border/60 text-text-muted line-through opacity-45 cursor-not-allowed'
                          : isSelected
                            ? 'bg-primary/12 border-primary text-primary ring-1 ring-primary/30 cursor-pointer'
                            : 'bg-card border-border/80 text-foreground hover:border-primary/50 cursor-pointer'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              {availablePriorities.length === 0 && (
                <p className="text-[11px] font-semibold text-rose-500">
                  All priority numbers (1–10) are currently in use for this court. Remove an existing rule to free up a priority.
                </p>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center gap-2.5 pt-3 border-t border-border/70">
              <Link
                href={`/org/${orgId}/venue/pricing`}
                className="flex-1 py-2.5 rounded-xl border border-border/80 bg-surface/60 hover:bg-surface font-bold text-xs text-foreground text-center transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving || !selectedFacility || selectedSlots.length === 0 || availablePriorities.length === 0 || usedPriorities.has(priority)}
                className="flex-[1.4] py-2.5 rounded-xl bg-primary text-white font-extrabold text-xs hover:brightness-105 disabled:opacity-50 transition-all shadow-sm cursor-pointer"
              >
                {saving ? 'Saving...' : 'Add Pricing Rule'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function NewPricingRulePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <NewPricingRuleContent />
    </Suspense>
  );
}
