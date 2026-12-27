'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Lock,
  Wrench,
  Layers,
  User,
  Phone,
  IndianRupee,
  Activity,
  Filter,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Moon,
  TrendingUp,
  Check,
  Shield,
  MapPin,
  Tag,
  LayoutGrid,
  Calendar as CalendarIcon,
  Zap,
  ArrowRight,
  UserCheck,
  SlidersHorizontal,
  Flame,
  List,
  Eye,
  Settings
} from 'lucide-react';
import {
  venueApi,
  facilityApi,
  bookingApi,
  VenueDto,
  FacilityDto,
  VenueDailyAvailabilityResponse,
  FacilityAvailabilityResponse,
  SlotDto,
  BookingDto
} from '@/lib/api/venue';

export default function VenueCalendarPage() {
  const params = useParams();
  const orgId = params?.orgId as string;

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [dailyData, setDailyData] = useState<VenueDailyAvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFacilityId, setSelectedFacilityId] = useState<number | 'ALL'>('ALL');
  const [timeFilter, setTimeFilter] = useState<'ALL' | 'MORNING' | 'AFTERNOON' | 'EVENING'>('ALL');

  // Desktop View Controls State
  const [desktopSearchQuery, setDesktopSearchQuery] = useState('');
  const [desktopTimeFilter, setDesktopTimeFilter] = useState<'ALL' | 'MORNING' | 'AFTERNOON' | 'EVENING'>('ALL');
  const [desktopViewMode, setDesktopViewMode] = useState<'GRID' | 'TIMELINE'>('GRID');
  const [desktopDensity, setDesktopDensity] = useState<'COMFORTABLE' | 'COMPACT'>('COMFORTABLE');

  // Modals state
  const [activeSlotModal, setActiveSlotModal] = useState<{
    facility: FacilityAvailabilityResponse;
    slot: SlotDto;
  } | null>(null);

  const [bookingDetailsModal, setBookingDetailsModal] = useState<BookingDto | null>(null);
  const [loadingBookingDetails, setLoadingBookingDetails] = useState(false);

  // Walk-in Form State
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinSport, setWalkinSport] = useState('');
  const [walkinPaymentMethod, setWalkinPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD'>('UPI');
  const [isSubmittingWalkin, setIsSubmittingWalkin] = useState(false);
  const [walkinError, setWalkinError] = useState<string | null>(null);

  // Quick Block State
  const [blockReason, setBlockReason] = useState('Owner / Admin Hold');
  const [isBlocking, setIsBlocking] = useState(false);
  const [modalTab, setModalTab] = useState<'BOOK' | 'BLOCK'>('BOOK');

  // Load Venue & Slots
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        let orgVenues = await venueApi.getVenuesByOrganization(orgId);
        let v = orgVenues?.data && orgVenues.data.length > 0 ? orgVenues.data[0] : null;

        if (!v) {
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
          await fetchAvailability(v.venueId, selectedDate);
        }
      } catch (err) {
        console.error('Failed to load venue calendar:', err);
      } finally {
        setLoading(false);
      }
    }
    if (orgId) {
      loadData();
    }
  }, [orgId, selectedDate]);

  const fetchAvailability = async (venueId: number, dateStr: string) => {
    try {
      setRefreshing(true);
      const res = await venueApi.getVenueAvailability(venueId, dateStr);
      if (res?.success && res.data) {
        setDailyData(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch availability:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleDateChange = (daysDelta: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + daysDelta);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  // 7-day date strip calculation
  const dateStrip = useMemo(() => {
    const base = new Date(selectedDate);
    const days = [];
    for (let i = -3; i <= 3; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = d.getDate();
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });
      const isToday = dateStr === new Date().toISOString().split('T')[0];
      const isSelected = dateStr === selectedDate;
      days.push({ dateStr, dayName, dayNum, monthName, isToday, isSelected });
    }
    return days;
  }, [selectedDate]);

  const handleSlotClick = async (fac: FacilityAvailabilityResponse, slot: SlotDto) => {
    if (slot.status === 'AVAILABLE') {
      setWalkinName('');
      setWalkinPhone('');
      setWalkinSport(fac.facilityName || 'Badminton');
      setWalkinError(null);
      setModalTab('BOOK');
      setActiveSlotModal({ facility: fac, slot });
    } else if (slot.bookingUuid) {
      try {
        setLoadingBookingDetails(true);
        const res = await bookingApi.getBookingByUuid(slot.bookingUuid);
        if (res?.success && res.data) {
          setBookingDetailsModal(res.data);
        }
      } catch (err) {
        console.error('Error loading booking details:', err);
      } finally {
        setLoadingBookingDetails(false);
      }
    }
  };

  const handleWalkinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlotModal || !venue) return;

    try {
      setIsSubmittingWalkin(true);
      setWalkinError(null);

      const res = await bookingApi.createBooking({
        venueId: venue.venueId,
        facilityId: activeSlotModal.facility.facilityId,
        guestName: walkinName.trim() || 'Walk-in Player',
        guestPhone: walkinPhone.trim(),
        bookingDate: selectedDate,
        startTime: activeSlotModal.slot.startTime,
        endTime: activeSlotModal.slot.endTime,
        sportName: walkinSport || 'Badminton',
        baseAmount: activeSlotModal.slot.price,
        totalAmount: activeSlotModal.slot.price,
        bookingSource: 'WALK_IN',
        paymentStatus: 'PAID',
        paymentMethod: walkinPaymentMethod,
        paidAmount: activeSlotModal.slot.price,
        notes: `Walk-in on-spot booking (${walkinPaymentMethod})`,
      });

      if (res?.success) {
        setActiveSlotModal(null);
        await fetchAvailability(venue.venueId, selectedDate);
      }
    } catch (err: any) {
      console.error('Booking failed:', err);
      setWalkinError(err?.message || 'Failed to complete walk-in reservation');
    } finally {
      setIsSubmittingWalkin(false);
    }
  };

  const handleBlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlotModal || !venue) return;

    try {
      setIsBlocking(true);
      const res = await facilityApi.createBlock({
        venueId: venue.venueId,
        facilityId: activeSlotModal.facility.facilityId,
        blockType: 'OWNER_BLOCK',
        blockDate: selectedDate,
        startTime: activeSlotModal.slot.startTime,
        endTime: activeSlotModal.slot.endTime,
        reason: blockReason.trim() || 'Administrative Block',
      });

      if (res?.success) {
        setActiveSlotModal(null);
        await fetchAvailability(venue.venueId, selectedDate);
      }
    } catch (err: any) {
      console.error('Block failed:', err);
      setWalkinError(err?.message || 'Failed to block slot');
    } finally {
      setIsBlocking(false);
    }
  };

  const handleStatusChange = async (newStatus: any) => {
    if (!bookingDetailsModal || !venue) return;
    try {
      const res = await bookingApi.updateBookingStatus(bookingDetailsModal.bookingUuid, newStatus);
      if (res?.success) {
        setBookingDetailsModal(null);
        await fetchAvailability(venue.venueId, selectedDate);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const filteredFacilities = useMemo(() => {
    return dailyData?.facilities.filter((f) =>
      selectedFacilityId === 'ALL' ? true : f.facilityId === selectedFacilityId
    ) || [];
  }, [dailyData, selectedFacilityId]);

  // Distinct time slots for desktop grid rows
  const allTimeSlots = useMemo(() => {
    const slots: string[] = [];
    dailyData?.facilities.forEach((f) => {
      f.slots.forEach((s) => {
        const label = `${s.startTime.slice(0, 5)} - ${s.endTime.slice(0, 5)}`;
        if (!slots.includes(label)) {
          slots.push(label);
        }
      });
    });
    return slots;
  }, [dailyData]);

  // Slot calculations & stats
  const metrics = useMemo(() => {
    let totalSlots = 0;
    let availableCount = 0;
    let bookedCount = 0;
    let recurringCount = 0;
    let blockedCount = 0;
    let estRevenue = 0;

    dailyData?.facilities.forEach((f) => {
      f.slots.forEach((s) => {
        totalSlots++;
        if (s.status === 'AVAILABLE') availableCount++;
        else if (s.status === 'BOOKED') {
          bookedCount++;
          estRevenue += Number(s.price) || 0;
        } else if (s.status === 'RESERVED') {
          recurringCount++;
          estRevenue += Number(s.price) || 0;
        } else if (s.status === 'BLOCKED' || s.status === 'MAINTENANCE') {
          blockedCount++;
        }
      });
    });

    const occupancyPct = totalSlots > 0 ? Math.round(((bookedCount + recurringCount) / totalSlots) * 100) : 0;
    return { totalSlots, availableCount, bookedCount, recurringCount, blockedCount, estRevenue, occupancyPct };
  }, [dailyData]);

  // Format date for title
  const formattedDateTitle = useMemo(() => {
    try {
      const d = new Date(selectedDate);
      return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return selectedDate;
    }
  }, [selectedDate]);

  // 14-day date strip for desktop panoramic view (-3 to +10 days)
  const desktopDateStrip = useMemo(() => {
    const base = new Date(selectedDate);
    const days = [];
    for (let i = -3; i <= 10; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = d.getDate();
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });
      const isToday = dateStr === new Date().toISOString().split('T')[0];
      const isSelected = dateStr === selectedDate;
      days.push({ dateStr, dayName, dayNum, monthName, isToday, isSelected });
    }
    return days;
  }, [selectedDate]);

  // Filtered time slots for desktop based on desktopTimeFilter
  const desktopFilteredTimeSlots = useMemo(() => {
    let slots = allTimeSlots;
    if (desktopTimeFilter !== 'ALL') {
      slots = slots.filter((timeWindow) => {
        const [startTimeStr] = timeWindow.split(' - ');
        const h = parseInt(startTimeStr.split(':')[0], 10);
        if (desktopTimeFilter === 'MORNING') return h < 12;
        if (desktopTimeFilter === 'AFTERNOON') return h >= 12 && h < 17;
        if (desktopTimeFilter === 'EVENING') return h >= 17;
        return true;
      });
    }
    return slots;
  }, [allTimeSlots, desktopTimeFilter]);

  const isCurrentDate = useMemo(() => {
    return selectedDate === new Date().toISOString().split('T')[0];
  }, [selectedDate]);

  const currentHour = useMemo(() => {
    return new Date().getHours();
  }, []);

  const getSportEmoji = (sportName?: string, facilityName?: string) => {
    const text = `${sportName || ''} ${facilityName || ''}`.toLowerCase();
    if (text.includes('badminton')) return '🏸';
    if (text.includes('tennis')) return '🎾';
    if (text.includes('football') || text.includes('turf') || text.includes('soccer')) return '⚽';
    if (text.includes('cricket') || text.includes('box')) return '🏏';
    if (text.includes('basketball')) return '🏀';
    if (text.includes('squash') || text.includes('pickleball')) return '🏓';
    if (text.includes('swimming') || text.includes('pool')) return '🏊';
    if (text.includes('volleyball')) return '🏐';
    return '🏟️';
  };

  const getPlayerInitials = (name?: string) => {
    if (!name) return 'PL';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const isSlotSearchMatch = (slot: SlotDto) => {
    if (!desktopSearchQuery.trim()) return true;
    const q = desktopSearchQuery.toLowerCase().trim();
    const name = (slot.customerName || '').toLowerCase();
    const num = (slot.bookingNumber || '').toLowerCase();
    const sport = (slot.sportName || '').toLowerCase();
    const reason = (slot.reason || '').toLowerCase();
    return name.includes(q) || num.includes(q) || sport.includes(q) || reason.includes(q);
  };

  const formatCalTime12H = (timeStr?: string) => {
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
    <div className="min-h-screen space-y-3.5 md:space-y-6 pb-28 md:pb-16">
      {/* ─────────────────────────────────────────────────────────────
          1. TOP NAVIGATION / HEADER
      ────────────────────────────────────────────────────────────── */}

      {/* MOBILE APP HEADER (< md) */}
      <div className="block md:hidden px-3.5 pt-3">
        <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
          {/* Row 1: Venue Identity + Date Controls */}
          <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[16px] font-black tracking-tight text-foreground truncate leading-tight">
                  {venue?.name || 'Court Calendar'}
                </h1>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[9px] font-black text-emerald-700 dark:text-emerald-400 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {metrics.occupancyPct}%
                </span>
              </div>
              <p className="text-[11px] font-semibold text-foreground/55 truncate mt-0.5">
                {formattedDateTitle}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => handleDateChange(-1)}
                className="w-8 h-8 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all"
                title="Previous Day"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                className={`h-8 px-2.5 rounded-xl text-[11px] font-bold transition-all border ${selectedDate === new Date().toISOString().split('T')[0]
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-surface border-border/80 text-foreground/80'
                  }`}
              >
                Today
              </button>

              <button
                onClick={() => handleDateChange(1)}
                className="w-8 h-8 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all"
                title="Next Day"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Row 2: Compact 7-Day Date Strip */}
          <div className="px-3.5 pb-3 flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
            {dateStrip.map((item) => (
              <button
                key={item.dateStr}
                onClick={() => setSelectedDate(item.dateStr)}
                className={`shrink-0 py-1.5 px-2.5 rounded-xl text-center transition-all flex flex-col items-center min-w-[46px] border cursor-pointer ${item.isSelected
                  ? 'bg-primary text-primary-foreground border-primary font-black shadow-xs'
                  : 'bg-surface/70 text-foreground/70 border-border/70 hover:border-primary/40 active:scale-95'
                  }`}
              >
                <span
                  className={`text-[8.5px] uppercase tracking-wider font-bold leading-none ${item.isSelected ? 'text-primary-foreground/85' : 'text-foreground/50'
                    }`}
                >
                  {item.isToday ? 'Today' : item.dayName}
                </span>
                <span className="text-[13px] font-black font-mono leading-tight mt-0.5">
                  {item.dayNum}
                </span>
              </button>
            ))}
          </div>

          {/* Row 3: 3-Column Inline Telemetry Strip */}
          <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-emerald-600 dark:text-emerald-400 leading-none tabular-nums">
                {metrics.availableCount}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Available
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-primary leading-none tabular-nums">
                {metrics.bookedCount}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Booked
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-foreground leading-none tabular-nums truncate">
                ₹{metrics.estRevenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Revenue
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════
          1. DESKTOP OPERATIONS HEADER & TELEMETRY (md+)
      ══════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block rounded-[26px] border border-border/80 bg-card shadow-sm p-6 space-y-5">
        {/* Top Row: Venue Identity + Date Stepper & Quick Links */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground truncate">
                {venue?.name || 'Playzone Sports Arena'}
              </h1>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-surface border border-border/70 text-text-muted font-semibold">
                {venue?.city || 'Sports Hub'}
              </span>
              <span
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-primary border border-primary/20"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                {dailyData?.facilities.length || 0} Facilities
              </span>
            </div>

            <p className="text-xs font-medium text-text-muted flex items-center gap-2 flex-wrap">
              <CalendarIcon className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="text-foreground font-semibold">{formattedDateTitle}</span>
              <span>·</span>
              <span>Multi-court dispatch, instant walk-ins &amp; batch reservations</span>
            </p>
          </div>

          {/* Right: Date Stepper & Quick Shortcuts */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center p-1 rounded-xl border border-border/80 bg-surface">
              <button
                type="button"
                onClick={() => handleDateChange(-1)}
                className="p-1.5 rounded-lg hover:bg-card text-text-muted hover:text-foreground transition-colors cursor-pointer"
                title="Previous Day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all mx-0.5 cursor-pointer ${selectedDate === new Date().toISOString().split('T')[0]
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-foreground hover:bg-card'
                  }`}
              >
                Today
              </button>

              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-xs font-bold text-foreground px-2 py-1 outline-none cursor-pointer"
              />

              <button
                type="button"
                onClick={() => handleDateChange(1)}
                className="p-1.5 rounded-lg hover:bg-card text-text-muted hover:text-foreground transition-colors cursor-pointer"
                title="Next Day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <Link
              href={`/org/${orgId}/venue/bookings`}
              className="px-3 py-2 rounded-xl border border-border/80 bg-surface text-foreground hover:border-primary/40 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
            >
              <CalendarDays className="w-3.5 h-3.5 text-primary" />
              <span>Bookings</span>
            </Link>

            <Link
              href={`/org/${orgId}/venue/blocks`}
              className="px-3 py-2 rounded-xl border border-border/80 bg-surface text-foreground hover:border-primary/40 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
            >
              <Lock className="w-3.5 h-3.5 text-error" />
              <span>Holds</span>
            </Link>

            <Link
              href={`/org/${orgId}/venue/facilities`}
              className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 shadow-xs inline-flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Facility</span>
            </Link>
          </div>
        </div>

        {/* 14-Day Horizontal Date Strip */}
        <div className="pt-4 border-t border-border/60 flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
          {desktopDateStrip.map((item) => (
            <button
              key={item.dateStr}
              type="button"
              onClick={() => setSelectedDate(item.dateStr)}
              className={`shrink-0 py-2 px-3 rounded-xl text-center transition-all flex flex-col items-center min-w-[68px] border cursor-pointer ${item.isSelected
                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                : 'bg-surface/70 text-text-muted border-border/70 hover:border-primary/40 hover:text-foreground'
                }`}
            >
              <span
                className={`text-[10px] uppercase tracking-wider font-bold leading-none ${item.isSelected ? 'opacity-85' : 'text-text-muted'
                  }`}
              >
                {item.dayName}
              </span>
              <span className="text-base font-extrabold tabular-nums leading-tight my-0.5">
                {item.dayNum}
              </span>
              <div className="flex items-center gap-1">
                <span className={`text-[10px] font-semibold ${item.isSelected ? 'opacity-85' : 'text-text-muted'}`}>
                  {item.monthName}
                </span>
                {item.isToday && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${item.isSelected ? 'bg-primary-foreground' : 'bg-primary'
                      }`}
                  />
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Integrated 4-Pod Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-border/60">
          <div className="px-4 py-3.5 rounded-2xl border border-border/70 bg-surface/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-text-muted">Court Occupancy</span>
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold tabular-nums text-foreground">{metrics.occupancyPct}%</span>
              <span className="text-[11px] font-medium text-text-muted tabular-nums">
                {metrics.bookedCount + metrics.recurringCount}/{metrics.totalSlots} slots
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-card overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${Math.min(100, metrics.occupancyPct)}%` }}
              />
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-2xl border border-border/70 bg-surface/60 flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Confirmed Bookings</div>
              <div className="text-2xl font-extrabold tabular-nums text-foreground">{metrics.bookedCount}</div>
              <div className="text-[11px] text-text-muted truncate">{metrics.availableCount} slots open</div>
            </div>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-2xl border border-border/70 bg-surface/60 flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Batch &amp; Holds</div>
              <div className="text-2xl font-extrabold tabular-nums text-foreground">
                {metrics.recurringCount}
                <span className="text-sm font-semibold text-text-muted ml-1.5">· {metrics.blockedCount} hold</span>
              </div>
              <div className="text-[11px] text-text-muted truncate">Recurring &amp; admin blocks</div>
            </div>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <Layers className="w-4 h-4" />
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-2xl border border-border/70 bg-surface/60 flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Projected Yield</div>
              <div className="text-2xl font-extrabold tabular-nums text-foreground">
                ₹{metrics.estRevenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-text-muted truncate">
                {dailyData?.facilities.length
                  ? `₹${Math.round(metrics.estRevenue / (dailyData.facilities.length || 1)).toLocaleString('en-IN')} / facility`
                  : 'Estimated daily total'}
              </div>
            </div>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MOBILE ONLY: FILTERS & FACILITY SELECTOR (< md)
      ────────────────────────────────────────────────────────────── */}
      {/* MOBILE ONLY: COMPACT COURTS & PERIOD FILTERS (< md) */}
      <div className="block md:hidden px-3.5 space-y-2.5">
        {/* Facility Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
          <button
            onClick={() => setSelectedFacilityId('ALL')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all shrink-0 border cursor-pointer ${selectedFacilityId === 'ALL'
              ? 'bg-primary text-primary-foreground border-primary shadow-xs'
              : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
              }`}
          >
            All Courts ({dailyData?.facilities.length || 0})
          </button>

          {dailyData?.facilities.map((fac) => (
            <button
              key={fac.facilityId}
              onClick={() => setSelectedFacilityId(fac.facilityId)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all shrink-0 border flex items-center gap-1.5 cursor-pointer ${selectedFacilityId === fac.facilityId
                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
                }`}
            >
              <span>{fac.facilityName}</span>
              <span
                className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${selectedFacilityId === fac.facilityId
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-foreground/10 text-foreground/60'
                  }`}
              >
                {fac.slots.filter((s) => s.status === 'AVAILABLE').length}
              </span>
            </button>
          ))}
        </div>

        {/* Period Filter Segmented Bar */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-card border border-border/80 shadow-xs">
          {(['ALL', 'MORNING', 'AFTERNOON', 'EVENING'] as const).map((t) => {
            const label = t === 'ALL' ? 'All Day' : t === 'MORNING' ? 'Morning' : t === 'AFTERNOON' ? 'Afternoon' : 'Evening';
            return (
              <button
                key={t}
                onClick={() => setTimeFilter(t)}
                className={`py-1.5 px-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${timeFilter === t
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground/60 hover:text-foreground'
                  }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. MAIN VIEW: DESKTOP MATRIX vs MOBILE TIMELINE
      ────────────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="h-96 rounded-3xl bg-card border border-border animate-pulse flex flex-col items-center justify-center gap-3 text-muted-foreground font-bold text-sm">
          <Activity className="w-6 h-6 animate-spin text-primary" />
          <span>Synchronizing live court availability matrix...</span>
        </div>
      ) : filteredFacilities.length === 0 ? (
        <div className="p-8 md:p-12 text-center rounded-3xl bg-card border border-border space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-inner">
            <CalendarDays className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-black text-foreground">No Facilities Configured Yet</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            Add your badminton courts, tennis courts or football turfs to unlock real-time slot bookings and player check-ins.
          </p>
          <Link
            href={`/org/${orgId}/venue/facilities`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:brightness-110 shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4" /> Add First Court / Facility
          </Link>
        </div>
      ) : (
        <>
          {/* ═════════════════════════════════════════════════════════
              A. DESKTOP VIEW: CLEAN DISPATCH MATRIX & COURTS FEED (md+)
          ══════════════════════════════════════════════════════════ */}
          <div className="hidden md:block space-y-5">
            {/* 1. Command & Filter Toolbar */}
            <div className="p-4 rounded-2xl border border-border/80 bg-card space-y-3 shadow-xs">
              {/* Top Row: Facility Pills & Search */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5 hide-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedFacilityId('ALL')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 border flex items-center gap-1.5 cursor-pointer ${selectedFacilityId === 'ALL'
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-surface border-border/70 text-text-muted hover:text-foreground hover:border-primary/30'
                      }`}
                  >
                    <span>All Facilities</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums leading-none ${selectedFacilityId === 'ALL' ? '' : 'bg-card text-text-muted'
                        }`}
                      style={
                        selectedFacilityId === 'ALL'
                          ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                          : undefined
                      }
                    >
                      {dailyData?.facilities.length || 0}
                    </span>
                  </button>

                  {dailyData?.facilities.map((fac) => {
                    const freeCount = fac.slots.filter((s) => s.status === 'AVAILABLE').length;
                    const isSelected = selectedFacilityId === fac.facilityId;

                    return (
                      <button
                        key={fac.facilityId}
                        type="button"
                        onClick={() => setSelectedFacilityId(fac.facilityId)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 border flex items-center gap-1.5 cursor-pointer ${isSelected
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-surface border-border/70 text-text-muted hover:text-foreground hover:border-primary/30'
                          }`}
                      >
                        <span>{fac.facilityName}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums leading-none ${isSelected ? '' : 'bg-card text-primary'
                            }`}
                          style={
                            isSelected
                              ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                              : undefined
                          }
                        >
                          {freeCount} free
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Bar */}
                <div className="relative min-w-[260px]">
                  <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Find player, booking # or sport..."
                    value={desktopSearchQuery}
                    onChange={(e) => setDesktopSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground placeholder:text-text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                  />
                  {desktopSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setDesktopSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground text-xs font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Row: Time Filter, Density, View Mode & Legend */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-2.5 border-t border-border/60">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-border/70 shrink-0 w-fit">
                  {(
                    [
                      { id: 'ALL', label: 'All Day', icon: Sparkles },
                      { id: 'MORNING', label: 'Morning', icon: Sunrise },
                      { id: 'AFTERNOON', label: 'Afternoon', icon: Sun },
                      { id: 'EVENING', label: 'Evening', icon: Moon },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    const isActive = desktopTimeFilter === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDesktopTimeFilter(t.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${isActive
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-text-muted hover:text-foreground'
                          }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-border/70">
                    <button
                      type="button"
                      onClick={() => setDesktopDensity('COMFORTABLE')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${desktopDensity === 'COMFORTABLE'
                        ? 'bg-card text-foreground shadow-xs border border-border/70'
                        : 'text-text-muted hover:text-foreground border border-transparent'
                        }`}
                    >
                      Comfortable
                    </button>
                    <button
                      type="button"
                      onClick={() => setDesktopDensity('COMPACT')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${desktopDensity === 'COMPACT'
                        ? 'bg-card text-foreground shadow-xs border border-border/70'
                        : 'text-text-muted hover:text-foreground border border-transparent'
                        }`}
                    >
                      Compact
                    </button>
                  </div>

                  <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-border/70">
                    <button
                      type="button"
                      onClick={() => setDesktopViewMode('GRID')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${desktopViewMode === 'GRID'
                        ? 'bg-card text-foreground shadow-xs border border-border/70'
                        : 'text-text-muted hover:text-foreground border border-transparent'
                        }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Slots Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDesktopViewMode('TIMELINE')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${desktopViewMode === 'TIMELINE'
                        ? 'bg-card text-foreground shadow-xs border border-border/70'
                        : 'text-text-muted hover:text-foreground border border-transparent'
                        }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Matrix</span>
                    </button>
                  </div>

                  <div className="hidden 2xl:flex items-center gap-3 pl-2.5 border-l border-border/70 text-xs font-medium text-text-muted">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>Available</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-primary" />
                      <span>Booked</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-purple-500" />
                      <span>Series</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-error" />
                      <span>Hold</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Main Scheduler View */}
            {desktopViewMode === 'GRID' ? (
              /* ──────── SLEEK COURT SLOT BOARD (Default) ──────── */
              <div className="space-y-4">
                {filteredFacilities.map((fac) => {
                  const visibleSlots = fac.slots.filter((slot) => {
                    const hourNum = parseInt(slot.startTime.slice(0, 2), 10);
                    if (desktopTimeFilter === 'MORNING' && hourNum >= 12) return false;
                    if (desktopTimeFilter === 'AFTERNOON' && (hourNum < 12 || hourNum >= 17)) return false;
                    if (desktopTimeFilter === 'EVENING' && hourNum < 17) return false;
                    return true;
                  });
                  const freeCount = visibleSlots.filter((s) => s.status === 'AVAILABLE').length;
                  const bookedCount = visibleSlots.filter((s) => s.status === 'BOOKED' || s.status === 'RESERVED').length;
                  const occupancy = visibleSlots.length > 0 ? Math.round((bookedCount / visibleSlots.length) * 100) : 0;

                  return (
                    <div
                      key={fac.facilityId}
                      className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden"
                    >
                      {/* Court Header Bar */}
                      <div className="px-5 py-3.5 border-b border-border/60 bg-surface/40 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <h3 className="text-base font-extrabold text-foreground tracking-tight truncate">
                            {fac.facilityName}
                          </h3>
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-primary border border-primary/20 shrink-0"
                            style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                          >
                            {fac.slotDurationMinutes}m slots
                          </span>
                          <span className="text-xs font-medium text-text-muted">
                            {freeCount} available · {bookedCount} booked
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-[11px] font-bold text-text-muted tabular-nums">{occupancy}% booked</span>
                          <div className="w-24 h-1.5 rounded-full bg-card border border-border/60 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-300"
                              style={{ width: `${occupancy}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Responsive Slot Tiles Grid */}
                      <div className="p-4">
                        {visibleSlots.length === 0 ? (
                          <div className="py-8 text-center text-xs text-text-muted">
                            No slots in this time period.
                          </div>
                        ) : (
                          <div
                            className={`grid gap-2.5 ${
                              desktopDensity === 'COMPACT'
                                ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
                                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
                            }`}
                          >
                            {visibleSlots.map((slot, sIdx) => {
                              const startStr = slot.startTime.slice(0, 5);
                              const endStr = slot.endTime.slice(0, 5);
                              const hourNum = parseInt(startStr.slice(0, 2), 10);
                              const isPeakHour = hourNum >= 18 && hourNum <= 22;
                              const isNowHour = isCurrentDate && hourNum === currentHour;

                              const isAvail = slot.status === 'AVAILABLE';
                              const isBooked = slot.status === 'BOOKED';
                              const isHeld = slot.status === 'HELD';
                              const isBlocked = slot.status === 'BLOCKED';
                              const isMaint = slot.status === 'MAINTENANCE';
                              const isReserved = slot.status === 'RESERVED';
                              const matchesSearch = isSlotSearchMatch(slot);
                              const isDimmed = desktopSearchQuery.trim() !== '' && !matchesSearch;

                              return (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => handleSlotClick(fac, slot)}
                                  className={`rounded-xl border text-left transition-all active:scale-[0.98] cursor-pointer group/slot flex flex-col justify-between gap-2 ${
                                    desktopDensity === 'COMPACT' ? 'p-2.5' : 'p-3.5'
                                  } ${
                                    isDimmed ? 'opacity-25 hover:opacity-100' : 'opacity-100'
                                  } ${
                                    isAvail
                                      ? 'bg-surface/60 border-border/80 hover:border-primary/60 hover:bg-card hover:shadow-xs'
                                      : isBooked
                                      ? 'bg-primary/[0.08] border-primary/35 hover:border-primary'
                                      : isReserved
                                      ? 'bg-purple-500/[0.08] border-purple-500/30 hover:border-purple-500/60'
                                      : isBlocked
                                      ? 'bg-error/[0.07] border-error/30 hover:border-error/60'
                                      : 'bg-warning/[0.08] border-warning/30 hover:border-warning/60'
                                  } ${
                                    isNowHour ? 'ring-1 ring-primary/50' : ''
                                  } ${
                                    desktopSearchQuery.trim() !== '' && matchesSearch ? 'ring-2 ring-primary' : ''
                                  }`}
                                >
                                  {/* Row 1: Time Range & Status Indicator */}
                                  <div className="flex items-center justify-between gap-1.5 w-full">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${
                                          isAvail
                                            ? 'bg-emerald-500'
                                            : isBooked
                                            ? 'bg-primary'
                                            : isReserved
                                            ? 'bg-purple-500'
                                            : isBlocked
                                            ? 'bg-error'
                                            : 'bg-warning'
                                        }`}
                                      />
                                      <span className="text-xs font-bold tabular-nums text-foreground truncate">
                                        {startStr} – {endStr}
                                      </span>
                                    </div>

                                    {isPeakHour && isAvail ? (
                                      <Flame className="w-3 h-3 text-warning shrink-0" />
                                    ) : isBooked ? (
                                      <span className="text-[10px] font-bold text-primary px-1.5 py-0.5 rounded bg-primary/15 shrink-0">
                                        Booked
                                      </span>
                                    ) : isReserved ? (
                                      <span className="text-[10px] font-bold text-purple-600 dark:text-purple-300 px-1.5 py-0.5 rounded bg-purple-500/15 shrink-0">
                                        Series
                                      </span>
                                    ) : isHeld ? (
                                      <span className="text-[10px] font-bold text-warning px-1.5 py-0.5 rounded bg-warning/15 shrink-0">
                                        Held
                                      </span>
                                    ) : isBlocked || isMaint ? (
                                      <Lock className="w-3 h-3 text-error shrink-0" />
                                    ) : null}
                                  </div>

                                  {/* Row 2: Price / Player + Action */}
                                  <div className="flex items-center justify-between gap-2 w-full">
                                    {isAvail ? (
                                      <>
                                        <div className="flex items-baseline gap-1.5 min-w-0">
                                          <span className="text-sm font-extrabold tabular-nums text-foreground">
                                            ₹{slot.price}
                                          </span>
                                          <span className="text-[10px] font-medium text-text-muted capitalize truncate">
                                            {(slot.pricingType || 'Standard').toLowerCase()}
                                          </span>
                                        </div>
                                        <span className="text-[11px] font-bold text-primary opacity-0 group-hover/slot:opacity-100 transition-opacity shrink-0">
                                          + Book
                                        </span>
                                      </>
                                    ) : isBooked ? (
                                      <div className="flex items-center justify-between gap-1.5 w-full min-w-0">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <div className="w-5 h-5 rounded-md bg-primary text-primary-foreground font-bold text-[10px] flex items-center justify-center shrink-0">
                                            {getPlayerInitials(slot.customerName)}
                                          </div>
                                          <span className="text-xs font-semibold text-foreground truncate">
                                            {slot.customerName || 'Confirmed'}
                                          </span>
                                        </div>
                                        {slot.bookingNumber && (
                                          <span className="font-mono text-[10px] text-text-muted shrink-0">
                                            #{slot.bookingNumber.slice(-4)}
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-xs font-medium text-text-muted truncate">
                                        {slot.reason || (isMaint ? 'Maintenance' : isReserved ? 'Recurring Series' : 'Admin Hold')}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* ──────── COMPACT MULTI-COURT MATRIX TABLE ──────── */
              <div className="bg-card rounded-2xl border border-border/80 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-border/80 bg-surface sticky top-0 z-20">
                        <th className="px-4 py-3 text-xs font-bold text-text-muted w-44 shrink-0 border-r border-border/70 bg-surface">
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-primary" />
                            <span>Time Slot</span>
                          </div>
                        </th>

                        {filteredFacilities.map((fac) => {
                          const freeCount = fac.slots.filter((s) => s.status === 'AVAILABLE').length;
                          const bookedCount = fac.slots.filter((s) => s.status === 'BOOKED' || s.status === 'RESERVED').length;
                          const occupancy = fac.slots.length > 0 ? Math.round((bookedCount / fac.slots.length) * 100) : 0;

                          return (
                            <th
                              key={fac.facilityId}
                              className="px-4 py-3 text-xs font-bold text-foreground min-w-[220px] border-r border-border/70 last:border-r-0"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div>
                                  <div className="text-sm font-extrabold text-foreground">{fac.facilityName}</div>
                                  <div className="text-[11px] text-text-muted font-medium">
                                    {freeCount} free · {occupancy}% booked
                                  </div>
                                </div>
                                <span
                                  className="text-[10.5px] font-bold px-2 py-0.5 rounded-full text-primary border border-primary/20 shrink-0"
                                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                                >
                                  {fac.slotDurationMinutes}m
                                </span>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>

                    <tbody>
                      {desktopFilteredTimeSlots.map((timeWindow) => {
                        const [startTimeStr] = timeWindow.split(' - ');
                        const hourNum = parseInt(startTimeStr.split(':')[0], 10);
                        const isPeakHour = hourNum >= 18 && hourNum <= 22;
                        const isNowHour = isCurrentDate && hourNum === currentHour;

                        return (
                          <tr
                            key={timeWindow}
                            className={`border-b border-border/60 transition-colors ${
                              isNowHour ? 'bg-primary/[0.04]' : 'hover:bg-surface/40'
                            }`}
                          >
                            <td className="px-4 py-2.5 text-xs font-bold text-foreground shrink-0 border-r border-border/70 bg-surface/40 relative">
                              {isNowHour && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs">{timeWindow}</span>
                                {isPeakHour && <Flame className="w-3 h-3 text-warning shrink-0" />}
                              </div>
                            </td>

                            {filteredFacilities.map((fac) => {
                              const slot = fac.slots.find((s) => s.startTime.slice(0, 5) === startTimeStr);
                              if (!slot) {
                                return (
                                  <td
                                    key={fac.facilityId}
                                    className="px-3 py-2 border-r border-border/60 last:border-r-0 text-center text-xs text-text-muted/40"
                                  >
                                    —
                                  </td>
                                );
                              }

                              const isAvail = slot.status === 'AVAILABLE';
                              const isBooked = slot.status === 'BOOKED';
                              const isReserved = slot.status === 'RESERVED';
                              const isBlocked = slot.status === 'BLOCKED';
                              const matchesSearch = isSlotSearchMatch(slot);
                              const isDimmed = desktopSearchQuery.trim() !== '' && !matchesSearch;

                              return (
                                <td
                                  key={fac.facilityId}
                                  className={`px-2.5 py-1.5 border-r border-border/60 last:border-r-0 transition-opacity ${
                                    isDimmed ? 'opacity-25 hover:opacity-100' : 'opacity-100'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleSlotClick(fac, slot)}
                                    className={`w-full rounded-xl border px-3 py-2 text-left transition-all flex items-center justify-between gap-2 cursor-pointer group/slot ${
                                      isAvail
                                        ? 'bg-surface/60 border-border/70 hover:border-primary/50 hover:bg-card'
                                        : isBooked
                                        ? 'bg-primary/[0.08] border-primary/35 hover:border-primary'
                                        : isReserved
                                        ? 'bg-purple-500/[0.08] border-purple-500/30'
                                        : isBlocked
                                        ? 'bg-error/[0.07] border-error/30'
                                        : 'bg-warning/[0.08] border-warning/30'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${
                                          isAvail
                                            ? 'bg-emerald-500'
                                            : isBooked
                                            ? 'bg-primary'
                                            : isReserved
                                            ? 'bg-purple-500'
                                            : isBlocked
                                            ? 'bg-error'
                                            : 'bg-warning'
                                        }`}
                                      />
                                      {isAvail ? (
                                        <span className="text-xs font-extrabold tabular-nums text-foreground">
                                          ₹{slot.price}
                                          <span className="ml-1.5 font-medium text-text-muted capitalize">
                                            {(slot.pricingType || 'Standard').toLowerCase()}
                                          </span>
                                        </span>
                                      ) : isBooked ? (
                                        <span className="text-xs font-bold text-foreground truncate">
                                          {slot.customerName || 'Confirmed Player'}
                                        </span>
                                      ) : (
                                        <span className="text-xs font-semibold text-text-muted truncate">
                                          {slot.reason || slot.status}
                                        </span>
                                      )}
                                    </div>

                                    {isAvail ? (
                                      <span className="text-[11px] font-bold text-primary opacity-0 group-hover/slot:opacity-100 transition-opacity shrink-0">
                                        + Book
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold text-text-muted uppercase shrink-0">
                                        {slot.bookingNumber ? `#${slot.bookingNumber.slice(-4)}` : slot.status}
                                      </span>
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* ═════════════════════════════════════════════════════════
              B. MOBILE VIEW: CLEAN SLOTS STREAM (< md)
          ══════════════════════════════════════════════════════════ */}
          <div className="block md:hidden px-3.5 space-y-3.5">
            {filteredFacilities.map((fac) => {
              const slotsToRender = fac.slots.filter((s) => {
                if (timeFilter === 'ALL') return true;
                const h = parseInt(s.startTime.split(':')[0], 10);
                if (timeFilter === 'MORNING') return h < 12;
                if (timeFilter === 'AFTERNOON') return h >= 12 && h < 17;
                if (timeFilter === 'EVENING') return h >= 17;
                return true;
              });

              const availableSlotsCount = slotsToRender.filter((s) => s.status === 'AVAILABLE').length;
              const primarySport = fac.slots[0]?.sportName;

              return (
                <div
                  key={fac.facilityId}
                  className="rounded-[22px] border border-border/80 bg-card shadow-sm overflow-hidden"
                >
                  {/* Court Subhead */}
                  <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-border/70 bg-surface/40">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 text-sm flex items-center justify-center shrink-0">
                        {getSportEmoji(primarySport, fac.facilityName)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[13px] font-black text-foreground truncate leading-tight">
                          {fac.facilityName}
                        </h3>
                        <p className="text-[10.5px] text-foreground/55 font-semibold mt-0.5">
                          {availableSlotsCount} of {slotsToRender.length} slots open
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-card border border-border/80 text-[10px] font-mono font-bold text-foreground/70 shrink-0">
                      {fac.slotDurationMinutes} min
                    </span>
                  </div>

                  {/* 3-Column Clean Time-Slot Grid */}
                  {slotsToRender.length === 0 ? (
                    <div className="py-8 px-4 text-center text-xs text-foreground/50 font-semibold">
                      No slots in this time period
                    </div>
                  ) : (
                    <div className="p-3.5 grid grid-cols-3 gap-2">
                      {slotsToRender.map((slot, sIdx) => {
                        const isAvail = slot.status === 'AVAILABLE';
                        const isBooked = slot.status === 'BOOKED';
                        const isReserved = slot.status === 'RESERVED';

                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => handleSlotClick(fac, slot)}
                            className={`py-2.5 px-2 rounded-xl border text-center transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${isAvail
                              ? 'bg-card border-emerald-500/35 hover:border-emerald-500 hover:bg-emerald-500/[0.06] shadow-2xs'
                              : isBooked
                                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                : isReserved
                                  ? 'bg-purple-500/12 border-purple-500/35 text-purple-700 dark:text-purple-300'
                                  : 'bg-surface border-border/70 text-foreground/40 opacity-70'
                              }`}
                          >
                            <span
                              className={`text-[12px] font-black leading-tight tabular-nums whitespace-nowrap ${isBooked ? 'text-primary-foreground' : isAvail ? 'text-foreground' : ''
                                }`}
                            >
                              {formatCalTime12H(slot.startTime)}
                            </span>

                            {isAvail ? (
                              <span className="text-[10px] font-bold font-mono text-emerald-600 dark:text-emerald-400 leading-tight">
                                ₹{slot.price}
                              </span>
                            ) : isBooked ? (
                              <span className="text-[9.5px] font-bold text-primary-foreground/90 truncate max-w-full leading-tight">
                                {slot.customerName?.split(' ')[0] || 'Booked'}
                              </span>
                            ) : isReserved ? (
                              <span className="text-[9.5px] font-bold truncate max-w-full leading-tight">
                                Series
                              </span>
                            ) : (
                              <span className="text-[9.5px] font-bold inline-flex items-center gap-0.5 leading-tight">
                                <Lock className="w-2.5 h-2.5" /> Hold
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. NATIVE MOBILE BOTTOM-SHEET / DESKTOP MODAL (WALK-IN / BLOCK)
      ────────────────────────────────────────────────────────────── */}
      {activeSlotModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-card border w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 relative animate-in slide-in-from-bottom-6 sm:zoom-in-95 max-h-[92vh] overflow-y-auto" style={{ borderColor: 'var(--athlon-border)' }}>
            {/* Sheet Drag Handle for Mobile */}
            <div className="w-12 h-1.5 bg-foreground/20 rounded-full mx-auto sm:hidden -mt-1 mb-2" />

            <div className="flex items-center justify-between border-b pb-3.5" style={{ borderColor: 'var(--athlon-border)' }}>
              <div>
                <h3 className="text-base sm:text-lg font-black text-foreground">
                  {modalTab === 'BOOK' ? 'Walk-in Player Booking' : 'Block Time Slot'}
                </h3>
                <p className="text-[11px] sm:text-xs text-foreground/60 font-medium">
                  {activeSlotModal.facility.facilityName} • {formattedDateTitle} ({activeSlotModal.slot.startTime.slice(0, 5)} - {activeSlotModal.slot.endTime.slice(0, 5)})
                </p>
              </div>
              <button
                onClick={() => setActiveSlotModal(null)}
                className="p-1.5 rounded-xl hover:bg-white/5 text-muted-foreground hover:text-foreground"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="flex rounded-2xl bg-background p-1 border" style={{ borderColor: 'var(--athlon-border)' }}>
              <button
                type="button"
                onClick={() => setModalTab('BOOK')}
                className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${modalTab === 'BOOK' ? 'bg-primary text-black shadow-md' : 'text-foreground/60 hover:text-foreground'
                  }`}
              >
                ⚡ Instant Walk-In
              </button>
              <button
                type="button"
                onClick={() => setModalTab('BLOCK')}
                className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${modalTab === 'BLOCK' ? 'bg-primary text-black shadow-md' : 'text-foreground/60 hover:text-foreground'
                  }`}
              >
                🔒 Admin Block
              </button>
            </div>

            {walkinError && (
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{walkinError}</span>
              </div>
            )}

            {modalTab === 'BOOK' ? (
              <form onSubmit={handleWalkinSubmit} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Player / Guest Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border text-sm font-bold text-foreground outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Phone Number</label>
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={walkinPhone}
                      onChange={(e) => setWalkinPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border text-sm font-medium text-foreground outline-none focus:border-primary"
                      style={{ borderColor: 'var(--athlon-border)' }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Sport</label>
                    <input
                      type="text"
                      placeholder="e.g. Badminton"
                      value={walkinSport}
                      onChange={(e) => setWalkinSport(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border text-sm font-medium text-foreground outline-none focus:border-primary"
                      style={{ borderColor: 'var(--athlon-border)' }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Payment Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['UPI', 'CASH', 'CARD'] as const).map((method) => (
                      <button
                        type="button"
                        key={method}
                        onClick={() => setWalkinPaymentMethod(method)}
                        className={`py-2 rounded-xl text-xs font-black border transition-all ${walkinPaymentMethod === method
                          ? 'border-primary bg-primary/10 text-primary shadow-sm'
                          : 'border-border bg-background text-foreground/60 hover:text-foreground'
                          }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Pill */}
                <div className="p-3.5 rounded-2xl bg-surface border flex items-center justify-between" style={{ borderColor: 'var(--athlon-border)' }}>
                  <div>
                    <span className="text-xs font-bold text-foreground/60">Total Collection</span>
                    <div className="text-[10px] text-emerald-400 font-bold">Standard dynamic rate</div>
                  </div>
                  <span className="text-xl sm:text-2xl font-black text-primary">₹{activeSlotModal.slot.price}</span>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveSlotModal(null)}
                    className="flex-1 py-3 rounded-xl border font-bold text-xs text-foreground hover:bg-white/5"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingWalkin}
                    className="flex-1 py-3 rounded-xl bg-primary text-black font-black text-xs hover:brightness-110 disabled:opacity-50 shadow-lg shadow-primary/20"
                  >
                    {isSubmittingWalkin ? 'Confirming...' : 'Confirm & Collect'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleBlockSubmit} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Block / Hold Reason</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Court Maintenance / Private Club Event"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border text-sm font-medium text-foreground outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveSlotModal(null)}
                    className="flex-1 py-3 rounded-xl border font-bold text-xs text-foreground hover:bg-white/5"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isBlocking}
                    className="flex-1 py-3 rounded-xl bg-red-500 text-white font-black text-xs hover:bg-red-600 disabled:opacity-50 shadow-lg shadow-red-500/20"
                  >
                    {isBlocking ? 'Blocking...' : 'Block Slot'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          5. BOOKING DETAILS & CHECK-IN BOTTOM-SHEET / MODAL
      ────────────────────────────────────────────────────────────── */}
      {bookingDetailsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-card border w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 animate-in slide-in-from-bottom-6 sm:zoom-in-95 max-h-[92vh] overflow-y-auto" style={{ borderColor: 'var(--athlon-border)' }}>
            <div className="w-12 h-1.5 bg-foreground/20 rounded-full mx-auto sm:hidden -mt-1 mb-2" />

            <div className="flex items-center justify-between border-b pb-3.5" style={{ borderColor: 'var(--athlon-border)' }}>
              <div>
                <span className="text-[10px] font-mono font-black text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20">
                  #{bookingDetailsModal.bookingNumber}
                </span>
                <h3 className="text-lg sm:text-xl font-black text-foreground mt-1">
                  {bookingDetailsModal.guestName}
                </h3>
              </div>
              <button
                onClick={() => setBookingDetailsModal(null)}
                className="p-1.5 rounded-xl hover:bg-white/5 text-muted-foreground hover:text-foreground"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-surface border space-y-0.5" style={{ borderColor: 'var(--athlon-border)' }}>
                <span className="text-foreground/50 font-bold text-[10px]">Facility & Sport</span>
                <div className="font-black text-foreground">
                  {bookingDetailsModal.facilityName} ({bookingDetailsModal.sportName || 'Sport'})
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-surface border space-y-0.5" style={{ borderColor: 'var(--athlon-border)' }}>
                <span className="text-foreground/50 font-bold text-[10px]">Time Window</span>
                <div className="font-black text-foreground">
                  {bookingDetailsModal.startTime.slice(0, 5)} - {bookingDetailsModal.endTime.slice(0, 5)}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-surface border space-y-0.5" style={{ borderColor: 'var(--athlon-border)' }}>
                <span className="text-foreground/50 font-bold text-[10px]">Payment</span>
                <div className="font-black text-emerald-400">
                  {bookingDetailsModal.paymentStatus} (₹{bookingDetailsModal.totalAmount})
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-surface border space-y-0.5" style={{ borderColor: 'var(--athlon-border)' }}>
                <span className="text-foreground/50 font-bold text-[10px]">Status</span>
                <div className="font-black text-primary">
                  {bookingDetailsModal.bookingStatus}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-1 flex flex-col sm:flex-row items-center gap-2.5">
              {bookingDetailsModal.bookingStatus === 'CONFIRMED' && (
                <button
                  onClick={() => handleStatusChange('CHECKED_IN')}
                  className="w-full sm:flex-1 py-3 rounded-xl bg-primary text-black font-black text-xs hover:brightness-110 shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Check-In Player</span>
                </button>
              )}
              {bookingDetailsModal.bookingStatus === 'CHECKED_IN' && (
                <button
                  onClick={() => handleStatusChange('COMPLETED')}
                  className="w-full sm:flex-1 py-3 rounded-xl bg-emerald-500 text-black font-black text-xs hover:brightness-110 shadow-lg shadow-emerald-500/20"
                >
                  Mark Session Completed
                </button>
              )}
              {bookingDetailsModal.bookingStatus !== 'CANCELLED' && (
                <button
                  onClick={() => handleStatusChange('CANCELLED')}
                  className="w-full sm:flex-1 py-3 rounded-xl border border-red-500/40 text-red-400 font-black text-xs hover:bg-red-500/10"
                >
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

