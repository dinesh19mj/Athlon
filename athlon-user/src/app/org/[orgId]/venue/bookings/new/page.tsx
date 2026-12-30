'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  AlertCircle,
  Check,
  Clock,
  Calendar,
  Phone,
  UserCheck,
  Building2,
  User,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  Smartphone,
  Banknote,
  CreditCard,
  X,
} from 'lucide-react';
import {
  venueApi,
  facilityApi,
  bookingApi,
  VenueDto,
  FacilityDto,
  SlotDto,
} from '@/lib/api/venue';

export default function NewWalkinBookingPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';
  const dateInputRef = useRef<HTMLInputElement>(null);

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [facilities, setFacilities] = useState<FacilityDto[]>([]);
  const [loadingPage, setLoadingPage] = useState(true);

  const [bookingMode, setBookingMode] = useState<'WALK_IN' | 'PHONE'>('WALK_IN');
  const [selectedFacilityId, setSelectedFacilityId] = useState<number>(0);
  const [bookingDate, setBookingDate] = useState(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [availableSlots, setAvailableSlots] = useState<SlotDto[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotKeys, setSelectedSlotKeys] = useState<string[]>([]);

  const [guestName, setGuestName] = useState('');
  const [guestCountryCode, setGuestCountryCode] = useState('+91');
  const [guestPhone, setGuestPhone] = useState('');
  const [sportName, setSportName] = useState('Badminton');
  const [basePrice, setBasePrice] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mobileStep, setMobileStep] = useState<1 | 2>(1);
  const [mobilePeriod, setMobilePeriod] = useState<'ALL' | 'morning' | 'afternoon' | 'evening'>('ALL');
  const mobileDateInputRef = useRef<HTMLInputElement>(null);

  // Quick 7-day date pills starting today
  const quickDates = useMemo(() => {
    const list: { iso: string; dayShort: string; dayNum: string; monthShort: string; isToday: boolean }[] = [];
    const base = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      list.push({
        iso: `${yyyy}-${mm}-${dd}`,
        dayShort: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
        dayNum: dd,
        monthShort: d.toLocaleDateString('en-IN', { month: 'short' }),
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
          if (facRes.success && facRes.data) {
            setFacilities(facRes.data);
            if (facRes.data.length > 0) {
              setSelectedFacilityId(facRes.data[0].facilityId);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load venue facilities:', err);
        setErrorMessage('Failed to load venue courts.');
      } finally {
        setLoadingPage(false);
      }
    }
    if (orgId) {
      loadVenue();
    }
  }, [orgId]);

  useEffect(() => {
    if (!selectedFacilityId || !bookingDate) return;
    let cancelled = false;

    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setSelectedSlotKeys([]);
        setBasePrice(0);
        setErrorMessage(null);

        const fac = facilities.find((f) => f.facilityId === selectedFacilityId);
        const primarySport =
          fac?.sports?.find((s) => s.isPrimary)?.sportName || fac?.sports?.[0]?.sportName;
        if (primarySport) setSportName(primarySport);

        const res = await facilityApi.getFacilityAvailability(selectedFacilityId, bookingDate);
        if (!cancelled) {
          if (res.success && res.data?.slots) {
            setAvailableSlots(res.data.slots);
          } else {
            setAvailableSlots([]);
          }
        }
      } catch (err) {
        console.error('Failed to load facility slots:', err);
        if (!cancelled) {
          setAvailableSlots([]);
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
  }, [selectedFacilityId, bookingDate, facilities]);

  const getSlotKey = (slot: SlotDto) => `${slot.startTime}-${slot.endTime}`;

  const selectedSlots = useMemo(() => {
    const keySet = new Set(selectedSlotKeys);
    return availableSlots
      .filter((s) => keySet.has(getSlotKey(s)))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [availableSlots, selectedSlotKeys]);

  const selectedFacility = useMemo(
    () => facilities.find((f) => f.facilityId === selectedFacilityId) || null,
    [facilities, selectedFacilityId]
  );

  // Group slots into Morning / Afternoon / Evening
  const slotGroups = useMemo(() => {
    const morning: SlotDto[] = [];
    const afternoon: SlotDto[] = [];
    const evening: SlotDto[] = [];

    for (const s of availableSlots) {
      const hour = parseInt((s.startTime || '0').split(':')[0], 10);
      if (hour < 12) morning.push(s);
      else if (hour < 17) afternoon.push(s);
      else evening.push(s);
    }

    return [
      { id: 'morning', label: 'Morning', icon: Sun, slots: morning },
      { id: 'afternoon', label: 'Afternoon', icon: Sunset, slots: afternoon },
      { id: 'evening', label: 'Evening', icon: Moon, slots: evening },
    ].filter((g) => g.slots.length > 0);
  }, [availableSlots]);

  const availableCount = useMemo(
    () => availableSlots.filter((s) => s.isAvailable || s.status === 'AVAILABLE').length,
    [availableSlots]
  );

  const mobileFilteredSlots = useMemo(() => {
    if (mobilePeriod === 'ALL') return availableSlots;
    return availableSlots.filter((s) => {
      const hour = parseInt((s.startTime || '0').split(':')[0], 10);
      if (mobilePeriod === 'morning') return hour < 12;
      if (mobilePeriod === 'afternoon') return hour >= 12 && hour < 17;
      return hour >= 17;
    });
  }, [availableSlots, mobilePeriod]);

  const formatCompactTime = (t?: string) => {
    if (!t) return '';
    const [hStr, mStr] = t.split(':');
    let h = parseInt(hStr, 10);
    if (isNaN(h)) return t.slice(0, 5);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return mStr && mStr !== '00' ? `${h}:${mStr.slice(0, 2)} ${ampm}` : `${h} ${ampm}`;
  };

  const toggleSlot = (slot: SlotDto) => {
    if (!slot.isAvailable && slot.status !== 'AVAILABLE') return;
    const key = getSlotKey(slot);
    setErrorMessage(null);
    setSelectedSlotKeys((prev) => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter((k) => k !== key) : [...prev, key];
      const nextSet = new Set(next);
      const nextTotal = availableSlots
        .filter((s) => nextSet.has(getSlotKey(s)))
        .reduce((sum, s) => sum + (Number(s.price) || 0), 0);
      setBasePrice(nextTotal);
      return next;
    });
  };

  const formatSlotTime12h = (t?: string) => {
    if (!t) return '';
    const [hStr, mStr] = t.split(':');
    let h = parseInt(hStr, 10);
    if (isNaN(h)) return t.slice(0, 5);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${(mStr || '00').slice(0, 2)} ${ampm}`;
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
      setErrorMessage('Please select at least one available slot.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      // Merge contiguous selected slots into ranges so adjacent slots form a single booking
      const ranges: { startTime: string; endTime: string; slotSum: number; count: number }[] = [];
      for (const slot of selectedSlots) {
        const sTime = ensureSeconds(slot.startTime);
        const eTime = ensureSeconds(slot.endTime);
        const last = ranges[ranges.length - 1];
        if (last && last.endTime === sTime) {
          last.endTime = eTime;
          last.slotSum += Number(slot.price) || 0;
          last.count += 1;
        } else {
          ranges.push({
            startTime: sTime,
            endTime: eTime,
            slotSum: Number(slot.price) || 0,
            count: 1,
          });
        }
      }

      const enteredTotal = Number(basePrice) || 0;
      const totalCatalogSum = ranges.reduce((acc, r) => acc + r.slotSum, 0);
      const totalSlotCount = selectedSlots.length;
      let allocatedSoFar = 0;

      const rawPhone = guestPhone.trim();
      const formattedPhone = rawPhone
        ? rawPhone.startsWith('+')
          ? rawPhone
          : `${guestCountryCode.trim() || '+91'}${rawPhone}`
        : '';

      const isWalkIn = bookingMode === 'WALK_IN';

      for (let i = 0; i < ranges.length; i++) {
        const range = ranges[i];
        let rangeAmount: number;
        if (ranges.length === 1) {
          rangeAmount = enteredTotal;
        } else if (i === ranges.length - 1) {
          rangeAmount = Math.max(0, enteredTotal - allocatedSoFar);
        } else if (totalCatalogSum > 0) {
          rangeAmount = Math.round((enteredTotal * range.slotSum) / totalCatalogSum);
        } else {
          rangeAmount = Math.round((enteredTotal * range.count) / totalSlotCount);
        }
        allocatedSoFar += rangeAmount;

        const res = await bookingApi.createBooking({
          venueId: venue.venueId,
          facilityId: selectedFacilityId,
          guestName: guestName.trim() || (isWalkIn ? 'Walk-in Guest' : 'Phone Guest'),
          guestPhone: formattedPhone,
          bookingDate,
          startTime: range.startTime,
          endTime: range.endTime,
          sportName,
          baseAmount: rangeAmount,
          totalAmount: rangeAmount,
          bookingSource: bookingMode,
          paymentStatus: isWalkIn ? 'PAID' : 'UNPAID',
          ...(isWalkIn ? { paymentMethod, paidAmount: rangeAmount } : { paidAmount: 0 }),
          notes: isWalkIn
            ? `On-spot walk-in reservation (${paymentMethod}, ${range.count} slot${range.count > 1 ? 's' : ''})`
            : `Phone call reservation — pay at venue (${range.count} slot${range.count > 1 ? 's' : ''})`,
        });

        if (!res.success) {
          throw new Error(res.message || 'Failed to create booking');
        }
      }

      router.push(`/org/${orgId}/venue/bookings`);
    } catch (err: any) {
      console.error('Failed to create reservation:', err);
      setErrorMessage(err?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* ── MOBILE VIEW: COMPACT 2-STEP APP FLOW (< md) ───────────────────── */}
      <div className="block md:hidden min-h-screen bg-background text-foreground pb-40">
        {/* Compact Sticky Mobile Header */}
        <div className="sticky top-0 z-20 bg-background/90 backdrop-blur-md border-b border-border/70 px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {mobileStep === 2 ? (
                <button
                  type="button"
                  onClick={() => setMobileStep(1)}
                  className="w-8 h-8 rounded-full bg-card border border-border/80 flex items-center justify-center text-text-muted shrink-0"
                  aria-label="Back to slot selection"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  href={`/org/${orgId}/venue/bookings`}
                  className="w-8 h-8 rounded-full bg-card border border-border/80 flex items-center justify-center text-text-muted shrink-0"
                  aria-label="Back to bookings"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              )}
              <div className="min-w-0">
                <h1 className="text-sm font-extrabold tracking-tight text-foreground truncate">
                  {mobileStep === 1 ? 'Walk-in Reservation' : 'Player & Payment'}
                </h1>
                <p className="text-[11px] text-text-muted truncate">
                  {mobileStep === 1
                    ? 'Pick court, date & time slots'
                    : bookingMode === 'WALK_IN'
                      ? 'Enter guest details & payment'
                      : 'Phone booking · Pay at venue'}
                </p>
              </div>
            </div>
          </div>

          {/* 2-Step Progress Indicator */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-1 rounded-full bg-primary" />
            <div className={`h-1 rounded-full transition-colors ${mobileStep === 2 ? 'bg-primary' : 'bg-border/80'}`} />
          </div>
        </div>

        <div className="px-4 pt-3.5 space-y-3.5">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button type="button" onClick={() => setErrorMessage(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loadingPage ? (
            <div className="space-y-3">
              <div className="h-28 rounded-2xl bg-card border border-border/80 animate-pulse" />
              <div className="h-56 rounded-2xl bg-card border border-border/80 animate-pulse" />
            </div>
          ) : mobileStep === 1 ? (
            /* ── MOBILE STEP 1: TYPE, COURT, DATE & COMPACT 3-COL SLOTS ── */
            <div className="space-y-3.5">
              {/* Booking Type Segmented Pill */}
              <div className="p-1 rounded-xl bg-card border border-border/80 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setBookingMode('WALK_IN')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${bookingMode === 'WALK_IN'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted'
                    }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Walk-in</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBookingMode('PHONE')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${bookingMode === 'PHONE'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted'
                    }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Phone Call</span>
                </button>
              </div>

              {/* Compact Court & Date Card */}
              <div className="bg-card border border-border/80 rounded-2xl p-3.5 space-y-3">
                {/* Court Chips */}
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5 hide-scrollbar">
                  {facilities.map((fac) => {
                    const active = fac.facilityId === selectedFacilityId;
                    return (
                      <button
                        key={fac.facilityId}
                        type="button"
                        onClick={() => setSelectedFacilityId(fac.facilityId)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-surface/70 border-border/80 text-foreground'
                          }`}
                      >
                        {fac.name}
                      </button>
                    );
                  })}
                </div>

                {/* 7-Day Date Strip + Calendar Icon */}
                <div className="space-y-2 pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-text-muted">
                      {formatReadableDate(bookingDate)}
                    </span>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => mobileDateInputRef.current?.showPicker?.() ?? mobileDateInputRef.current?.focus()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-surface border border-border/80 text-[10.5px] font-semibold text-foreground"
                      >
                        <Calendar className="w-3 h-3 text-primary" />
                        <span>Other date</span>
                      </button>
                      <input
                        ref={mobileDateInputRef}
                        type="date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="sr-only"
                        aria-label="Choose date"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {quickDates.map((d) => {
                      const isSelected = bookingDate === d.iso;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => setBookingDate(d.iso)}
                          className={`py-1.5 rounded-xl border flex flex-col items-center justify-center transition-all ${isSelected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-surface/60 border-border/70 text-foreground'
                            }`}
                        >
                          <span className={`text-[8.5px] font-bold uppercase ${isSelected ? 'text-primary-foreground/85' : 'text-text-muted'}`}>
                            {d.isToday ? 'Tod' : d.dayShort.slice(0, 3)}
                          </span>
                          <span className="text-xs font-extrabold tabular-nums mt-0.5 leading-none">
                            {d.dayNum}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Compact Slot Picker Card */}
              <div className="bg-card border border-border/80 rounded-2xl p-3 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-foreground">Select Slots</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-surface border border-border/70 text-text-muted tabular-nums">
                      {availableCount} open
                    </span>
                  </div>
                  {selectedSlots.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlotKeys([]);
                        setBasePrice(0);
                      }}
                      className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary"
                    >
                      Clear ({selectedSlots.length})
                    </button>
                  )}
                </div>

                {/* Segmented Period Filter */}
                <div className="p-0.5 rounded-xl bg-surface/80 border border-border/60 grid grid-cols-4 gap-0.5">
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
                      onClick={() => setMobilePeriod(p.id)}
                      className={`py-1 rounded-lg text-[10.5px] font-bold text-center transition-all ${
                        mobilePeriod === p.id
                          ? 'bg-card text-primary shadow-xs ring-1 ring-border/70'
                          : 'text-text-muted'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Small 4-Column Slot Selecting Cards */}
                {loadingSlots ? (
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <div key={n} className="h-10 rounded-xl bg-surface animate-pulse" />
                    ))}
                  </div>
                ) : mobileFilteredSlots.length === 0 ? (
                  <div className="py-6 text-center text-xs text-text-muted">
                    No slots in this time window.
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5">
                    {mobileFilteredSlots.map((slot) => {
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
                          className={`relative px-1.5 py-1.5 rounded-xl border text-center transition-all ${
                            !isAvailable
                              ? 'bg-surface/40 border-dashed border-border/70 opacity-55'
                              : isSelected
                                ? 'bg-primary/12 border-primary ring-1 ring-primary/30'
                                : 'bg-background border-border/80 active:scale-[0.97]'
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
                          <div className="mt-0.5 leading-none">
                            {isAvailable ? (
                              <span
                                className={`text-[9.5px] font-bold tabular-nums ${
                                  isSelected ? 'text-primary' : 'text-text-muted'
                                }`}
                              >
                                ₹{Number(slot.price || 0)}
                              </span>
                            ) : (
                              <span className="text-[8.5px] font-bold uppercase text-rose-500">
                                {statusLabel}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sticky Bottom Continue Bar (positioned cleanly above mobile bottom nav) */}
              <div className="fixed left-3 right-3 bottom-[84px] z-30">
                <div className="bg-card/95 backdrop-blur-md border border-border shadow-xl rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-semibold text-text-muted">
                      {selectedSlots.length > 0
                        ? `${selectedSlots.length} ${selectedSlots.length === 1 ? 'slot' : 'slots'} selected`
                        : 'Select slots to continue'}
                    </div>
                    <div className="text-base font-black text-foreground tabular-nums leading-tight">
                      ₹{Number(basePrice || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={selectedSlots.length === 0}
                    onClick={() => setMobileStep(2)}
                    className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-sm disabled:opacity-45 shrink-0"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* ── MOBILE STEP 2: COMPACT PLAYER & PAYMENT FORM ── */
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Selected Slot Ticket Strip */}
              <div className="bg-card border border-border/80 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground truncate">
                    <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">{selectedFacility?.name || 'Court'}</span>
                    <span className="text-text-muted font-medium">· {formatReadableDate(bookingDate)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileStep(1)}
                    className="text-[11px] font-bold text-primary shrink-0"
                  >
                    Edit
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSlots.map((s) => (
                    <span
                      key={getSlotKey(s)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[10.5px] font-semibold text-foreground tabular-nums"
                    >
                      <Clock className="w-3 h-3 text-primary" />
                      {formatCompactTime(s.startTime)}–{formatCompactTime(s.endTime)}
                    </span>
                  ))}
                </div>
              </div>

              {/* Compact Guest & Settlement Card */}
              <div className="bg-card border border-border/80 rounded-2xl p-4 space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Player Name</label>
                  <div className="flex items-center rounded-xl bg-surface/60 border border-border/80 focus-within:border-primary overflow-hidden">
                    <span className="pl-3 text-text-muted shrink-0">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full px-2.5 py-2.5 bg-transparent text-xs font-semibold text-foreground outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Phone Number</label>
                  <div className="flex items-center rounded-xl bg-surface/60 border border-border/80 focus-within:border-primary overflow-hidden">
                    <input
                      type="text"
                      aria-label="Country code"
                      value={guestCountryCode}
                      onChange={(e) => setGuestCountryCode(e.target.value)}
                      className="w-11 px-1.5 py-2.5 bg-surface border-r border-border/80 text-xs font-extrabold text-foreground text-center outline-none shrink-0"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="min-w-0 flex-1 px-3 py-2.5 bg-transparent text-xs font-semibold text-foreground tabular-nums outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Sport</label>
                    <input
                      type="text"
                      value={sportName}
                      onChange={(e) => setSportName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-surface/60 border border-border/80 focus:border-primary text-xs font-semibold text-foreground outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Total Fee</label>
                    <div className="flex items-center rounded-xl bg-surface/60 border border-border/80 focus-within:border-primary overflow-hidden">
                      <span className="pl-3 text-xs font-extrabold text-primary">₹</span>
                      <input
                        type="number"
                        min={0}
                        required
                        value={basePrice}
                        onChange={(e) => setBasePrice(Number(e.target.value))}
                        className="w-full px-2 py-2.5 bg-transparent text-xs font-extrabold text-foreground tabular-nums outline-none"
                      />
                    </div>
                  </div>
                </div>

                {bookingMode === 'WALK_IN' ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Payment Method</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'UPI', label: 'UPI', icon: Smartphone },
                          { id: 'CASH', label: 'Cash', icon: Banknote },
                          { id: 'CARD', label: 'Card', icon: CreditCard },
                        ] as const
                      ).map((m) => {
                        const Icon = m.icon;
                        const active = paymentMethod === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPaymentMethod(m.id)}
                            className={`py-2 px-2 rounded-xl border flex items-center justify-center gap-1.5 transition-all ${active
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-surface/60 border-border/80 text-text-muted'
                              }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span className="text-xs font-bold">{m.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2.5 flex items-center gap-2 text-xs">
                    <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="text-text-muted">
                      Saved as <strong className="text-foreground">Unpaid</strong> · Collect at venue
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-2 border-t border-border/70">
                  <button
                    type="button"
                    onClick={() => setMobileStep(1)}
                    className="flex-1 py-2.5 rounded-xl border border-border/80 bg-surface/60 font-bold text-xs text-foreground"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || selectedSlots.length === 0}
                    className="flex-[1.6] py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-sm disabled:opacity-50"
                  >
                    {submitting ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* ── DESKTOP VIEW (UNTOUCHED, md+) ─────────────────────────────────── */}
      <div className="hidden md:block min-h-screen bg-background text-foreground pb-12">
        {/* Top Sticky Studio Header */}
        <div className="sticky top-0 z-20 bg-background/85 backdrop-blur-md border-b border-border/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={`/org/${orgId}/venue/bookings`}
                className="w-9 h-9 rounded-full bg-card border border-border/80 hover:border-primary/50 flex items-center justify-center text-text-muted hover:text-foreground transition-all shrink-0 shadow-xs"
                aria-label="Back to bookings"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-foreground truncate">
                    Walk-in Reservation
                  </h1>
                  {venue?.name && (
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-[11px] font-semibold text-text-muted">
                      <Building2 className="w-3 h-3 text-primary" />
                      {venue.name}
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-text-muted truncate">
                  {bookingMode === 'WALK_IN'
                    ? 'On-spot counter booking & instant collection'
                    : 'Phone reservation · collect payment on arrival'}
                </p>
              </div>
            </div>

            {/* Desktop Booking Mode Pill Switcher */}
            <div className="hidden sm:inline-flex items-center p-1 rounded-full bg-surface border border-border/80 shrink-0">
              <button
                type="button"
                onClick={() => setBookingMode('WALK_IN')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${bookingMode === 'WALK_IN'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-foreground'
                  }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Walk-in</span>
              </button>
              <button
                type="button"
                onClick={() => setBookingMode('PHONE')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${bookingMode === 'PHONE'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-foreground'
                  }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Phone Call</span>
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button type="button" onClick={() => setErrorMessage(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loadingPage ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 h-[460px] rounded-3xl bg-card border border-border/80 animate-pulse" />
              <div className="lg:col-span-5 h-[420px] rounded-3xl bg-card border border-border/80 animate-pulse" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* ── LEFT COLUMN: COURT, DATE & TIME SLOTS ───────────────────── */}
              <div className="lg:col-span-7 space-y-5">
                {/* Mobile Booking Type Pill Switcher */}
                <div className="sm:hidden p-1.5 rounded-2xl bg-card border border-border/80 shadow-xs grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBookingMode('WALK_IN')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${bookingMode === 'WALK_IN'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-text-muted hover:text-foreground'
                      }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Walk-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingMode('PHONE')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${bookingMode === 'PHONE'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-text-muted hover:text-foreground'
                      }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Phone Call</span>
                  </button>
                </div>

                {/* Step 1: Court & Date Card */}
                <div className="bg-card border border-border/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-5">
                  {/* Facility Pills */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                        1 · Select Facility
                      </span>
                      <span className="text-[11px] font-semibold text-text-muted">
                        {facilities.length} {facilities.length === 1 ? 'court' : 'courts'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
                      {facilities.map((fac) => {
                        const active = fac.facilityId === selectedFacilityId;
                        return (
                          <button
                            key={fac.facilityId}
                            type="button"
                            onClick={() => setSelectedFacilityId(fac.facilityId)}
                            className={`px-3.5 py-2 rounded-2xl border text-left transition-all shrink-0 cursor-pointer flex items-center gap-2 ${active
                              ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                              : 'bg-surface/70 border-border/80 text-foreground hover:border-primary/40'
                              }`}
                          >
                            <span className="text-xs font-bold whitespace-nowrap">{fac.name}</span>
                            <span
                              className={`text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded-md ${active
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-card text-text-muted'
                                }`}
                            >
                              {fac.facilityType}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-border/60" />

                  {/* Quick 7-Day Date Strip + Custom Calendar Button */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                        2 · Pick Date
                      </span>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => dateInputRef.current?.showPicker?.() ?? dateInputRef.current?.focus()}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-semibold text-foreground transition-colors cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          <span>{formatReadableDate(bookingDate)}</span>
                        </button>
                        <input
                          ref={dateInputRef}
                          type="date"
                          required
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                          className="sr-only"
                          aria-label="Choose custom date"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {quickDates.map((d) => {
                        const isSelected = bookingDate === d.iso;
                        return (
                          <button
                            key={d.iso}
                            type="button"
                            onClick={() => setBookingDate(d.iso)}
                            className={`py-2 px-1 rounded-2xl border flex flex-col items-center justify-center transition-all cursor-pointer ${isSelected
                              ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                              : 'bg-surface/60 border-border/70 text-foreground hover:border-primary/40'
                              }`}
                          >
                            <span
                              className={`text-[9.5px] font-bold uppercase leading-none ${isSelected ? 'text-primary-foreground/85' : 'text-text-muted'
                                }`}
                            >
                              {d.dayShort}
                            </span>
                            <span className="text-sm font-extrabold tabular-nums mt-1 leading-none">
                              {d.dayNum}
                            </span>
                            <span
                              className={`text-[9px] font-semibold mt-0.5 leading-none ${isSelected ? 'text-primary-foreground/80' : 'text-text-muted'
                                }`}
                            >
                              {d.monthShort}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Step 3: Grouped Time Slots Matrix */}
                <div className="bg-card border border-border/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                        3 · Choose Time Slots
                      </span>
                      <p className="text-xs text-text-muted mt-0.5">
                        Tap multiple slots to combine into one reservation
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-surface border border-border/70 text-text-muted tabular-nums">
                        {availableCount} open
                      </span>
                      {selectedSlots.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlotKeys([]);
                            setBasePrice(0);
                          }}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/15 transition-colors cursor-pointer"
                        >
                          Clear ({selectedSlots.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Compact Legend */}
                  <div className="flex items-center gap-4 text-[11px] font-medium text-text-muted pb-1 border-b border-border/60">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-surface border border-border" />
                      Available
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                      Selected
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/40" />
                      Booked
                    </span>
                  </div>

                  {loadingSlots ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <div key={n} className="h-16 rounded-2xl bg-surface animate-pulse border border-border/60" />
                      ))}
                    </div>
                  ) : slotGroups.length === 0 ? (
                    <div className="py-10 px-4 rounded-2xl bg-surface/50 border border-dashed border-border text-center space-y-1.5">
                      <Clock className="w-6 h-6 text-text-muted mx-auto opacity-60" />
                      <p className="text-xs font-bold text-foreground">No slots available</p>
                      <p className="text-[11px] text-text-muted">
                        No operating schedule is configured for this court &amp; date.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {slotGroups.map((group) => {
                        const GroupIcon = group.icon;
                        return (
                          <div key={group.id} className="space-y-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                              <GroupIcon className="w-3.5 h-3.5 text-primary" />
                              <span>{group.label}</span>
                              <span className="text-[11px] font-medium text-text-muted">
                                ({group.slots.filter((s) => s.isAvailable || s.status === 'AVAILABLE').length})
                              </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                              {group.slots.map((slot) => {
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
                                        : slot.status === 'HELD'
                                          ? 'Held'
                                          : slot.status === 'RESERVED'
                                            ? 'Reserved'
                                            : slot.status === 'CLOSED'
                                              ? 'Closed'
                                              : '';

                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    disabled={!isAvailable}
                                    onClick={() => toggleSlot(slot)}
                                    className={`group relative px-3.5 py-3 rounded-2xl border text-left transition-all ${!isAvailable
                                      ? 'bg-surface/40 border-border/50 text-text-muted opacity-55 cursor-not-allowed'
                                      : isSelected
                                        ? 'bg-primary text-primary-foreground border-primary shadow-md scale-[1.01] cursor-pointer'
                                        : 'bg-surface/50 border-border/80 hover:border-primary/50 hover:bg-surface text-foreground cursor-pointer'
                                      }`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-xs font-extrabold leading-tight tabular-nums">
                                        {formatSlotTime12h(slot.startTime)}
                                      </span>
                                      {isSelected && (
                                        <span className="w-4 h-4 rounded-full bg-primary-foreground/20 flex items-center justify-center shrink-0">
                                          <Check className="w-3 h-3 text-primary-foreground" />
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center justify-between gap-1 mt-1">
                                      <span
                                        className={`text-[10.5px] tabular-nums ${isSelected ? 'text-primary-foreground/80' : 'text-text-muted'
                                          }`}
                                      >
                                        to {formatSlotTime12h(slot.endTime)}
                                      </span>
                                      {isAvailable ? (
                                        <span
                                          className={`text-[11px] font-extrabold tabular-nums ${isSelected ? 'text-primary-foreground' : 'text-foreground'
                                            }`}
                                        >
                                          ₹{Number(slot.price || 0)}
                                        </span>
                                      ) : (
                                        <span className="text-[9.5px] font-bold uppercase text-rose-500">
                                          {statusLabel || 'N/A'}
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* ── RIGHT COLUMN: PLAYER DETAILS & TICKET SUMMARY ───────────── */}
              <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
                {/* Player & Payment Details Card */}
                <div className="bg-card border border-border/80 rounded-3xl p-4 sm:p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                        4 · Player &amp; Settlement
                      </span>
                      <h2 className="text-sm font-extrabold text-foreground mt-0.5">
                        Guest Details
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border/80 text-[10.5px] font-bold text-foreground">
                      {bookingMode === 'WALK_IN' ? (
                        <>
                          <UserCheck className="w-3 h-3 text-primary" />
                          Walk-in
                        </>
                      ) : (
                        <>
                          <Phone className="w-3 h-3 text-primary" />
                          Phone Call
                        </>
                      )}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {/* Player Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Player Name</label>
                      <div className="flex items-center rounded-2xl bg-surface/60 border border-border/80 focus-within:border-primary focus-within:bg-background transition-colors overflow-hidden">
                        <span className="pl-3.5 text-text-muted shrink-0">
                          <User className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className="w-full px-3 py-2.5 bg-transparent text-xs font-semibold text-foreground outline-none"
                        />
                      </div>
                    </div>

                    {/* Phone Number (+91 + 10 digits) */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Phone Number</label>
                      <div className="flex items-center rounded-2xl bg-surface/60 border border-border/80 focus-within:border-primary focus-within:bg-background transition-colors overflow-hidden">
                        <input
                          type="text"
                          aria-label="Country code"
                          value={guestCountryCode}
                          onChange={(e) => setGuestCountryCode(e.target.value)}
                          className="w-12 px-2 py-2.5 bg-surface border-r border-border/80 text-xs font-extrabold text-foreground text-center outline-none shrink-0"
                        />
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          className="min-w-0 flex-1 px-3 py-2.5 bg-transparent text-xs font-semibold text-foreground tabular-nums outline-none"
                        />
                      </div>
                    </div>

                    {/* Sport & Total Fee */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">Sport</label>
                        <input
                          type="text"
                          value={sportName}
                          onChange={(e) => setSportName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-2xl bg-surface/60 border border-border/80 focus:border-primary focus:bg-background text-xs font-semibold text-foreground outline-none transition-colors"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">Total Fee</label>
                        <div className="flex items-center rounded-2xl bg-surface/60 border border-border/80 focus-within:border-primary focus-within:bg-background transition-colors overflow-hidden">
                          <span className="pl-3.5 text-xs font-extrabold text-primary">₹</span>
                          <input
                            type="number"
                            min={0}
                            required
                            value={basePrice}
                            onChange={(e) => setBasePrice(Number(e.target.value))}
                            className="w-full px-2 py-2.5 bg-transparent text-xs font-extrabold text-foreground tabular-nums outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Payment Method (Walk-in only) */}
                    {bookingMode === 'WALK_IN' ? (
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-foreground">Payment Method</label>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: 'UPI', label: 'UPI', icon: Smartphone },
                              { id: 'CASH', label: 'Cash', icon: Banknote },
                              { id: 'CARD', label: 'Card', icon: CreditCard },
                            ] as const
                          ).map((m) => {
                            const Icon = m.icon;
                            const active = paymentMethod === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setPaymentMethod(m.id)}
                                className={`py-2.5 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${active
                                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                  : 'bg-surface/60 border-border/80 text-text-muted hover:text-foreground hover:border-primary/40'
                                  }`}
                              >
                                <Icon className="w-4 h-4" />
                                <span className="text-[11px] font-bold">{m.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3.5 flex items-start gap-2.5">
                        <Phone className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs leading-relaxed">
                          <p className="font-bold text-foreground">Pay at Venue</p>
                          <p className="text-text-muted mt-0.5">
                            This phone booking will be saved as <strong className="text-foreground">Unpaid</strong>. Collect payment when the player arrives.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Live Booking Ticket Summary */}
                  <div className="pt-4 border-t border-dashed border-border space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-muted font-medium">
                        {selectedFacility?.name || 'Court'} · {formatReadableDate(bookingDate)}
                      </span>
                      <span className="font-bold text-foreground tabular-nums">
                        {selectedSlots.length} {selectedSlots.length === 1 ? 'slot' : 'slots'}
                      </span>
                    </div>

                    {selectedSlots.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedSlots.map((s) => (
                          <span
                            key={getSlotKey(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border/80 text-[11px] font-semibold text-foreground tabular-nums"
                          >
                            <Clock className="w-3 h-3 text-primary" />
                            {formatSlotTime12h(s.startTime)} – {formatSlotTime12h(s.endTime)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-text-muted italic">
                        Select one or more time slots on the left to continue.
                      </p>
                    )}

                    <div className="flex items-baseline justify-between pt-2">
                      <span className="text-xs font-bold text-text-muted uppercase tracking-wider">
                        {bookingMode === 'WALK_IN' ? 'Total Payable' : 'Due at Venue'}
                      </span>
                      <span className="text-2xl font-black text-foreground tabular-nums">
                        ₹{Number(basePrice || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Submit / Cancel Buttons */}
                  <div className="flex items-center gap-3 pt-2">
                    <Link
                      href={`/org/${orgId}/venue/bookings`}
                      className="flex-1 py-3 rounded-2xl border border-border/80 bg-surface/60 hover:bg-surface font-bold text-xs text-foreground text-center transition-colors"
                    >
                      Cancel
                    </Link>
                    <button
                      type="submit"
                      disabled={submitting || selectedSlots.length === 0}
                      className="flex-[1.6] py-3 rounded-2xl bg-primary text-primary-foreground font-black text-xs shadow-sm hover:brightness-105 active:scale-[0.99] disabled:opacity-50 cursor-pointer transition-all inline-flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Creating...' : 'Create'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
