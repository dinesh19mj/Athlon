'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { FloatingBottomNav } from '@/components/navigation/FloatingBottomNav';
import { FestivalExperience } from '@/components/festival/FestivalExperience';
import { FestivalAnimationDto } from '@/lib/api/festival';
import { HeroBannerDto, HeroBannerService, HeroSettingsDto } from '@/lib/api/heroBanner';
import {
  LogIn,
  ArrowRight,
  Building2,
  Trophy,
  Building,
  CalendarDays,
  Calendar,
  MapPin,
  Tv,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Home,
  User,
  CheckCircle2,
  Shield,
  Search,
  Flame,
  Swords,
  Layers,
  ArrowUpRight,
  Gavel,
  Check,
  Zap,
  Radio,
  GraduationCap,
  UserCheck,
  Compass,
  Users,
  Megaphone,
  ShoppingBag,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { ScoreService, LiveScore, isTournamentScore } from '@/lib/api/scores';
import { TournamentService, Tournament } from '@/lib/api/tournaments';
import { TournamentAnnouncementService, TournamentAnnouncement } from '@/lib/api/tournamentAnnouncement';
import { TeamChampionshipService, TeamChampionship } from '@/lib/api/teamChampionship';
import { PublicTournamentCard } from '@/components/tournaments/PublicTournamentCard';
import { PublicTeamChampionshipCard } from '@/components/tournaments/PublicTeamChampionshipCard';
import { PublicAnnouncementCard } from '@/components/tournaments/PublicAnnouncementCard';
import { VenueMarketplaceCard } from '@/components/marketplace/VenueMarketplaceCard';
import { AcademyMarketplaceCard } from '@/components/marketplace/AcademyMarketplaceCard';
import { CoachMarketplaceCard } from '@/components/marketplace/CoachMarketplaceCard';
import { CommunitySessionCard } from '@/components/community/CommunitySessionCard';
import { SportCardSkeletonBackground } from '@/components/common/SportCardSkeletonBackground';
import { CommunityService, SessionResponse } from '@/lib/api/community';
import { venueApi, facilityApi } from '@/lib/api/venue';
import { OrganizationService } from '@/lib/api/organization';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';
import { Barlow_Condensed } from 'next/font/google';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import { AthlonLogo } from '@/components/common/AthlonLogo';
import { Hero3DSportsShowcase, Hero3DSportScene } from '@/components/common/Hero3DSportsShowcase';

const athleticDisplay = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const MOBILE_HERO_SPORT_SCENES: {
  id: Hero3DSportScene;
  label: string;
  durationMs: number;
  headlineTop: string;
  headlineAccent: string;
  subtitle: string;
}[] = [
    {
      id: 'badminton',
      label: 'Badminton',
      durationMs: 15000,
      headlineTop: 'Smash Fast.',
      headlineAccent: 'Rule The Net.',
      subtitle: 'Crisp drops, fast rallies & doubles action.',
    },
    {
      id: 'cricket',
      label: 'Cricket',
      durationMs: 15000,
      headlineTop: 'Every Ball.',
      headlineAccent: 'Every Boundary.',
      subtitle: 'Step to the crease and own the over.',
    },
    {
      id: 'football',
      label: 'Football',
      durationMs: 13000,
      headlineTop: 'Pass. Press.',
      headlineAccent: 'Find The Net.',
      subtitle: 'Floodlit turf pace & five-a-side flair.',
    },
    {
      id: 'pickleball',
      label: 'Pickleball',
      durationMs: 10000,
      headlineTop: 'Dink Smart.',
      headlineAccent: 'Own The Kitchen.',
      subtitle: 'Quick volleys & razor-sharp doubles play.',
    },
    {
      id: 'volleyball',
      label: 'Volleyball',
      durationMs: 12000,
      headlineTop: 'Serve. Set.',
      headlineAccent: 'Spike To Win.',
      subtitle: 'High blocks, clean sets & relentless rallies.',
    },
  ];
import HomeSearchFilterBar from '@/components/home/HomeSearchFilterBar';
import { AuthModal } from '@/components/auth/AuthModal';
import { AppModeSwitcher } from '@/components/navigation/AppModeSwitcher';
import {
  matchSport,
  matchPlace,
  matchVenueSport,
  matchAcademySport,
  matchCoachSport,
  matchSearchQuery,
  extractAvailablePlaces,
} from '@/lib/utils/homeFilter';

export function MarketingPageClient() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { themeKey, mode } = useAthlonTheme();
  const isLight = mode === 'light';

  // Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');

  // Active festival, admin hero banners & dynamic hero display settings
  const [activeFestival, setActiveFestival] = useState<FestivalAnimationDto | null>(null);
  const [adminHeroBanners, setAdminHeroBanners] = useState<HeroBannerDto[]>([]);
  const [heroSettings, setHeroSettings] = useState<HeroSettingsDto | null>(null);
  const trackedMarketBannersRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let alive = true;
    Promise.all([
      HeroBannerService.getActive('MARKETPLACE').catch(() => null),
      HeroBannerService.getSettings().catch(() => null),
    ]).then(([bannersRes, settingsRes]) => {
      if (!alive) return;
      if (bannersRes?.success && Array.isArray(bannersRes.data)) {
        setAdminHeroBanners(bannersRes.data);
      }
      if (settingsRes?.success && settingsRes.data) {
        setHeroSettings(settingsRes.data);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const combinedMarketBanners = useMemo(() => {
    const list: {
      id: string;
      imageUrl: string;
      title: string;
      badgeLabel?: string | null;
      ctaUrl?: string | null;
      openInNewTab?: boolean;
      displaySeconds: number;
      bannerUuid?: string;
    }[] = [];
    if (activeFestival?.heroBannerImageUrl?.trim()) {
      list.push({
        id: `festival-${activeFestival.festivalUuid}`,
        imageUrl: activeFestival.heroBannerImageUrl,
        title: activeFestival.greetingTitle || activeFestival.name,
        ctaUrl: activeFestival.ctaUrl,
        displaySeconds: 6,
      });
    }
    for (const b of adminHeroBanners) {
      if (b?.imageUrl?.trim()) {
        list.push({
          id: b.bannerUuid,
          bannerUuid: b.bannerUuid,
          imageUrl: b.imageUrl,
          title: b.title,
          badgeLabel: b.badgeLabel,
          ctaUrl: b.ctaUrl,
          openInNewTab: b.openInNewTab,
          displaySeconds: Math.max(3, b.displaySeconds || 6),
        });
      }
    }
    return list;
  }, [activeFestival, adminHeroBanners]);

  const hasFestivalBanner = combinedMarketBanners.length > 0;
  const allowMarket3DSports = heroSettings ? heroSettings.show3DSportsAnimation : true;
  const market3DMs = heroSettings?.sports3DSeconds
    ? Math.max(4, Math.min(30, heroSettings.sports3DSeconds)) * 1000
    : null;
  const allowMarketCard = heroSettings ? heroSettings.showAthlonCard : true;
  const canShowMarketCard = allowMarketCard || (!hasFestivalBanner && !allowMarket3DSports);
  const marketCardMs = Math.max(3, Math.min(30, heroSettings?.athlonCardSeconds || 7)) * 1000;

  // Mobile Hero Alternating Showcase: 'CARD' -> 'FESTIVAL_BANNER' (all banners) -> 'SPORTS_3D'
  const [mobileHeroSlide, setMobileHeroSlide] = useState<'CARD' | 'FESTIVAL_BANNER' | 'SPORTS_3D'>('CARD');
  const [mobileBannerIndex, setMobileBannerIndex] = useState<number>(0);
  const [mobileSportIndex, setMobileSportIndex] = useState<number>(0);

  useEffect(() => {
    if (mobileHeroSlide === 'FESTIVAL_BANNER' && !hasFestivalBanner) {
      setMobileHeroSlide(canShowMarketCard ? 'CARD' : allowMarket3DSports ? 'SPORTS_3D' : 'CARD');
      setMobileBannerIndex(0);
    } else if (mobileHeroSlide === 'SPORTS_3D' && !allowMarket3DSports) {
      setMobileHeroSlide(canShowMarketCard ? 'CARD' : hasFestivalBanner ? 'FESTIVAL_BANNER' : 'CARD');
    } else if (mobileHeroSlide === 'CARD' && !canShowMarketCard) {
      setMobileHeroSlide(hasFestivalBanner ? 'FESTIVAL_BANNER' : allowMarket3DSports ? 'SPORTS_3D' : 'CARD');
    } else if (mobileBannerIndex >= combinedMarketBanners.length && combinedMarketBanners.length > 0) {
      setMobileBannerIndex(0);
    }
  }, [hasFestivalBanner, allowMarket3DSports, canShowMarketCard, mobileHeroSlide, mobileBannerIndex, combinedMarketBanners.length]);

  useEffect(() => {
    if (mobileHeroSlide !== 'FESTIVAL_BANNER') return;
    const active = combinedMarketBanners[mobileBannerIndex];
    if (active?.bannerUuid && !trackedMarketBannersRef.current.has(active.bannerUuid)) {
      trackedMarketBannersRef.current.add(active.bannerUuid);
      HeroBannerService.trackImpression(active.bannerUuid);
    }
  }, [mobileHeroSlide, mobileBannerIndex, combinedMarketBanners]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth >= 768) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const currentB = combinedMarketBanners[mobileBannerIndex];
    const durationMs =
      mobileHeroSlide === 'CARD'
        ? marketCardMs
        : mobileHeroSlide === 'FESTIVAL_BANNER'
          ? (currentB?.displaySeconds || 6) * 1000
          : market3DMs ?? MOBILE_HERO_SPORT_SCENES[mobileSportIndex].durationMs;
    const timer = window.setTimeout(() => {
      if (mobileHeroSlide === 'CARD') {
        if (hasFestivalBanner) {
          setMobileBannerIndex(0);
          setMobileHeroSlide('FESTIVAL_BANNER');
        } else if (allowMarket3DSports) {
          setMobileHeroSlide('SPORTS_3D');
        }
      } else if (mobileHeroSlide === 'FESTIVAL_BANNER') {
        if (mobileBannerIndex + 1 < combinedMarketBanners.length) {
          setMobileBannerIndex((prev) => prev + 1);
        } else if (allowMarket3DSports) {
          setMobileBannerIndex(0);
          setMobileHeroSlide('SPORTS_3D');
        } else if (canShowMarketCard) {
          setMobileBannerIndex(0);
          setMobileHeroSlide('CARD');
        } else {
          setMobileBannerIndex(0);
        }
      } else {
        setMobileSportIndex((prev) => (prev + 1) % MOBILE_HERO_SPORT_SCENES.length);
        if (canShowMarketCard) {
          setMobileHeroSlide('CARD');
        } else if (hasFestivalBanner) {
          setMobileBannerIndex(0);
          setMobileHeroSlide('FESTIVAL_BANNER');
        }
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [mobileHeroSlide, mobileSportIndex, hasFestivalBanner, mobileBannerIndex, combinedMarketBanners, allowMarket3DSports, canShowMarketCard, marketCardMs, market3DMs]);

  const currentMobileSport = MOBILE_HERO_SPORT_SCENES[mobileSportIndex];

  // For every non-logged-in user, auto-open the login modal when opening the application
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!useAuthStore.getState().isAuthenticated) {
        setIsAuthModalOpen(true);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, []);

  const [liveScores, setLiveScores] = useState<LiveScore[]>([]);
  const [finishedScores, setFinishedScores] = useState<LiveScore[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [announcements, setAnnouncements] = useState<TournamentAnnouncement[]>([]);
  const [championships, setChampionships] = useState<TeamChampionship[]>([]);
  const [publicVenues, setPublicVenues] = useState<any[]>([]);
  const [publicAcademies, setPublicAcademies] = useState<any[]>([]);
  const [publicCoaches, setPublicCoaches] = useState<any[]>([]);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('All');
  const [selectedPlace, setSelectedPlace] = useState('All');

  // Scroll Container Refs
  const mobileSessionsRef = useRef<HTMLDivElement>(null);
  const mobileVenuesRef = useRef<HTMLDivElement>(null);
  const mobileAcademiesRef = useRef<HTMLDivElement>(null);
  const mobileCoachesRef = useRef<HTMLDivElement>(null);
  const desktopSessionsRef = useRef<HTMLDivElement>(null);
  const desktopAuctionsRef = useRef<HTMLDivElement>(null);
  const desktopLiveScoresRef = useRef<HTMLDivElement>(null);
  const desktopVenuesRef = useRef<HTMLDivElement>(null);
  const desktopAcademiesRef = useRef<HTMLDivElement>(null);
  const desktopCoachesRef = useRef<HTMLDivElement>(null);
  const desktopChampionshipsRef = useRef<HTMLDivElement>(null);
  const desktopTournamentsRef = useRef<HTMLDivElement>(null);
  const desktopAnnouncementsRef = useRef<HTMLDivElement>(null);
  const desktopFinishedRef = useRef<HTMLDivElement>(null);

  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    // 1. Fetch live + finished scores
    const fetchScores = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      ScoreService.getLive()
        .then((res: any) => {
          if (res && res.data) {
            const tournamentLive = res.data.filter(isTournamentScore);
            setLiveScores(tournamentLive);
          }
        })
        .catch(() => { });

      ScoreService.getAll()
        .then((res: any) => {
          if (res?.data) {
            const tournamentScores = res.data.filter(isTournamentScore);
            const finished = tournamentScores.filter((s: LiveScore) => {
              const m = s.scoreMeta || {};
              const games = m.games || [];
              const wonA = games.filter((g: any) => g.winner === 'A').length;
              const wonB = games.filter((g: any) => g.winner === 'B').length;
              return s.isFinal === true || m.isCompleted === true || wonA >= 2 || wonB >= 2 || (games.length > 0 && !s.isActive);
            });
            setFinishedScores(finished);
          }
        })
        .catch(() => { });
    };

    fetchScores();
    const interval = setInterval(fetchScores, 15000);

    // 2. Fetch public tournaments
    TournamentService.getAll()
      .then((res) => {
        const publicList = (res.data || []).filter((t: Tournament) => t.visibility === 'PUBLIC');
        setTournaments(publicList);
      })
      .catch(() => { })
      .finally(() => setLoading(false));

    // 2.1 Fetch public tournament announcements
    TournamentAnnouncementService.getAll()
      .then((res) => {
        const list = res?.data || [];
        setAnnouncements(list);
      })
      .catch(() => { });

    // 3. Fetch public team championships
    const loadPublicChampionships = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      TeamChampionshipService.getAllPublic()
        .then((res: any) => {
          const list = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
          setChampionships(list);
        })
        .catch(() => { });
    };

    loadPublicChampionships();
    const champInterval = setInterval(loadPublicChampionships, 15000);

    // 4. Fetch public Academies, Coaches & Venues with full enrichment
    const loadMarketplaceData = async () => {
      try {
        const orgRes = await OrganizationService.getAll().catch(() => ({ data: [] }));
        const list = Array.isArray(orgRes) ? orgRes : orgRes?.data || [];
        const rawAcademies = list.filter((o: any) => o.type === 'ACADEMY');
        const rawCoaches = list.filter((o: any) => o.type === 'COACH');

        // Build lookup maps for COURT/VENUE organizations (to attach profile banner & logo)
        const venueOrgByUuid = new Map<string, any>();
        const venueOrgById = new Map<string, any>();
        const venueOrgByName = new Map<string, any>();
        list.forEach((o: any) => {
          const type = (o.type || '').toUpperCase();
          if (type === 'COURT' || type === 'VENUE' || type === 'VENUE_MANAGER') {
            if (o.uuid) venueOrgByUuid.set(String(o.uuid).toLowerCase(), o);
            if (o.organizationUuid) venueOrgByUuid.set(String(o.organizationUuid).toLowerCase(), o);
            if (o.id) venueOrgById.set(String(o.id).toLowerCase(), o);
            if (o.orgId) venueOrgById.set(String(o.orgId).toLowerCase(), o);
            if (o.organizationId) venueOrgById.set(String(o.organizationId).toLowerCase(), o);
            if (o.name) venueOrgByName.set(o.name.trim().toLowerCase(), o);
          }
        });

        // Build sets of non-venue organization IDs, UUIDs, and names (coaches, academies, organizers, clubs)
        const nonVenueOrgUuids = new Set<string>();
        const nonVenueOrgIds = new Set<string>();
        const nonVenueOrgNames = new Set<string>();

        list.forEach((o: any) => {
          const type = (o.type || '').toUpperCase();
          if (type !== 'COURT' && type !== 'VENUE' && type !== 'VENUE_MANAGER') {
            if (o.uuid) nonVenueOrgUuids.add(String(o.uuid).toLowerCase());
            if (o.organizationUuid) nonVenueOrgUuids.add(String(o.organizationUuid).toLowerCase());
            if (o.id) nonVenueOrgIds.add(String(o.id).toLowerCase());
            if (o.orgId) nonVenueOrgIds.add(String(o.orgId).toLowerCase());
            if (o.organizationId) nonVenueOrgIds.add(String(o.organizationId).toLowerCase());
            if (o.name) nonVenueOrgNames.add(o.name.trim().toLowerCase());
          }
        });

        // Enrich Academies
        const enrichedAcademies = await Promise.all(
          rawAcademies.map(async (a: any) => {
            const orgUuid = a.uuid || a.organizationUuid || a.id;
            let profile = a.profile;
            if (!profile && orgUuid) {
              try {
                const pRes = await OrganizationService.getProfileByOrgUuid(orgUuid);
                profile = pRes?.data || pRes || null;
              } catch {
                profile = null;
              }
            }
            const sportsOffered = profile?.sportsOffered || a.sportsOffered || a.sportType || 'Badminton';
            return { ...a, profile, sportsOffered };
          })
        );
        setPublicAcademies(enrichedAcademies);

        // Enrich Coaches
        const enrichedCoaches = await Promise.all(
          rawCoaches.map(async (c: any) => {
            const orgUuid = c.uuid || c.organizationUuid || c.id;
            let profile = c.profile;
            if (!profile && orgUuid) {
              try {
                const pRes = await OrganizationService.getProfileByOrgUuid(orgUuid);
                profile = pRes?.data || pRes || null;
              } catch {
                profile = null;
              }
            }
            const sportsOffered = profile?.sportsOffered || c.sportsOffered || c.sportType || 'Badminton';
            return { ...c, profile, sportsOffered };
          })
        );
        setPublicCoaches(enrichedCoaches);

        // Fetch Venues strictly for slot booking
        const publicRes = await venueApi.getPublicVenues().catch(() => ({ data: [] }));
        const rawVenues: any[] = Array.isArray(publicRes?.data) ? publicRes.data : Array.isArray(publicRes) ? publicRes : [];

        // Deduplicate and strictly filter out non-venue workspaces (coaches/academies/organizers/associations)
        const venueMap = new Map<string, any>();
        rawVenues.forEach((v) => {
          if (v.bookingEnabled === false) return;
          const vType = (v.venueType || v.type || '').toUpperCase();
          if (vType === 'ACADEMY' || vType === 'COACH' || vType === 'CLUB' || vType === 'ORGANIZER' || vType === 'ASSOCIATION') return;

          const orgUuid = String(v.organizationUuid || v.uuid || '').toLowerCase();
          const orgId = String(v.organizationId || v.id || v.orgId || '').toLowerCase();
          if (orgUuid && nonVenueOrgUuids.has(orgUuid)) return;
          if (orgId && nonVenueOrgIds.has(orgId)) return;

          const vName = (v.name || '').toLowerCase().trim();
          if (vName && nonVenueOrgNames.has(vName)) return;

          const key = String(v.venueUuid || v.uuid || v.venueId || v.id || '');
          if (key) venueMap.set(key, v);
        });
        const uniqueVenues = Array.from(venueMap.values());

        if (uniqueVenues.length > 0) {
          const enriched = await Promise.all(
            uniqueVenues.map(async (v: any) => {
              const venueId = v.venueId || v.id;
              let facilities = Array.isArray(v.facilities) ? v.facilities : [];

              if (facilities.length === 0 && venueId) {
                try {
                  const facRes = await facilityApi.getFacilitiesByVenue(venueId);
                  facilities = Array.isArray(facRes?.data) ? facRes.data : Array.isArray(facRes) ? facRes : [];
                } catch {
                  facilities = [];
                }
              }

              const sportsSet = new Set<string>();
              facilities.forEach((f: any) => {
                if (Array.isArray(f.sports)) {
                  f.sports.forEach((s: any) => {
                    if (typeof s === 'string') sportsSet.add(s);
                    else if (s?.sportName) sportsSet.add(s.sportName);
                    else if (s?.name) sportsSet.add(s.name);
                    else if (s?.sport) sportsSet.add(s.sport);
                  });
                }
                if (f.sportName) sportsSet.add(f.sportName);
                if (f.sport) sportsSet.add(f.sport);
                if (f.sportType) sportsSet.add(f.sportType);
              });

              if (Array.isArray(v.sportsOffered)) {
                v.sportsOffered.forEach((s: string) => sportsSet.add(s));
              } else if (typeof v.sportsOffered === 'string') {
                v.sportsOffered.split(',').forEach((s: string) => sportsSet.add(s.trim()));
              }
              if (v.sport) sportsSet.add(v.sport);
              if (v.sportType) sportsSet.add(v.sportType);

              // Resolve matching Court/Venue organization profile for cover banner & logo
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

              // Fetch real today's availability slots & starting price when facilities exist
              let slotsToday: string[] = [];
              let minPrice: number | undefined = undefined;
              const realFacilityCount = facilities.length > 0 ? facilities.length : (v.totalFacilities || 0);
              if (realFacilityCount > 0 && venueId) {
                try {
                  const todayStr = new Date().toISOString().split('T')[0];
                  const availRes = await venueApi.getVenueAvailability(venueId, todayStr);
                  const availFacilities = availRes?.data?.facilities || [];
                  const allOpenSlots = availFacilities.flatMap((fac: any) =>
                    (fac.slots || []).filter((s: any) => s.isAvailable)
                  );
                  const prices = allOpenSlots
                    .map((s: any) => Number(s.price))
                    .filter((p: number) => !isNaN(p) && p > 0);
                  if (prices.length > 0) minPrice = Math.min(...prices);
                  slotsToday = Array.from(
                    new Set(
                      allOpenSlots
                        .map((s: any) => {
                          if (!s.startTime) return '';
                          const parts = String(s.startTime).split(':');
                          let h = parseInt(parts[0], 10);
                          const m = parts[1] || '00';
                          const ampm = h >= 12 ? 'PM' : 'AM';
                          h = h % 12 || 12;
                          return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
                        })
                        .filter(Boolean)
                    )
                  ) as string[];
                } catch {
                  // keep empty
                }
              }

              return {
                ...v,
                venueId: venueId || v.venueId,
                organizationUuid: resolvedOrgUuid || v.organizationUuid,
                banner: v.banner || orgProfile?.banner || matchedOrg?.banner || undefined,
                logo: v.logo || orgProfile?.logo || matchedOrg?.logo || undefined,
                city: v.city || orgProfile?.city || matchedOrg?.city || undefined,
                addressLine1: v.addressLine1 || orgProfile?.address || matchedOrg?.address || undefined,
                profile: orgProfile || v.profile,
                facilities: facilities.length > 0 ? facilities : (v.facilities || []),
                totalFacilities: realFacilityCount,
                slotsToday,
                startingPrice: minPrice ?? v.startingPrice,
                sportsOffered: Array.from(sportsSet).filter(Boolean),
              };
            })
          );

          // Only keep configured venues with at least 1 real court/facility
          const validVenues = enriched.filter((v) => {
            const vName = (v.name || '').toLowerCase().trim();
            if (nonVenueOrgNames.has(vName)) return false;
            const count = v.totalFacilities || v.facilities?.length || 0;
            return count > 0;
          });

          setPublicVenues(validVenues);
        } else {
          setPublicVenues([]);
        }
      } catch {
        setPublicVenues([]);
      }
    };

    loadMarketplaceData();

    // 5. Fetch public community sessions
    const loadSessions = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      CommunityService.getAllSessions()
        .then((res: any) => {
          const list = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
          setSessions(list);
        })
        .catch(() => { });
    };

    loadSessions();
    const sessionInterval = setInterval(loadSessions, 30000);

    return () => {
      clearInterval(interval);
      clearInterval(champInterval);
      clearInterval(sessionInterval);
    };
  }, []);

  // Extract Places for Filter Bar
  const availablePlaces = useMemo(() => {
    return extractAvailablePlaces(tournaments, championships, publicVenues, publicAcademies, publicCoaches);
  }, [tournaments, championships, publicVenues, publicAcademies, publicCoaches]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSport('All');
    setSelectedPlace('All');
  };

  // Filtered Datasets
  const filteredTournaments = useMemo(() => {
    return tournaments.filter((t) => {
      const matchesSport = matchSport(t.sport, selectedSport);
      const matchesPlace = matchPlace(t, selectedPlace);
      const matchesQuery = matchSearchQuery(`${t.name} ${t.sport} ${t.location || ''} ${t.description || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [tournaments, selectedSport, selectedPlace, searchQuery]);

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      const matchesSport = matchSport(a.sport, selectedSport);
      const matchesPlace = matchPlace({ location: a.venueName, city: a.city, state: a.state }, selectedPlace);
      const matchesQuery = matchSearchQuery(
        `${a.title || ''} ${a.sport || ''} ${a.venueName || ''} ${a.city || ''} ${a.district || ''} ${a.state || ''} ${a.organizerName || ''} ${a.content || ''}`,
        searchQuery
      );
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [announcements, selectedSport, selectedPlace, searchQuery]);

  const filteredChampionships = useMemo(() => {
    return championships.filter((c) => {
      const matchesSport = matchSport(c.sport, selectedSport);
      const matchesPlace = matchPlace(c, selectedPlace);
      const matchesQuery = matchSearchQuery(`${c.name} ${c.sport} ${c.location || ''} ${c.venue || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [championships, selectedSport, selectedPlace, searchQuery]);

  const filteredVenues = useMemo(() => {
    return publicVenues.filter((v) => {
      const matchesSport = matchVenueSport(v, selectedSport);
      const matchesPlace = matchPlace(v, selectedPlace);
      const sportsText = Array.isArray(v.sportsOffered)
        ? v.sportsOffered.join(' ')
        : Array.isArray(v.sports)
          ? v.sports.map((s: any) => (typeof s === 'string' ? s : s.sportName || '')).join(' ')
          : String(v.sportsOffered || '');
      const amenitiesText = Array.isArray(v.amenities)
        ? v.amenities.map((a: any) => (typeof a === 'string' ? a : a.amenityName || '')).join(' ')
        : '';
      const searchPayload = `${v.name || ''} ${v.venueType || ''} ${v.city || ''} ${v.state || ''} ${v.addressLine1 || ''} ${v.address || ''} ${sportsText} ${amenitiesText}`;
      const matchesQuery = matchSearchQuery(searchPayload, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [publicVenues, selectedSport, selectedPlace, searchQuery]);

  const filteredAcademies = useMemo(() => {
    return publicAcademies.filter((a) => {
      const matchesSport = matchAcademySport(a, selectedSport);
      const matchesPlace = matchPlace(a, selectedPlace);
      const sportsText = `${a.profile?.sportsOffered || ''} ${a.sportsOffered || ''} ${a.sportType || ''} ${(a.tags || []).join(' ')}`;
      const searchPayload = `${a.name || ''} ${sportsText} ${a.city || ''} ${a.profile?.city || ''} ${a.location || ''} ${a.address || ''} ${a.profile?.bio || ''} ${a.description || ''}`;
      const matchesQuery = matchSearchQuery(searchPayload, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [publicAcademies, selectedSport, selectedPlace, searchQuery]);

  const filteredCoaches = useMemo(() => {
    return publicCoaches.filter((c) => {
      const matchesSport = matchCoachSport(c, selectedSport);
      const matchesPlace = matchPlace(c, selectedPlace);
      const searchPayload = `${c.name || ''} ${c.specialization || ''} ${c.city || ''} ${c.state || ''} ${c.sportsOffered || ''}`;
      const matchesQuery = matchSearchQuery(searchPayload, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [publicCoaches, selectedSport, selectedPlace, searchQuery]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchesSport = selectedSport === 'All' || !selectedSport || (s.sport || '').toLowerCase().includes(selectedSport.toLowerCase());
      const matchesPlace = selectedPlace === 'All' || !selectedPlace || `${s.venueName || ''} ${s.city || ''} ${s.state || ''}`.toLowerCase().includes(selectedPlace.toLowerCase());
      const matchesQuery = matchSearchQuery(`${s.title || ''} ${s.sport || ''} ${s.venueName || ''} ${s.city || ''} ${s.state || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [sessions, selectedSport, selectedPlace, searchQuery]);

  const filteredLiveScores = useMemo(() => {
    return liveScores.filter((s) => {
      const cfg = s.scoreMeta?.config || {};
      const matchesSport = matchSport(cfg.sport || cfg.category, selectedSport);
      const matchesPlace = matchPlace({ location: cfg.courtName, city: cfg.city }, selectedPlace);
      const matchesQuery = matchSearchQuery(`${cfg.tournamentName || ''} ${cfg.courtName || ''} ${cfg.teamAName || ''} ${cfg.teamBName || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [liveScores, selectedSport, selectedPlace, searchQuery]);

  const filteredFinishedScores = useMemo(() => {
    return finishedScores.filter((s) => {
      const cfg = s.scoreMeta?.config || {};
      const matchesSport = matchSport(cfg.sport || cfg.category, selectedSport);
      const matchesPlace = matchPlace({ location: cfg.courtName, city: cfg.city }, selectedPlace);
      const matchesQuery = matchSearchQuery(
        `${cfg.tournamentName || ''} ${cfg.courtName || ''} ${cfg.teamAName || ''} ${cfg.teamBName || ''} ${cfg.category || ''}`,
        searchQuery
      );
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [finishedScores, selectedSport, selectedPlace, searchQuery]);

  const liveAuctionChampionships = filteredChampionships.filter(
    (c) => c.stage === 'AUCTION_STAGE' || c.stage === 'AUCTION_PAUSED' || c.stage === 'AUCTION'
  );

  const totalResults =
    filteredTournaments.length +
    filteredAnnouncements.length +
    filteredChampionships.length +
    filteredVenues.length +
    filteredAcademies.length +
    filteredCoaches.length +
    filteredLiveScores.length +
    filteredFinishedScores.length;

  const isFiltering =
    searchQuery.trim() !== '' || selectedSport.toLowerCase() !== 'all' || selectedPlace.toLowerCase() !== 'all';

  const mobileCategories: Array<{ id: 'tournaments' | 'academies' | 'bookings' | 'live-score'; label: string }> = [
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'academies', label: 'Academies' },
    { id: 'bookings', label: 'Bookings' },
    { id: 'live-score', label: 'Live Score' },
  ];

  return (
    <div className="h-[100dvh] md:min-h-screen w-full max-w-full overflow-hidden md:overflow-visible bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground relative select-none">
      <FestivalExperience
        surface="MARKETPLACE"
        onFestivalLoaded={setActiveFestival}
      />
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          1. MOBILE VIEW ONLY (hidden on md and above)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div
        className="block md:hidden h-full overflow-y-auto overscroll-none touch-pan-y max-w-full pb-28 safe-area-top"
        style={{
          paddingTop: 'max(1.25rem, calc(env(safe-area-inset-top, 0px) + 0.75rem))',
        }}
      >
        {/* â”€â”€â”€ Top-Level App Mode Switcher (ATHLON â†” MARKET) â”€â”€â”€ */}
        <div className="w-full max-w-lg mx-auto px-3.5 sm:px-4 flex justify-center">
          <AppModeSwitcher />
        </div>

        <main className="w-full max-w-lg mx-auto px-3.5 sm:px-4 flex flex-col gap-3.5 pt-1.5">

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              HYPER-STYLISH ATHLETIC ARENA HERO (Theme Adaptive)
             â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          <section
            className="relative w-full h-[205px] sm:h-[215px] rounded-[26px] overflow-hidden border shadow-xl transition-all select-none"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
              boxShadow: '0 12px 32px -6px var(--athlon-shadow, rgba(0, 0, 0, 0.15)), 0 0 0 1px var(--athlon-border), inset 0 1px 1px 0 rgba(255, 255, 255, 0.12)',
            }}
          >
            <AnimatePresence initial={false} mode="sync">
              {mobileHeroSlide === 'FESTIVAL_BANNER' && combinedMarketBanners[mobileBannerIndex] ? (
                <motion.div
                  key={`marketing-banner-slide-${combinedMarketBanners[mobileBannerIndex].id}`}
                  initial={{ opacity: 0, scale: 0.98, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.985, y: -6 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 z-10 w-full h-full overflow-hidden will-change-[transform,opacity]"
                >
                  {(() => {
                    const b = combinedMarketBanners[mobileBannerIndex];
                    const onBannerClick = () => {
                      if (b.bannerUuid) HeroBannerService.trackClick(b.bannerUuid);
                    };
                    if (b.ctaUrl) {
                      if (b.openInNewTab || b.ctaUrl.startsWith('http')) {
                        return (
                          <a
                            href={b.ctaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={onBannerClick}
                            className="block w-full h-full"
                          >
                            <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />
                          </a>
                        );
                      }
                      return (
                        <Link href={b.ctaUrl} onClick={onBannerClick} className="block w-full h-full">
                          <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />
                        </Link>
                      );
                    }
                    return <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />;
                  })()}
                  {combinedMarketBanners[mobileBannerIndex].badgeLabel && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold backdrop-blur-sm pointer-events-none">
                      {combinedMarketBanners[mobileBannerIndex].badgeLabel}
                    </span>
                  )}
                </motion.div>
              ) : mobileHeroSlide === 'CARD' ? (
                <motion.div
                  key="marketing-hero-card"
                  initial={{ opacity: 0, scale: 0.98, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.985, y: -6 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 w-full h-full px-5 py-3.5 flex flex-col justify-center will-change-[transform,opacity]"
                >
                  {/* 1. Top Edge Neon Energy Rail */}
                  <div
                    className="absolute top-0 inset-x-0 h-[2px] opacity-75 pointer-events-none z-0"
                    style={{
                      background: 'linear-gradient(90deg, transparent 0%, var(--athlon-primary) 50%, transparent 100%)',
                    }}
                  />

                  {/* 2. Stadium Floodlight Spotlight Beams & Multi-Layered Neon Halos */}
                  <div
                    className="absolute -top-16 -right-16 w-60 h-60 rounded-full blur-3xl pointer-events-none opacity-50 dark:opacity-70 animate-pulse duration-1000 z-0"
                    style={{
                      background: 'radial-gradient(circle, var(--athlon-primary) 0%, rgba(52, 211, 153, 0.4) 40%, transparent 75%)',
                    }}
                  />
                  <div
                    className="absolute -bottom-16 -left-16 w-52 h-52 rounded-full blur-3xl pointer-events-none opacity-25 dark:opacity-40 z-0"
                    style={{
                      background: 'radial-gradient(circle, var(--athlon-primary-light, #54AC68) 0%, rgba(34, 197, 94, 0.2) 50%, transparent 80%)',
                    }}
                  />
                  <div
                    className="absolute top-1/3 right-1/4 w-36 h-36 rounded-full blur-2xl pointer-events-none opacity-20 dark:opacity-30 z-0"
                    style={{ backgroundColor: 'var(--athlon-primary)' }}
                  />

                  {/* 3. Tech Dot-Matrix Pattern with Precision Fade Mask */}
                  <div
                    className="absolute inset-0 pointer-events-none opacity-[0.16] dark:opacity-[0.24] z-0"
                    style={{
                      backgroundImage: 'radial-gradient(circle, var(--athlon-primary) 1.2px, transparent 1.2px)',
                      backgroundSize: '16px 16px',
                      maskImage: 'radial-gradient(ellipse 85% 85% at 75% 25%, black 20%, transparent 80%)',
                      WebkitMaskImage: 'radial-gradient(ellipse 85% 85% at 75% 25%, black 20%, transparent 80%)',
                    }}
                  />

                  {/* 4. Diagonal Athletic Turf / Carbon Speed Texture */}
                  <div
                    className="absolute inset-0 pointer-events-none opacity-[0.035] dark:opacity-[0.06] z-0"
                    style={{
                      backgroundImage: 'repeating-linear-gradient(45deg, var(--athlon-primary) 0, var(--athlon-primary) 1px, transparent 0, transparent 12px)',
                    }}
                  />

                  {/* 5. Comprehensive Multi-Sport Arena, Stadium & Court Wireframe Skeleton */}
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden z-0"
                    viewBox="0 0 360 260"
                    preserveAspectRatio="xMidYMid slice"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="athlonHeroGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--athlon-primary)" stopOpacity="0.5" />
                        <stop offset="60%" stopColor="var(--athlon-primary)" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="athlonBeamGradient" x1="100%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="var(--athlon-primary)" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="var(--athlon-primary)" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Stadium Floodlight Cones */}
                    <polygon points="340,-20 200,240 250,240 370,-20" fill="url(#athlonBeamGradient)" opacity="0.32" />

                    {/* â”€â”€â”€ STADIUM ARENA BOWL ARCHITECTURAL SKELETON â”€â”€â”€ */}
                    <g opacity="0.32" stroke="var(--athlon-primary)">
                      {/* Outer Grandstand Rim & Tiers */}
                      <ellipse cx="295" cy="55" rx="120" ry="72" fill="none" strokeWidth="1.2" strokeDasharray="3 3" />
                      <ellipse cx="295" cy="55" rx="100" ry="60" fill="none" strokeWidth="0.8" opacity="0.6" />
                      <ellipse cx="295" cy="55" rx="82" ry="48" fill="none" strokeWidth="1" />
                      <ellipse cx="295" cy="55" rx="66" ry="38" fill="none" strokeWidth="0.75" strokeDasharray="2 2" />

                      {/* Stadium Radial Structural Truss Ribs */}
                      <line x1="295" y1="55" x2="175" y2="55" strokeWidth="0.75" opacity="0.4" />
                      <line x1="295" y1="55" x2="200" y2="15" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="235" y2="-10" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="295" y2="-17" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="355" y2="-10" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="390" y2="15" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="415" y2="55" strokeWidth="0.75" opacity="0.4" />
                      <line x1="295" y1="55" x2="390" y2="95" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="355" y2="120" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="295" y2="127" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="235" y2="120" strokeWidth="0.75" opacity="0.5" />
                      <line x1="295" y1="55" x2="200" y2="95" strokeWidth="0.75" opacity="0.5" />

                      {/* Arena Floodlight Mast Skeleton Tower */}
                      <g transform="translate(332, 2)">
                        <polygon points="0,0 8,-12 16,0" fill="none" strokeWidth="1" />
                        <line x1="4" y1="-6" x2="12" y2="-6" strokeWidth="0.7" />
                        <circle cx="2" cy="-12" r="1.5" fill="var(--athlon-primary)" />
                        <circle cx="8" cy="-15" r="1.5" fill="var(--athlon-primary)" />
                        <circle cx="14" cy="-12" r="1.5" fill="var(--athlon-primary)" />
                      </g>
                    </g>

                    {/* â”€â”€â”€ ISOMETRIC COURT SKELETON (BADMINTON / TENNIS) â”€â”€â”€ */}
                    <g transform="translate(205, 52)" opacity="0.38" stroke="var(--athlon-primary)">
                      {/* Court Outer Perimeter Wireframe */}
                      <polygon points="15,40 85,0 150,35 80,75" fill="none" strokeWidth="1.2" />
                      {/* Singles Sidelines */}
                      <line x1="22" y1="36" x2="87" y2="-1" strokeWidth="0.7" strokeDasharray="3 2" />
                      <line x1="73" y1="71" x2="138" y2="34" strokeWidth="0.7" strokeDasharray="3 2" />
                      {/* Center Division / Net Wireframe & Posts */}
                      <polygon points="50,20 115,55 115,44 50,9" fill="rgba(84, 172, 104, 0.08)" strokeWidth="1" />
                      {/* Net Mesh Crosshatches */}
                      <line x1="62" y1="17" x2="62" y2="28" strokeWidth="0.6" />
                      <line x1="74" y1="23" x2="74" y2="34" strokeWidth="0.6" />
                      <line x1="86" y1="30" x2="86" y2="41" strokeWidth="0.6" />
                      <line x1="98" y1="37" x2="98" y2="48" strokeWidth="0.6" />
                      <line x1="110" y1="44" x2="110" y2="55" strokeWidth="0.6" />
                      {/* Net Posts */}
                      <line x1="50" y1="20" x2="50" y2="6" strokeWidth="1.8" strokeLinecap="round" />
                      <line x1="115" y1="55" x2="115" y2="41" strokeWidth="1.8" strokeLinecap="round" />
                      {/* Service Lines */}
                      <line x1="32" y1="30" x2="67" y2="49" strokeWidth="0.7" />
                      <line x1="97" y1="26" x2="132" y2="45" strokeWidth="0.7" />
                      <line x1="50" y1="40" x2="115" y2="35" strokeWidth="0.7" />
                    </g>

                    {/* â”€â”€â”€ FOOTBALL / TURF PITCH SKELETON â”€â”€â”€ */}
                    <g transform="translate(18, 148)" opacity="0.22" stroke="var(--athlon-primary)">
                      {/* Touchlines & Halfway Line */}
                      <rect x="0" y="0" width="130" height="75" rx="3" fill="none" strokeWidth="1" />
                      <line x1="65" y1="0" x2="65" y2="75" strokeWidth="0.9" />
                      {/* Center Circle & Spot */}
                      <circle cx="65" cy="37.5" r="16" fill="none" strokeWidth="0.9" />
                      <circle cx="65" cy="37.5" r="2" fill="var(--athlon-primary)" />
                      {/* Left Penalty Box & Goal Area */}
                      <rect x="0" y="16" width="24" height="43" fill="none" strokeWidth="0.8" />
                      <rect x="0" y="26" width="9" height="23" fill="none" strokeWidth="0.7" />
                      <path d="M 24 30 A 10 10 0 0 1 24 45" fill="none" strokeWidth="0.75" />
                      {/* Right Penalty Box & Goal Area */}
                      <rect x="106" y="16" width="24" height="43" fill="none" strokeWidth="0.8" />
                      <rect x="121" y="26" width="9" height="23" fill="none" strokeWidth="0.7" />
                      <path d="M 106 30 A 10 10 0 0 0 106 45" fill="none" strokeWidth="0.75" />
                    </g>

                    {/* â”€â”€â”€ SPORTS EQUIPMENT SKELETONS (Racket, Shuttlecock, Ball Seams) â”€â”€â”€ */}
                    {/* 1. Badminton Racket Wireframe Skeleton (Positioned at the beginning of "COMPETE TODAY.") */}
                    <g transform="translate(36, 62) rotate(-26)" opacity="0.38" stroke="var(--athlon-primary)">
                      {/* Dual-Bevel Isometric Racket Head Rim */}
                      <ellipse cx="0" cy="0" rx="17" ry="23" fill="rgba(84, 172, 104, 0.05)" strokeWidth="1.4" />
                      <ellipse cx="0" cy="0" rx="15.5" ry="21.5" fill="none" strokeWidth="0.6" opacity="0.7" />
                      {/* High-Tension Racket Strings Matrix */}
                      <line x1="-11" y1="-14" x2="-11" y2="14" strokeWidth="0.5" />
                      <line x1="-5.5" y1="-20" x2="-5.5" y2="20" strokeWidth="0.5" />
                      <line x1="0" y1="-23" x2="0" y2="23" strokeWidth="0.6" />
                      <line x1="5.5" y1="-20" x2="5.5" y2="20" strokeWidth="0.5" />
                      <line x1="11" y1="-14" x2="11" y2="14" strokeWidth="0.5" />
                      <line x1="-14" y1="-12" x2="14" y2="-12" strokeWidth="0.5" />
                      <line x1="-16" y1="-6" x2="16" y2="-6" strokeWidth="0.5" />
                      <line x1="-17" y1="0" x2="17" y2="0" strokeWidth="0.6" />
                      <line x1="-16" y1="6" x2="16" y2="6" strokeWidth="0.5" />
                      <line x1="-14" y1="12" x2="14" y2="12" strokeWidth="0.5" />
                      {/* Built-in T-Joint & Shaft */}
                      <polygon points="-4.5,22 4.5,22 1.5,30 -1.5,30" fill="rgba(84, 172, 104, 0.2)" strokeWidth="1" />
                      <line x1="0" y1="30" x2="0" y2="60" strokeWidth="1.6" />
                      {/* Ergonomic Contour Grip Handle */}
                      <rect x="-3" y="60" width="6" height="26" rx="1.5" fill="rgba(84, 172, 104, 0.12)" strokeWidth="1.2" />
                      <line x1="-3" y1="66" x2="3" y2="67" strokeWidth="0.6" />
                      <line x1="-3" y1="72" x2="3" y2="73" strokeWidth="0.6" />
                      <line x1="-3" y1="78" x2="3" y2="79" strokeWidth="0.6" />
                      {/* Butt Cap */}
                      <rect x="-4" y="85" width="8" height="2.5" rx="0.8" fill="var(--athlon-primary)" strokeWidth="0.8" />
                    </g>

                    {/* 2. Premium Aerodynamic Tournament Feather Shuttlecock */}
                    <g transform="translate(170, 24) rotate(28) scale(0.7)" opacity="0.45" stroke="var(--athlon-primary)">
                      {/* Flight Wind Trails */}
                      <path d="M -16 6 Q -26 12 -34 14" fill="none" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.45" />
                      <path d="M -14 0 Q -24 5 -32 6" fill="none" strokeWidth="0.65" strokeDasharray="2 3" opacity="0.35" />

                      {/* Translucent Feather Cone Fill */}
                      <path
                        d="M -5 7 C -7 -2 -11 -12 -16 -23 C -8 -26 8 -26 16 -23 C 11 -12 7 -2 5 7 Z"
                        fill="rgba(84, 172, 104, 0.08)"
                        stroke="none"
                      />

                      {/* Feather Outer Flared Contours */}
                      <path d="M -5 7 C -7 -2 -11 -12 -16 -23" fill="none" strokeWidth="1.2" />
                      <path d="M 5 7 C 7 -2 11 -12 16 -23" fill="none" strokeWidth="1.2" />

                      {/* 16 Overlapping Feather Shafts (Rachis Spines) */}
                      <line x1="0" y1="7" x2="0" y2="-24.5" strokeWidth="0.8" />
                      <line x1="-1.8" y1="7" x2="-3.2" y2="-24.2" strokeWidth="0.65" />
                      <line x1="1.8" y1="7" x2="3.2" y2="-24.2" strokeWidth="0.65" />
                      <line x1="-3.5" y1="7" x2="-6.8" y2="-24" strokeWidth="0.65" />
                      <line x1="3.5" y1="7" x2="6.8" y2="-24" strokeWidth="0.65" />
                      <line x1="-4.6" y1="7" x2="-11" y2="-23.6" strokeWidth="0.65" />
                      <line x1="4.6" y1="7" x2="11" y2="-23.6" strokeWidth="0.65" />

                      {/* Scalloped Individual Feather Tips Crown */}
                      <path
                        d="M -16 -23 C -15.5 -26.5 -12.5 -26.5 -11 -23.5 C -10 -27 -7 -27 -5.5 -24 C -4.5 -27.5 -1.5 -27.5 0 -24.5 C 1.5 -27.5 4.5 -27.5 5.5 -24 C 7 -27 10 -27 11 -23.5 C 12.5 -26.5 15.5 -26.5 16 -23"
                        fill="none"
                        strokeWidth="0.9"
                        strokeLinecap="round"
                      />
                      <ellipse cx="0" cy="-23.5" rx="16" ry="3.2" fill="none" strokeWidth="0.5" strokeDasharray="3 2" opacity="0.6" />

                      {/* Dual Binding Thread Lines (The signature twin rings of tournament shuttles) */}
                      <ellipse cx="0" cy="-6" rx="8.5" ry="2" fill="none" strokeWidth="0.9" />
                      <ellipse cx="0" cy="-6" rx="8.5" ry="2" fill="none" strokeWidth="0.9" strokeDasharray="2 1.5" />
                      <ellipse cx="0" cy="-14.5" rx="12.2" ry="2.6" fill="none" strokeWidth="0.9" strokeDasharray="2.5 1.5" />

                      {/* Feather Vane Texture Shading */}
                      <line x1="-12" y1="-14" x2="-14.5" y2="-19" strokeWidth="0.5" opacity="0.7" />
                      <line x1="12" y1="-14" x2="14.5" y2="-19" strokeWidth="0.5" opacity="0.7" />
                      <line x1="-8" y1="-6" x2="-10" y2="-10" strokeWidth="0.5" opacity="0.6" />
                      <line x1="8" y1="-6" x2="10" y2="-10" strokeWidth="0.5" opacity="0.6" />

                      {/* Cork Base Ribbon Collar (Signature colored tape band) */}
                      <rect x="-5" y="7" width="10" height="3" rx="0.5" fill="rgba(84, 172, 104, 0.35)" strokeWidth="0.9" />

                      {/* Natural Rounded Cork Dome Base */}
                      <path
                        d="M -5 10 C -5 15.5 5 15.5 5 10 Z"
                        fill="rgba(84, 172, 104, 0.25)"
                        strokeWidth="1.1"
                      />
                    </g>

                    {/* 3. Sports Ball Geodesic / Seam Skeleton (Basketball & Tennis curved arcs) */}
                    <g transform="translate(230, 185)" opacity="0.25" stroke="var(--athlon-primary)">
                      <circle cx="0" cy="0" r="16" fill="none" strokeWidth="1.2" />
                      <path d="M -16 0 A 16 16 0 0 1 16 0" fill="none" strokeWidth="0.8" />
                      <path d="M 0 -16 A 16 16 0 0 1 0 16" fill="none" strokeWidth="0.8" />
                      <path d="M -11 -11 C -4 -4, -4 4, -11 11" fill="none" strokeWidth="0.8" strokeDasharray="2 1" />
                      <path d="M 11 -11 C 4 -4, 4 4, 11 11" fill="none" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>

                    {/* 4. Running Track Curved Velocity Lanes */}
                    <g opacity="0.28" stroke="var(--athlon-primary)">
                      <ellipse cx="320" cy="40" rx="145" ry="110" fill="none" strokeWidth="0.8" strokeDasharray="4 4" />
                      <ellipse cx="320" cy="40" rx="180" ry="135" fill="none" strokeWidth="1" />
                      <ellipse cx="320" cy="40" rx="215" ry="160" fill="none" strokeWidth="0.8" strokeDasharray="2 2" />
                    </g>

                    {/* Velocity Chevrons in Top-Right */}
                    <g transform="translate(295, 14)" stroke="var(--athlon-primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.35">
                      <line x1="0" y1="0" x2="6" y2="10" />
                      <line x1="6" y1="10" x2="0" y2="20" />
                      <line x1="8" y1="0" x2="14" y2="10" />
                      <line x1="14" y1="10" x2="8" y2="20" />
                      <line x1="16" y1="0" x2="22" y2="10" />
                      <line x1="22" y1="10" x2="16" y2="20" />
                    </g>

                    {/* Technical Reticles & Grid Coordinates */}
                    <path d="M 335 150 L 345 150 M 340 145 L 340 155" stroke="var(--athlon-primary)" strokeWidth="1" opacity="0.3" />
                    <path d="M 28 215 L 36 215 M 32 211 L 32 219" stroke="var(--athlon-primary)" strokeWidth="0.8" opacity="0.25" />
                    <path d="M 16 12 L 22 12 M 16 12 L 16 18" stroke="var(--athlon-primary)" strokeWidth="1" opacity="0.35" />
                    <path d="M 344 248 L 338 248 M 344 248 L 344 242" stroke="var(--athlon-primary)" strokeWidth="1" opacity="0.35" />
                  </svg>



                  {/* 8. Top Specular Arc Light */}
                  <div className="absolute inset-x-0 top-0 h-[35%] bg-gradient-to-b from-white/[0.12] dark:from-white/[0.04] via-transparent to-transparent pointer-events-none z-0" />

                  <div className="relative z-10 space-y-2.5 -mt-1">
                    {/* 1. Live Platform Ticker Pill */}
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full border backdrop-blur-md"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'var(--athlon-primary)',
                        }}
                      >
                        <span className="relative flex h-2 w-2">
                          <span
                            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                            style={{ backgroundColor: 'var(--athlon-primary)' }}
                          />
                          <span
                            className="relative inline-flex rounded-full h-2 w-2"
                            style={{ backgroundColor: 'var(--athlon-primary)' }}
                          />
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                          Live Sports
                        </span>
                      </div>
                    </div>

                    {/* 2. Bold Hero Typography */}
                    <div className="space-y-1">
                      <h1 className="text-[19px] sm:text-[21px] font-black leading-[1.14] tracking-tight uppercase text-foreground">
                        <span>Compete Today.</span>
                        <br />
                        <span className="text-primary drop-shadow-[0_2px_12px_var(--athlon-primary-glow)]">
                          Champion Tomorrow.
                        </span>
                      </h1>
                      <p className="text-[11px] text-text-secondary leading-relaxed font-medium pt-0.5">
                        Discover tournaments, reserve courts, and track live match scoring instantly.
                      </p>
                    </div>

                    {/* 3. Action Buttons */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <Link
                        href="/tournaments"
                        className="flex items-center justify-center gap-1.5 text-[9.5px] font-bold px-3 py-2.5 rounded-xl hover:scale-[1.02] active:scale-95 transition-all shadow-md tracking-wider uppercase"
                        style={{
                          backgroundColor: 'var(--athlon-primary)',
                          color: 'var(--athlon-primary-foreground)',
                          boxShadow: '0 4px 16px var(--athlon-primary-glow)',
                        }}
                      >
                        <Trophy className="w-3.5 h-3.5" strokeWidth={2.2} style={{ color: 'var(--athlon-primary-foreground)' }} />
                        <span>Tournaments</span>
                      </Link>
                      <Link
                        href="/venues"
                        className="flex items-center justify-center gap-1.5 border text-[9.5px] font-bold px-3 py-2.5 rounded-xl active:scale-95 transition-all shadow-sm tracking-wider uppercase backdrop-blur-md"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                          color: 'var(--athlon-text)',
                        }}
                      >
                        <Building2 className="w-3.5 h-3.5 text-primary" strokeWidth={2.2} />
                        <span>Book Venues</span>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`marketing-sports-3d-${currentMobileSport.id}`}
                  initial={{ opacity: 0, scale: 0.98, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.985, y: -6 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 z-10 w-full h-full overflow-hidden will-change-[transform,opacity]"
                  style={{ backgroundColor: 'var(--athlon-card)' }}
                >
                  <div className="relative z-10 w-full h-full grid grid-cols-12 items-center px-4 py-3 gap-1">
                    {/* Left Top Logo & Athletic Display Copy */}
                    <div className="col-span-5 h-full flex flex-col justify-center gap-2.5 min-w-0 py-1">
                      <div className="flex items-center justify-start overflow-visible">
                        <AthlonLogo height={90} className="-mt-8 -mb-3 -ml-5 max-w-none shrink-0" />
                      </div>

                      <div className="space-y-1.5 pl-0.5">
                        <p
                          className={`${athleticDisplay.className} text-[19px] sm:text-[22px] font-extrabold italic uppercase leading-[1.02] tracking-wide text-foreground`}
                        >
                          <span className="block whitespace-nowrap">{currentMobileSport.headlineTop}</span>
                          <span className="block whitespace-nowrap text-primary">{currentMobileSport.headlineAccent}</span>
                        </p>
                        <p className="text-[10.5px] font-medium leading-[1.35] text-text-secondary max-w-[155px]">
                          {currentMobileSport.subtitle}
                        </p>
                      </div>
                    </div>

                    {/* Right Live 3D Sports Court Animation */}
                    <div className="col-span-7 h-full relative flex items-center justify-center overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center scale-[1.12] origin-center">
                        <Hero3DSportsShowcase
                          controlledSport={currentMobileSport.id}
                          compact
                          hideSwitcher
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Primary Categories with 3D Icons */}
          <section className="flex items-center justify-between w-full pt-1 pb-1 px-1">
            {mobileCategories.map((cat) => {
              const isLiveScore = cat.id === 'live-score';
              const hasLive = isLiveScore && liveScores.length > 0;

              return (
                <Link
                  href={`/${cat.id}`}
                  key={cat.id}
                  className="flex flex-col items-center gap-1.5 shrink-0 group"
                >
                  <div
                    className="w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] rounded-[22px] sm:rounded-[24px] p-[3.5px] bg-white border border-black/[0.08] shadow-[0_6px_16px_-4px_rgba(0,0,0,0.14),0_2px_6px_-2px_rgba(0,0,0,0.08)] dark:p-0 dark:bg-transparent dark:border-0 dark:shadow-none transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <div
                      className="relative w-full h-full rounded-[18.5px] sm:rounded-[20.5px] dark:rounded-[18px] flex flex-col items-center justify-center border dark:shadow-md overflow-hidden"
                      style={{
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-[35%] bg-gradient-to-b from-foreground/[0.04] to-transparent pointer-events-none" />

                      {hasLive && (
                        <span className="absolute top-1.5 right-1.5 flex h-2 w-2 z-10">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                        </span>
                      )}

                      <Athlon3DIcon
                        type={cat.id}
                        size={36}
                      />
                    </div>
                  </div>
                  <span
                    className="text-[10px] font-bold text-center tracking-tight transition-colors group-hover:text-primary"
                    style={{ color: 'var(--athlon-text-secondary)' }}
                  >
                    {cat.label}
                  </span>
                </Link>
              );
            })}
          </section>

          {/* Search & Filter Bar */}
          <section className="pt-1">
            <HomeSearchFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedSport={selectedSport}
              onSelectSport={setSelectedSport}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              availablePlaces={availablePlaces}
              totalResults={totalResults}
              onResetFilters={handleResetFilters}
            />
          </section>

          {/* If filtering and no matches */}
          {isFiltering && totalResults === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-border bg-card space-y-3 my-2">
              <Compass className="w-10 h-10 text-primary/40 mx-auto" />
              <h3 className="text-base font-black text-foreground">No Matches Found</h3>
              <p className="text-xs text-foreground/50 max-w-xs mx-auto">
                No venues, academies, coaches, or tournaments match your filters.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl text-xs font-black shadow-md hover:scale-105 transition-all"
                style={{
                  backgroundColor: 'var(--athlon-primary)',
                  color: 'var(--athlon-primary-foreground)',
                }}
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              {/* â”€â”€ MOBILE SECTION 1: LIVE PLAYER AUCTIONS â”€â”€ */}
              {liveAuctionChampionships.length > 0 && (
                <section className="pt-1">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground">
                        Live Player Auctions ({liveAuctionChampionships.length})
                      </h2>
                    </div>
                    <span className="text-[9.5px] font-bold uppercase text-red-400">
                      ðŸ”´ Live Bids
                    </span>
                  </div>

                  <div className="flex items-stretch gap-3 overflow-x-auto pb-3 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                    {liveAuctionChampionships.map((champ) => (
                      <div
                        key={champ.championshipUuid}
                        className="snap-start shrink-0 w-[calc(100vw-3rem)] sm:w-[340px] max-w-[380px] rounded-2xl border p-5 shadow-lg space-y-3.5 overflow-hidden relative flex flex-col justify-between"
                        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'rgba(239, 68, 68, 0.4)' }}
                      >
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-rose-500 to-primary animate-pulse" />

                        <div className="flex items-center justify-between pt-1">
                          <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                            LIVE AUCTION
                          </span>
                          <span className="text-[10px] text-foreground/50 font-bold uppercase truncate max-w-[140px]">
                            {champ.sport || 'Badminton'}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-xs font-bold text-foreground tracking-tight line-clamp-1">
                            {champ.name}
                          </h3>
                          <p className="text-[11px] text-foreground/60 line-clamp-1">
                            {champ.location || champ.venue || 'Arena'} â€¢ Live Franchise Draft Floor
                          </p>
                        </div>

                        <div
                          className="p-3 rounded-xl border flex items-center justify-between text-xs"
                          style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                        >
                          <span className="text-foreground/60 font-semibold">Franchises:</span>
                          <span className="font-mono font-black text-primary">{champ.registeredTeamsCount || champ.maxTeams || 0} Teams</span>
                        </div>

                        <Link
                          href={`/home/team-championship/${champ.championshipUuid}/auction`}
                          className="w-full py-2.5 bg-gradient-to-r from-red-500 via-rose-500 to-primary text-white font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-red-500/25 hover:brightness-110 active:scale-95 transition-all"
                        >
                          <Gavel className="w-3.5 h-3.5" />
                          <span>ENTER AUCTION ARENA</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ MOBILE SECTION 2: LIVE MATCH ARENA â”€â”€ */}
              {filteredLiveScores.length > 0 && (
                <section className="pt-1">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground">
                        Live Match Arena ({filteredLiveScores.length})
                      </h2>
                    </div>
                    <Link href="/live-score" className="text-[11px] font-semibold text-red-400 hover:underline flex items-center gap-0.5">
                      Live Scores <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="flex items-stretch gap-3 overflow-x-auto pb-3 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                    {filteredLiveScores.map((score) => {
                      const mMeta = score.scoreMeta || {};
                      const cfg = mMeta.config || {};
                      const mTeamAName = cfg.teamAName || (cfg.teamA ? cfg.teamA.join(' & ') : 'Team A');
                      const mTeamBName = cfg.teamBName || (cfg.teamB ? cfg.teamB.join(' & ') : 'Team B');
                      const mGi = mMeta.currentGameIndex || 0;
                      const mGames = mMeta.games || [];
                      const mCur = mGames[mGi] || {};
                      const mScoreA = mCur.scoreA ?? (score.teamAScore || 0);
                      const mScoreB = mCur.scoreB ?? (score.teamBScore || 0);
                      const mTourn = cfg.tournamentName || 'Tournament Match';
                      const mCat = cfg.category || 'Match';

                      return (
                        <div
                          key={score.scoreId || score.matchUuid}
                          className="snap-start shrink-0 w-[calc(100vw-3rem)] sm:w-[340px] max-w-[380px] rounded-2xl border p-5 shadow-lg space-y-3.5 overflow-hidden relative flex flex-col justify-between"
                          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'rgba(239, 68, 68, 0.4)' }}
                        >
                          <SportCardSkeletonBackground sport={cfg.sport || cfg.category || (score as any).sport || 'Badminton'} />
                          <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-pulse z-10" />

                          <div className="flex items-center justify-between pt-1 relative z-10">
                            <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                              Live Game {mGi + 1}
                            </span>
                            <span className="text-[10px] text-foreground/50 font-bold uppercase truncate max-w-[140px]">
                              {cfg.courtName || 'Court Arena'}
                            </span>
                          </div>

                          <div className="space-y-1 relative z-10">
                            <h3 className="text-[11px] font-bold text-primary uppercase tracking-wider truncate">
                              {mTourn} â€¢ {mCat}
                            </h3>
                          </div>

                          <div
                            className="p-3.5 rounded-xl border space-y-2.5 relative z-10"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <div className="w-6 h-6 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-[11px] text-primary shrink-0">
                                  {mTeamAName.charAt(0)}
                                </div>
                                <span className="text-xs font-black text-foreground truncate">{mTeamAName}</span>
                              </div>
                              <span className="text-base font-black font-mono tabular-nums ml-2 text-primary">{mScoreA}</span>
                            </div>

                            <div className="flex items-center justify-between border-t pt-2" style={{ borderColor: 'var(--athlon-border-subtle)' }}>
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <div className="w-6 h-6 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-bold text-[11px] text-foreground/70 shrink-0">
                                  {mTeamBName.charAt(0)}
                                </div>
                                <span className="text-xs font-black text-foreground truncate">{mTeamBName}</span>
                              </div>
                              <span className="text-base font-black font-mono tabular-nums ml-2 text-foreground">{mScoreB}</span>
                            </div>
                          </div>

                          <Link
                            href={`/live-score/${score.matchUuid}`}
                            className="w-full py-2.5 bg-gradient-to-r from-red-500 via-rose-500 to-primary text-white font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-red-500/25 hover:brightness-110 active:scale-95 transition-all relative z-10"
                          >
                            <Tv className="w-3.5 h-3.5" />
                            <span>WATCH LIVE SCORESHEET</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* â”€â”€ MOBILE SECTION: WEEKLY COMMUNITY SESSIONS â”€â”€ */}
              {filteredSessions.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-primary" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <span>Community Sessions</span>
                        <span className="text-[9.5px] font-mono text-primary font-bold bg-primary/10 px-1.5 py-0.2 rounded-full">
                          ({filteredSessions.length})
                        </span>
                      </h2>
                    </div>
                    <Link href="/login?redirect=/home" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      Explore<ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div
                    ref={mobileSessionsRef}
                    className="flex items-stretch gap-4 overflow-x-auto pb-3 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4"
                  >
                    {filteredSessions.map((session) => (
                      <div
                        key={session.sessionUuid}
                        className="snap-start shrink-0 w-[calc(100vw-3.2rem)] sm:w-[320px] max-w-[360px] flex"
                      >
                        <CommunitySessionCard
                          session={session}
                          isLoggedIn={false}
                          className="w-full h-full shadow-md"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ MOBILE SECTION 3: FEATURED SPORTS VENUES & TURFS â”€â”€ */}
              {filteredVenues.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-primary" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <span>Book Courts &amp; Turfs</span>
                        <span className="text-[9.5px] font-mono text-primary font-bold bg-primary/10 px-1.5 py-0.2 rounded-full">
                          ({filteredVenues.length})
                        </span>
                      </h2>
                    </div>
                    <Link href="/venues" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      Explore<ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div
                    ref={mobileVenuesRef}
                    className="flex items-stretch gap-4 overflow-x-auto pb-3 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4"
                  >
                    {filteredVenues.map((venue: any) => (
                      <div
                        key={venue.venueUuid || venue.venueId || venue.id}
                        className="snap-start shrink-0 w-[calc(100vw-3.2rem)] sm:w-[320px] max-w-[360px] flex"
                      >
                        <VenueMarketplaceCard venue={venue} className="h-full shadow-md" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ MOBILE SECTION 4: FEATURED SPORTS ACADEMIES & TRAINING CENTERS â”€â”€ */}
              {filteredAcademies.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-400" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <span>Training Academies</span>
                        <span className="text-[9.5px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.2 rounded-full">
                          ({filteredAcademies.length})
                        </span>
                      </h2>
                    </div>
                    <Link href="/academies" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      Explore<ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div
                    ref={mobileAcademiesRef}
                    className="flex items-stretch gap-4 overflow-x-auto pb-3 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4"
                  >
                    {filteredAcademies.map((academy: any) => (
                      <div
                        key={academy.uuid || academy.id}
                        className="snap-start shrink-0 w-[calc(100vw-3.2rem)] sm:w-[320px] max-w-[360px] flex"
                      >
                        <AcademyMarketplaceCard academy={academy} className="h-full shadow-md" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ MOBILE SECTION 5: PROFESSIONAL COACHES & MENTORS â”€â”€ */}
              {filteredCoaches.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <span>Professional Coaches</span>
                        <span className="text-[9.5px] font-mono text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.2 rounded-full">
                          ({filteredCoaches.length})
                        </span>
                      </h2>
                    </div>
                    <Link href="/coaches" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      Explore<ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div
                    ref={mobileCoachesRef}
                    className="flex items-stretch gap-4 overflow-x-auto pb-3 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4"
                  >
                    {filteredCoaches.map((coach: any) => (
                      <div
                        key={coach.uuid || coach.id}
                        className="snap-start shrink-0 w-[calc(100vw-3.2rem)] sm:w-[320px] max-w-[360px] flex"
                      >
                        <CoachMarketplaceCard coach={coach} className="h-full shadow-md" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Team Championships Carousel */}
              {filteredChampionships.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-primary" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground">
                        Team Championships ({filteredChampionships.length})
                      </h2>
                    </div>
                    <Link href="/tournaments" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      View All <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="flex items-stretch gap-4 overflow-x-auto pb-4 snap-x scroll-px-6 hide-scrollbar -mx-4 px-4">
                    {filteredChampionships.map((championship) => (
                      <div
                        key={championship.championshipId || championship.championshipUuid}
                        className="snap-start shrink-0 w-[calc(100vw-3rem)] sm:w-[320px] md:w-[340px] max-w-[360px]"
                      >
                        <PublicTeamChampionshipCard championship={championship} />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Tournaments Carousel */}
              {filteredTournaments.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 text-primary" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground">
                        Tournaments ({filteredTournaments.length})
                      </h2>
                    </div>
                    <Link href="/tournaments" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      View All <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="flex items-stretch gap-4 overflow-x-auto pb-4 snap-x scroll-px-6 hide-scrollbar -mx-4 px-4">
                    {filteredTournaments.map((tournament) => (
                      <div
                        key={tournament.tournamentId || tournament.tournamentUuid}
                        className="snap-start shrink-0 w-[calc(100vw-3rem)] sm:w-[320px] md:w-[340px] max-w-[360px]"
                      >
                        <PublicTournamentCard tournament={tournament} hrefPrefix="/tournaments" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Tournament Announcements / Flyers Carousel */}
              {filteredAnnouncements.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Megaphone className="w-3.5 h-3.5 text-amber-500" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground">
                        Announcements &amp; Flyers ({filteredAnnouncements.length})
                      </h2>
                    </div>
                    <Link href="/tournaments" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      View All <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="flex items-stretch gap-4 overflow-x-auto pb-4 snap-x scroll-px-6 hide-scrollbar -mx-4 px-4">
                    {filteredAnnouncements.map((announcement) => (
                      <div
                        key={announcement.uuid || announcement.id}
                        className="snap-start shrink-0 w-[calc(100vw-3rem)] sm:w-[320px] md:w-[340px] max-w-[360px]"
                      >
                        <PublicAnnouncementCard announcement={announcement} />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ MOBILE SECTION: RECENT MATCH RESULTS â”€â”€ */}
              {filteredFinishedScores.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                      <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <span>Recent Match Results</span>
                        <span className="text-[9.5px] font-mono text-primary font-bold bg-primary/10 border border-primary/20 px-1.5 py-0.2 rounded-full">
                          ({filteredFinishedScores.length})
                        </span>
                      </h2>
                    </div>
                    <Link href="/live-score" className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5">
                      View All <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                    {filteredFinishedScores.map((score, idx) => {
                      const sMeta = score.scoreMeta || {};
                      const cfg = sMeta.config || {};
                      const cleanName = (raw?: string) => (raw || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
                      const sTeamAName = cleanName(cfg.teamAName || (cfg.teamA ? cfg.teamA.join(' & ') : 'Team A'));
                      const sTeamBName = cleanName(cfg.teamBName || (cfg.teamB ? cfg.teamB.join(' & ') : 'Team B'));
                      const playersA = sTeamAName.split(/\s*(?:&|\/)\s*/).filter(Boolean);
                      const playersB = sTeamBName.split(/\s*(?:&|\/)\s*/).filter(Boolean);
                      const sGames = sMeta.games || [];
                      const gamesWonA = sGames.filter((g: any) => g.winner === 'A').length;
                      const gamesWonB = sGames.filter((g: any) => g.winner === 'B').length;
                      const isWinnerA = gamesWonA > gamesWonB;
                      const isWinnerB = gamesWonB > gamesWonA;
                      const sCategory = cfg.category || '';
                      const sTournament = cfg.tournamentName || 'Tournament Match';

                      return (
                        <Link
                          key={score.scoreId || idx}
                          href={`/live-score/${score.matchUuid}`}
                          className="group snap-start shrink-0 w-[calc(100vw-3rem)] sm:w-[320px] max-w-[360px] rounded-3xl border overflow-hidden shadow-xs hover:border-primary/45 transition-all flex flex-col justify-between"
                          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                        >
                          {/* Main Body */}
                          <div className="p-4 space-y-3">
                            {/* Header: Tournament + Category */}
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-black text-foreground truncate leading-tight">
                                {sTournament}
                              </p>
                              {sCategory && (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/55 block mt-0.5">
                                  {sCategory}
                                </span>
                              )}
                            </div>

                            {/* Two-Row Team & Per-Set Scoreboard */}
                            <div className="space-y-2">
                              {[
                                {
                                  key: 'A' as const,
                                  players: playersA,
                                  fallback: sTeamAName,
                                  isWinner: isWinnerA,
                                  setsWon: gamesWonA,
                                },
                                {
                                  key: 'B' as const,
                                  players: playersB,
                                  fallback: sTeamBName,
                                  isWinner: isWinnerB,
                                  setsWon: gamesWonB,
                                },
                              ].map((side) => (
                                <div
                                  key={side.key}
                                  className={`rounded-2xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-all ${side.isWinner ? 'border-primary/35 bg-primary/[0.06]' : ''
                                    }`}
                                  style={
                                    !side.isWinner
                                      ? {
                                        backgroundColor: 'var(--athlon-surface)',
                                        borderColor: 'var(--athlon-border-subtle)',
                                      }
                                      : undefined
                                  }
                                >
                                  {/* Stacked Clean Player Names + Winner Trophy */}
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    {side.players.length > 1 ? (
                                      side.players.map((p, pIdx) => (
                                        <div key={pIdx} className="flex items-center gap-1.5 min-w-0">
                                          <span
                                            className={`text-[12.5px] leading-tight truncate ${side.isWinner ? 'font-black text-foreground' : 'font-semibold text-foreground/70'
                                              }`}
                                          >
                                            {p}
                                          </span>
                                          {side.isWinner && (
                                            <Trophy className="w-3 h-3 text-amber-500 shrink-0" />
                                          )}
                                        </div>
                                      ))
                                    ) : (
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span
                                          className={`text-[12.5px] leading-tight truncate ${side.isWinner ? 'font-black text-foreground' : 'font-semibold text-foreground/70'
                                            }`}
                                        >
                                          {side.fallback}
                                        </span>
                                        {side.isWinner && (
                                          <Trophy className="w-3 h-3 text-amber-500 shrink-0" />
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* Compact Per-Set Score Tiles */}
                                  <div className="flex items-center gap-1 shrink-0">
                                    {sGames.length > 0 ? (
                                      sGames.map((g: any, gIdx: number) => {
                                        const pts = side.key === 'A' ? (g.scoreA ?? 0) : (g.scoreB ?? 0);
                                        const wonSet = g.winner === side.key;
                                        return (
                                          <span
                                            key={gIdx}
                                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-black tabular-nums ${wonSet ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-foreground/65 border'
                                              }`}
                                            style={
                                              !wonSet
                                                ? {
                                                  backgroundColor: 'var(--athlon-card)',
                                                  borderColor: 'var(--athlon-border)',
                                                }
                                                : undefined
                                            }
                                          >
                                            {pts}
                                          </span>
                                        );
                                      })
                                    ) : (
                                      <span
                                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-black tabular-nums ${side.isWinner ? 'bg-primary text-primary-foreground' : 'text-foreground/65 border'
                                          }`}
                                        style={
                                          !side.isWinner
                                            ? {
                                              backgroundColor: 'var(--athlon-card)',
                                              borderColor: 'var(--athlon-border)',
                                            }
                                            : undefined
                                        }
                                      >
                                        {side.setsWon}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Sleek Footer Band */}
                          <div
                            className="px-4 py-2.5 border-t flex items-center justify-between text-[11px]"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border-subtle)',
                            }}
                          >
                            <span className="font-bold font-mono text-foreground/60">
                              {gamesWonA}â€“{gamesWonB} Sets
                            </span>
                            <span className="font-black text-primary inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                              <span>View Scorecard</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </main>

        {/* Mobile Floating Pill Bottom Nav */}
        <FloatingBottomNav
          leftItems={[
            { label: 'Home', href: '/', iconType: 'home', active: true },
            { label: 'Events', href: '/tournaments', iconType: 'tournaments', active: false },
          ]}
          rightItems={[
            { label: 'Venues', href: '/venues', iconType: 'facilities', active: false },
            isAuthenticated
              ? { label: 'Profile', href: '/home', iconType: 'profile', active: false }
              : {
                label: 'Profile',
                iconType: 'profile',
                active: false,
                onClick: () => {
                  setAuthModalMode('login');
                  setIsAuthModalOpen(true);
                },
              },
          ]}
        />
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
         â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="hidden md:block bg-background">
        {/* â”€â”€ 0. Desktop Top Navbar â”€â”€ */}
        <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/85 backdrop-blur-xl transition-all">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-[76px] flex items-center justify-between gap-6">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center shrink-0">
              <AthlonLogo height={96} className="-my-2" />
            </Link>

            {/* Center Navigation Capsule */}
            <nav className="flex items-center gap-1 p-1 rounded-2xl bg-card/80 border border-border/80 shadow-xs">
              <Link
                href="/"
                className="px-4 py-2 rounded-xl text-[13px] font-bold transition-all flex items-center gap-2 bg-primary text-primary-foreground shadow-xs"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </Link>

              <Link
                href="/venues"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Building2 className="w-3.5 h-3.5 text-primary" />
                <span>Venues &amp; Turfs</span>
              </Link>

              <Link
                href="/academies"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <GraduationCap className="w-3.5 h-3.5 text-primary" />
                <span>Academies</span>
              </Link>

              <Link
                href="/tournaments"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Trophy className="w-3.5 h-3.5 text-primary" />
                <span>Tournaments</span>
              </Link>

              <Link
                href="/live-score"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Tv className="w-3.5 h-3.5 text-primary" />
                <span>Live Arena</span>
                {liveScores.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
                )}
              </Link>
            </nav>

            {/* Right Action CTAs */}
            <div className="flex items-center gap-2.5 shrink-0">
              {isAuthenticated ? (
                <Link
                  href="/home"
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-[13px] font-bold inline-flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
                  style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
                >
                  <span>Go to App</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode('signup');
                    setIsAuthModalOpen(true);
                  }}
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-[13px] font-bold inline-flex items-center gap-1.5 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                  style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* â”€â”€ 1. Editorial Hero + Interactive Bento Discovery â”€â”€ */}
        <section className="relative w-full border-b border-border/70 bg-card/40 overflow-hidden">
          {/* Animated Ambient Stadium Lighting & Court Geometry */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {/* Drifting Primary Energy Orb */}
            <motion.div
              animate={{
                x: [0, 36, -18, 0],
                y: [0, -24, 18, 0],
                scale: [1, 1.12, 0.96, 1],
              }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-28 right-[18%] w-[560px] h-[380px] rounded-full blur-[130px] opacity-40"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            />
            {/* Secondary Counter-Drifting Glow */}
            <motion.div
              animate={{
                x: [0, -28, 22, 0],
                y: [0, 20, -16, 0],
                scale: [1, 0.92, 1.08, 1],
              }}
              transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-32 left-[8%] w-[420px] h-[300px] rounded-full blur-[120px] opacity-30"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left 7 Columns: Editorial Headline + CTAs + 3-Pillar Highlights */}
            <div className="col-span-7 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                {filteredLiveScores.length > 0 || liveAuctionChampionships.length > 0 ? (
                  <Link
                    href="/live-score"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-error/10 border border-error/25 text-error text-xs font-bold hover:bg-error/15 transition-colors"
                  >
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-error" />
                    </span>
                    <span>
                      {filteredLiveScores.length + liveAuctionChampionships.length} Live{' '}
                      {filteredLiveScores.length + liveAuctionChampionships.length === 1 ? 'Event' : 'Events'} in Progress
                    </span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <div
                    className="relative overflow-hidden inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      borderColor: 'color-mix(in srgb, var(--athlon-primary) 28%, transparent)',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    <motion.span
                      animate={{ x: ['-120%', '260%'] }}
                      transition={{ duration: 3.5, repeat: Infinity, repeatDelay: 2.5, ease: 'easeInOut' }}
                      className="absolute inset-y-0 w-12 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none"
                    />
                    <motion.span
                      animate={{ rotate: [0, 18, -12, 0] }}
                      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                      className="inline-flex"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </motion.span>
                    <span>All-in-One Sports Ecosystem</span>
                  </div>
                )}
              </motion.div>

              <div className="space-y-4">
                <h1 className="text-4xl lg:text-5xl xl:text-[56px] font-black leading-[1.05] tracking-tight uppercase text-foreground">
                  <motion.span
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                    className="block"
                  >
                    Compete Today.
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="relative inline-block text-primary"
                  >
                    Champion Tomorrow.
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.75, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="block h-[3px] w-full mt-1.5 rounded-full origin-left opacity-70"
                      style={{
                        background: 'linear-gradient(90deg, var(--athlon-primary), transparent)',
                      }}
                    />
                  </motion.span>
                </h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="text-[15px] lg:text-base text-text-muted leading-relaxed max-w-xl"
                >
                  Reserve hourly courts and floodlit turfs, train with verified academies and coaches, or enter tournaments with real-time digital scoring.
                </motion.p>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3.5 pt-1"
              >
                <Link
                  href="/venues"
                  className="group relative overflow-hidden h-12 px-6 rounded-2xl bg-primary text-primary-foreground text-sm font-black inline-flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
                  style={{ boxShadow: '0 8px 28px var(--athlon-primary-glow)' }}
                >
                  <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
                  <Building2 className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">Book a Court</span>
                  <ArrowRight className="w-4 h-4 relative z-10 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/tournaments"
                  className="group h-12 px-6 rounded-2xl bg-card/90 backdrop-blur-sm border border-border/80 hover:border-primary/50 text-foreground text-sm font-bold inline-flex items-center gap-2 active:scale-[0.98] transition-all shadow-xs hover:bg-card"
                >
                  <Trophy className="w-4 h-4 text-primary transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
                  <span>Browse Tournaments</span>
                </Link>
              </motion.div>

              {/* 3-Pillar Platform Highlights */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.44, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-3 gap-3 pt-5 border-t border-border/70 max-w-xl"
              >
                {[
                  {
                    icon: Zap,
                    title: 'Instant Booking',
                    desc: 'Hourly courts & turfs',
                  },
                  {
                    icon: GraduationCap,
                    title: 'Verified Training',
                    desc: 'Academies & coaches',
                  },
                  {
                    icon: Tv,
                    title: 'Live Scoring',
                    desc: 'Draws, refs & arenas',
                  },
                ].map((pillar, idx) => {
                  const Icon = pillar.icon;
                  return (
                    <motion.div
                      key={pillar.title}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.48 + idx * 0.08 }}
                      whileHover={{ y: -2 }}
                      className="group flex items-start gap-2.5 p-2.5 -m-1 rounded-xl hover:bg-card/70 transition-colors"
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border transition-transform duration-200 group-hover:scale-110"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-foreground leading-tight">{pillar.title}</div>
                        <div className="text-[11px] text-text-muted leading-snug mt-0.5">{pillar.desc}</div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </div>

            {/* Right 5 Columns: Mode Switcher + 3D BWF Badminton Court Animation */}
            <div className="col-span-5 space-y-3.5 relative">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.15 }}
                className="w-full"
              >
                <AppModeSwitcher />
              </motion.div>

              <Hero3DSportsShowcase />
            </div>
          </div>
        </section>

        {/* â”€â”€ 2. Sticky Search & Filter Console â”€â”€ */}
        <div className="border-b border-border/70 bg-background/90 backdrop-blur-xl sticky top-[76px] z-40">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-3.5">
            <HomeSearchFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedSport={selectedSport}
              onSelectSport={setSelectedSport}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              availablePlaces={availablePlaces}
              totalResults={totalResults}
              onResetFilters={handleResetFilters}
            />
          </div>
        </div>

        {/* â”€â”€ 3. Desktop Main Content Container â”€â”€ */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-10 space-y-12">
          {isFiltering && totalResults === 0 ? (
            <div className="p-14 text-center rounded-3xl border border-dashed border-border bg-card space-y-3 shadow-xs my-6">
              <div
                className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center border"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                  color: 'var(--athlon-primary)',
                }}
              >
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-foreground">No Matches Found</h3>
              <p className="text-sm text-text-muted max-w-md mx-auto">
                We couldn&apos;t find any venues, academies, coaches, or tournaments matching your current filters.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-black hover:brightness-110 transition-all cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* â”€â”€ LIVE PLAYER AUCTIONS â”€â”€ */}
              {liveAuctionChampionships.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-error/10 border border-error/25 flex items-center justify-center text-error shrink-0">
                        <Gavel className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Live Player Auctions
                          </h2>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-error/10 border border-error/25 text-error text-[10.5px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                            {liveAuctionChampionships.length} Live
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Real-time franchise bidding floors and draft arenas
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollContainer(desktopAuctionsRef, 'left')}
                        className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                        aria-label="Scroll auctions left"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollContainer(desktopAuctionsRef, 'right')}
                        className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                        aria-label="Scroll auctions right"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={desktopAuctionsRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {liveAuctionChampionships.map((champ) => (
                      <div key={champ.championshipUuid} className="snap-start shrink-0 w-[370px]">
                        <div className="h-full rounded-2xl border border-error/35 bg-card p-5 shadow-xs hover:border-error/60 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4">
                          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-error/10 text-error border border-error/25 inline-flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                              Live Floor
                            </span>
                            <span className="text-xs font-semibold text-text-muted truncate max-w-[170px]">
                              {champ.sport || 'Championship'}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-base font-black text-foreground tracking-tight line-clamp-1">
                              {champ.name}
                            </h3>
                            <p className="text-xs text-text-muted line-clamp-1">
                              {champ.location || champ.venue || 'Arena'} Â· Live Franchise Bidding
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-surface border border-border/70 flex items-center justify-between text-xs">
                            <span className="text-text-muted font-semibold">Franchises Competing</span>
                            <span className="font-black tabular-nums text-primary">
                              {champ.registeredTeamsCount || champ.maxTeams || 0} Teams
                            </span>
                          </div>

                          <Link
                            href={`/home/team-championship/${champ.championshipUuid}/auction`}
                            className="w-full h-10 rounded-xl bg-error text-white text-xs font-black inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
                          >
                            <Gavel className="w-3.5 h-3.5" />
                            <span>Enter Auction Arena</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ LIVE MATCH ARENA â”€â”€ */}
              {filteredLiveScores.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-error/10 border border-error/25 flex items-center justify-center text-error shrink-0">
                        <Tv className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Live Match Arena
                          </h2>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-error/10 border border-error/25 text-error text-[10.5px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                            {filteredLiveScores.length} Live
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Real-time court scoreboards and point-by-point match sheets
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/live-score"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>Open Live Arena</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopLiveScoresRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll live scores left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopLiveScoresRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll live scores right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopLiveScoresRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredLiveScores.map((score) => {
                      const mMeta = score.scoreMeta || {};
                      const cfg = mMeta.config || {};
                      const mTeamAName = cfg.teamAName || (cfg.teamA ? cfg.teamA.join(' & ') : 'Team A');
                      const mTeamBName = cfg.teamBName || (cfg.teamB ? cfg.teamB.join(' & ') : 'Team B');
                      const mGi = mMeta.currentGameIndex || 0;
                      const mGames = mMeta.games || [];
                      const mCur = mGames[mGi] || {};
                      const mScoreA = mCur.scoreA ?? (score.teamAScore || 0);
                      const mScoreB = mCur.scoreB ?? (score.teamBScore || 0);
                      const mTourn = cfg.tournamentName || 'Tournament Match';
                      const mCat = cfg.category || 'Match';

                      return (
                        <div
                          key={score.scoreId || score.matchUuid}
                          className="snap-start shrink-0 w-[370px] rounded-2xl border border-error/35 bg-card p-5 shadow-xs space-y-4 overflow-hidden relative flex flex-col justify-between"
                        >
                          <SportCardSkeletonBackground sport={cfg.sport || cfg.category || (score as any).sport || 'Badminton'} />

                          <div className="flex items-center justify-between relative z-10">
                            <span className="px-2.5 py-0.5 rounded-full bg-error/10 text-error border border-error/25 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                              Live Â· Game {mGi + 1}
                            </span>
                            <span className="text-xs text-text-muted font-medium truncate max-w-[160px]">
                              {cfg.courtName || 'Court Arena'}
                            </span>
                          </div>

                          <div className="space-y-0.5 relative z-10">
                            <h3 className="text-sm font-black text-foreground tracking-tight line-clamp-1">
                              {mTourn}
                            </h3>
                            <p className="text-xs text-text-muted line-clamp-1">{mCat}</p>
                          </div>

                          <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-2.5 relative z-10">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <div
                                  className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0"
                                  style={{
                                    backgroundColor: 'var(--athlon-primary-soft)',
                                    color: 'var(--athlon-primary)',
                                  }}
                                >
                                  {mTeamAName.charAt(0)}
                                </div>
                                <span className="text-xs font-bold text-foreground truncate">{mTeamAName}</span>
                              </div>
                              <span className="text-lg font-black tabular-nums text-primary">{mScoreA}</span>
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <div className="w-7 h-7 rounded-lg bg-card border border-border/80 flex items-center justify-center font-bold text-xs text-text-muted shrink-0">
                                  {mTeamBName.charAt(0)}
                                </div>
                                <span className="text-xs font-bold text-foreground truncate">{mTeamBName}</span>
                              </div>
                              <span className="text-lg font-black tabular-nums text-foreground">{mScoreB}</span>
                            </div>
                          </div>

                          <Link
                            href={`/live-score/${score.matchUuid}`}
                            className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-xs font-black inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all relative z-10"
                          >
                            <Tv className="w-3.5 h-3.5" />
                            <span>Watch Live Scoresheet</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* â”€â”€ WEEKLY COMMUNITY SESSIONS â”€â”€ */}
              {filteredSessions.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <Users className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Community Play Sessions
                          </h2>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {filteredSessions.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Open rosters and weekly friendly matches hosted by local communities
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/login?redirect=/home"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>Join Communities</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopSessionsRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll sessions left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopSessionsRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll sessions right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopSessionsRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredSessions.map((session) => (
                      <div
                        key={session.sessionUuid}
                        className="snap-start shrink-0 w-[340px] lg:w-[360px] flex"
                      >
                        <CommunitySessionCard
                          session={session}
                          isLoggedIn={false}
                          className="w-full h-full shadow-xs"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ FEATURED SPORTS VENUES & TURFS â”€â”€ */}
              {filteredVenues.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <Building2 className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Venues &amp; Turfs
                          </h2>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {filteredVenues.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Instant hourly court bookings, floodlit turfs, and multi-sport arenas
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/venues"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>Explore All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopVenuesRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll venues left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopVenuesRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll venues right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopVenuesRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredVenues.map((venue: any) => (
                      <div
                        key={venue.venueUuid || venue.venueId || venue.id}
                        className="snap-start shrink-0 w-[340px] lg:w-[360px] flex"
                      >
                        <VenueMarketplaceCard venue={venue} className="h-full shadow-xs" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ FEATURED SPORTS ACADEMIES â”€â”€ */}
              {filteredAcademies.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <GraduationCap className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Academies &amp; Training Centers
                          </h2>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {filteredAcademies.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Structured student batches, seasonal camps, and certified coaching
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/academies"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>Explore All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopAcademiesRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll academies left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopAcademiesRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll academies right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopAcademiesRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredAcademies.map((academy: any) => (
                      <div
                        key={academy.uuid || academy.id}
                        className="snap-start shrink-0 w-[340px] lg:w-[360px] flex"
                      >
                        <AcademyMarketplaceCard academy={academy} className="h-full shadow-xs" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ PROFESSIONAL COACHES & MENTORS â”€â”€ */}
              {filteredCoaches.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <UserCheck className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Coaches &amp; Mentors
                          </h2>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {filteredCoaches.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          1-on-1 performance training, match strategy, and skill assessments
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/coaches"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>Explore All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopCoachesRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll coaches left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopCoachesRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll coaches right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopCoachesRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredCoaches.map((coach: any) => (
                      <div
                        key={coach.uuid || coach.id}
                        className="snap-start shrink-0 w-[340px] lg:w-[360px] flex"
                      >
                        <CoachMarketplaceCard coach={coach} className="h-full shadow-xs" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ TEAM CHAMPIONSHIPS â”€â”€ */}
              {filteredChampionships.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <Shield className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Team Championships
                          </h2>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {filteredChampionships.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Franchise leagues, player auctions, and team standings
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/tournaments"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>View All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopChampionshipsRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll championships left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopChampionshipsRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll championships right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopChampionshipsRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredChampionships.map((championship) => (
                      <div
                        key={championship.championshipId || championship.championshipUuid}
                        className="snap-start shrink-0 w-[360px] lg:w-[380px]"
                      >
                        <PublicTeamChampionshipCard championship={championship} />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ PUBLIC TOURNAMENTS â”€â”€ */}
              {filteredTournaments.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <Trophy className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Tournaments &amp; Draws
                          </h2>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {filteredTournaments.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Open registrations, bracket schedules, and verified results
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/tournaments"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>View All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopTournamentsRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll tournaments left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopTournamentsRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll tournaments right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopTournamentsRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredTournaments.map((tournament) => (
                      <div
                        key={tournament.tournamentId || tournament.tournamentUuid}
                        className="snap-start shrink-0 w-[360px] lg:w-[380px]"
                      >
                        <PublicTournamentCard tournament={tournament} hrefPrefix="/tournaments" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ TOURNAMENT FLYERS & ANNOUNCEMENTS â”€â”€ */}
              {filteredAnnouncements.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <Megaphone className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-foreground tracking-tight">
                            Tournament Flyers &amp; Announcements
                          </h2>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {filteredAnnouncements.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Upcoming local event posters and organizer announcements
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/tournaments"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>View All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopAnnouncementsRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll announcements left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopAnnouncementsRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll announcements right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopAnnouncementsRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredAnnouncements.map((announcement) => (
                      <div
                        key={announcement.uuid || announcement.id}
                        className="snap-start shrink-0 w-[360px] lg:w-[380px]"
                      >
                        <PublicAnnouncementCard announcement={announcement} />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* â”€â”€ RECENT MATCH RESULTS â”€â”€ */}
              {filteredFinishedScores.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <CheckCircle2 className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <h2 className="text-lg font-black text-foreground tracking-tight">
                          Recent Match Results
                        </h2>
                        <p className="text-xs text-text-muted">
                          Completed tournament scorecards and verified match outcomes
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href="/live-score"
                        className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>View Live Arena</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopFinishedRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll results left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollContainer(desktopFinishedRef, 'right')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll results right"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={desktopFinishedRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                  >
                    {filteredFinishedScores.map((score, idx) => {
                      const sMeta = score.scoreMeta || {};
                      const cfg = sMeta.config || {};
                      const sTeamAName = cfg.teamAName || (cfg.teamA ? cfg.teamA.join(' & ') : 'Team A');
                      const sTeamBName = cfg.teamBName || (cfg.teamB ? cfg.teamB.join(' & ') : 'Team B');
                      const sGames = sMeta.games || [];
                      const gamesWonA = sGames.filter((g: any) => g.winner === 'A').length;
                      const gamesWonB = sGames.filter((g: any) => g.winner === 'B').length;
                      const isWinnerA = gamesWonA > gamesWonB;
                      const isWinnerB = gamesWonB > gamesWonA;
                      const sCategory = cfg.category || '';
                      const sTournament = cfg.tournamentName || 'Tournament Match';
                      const sSport = cfg.sport || cfg.category || (score as any).sport || 'Badminton';

                      return (
                        <Link
                          key={score.scoreId || idx}
                          href={`/live-score/${score.matchUuid}`}
                          className="snap-start shrink-0 w-[370px] group rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-3.5 overflow-hidden transition-all hover:-translate-y-0.5 hover:border-primary/50 relative flex flex-col justify-between"
                        >
                          <SportCardSkeletonBackground sport={sSport} />

                          <div className="flex items-center justify-between gap-2 relative z-10">
                            <span
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1"
                              style={{
                                backgroundColor: 'var(--athlon-primary-soft)',
                                color: 'var(--athlon-primary)',
                              }}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Completed
                            </span>
                            <span className="text-xs text-text-muted font-medium truncate max-w-[180px]">
                              {sTournament}{sCategory ? ` Â· ${sCategory}` : ''}
                            </span>
                          </div>

                          <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-2.5 relative z-10">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <div
                                  className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0"
                                  style={{
                                    backgroundColor: 'var(--athlon-primary-soft)',
                                    color: 'var(--athlon-primary)',
                                  }}
                                >
                                  {sTeamAName.charAt(0)}
                                </div>
                                <span className={`text-xs truncate ${isWinnerA ? 'font-black text-foreground' : 'font-medium text-text-muted'}`}>
                                  {sTeamAName}
                                </span>
                                {isWinnerA && <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />}
                              </div>
                              <span className={`text-sm font-black tabular-nums ${isWinnerA ? 'text-primary' : 'text-text-muted'}`}>
                                {gamesWonA}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <div className="w-7 h-7 rounded-lg bg-card border border-border/80 flex items-center justify-center font-bold text-xs text-text-muted shrink-0">
                                  {sTeamBName.charAt(0)}
                                </div>
                                <span className={`text-xs truncate ${isWinnerB ? 'font-black text-foreground' : 'font-medium text-text-muted'}`}>
                                  {sTeamBName}
                                </span>
                                {isWinnerB && <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />}
                              </div>
                              <span className={`text-sm font-black tabular-nums ${isWinnerB ? 'text-primary' : 'text-text-muted'}`}>
                                {gamesWonB}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1 text-xs font-semibold text-text-muted group-hover:text-primary transition-colors relative z-10">
                            <span>View Full Scorecard</span>
                            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </main>

        {/* â”€â”€ 4. Desktop Editorial Footer â”€â”€ */}
        <footer className="mt-16 border-t border-border/70 bg-card/60">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12 space-y-10">
            <div className="grid grid-cols-12 gap-8">
              <div className="col-span-4 space-y-3">
                <Link href="/" className="inline-flex items-center">
                  <AthlonLogo height={60} />
                </Link>
                <p className="text-xs text-text-muted leading-relaxed max-w-xs">
                  Book courts &amp; turfs, join verified academies, shop pro gear, and compete in live-scored tournaments.
                </p>
              </div>

              <div className="col-span-3 space-y-3">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-foreground">Discover</h4>
                <ul className="space-y-2 text-xs text-text-muted font-medium">
                  <li><Link href="/venues" className="hover:text-primary transition-colors">Venues &amp; Turfs</Link></li>
                  <li><Link href="/academies" className="hover:text-primary transition-colors">Academies</Link></li>
                  <li><Link href="/coaches" className="hover:text-primary transition-colors">Coaches</Link></li>
                  <li><Link href="/market" className="hover:text-primary transition-colors">Athlon Store</Link></li>
                </ul>
              </div>

              <div className="col-span-3 space-y-3">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-foreground">Compete</h4>
                <ul className="space-y-2 text-xs text-text-muted font-medium">
                  <li><Link href="/tournaments" className="hover:text-primary transition-colors">Tournaments</Link></li>
                  <li><Link href="/live-score" className="hover:text-primary transition-colors">Live Arena</Link></li>
                  <li><Link href="/login?redirect=/home" className="hover:text-primary transition-colors">Community Sessions</Link></li>
                </ul>
              </div>

              <div className="col-span-2 space-y-3">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-foreground">Platform</h4>
                <ul className="space-y-2 text-xs text-text-muted font-medium">
                  <li><Link href="/login" className="hover:text-primary transition-colors">Organizer Hub</Link></li>
                  <li><Link href="/terms" className="hover:text-primary transition-colors">Terms</Link></li>
                  <li><Link href="/privacy" className="hover:text-primary transition-colors">Privacy</Link></li>
                </ul>
              </div>
            </div>

            <div className="border-t border-border/70 pt-6 flex items-center justify-between text-[11px] text-text-muted">
              <p>Â© 2026 Athlon Sports Platform. All rights reserved.</p>
              <p>Play, book, and compete in one arena.</p>
            </div>
          </div>
        </footer>
      </div>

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

      {/* â”€â”€ High-Polish Auth Modal for Non-Logged-In Users & Quick Access â”€â”€ */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authModalMode}
      />
    </div>
  );
}
