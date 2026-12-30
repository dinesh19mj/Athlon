'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Lock,
  Calendar,
  Clock,
  Check,
  AlertCircle,
  Building2,
} from 'lucide-react';
import {
  venueApi,
  facilityApi,
  VenueDto,
  FacilityDto,
  SlotDto,
  BlockType,
} from '@/lib/api/venue';

const BLOCK_CATEGORIES: { value: BlockType; label: string }[] = [
  { value: 'OWNER_BLOCK', label: 'Owner / Admin Hold' },
  { value: 'PRIVATE_EVENT', label: 'Private Event' },
  { value: 'CLUB', label: 'Club Session' },
  { value: 'ACADEMY', label: 'Academy Coaching' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
];

export default function NewFacilityBlockPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';
  const dateInputRef = useRef<HTMLInputElement>(null);

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [facilities, setFacilities] = useState<FacilityDto[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<number>(0);
  const [loadingPage, setLoadingPage] = useState(true);

  const [blockType, setBlockType] = useState<BlockType>('OWNER_BLOCK');
  const [blockDate, setBlockDate] = useState(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [facilitySlots, setFacilitySlots] = useState<SlotDto[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotKeys, setSelectedSlotKeys] = useState<string[]>([]);
  const [slotPeriod, setSlotPeriod] = useState<'ALL' | 'morning' | 'afternoon' | 'evening'>('ALL');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quick 7-day date strip starting local today
  const quickDates = useMemo(() => {
    const list: { iso: string; dayShort: string; dayNum: string; isToday: boolean }[] = [];
    const base = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      list.push({
        iso: `${yyyy}-${mm}-${dd}`,
        dayShort: i === 0 ? 'Tod' : d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3),
        dayNum: dd,
        isToday: i === 0,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    async function loadVenue() {
      try {
        setLoadingPage(true);
        const orgVenues = await venueApi.getVenuesByOrganization(orgId);
        if (orgVenues.success && orgVenues.data && orgVenues.data.length > 0) {
          const v = orgVenues.data[0];
          setVenue(v);
          const facRes = await facilityApi.getFacilitiesByVenue(v.venueId);
          if (facRes.success && facRes.data && facRes.data.length > 0) {
            setFacilities(facRes.data);
            setSelectedFacilityId(facRes.data[0].facilityId);
          }
        }
      } catch (err) {
        console.error('Failed to load venue courts:', err);
        setErrorMessage('Failed to load courts for this venue.');
      } finally {
        setLoadingPage(false);
      }
    }
    if (orgId) {
      loadVenue();
    }
  }, [orgId]);

  useEffect(() => {
    if (!selectedFacilityId || !blockDate) return;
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
          price: 0,
          pricingType: 'STANDARD',
        });
      }
      return list;
    };

    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setSelectedSlotKeys([]);
        setErrorMessage(null);
        const res = await facilityApi.getFacilityAvailability(selectedFacilityId, blockDate);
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
  }, [selectedFacilityId, blockDate, facilities]);

  const selectedFacility = facilities.find((f) => f.facilityId === selectedFacilityId) || null;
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

  const selectableFilteredSlots = useMemo(
    () => filteredSlots.filter((s) => s.isAvailable || s.status === 'AVAILABLE'),
    [filteredSlots]
  );

  const selectedSlots = useMemo(() => {
    const keySet = new Set(selectedSlotKeys);
    return facilitySlots
      .filter((s) => keySet.has(getSlotKey(s)))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [facilitySlots, selectedSlotKeys]);

  const toggleSlot = (slot: SlotDto) => {
    if (!slot.isAvailable && slot.status !== 'AVAILABLE') return;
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

  const formatReadableDate = (iso: string) => {
    const parsed = new Date(`${iso}T00:00:00`);
    if (isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const ensureSeconds = (t: string) => (t.length === 5 ? `${t}:00` : t);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venue || !selectedFacilityId) return;

    if (selectedSlots.length === 0) {
      setErrorMessage('Please select at least one available slot to block.');
      return;
    }

    try {
      setSaving(true);
      setErrorMessage(null);

      // Merge contiguous selected slots into block ranges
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

      for (const range of ranges) {
        const res = await facilityApi.createBlock({
          venueId: venue.venueId,
          facilityId: selectedFacilityId,
          blockType,
          blockDate,
          startTime: range.startTime,
          endTime: range.endTime,
          reason: reason.trim(),
          notes: notes.trim(),
        });

        if (!res.success) {
          throw new Error(res.message || 'Failed to create court block.');
        }
      }

      router.push(`/org/${orgId}/venue/blocks`);
    } catch (err: any) {
      console.error('Failed to create block:', err);
      setErrorMessage(err?.message || 'Failed to create court block.');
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
              href={`/org/${orgId}/venue/blocks`}
              className="w-9 h-9 rounded-full bg-card border border-border/80 hover:border-primary/50 flex items-center justify-center text-text-muted hover:text-foreground transition-colors shrink-0 shadow-xs"
              aria-label="Back to blocks"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground truncate">
                  Block Facility Slot
                </h1>
                {selectedFacility && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-[11px] font-semibold text-text-muted">
                    <Building2 className="w-3 h-3 text-primary" />
                    {selectedFacility.name}
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-text-muted truncate">
                Reserve dedicated capacity for events and operations
              </p>
            </div>
          </div>

          <div className="w-9 h-9 rounded-2xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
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

        {loadingPage ? (
          <div className="h-[500px] rounded-3xl bg-card border border-border/80 animate-pulse" />
        ) : (
          <form onSubmit={handleSubmit} className="bg-card border border-border/80 rounded-3xl p-4 sm:p-6 shadow-xs space-y-5">
            {/* Facility / Court Chips */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Select Facility</label>
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 hide-scrollbar">
                {facilities.map((fac) => {
                  const active = fac.facilityId === selectedFacilityId;
                  return (
                    <button
                      key={fac.facilityId}
                      type="button"
                      onClick={() => setSelectedFacilityId(fac.facilityId)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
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

            {/* Block Reason / Category Pills */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Block Category</label>
              <div className="flex flex-wrap gap-1.5">
                {BLOCK_CATEGORIES.map((cat) => {
                  const active = blockType === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setBlockType(cat.value)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-primary/12 border-primary text-primary ring-1 ring-primary/25'
                          : 'bg-surface/60 border-border/80 text-text-muted hover:text-foreground'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date Strip + Compact 4-Column Slot Picker */}
            <div className="rounded-2xl bg-surface/50 border border-border/70 p-3.5 space-y-3.5">
              {/* Date Strip */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {formatReadableDate(blockDate)}
                  </span>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => dateInputRef.current?.showPicker?.() ?? dateInputRef.current?.focus()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-border/80 hover:border-primary/40 text-[10.5px] font-semibold text-foreground cursor-pointer"
                    >
                      <Calendar className="w-3 h-3 text-primary" />
                      <span>Other date</span>
                    </button>
                    <input
                      ref={dateInputRef}
                      type="date"
                      value={blockDate}
                      onChange={(e) => setBlockDate(e.target.value)}
                      className="sr-only"
                      aria-label="Choose block date"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {quickDates.map((d) => {
                    const isSelected = blockDate === d.iso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => setBlockDate(d.iso)}
                        className={`py-1.5 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-card border-border/70 text-foreground hover:border-primary/40'
                        }`}
                      >
                        <span
                          className={`text-[8.5px] font-bold uppercase ${
                            isSelected ? 'text-white/85' : 'text-text-muted'
                          }`}
                        >
                          {d.dayShort}
                        </span>
                        <span className="text-xs font-extrabold tabular-nums mt-0.5 leading-none">
                          {d.dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Slot Picker */}
              <div className="space-y-2.5 pt-2.5 border-t border-border/60">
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
                    {selectedSlots.length < selectableFilteredSlots.length && selectableFilteredSlots.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const allKeys = new Set(selectedSlotKeys);
                          selectableFilteredSlots.forEach((s) => allKeys.add(getSlotKey(s)));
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

                {/* Small 4-Column Slot Grid */}
                {loadingSlots ? (
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <div key={n} className="h-9 rounded-xl bg-card animate-pulse" />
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
                      const isAvailable = slot.isAvailable || slot.status === 'AVAILABLE';
                      const isSelected = selectedSlotKeys.includes(key);
                      const statusLabel =
                        slot.status === 'BOOKED'
                          ? 'Booked'
                          : slot.status === 'BLOCKED'
                            ? 'Blocked'
                            : slot.status === 'MAINTENANCE'
                              ? 'Maint.'
                              : slot.status === 'RESERVED'
                                ? 'Resv.'
                                : slot.status === 'HELD'
                                  ? 'Held'
                                  : 'Closed';

                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => toggleSlot(slot)}
                          className={`relative px-1.5 py-2 rounded-xl border text-center transition-all ${
                            !isAvailable
                              ? 'bg-surface/40 border-dashed border-border/70 opacity-55 cursor-not-allowed'
                              : isSelected
                                ? 'bg-primary/12 border-primary ring-1 ring-primary/30 cursor-pointer'
                                : 'bg-card border-border/80 hover:border-primary/40 active:scale-[0.97] cursor-pointer'
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-primary text-white flex items-center justify-center shadow-xs">
                              <Check className="w-2 h-2 stroke-[3]" />
                            </span>
                          )}
                          <div
                            className={`text-[10.5px] font-extrabold leading-tight tabular-nums ${
                              !isAvailable
                                ? 'text-text-muted line-through'
                                : isSelected
                                  ? 'text-primary'
                                  : 'text-foreground'
                            }`}
                          >
                            {formatCompactTime(slot.startTime)}
                          </div>
                          {!isAvailable && (
                            <div className="mt-0.5 leading-none">
                              <span className="text-[8.5px] font-bold uppercase text-rose-500">
                                {statusLabel}
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Reason / Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Reason / Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Private Tournament / Match"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-surface/60 border border-border/80 focus:border-primary focus:bg-background text-xs font-semibold text-foreground outline-none transition-colors"
              />
            </div>

            {/* Internal Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Internal Notes (Optional)</label>
              <textarea
                rows={2}
                placeholder="Additional instructions, coordinator details..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-surface/60 border border-border/80 focus:border-primary focus:bg-background text-xs font-medium text-foreground outline-none resize-none transition-colors"
              />
            </div>

            {/* Footer Actions */}
            <div className="flex items-center gap-2.5 pt-3 border-t border-border/70">
              <Link
                href={`/org/${orgId}/venue/blocks`}
                className="flex-1 py-2.5 rounded-xl border border-border/80 bg-surface/60 hover:bg-surface font-bold text-xs text-foreground text-center transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving || !selectedFacility || selectedSlots.length === 0}
                className="flex-[1.4] py-2.5 rounded-xl bg-primary text-white font-extrabold text-xs hover:brightness-105 disabled:opacity-50 transition-all shadow-sm cursor-pointer"
              >
                {saving ? 'Blocking...' : 'Confirm Block'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
