'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ClipboardList,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Phone,
  User,
  Plus,
  ChevronRight,
  Eye,
  Calendar,
  AlertCircle,
  CreditCard,
  Building2,
  Layers,
  History,
  UserCheck,
  RefreshCw,
  TrendingUp,
  Activity,
  CalendarDays,
  SlidersHorizontal,
  Download,
  ExternalLink,
  Lock,
  Check,
  Zap,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import {
  venueApi,
  facilityApi,
  bookingApi,
  VenueDto,
  FacilityDto,
  BookingDto,
  BookingStatus,
  PaymentStatus,
  SlotDto
} from '@/lib/api/venue';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';

export default function VenueBookingsPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = params?.orgId as string;

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [facilities, setFacilities] = useState<FacilityDto[]>([]);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Desktop filter & control states
  const [desktopFacilityFilter, setDesktopFacilityFilter] = useState<number | 'ALL'>('ALL');
  const [desktopPaymentFilter, setDesktopPaymentFilter] = useState<'ALL' | 'PAID' | 'DUE'>('ALL');
  const [desktopDateFilter, setDesktopDateFilter] = useState<'ALL' | 'TODAY' | 'UPCOMING' | 'PAST'>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  // Selected Booking Drawer
  const [selectedBooking, setSelectedBooking] = useState<BookingDto | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // New Walk-in Modal
  const [isWalkinModalOpen, setIsWalkinModalOpen] = useState(false);
  const [selectedFacilityId, setSelectedFacilityId] = useState<number>(0);
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [availableSlots, setAvailableSlots] = useState<SlotDto[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotKeys, setSelectedSlotKeys] = useState<string[]>([]);
  const [guestName, setGuestName] = useState('');
  const [guestCountryCode, setGuestCountryCode] = useState('+91');
  const [guestPhone, setGuestPhone] = useState('');
  const [sportName, setSportName] = useState('Badminton');
  const [basePrice, setBasePrice] = useState(0);
  const [bookingMode, setBookingMode] = useState<'WALK_IN' | 'PHONE'>('WALK_IN');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');
  const [submittingWalkin, setSubmittingWalkin] = useState(false);
  const [walkinError, setWalkinError] = useState<string | null>(null);

  // Payment Recording Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');
  const [payTxnRef, setPayTxnRef] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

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
              setSelectedFacilityId(facRes.data[0].facilityId);
            }
          }
          await loadBookings(v.venueId);
        }
      } catch (err) {
        console.error('Failed to load bookings:', err);
      } finally {
        setLoading(false);
      }
    }
    if (orgId) {
      loadData();
    }
  }, [orgId]);

  const loadBookings = async (venueId: number) => {
    const res = await bookingApi.getBookingsByVenue(venueId);
    if (res.success && res.data) {
      setBookings(res.data);
    }
  };

  useEffect(() => {
    if (!isWalkinModalOpen || !selectedFacilityId || !bookingDate) return;
    let cancelled = false;

    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setSelectedSlotKeys([]);
        setBasePrice(0);
        setWalkinError(null);

        const fac = facilities.find((f) => f.facilityId === selectedFacilityId);
        const primarySport = fac?.sports?.find((s) => s.isPrimary)?.sportName || fac?.sports?.[0]?.sportName;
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
  }, [isWalkinModalOpen, selectedFacilityId, bookingDate, facilities]);

  const getSlotKey = (slot: SlotDto) => `${slot.startTime}-${slot.endTime}`;

  const selectedSlots = useMemo(() => {
    const keySet = new Set(selectedSlotKeys);
    return availableSlots
      .filter((s) => keySet.has(getSlotKey(s)))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [availableSlots, selectedSlotKeys]);

  const toggleWalkinSlot = (slot: SlotDto) => {
    if (!slot.isAvailable && slot.status !== 'AVAILABLE') return;
    const key = getSlotKey(slot);
    setWalkinError(null);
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

  const ensureSeconds = (t: string) => (t.length === 5 ? `${t}:00` : t);

  const handleStatusUpdate = async (status: BookingStatus) => {
    if (!selectedBooking || !venue) return;
    try {
      const res = await bookingApi.updateBookingStatus(selectedBooking.bookingUuid, status);
      if (res.success) {
        setSelectedBooking(res.data);
        await loadBookings(venue.venueId);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleCancelBooking = async () => {
    if (!selectedBooking || !venue) return;
    const reason = prompt('Please enter cancellation reason:', 'Customer requested cancellation');
    if (reason === null) return;

    try {
      const res = await bookingApi.cancelBooking(selectedBooking.bookingUuid, reason);
      if (res.success) {
        setSelectedBooking(res.data);
        await loadBookings(venue.venueId);
      }
    } catch (err) {
      console.error('Failed to cancel:', err);
    }
  };

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking || !venue) return;

    try {
      setSavingPayment(true);
      const res = await bookingApi.recordPayment(selectedBooking.bookingUuid, {
        amount: Number(paymentAmount),
        paymentMethod: payMethod,
        transactionReference: payTxnRef.trim(),
        notes: `Manual settlement (${payMethod})`,
      });

      if (res.success) {
        setSelectedBooking(res.data);
        setIsPaymentModalOpen(false);
        await loadBookings(venue.venueId);
      }
    } catch (err) {
      console.error('Failed to record payment:', err);
    } finally {
      setSavingPayment(false);
    }
  };

  const handleCreateWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venue || !selectedFacilityId) return;

    if (selectedSlots.length === 0) {
      setWalkinError('Please select at least one available slot.');
      return;
    }

    try {
      setSubmittingWalkin(true);
      setWalkinError(null);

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

        const rawPhone = guestPhone.trim();
        const formattedPhone = rawPhone
          ? rawPhone.startsWith('+')
            ? rawPhone
            : `${guestCountryCode.trim() || '+91'}${rawPhone}`
          : '';

        const isWalkIn = bookingMode === 'WALK_IN';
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

      setIsWalkinModalOpen(false);
      setSelectedSlotKeys([]);
      setGuestName('');
      setGuestPhone('');
      await loadBookings(venue.venueId);
    } catch (err: any) {
      console.error('Failed walkin booking:', err);
      setWalkinError(err?.message || 'Failed to create booking');
    } finally {
      setSubmittingWalkin(false);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === 'ALL' || b.bookingStatus === statusFilter;
    const matchesSearch =
      searchTerm === '' ||
      b.bookingNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.guestName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.guestPhone?.includes(searchTerm) ||
      b.facilityName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const handleRefresh = async () => {
    if (!venue) return;
    try {
      setRefreshing(true);
      await loadBookings(venue.venueId);
    } finally {
      setRefreshing(false);
    }
  };

  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let paidRevenue = 0;
    let pendingRevenue = 0;
    let confirmedCount = 0;
    let checkedInCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;

    bookings.forEach((b) => {
      const amt = Number(b.totalAmount) || 0;
      totalRevenue += amt;
      if (b.paymentStatus === 'PAID') {
        paidRevenue += amt;
      } else {
        pendingRevenue += amt;
      }

      if (b.bookingStatus === 'CONFIRMED') confirmedCount++;
      else if (b.bookingStatus === 'CHECKED_IN') checkedInCount++;
      else if (b.bookingStatus === 'COMPLETED') completedCount++;
      else if (b.bookingStatus === 'CANCELLED') cancelledCount++;
    });

    const activeCount = confirmedCount + checkedInCount;
    const checkInRate =
      bookings.length > 0
        ? Math.round(((checkedInCount + completedCount) / (bookings.length - cancelledCount || 1)) * 100)
        : 0;

    return {
      totalBookings: bookings.length,
      totalRevenue,
      paidRevenue,
      pendingRevenue,
      confirmedCount,
      checkedInCount,
      completedCount,
      cancelledCount,
      activeCount,
      checkInRate: Math.min(100, Math.max(0, checkInRate)),
    };
  }, [bookings]);

  const desktopFilteredBookings = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];

    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.bookingStatus !== statusFilter) {
        return false;
      }
      if (desktopFacilityFilter !== 'ALL' && b.facilityId !== desktopFacilityFilter) {
        return false;
      }
      if (desktopPaymentFilter === 'PAID' && b.paymentStatus !== 'PAID') {
        return false;
      }
      if (desktopPaymentFilter === 'DUE' && b.paymentStatus === 'PAID') {
        return false;
      }
      if (desktopDateFilter === 'TODAY' && b.bookingDate !== todayStr) {
        return false;
      }
      if (desktopDateFilter === 'UPCOMING' && b.bookingDate < todayStr) {
        return false;
      }
      if (desktopDateFilter === 'PAST' && b.bookingDate >= todayStr) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matches =
          b.bookingNumber?.toLowerCase().includes(q) ||
          b.guestName?.toLowerCase().includes(q) ||
          b.guestPhone?.includes(q) ||
          b.facilityName?.toLowerCase().includes(q) ||
          b.sportName?.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [bookings, statusFilter, desktopFacilityFilter, desktopPaymentFilter, desktopDateFilter, searchTerm]);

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

  const handleStatusUpdateQuick = async (booking: BookingDto, status: BookingStatus) => {
    if (!venue) return;
    try {
      const res = await bookingApi.updateBookingStatus(booking.bookingUuid, status);
      if (res.success) {
        await loadBookings(venue.venueId);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const formatBookingTime12H = (timeStr?: string) => {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    let h = parseInt(hStr, 10);
    const m = mStr || '00';
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  };

  const formatBookingDateShort = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="px-3.5 sm:px-6 md:p-8 pt-3 md:pt-8 max-w-7xl mx-auto space-y-6">
      {/* ═════════════════════════════════════════════════════════
          MOBILE VIEW: TOUCH-FRIENDLY RESERVATIONS (< md)
      ══════════════════════════════════════════════════════════ */}
      <div className="block md:hidden space-y-3.5 pb-28">
        {/* Unified Hero + 3-Column Inline Telemetry Card */}
        <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[16px] font-black tracking-tight text-foreground leading-tight whitespace-nowrap">
                  Bookings
                </h1>
                <p className="text-[11px] font-semibold text-foreground/55 truncate mt-0.5">
                  Check-ins, walk-ins &amp; settlements
                </p>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label="Refresh bookings"
              className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-primary active:scale-95 transition-all shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>

          {/* 3-Column Inline Telemetry Strip */}
          <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-foreground leading-none tabular-nums">
                {metrics.totalBookings}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Bookings
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-emerald-600 dark:text-emerald-400 leading-none tabular-nums truncate">
                ₹{metrics.paidRevenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Collected
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-amber-600 dark:text-amber-400 leading-none tabular-nums truncate">
                ₹{metrics.pendingRevenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Pending
              </div>
            </div>
          </div>
        </div>

        {/* Inline Search & Status Pills */}
        <div className="space-y-2.5">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" />
            <input
              type="text"
              placeholder="Search booking #, player, phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-card border border-border/80 text-xs font-semibold text-foreground placeholder:text-foreground/40 outline-none focus:border-primary/60 shadow-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            {([
              { id: 'ALL' as const, label: 'All', count: metrics.totalBookings },
              { id: 'CONFIRMED' as const, label: 'Confirmed', count: metrics.confirmedCount },
              { id: 'CHECKED_IN' as const, label: 'Checked In', count: metrics.checkedInCount },
              { id: 'COMPLETED' as const, label: 'Completed', count: metrics.completedCount },
              { id: 'CANCELLED' as const, label: 'Cancelled', count: metrics.cancelledCount },
            ]).map((st) => {
              const isActive = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${isActive
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'border-border/80 bg-card text-foreground/65 hover:text-foreground'
                    }`}
                >
                  <span>{st.label}</span>
                  <span
                    className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${isActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-foreground/10 text-foreground/60'
                      }`}
                  >
                    {st.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stylish Mobile Reservation Cards */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 rounded-[20px] bg-card border border-border/80" />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-10 text-center rounded-[22px] bg-card border border-border/80 space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
              <ClipboardList className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black text-foreground">No Reservations Found</h3>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              {searchTerm || statusFilter !== 'ALL'
                ? 'Try adjusting your search or status filter.'
                : 'No court reservations logged yet. Add a walk-in booking to get started.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((b) => {
              let statusBadge = 'bg-primary/10 text-primary border-primary/25';
              let statusLabel = b.bookingStatus.replace('_', ' ');
              if (b.bookingStatus === 'CHECKED_IN') {
                statusBadge = 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25';
                statusLabel = 'Checked In';
              } else if (b.bookingStatus === 'COMPLETED') {
                statusBadge = 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
                statusLabel = 'Completed';
              } else if (b.bookingStatus === 'CANCELLED') {
                statusBadge = 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25';
                statusLabel = 'Cancelled';
              } else if (b.bookingStatus === 'CONFIRMED') {
                statusLabel = 'Confirmed';
              }

              const initials = (b.guestName || 'P')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              const isPaid = b.paymentStatus === 'PAID';

              return (
                <div
                  key={b.bookingId}
                  onClick={() => setSelectedBooking(b)}
                  className="rounded-[20px] bg-card border border-border/80 hover:border-primary/40 shadow-sm overflow-hidden transition-all active:scale-[0.99] cursor-pointer"
                >
                  <div className="p-4 space-y-3">
                    {/* Top Row: Player Avatar + Name/Phone + Status Pill */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/12 border border-primary/25 text-primary font-black text-xs flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-foreground truncate leading-tight">
                            {b.guestName || 'Walk-In Player'}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-semibold text-muted-foreground">
                            {b.guestPhone && (
                              <span className="inline-flex items-center gap-1 font-mono">
                                <Phone className="w-3 h-3 text-primary" />
                                {b.guestPhone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider ${statusBadge}`}>
                          {statusLabel}
                        </span>
                        <span className="text-[9.5px] font-mono font-bold text-muted-foreground">
                          #{b.bookingNumber}
                        </span>
                      </div>
                    </div>

                    {/* Court & Schedule Strip */}
                    <div className="grid grid-cols-2 gap-2 px-3 py-2 rounded-xl bg-surface/75 border border-border/60">
                      <div className="min-w-0 space-y-0.5">
                        <span className="text-[8.5px] font-black uppercase tracking-wider text-muted-foreground block">
                          Court &amp; Sport
                        </span>
                        <div className="text-[11.5px] font-bold text-foreground flex items-center gap-1 truncate">
                          <Building2 className="w-3 h-3 text-primary shrink-0" />
                          <span className="truncate">{b.facilityName}</span>
                          {b.sportName && (
                            <span className="text-[10px] font-semibold text-muted-foreground truncate">
                              · {b.sportName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 space-y-0.5 text-right">
                        <span className="text-[8.5px] font-black uppercase tracking-wider text-muted-foreground block">
                          {formatBookingDateShort(b.bookingDate)}
                        </span>
                        <div className="text-[11px] font-mono font-bold text-foreground flex items-center justify-end gap-1">
                          <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="whitespace-nowrap">
                            {formatBookingTime12H(b.startTime)} – {formatBookingTime12H(b.endTime)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tinted Footer Band: Amount + Quick Actions */}
                  <div className="px-4 py-2.5 bg-surface/60 border-t border-border/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black font-mono text-foreground">
                        ₹{b.totalAmount}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${isPaid
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                          : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25'
                          }`}
                      >
                        {b.paymentStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {b.bookingStatus === 'CONFIRMED' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdateQuick(b, 'CHECKED_IN')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-black text-[10.5px] active:scale-95 transition-all"
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>Check In</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(b)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-black text-[10.5px] hover:brightness-110 active:scale-95 transition-all shadow-xs"
                      >
                        <span>Manage</span>
                        <ChevronRight className="w-3 h-3 stroke-[3]" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Mobile Walk-In FAB */}
        <Athlon3DFAB
          onClick={() => router.push(`/org/${orgId}/venue/bookings/new`)}
          label="Walk-In"
          title="Add Walk-In Booking"
          ariaLabel="Add Walk-In Booking"
        />
      </div>

      {/* ═════════════════════════════════════════════════════════
          DESKTOP VIEW: STADIUM-GRADE RESERVATION LEDGER (md+)
      ══════════════════════════════════════════════════════════ */}
      <div className="hidden md:block space-y-5">
        {/* 1. Clean Top Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground truncate">
                Bookings &amp; Walk-ins
              </h1>
              {venue?.name && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-card border border-border/80 text-text-muted font-semibold">
                  {venue.name}
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-text-muted">
              Player check-ins, walk-in counter dispatch, and payment settlement
            </p>
          </div>

          <Link
            href={`/org/${orgId}/venue/bookings/new`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 active:scale-[0.98] transition-all shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Walk-In Booking</span>
          </Link>
        </div>

        {/* 2. Sleek Divided 4-Column Telemetry Strip */}
        <div className="rounded-2xl border border-border/80 bg-card shadow-xs grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border/60 overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold text-text-muted">Total Bookings</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-xl font-extrabold tabular-nums text-foreground">{metrics.totalBookings}</span>
                <span className="text-[11px] text-text-muted">{metrics.confirmedCount} active</span>
              </div>
            </div>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold text-text-muted">Settled Revenue</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-xl font-extrabold tabular-nums text-foreground">
                  ₹{metrics.paidRevenue.toLocaleString('en-IN')}
                </span>
                {metrics.pendingRevenue > 0 && (
                  <span className="text-[11px] font-semibold text-warning tabular-nums">
                    ₹{metrics.pendingRevenue.toLocaleString('en-IN')} due
                  </span>
                )}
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
              <div className="text-[11px] font-semibold text-text-muted">Check-In Rate</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-xl font-extrabold tabular-nums text-foreground">{metrics.checkInRate}%</span>
                <span className="text-[11px] text-text-muted tabular-nums">
                  {metrics.checkedInCount + metrics.completedCount}/{metrics.totalBookings - metrics.cancelledCount}
                </span>
              </div>
            </div>
            <div className="relative w-8 h-8 shrink-0">
              <svg viewBox="0 0 36 36" className="w-8 h-8 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" strokeWidth="3.5" className="stroke-border" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  stroke="var(--athlon-primary)"
                  strokeDasharray={`${(Math.min(100, metrics.checkInRate) / 100) * 94.2} 94.2`}
                />
              </svg>
            </div>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold text-text-muted">Active Facilities</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-xl font-extrabold tabular-nums text-foreground">{facilities.length}</span>
                <span className="text-[11px] text-text-muted">
                  {facilities.length === 1 ? 'court' : 'courts'}
                </span>
              </div>
            </div>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <Building2 className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* 3. Unified Filter Command Bar */}
        <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-xs space-y-3">
          {/* Top Row: Search & Status Pills */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search booking #, player, phone, or court..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground placeholder:text-text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
              {(
                [
                  { id: 'ALL', label: 'All', count: bookings.length },
                  { id: 'CONFIRMED', label: 'Confirmed', count: metrics.confirmedCount },
                  { id: 'CHECKED_IN', label: 'Checked In', count: metrics.checkedInCount },
                  { id: 'COMPLETED', label: 'Completed', count: metrics.completedCount },
                  { id: 'CANCELLED', label: 'Cancelled', count: metrics.cancelledCount },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 border cursor-pointer ${statusFilter === st.id
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-surface border-border/70 text-text-muted hover:text-foreground hover:border-primary/30'
                    }`}
                >
                  <span>{st.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums leading-none ${statusFilter === st.id ? '' : 'bg-card text-text-muted'
                      }`}
                    style={
                      statusFilter === st.id
                        ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                        : undefined
                    }
                  >
                    {st.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Row: Secondary Filters & Results Counter */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-2.5 border-t border-border/60">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <select
                  value={desktopFacilityFilter}
                  onChange={(e) => setDesktopFacilityFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl bg-surface border border-border/80 text-xs font-semibold text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  <option value="ALL">All Courts ({facilities.length})</option>
                  {facilities.map((f) => (
                    <option key={f.facilityId} value={f.facilityId}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-border/70">
                {(
                  [
                    { id: 'ALL', label: 'All Payments' },
                    { id: 'PAID', label: 'Paid' },
                    { id: 'DUE', label: 'Due' },
                  ] as const
                ).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setDesktopPaymentFilter(pm.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${desktopPaymentFilter === pm.id
                      ? 'bg-card text-foreground shadow-xs border border-border/70'
                      : 'text-text-muted hover:text-foreground border border-transparent'
                      }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-border/70">
                {(
                  [
                    { id: 'ALL', label: 'All Dates' },
                    { id: 'TODAY', label: 'Today' },
                    { id: 'UPCOMING', label: 'Upcoming' },
                    { id: 'PAST', label: 'Past' },
                  ] as const
                ).map((df) => (
                  <button
                    key={df.id}
                    type="button"
                    onClick={() => setDesktopDateFilter(df.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${desktopDateFilter === df.id
                      ? 'bg-card text-foreground shadow-xs border border-border/70'
                      : 'text-text-muted hover:text-foreground border border-transparent'
                      }`}
                  >
                    {df.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-xs font-medium text-text-muted">
              Showing <strong className="text-foreground font-bold tabular-nums">{desktopFilteredBookings.length}</strong> of{' '}
              <span className="tabular-nums">{bookings.length}</span> reservations
            </div>
          </div>
        </div>

        {/* 4. Clean Reservations Ledger Table */}
        {loading ? (
          <div className="h-64 rounded-2xl bg-card border border-border/80 animate-pulse flex flex-col items-center justify-center gap-2.5 text-text-muted font-semibold text-xs">
            <Activity className="w-5 h-5 animate-spin text-primary" />
            <span>Loading reservations...</span>
          </div>
        ) : desktopFilteredBookings.length === 0 ? (
          <div className="p-14 text-center rounded-3xl bg-card border border-border/80 space-y-3 max-w-lg mx-auto">
            <div
              className="w-12 h-12 rounded-2xl text-primary flex items-center justify-center mx-auto"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <ClipboardList className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-foreground">No Reservations Found</h3>
            <p className="text-sm text-text-muted max-w-sm mx-auto leading-relaxed">
              {searchTerm || statusFilter !== 'ALL' || desktopFacilityFilter !== 'ALL' || desktopPaymentFilter !== 'ALL'
                ? 'No bookings match your current filter criteria. Try clearing your filters.'
                : 'No bookings recorded in this venue yet. Create your first walk-in booking above.'}
            </p>
            {(searchTerm || statusFilter !== 'ALL' || desktopFacilityFilter !== 'ALL' || desktopPaymentFilter !== 'ALL' || desktopDateFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('ALL');
                  setDesktopFacilityFilter('ALL');
                  setDesktopPaymentFilter('ALL');
                  setDesktopDateFilter('ALL');
                }}
                className="px-4 py-2 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {desktopFilteredBookings.map((b) => {
              const todayStr = new Date().toISOString().split('T')[0];
              const isToday = b.bookingDate === todayStr;
              const initials = getPlayerInitials(b.guestName);

              let statusBadge = (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25 font-bold text-[11px] whitespace-nowrap shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span>Confirmed</span>
                </span>
              );
              if (b.bookingStatus === 'CHECKED_IN') {
                statusBadge = (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/12 text-sky-600 dark:text-sky-400 border border-sky-500/25 font-bold text-[11px] whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                    <span>Checked In</span>
                  </span>
                );
              } else if (b.bookingStatus === 'COMPLETED') {
                statusBadge = (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-bold text-[11px] whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Completed</span>
                  </span>
                );
              } else if (b.bookingStatus === 'CANCELLED') {
                statusBadge = (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error/10 text-error border border-error/25 font-bold text-[11px] whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-error" />
                    <span>Cancelled</span>
                  </span>
                );
              }

              return (
                <div
                  key={b.bookingId}
                  className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4"
                >
                  {/* Top Row: Player + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl border border-primary/20 text-primary font-extrabold text-xs flex items-center justify-center shrink-0"
                        style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <h3 className="text-sm font-extrabold text-foreground truncate">{b.guestName}</h3>
                        <div className="text-xs text-text-muted font-medium flex items-center gap-1.5 truncate">
                          <Phone className="w-3 h-3 shrink-0" />
                          <span className="truncate">{b.guestPhone || 'No phone'}</span>
                        </div>
                      </div>
                    </div>

                    {statusBadge}
                  </div>

                  {/* Middle Info Box */}
                  <div className="rounded-xl border border-border/70 bg-surface/60 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">
                          {b.facilityName}
                          <span className="font-medium text-text-muted"> · {b.sportName || 'Arena'} · {b.durationMinutes}m</span>
                        </div>
                      </div>
                      <span className="text-[10.5px] font-semibold text-text-muted px-2 py-0.5 rounded-full bg-card border border-border/70 whitespace-nowrap shrink-0">
                        {b.bookingSource === 'WALK_IN' ? 'Walk-In' : b.bookingSource === 'PHONE' ? 'Phone Call' : 'Online'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-foreground font-semibold">
                        <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{b.bookingDate}</span>
                        {isToday && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                            Today
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 font-mono text-xs text-text-muted font-medium whitespace-nowrap">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{b.startTime?.slice(0, 5)} – {b.endTime?.slice(0, 5)}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-extrabold tabular-nums text-foreground">
                          ₹{Number(b.totalAmount || 0).toLocaleString('en-IN')}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${b.paymentStatus === 'PAID'
                            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                            : 'bg-warning/12 text-warning border-warning/25'
                            }`}
                        >
                          {b.paymentStatus}
                        </span>
                        {b.payments?.[0]?.paymentMethod && (
                          <span className="text-[10.5px] font-semibold text-text-muted uppercase">
                            {b.payments[0].paymentMethod}
                          </span>
                        )}
                      </div>

                      <span className="font-mono text-[11px] font-semibold text-text-muted truncate" title={b.bookingNumber}>
                        {b.bookingNumber}
                      </span>
                    </div>
                  </div>

                  {/* Bottom Action Bar */}
                  <div className="flex items-center gap-2 pt-1">
                    {b.bookingStatus === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdateQuick(b, 'CHECKED_IN')}
                        className="flex-1 px-3 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        title="Instant Player Check-in"
                      >
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Check-In</span>
                      </button>
                    )}

                    {b.bookingStatus === 'CHECKED_IN' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdateQuick(b, 'COMPLETED')}
                        className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        title="Mark Completed"
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Complete</span>
                      </button>
                    )}

                    {b.paymentStatus !== 'PAID' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBooking(b);
                          setPaymentAmount(b.totalAmount);
                          setIsPaymentModalOpen(true);
                        }}
                        className="px-3 py-2 rounded-xl bg-warning/12 border border-warning/30 text-warning font-bold text-xs hover:bg-warning/20 transition-all inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                        title="Record Settlement"
                      >
                        <IndianRupee className="w-3.5 h-3.5 shrink-0" />
                        <span>Collect</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedBooking(b)}
                      className="px-3 py-2 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-text-muted shrink-0" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Booking Details Drawer / Modal */}
      {selectedBooking && (() => {
        const guestName = selectedBooking.guestName || 'Walk-in Player';
        const initials = guestName
          .split(/\s+/)
          .map((w: string) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();

        const format12h = (t?: string) => {
          if (!t) return '';
          const [hStr, mStr] = t.split(':');
          let h = parseInt(hStr, 10);
          if (isNaN(h)) return t.slice(0, 5);
          const ampm = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
          return `${h}:${(mStr || '00').slice(0, 2)} ${ampm}`;
        };

        const formatReadableDate = (d?: string) => {
          if (!d) return '';
          const parsed = new Date(`${d}T00:00:00`);
          if (isNaN(parsed.getTime())) return d;
          return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        };

        const formatSource = (src?: string) => {
          if (!src) return 'Direct';
          return src
            .toLowerCase()
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
        };

        const bookingStatus = String(selectedBooking.bookingStatus || 'CONFIRMED').toUpperCase();
        const statusPillClass =
          bookingStatus === 'CONFIRMED' || bookingStatus === 'COMPLETED'
            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
            : bookingStatus === 'CHECKED_IN'
              ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25'
              : bookingStatus === 'HELD'
                ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25'
                : 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25';

        const payStatus = String(selectedBooking.paymentStatus || 'UNPAID').toUpperCase();
        const payPillClass =
          payStatus === 'PAID'
            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
            : payStatus === 'PARTIAL'
              ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25'
              : payStatus === 'REFUNDED' || payStatus === 'FAILED'
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                : 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25';

        const showPaymentBtn = selectedBooking.paymentStatus !== 'PAID';
        const showCancelBtn = selectedBooking.bookingStatus !== 'CANCELLED';

        return (
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3.5 sm:p-4"
            onClick={() => setSelectedBooking(null)}
          >
            <div
              className="w-full max-w-md rounded-[26px] border shadow-2xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 pt-4 pb-3.5 sm:pt-5 border-b border-border/70 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-primary/12 border border-primary/25 text-primary flex items-center justify-center text-sm font-black shrink-0">
                    {initials || 'WP'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-mono font-bold text-primary">
                        {selectedBooking.bookingNumber}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider border ${statusPillClass}`}>
                        {bookingStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight truncate mt-0.5">
                      {guestName}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedBooking(null)}
                  className="w-8 h-8 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                  aria-label="Close"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Unified Booking Pass Summary Card */}
                <div
                  className="rounded-2xl border divide-y divide-border/60 overflow-hidden"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  {/* Court & Source */}
                  <div className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Facility &amp; Sport
                      </div>
                      <div className="text-xs font-black text-foreground mt-0.5 truncate">
                        {selectedBooking.facilityName} · {selectedBooking.sportName || 'Sport'}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 shrink-0">
                      {formatSource(selectedBooking.bookingSource)}
                    </span>
                  </div>

                  {/* Date & Time */}
                  <div className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Date &amp; Slot
                      </div>
                      <div className="text-xs font-black text-foreground mt-0.5">
                        {formatReadableDate(selectedBooking.bookingDate)} · {format12h(selectedBooking.startTime)} – {format12h(selectedBooking.endTime)}
                      </div>
                    </div>
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                  </div>

                  {/* Payment Summary */}
                  <div className="p-3.5 flex items-center justify-between gap-3 bg-card/50">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Payment
                      </div>
                      <span className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${payPillClass}`}>
                        {payStatus}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Total
                      </div>
                      <div className="text-lg font-mono font-black text-foreground leading-tight">
                        ₹{Number(selectedBooking.totalAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Structured Action Buttons */}
                {(selectedBooking.bookingStatus === 'CONFIRMED' ||
                  selectedBooking.bookingStatus === 'CHECKED_IN' ||
                  showPaymentBtn ||
                  showCancelBtn) && (
                    <div className="space-y-2">
                      <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground px-0.5">
                        Quick Actions
                      </div>

                      {selectedBooking.bookingStatus === 'CONFIRMED' && (
                        <button
                          onClick={() => handleStatusUpdate('CHECKED_IN')}
                          className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-sm shadow-primary/25 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          Check In Player
                        </button>
                      )}

                      {selectedBooking.bookingStatus === 'CHECKED_IN' && (
                        <button
                          onClick={() => handleStatusUpdate('COMPLETED')}
                          className="w-full h-11 rounded-xl bg-emerald-600 text-white font-black text-xs shadow-sm shadow-emerald-600/25 hover:bg-emerald-500 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          Mark Session Completed
                        </button>
                      )}

                      {(showPaymentBtn || showCancelBtn) && (
                        <div className={`grid gap-2 ${showPaymentBtn && showCancelBtn ? 'grid-cols-2' : 'grid-cols-1'}`}>
                          {showPaymentBtn && (
                            <button
                              onClick={() => {
                                setPaymentAmount(selectedBooking.totalAmount);
                                setIsPaymentModalOpen(true);
                              }}
                              className="h-10 px-3 rounded-xl bg-primary/12 border border-primary/30 text-primary font-black text-xs hover:bg-primary/20 active:scale-[0.98] transition-all cursor-pointer"
                            >
                              Mark Paid
                            </button>
                          )}
                          {showCancelBtn && (
                            <button
                              onClick={handleCancelBooking}
                              className="h-10 px-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 font-bold text-xs hover:bg-rose-500/20 active:scale-[0.98] transition-all cursor-pointer"
                            >
                              Cancel Booking
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                {/* Status History Audit Trail */}
                {selectedBooking.statusHistories && selectedBooking.statusHistories.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-border/70">
                    <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-primary" /> Status Audit Trail
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {selectedBooking.statusHistories.map((h) => (
                        <div
                          key={h.id}
                          className="px-3 py-2 rounded-xl border text-[11px] flex items-center justify-between gap-2"
                          style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                            <span className="font-black text-foreground uppercase text-[10px] shrink-0">
                              {String(h.newStatus || '').replace(/_/g, ' ')}
                            </span>
                          </div>
                          <span className="text-muted-foreground text-right truncate">
                            {String(h.reason || '').replace(/\b[A-Z]{2,}(?:_[A-Z0-9]+)+\b/g, (token) =>
                              token
                                .toLowerCase()
                                .replace(/_/g, ' ')
                                .replace(/\b\w/g, (c) => c.toUpperCase())
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Record Payment Sub-Modal */}
      {isPaymentModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-black text-foreground">Record Payment</h3>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm font-bold text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'CASH', 'CARD'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${payMethod === m
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground'
                        }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Transaction Ref / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. UPI Ref / Receipt #"
                  value={payTxnRef}
                  onChange={(e) => setPayTxnRef(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-border font-bold text-xs text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPayment}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:brightness-110 disabled:opacity-50"
                >
                  {savingPayment ? 'Recording...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Walk-in Reservation Modal */}
      {isWalkinModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-black text-foreground">Walk-in Reservation</h3>
                <p className="text-xs text-muted-foreground">On-spot counter booking & payment</p>
              </div>
              <button
                onClick={() => setIsWalkinModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/5 text-muted-foreground"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {walkinError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{walkinError}</span>
              </div>
            )}

            <form onSubmit={handleCreateWalkin} className="space-y-4">
              {/* Booking Source Toggle: Walk-in vs Phone Call */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Booking Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingMode('WALK_IN')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      bookingMode === 'WALK_IN'
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Walk-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingMode('PHONE')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      bookingMode === 'PHONE'
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>Phone Call</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Select Facility</label>
                  <select
                    value={selectedFacilityId}
                    onChange={(e) => setSelectedFacilityId(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    {facilities.map((fac) => (
                      <option key={fac.facilityId} value={fac.facilityId}>
                        {fac.name} ({fac.facilityType})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Date</label>
                  <input
                    type="date"
                    required
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Multi-Slot Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-foreground">
                    Select Slots <span className="text-text-muted font-medium">(multiple allowed)</span>
                  </label>
                  {selectedSlots.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-primary">
                        {selectedSlots.length} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSlotKeys([]);
                          setBasePrice(0);
                        }}
                        className="text-[11px] font-semibold text-text-muted hover:text-foreground cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {loadingSlots ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div key={n} className="h-12 rounded-xl bg-surface animate-pulse border border-border/60" />
                    ))}
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-surface border border-border text-xs text-text-muted text-center">
                    No slots configured for this court &amp; date.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-0.5">
                    {availableSlots.map((slot) => {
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
                          onClick={() => toggleWalkinSlot(slot)}
                          className={`relative px-2.5 py-2 rounded-xl border text-left transition-all ${!isAvailable
                            ? 'bg-surface/60 border-border/50 text-text-muted opacity-55 cursor-not-allowed'
                            : isSelected
                              ? 'border-primary bg-primary/12 text-foreground ring-1 ring-primary/30 cursor-pointer'
                              : 'bg-background border-border hover:border-primary/50 text-foreground cursor-pointer'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold leading-tight tabular-nums">
                              {formatSlotTime12h(slot.startTime)}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                          </div>
                          <div className="flex items-center justify-between gap-1 mt-0.5">
                            <span className="text-[10px] text-text-muted tabular-nums">
                              to {formatSlotTime12h(slot.endTime)}
                            </span>
                            {isAvailable ? (
                              <span className={`text-[10px] font-bold tabular-nums ${isSelected ? 'text-primary' : 'text-text-muted'}`}>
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
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Player Name</label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Phone Number</label>
                  <div className="flex items-center rounded-xl bg-background border border-border focus-within:border-primary overflow-hidden">
                    <input
                      type="text"
                      aria-label="Country code"
                      value={guestCountryCode}
                      onChange={(e) => setGuestCountryCode(e.target.value)}
                      className="w-10 px-1.5 py-2.5 bg-surface/70 border-r border-border text-xs font-bold text-foreground text-center outline-none shrink-0"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="min-w-0 flex-1 px-2.5 py-2.5 bg-transparent text-xs font-medium text-foreground tabular-nums outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Sport</label>
                  <input
                    type="text"
                    placeholder="e.g. Badminton"
                    value={sportName}
                    onChange={(e) => setSportName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Total Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={basePrice}
                    onChange={(e) => setBasePrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-foreground outline-none focus:border-primary"
                  />
                </div>
              </div>

              {bookingMode === 'WALK_IN' ? (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['UPI', 'CASH', 'CARD'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${paymentMethod === m
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-background text-muted-foreground'
                          }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-text-muted px-3 py-2 rounded-xl bg-surface/60 border border-border/70">
                  Phone reservation will be saved as <strong className="text-foreground">Unpaid</strong> — collect payment when the player arrives.
                </p>
              )}

              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsWalkinModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-border font-bold text-xs text-foreground hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingWalkin || selectedSlots.length === 0}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {submittingWalkin ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
