'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Search,
  MapPin,
  ChevronRight,
  Calendar,
  X,
  Clock,
  LayoutGrid,
  List,
  GalleryHorizontal,
  Check,
  Zap,
  Sparkles,
  RefreshCw,
  Home,
  Trophy,
  Building2,
  ArrowRight,
  CheckCircle2,
  Phone,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import { FloatingBottomNav } from '@/components/navigation/FloatingBottomNav';
import { VenueMarketplaceCard } from '@/components/marketplace/VenueMarketplaceCard';
import { venueApi, facilityApi, bookingApi, VenueDto, SlotDto } from '@/lib/api/venue';
import { OrganizationService } from '@/lib/api/organization';
import { matchSport, matchPlace, extractAvailablePlaces } from '@/lib/utils/homeFilter';

interface Venue {
  id: number;
  venueId?: number;
  venueUuid?: string;
  organizationUuid?: string;
  name: string;
  sport: string;
  sportsOffered?: string[];
  location: string;
  addressLine1?: string;
  city: string;
  state?: string;
  price: number;
  startingPrice?: string | number;
  courts: number;
  totalFacilities?: number;
  facilities?: any[];
  operatingHours?: any[];
  tags: string[];
  image: string;
  banner?: string;
  logo?: string;
  profile?: any;
  slotsToday?: string[];
  availableSlots: BookableSlot[];
}

interface BookableSlot {
  key: string;
  facilityId: number;
  facilityName: string;
  sport: string;
  startTime: string;
  endTime: string;
  displayTime: string;
  durationMinutes: number;
  price: number;
}

const DEFAULT_CITIES = [
  'All Locations',
  'Bangalore',
  'Chennai',
  'Hyderabad',
  'Mumbai',
  'Delhi',
  'Pune',
  'Kolkata',
];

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

