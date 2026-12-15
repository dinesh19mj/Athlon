'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  ChevronRight,
  ChevronDown,
  Clock,
  Layers,
  Sparkles,
  Zap,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { VenueDto } from '@/lib/api/venue';
import { OrganizationService } from '@/lib/api/organization';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import { SportCardSkeletonBackground } from '@/components/common/SportCardSkeletonBackground';

interface CachedOrgMedia {
  banner?: string;
  logo?: string;
  city?: string;
  address?: string;
}

const orgMediaCache = new Map<string, CachedOrgMedia>();
const orgMediaInFlight = new Map<string, Promise<CachedOrgMedia | null>>();

async function fetchOrgMedia(orgUuid: string): Promise<CachedOrgMedia | null> {
  if (orgMediaCache.has(orgUuid)) return orgMediaCache.get(orgUuid)!;
  if (orgMediaInFlight.has(orgUuid)) return orgMediaInFlight.get(orgUuid)!;

  const p = OrganizationService.getProfileByOrgUuid(orgUuid)
    .then((res: any) => {
      const data = res?.data || res;
      if (!data || typeof data !== 'object') return null;
      const media: CachedOrgMedia = {
        banner: data.banner ? OrganizationService.getBannerUrl(data.banner) : undefined,
        logo: data.logo ? OrganizationService.getLogoUrl(data.logo) : undefined,
        city: data.city || data.state || undefined,
        address: data.address || undefined,
      };
      orgMediaCache.set(orgUuid, media);
      return media;
    })
    .catch(() => null)
    .finally(() => {
      orgMediaInFlight.delete(orgUuid);
    });

  orgMediaInFlight.set(orgUuid, p);
  return p;
}

export interface VenueCardData {
  id?: string | number;
  venueId?: number;
  venueUuid?: string;
  uuid?: string;
  name: string;
  venueType?: string;
  type?: string;
  description?: string;
  addressLine1?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  totalFacilities?: number;
  courts?: number;
  facilities?: any[];
  bookingEnabled?: boolean;
  images?: { imageUrl: string; isCover?: boolean }[];
  image?: string;
  banner?: string;
  logo?: string;
  amenities?: { id?: number; amenityName: string }[] | string[];
  operatingHours?: { dayOfWeek: string; openingTime: string; closingTime: string; isClosed?: boolean }[];
  sportsOffered?: string[];
  startingPrice?: string | number;
  slotsToday?: string[];
  onBookClick?: () => void;
}

interface VenueMarketplaceCardProps {
  venue: VenueCardData | VenueDto | any;
  className?: string;
  onBookClick?: () => void;
  variant?: 'card' | 'compact';
}

const SPORT_COVERS: Record<string, string> = {
  badminton: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80',
  football: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
  cricket: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80',
  tennis: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=1200&q=80',
  basketball: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1200&q=80',
  pickleball: 'https://images.unsplash.com/photo-1599586120429-48281b6f0ece?auto=format&fit=crop&w=1200&q=80',
  squash: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80',
  table_tennis: 'https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&w=1200&q=80',
  swimming: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=1200&q=80',
  default: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1200&q=80',
};

function getSportCover(sport?: string): string {
  if (!sport) return SPORT_COVERS.default;
  const s = sport.toLowerCase().trim();
  if (s.includes('badminton')) return SPORT_COVERS.badminton;
  if (s.includes('foot') || s.includes('soccer') || s.includes('turf')) return SPORT_COVERS.football;
  if (s.includes('cricket')) return SPORT_COVERS.cricket;
  if (s.includes('tennis') && !s.includes('table')) return SPORT_COVERS.tennis;
  if (s.includes('basket')) return SPORT_COVERS.basketball;
  if (s.includes('pickle')) return SPORT_COVERS.pickleball;
  if (s.includes('squash') || s.includes('padel')) return SPORT_COVERS.squash;
  if (s.includes('table') || s.includes('tt')) return SPORT_COVERS.table_tennis;
  if (s.includes('swim')) return SPORT_COVERS.swimming;
  return SPORT_COVERS.default;
}

function getSportEmoji(sport?: string): string {
  if (!sport) return '⚡';
  const s = sport.toLowerCase();
  if (s.includes('badminton')) return '🏸';
  if (s.includes('foot') || s.includes('soccer') || s.includes('turf')) return '⚽';
  if (s.includes('cricket')) return '🏏';
  if (s.includes('tennis')) return '🎾';
  if (s.includes('basket')) return '🏀';
  if (s.includes('pickle')) return '🏓';
  if (s.includes('squash') || s.includes('padel')) return '🎾';
  if (s.includes('table') || s.includes('tt')) return '🏓';
  if (s.includes('swim')) return '🏊';
  return '⚡';
}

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

