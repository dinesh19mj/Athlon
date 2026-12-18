'use client';

import React, { useState, useEffect } from 'react';
import {
  Clock,
  CheckCircle2,
  Sparkles,
  Shield,
  Save,
  Plus,
  Check,
  Zap,
  RotateCcw,
  Copy,
  Info,
  CalendarCheck2,
  Calendar,
  Layers,
  FileText,
  SlidersHorizontal,
  ChevronRight,
  Flame,
  CheckCheck,
  AlertCircle,
} from 'lucide-react';
import {
  venueApi,
  VenueDto,
  VenueType,
  VenueStatus,
} from '@/lib/api/venue';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';

interface VenueProfileEditorProps {
  orgId: string;
}

interface AmenityDef {
  id: string;
  label: string;
  category: 'Court' | 'Facility' | 'Convenience' | 'Safety';
  iconEmoji: string;
}

const ALL_AMENITIES: AmenityDef[] = [
  { id: 'Floodlights', label: 'Floodlights / Night Play', category: 'Court', iconEmoji: '💡' },
  { id: 'Air Conditioned', label: 'Air Conditioned Arena', category: 'Court', iconEmoji: '❄️' },
  { id: 'Changing Rooms', label: 'Changing Rooms', category: 'Facility', iconEmoji: '🚪' },
  { id: 'Showers', label: 'Hot & Cold Showers', category: 'Facility', iconEmoji: '🚿' },
  { id: 'Locker Rooms', label: 'Secure Locker Rooms', category: 'Facility', iconEmoji: '🔐' },
  { id: 'Drinking Water', label: 'RO Drinking Water', category: 'Facility', iconEmoji: '💧' },
  { id: 'Parking', label: 'Vehicle Parking', category: 'Convenience', iconEmoji: '🚗' },
  { id: 'Pro Shop / Equipment Rental', label: 'Pro Shop & Rentals', category: 'Convenience', iconEmoji: '🏸' },
  { id: 'Refreshments / Cafeteria', label: 'Cafeteria & Drinks', category: 'Convenience', iconEmoji: '☕' },
  { id: 'First Aid / Physio', label: 'First Aid & Physio', category: 'Safety', iconEmoji: '🩹' },
  { id: 'Spectator Seating', label: 'Viewing Gallery', category: 'Facility', iconEmoji: '🏟️' },
  { id: 'Wi-Fi', label: 'High-speed Wi-Fi', category: 'Convenience', iconEmoji: '📶' },
  { id: 'CCTV Surveillance', label: '24/7 CCTV Security', category: 'Safety', iconEmoji: '📹' },
];

const DAYS_OF_WEEK = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

const DAY_SHORT_LABELS: Record<string, { short: string; mini: string }> = {
  MONDAY: { short: 'Mon', mini: 'M' },
  TUESDAY: { short: 'Tue', mini: 'T' },
  WEDNESDAY: { short: 'Wed', mini: 'W' },
  THURSDAY: { short: 'Thu', mini: 'T' },
  FRIDAY: { short: 'Fri', mini: 'F' },
  SATURDAY: { short: 'Sat', mini: 'S' },
  SUNDAY: { short: 'Sun', mini: 'S' },
};

