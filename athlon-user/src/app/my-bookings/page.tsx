'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  Building2,
  ChevronRight,
  AlertCircle,
  Search,
  Filter,
  CreditCard,
  Ticket,
  Copy,
  Check,
  Share2,
  ExternalLink,
  CalendarPlus,
  Flame,
  Zap,
  Navigation,
  ArrowRight,
  X,
  QrCode,
  ShieldCheck,
  RefreshCw,
  Trophy,
  Activity,
  Layers,
  Sparkles,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { bookingApi, venueApi, BookingDto } from '@/lib/api/venue';
import { OrganizationService } from '@/lib/api/organization';

function formatSlotTime12H(timeStr: string): string {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  let hour = parseInt(parts[0], 10);
  const minute = parts[1] || '00';
  const ampm = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12;
  if (hour === 0) hour = 12;
  return `${String(hour).padStart(2, '0')}:${minute} ${ampm}`;
}

function formatDateFormatted(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

function getRelativeDayLabel(dateStr: string): string {
  if (!dateStr) return '';
  const today = new Date().toISOString().split('T')[0];
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = tomorrowDate.toISOString().split('T')[0];

  if (dateStr === today) return 'Today';
  if (dateStr === tomorrow) return 'Tomorrow';
  return formatDateFormatted(dateStr);
}

// Simulated SVG Barcode Component for the ticket pass
function BarcodePattern({ code }: { code: string }) {
  const bars = useMemo(() => {
    const seed = code.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const pattern: number[] = [];
    for (let i = 0; i < 48; i++) {
      pattern.push(((seed * (i + 1) * 17) % 7) > 2 ? 1 : 0);
    }
    return pattern;
  }, [code]);

  return (
    <div className="flex items-center justify-center gap-[2px] h-9 px-2 bg-foreground/5 rounded-lg opacity-85">
      {bars.map((val, idx) => (
        <div
          key={idx}
          className={`${val ? 'bg-foreground' : 'bg-transparent'} h-full rounded-full`}
          style={{ width: (idx % 4 === 0 ? '3px' : '1.5px') }}
        />
      ))}
    </div>
  );
}

// Simulated Stylized SVG QR Code Component
function PassQRCode({ code }: { code: string }) {
  const matrix = useMemo(() => {
    const size = 11;
    const seed = code.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const grid: boolean[][] = [];
    for (let r = 0; r < size; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c++) {
        // Corners are always dark for QR locator markers
        const isCorner =
          (r < 3 && c < 3) ||
          (r < 3 && c >= size - 3) ||
          (r >= size - 3 && c < 3);
        if (isCorner) {
          row.push(true);
        } else {
          row.push(((seed * (r + 1) * (c + 1) * 31) % 5) > 1);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [code]);

  return (
    <div className="p-2.5 rounded-2xl bg-white border border-border shadow-inner flex flex-col items-center justify-center">
      <div className="grid grid-cols-11 gap-[2px] w-24 h-24 sm:w-28 sm:h-28">
        {matrix.flat().map((filled, idx) => (
          <div
            key={idx}
            className={`rounded-[1px] ${filled ? 'bg-slate-900' : 'bg-slate-100'}`}
          />
        ))}
      </div>
      <span className="text-[8px] font-mono font-black text-slate-600 mt-1.5 tracking-wider">
        VERIFIED PASS
      </span>
    </div>
  );
}

export default function MyBookingsPage() {
  const { userUuid, userEmail } = useAuthStore();
  const { personalProfile } = useWorkspaceStore();

  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'COMPLETED' | 'CANCELLED' | 'ALL'>('UPCOMING');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState<string>('ALL');

  // Modal / Interaction State
  const [selectedBookingForPass, setSelectedBookingForPass] = useState<BookingDto | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<BookingDto | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [copiedRefId, setCopiedRefId] = useState<string | null>(null);
  const [venueMediaMap, setVenueMediaMap] = useState<Record<string, { banner?: string; logo?: string; city?: string }>>({});

  const getBookingMedia = (b: BookingDto) => {
    return (
      (b.venueUuid && venueMediaMap[b.venueUuid]) ||
      (b.venueId && venueMediaMap[String(b.venueId)]) ||
      (b.venueName && venueMediaMap[b.venueName.trim().toLowerCase()]) ||
      {}
    );
  };

  // Fetch Bookings
  const loadMyBookings = async () => {
    try {
      setLoading(true);
      const res = await bookingApi.getMyBookings(userUuid || undefined);
      if (res.success && res.data) {
        setBookings(res.data);

        // Resolve venue cover banner & logo via venueUuid, venueId, or venueName -> org profile
        const [publicVenuesRes, allOrgsRes] = await Promise.all([
          venueApi.getPublicVenues().catch(() => ({ data: [] })),
          OrganizationService.getAll().catch(() => ({ data: [] })),
        ]);

        const publicVenues: any[] = Array.isArray(publicVenuesRes?.data)
          ? publicVenuesRes.data
          : Array.isArray(publicVenuesRes)
          ? (publicVenuesRes as any)
          : [];
        const allOrgs: any[] = Array.isArray(allOrgsRes?.data)
          ? allOrgsRes.data
          : Array.isArray(allOrgsRes)
          ? (allOrgsRes as any)
          : [];

        const venueByUuid = new Map<string, any>();
        const venueById = new Map<string, any>();
        const venueByName = new Map<string, any>();
        publicVenues.forEach((v: any) => {
          if (v.venueUuid) venueByUuid.set(String(v.venueUuid), v);
          if (v.venueId) venueById.set(String(v.venueId), v);
          if (v.name) venueByName.set(String(v.name).trim().toLowerCase(), v);
        });

        const orgByUuid = new Map<string, any>();
        const orgById = new Map<string, any>();
        const orgByName = new Map<string, any>();
        allOrgs.forEach((o: any) => {
          if (o.uuid) orgByUuid.set(String(o.uuid).toLowerCase(), o);
          if (o.organizationUuid) orgByUuid.set(String(o.organizationUuid).toLowerCase(), o);
          if (o.id) orgById.set(String(o.id).toLowerCase(), o);
          if (o.orgId) orgById.set(String(o.orgId).toLowerCase(), o);
          if (o.organizationId) orgById.set(String(o.organizationId).toLowerCase(), o);
          if (o.name) orgByName.set(String(o.name).trim().toLowerCase(), o);
        });

        const nextMediaMap: Record<string, { banner?: string; logo?: string; city?: string }> = {};
        const processedKeys = new Set<string>();

        await Promise.all(
          res.data.map(async (b) => {
            const dedupeKey = b.venueUuid || String(b.venueId || '') || (b.venueName || '').trim().toLowerCase();
            if (!dedupeKey || processedKeys.has(dedupeKey)) return;
            processedKeys.add(dedupeKey);

            let v: any =
              (b.venueUuid && venueByUuid.get(String(b.venueUuid))) ||
              (b.venueId && venueById.get(String(b.venueId))) ||
              (b.venueName && venueByName.get(b.venueName.trim().toLowerCase())) ||
              null;

            if (!v && b.venueUuid) {
              try {
                const vRes = await venueApi.getVenueByUuid(b.venueUuid);
                v = vRes?.data || null;
              } catch {
                v = null;
              }
            }

            const matchedOrg =
              (v?.organizationUuid && orgByUuid.get(String(v.organizationUuid).toLowerCase())) ||
              (v?.organizationId && orgById.get(String(v.organizationId).toLowerCase())) ||
              (v?.name && orgByName.get(String(v.name).trim().toLowerCase())) ||
              (b.venueName && orgByName.get(b.venueName.trim().toLowerCase())) ||
              null;

            const resolvedOrgUuid =
              v?.organizationUuid || matchedOrg?.uuid || matchedOrg?.organizationUuid || '';

            let banner = v?.images?.find((img: any) => img.isCover)?.imageUrl || v?.images?.[0]?.imageUrl || '';
            let logo = '';
            let city = v?.city || v?.state || matchedOrg?.city || matchedOrg?.state || '';

            if (resolvedOrgUuid) {
              try {
                const pRes = await OrganizationService.getProfileByOrgUuid(resolvedOrgUuid);
                const p = pRes?.data || pRes;
                if (p?.banner) banner = OrganizationService.getBannerUrl(p.banner);
                if (p?.logo) logo = OrganizationService.getLogoUrl(p.logo);
                if (!city && (p?.city || p?.state)) city = p.city || p.state;
              } catch {
                // ignore profile lookup error
              }
            }

            const media = {
              banner: banner || undefined,
              logo: logo || undefined,
              city: city || undefined,
            };

            if (b.venueUuid) nextMediaMap[b.venueUuid] = media;
            if (b.venueId) nextMediaMap[String(b.venueId)] = media;
            if (b.venueName) nextMediaMap[b.venueName.trim().toLowerCase()] = media;
          })
        );

        setVenueMediaMap(nextMediaMap);
      }
    } catch (err) {
      console.error('Failed to load my bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyBookings();
  }, [userUuid]);

  const handleCancelBooking = async () => {
    if (!bookingToCancel) return;
    try {
      setIsCancelling(true);
      const res = await bookingApi.cancelBooking(bookingToCancel.bookingUuid, 'Cancelled by player');
      if (res.success) {
        setBookingToCancel(null);
        await loadMyBookings();
      }
    } catch (err) {
      console.error('Failed to cancel booking:', err);
      alert('Could not cancel booking. Please contact venue support.');
    } finally {
      setIsCancelling(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedRefId(id);
    setTimeout(() => setCopiedRefId(null), 2000);
  };

  const today = new Date().toISOString().split('T')[0];

  // Distinct sports in user bookings
  const availableSports = useMemo(() => {
    const sports = new Set<string>();
    bookings.forEach((b) => {
      if (b.sportName) sports.add(b.sportName);
    });
    return Array.from(sports);
  }, [bookings]);

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // Tab Filter
      if (activeTab === 'CANCELLED' && b.bookingStatus !== 'CANCELLED') return false;
      if (activeTab === 'COMPLETED') {
        const isPastOrComplete = b.bookingStatus === 'COMPLETED' || (b.bookingDate < today && b.bookingStatus !== 'CANCELLED');
        if (!isPastOrComplete) return false;
      }
      if (activeTab === 'UPCOMING') {
        const isUp = (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN' || b.bookingStatus === 'PENDING') && b.bookingDate >= today;
        if (!isUp) return false;
      }

      // Sport Filter
      if (selectedSport !== 'ALL' && b.sportName !== selectedSport) return false;

      // Search Query Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const venue = (b.venueName || '').toLowerCase();
        const facility = (b.facilityName || '').toLowerCase();
        const ref = (b.bookingNumber || '').toLowerCase();
        const sport = (b.sportName || '').toLowerCase();
        if (!venue.includes(q) && !facility.includes(q) && !ref.includes(q) && !sport.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [bookings, activeTab, selectedSport, searchQuery, today]);

  // Next Upcoming Booking (Spotlight Hero)
  const nextUpcomingBooking = useMemo(() => {
    const upcoming = bookings
      .filter((b) => (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN') && b.bookingDate >= today)
      .sort((a, b) => {
        if (a.bookingDate !== b.bookingDate) {
          return a.bookingDate.localeCompare(b.bookingDate);
        }
        return (a.startTime || '').localeCompare(b.startTime || '');
      });
    return upcoming.length > 0 ? upcoming[0] : null;
  }, [bookings, today]);

  // Overall User Stats
  const stats = useMemo(() => {
    const upcomingCount = bookings.filter(
      (b) => (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN') && b.bookingDate >= today
    ).length;

    const completed = bookings.filter((b) => b.bookingStatus === 'COMPLETED' || b.bookingDate < today);
    const totalMinutes = completed.reduce((acc, b) => acc + (b.durationMinutes || 60), 0);
    const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

    const totalSpent = bookings
      .filter((b) => b.bookingStatus !== 'CANCELLED')
      .reduce((acc, b) => acc + (b.totalAmount || 0), 0);

    return {
      upcomingCount,
      totalHours,
      totalBookings: bookings.length,
      totalSpent
    };
  }, [bookings, today]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground pb-28">
      {/* ══════════════════════════════════════════════════════════════════════
          COMPACT EDITORIAL HEADER & TELEMETRY STRIP
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 md:px-8 pt-5 sm:pt-8 space-y-5">
        <div
          className="rounded-[22px] border p-4 sm:p-5 shadow-sm space-y-4"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Top Utility Row: Badge + Actions */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 shrink-0">
                <Ticket className="w-3 h-3" />
                Court Passes
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={loadMyBookings}
                  className="w-8 h-8 rounded-xl border flex items-center justify-center text-foreground/65 hover:text-foreground active:scale-95 transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                  title="Refresh Bookings"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary' : ''}`} />
                </button>

                <Link
                  href="/bookings"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-primary text-primary-foreground font-black text-[11px] shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Book Slot</span>
                </Link>
              </div>
            </div>

            {/* Full-Width Title & Subtitle */}
            <div className="space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight leading-tight">
                  My Court Passes
                </h1>
              </div>
              <p className="text-xs text-foreground/60 leading-relaxed">
                Digital entry tickets, upcoming court reservations, and session history.
              </p>
            </div>
          </div>

          {/* Compact 2x2 / 4-Col Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              {
                label: 'Active Passes',
                value: stats.upcomingCount,
                unit: 'upcoming',
                icon: Flame,
                color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
              },
              {
                label: 'Hours Played',
                value: stats.totalHours,
                unit: 'hrs on court',
                icon: Activity,
                color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
              },
              {
                label: 'Total Sessions',
                value: stats.totalBookings,
                unit: 'all-time',
                icon: Trophy,
                color: 'text-primary bg-primary/10 border-primary/20',
              },
              {
                label: 'Total Fees',
                value: `₹${stats.totalSpent}`,
                unit: 'court spend',
                icon: CreditCard,
                color: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20',
              },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div
                  key={i}
                  className="px-3 py-2.5 rounded-xl border transition-colors"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-bold text-foreground/55 truncate">
                      {stat.label}
                    </span>
                    <span className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${stat.color}`}>
                      <Icon className="w-3 h-3" />
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-base sm:text-lg font-black font-mono text-foreground tracking-tight leading-none">
                      {stat.value}
                    </span>
                    <span className="text-[9.5px] font-semibold text-foreground/45 truncate">
                      {stat.unit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            SPOTLIGHT: NEXT UPCOMING COURT ENTRY TICKET
           ══════════════════════════════════════════════════════════════════════ */}
        {nextUpcomingBooking && (() => {
          const heroMedia = getBookingMedia(nextUpcomingBooking);
          return (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[10.5px] font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-primary" />
                  Next Court Session
                </span>
                <span className="text-[10.5px] font-bold text-foreground/55 font-mono">
                  {getRelativeDayLabel(nextUpcomingBooking.bookingDate)}
                </span>
              </div>

              {/* Authentic VIP Entry Ticket Card */}
              <div
                className="rounded-[24px] border shadow-md overflow-hidden transition-all"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                {/* Top Venue Image Banner Strip */}
                <div className="relative h-28 sm:h-36 w-full bg-surface overflow-hidden flex items-center justify-center">
                  {heroMedia.banner ? (
                    <>
                      <img
                        src={heroMedia.banner}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 dark:opacity-35 pointer-events-none"
                      />
                      <img
                        src={heroMedia.banner}
                        alt={nextUpcomingBooking.venueName || 'Venue'}
                        className="relative z-10 w-full h-full object-contain"
                      />
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-surface to-emerald-500/10 flex items-center justify-center">
                      <Ticket className="w-10 h-10 text-primary/25" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/25 pointer-events-none z-10" />

                  {/* Floating Sport Pill */}
                  <div className="absolute top-2.5 inset-x-3 flex items-center justify-end gap-2 z-20">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-black/70 text-white border border-white/15 backdrop-blur-md shadow-sm">
                      {nextUpcomingBooking.sportName || 'Court'}
                    </span>
                  </div>
                </div>

                {/* Main Ticket Body */}
                <div className="px-4 sm:px-5 pt-0 pb-4 space-y-3.5 relative z-20">
                  {/* Overlapping Venue Logo + Venue & Court Title */}
                  <div className="flex items-end gap-3 -mt-6">
                    <div className="w-12 h-12 rounded-2xl ring-[3px] ring-card border border-border/80 bg-card shadow-md overflow-hidden flex items-center justify-center shrink-0">
                      {heroMedia.logo ? (
                        <img
                          src={heroMedia.logo}
                          alt={nextUpcomingBooking.venueName || 'Venue'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Building2 className="w-5 h-5 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pt-6">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight truncate leading-tight">
                            {nextUpcomingBooking.venueName || 'Sports Arena'}
                          </h3>
                          <p className="text-[11px] font-semibold text-foreground/60 flex items-center gap-1 mt-0.5 truncate">
                            <Building2 className="w-3 h-3 text-primary shrink-0" />
                            <span>{nextUpcomingBooking.facilityName}</span>
                            {heroMedia.city && (
                              <>
                                <span className="opacity-40">•</span>
                                <span className="truncate">{heroMedia.city}</span>
                              </>
                            )}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 mt-1 rounded-md text-[9px] font-black uppercase tracking-widest bg-primary/10 text-primary border border-primary/20 shrink-0">
                          ENTRY PASS
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Boarding-Pass Manifest Grid */}
                  <div
                    className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="space-y-0.5">
                      <span className="text-[8.5px] font-black uppercase tracking-widest text-foreground/45 block">
                        Date
                      </span>
                      <div className="text-[11.5px] font-mono font-bold text-foreground flex items-center gap-1">
                        <CalendarDays className="w-3 h-3 text-primary shrink-0" />
                        <span className="truncate">{formatDateFormatted(nextUpcomingBooking.bookingDate)}</span>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <span className="text-[8.5px] font-black uppercase tracking-widest text-foreground/45 block">
                        Time Slot
                      </span>
                      <div className="text-[11.5px] font-mono font-bold text-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">
                          {formatSlotTime12H(nextUpcomingBooking.startTime)} – {formatSlotTime12H(nextUpcomingBooking.endTime)}
                        </span>
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60 flex sm:block items-center justify-between">
                      <span className="text-[8.5px] font-black uppercase tracking-widest text-foreground/45 block">
                        Court Fee
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-sm font-black font-mono text-foreground">
                          ₹{nextUpcomingBooking.totalAmount}
                        </span>
                        <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                          {nextUpcomingBooking.paymentStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Authentic Perforated Ticket Tear Line with Left & Right Punch-Out Notches */}
                <div className="relative flex items-center">
                  <div
                    className="w-5 h-5 rounded-full bg-background border -ml-2.5 shrink-0 z-10"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                  <div
                    className="flex-1 border-t-2 border-dashed mx-1"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                  <div
                    className="w-5 h-5 rounded-full bg-background border -mr-2.5 shrink-0 z-10"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>

                {/* Ticket Stub Footer: Barcode + Copyable Ref + View Pass QR */}
                <div
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3"
                  style={{ backgroundColor: 'var(--athlon-surface)' }}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="max-w-[140px]">
                      <BarcodePattern code={nextUpcomingBooking.bookingNumber || 'ATHLON'} />
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(nextUpcomingBooking.bookingNumber, 'hero')}
                      className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-foreground/65 hover:text-primary transition-colors cursor-pointer"
                      title="Copy Booking Reference"
                    >
                      <span className="truncate">#{nextUpcomingBooking.bookingNumber}</span>
                      {copiedRefId === 'hero' ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-60 shrink-0" />
                      )}
                    </button>
                  </div>

                  <button
                    onClick={() => setSelectedBookingForPass(nextUpcomingBooking)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>View Pass</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ══════════════════════════════════════════════════════════════════
            FILTER TABS & SEARCH
           ══════════════════════════════════════════════════════════════════ */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
              {(
                [
                  { id: 'UPCOMING' as const, label: 'Upcoming' },
                  { id: 'COMPLETED' as const, label: 'Completed' },
                  { id: 'CANCELLED' as const, label: 'Cancelled' },
                  { id: 'ALL' as const, label: 'All' },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                const count = bookings.filter((b) => {
                  if (tab.id === 'ALL') return true;
                  if (tab.id === 'CANCELLED') return b.bookingStatus === 'CANCELLED';
                  if (tab.id === 'COMPLETED') return b.bookingStatus === 'COMPLETED' || (b.bookingDate < today && b.bookingStatus !== 'CANCELLED');
                  if (tab.id === 'UPCOMING') return (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN' || b.bookingStatus === 'PENDING') && b.bookingDate >= today;
                  return true;
                }).length;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${isActive
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm font-black'
                        : 'text-foreground/70 hover:text-foreground'
                      }`}
                    style={{
                      backgroundColor: isActive ? undefined : 'var(--athlon-card)',
                      borderColor: isActive ? undefined : 'var(--athlon-border)',
                    }}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-mono font-bold ${isActive ? 'bg-black/15 text-primary-foreground' : 'bg-foreground/10 text-foreground/60'
                        }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {availableSports.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                <button
                  onClick={() => setSelectedSport('ALL')}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${selectedSport === 'ALL'
                      ? 'border-primary text-primary bg-primary/10'
                      : 'border-border text-foreground/55 hover:text-foreground'
                    }`}
                >
                  All Sports
                </button>
                {availableSports.map((sport) => (
                  <button
                    key={sport}
                    onClick={() => setSelectedSport(sport)}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${selectedSport === sport
                        ? 'border-primary text-primary bg-primary/10'
                        : 'border-border text-foreground/55 hover:text-foreground'
                      }`}
                  >
                    {sport}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-foreground/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by venue, court, or booking ref..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border text-xs font-medium outline-none focus:border-primary text-foreground placeholder:text-foreground/45"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground cursor-pointer p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            BOOKINGS LIST CARDS
           ══════════════════════════════════════════════════════════════════ */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 rounded-[20px] border"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div
            className="p-10 sm:p-14 text-center rounded-[22px] border space-y-3.5"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
              <Ticket className="w-7 h-7" />
            </div>
            <div className="space-y-1 max-w-xs mx-auto">
              <h3 className="text-base font-black text-foreground">
                No Court Passes Found
              </h3>
              <p className="text-xs text-foreground/55 leading-relaxed">
                {searchQuery
                  ? `No reservations match "${searchQuery}". Try clearing your search.`
                  : `You don't have any ${activeTab.toLowerCase()} court passes yet.`}
              </p>
            </div>
            <div className="pt-1">
              <Link
                href="/bookings"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 active:scale-95 transition-all shadow-sm shadow-primary/25"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Explore &amp; Book Courts</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((b) => {
              const isCancelled = b.bookingStatus === 'CANCELLED';
              const isConfirmed = b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN';
              const isPast = b.bookingDate < today;
              const media = getBookingMedia(b);

              return (
                <div
                  key={b.bookingUuid || b.bookingId}
                  className="rounded-[22px] border overflow-hidden transition-all hover:border-primary/40 shadow-sm"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="p-4 space-y-3">
                    {/* Top Row: Venue Logo/Thumb + Venue Title + Status */}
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
                            {b.venueName || 'Sports Arena'}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0 ${
                              isCancelled
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                                : isConfirmed && !isPast
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                                  : 'bg-foreground/8 text-foreground/65 border-foreground/15'
                            }`}
                          >
                            {isPast && isConfirmed ? 'Completed' : b.bookingStatus}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground/60 flex-wrap">
                          <span>{b.facilityName}</span>
                          <span className="opacity-35">•</span>
                          <span className="text-[10px] font-extrabold text-primary">
                            {b.sportName || 'Court'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Schedule Manifest Strip */}
                    <div
                      className="grid grid-cols-2 gap-2 px-3 py-2 rounded-xl border text-[11px] font-mono font-bold text-foreground/85"
                      style={{
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <CalendarDays className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{formatDateFormatted(b.bookingDate)}</span>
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

                  {/* Ticket Stub Footer */}
                  <div
                    className="px-4 py-2.5 flex items-center justify-between gap-3"
                    style={{ backgroundColor: 'var(--athlon-surface)' }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-black font-mono text-foreground">
                          ₹{b.totalAmount}
                        </span>
                        <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                          {b.paymentStatus}
                        </span>
                      </div>
                      <span className="font-mono text-[9.5px] font-bold text-foreground/50 block truncate">
                        #{b.bookingNumber}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isConfirmed && !isPast && (
                        <button
                          onClick={() => setBookingToCancel(b)}
                          className="px-3 py-1.5 rounded-xl border border-rose-500/25 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-[11px] font-bold transition-all cursor-pointer"
                          title="Cancel Reservation"
                        >
                          Cancel
                        </button>
                      )}

                      <button
                        onClick={() => setSelectedBookingForPass(b)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground font-black text-[11px] hover:brightness-110 active:scale-95 transition-all shadow-xs cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>View Pass</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          DIGITAL PASS MODAL (AIRLINE / EVENT BOARDING PASS TICKET)
         ══════════════════════════════════════════════════════════════════════ */}
      {selectedBookingForPass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in-50 duration-200">
          <div
            className="w-full max-w-sm rounded-3xl border shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {/* Header with Close */}
            <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary">
                <Ticket className="w-4 h-4" />
                <span>Athlon Verified Court Pass</span>
              </div>
              <button
                onClick={() => setSelectedBookingForPass(null)}
                className="w-7 h-7 rounded-full border flex items-center justify-center text-foreground/50 hover:text-foreground transition-all cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Ticket Body */}
            <div className="p-5 space-y-4 text-center">
              {/* QR Code Presentation */}
              <div className="flex justify-center">
                <PassQRCode code={selectedBookingForPass.bookingNumber} />
              </div>

              <div className="space-y-1">
                <div className="text-[10px] uppercase font-bold text-foreground/50">Pass Reference</div>
                <div className="text-base font-mono font-black text-primary tracking-wider">
                  #{selectedBookingForPass.bookingNumber}
                </div>
              </div>

              {/* Venue & Time Details Card */}
              <div
                className="p-3.5 rounded-2xl border text-left space-y-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="border-b pb-2" style={{ borderColor: 'var(--athlon-border)' }}>
                  <span className="text-[9.5px] uppercase font-bold text-foreground/50">Venue & Court</span>
                  <div className="text-sm font-black text-foreground mt-0.5">
                    {selectedBookingForPass.venueName || 'Sports Arena'}
                  </div>
                  <div className="text-xs text-primary font-bold">
                    {selectedBookingForPass.facilityName} · {selectedBookingForPass.sportName || 'Court'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-foreground/50 block">Date</span>
                    <span className="font-bold text-foreground">
                      {formatDateFormatted(selectedBookingForPass.bookingDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-foreground/50 block">Time Slot</span>
                    <span className="font-bold text-foreground">
                      {formatSlotTime12H(selectedBookingForPass.startTime)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-foreground/50 block">Player</span>
                    <span className="font-bold text-foreground truncate block">
                      {selectedBookingForPass.guestName || personalProfile?.name || 'Athlete'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-foreground/50 block">Total Fee</span>
                    <span className="font-black text-primary">
                      ₹{selectedBookingForPass.totalAmount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Barcode Strip */}
              <BarcodePattern code={selectedBookingForPass.bookingNumber} />

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyToClipboard(selectedBookingForPass.bookingNumber, 'modal')}
                  className="flex-1 py-2.5 rounded-xl border text-xs font-bold text-foreground hover:text-primary transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  {copiedRefId === 'modal' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-primary" />
                      <span className="text-primary font-black">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Ref</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: `Athlon Court Pass - ${selectedBookingForPass.venueName}`,
                        text: `Court reservation for ${selectedBookingForPass.facilityName} on ${selectedBookingForPass.bookingDate} at ${formatSlotTime12H(selectedBookingForPass.startTime)}. Ref: #${selectedBookingForPass.bookingNumber}`,
                      }).catch(() => { });
                    } else {
                      copyToClipboard(selectedBookingForPass.bookingNumber, 'modal');
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:scale-105 transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Pass</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODERN CANCELLATION CONFIRMATION DIALOG
         ══════════════════════════════════════════════════════════════════════ */}
      {bookingToCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in-50 duration-200">
          <div
            className="w-full max-w-sm rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-4 animate-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-lg font-black text-foreground">Cancel Court Reservation?</h3>
              <p className="text-xs text-foreground/60 leading-relaxed">
                Are you sure you want to cancel your slot for{' '}
                <span className="text-foreground font-bold">{bookingToCancel.facilityName}</span> on{' '}
                <span className="text-foreground font-bold">{formatDateFormatted(bookingToCancel.bookingDate)}</span> at{' '}
                <span className="text-foreground font-bold">{formatSlotTime12H(bookingToCancel.startTime)}</span>?
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setBookingToCancel(null)}
                className="w-full py-2.5 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground transition-all cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                Keep Booking
              </button>

              <button
                type="button"
                disabled={isCancelling}
                onClick={handleCancelBooking}
                className="w-full py-2.5 rounded-xl bg-rose-500 text-white font-black text-xs hover:bg-rose-600 transition-all shadow-md shadow-rose-500/25 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Yes, Cancel</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Scrollbar utility */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `,
        }}
      />
    </div>
  );
}