export default function BookingsPage() {
  const { isAuthenticated, userEmail } = useAuthStore();

  // Dynamic Location States
  const [selectedCity, setSelectedCity] = useState('All Locations');
  const [availableCities, setAvailableCities] = useState<string[]>(DEFAULT_CITIES);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [selectedSport, setSelectedSport] = useState('all');
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [timeFilter, setTimeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'carousel'>('grid');

  // Booking Drawer Modal State
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<BookableSlot | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<number | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingRefId, setBookingRefId] = useState<string>('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [customerName, setCustomerName] = useState(userEmail ? userEmail.split('@')[0] : '');
  const [customerPhone, setCustomerPhone] = useState('');

  // Generate the next 7 days for the interactive date picker
  const dateOptions = useMemo(() => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const isToday = i === 0;
      const isTomorrow = i === 1;
      const dayName = isToday
        ? 'Today'
        : isTomorrow
          ? 'Tomorrow'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = d.getDate();
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });

      // ISO date string format: YYYY-MM-DD
      const dateString = d.toISOString().split('T')[0];

      dates.push({
        label: dayName,
        dayNum,
        monthName,
        dateString,
        fullDate: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
      });
    }
    return dates;
  }, []);

  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Fetch dynamic venues from backend API
  useEffect(() => {
    let active = true;

    const fetchAllDynamicData = async () => {
      try {
        setLoading(true);

        // 1. Fetch organizations to identify & filter out non-venue workspaces (academies, coaches, clubs, organizers, associations)
        const orgRes = await OrganizationService.getAll().catch(() => ({ success: false, data: [] }));
        const orgList = Array.isArray(orgRes?.data) ? orgRes.data : Array.isArray(orgRes) ? orgRes : [];
        const nonVenueOrgUuids = new Set<string>();
        const nonVenueOrgIds = new Set<string>();
        const nonVenueOrgNames = new Set<string>();

        const venueOrgByUuid = new Map<string, any>();
        const venueOrgById = new Map<string, any>();
        const venueOrgByName = new Map<string, any>();

        orgList.forEach((org: any) => {
          const type = (org.type || '').toUpperCase();
          if (type === 'COURT' || type === 'VENUE' || type === 'VENUE_MANAGER') {
            if (org.uuid) venueOrgByUuid.set(String(org.uuid).toLowerCase(), org);
            if (org.organizationUuid) venueOrgByUuid.set(String(org.organizationUuid).toLowerCase(), org);
            if (org.id) venueOrgById.set(String(org.id).toLowerCase(), org);
            if (org.orgId) venueOrgById.set(String(org.orgId).toLowerCase(), org);
            if (org.organizationId) venueOrgById.set(String(org.organizationId).toLowerCase(), org);
            if (org.name) venueOrgByName.set(String(org.name).trim().toLowerCase(), org);
          } else {
            if (org.uuid) nonVenueOrgUuids.add(String(org.uuid).toLowerCase());
            if (org.organizationUuid) nonVenueOrgUuids.add(String(org.organizationUuid).toLowerCase());
            if (org.id) nonVenueOrgIds.add(String(org.id).toLowerCase());
            if (org.orgId) nonVenueOrgIds.add(String(org.orgId).toLowerCase());
            if (org.organizationId) nonVenueOrgIds.add(String(org.organizationId).toLowerCase());
            if (org.name) nonVenueOrgNames.add(String(org.name).trim().toLowerCase());
          }
        });

        // 2. Fetch public venues
        const queryCity = selectedCity === 'All Locations' || selectedCity === 'All Cities' ? undefined : selectedCity;
        const targetDateStr = dateOptions[selectedDateIndex]?.dateString || new Date().toISOString().split('T')[0];

        const venueRes = await venueApi.getPublicVenues(queryCity).catch(() => ({ data: [] }));
        const rawVenues: VenueDto[] = Array.isArray(venueRes?.data) ? venueRes.data : Array.isArray(venueRes) ? (venueRes as any) : [];

        // 3. Extract dynamic locations strictly from live venues
        const extracted = extractAvailablePlaces([], [], rawVenues, [], []);
        const mergedCities = Array.from(new Set(['All Locations', ...extracted, ...DEFAULT_CITIES.filter((c) => c !== 'All Locations')]));
        setAvailableCities(mergedCities);

        // 4. Strictly filter out non-venue workspaces (academies, coaches, tournament organizers, clubs)
        const validVenues = rawVenues.filter((v: any) => {
          if (v.bookingEnabled === false) return false;
          const vType = (v.venueType || v.type || '').toUpperCase();
          if (vType === 'ACADEMY' || vType === 'COACH' || vType === 'CLUB' || vType === 'ORGANIZER' || vType === 'ASSOCIATION' || vType === 'PERSONAL') {
            return false;
          }

          const orgUuid = String(v.organizationUuid || v.uuid || '').toLowerCase();
          const orgId = String(v.organizationId || v.id || v.orgId || '').toLowerCase();
          if (orgUuid && nonVenueOrgUuids.has(orgUuid)) return false;
          if (orgId && nonVenueOrgIds.has(orgId)) return false;

          const vName = String(v.name || '').trim().toLowerCase();
          if (vName && nonVenueOrgNames.has(vName)) return false;

          return true;
        });

        const mappedVenues: Venue[] = [];

        if (validVenues && validVenues.length > 0) {
          for (const v of validVenues) {
            if (!v.name) continue;
            let activeSlots: BookableSlot[] = [];
            let facilitiesCount = 0;
            let facilitiesList: any[] = [];

            try {
              const availability = await venueApi.getVenueAvailability(v.venueId, targetDateStr);
              const facilities = availability?.data?.facilities || [];
              facilitiesCount = facilities.length;
              facilitiesList = facilities;

              activeSlots = facilities.flatMap((facility) =>
                (facility.slots || [])
                  .filter((slot: SlotDto) => slot.isAvailable)
                  .map((slot: SlotDto) => ({
                    key: `${facility.facilityId}-${slot.startTime}-${slot.endTime}`,
                    facilityId: facility.facilityId,
                    facilityName: facility.facilityName,
                    sport: slot.sportName || 'Sport',
                    startTime: slot.startTime,
                    endTime: slot.endTime,
                    displayTime: formatSlotTime12H(slot.startTime),
                    durationMinutes: facility.slotDurationMinutes || 60,
                    price: slot.price,
                  }))
              );
            } catch (availErr) {
              console.warn(`Could not load availability for venue ${v.venueId}:`, availErr);
            }

            if (facilitiesList.length === 0 && v.venueId) {
              try {
                const facRes = await facilityApi.getFacilitiesByVenue(v.venueId);
                facilitiesList = Array.isArray(facRes?.data) ? facRes.data : Array.isArray(facRes) ? facRes : [];
                if (facilitiesList.length > 0) facilitiesCount = facilitiesList.length;
              } catch {
                // ignore
              }
            }

            // Resolve matching Court/Venue organization profile for cover banner, logo & location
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

            const lowestPrice = activeSlots.length
              ? Math.min(...activeSlots.map((slot) => slot.price))
              : (v as any).startingPrice
                ? parseInt(String((v as any).startingPrice).replace(/[^\d]/g, ''), 10) || 0
                : 0;

            const slotSports = Array.from(new Set(activeSlots.map((slot) => slot.sport).filter(Boolean)));
            const facilitySports = facilitiesList.flatMap((f: any) => {
              const sList: string[] = [];
              if (Array.isArray(f.sports)) {
                f.sports.forEach((sp: any) => {
                  if (typeof sp === 'string') sList.push(sp);
                  else if (sp?.sportName) sList.push(sp.sportName);
                  else if (sp?.name) sList.push(sp.name);
                });
              }
              if (f.sportName) sList.push(f.sportName);
              if (f.sport) sList.push(f.sport);
              return sList;
            });
            const rawOffered = (v as any).sportsOffered || orgProfile?.sportsOffered;
            const offeredSports = Array.isArray(rawOffered)
              ? rawOffered
              : typeof rawOffered === 'string'
                ? (rawOffered as string).split(',').map((s) => s.trim())
                : [];
            const allSports = Array.from(new Set([...slotSports, ...facilitySports, ...offeredSports].filter(Boolean)));

            const resolvedCity = v.city || orgProfile?.city || matchedOrg?.city || '';
            const resolvedState = v.state || orgProfile?.state || matchedOrg?.state || '';
            const resolvedAddress = v.addressLine1 || orgProfile?.address || matchedOrg?.address || '';
            const resolvedBanner = (v as any).banner || orgProfile?.banner || matchedOrg?.banner || undefined;
            const resolvedLogo = (v as any).logo || orgProfile?.logo || matchedOrg?.logo || undefined;
            const uniqueSlotTimes = Array.from(new Set(activeSlots.map((s) => s.displayTime)));

            const realCourtsCount = facilitiesCount || v.totalFacilities || 0;
            if (realCourtsCount <= 0) continue;

            mappedVenues.push({
              id: v.venueId,
              venueId: v.venueId,
              venueUuid: v.venueUuid,
              organizationUuid: resolvedOrgUuid || undefined,
              name: v.name,
              sport: allSports.join(', ') || 'Multi-Sport',
              sportsOffered: allSports.length > 0 ? allSports : ['Multi-Sport'],
              location: [resolvedAddress, resolvedCity, resolvedState].filter(Boolean).join(', ') || 'Location TBA',
              addressLine1: resolvedAddress || undefined,
              city: resolvedCity,
              state: resolvedState || undefined,
              price: lowestPrice,
              startingPrice: lowestPrice > 0 ? lowestPrice : undefined,
              courts: realCourtsCount,
              totalFacilities: realCourtsCount,
              facilities: facilitiesList,
              operatingHours: v.operatingHours,
              tags: v.amenities?.map((a) => a.amenityName) || [],
              image: v.images?.find((image) => image.isCover)?.imageUrl || v.images?.[0]?.imageUrl || (v as any).image || '',
              banner: resolvedBanner,
              logo: resolvedLogo,
              profile: orgProfile || undefined,
              slotsToday: uniqueSlotTimes.length > 0 ? uniqueSlotTimes : [],
              availableSlots: activeSlots,
            });
          }
        }

        if (!active) return;
        setVenues(mappedVenues);
      } catch (err) {
        console.warn('Unable to load live venue availability:', err);
        if (!active) return;
        setVenues([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAllDynamicData();

    return () => {
      active = false;
    };
  }, [selectedCity, selectedDateIndex, dateOptions, refreshTrigger]);

  const sportsList = [
    { id: 'all', label: 'All Sports', icon: '⚡' },
    { id: 'badminton', label: 'Badminton', icon: '🏸' },
    { id: 'tennis', label: 'Tennis', icon: '🎾' },
    { id: 'pickleball', label: 'Pickleball', icon: '🏓' },
    { id: 'football', label: 'Football / Turf', icon: '⚽' },
    { id: 'squash', label: 'Squash', icon: '🏐' },
    { id: 'cricket', label: 'Cricket', icon: '🏏' },
  ];

  const timeFilterPills = [
    { id: 'all', label: 'All Times' },
    { id: 'morning', label: '🌅 Morning (6-12)' },
    { id: 'afternoon', label: '☀️ Afternoon (12-5)' },
    { id: 'evening', label: '🌙 Evening (5-11)' },
    { id: 'wooden', label: '🪵 Wooden Courts' },
    { id: 'top_rated', label: '⭐ 4.7+ Rated' },
  ];

  // Filtered venues list
  const filteredVenues = useMemo(() => {
    return venues.filter((v) => {
      // City / Place filter
      if (selectedCity !== 'All Locations' && selectedCity !== 'All Cities') {
        if (!matchPlace(v, selectedCity)) return false;
      }

      // Sport filter
      if (selectedSport !== 'all') {
        if (
          !matchSport(v.sport, selectedSport) &&
          !matchSport(v.tags, selectedSport) &&
          !v.name.toLowerCase().includes(selectedSport.toLowerCase())
        ) {
          return false;
        }
      }

      // Time / feature pill filter
      if (timeFilter === 'wooden' && !v.tags.some((t) => t.toLowerCase().includes('wood'))) return false;
      if (timeFilter === 'morning') {
        const hasMorning = v.availableSlots.some((s) => s.displayTime.includes('AM'));
        if (!hasMorning) return false;
      }
      if (timeFilter === 'evening') {
        const hasEvening = v.availableSlots.some(
          (s) =>
            s.displayTime.includes('PM') &&
            (s.displayTime.startsWith('05') ||
              s.displayTime.startsWith('06') ||
              s.displayTime.startsWith('07') ||
              s.displayTime.startsWith('08') ||
              s.displayTime.startsWith('09') ||
              s.displayTime.startsWith('10'))
        );
        if (!hasEvening) return false;
      }

      // Search Query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        v.name.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q) ||
        v.sport.toLowerCase().includes(q) ||
        v.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [venues, selectedSport, timeFilter, searchQuery]);

  const featuredVenue = filteredVenues[0];

  const bookingFacilities = useMemo(() => {
    if (!selectedVenue) return [];

    return Array.from(
      selectedVenue.availableSlots.reduce((facilities, slot) => {
        if (!facilities.has(slot.facilityId)) {
          facilities.set(slot.facilityId, {
            id: slot.facilityId,
            name: slot.facilityName,
            sport: slot.sport,
            slots: [] as BookableSlot[],
          });
        }
        facilities.get(slot.facilityId)!.slots.push(slot);
        return facilities;
      }, new Map<number, { id: number; name: string; sport: string; slots: BookableSlot[] }>()).values()
    );
  }, [selectedVenue]);

  const selectedFacility = bookingFacilities.find((facility) => facility.id === selectedFacilityId) || bookingFacilities[0];
  const selectedFacilitySlots = selectedFacility?.slots || [];

  const handleOpenBooking = (venue: Venue, slot?: BookableSlot) => {
    const initialSlot = slot || venue.availableSlots[0] || null;
    setSelectedVenue(venue);
    setSelectedSlot(initialSlot);
    setSelectedFacilityId(initialSlot?.facilityId || null);
    setBookingSuccess(false);
    setBookingRefId('');
  };

  const handleConfirmBooking = async () => {
    if (!selectedVenue || !selectedSlot) return;
    setBookingSubmitting(true);
    try {
      const selectedDate = dateOptions[selectedDateIndex]?.dateString || new Date().toISOString().split('T')[0];

      const payload = {
        venueId: selectedVenue.id,
        venueUuid: selectedVenue.venueUuid,
        facilityId: selectedSlot.facilityId,
        bookingDate: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        durationMinutes: selectedSlot.durationMinutes,
        sportName: selectedSlot.sport,
        guestName: customerName.trim(),
        guestPhone: customerPhone.trim() || undefined,
        guestEmail: userEmail || undefined,
        baseAmount: selectedSlot.price,
        totalAmount: selectedSlot.price,
        bookingSource: 'ATHLON_APP',
        paymentStatus: 'UNPAID',
        notes: `${selectedSlot.facilityName} reservation via Athlon Marketplace`,
      };

      const res = await bookingApi.createBooking(payload);
      if (!res?.data?.bookingNumber) throw new Error('The booking service did not return a confirmation number.');
      setBookingRefId(res.data.bookingNumber);

      setBookingSuccess(true);
      setTimeout(() => {
        setSelectedVenue(null);
        setBookingSuccess(false);
        // Refresh dynamic availability
        setRefreshTrigger((prev) => prev + 1);
      }, 2500);
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - COMPACT, HIGH-END BOOKINGS FLOW
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-28 min-h-screen">
        {/* Sticky Mobile Top Header */}
        <header className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 bg-card/90 backdrop-blur-xl border-b border-border/70 safe-header">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="w-9 h-9 rounded-xl flex items-center justify-center border text-foreground/80 hover:text-foreground transition-all active:scale-95 shrink-0"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
              aria-label="Back to Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-black tracking-tight text-foreground truncate">
                  Book Courts
                </h1>
                <span className="px-1.5 py-0.2 rounded-full text-[9.5px] font-black bg-primary/12 text-primary border border-primary/25 font-mono shrink-0">
                  {filteredVenues.length}
                </span>
              </div>
              <p className="text-[10.5px] text-foreground/55 font-semibold truncate">
                Pay online or at venue
              </p>
            </div>
          </div>

          {/* Dynamic City Selector Pill */}
          <button
            onClick={() => setCityModalOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all hover:border-primary active:scale-95 shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <MapPin className="w-3 h-3 text-primary shrink-0" />
            <span className="text-foreground/90 max-w-[90px] truncate">{selectedCity}</span>
          </button>
        </header>

        <main className="w-full max-w-lg mx-auto px-3.5 flex flex-col gap-3.5 pt-3.5">
          {/* Unified Compact Filter Deck */}
          <div
            className="rounded-[22px] border p-3 shadow-xs space-y-2.5"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {/* 1. Compact Date Picker Track */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-foreground/55 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-primary" />
                  Date
                </span>
                <span className="text-[10px] font-bold text-primary">
                  {dateOptions[selectedDateIndex]?.fullDate}
                </span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
                {dateOptions.map((d, idx) => {
                  const isSelected = selectedDateIndex === idx;
                  const shortLabel = d.label === 'Tomorrow' ? 'Tom' : d.label;
                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedDateIndex(idx)}
                      className={`flex flex-col items-center justify-center min-w-[50px] py-1.5 px-2 rounded-xl border transition-all text-center shrink-0 cursor-pointer ${isSelected
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs font-black'
                          : 'text-foreground/70 hover:text-foreground'
                        }`}
                      style={{
                        backgroundColor: isSelected ? undefined : 'var(--athlon-surface)',
                        borderColor: isSelected ? undefined : 'var(--athlon-border)',
                      }}
                    >
                      <span className="text-[8.5px] font-bold uppercase tracking-wider opacity-80">
                        {shortLabel}
                      </span>
                      <span className="text-xs font-black font-mono leading-tight mt-0.5">
                        {d.dayNum}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Search Input + View Switcher */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search venue, area, sport..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl border text-xs font-medium outline-none focus:border-primary transition-all text-foreground placeholder:text-foreground/45"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground p-0.5"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Compact View Mode Toggle */}
              <div
                className="flex items-center p-0.5 rounded-full border shrink-0"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <button
                  onClick={() => setViewMode('grid')}
                  title="Card View"
                  aria-label="Card View"
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${viewMode === 'grid'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/55 hover:text-foreground'
                    }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  title="Compact List View"
                  aria-label="Compact List View"
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${viewMode === 'list'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/55 hover:text-foreground'
                    }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('carousel')}
                  title="Slide View"
                  aria-label="Slide View"
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${viewMode === 'carousel'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/55 hover:text-foreground'
                    }`}
                >
                  <GalleryHorizontal className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 3. Sport Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
              {sportsList.map((s) => {
                const isSelected = selectedSport === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSport(s.id)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 transition-all cursor-pointer border ${isSelected
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs font-black'
                        : 'text-foreground/70 hover:text-foreground'
                      }`}
                    style={{
                      backgroundColor: isSelected ? undefined : 'var(--athlon-surface)',
                      borderColor: isSelected ? undefined : 'var(--athlon-border)',
                    }}
                  >
                    <span className="text-xs">{s.icon}</span>
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 4. Time Period Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
              {timeFilterPills.map((t) => {
                const isSelected = timeFilter === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTimeFilter(t.id)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 transition-all border cursor-pointer ${isSelected
                        ? 'bg-primary/15 text-primary border-primary/40 font-black'
                        : 'text-foreground/60 hover:text-foreground'
                      }`}
                    style={{
                      backgroundColor: isSelected ? undefined : 'var(--athlon-surface)',
                      borderColor: isSelected ? undefined : 'var(--athlon-border)',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Venues Content List */}
          <div className="flex flex-col gap-3.5">
            {loading ? (
              <div className="py-16 text-center space-y-3">
                <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" />
                <p className="text-[11px] font-bold uppercase tracking-widest text-foreground/45">
                  Loading Live Venues &amp; Slots...
                </p>
              </div>
            ) : filteredVenues.length === 0 ? (
              <div
                className="py-10 px-4 text-center rounded-[22px] border flex flex-col items-center justify-center space-y-3"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    No Courts Available
                  </h3>
                  <p className="text-[11.5px] text-foreground/55 mt-1 max-w-xs mx-auto leading-relaxed">
                    No open slots match your current sport, date, and time filters.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedSport('all');
                    setTimeFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-black shadow-xs transition-all"
                >
                  Reset Filters
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              /* ── 1. CARD VIEW (Links directly to /venues/[venueUuid]) ── */
              <div className="space-y-4">
                {filteredVenues.map((venue) => (
                  <VenueMarketplaceCard
                    key={venue.id}
                    venue={venue}
                    className="shadow-md"
                  />
                ))}
              </div>
            ) : viewMode === 'list' ? (
              /* ── 2. LIST VIEW (Compact Rows -> /venues/[venueUuid]) ── */
              <div className="space-y-2.5">
                {filteredVenues.map((venue) => (
                  <VenueMarketplaceCard
                    key={venue.id}
                    venue={venue}
                    variant="compact"
                  />
                ))}
              </div>
            ) : (
              /* ── 3. HORIZONTAL SLIDE VIEW (-> /venues/[venueUuid]) ── */
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-foreground/70">
                    Sports Centers ({filteredVenues.length})
                  </span>
                  <span className="text-[9.5px] font-bold text-foreground/45 uppercase tracking-widest flex items-center gap-0.5">
                    Swipe <ArrowRight className="w-2.5 h-2.5" />
                  </span>
                </div>

                <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x snap-mandatory scroll-px-3.5 hide-scrollbar -mx-3.5 px-3.5">
                  {filteredVenues.map((venue) => (
                    <div
                      key={venue.id}
                      className="snap-start shrink-0 w-[88vw] max-w-[360px]"
                    >
                      <VenueMarketplaceCard
                        venue={venue}
                        className="h-full shadow-md"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* ── Interactive Booking Bottom Sheet / Modal ── */}
        {selectedVenue && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
            <div
              className="w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] border p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[90vh] overflow-y-auto"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
                <div>
                  <h3 className="text-sm font-black text-foreground">{selectedVenue.name}</h3>
                  <p className="text-[10.5px] text-foreground/50">
                    {dateOptions[selectedDateIndex]?.fullDate}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedVenue(null)}
                  className="w-8 h-8 rounded-full border flex items-center justify-center text-foreground/60 hover:text-foreground transition-all"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {bookingSuccess ? (
                <div className="py-8 text-center space-y-3 animate-in zoom-in-95 duration-200">
                  <div className="w-14 h-14 rounded-full bg-primary/20 border border-primary text-primary flex items-center justify-center mx-auto shadow-lg shadow-primary/20">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="text-base font-black text-foreground">Court Slot Reserved!</h4>
                  <p className="text-xs text-foreground/60 max-w-xs mx-auto">
                    Your booking for <span className="text-primary font-bold">{selectedSlot?.facilityName}</span> at <span className="text-primary font-bold">{selectedSlot?.displayTime}</span> has been confirmed.
                  </p>
                  {bookingRefId && (
                    <div className="inline-block px-3 py-1 rounded-xl bg-primary/10 border border-primary/25 text-primary text-xs font-mono font-bold">
                      Ref: #{bookingRefId}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl border p-3 space-y-3" style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10.5px] font-black uppercase tracking-wider text-foreground/60">1. Choose a facility</p>
                        <p className="text-[10px] text-foreground/45 mt-0.5">Only its live available slots are shown below.</p>
                      </div>
                      <span className="text-[9px] font-black rounded-full bg-primary/15 text-primary px-2 py-1">{bookingFacilities.length} available</span>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
                      {bookingFacilities.map((facility) => {
                        const isFacilityChosen = selectedFacility?.id === facility.id;
                        return (
                          <button
                            key={facility.id}
                            onClick={() => {
                              setSelectedFacilityId(facility.id);
                              setSelectedSlot(facility.slots[0] || null);
                            }}
                            className={`min-w-[132px] text-left rounded-xl border px-3 py-2.5 transition-all ${isFacilityChosen
                                ? 'bg-primary text-black border-primary shadow-md shadow-primary/20'
                                : 'text-foreground/75 hover:border-primary/50'
                              }`}
                            style={{
                              backgroundColor: isFacilityChosen ? undefined : 'var(--athlon-card)',
                              borderColor: isFacilityChosen ? undefined : 'var(--athlon-border)',
                            }}
                          >
                            <span className="block text-[11px] font-black truncate">{facility.name}</span>
                            <span className={`block text-[9px] mt-0.5 ${isFacilityChosen ? 'text-black/65' : 'text-foreground/45'}`}>
                              {facility.sport} · {facility.slots.length} slots
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-black uppercase tracking-wider text-foreground/60">
                        2. Choose a time
                      </span>
                      {selectedFacility && <span className="text-[10px] font-bold text-primary truncate max-w-[55%]">{selectedFacility.name}</span>}
                    </div>
                    {selectedFacilitySlots.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-foreground/15 px-3 py-5 text-center text-xs text-foreground/50">
                        No open slots are available for this facility on the selected date.
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {selectedFacilitySlots.map((slot) => {
                          const isSlotChosen = selectedSlot?.key === slot.key;
                          return (
                            <button
                              key={slot.key}
                              onClick={() => setSelectedSlot(slot)}
                              className={`py-2.5 px-1 rounded-xl border text-[11px] font-mono font-bold text-center transition-all ${isSlotChosen
                                  ? 'bg-primary text-black border-primary shadow-sm font-black'
                                  : 'text-foreground/70 hover:bg-white/5'
                                }`}
                              style={{
                                backgroundColor: isSlotChosen ? undefined : 'var(--athlon-surface)',
                                borderColor: isSlotChosen ? undefined : 'var(--athlon-border)',
                              }}
                            >
                              <span className="block">{slot.displayTime}</span>
                              <span className="block text-[8px] opacity-70 mt-0.5">₹{slot.price}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Customer Information Form */}
                  <div className="space-y-2 pt-1 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-foreground/60">
                      3. Player Details
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="relative">
                        <User className="w-3.5 h-3.5 text-foreground/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Your Name"
                          className="w-full pl-8 pr-2.5 py-2 rounded-xl border text-xs font-medium outline-none focus:border-primary"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                            color: 'var(--athlon-text)',
                          }}
                        />
                      </div>

                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-foreground/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="Phone Number"
                          className="w-full pl-8 pr-2.5 py-2 rounded-xl border text-xs font-medium outline-none focus:border-primary"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                            color: 'var(--athlon-text)',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Summary & Price */}
                  <div
                    className="p-3 rounded-2xl border space-y-2 text-xs"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="flex items-center justify-between text-foreground/70">
                      <span>{selectedSlot?.facilityName || 'Facility'} · {selectedSlot?.displayTime || 'Select a slot'}</span>
                      <span className="font-mono font-bold">₹{selectedSlot?.price || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-foreground/70">
                      <span>Convenience Fee:</span>
                      <span className="text-primary font-bold uppercase">FREE</span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-foreground/10 text-sm font-black text-foreground">
                      <span>Total Amount:</span>
                      <span className="text-primary font-mono text-base">₹{selectedSlot?.price || 0}</span>
                    </div>
                  </div>

                  {/* Confirm CTA */}
                  <button
                    onClick={handleConfirmBooking}
                    disabled={bookingSubmitting || !selectedSlot || !customerName.trim()}
                    className="w-full py-3 rounded-xl bg-primary text-black font-black text-xs shadow-lg shadow-primary/20 hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {bookingSubmitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Confirm Booking ({selectedSlot?.facilityName} • {selectedSlot?.displayTime})</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* City Selector Modal */}
        {cityModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
            <div
              className="w-full max-w-xs rounded-3xl border p-4 space-y-3 shadow-2xl"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-primary">
                  <MapPin className="w-4 h-4" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Select City</h3>
                </div>
                <button
                  onClick={() => setCityModalOpen(false)}
                  className="p-1 rounded-lg border text-foreground/60 hover:text-foreground"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 max-h-64 overflow-y-auto">
                {availableCities.map((city) => {
                  const isCitySelected = selectedCity === city;
                  return (
                    <button
                      key={city}
                      onClick={() => {
                        setSelectedCity(city);
                        setCityModalOpen(false);
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${isCitySelected
                          ? 'bg-primary text-black border-primary shadow-sm font-black'
                          : 'text-foreground/75 hover:bg-white/5'
                        }`}
                      style={{
                        backgroundColor: isCitySelected ? undefined : 'var(--athlon-surface)',
                        borderColor: isCitySelected ? undefined : 'var(--athlon-border)',
                      }}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Mobile Floating Pill Bottom Navigation */}
        <FloatingBottomNav
          zIndexClass="z-40"
          leftItems={[
            { label: 'Home', href: '/', iconType: 'home', active: false },
            { label: 'Events', href: '/tournaments', iconType: 'tournaments', active: false },
          ]}
          rightItems={[
            { label: 'Academy', href: '/academies', iconType: 'academies', active: false },
            { label: 'Profile', href: isAuthenticated ? '/home' : '/login', iconType: 'profile', active: false },
          ]}
        />
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block">
        {/* Desktop Top Navbar */}
        <header
          className="sticky top-0 z-50 w-full border-b backdrop-blur-xl bg-background/85 transition-all duration-300"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 group">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center text-primary group-hover:scale-105 transition-transform shadow-lg"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  border: '1px solid var(--athlon-border)',
                  boxShadow: '0 0 20px var(--athlon-primary-soft)',
                }}
              >
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-foreground leading-none">
                  ATHLON
                </span>
                <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-primary leading-tight mt-0.5">
                  Court Reservations
                </span>
              </div>
            </Link>

            <nav className="flex items-center gap-1 bg-surface/40 p-1.5 rounded-2xl border border-foreground/5 backdrop-blur-md">
              <Link
                href="/"
                className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
              >
                <Home className="w-4 h-4 text-primary" />
                <span>Home</span>
              </Link>

              <Link
                href="/tournaments"
                className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
              >
                <Trophy className="w-4 h-4 text-primary" />
                <span>Tournaments</span>
              </Link>

              <Link
                href="/academies"
                className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
              >
                <Building2 className="w-4 h-4 text-primary" />
                <span>Academies</span>
              </Link>

              <Link
                href="/bookings"
                className="px-4 py-2 rounded-xl text-sm font-black bg-primary text-black transition-all flex items-center gap-2 shadow-sm"
              >
                <Calendar className="w-4 h-4 text-black" />
                <span>Book Courts</span>
              </Link>
            </nav>

            <div className="flex items-center gap-3">
              {/* City Pill */}
              <button
                onClick={() => setCityModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border hover:border-primary transition-all"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span>{selectedCity}</span>
              </button>

              {isAuthenticated ? (
                <Link
                  href="/home"
                  className="flex items-center gap-2 bg-primary text-black text-sm font-black px-5 py-2.5 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
                  style={{ boxShadow: '0 4px 20px var(--athlon-primary-glow)' }}
                >
                  <span>Go to App</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <div className="flex items-center gap-3">
                  <Link
                    href="/login"
                    className="text-sm font-bold px-4 py-2 rounded-xl text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all"
                  >
                    Log In
                  </Link>

                  <Link
                    href="/login"
                    className="flex items-center gap-1.5 bg-primary text-black text-sm font-black px-5 py-2.5 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
                    style={{ boxShadow: '0 4px 20px var(--athlon-primary-glow)' }}
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section
          className="relative w-full border-b overflow-hidden py-12 px-6 lg:px-8"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                <Sparkles className="w-3.5 h-3.5" /> Instant Court Booking
              </span>
              <h2 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight">
                Reserve Verified Sports Courts in Real-Time
              </h2>
              <p className="text-sm text-foreground/60">
                Choose your sport, select an open time slot, and lock in your reservation with zero hassle in {selectedCity}.
              </p>
            </div>

            {/* Desktop Quick Date & Sport Toolbar */}
            <div
              className="p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              {/* Date Pills */}
              <div className="flex items-center gap-2 overflow-x-auto">
                {dateOptions.map((d, idx) => {
                  const isSelected = selectedDateIndex === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedDateIndex(idx)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${isSelected
                          ? 'bg-primary text-black border-primary font-black shadow-sm'
                          : 'border-transparent text-foreground/70 hover:bg-white/5'
                        }`}
                    >
                      {d.label} ({d.dayNum} {d.monthName})
                    </button>
                  );
                })}
              </div>

              {/* Sport Filter */}
              <div className="flex items-center gap-2">
                {sportsList.map((s) => {
                  const isSelected = selectedSport === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSport(s.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${isSelected
                          ? 'bg-primary text-black border-primary font-black'
                          : 'border-transparent text-foreground/70 hover:bg-white/5'
                        }`}
                    >
                      {s.icon} {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Desktop Venues Grid */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVenues.map((venue) => (
              <VenueMarketplaceCard
                key={venue.id}
                venue={venue}
                className="h-full shadow-lg"
              />
            ))}
          </div>
        </main>
      </div>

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