export function VenueProfileEditor({ orgId }: VenueProfileEditorProps) {
  const { getActiveOrganization, organizations } = useWorkspaceStore();
  const org = getActiveOrganization() || organizations.find((o) => o.id === orgId);

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Mobile Active Sub-tab View ('amenities' | 'hours' | 'policies')
  const [mobileSubTab, setMobileSubTab] = useState<'amenities' | 'hours' | 'policies'>('amenities');
  const [amenityCategoryFilter, setAmenityCategoryFilter] = useState<'ALL' | 'Court' | 'Facility' | 'Convenience' | 'Safety'>('ALL');

  // Selected Amenities
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'Floodlights',
    'Drinking Water',
    'Changing Rooms',
    'Parking',
  ]);

  // Operating Hours
  const [operatingHours, setOperatingHours] = useState<
    { dayOfWeek: string; openingTime: string; closingTime: string; isClosed: boolean }[]
  >(
    DAYS_OF_WEEK.map((d) => ({
      dayOfWeek: d,
      openingTime: '06:00',
      closingTime: '23:00',
      isClosed: false,
    }))
  );

  // Guidelines & Policies
  const [rules, setRules] = useState('');
  const [cancellationPolicy, setCancellationPolicy] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const orgVenues = await venueApi.getVenuesByOrganization(orgId);
        if (orgVenues?.success && orgVenues.data && orgVenues.data.length > 0) {
          const v = orgVenues.data[0];
          setVenue(v);
          setRules(v.rulesAndRegulations || '');
          setCancellationPolicy(v.cancellationPolicy || '');
          if (v.amenities && v.amenities.length > 0) {
            setSelectedAmenities(v.amenities.map((a) => a.amenityName));
          }
          if (v.operatingHours && v.operatingHours.length > 0) {
            setOperatingHours(
              DAYS_OF_WEEK.map((day) => {
                const existing = v.operatingHours?.find(
                  (h) => h.dayOfWeek.toUpperCase() === day.toUpperCase()
                );
                return {
                  dayOfWeek: day,
                  openingTime: existing?.openingTime?.slice(0, 5) || '06:00',
                  closingTime: existing?.closingTime?.slice(0, 5) || '23:00',
                  isClosed: existing?.isClosed || false,
                };
              })
            );
          }
        }
      } catch (err) {
        console.error('Failed to load venue profile:', err);
      } finally {
        setLoading(false);
      }
    }
    if (orgId) {
      loadData();
    }
  }, [orgId]);

  const toggleAmenity = (amenityId: string) => {
    if (selectedAmenities.includes(amenityId)) {
      setSelectedAmenities(selectedAmenities.filter((a) => a !== amenityId));
    } else {
      setSelectedAmenities([...selectedAmenities, amenityId]);
    }
  };

  const handleHourChange = (index: number, field: string, value: any) => {
    const updated = [...operatingHours];
    updated[index] = { ...updated[index], [field]: value };
    setOperatingHours(updated);
  };

  // Quick Batch Actions
  const applyMondayToAllWeekdays = () => {
    const mon = operatingHours[0];
    const updated = operatingHours.map((h, i) => {
      if (i < 5) {
        return { ...h, openingTime: mon.openingTime, closingTime: mon.closingTime, isClosed: mon.isClosed };
      }
      return h;
    });
    setOperatingHours(updated);
  };

  const setAllHoursStandard = (open: string, close: string) => {
    const updated = operatingHours.map((h) => ({
      ...h,
      openingTime: open,
      closingTime: close,
      isClosed: false,
    }));
    setOperatingHours(updated);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setSaving(true);
      setSavedSuccess(false);
      setErrorMessage(null);

      const payload = {
        name: venue?.name || org?.name || 'Sports Venue',
        description: venue?.description || '',
        venueType: venue?.venueType || ('MIXED' as VenueType),
        addressLine1: venue?.addressLine1 || '',
        addressLine2: venue?.addressLine2 || '',
        city: venue?.city || '',
        state: venue?.state || '',
        postalCode: venue?.postalCode || '',
        contactNumber: venue?.contactNumber || '',
        email: venue?.email || '',
        rulesAndRegulations: rules.trim(),
        cancellationPolicy: cancellationPolicy.trim(),
        amenityNames: selectedAmenities,
        operatingHours: operatingHours.map((h) => ({
          dayOfWeek: h.dayOfWeek,
          openingTime: h.isClosed ? '00:00' : `${h.openingTime}:00`,
          closingTime: h.isClosed ? '00:00' : `${h.closingTime}:00`,
          isClosed: h.isClosed,
        })),
      };

      let res;
      if (venue?.venueUuid) {
        res = await venueApi.updateVenue(venue.venueUuid, payload);
      } else {
        res = await venueApi.createVenue({
          organizationUuid: orgId,
          status: 'ACTIVE' as VenueStatus,
          bookingEnabled: true,
          ...payload,
        });
      }

      if (res?.success && res.data) {
        setVenue(res.data);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3500);
      } else {
        setErrorMessage(res?.message || 'Failed to update venue amenities and operating hours.');
      }
    } catch (err: any) {
      console.error('Failed to save venue:', err);
      setErrorMessage(err?.message || 'An error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center rounded-3xl bg-card border border-border space-y-3">
        <Clock className="w-8 h-8 text-primary animate-spin mx-auto" />
        <p className="text-xs font-bold text-foreground/60">Loading venue amenities & operating hours...</p>
      </div>
    );
  }

  const openDaysCount = operatingHours.filter((h) => !h.isClosed).length;
  const firstOpenDay = operatingHours.find((h) => !h.isClosed) || operatingHours[0];
  const formatCompactTime12H = (timeStr?: string) => {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    let h = parseInt(hStr, 10);
    const m = parseInt(mStr || '0', 10);
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return m > 0 ? `${h}:${String(m).padStart(2, '0')} ${ampm}` : `${h} ${ampm}`;
  };
  const formattedHoursRange = firstOpenDay
    ? `${formatCompactTime12H(firstOpenDay.openingTime)}–${formatCompactTime12H(firstOpenDay.closingTime)}`
    : 'Closed';
  const filteredAmenities = amenityCategoryFilter === 'ALL'
    ? ALL_AMENITIES
    : ALL_AMENITIES.filter((a) => a.category === amenityCategoryFilter);

  return (
    <div className="w-full">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE ONLY VIEW (md:hidden) — ULTRA STYLISH APP-LIKE EXPERIENCE
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden space-y-3.5 pb-20">
        {/* Compact Summary & Save Header Card */}
        <div
          className="rounded-[22px] p-4 border shadow-sm space-y-3"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Row 1: Title + Compact Status + Save CTA */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-black text-foreground tracking-tight truncate">
                  Venue Setup
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[9px] font-black uppercase tracking-wider shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {openDaysCount}/7 Days
                </span>
              </div>
              <p className="text-[11px] text-foreground/55 font-medium mt-0.5 leading-snug">
                Amenities, timings &amp; court rules
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 active:scale-95 transition-all shadow-sm shadow-primary/25 disabled:opacity-50 shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>

          {/* Row 2: Crisp 3-Col Summary Strip (Zero truncation) */}
          <div className="grid grid-cols-3 gap-2">
            <div
              className="px-2.5 py-2 rounded-xl border text-center"
              style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="text-xs font-black font-mono text-foreground">{selectedAmenities.length}</div>
              <div className="text-[9px] font-bold text-foreground/50 uppercase tracking-wider mt-0.5">Amenities</div>
            </div>
            <div
              className="px-2 py-2 rounded-xl border text-center"
              style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="text-[11px] font-black font-mono text-primary whitespace-nowrap">
                {formattedHoursRange}
              </div>
              <div className="text-[9px] font-bold text-foreground/50 uppercase tracking-wider mt-0.5">Hours</div>
            </div>
            <div
              className="px-2.5 py-2 rounded-xl border text-center"
              style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="text-xs font-black text-foreground">
                {rules ? 'Custom' : 'Standard'}
              </div>
              <div className="text-[9px] font-bold text-foreground/50 uppercase tracking-wider mt-0.5">Rules</div>
            </div>
          </div>
        </div>

        {/* Feedback Messages on Mobile */}
        {savedSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Amenities, hours &amp; rules saved successfully!</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ── Balanced 3-Column Segmented Sub-Tab Switcher ── */}
        <div
          className="p-1 rounded-2xl border grid grid-cols-3 gap-1"
          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
        >
          <button
            type="button"
            onClick={() => setMobileSubTab('amenities')}
            className={`py-2 px-2 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1 cursor-pointer ${mobileSubTab === 'amenities'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
              }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Amenities</span>
            <span
              className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono font-bold ${mobileSubTab === 'amenities'
                  ? 'bg-black/15 text-primary-foreground'
                  : 'bg-foreground/10 text-foreground/60'
                }`}
            >
              {selectedAmenities.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileSubTab('hours')}
            className={`py-2 px-2 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${mobileSubTab === 'hours'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
              }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Hours</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileSubTab('policies')}
            className={`py-2 px-2 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${mobileSubTab === 'policies'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
              }`}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>Rules</span>
          </button>
        </div>

        {/* ── SECTION A: MOBILE AMENITIES ── */}
        {mobileSubTab === 'amenities' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
              {(['ALL', 'Court', 'Facility', 'Convenience', 'Safety'] as const).map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setAmenityCategoryFilter(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border active:scale-95 cursor-pointer ${amenityCategoryFilter === cat
                      ? 'bg-primary/15 text-primary border-primary/40 font-black'
                      : 'text-foreground/65 hover:text-foreground'
                    }`}
                  style={{
                    backgroundColor: amenityCategoryFilter === cat ? undefined : 'var(--athlon-card)',
                    borderColor: amenityCategoryFilter === cat ? undefined : 'var(--athlon-border)',
                  }}
                >
                  {cat === 'ALL' ? 'All' : cat}
                </button>
              ))}
            </div>

            {/* Compact 2-Column Amenity Toggle Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {filteredAmenities.map((amenity) => {
                const isSelected = selectedAmenities.includes(amenity.id);
                return (
                  <button
                    type="button"
                    key={amenity.id}
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between gap-2.5 transition-all active:scale-[0.98] cursor-pointer ${isSelected
                        ? 'shadow-sm'
                        : 'opacity-80 hover:opacity-100'
                      }`}
                    style={{
                      backgroundColor: isSelected ? 'var(--athlon-surface)' : 'var(--athlon-card)',
                      borderColor: isSelected ? 'var(--athlon-primary)' : 'var(--athlon-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 border ${isSelected
                            ? 'bg-primary/15 border-primary/30'
                            : 'bg-surface border-border/60'
                          }`}
                      >
                        {amenity.iconEmoji}
                      </div>

                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${isSelected
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'border border-foreground/20 text-transparent'
                          }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <span className="block text-[11.5px] font-black text-foreground leading-snug line-clamp-2">
                        {amenity.label}
                      </span>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-foreground/45 block mt-0.5">
                        {amenity.category}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SECTION B: MOBILE OPERATING HOURS ── */}
        {mobileSubTab === 'hours' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            {/* Quick Batch Actions Card */}
            <div
              className="p-3 rounded-[20px] border space-y-2 shadow-xs"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                  Quick Tools
                </span>
                <span className="text-[10px] font-bold text-primary">
                  {openDaysCount}/7 Open
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={applyMondayToAllWeekdays}
                  className="h-9 px-3 rounded-xl text-[11px] font-bold border bg-surface hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <Copy className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate">Mon → Fri</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAllHoursStandard('06:00', '23:00')}
                  className="h-9 px-3 rounded-xl text-[11px] font-bold border bg-surface hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate">All 6 AM – 11 PM</span>
                </button>
              </div>
            </div>

            {/* 7-Day Operating Schedule List */}
            <div className="space-y-2">
              {operatingHours.map((hour, idx) => {
                const dayMeta = DAY_SHORT_LABELS[hour.dayOfWeek] || {
                  short: hour.dayOfWeek.slice(0, 3),
                  mini: hour.dayOfWeek.charAt(0),
                };
                const dayTitle =
                  hour.dayOfWeek.charAt(0) + hour.dayOfWeek.slice(1).toLowerCase();

                return (
                  <div
                    key={hour.dayOfWeek}
                    className={`p-3 rounded-[20px] border transition-all ${hour.isClosed
                        ? 'opacity-65 border-dashed bg-surface/40'
                        : 'shadow-xs'
                      }`}
                    style={{
                      backgroundColor: hour.isClosed ? undefined : 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    {/* Row 1: Day Identity + Status + Toggle */}
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-black uppercase shrink-0 ${hour.isClosed
                              ? 'bg-foreground/10 text-muted-foreground'
                              : 'bg-primary/12 text-primary border border-primary/25'
                            }`}
                        >
                          {dayMeta.mini}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-foreground truncate">
                              {dayTitle}
                            </span>
                            {hour.isClosed ? (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                                Closed
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono font-semibold text-muted-foreground">
                                {formatCompactTime12H(hour.openingTime)}–{formatCompactTime12H(hour.closingTime)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Open / Closed Toggle Switch */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!hour.isClosed}
                        aria-label={`Toggle ${dayTitle}`}
                        onClick={() => handleHourChange(idx, 'isClosed', !hour.isClosed)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors relative shrink-0 cursor-pointer ${!hour.isClosed ? 'bg-primary' : 'bg-foreground/20'
                          }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${!hour.isClosed ? 'translate-x-5' : 'translate-x-0'
                            }`}
                        />
                      </button>
                    </div>

                    {/* Row 2: Clean 2-Column Time Inputs (Never Overflows) */}
                    {!hour.isClosed && (
                      <div className="mt-2.5 pt-2.5 border-t border-border/60 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                        <label className="flex flex-col gap-1 min-w-0">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                            Opens
                          </span>
                          <input
                            type="time"
                            value={hour.openingTime}
                            onChange={(e) => handleHourChange(idx, 'openingTime', e.target.value)}
                            className="w-full min-w-0 h-9 px-2.5 rounded-xl border text-xs font-mono font-bold text-foreground outline-none focus:border-primary text-center"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          />
                        </label>

                        <span className="text-xs text-muted-foreground font-bold pt-4">→</span>

                        <label className="flex flex-col gap-1 min-w-0">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                            Closes
                          </span>
                          <input
                            type="time"
                            value={hour.closingTime}
                            onChange={(e) => handleHourChange(idx, 'closingTime', e.target.value)}
                            className="w-full min-w-0 h-9 px-2.5 rounded-xl border text-xs font-mono font-bold text-foreground outline-none focus:border-primary text-center"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SECTION C: MOBILE RULES & POLICIES ── */}
        {mobileSubTab === 'policies' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div
              className="p-4 rounded-3xl border space-y-3"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-black uppercase text-foreground">Court Rules &amp; Footwear</h3>
              </div>
              <textarea
                rows={3}
                placeholder="e.g. Non-marking gum sole shoes mandatory. Outside food not permitted on courts."
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                className="w-full p-3 rounded-2xl border text-xs font-medium text-foreground outline-none focus:border-primary resize-none leading-relaxed"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              />
            </div>

            <div
              className="p-4 rounded-3xl border space-y-3"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-black uppercase text-foreground">Cancellation &amp; Refund Terms</h3>
              </div>
              <textarea
                rows={3}
                placeholder="e.g. Cancellations allowed up to 4 hours prior to slot for 100% wallet credit."
                value={cancellationPolicy}
                onChange={(e) => setCancellationPolicy(e.target.value)}
                className="w-full p-3 rounded-2xl border text-xs font-medium text-foreground outline-none focus:border-primary resize-none leading-relaxed"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP ONLY VIEW (hidden md:block) — 100% UNTOUCHED ORIGINAL LAYOUT
         ══════════════════════════════════════════════════════════════════════ */}
      <form onSubmit={handleSave} className="hidden md:block space-y-6">
        {/* Status Banner */}
        <div
          className="p-5 rounded-3xl border relative overflow-hidden bg-card shadow-sm flex items-center justify-between gap-4"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-foreground uppercase tracking-wider">
                  Venue Amenities &amp; Operating Hours
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {openDaysCount} Days Active / Wk
                </span>
              </div>
              <p className="text-xs text-foreground/55 mt-0.5">
                General organization info, name, address, and contact details are managed in{' '}
                <span className="font-bold text-primary">Organization Profile</span>.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-2xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-50 active:scale-95 transition-all shrink-0"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>

        {savedSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Venue amenities and weekly operating hours updated successfully!</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <Shield className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. Venue Amenities Management */}
        <div
          className="p-6 rounded-3xl border bg-card/60 space-y-4 shadow-sm"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
                Venue Amenities &amp; Court Features ({selectedAmenities.length} selected)
              </h3>
            </div>
            <span className="text-[11px] text-foreground/50 font-medium">
              Click to toggle amenities displayed to players during court bookings.
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {ALL_AMENITIES.map((amenity) => {
              const isSelected = selectedAmenities.includes(amenity.id);
              return (
                <button
                  type="button"
                  key={amenity.id}
                  onClick={() => toggleAmenity(amenity.id)}
                  className={`p-3 rounded-2xl text-left text-xs font-bold transition-all border flex items-center justify-between gap-2 active:scale-[0.98] ${isSelected
                      ? 'bg-primary/15 text-primary border-primary/50 shadow-sm shadow-primary/10'
                      : 'bg-background/80 border-border text-foreground/70 hover:text-foreground hover:bg-foreground/5'
                    }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-primary text-black font-black' : 'bg-foreground/10 text-foreground/60'
                        }`}
                    >
                      {isSelected ? <Check className="w-4 h-4 stroke-[3]" /> : <Plus className="w-3.5 h-3.5" />}
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate">{amenity.label}</span>
                      <span className="text-[10px] text-foreground/40 uppercase font-mono block">{amenity.category}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Weekly Operating Hours Schedule */}
        <div
          className="p-6 rounded-3xl border bg-card/60 space-y-4 shadow-sm"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
                Weekly Operating Schedule
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={applyMondayToAllWeekdays}
                className="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold text-foreground/80 hover:text-primary hover:bg-foreground/5 transition-all flex items-center gap-1 active:scale-95"
                style={{ borderColor: 'var(--athlon-border)' }}
                title="Copy Monday hours to Tuesday through Friday"
              >
                <Copy className="w-3 h-3 text-primary" />
                <span>Copy Mon to Fri</span>
              </button>

              <button
                type="button"
                onClick={() => setAllHoursStandard('06:00', '23:00')}
                className="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold text-foreground/80 hover:text-primary hover:bg-foreground/5 transition-all flex items-center gap-1 active:scale-95"
                style={{ borderColor: 'var(--athlon-border)' }}
                title="Set standard 6:00 AM to 11:00 PM for all days"
              >
                <Zap className="w-3 h-3 text-primary" />
                <span>6 AM – 11 PM All</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {operatingHours.map((hour, idx) => (
              <div
                key={hour.dayOfWeek}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${hour.isClosed ? 'bg-background/40 opacity-60 border-dashed' : 'bg-background border-border'
                  }`}
              >
                <div className="flex items-center gap-2 w-36">
                  <CalendarCheck2 className={`w-4 h-4 ${hour.isClosed ? 'text-foreground/30' : 'text-primary'}`} />
                  <span className="text-xs font-black uppercase tracking-wider text-foreground">
                    {hour.dayOfWeek}
                  </span>
                </div>

                {!hour.isClosed ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] uppercase font-bold text-foreground/40">Open</span>
                      <input
                        type="time"
                        value={hour.openingTime}
                        onChange={(e) => handleHourChange(idx, 'openingTime', e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-surface border border-border text-xs font-mono font-bold text-foreground outline-none focus:border-primary"
                      />
                    </div>
                    <span className="text-xs text-foreground/40 font-bold px-1">–</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] uppercase font-bold text-foreground/40">Close</span>
                      <input
                        type="time"
                        value={hour.closingTime}
                        onChange={(e) => handleHourChange(idx, 'closingTime', e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-surface border border-border text-xs font-mono font-bold text-foreground outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-xs font-bold text-foreground/40 italic py-1">
                    Closed on this day
                  </span>
                )}

                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hour.isClosed}
                    onChange={(e) => handleHourChange(idx, 'isClosed', e.target.checked)}
                    className="rounded accent-primary"
                  />
                  <span className={hour.isClosed ? 'text-red-400 font-bold' : 'text-foreground/70'}>
                    {hour.isClosed ? 'Closed' : 'Open'}
                  </span>
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Court Policies & Player Guidelines */}
        <div
          className="p-6 rounded-3xl border bg-card/60 space-y-4 shadow-sm"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
            <Shield className="w-5 h-5 text-primary" />
            <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
              Court Footwear Rules &amp; Cancellation Policy
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <span>Court Rules &amp; Footwear Policy</span>
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Non-marking gum sole shoes mandatory for badminton courts. No outside food allowed on synthetic turfs."
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-background border text-xs font-medium text-foreground outline-none focus:border-primary resize-none leading-relaxed"
                style={{ borderColor: 'var(--athlon-border)' }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <span>Cancellation &amp; Refund Policy</span>
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Cancellations allowed up to 4 hours before slot time for full wallet credit."
                value={cancellationPolicy}
                onChange={(e) => setCancellationPolicy(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-background border text-xs font-medium text-foreground outline-none focus:border-primary resize-none leading-relaxed"
                style={{ borderColor: 'var(--athlon-border)' }}
              />
            </div>
          </div>
        </div>

        {/* Desktop Save Button Bar */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-50 active:scale-95 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Changes...' : 'Save Amenities & Hours'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