export const VenueMarketplaceCard: React.FC<VenueMarketplaceCardProps> = ({
  venue,
  className = '',
  onBookClick,
  variant = 'card',
}) => {
  const router = useRouter();
  const [showDetails, setShowDetails] = useState(false);

  const venueUuid = venue.venueUuid || venue.uuid || String(venue.venueId || venue.id || '');
  const name = venue.name || 'Sports Arena';

  // Extract sports offered (strictly real sports, case-insensitive deduped)
  const sportsList: string[] = useMemo(() => {
    const FACILITY_TERMS = new Set([
      'court', 'turf', 'field', 'ground', 'pitch', 'practice_net',
      'track', 'pool', 'table', 'hall', 'arena', 'multi_purpose', 'other',
      'sports facility', 'multi-sport', 'sport',
    ]);
    const list: string[] = [];
    if (Array.isArray(venue.sportsOffered)) {
      venue.sportsOffered.forEach((s: any) => {
        if (typeof s === 'string') list.push(s);
        else if (s?.sportName) list.push(s.sportName);
      });
    } else if (typeof venue.sportsOffered === 'string') {
      venue.sportsOffered.split(',').forEach((s: string) => list.push(s.trim()));
    }

    if (Array.isArray(venue.facilities)) {
      venue.facilities.forEach((f: any) => {
        if (f.sportName) list.push(f.sportName);
        if (f.sport) list.push(f.sport);
        if (Array.isArray(f.sports)) {
          f.sports.forEach((sp: any) => {
            if (typeof sp === 'string') list.push(sp);
            else if (sp?.sportName) list.push(sp.sportName);
          });
        }
      });
    }

    if (venue.sport) {
      String(venue.sport).split(',').forEach((s: string) => list.push(s.trim()));
    }
    if (venue.sportType) list.push(venue.sportType);
    if (venue.profile?.sportsOffered) {
      String(venue.profile.sportsOffered)
        .split(',')
        .forEach((s: string) => list.push(s.trim()));
    }

    const seen = new Set<string>();
    const deduped: string[] = [];
    list.forEach((raw) => {
      const cleaned = String(raw || '').trim();
      if (!cleaned) return;
      const lower = cleaned.toLowerCase();
      if (FACILITY_TERMS.has(lower)) return;
      if (seen.has(lower)) return;
      seen.add(lower);
      deduped.push(cleaned);
    });
    return deduped.length > 0 ? deduped : ['Multi-Sport'];
  }, [venue]);

  const primarySport = sportsList[0] || 'Multi-Sport';
  const primaryEmoji = getSportEmoji(primarySport);

  // Resolve organization cover photo & logo saved in Profile Settings
  const orgUuid: string = venue.organizationUuid || venue.orgUuid || '';
  const [orgMedia, setOrgMedia] = useState<CachedOrgMedia | null>(
    orgUuid && orgMediaCache.has(orgUuid) ? orgMediaCache.get(orgUuid)! : null
  );

  useEffect(() => {
    if (!orgUuid) return;
    let cancelled = false;

    const load = () => {
      fetchOrgMedia(orgUuid).then((m) => {
        if (!cancelled && m) setOrgMedia(m);
      });
    };
    load();

    const handleOrgUpdated = () => {
      orgMediaCache.delete(orgUuid);
      load();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('athlon-org-updated', handleOrgUpdated);
    }
    return () => {
      cancelled = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('athlon-org-updated', handleOrgUpdated);
      }
    };
  }, [orgUuid]);

  const [coverError, setCoverError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Extract cover photo (preferring org/venue profile banner -> venue cover images -> venue image -> sport default)
  const rawCoverUrl = useMemo(() => {
    if (venue.banner) return OrganizationService.getBannerUrl(venue.banner);
    if (venue.profile?.banner) return OrganizationService.getBannerUrl(venue.profile.banner);
    if (orgMedia?.banner) return orgMedia.banner;
    if (venue.images && venue.images.length > 0) {
      const cover = venue.images.find((img: any) => img.isCover) || venue.images[0];
      if (cover?.imageUrl) return cover.imageUrl;
    }
    if (venue.image) return venue.image;
    return getSportCover(primarySport);
  }, [venue, primarySport, orgMedia]);

  const coverUrl = coverError ? getSportCover(primarySport) : rawCoverUrl;

  // Extract logo (preferring venue logo -> venue profile logo -> organization profile logo)
  const rawLogoUrl = useMemo(() => {
    if (venue.logo) return OrganizationService.getLogoUrl(venue.logo);
    if (venue.profile?.logo) return OrganizationService.getLogoUrl(venue.profile.logo);
    if (orgMedia?.logo) return orgMedia.logo;
    return '';
  }, [venue.logo, venue.profile?.logo, orgMedia]);

  const logoUrl = logoError ? '' : rawLogoUrl;

  useEffect(() => {
    setCoverError(false);
  }, [rawCoverUrl]);

  useEffect(() => {
    setLogoError(false);
  }, [rawLogoUrl]);

  // Location details
  const city = venue.city || venue.state || orgMedia?.city || '';
  const address = venue.addressLine1 || venue.address || orgMedia?.address || '';
  const locationText = address ? (city ? `${address}, ${city}` : address) : (city || 'Location TBA');

  // Facilities & Court count (strictly dynamic — never fabricate courts)
  const facilityCount = useMemo(() => {
    if (typeof venue.totalFacilities === 'number' && venue.totalFacilities > 0) return venue.totalFacilities;
    if (typeof venue.courts === 'number' && venue.courts > 0) return venue.courts;
    if (Array.isArray(venue.facilities) && venue.facilities.length > 0) return venue.facilities.length;
    return 0;
  }, [venue]);

  // Operating Timing & Slot Times (strictly dynamic — never fabricate fake slots or hours)
  const { timingText, openSlots } = useMemo(() => {
    let openStr = '';

    if (Array.isArray(venue.operatingHours) && venue.operatingHours.length > 0) {
      const firstOpen = venue.operatingHours.find((h: any) => !h.isClosed) || venue.operatingHours[0];
      if (firstOpen?.openingTime && firstOpen?.closingTime) {
        openStr = `${formatSlotTime12H(firstOpen.openingTime)} – ${formatSlotTime12H(firstOpen.closingTime)}`;
      }
    } else if (venue.profile?.openingTime && venue.profile?.closingTime) {
      openStr = `${formatSlotTime12H(venue.profile.openingTime)} – ${formatSlotTime12H(venue.profile.closingTime)}`;
    }

    let realSlots: string[] = [];
    if (Array.isArray(venue.slotsToday) && venue.slotsToday.length > 0) {
      realSlots = venue.slotsToday;
    } else if (Array.isArray(venue.availableSlots) && venue.availableSlots.length > 0) {
      realSlots = Array.from(
        new Set(
          venue.availableSlots
            .map((s: any) => s.displayTime || (s.startTime ? formatSlotTime12H(s.startTime) : ''))
            .filter(Boolean)
        )
      ) as string[];
    }

    return {
      timingText: openStr || 'Hours TBA',
      openSlots: realSlots,
    };
  }, [venue]);

  // Amenities list (strictly dynamic)
  const amenitiesList: string[] = useMemo(() => {
    const raw = venue.amenities || [];
    return raw
      .map((a: any) => (typeof a === 'string' ? a : a.amenityName || ''))
      .filter(Boolean);
  }, [venue]);

  // Starting Price (strictly dynamic — never fabricate ₹400/hr)
  const startingPriceText = useMemo(() => {
    if (venue.startingPrice && Number(String(venue.startingPrice).replace(/[^\d.]/g, '')) > 0) {
      return String(venue.startingPrice).startsWith('₹') ? String(venue.startingPrice) : `₹${venue.startingPrice}/hr`;
    }
    if (typeof venue.price === 'number' && venue.price > 0) {
      return `₹${venue.price}/hr`;
    }
    if (Array.isArray(venue.facilities) && venue.facilities.length > 0) {
      const prices: number[] = [];
      venue.facilities.forEach((f: any) => {
        if (Array.isArray(f.pricingRules)) {
          f.pricingRules.forEach((p: any) => {
            if (p.price && !isNaN(p.price) && Number(p.price) > 0) prices.push(Number(p.price));
          });
        }
      });
      if (prices.length > 0) {
        return `₹${Math.min(...prices)}/hr`;
      }
    }
    if (venue.profile?.pricePerHour && Number(venue.profile.pricePerHour) > 0) {
      return `₹${venue.profile.pricePerHour}/hr`;
    }
    return 'Price on request';
  }, [venue]);

  const handleSlotClick = (e: React.MouseEvent, slotTime: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (onBookClick) {
      onBookClick();
      return;
    }
    const targetUrl = venueUuid ? `/venues/${venueUuid}?slot=${encodeURIComponent(slotTime)}` : '/venues';
    router.push(targetUrl);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    if (onBookClick) {
      e.preventDefault();
      onBookClick();
    }
  };

  const detailHref = venueUuid ? `/venues/${venueUuid}` : '/venues';

  // ── COMPACT ROW VARIANT (Mobile-first list item) ──
  if (variant === 'compact') {
    return (
      <Link
        href={detailHref}
        onClick={handleCardClick}
        className={`group relative rounded-2xl overflow-hidden border transition-all duration-200 hover:border-primary/50 active:scale-[0.99] select-none p-2.5 sm:p-3 flex items-center gap-3 w-full bg-card border-border/80 hover:shadow-md ${className}`}
      >
        <SportCardSkeletonBackground sport={primarySport} showEnergyRail={false} />

        {/* Left Thumbnail with Logo Overlay */}
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 bg-surface z-10">
          <img
            src={coverUrl}
            alt={name}
            onError={() => setCoverError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

          {logoUrl ? (
            <div className="absolute bottom-1 left-1 w-6 h-6 rounded-lg overflow-hidden border border-white/40 shadow-sm bg-black/60">
              <img src={logoUrl} alt={name} onError={() => setLogoError(true)} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="absolute bottom-1 left-1 w-5 h-5 rounded-lg bg-black/70 border border-primary/40 flex items-center justify-center text-primary">
              <Building2 className="w-3 h-3" />
            </div>
          )}

          {/* Instant slot active badge */}
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
        </div>

        {/* Middle Details */}
        <div className="min-w-0 flex-1 space-y-1 relative z-10">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
              <span>{primaryEmoji}</span>
              <span>{primarySport}</span>
            </span>
            <span className="text-[10px] text-foreground/50 font-bold flex items-center gap-0.5">
              <Layers className="w-2.5 h-2.5 text-primary" />
              {facilityCount} {facilityCount === 1 ? 'Court' : 'Courts'}
            </span>
          </div>

          <h4 className="text-xs sm:text-sm font-black text-foreground truncate group-hover:text-primary transition-colors">
            {name}
          </h4>

          <p className="text-[10px] text-foreground/60 font-semibold flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 text-primary shrink-0" />
            <span className="truncate">{locationText}</span>
          </p>

          <div className="flex items-center gap-2 text-[9.5px] font-mono text-foreground/70">
            <span className="text-emerald-400 font-bold flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" />
              {timingText}
            </span>
          </div>
        </div>

        {/* Right Price & Action Column */}
        <div className="shrink-0 flex flex-col items-end justify-between self-stretch py-0.5 pl-1 relative z-10">
          <div className="text-right">
            <span className="text-[8px] font-bold text-foreground/45 uppercase tracking-wider block">From</span>
            <span className="text-xs sm:text-sm font-black text-emerald-400 font-mono tracking-tight">{startingPriceText}</span>
          </div>

          <div className="w-7 h-7 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-black transition-all shadow-xs">
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={detailHref}
      onClick={handleCardClick}
      className={`group relative rounded-[22px] overflow-hidden border border-border/80 bg-card hover:border-primary/45 transition-all duration-300 hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-0.5 select-none flex flex-col justify-between h-full w-full ${className}`}
    >
      {/* ── TOP HERO COVER BANNER (Adaptive full-image fit with ambient blurred backdrop) ── */}
      <div className="relative h-40 sm:h-44 w-full bg-surface overflow-hidden shrink-0 flex items-center justify-center">
        {/* Ambient blurred fill so any aspect ratio blends seamlessly with no harsh letterbox bars */}
        <img
          src={coverUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-40 dark:opacity-35 pointer-events-none select-none"
        />

        {/* Full uncropped uploaded image */}
        <img
          src={coverUrl}
          alt={name}
          onError={() => setCoverError(true)}
          className="relative z-10 max-w-full max-h-full w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />

        {/* Subtle bottom seam vignette */}
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/15 to-transparent pointer-events-none z-10" />
      </div>

      {/* ── CARD BODY ── */}
      <div className="px-4 pt-0 pb-3.5 flex-1 flex flex-col gap-3 relative z-20">
        {/* Identity Header Row (overlapping framed logo + crisp legible name, sport pill & location) */}
        <div className="flex items-end gap-3 -mt-6">
          <div className="w-12 h-12 rounded-2xl ring-[3px] ring-card border border-border/80 overflow-hidden shadow-md flex items-center justify-center shrink-0 bg-card group-hover:scale-105 transition-transform duration-300">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={name}
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Athlon3DIcon type="facilities" size={24} active={true} />
            )}
          </div>

          <div className="min-w-0 flex-1 pt-6">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h4 className="text-[15px] sm:text-base font-black text-foreground leading-tight truncate group-hover:text-primary transition-colors tracking-tight">
                  {name}
                </h4>
                <p className="text-[11px] text-foreground/65 font-semibold flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 text-primary shrink-0" />
                  <span className="truncate">{locationText}</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 mt-1.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 shrink-0">
                <span>{primaryEmoji}</span>
                <span className="truncate max-w-[90px]">{primarySport}</span>
                {sportsList.length > 1 && (
                  <span className="text-[8.5px] opacity-80">+{sportsList.length - 1}</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Single-Line Compact Summary Bar with Expand Icon */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowDetails((prev) => !prev);
            }}
            aria-expanded={showDetails}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-surface/70 hover:bg-surface border border-border/60 hover:border-primary/35 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0 overflow-hidden text-[10.5px]">
              <span className="inline-flex items-center gap-1 font-bold text-foreground whitespace-nowrap shrink-0">
                <Layers className="w-3 h-3 text-primary shrink-0" />
                {facilityCount} {facilityCount === 1 ? 'Court' : 'Courts'}
              </span>
              <span className="text-foreground/25 shrink-0">•</span>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-foreground/80 whitespace-nowrap truncate">
                <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                {timingText}
              </span>
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">
              {openSlots.length > 0 && (
                <span className="hidden xs:inline">{openSlots.length} slots</span>
              )}
              <span className="w-5 h-5 rounded-lg bg-card border border-border/70 flex items-center justify-center text-foreground/70">
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    showDetails ? 'rotate-180 text-primary' : ''
                  }`}
                />
              </span>
            </span>
          </button>

          {/* Expandable Full Details (Today's Open Slots) */}
          {showDetails && (
            <div
              className="rounded-xl bg-surface/45 border border-border/60 p-2.5 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-foreground/65 flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${openSlots.length > 0 ? 'bg-emerald-500' : 'bg-foreground/30'}`} />
                  Open Slots Today
                </span>
                <span className={`text-[10px] font-bold ${openSlots.length > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground/50'}`}>
                  {openSlots.length > 0 ? `${openSlots.length} available` : 'None available'}
                </span>
              </div>

              {openSlots.length > 0 ? (
                <div className="relative">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-4 scrollbar-none no-scrollbar">
                    {openSlots.slice(0, 8).map((slotTime: string, idx: number) => (
                      <button
                        key={`${slotTime}-${idx}`}
                        type="button"
                        onClick={(e) => handleSlotClick(e, slotTime)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-500/25 hover:border-emerald-600 text-[10px] font-mono font-bold tracking-tight whitespace-nowrap transition-all shrink-0 cursor-pointer"
                      >
                        {slotTime}
                      </button>
                    ))}
                    {openSlots.length > 8 && (
                      <span className="px-2 py-1 rounded-lg bg-card text-[10px] font-bold text-foreground/60 shrink-0 border border-border/60">
                        +{openSlots.length - 8}
                      </span>
                    )}
                  </div>
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-surface/90 to-transparent" />
                </div>
              ) : (
                <p className="text-[11px] font-semibold text-foreground/55">
                  No open slots available for today. Tap Book Court to check upcoming dates.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── ELEVATED PRICING & CTA FOOTER ── */}
      <div className="px-4 py-3 bg-surface/55 border-t border-border/70 flex items-center justify-between gap-3 relative z-10">
        <div className="flex flex-col">
          <span className="text-[9px] font-bold text-foreground/50 uppercase tracking-wider leading-none">
            Starts From
          </span>
          <div className="flex items-baseline gap-0.5 mt-1">
            <span className="text-base font-black text-foreground font-mono tracking-tight leading-none">
              {startingPriceText.replace('/hr', '')}
            </span>
            {startingPriceText.includes('/hr') && (
              <span className="text-[10.5px] font-semibold text-foreground/55">/hr</span>
            )}
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-xs group-hover:brightness-110 shadow-sm shadow-primary/25 transition-all">
          <span>Book Court</span>
          <ChevronRight className="w-3.5 h-3.5 stroke-[3] group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </Link>
  );
};
