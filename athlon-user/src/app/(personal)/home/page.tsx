'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Trophy,
  Activity,
  TrendingUp,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Calendar,
  CalendarDays,
  TicketCheck,
  ShieldCheck,
  Building,
  Building2,
  Users,
  Plus,
  Flame,
  ClipboardList,
  Clock,
  Zap,
  User,
  Settings,
  BarChart3,
  Swords,
  GraduationCap,
  BookOpen,
  LayoutDashboard,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Shield,
  AlertCircle,
  Radio,
  Play,
  Share2,
  Sparkles,
  Gavel,
  Award,
  UserCheck,
  Search,
  Filter,
  Vote,
  Megaphone,
  Phone,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore, Organization } from '@/lib/store/useWorkspaceStore';
import { TournamentService, Tournament, RegistrationService, Registration, RegistrationPlayer } from '@/lib/api/tournaments';
import { TournamentAnnouncementService, TournamentAnnouncement } from '@/lib/api/tournamentAnnouncement';
import { TeamChampionshipService, TeamChampionship } from '@/lib/api/teamChampionship';
import { PublicTournamentCard } from '@/components/tournaments/PublicTournamentCard';
import { PublicTeamChampionshipCard } from '@/components/tournaments/PublicTeamChampionshipCard';
import { PublicAnnouncementCard } from '@/components/tournaments/PublicAnnouncementCard';
import { AcademyMarketplaceCard } from '@/components/marketplace/AcademyMarketplaceCard';
import { CoachMarketplaceCard } from '@/components/marketplace/CoachMarketplaceCard';
import { VenueMarketplaceCard } from '@/components/marketplace/VenueMarketplaceCard';
import { CommunitySessionCard } from '@/components/community/CommunitySessionCard';
import { CommunityPollCard } from '@/components/community/CommunityPollCard';
import { SportCardSkeletonBackground } from '@/components/common/SportCardSkeletonBackground';
import { CommunityService, SessionResponse, CommunityPoll, CommunityResponse } from '@/lib/api/community';
import { venueApi, facilityApi, VenueDto } from '@/lib/api/venue';
import { ScoreService, LiveScore, isTournamentScore } from '@/lib/api/scores';
import { MatchService, Match } from '@/lib/api/matches';
import { OrganizationService } from '@/lib/api/organization';
import { AuthService } from '@/lib/api/auth';
import { UserService, SportsProfileResponse } from '@/lib/api/user';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';
import { getThemeVideo } from '@/config/theme';

import HomeRoleHeader from '@/components/home/HomeRoleHeader';
import HomeIntroHero from '@/components/home/HomeIntroHero';
import { FestivalExperience } from '@/components/festival/FestivalExperience';
import { FestivalAnimationDto } from '@/lib/api/festival';
import { HeroBannerDto, HeroBannerService, HeroSettingsDto } from '@/lib/api/heroBanner';
import { Hero3DSportsShowcase } from '@/components/common/Hero3DSportsShowcase';
import { AppModeSwitcher } from '@/components/navigation/AppModeSwitcher';
import HomeSearchFilterBar from '@/components/home/HomeSearchFilterBar';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import {
  matchSport,
  matchPlace,
  matchVenueSport,
  matchAcademySport,
  matchCoachSport,
  matchSearchQuery,
  extractAvailablePlaces,
} from '@/lib/utils/homeFilter';

/* ─── helpers ─────────────────────────────────────────────────────────────── */

const quickActions: { id: string; label: string; icon: any; icon3d: 'tournaments' | 'academies' | 'rankings' | 'matches' | 'registered' | 'facilities' | 'bookings'; desc: string }[] = [
  { id: '/home/tournaments', label: 'Tournaments', icon: Trophy, icon3d: 'tournaments', desc: 'Events & Brackets' },
  { id: '/home/venues', label: 'Bookings', icon: TicketCheck, icon3d: 'bookings', desc: 'Venues, Turfs & Academies' },
  { id: '/home/matches', label: 'Matches', icon: Activity, icon3d: 'matches', desc: 'Schedule & Scores' },
  { id: '/home/registered', label: 'Registered', icon: ClipboardList, icon3d: 'registered', desc: 'My Entries' },
];

function orgIcon(type: string, cls = 'w-7 h-7') {
  if (type === 'ACADEMY') return <GraduationCap className={cls} strokeWidth={1.5} />;
  if (type === 'CLUB') return <Users className={cls} strokeWidth={1.5} />;
  if (type === 'COMMUNITY') return <Users className={cls} strokeWidth={1.5} />;
  if (type === 'ASSOCIATION') return <Trophy className={cls} strokeWidth={1.5} />;
  if (type === 'COACH') return <UserCheck className={cls} strokeWidth={1.5} />;
  if (type === 'COURT' || type === 'VENUE_MANAGER') return <MapPin className={cls} strokeWidth={1.5} />;
  return <ShieldCheck className={cls} strokeWidth={1.5} />;
}

/* ─── component ───────────────────────────────────────────────────────────── */

export default function PersonalHomePage() {
  const router = useRouter();
  const { userEmail, userId, userUuid, token, isAuthenticated } = useAuthStore();
  const { personalProfile, organizations, setActiveWorkspace, setOrganizations, activeWorkspaceId } = useWorkspaceStore();
  const { themeKey } = useAthlonTheme();
  const backgroundVideo = getThemeVideo(themeKey);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      router.replace('/');
    }
  }, [mounted, isAuthenticated, router]);

  const [activeRole, setActiveRole] = useState<'PLAYER' | string>('PLAYER');

  // Ensure that on Personal Home Page, the active role and workspace are personal
  useEffect(() => {
    setActiveRole('PLAYER');
    if (activeWorkspaceId && activeWorkspaceId !== 'PERSONAL') {
      setActiveWorkspace('PERSONAL');
    }
  }, [activeWorkspaceId, setActiveWorkspace]);

  // Session-scoped video completion state to prevent rerender replays
  const [videoCompleted, setVideoCompleted] = useState(false);
  const [activeFestival, setActiveFestival] = useState<FestivalAnimationDto | null>(null);
  const [adminHeroBanners, setAdminHeroBanners] = useState<HeroBannerDto[]>([]);
  const [heroSettings, setHeroSettings] = useState<HeroSettingsDto | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      HeroBannerService.getActive('USER_HOME').catch(() => null),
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

  const memoizedFestivalBanner = useMemo(
    () =>
      activeFestival?.heroBannerImageUrl
        ? {
            id: `festival-${activeFestival.festivalUuid}`,
            imageUrl: activeFestival.heroBannerImageUrl,
            title: activeFestival.greetingTitle || activeFestival.name,
            ctaUrl: activeFestival.ctaUrl,
          }
        : null,
    [activeFestival]
  );

  const memoizedHeroBanners = useMemo(
    () =>
      adminHeroBanners.map((b) => ({
        id: b.bannerUuid,
        imageUrl: b.imageUrl,
        title: b.title,
        badgeLabel: b.badgeLabel,
        ctaUrl: b.ctaUrl,
        openInNewTab: b.openInNewTab,
        displaySeconds: b.displaySeconds,
        onImpression: () => HeroBannerService.trackImpression(b.bannerUuid),
        onClick: () => HeroBannerService.trackClick(b.bannerUuid),
      })),
    [adminHeroBanners]
  );

  const [publicTournaments, setPublicTournaments] = useState<Tournament[]>([]);
  const [publicAnnouncements, setPublicAnnouncements] = useState<TournamentAnnouncement[]>([]);
  const [publicChampionships, setPublicChampionships] = useState<TeamChampionship[]>([]);
  const [publicAcademies, setPublicAcademies] = useState<any[]>([]);
  const [publicCoaches, setPublicCoaches] = useState<any[]>([]);
  const [publicVenues, setPublicVenues] = useState<any[]>([]);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [myCommunities, setMyCommunities] = useState<CommunityResponse[]>([]);
  const [memberPolls, setMemberPolls] = useState<{ poll: CommunityPoll; communityName: string }[]>([]);
  const [loadingMemberPolls, setLoadingMemberPolls] = useState<boolean>(false);
  const [liveScores, setLiveScores] = useState<LiveScore[]>([]);
  const [finishedScores, setFinishedScores] = useState<LiveScore[]>([]);
  const [userMatches, setUserMatches] = useState<any[]>([]);
  const [rawUserMatches, setRawUserMatches] = useState<Match[]>([]);
  const [umpireMatches, setUmpireMatches] = useState<Match[]>([]);
  const [umpireRegistrations, setUmpireRegistrations] = useState<Registration[]>([]);
  const [umpirePlayerPhotos, setUmpirePlayerPhotos] = useState<Record<string, string>>({});
  const [playerStats, setPlayerStats] = useState<SportsProfileResponse | null>(null);

  // Refs for horizontal scroll controls
  const auctionsScrollRef = useRef<HTMLDivElement>(null);
  const liveScrollRef = useRef<HTMLDivElement>(null);
  const champsScrollRef = useRef<HTMLDivElement>(null);
  const tournsScrollRef = useRef<HTMLDivElement>(null);
  const announcementsScrollRef = useRef<HTMLDivElement>(null);
  const sessionsScrollRef = useRef<HTMLDivElement>(null);
  const mobileSessionsScrollRef = useRef<HTMLDivElement>(null);
  const pollsScrollRef = useRef<HTMLDivElement>(null);
  const mobilePollsScrollRef = useRef<HTMLDivElement>(null);
  const venuesScrollRef = useRef<HTMLDivElement>(null);
  const academiesScrollRef = useRef<HTMLDivElement>(null);
  const coachesScrollRef = useRef<HTMLDivElement>(null);
  const resultsScrollRef = useRef<HTMLDivElement>(null);
  const schedScrollRef = useRef<HTMLDivElement>(null);
  const lineupsScrollRef = useRef<HTMLDivElement>(null);

  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  /* ── data fetching ── */
  useEffect(() => {
    TournamentService.getAll()
      .then((res) => setPublicTournaments(res.data.filter((t: Tournament) => t.visibility === 'PUBLIC')))
      .catch(() => { });

    TournamentAnnouncementService.getAll()
      .then((res) => setPublicAnnouncements(res?.data || []))
      .catch(() => { });

    // Public Academies, Coaches & Venues with event-driven real-time sync
    const loadPublicTrainingOrgs = async () => {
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

        // Build set of all non-venue organization IDs, UUIDs, and names (coaches & academies)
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

        // Enrich academies with profile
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
            return {
              ...a,
              profile,
              sportsOffered,
            };
          })
        );
        setPublicAcademies(enrichedAcademies);

        // Enrich coaches with profile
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
            return {
              ...c,
              profile,
              sportsOffered,
            };
          })
        );
        setPublicCoaches(enrichedCoaches);

        // Fetch Venues strictly for slot booking
        const publicRes = await venueApi.getPublicVenues().catch(() => ({ data: [] }));
        let rawVenues: any[] = Array.isArray(publicRes?.data) ? publicRes.data : Array.isArray(publicRes) ? publicRes : [];

        // Also fetch venues for user's active COURT or VENUE_MANAGER organizations
        const currentOrgs = useWorkspaceStore.getState().organizations || [];
        const venueOrgs = currentOrgs.filter((org) => org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER');
        if (venueOrgs.length > 0) {
          const orgVenuesArrays = await Promise.all(
            venueOrgs.map(async (org) => {
              try {
                const res = await venueApi.getVenuesByOrganization(org.id);
                return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
              } catch {
                return [];
              }
            })
          );
          orgVenuesArrays.forEach((ovList) => {
            rawVenues = [...rawVenues, ...ovList];
          });
        }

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
          // Enrich every venue with its facilities and sports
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
      } catch (e) {
        console.error('Failed to load training orgs or venues:', e);
        setPublicVenues([]);
      }
    };

    loadPublicTrainingOrgs();

    // Listen for publish events across tabs/windows
    const handleOrgSync = () => {
      loadPublicTrainingOrgs();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('athlon-org-updated', handleOrgSync);
      window.addEventListener('storage', (e) => {
        if (e.key === 'athlon_org_updated_time') loadPublicTrainingOrgs();
      });
    }

    // Public Championships with auto-polling
    const loadPublicChampionships = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      TeamChampionshipService.getAllPublic()
        .then((res: any) => {
          const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
          setPublicChampionships(list);
        })
        .catch(() => { });
    };

    loadPublicChampionships();
    const champInterval = setInterval(loadPublicChampionships, 15000);

    // Public Community Sessions & Member Polls with auto-polling
    const loadCommunityData = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const [sessRes, myCommsRes] = await Promise.allSettled([
          CommunityService.getAllSessions(),
          userUuid ? CommunityService.getMyCommunities() : Promise.resolve({ data: [] }),
        ]);

        const globalSessions: SessionResponse[] =
          sessRes.status === 'fulfilled'
            ? Array.isArray(sessRes.value)
              ? sessRes.value
              : Array.isArray((sessRes.value as any)?.data)
                ? (sessRes.value as any).data
                : []
            : [];

        const myComms: CommunityResponse[] =
          myCommsRes.status === 'fulfilled'
            ? Array.isArray(myCommsRes.value)
              ? myCommsRes.value
              : Array.isArray((myCommsRes.value as any)?.data)
                ? (myCommsRes.value as any).data
                : []
            : [];

        setMyCommunities(myComms);

        // Build unique map of communities the user is associated with
        const myCommsMap = new Map<string, { communityUuid: string; name: string }>();
        myComms.forEach((c) => {
          if (c.communityUuid) {
            myCommsMap.set(c.communityUuid, { communityUuid: c.communityUuid, name: c.name });
          }
        });
        const currentOrgs = useWorkspaceStore.getState().organizations || [];
        currentOrgs.forEach((o) => {
          if (o.type === 'COMMUNITY' && o.id) {
            myCommsMap.set(o.id, { communityUuid: o.id, name: o.name });
          }
        });

        // Merge sessions from global feed and user's community workspaces
        const sessionMap = new Map<string, SessionResponse>();
        globalSessions.forEach((s) => {
          if (s.sessionUuid) sessionMap.set(s.sessionUuid, s);
        });

        const activeComms = Array.from(myCommsMap.values());
        if (activeComms.length > 0) {
          setLoadingMemberPolls(true);
          const pollsAccumulator: { poll: CommunityPoll; communityName: string }[] = [];
          await Promise.allSettled(
            activeComms.map(async (comm) => {
              try {
                const [cSessRes, pollRes] = await Promise.allSettled([
                  CommunityService.getSessions(comm.communityUuid),
                  CommunityService.getPolls(comm.communityUuid),
                ]);
                if (cSessRes.status === 'fulfilled') {
                  const cList: SessionResponse[] = Array.isArray(cSessRes.value)
                    ? cSessRes.value
                    : Array.isArray((cSessRes.value as any)?.data)
                      ? (cSessRes.value as any).data
                      : [];
                  cList.forEach((s) => {
                    if (s.sessionUuid) {
                      if (!s.communityName) s.communityName = comm.name;
                      sessionMap.set(s.sessionUuid, s);
                    }
                  });
                }
                if (pollRes.status === 'fulfilled') {
                  const pList: CommunityPoll[] = Array.isArray(pollRes.value)
                    ? pollRes.value
                    : Array.isArray((pollRes.value as any)?.data)
                      ? (pollRes.value as any).data
                      : [];
                  pList.forEach((poll) => {
                    if (poll.pollId) {
                      pollsAccumulator.push({ poll, communityName: comm.name });
                    }
                  });
                }
              } catch (e) {
                // ignore
              }
            })
          );

          pollsAccumulator.sort((a, b) => {
            if (a.poll.isClosed !== b.poll.isClosed) return a.poll.isClosed ? 1 : -1;
            return new Date(b.poll.createdAt || 0).getTime() - new Date(a.poll.createdAt || 0).getTime();
          });
          setMemberPolls(pollsAccumulator);
          setLoadingMemberPolls(false);
        } else {
          setMemberPolls([]);
        }

        setSessions(Array.from(sessionMap.values()));
      } catch (err) {
        console.error('Failed to load community data for user:', err);
      }
    };

    loadCommunityData();
    const sessionInterval = setInterval(loadCommunityData, 20000);

    // Fetch real organizations from API and sync to store
    if (userUuid) {
      OrganizationService.getByUserUuid(userUuid)
        .then((res) => {
          if (res?.data && Array.isArray(res.data)) {
            const apiOrgs: Organization[] = res.data.map((o: any) => ({
              id: o.uuid || o.organizationUuid,
              name: o.name,
              type: o.type,
              logo: o.logo,
              role: o.role || 'MEMBER',
            }));
            const currentOrgs = useWorkspaceStore.getState().organizations || [];
            const mergedMap = new Map<string, Organization>();
            currentOrgs.forEach((org) => mergedMap.set(org.id, org));
            apiOrgs.forEach((org) => mergedMap.set(org.id, org));
            setOrganizations(Array.from(mergedMap.values()));
          }
        })
        .catch(() => { });
    }

    return () => {
      clearInterval(champInterval);
      clearInterval(sessionInterval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('athlon-org-updated', handleOrgSync);
      }
    };
  }, [userUuid]);

  useEffect(() => {
    if (userId) {
      MatchService.getByUser(Number(userId))
        .then((res) => {
          if (res?.data?.length) {
            const sorted = [...res.data].sort((a: Match, b: Match) => {
              const isACompleted = a.status === 'COMPLETED';
              const isBCompleted = b.status === 'COMPLETED';
              if (!isACompleted && isBCompleted) return -1;
              if (isACompleted && !isBCompleted) return 1;
              const isALive = a.status === 'LIVE' || a.status === 'IN_PROGRESS';
              const isBLive = b.status === 'LIVE' || b.status === 'IN_PROGRESS';
              if (isALive && !isBLive) return -1;
              if (!isALive && isBLive) return 1;
              const timeA = a.scheduledTime
                ? new Date(a.scheduledTime).getTime()
                : a.matchDate
                  ? new Date(a.matchDate).getTime()
                  : Infinity;
              const timeB = b.scheduledTime
                ? new Date(b.scheduledTime).getTime()
                : b.matchDate
                  ? new Date(b.matchDate).getTime()
                  : Infinity;
              if (timeA !== timeB && !isNaN(timeA) && !isNaN(timeB)) return timeA - timeB;
              return (typeof a.id === 'number' ? a.id : 0) - (typeof b.id === 'number' ? b.id : 0);
            });

            setRawUserMatches(sorted);
            setUserMatches(
              sorted.map((m: Match) => ({
                id: m.uuid || `match-${m.id}`,
                matchUuid: m.uuid,
                tournament: m.tournamentName || 'Tournament Match',
                date: m.scheduledTime
                  ? new Date(m.scheduledTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
                  : m.matchDate || 'Scheduled',
                teamAName: m.teamAName || 'Team A',
                teamBName: m.teamBName || 'Team B',
                court: m.courtName || (m.courtId ? `Court ${m.courtId}` : 'Court TBD'),
                status: m.status || 'Scheduled',
              }))
            );
          }
        })
        .catch(() => { });
    }

    // Fetch Umpiring Assignments
    if (userUuid && token) {
      AuthService.getUserProfile(userUuid, token)
        .then((profileRes) => {
          if (profileRes?.data?.phone) {
            return MatchService.getByUmpirePhone(profileRes.data.phone).catch(() => ({ data: [] }));
          }
          return { data: [] };
        })
        .then((response: any) => {
          if (response?.data && Array.isArray(response.data)) {
            const sortedUmpireMatches = [...response.data].sort((a: Match, b: Match) => {
              const isACompleted = a.status === 'COMPLETED';
              const isBCompleted = b.status === 'COMPLETED';
              if (!isACompleted && isBCompleted) return -1;
              if (isACompleted && !isBCompleted) return 1;
              const isALive = a.status === 'LIVE' || a.status === 'IN_PROGRESS';
              const isBLive = b.status === 'LIVE' || b.status === 'IN_PROGRESS';
              if (isALive && !isBLive) return -1;
              if (!isALive && isBLive) return 1;
              const timeA = a.scheduledTime
                ? new Date(a.scheduledTime).getTime()
                : a.matchDate
                  ? new Date(a.matchDate).getTime()
                  : Infinity;
              const timeB = b.scheduledTime
                ? new Date(b.scheduledTime).getTime()
                : b.matchDate
                  ? new Date(b.matchDate).getTime()
                  : Infinity;
              if (timeA !== timeB && !isNaN(timeA) && !isNaN(timeB)) return timeA - timeB;
              return (typeof a.id === 'number' ? a.id : 0) - (typeof b.id === 'number' ? b.id : 0);
            });
            setUmpireMatches(sortedUmpireMatches);
          } else {
            setUmpireMatches([]);
          }
        })
        .catch(() => {
          setUmpireMatches([]);
        });
    }

    // Fetch Player Telemetry Stats
    if (userUuid) {
      UserService.getUserStats(userUuid)
        .then((res) => {
          if (res?.success && res.data) {
            setPlayerStats(res.data);
          }
        })
        .catch(() => { });
    }

    const fetchScores = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      ScoreService.getLive()
        .then((res: any) => {
          if (res?.data) {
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
              const meta = s.scoreMeta || {};
              const games = meta.games || [];
              const wonA = games.filter((g: any) => g.winner === 'A').length;
              const wonB = games.filter((g: any) => g.winner === 'B').length;
              return (
                s.isFinal === true ||
                meta.isCompleted === true ||
                wonA >= 2 ||
                wonB >= 2 ||
                (games.length > 0 && !s.isActive)
              );
            });
            setFinishedScores(finished);
          }
        })
        .catch(() => { });
    };

    fetchScores();
    const iv = setInterval(fetchScores, 12000);
    return () => clearInterval(iv);
  }, [userId, userUuid, token]);

  // Resolve tournament registrations & player photos for Matches and Umpiring Assignments
  useEffect(() => {
    const allMatches = [...rawUserMatches, ...umpireMatches];
    if (allMatches.length === 0) return;

    let cancelled = false;

    const loadMatchRegistrations = async () => {
      try {
        const numericIds = new Set<number>();
        const uuidsToResolve = new Set<string>();

        allMatches.forEach((m: any) => {
          const numId = Number(m.tournamentId);
          if (!isNaN(numId) && numId > 0) {
            numericIds.add(numId);
          } else if (m.tournamentUuid) {
            uuidsToResolve.add(String(m.tournamentUuid));
          }
        });

        if (uuidsToResolve.size > 0) {
          const resolvedTours = await Promise.all(
            Array.from(uuidsToResolve).map((u) => TournamentService.getById(u).catch(() => null))
          );
          resolvedTours.forEach((res: any) => {
            const tId = Number(res?.data?.tournamentId);
            if (!isNaN(tId) && tId > 0) numericIds.add(tId);
          });
        }

        if (numericIds.size === 0 || cancelled) return;

        const regResults = await Promise.all(
          Array.from(numericIds).map((tId) =>
            RegistrationService.getByTournament(tId).catch(() => ({ data: [] as Registration[] }))
          )
        );

        const combined: Registration[] = [];
        const seen = new Set<string | number>();
        regResults.forEach((res) => {
          if (res?.data && Array.isArray(res.data)) {
            res.data.forEach((r) => {
              const key = r.registrationUuid || r.uuid || (r as any).id;
              if (key && !seen.has(key)) {
                seen.add(key);
                combined.push(r);
              }
            });
          }
        });

        if (cancelled) return;
        if (combined.length > 0) {
          setUmpireRegistrations(combined);

          const phones = new Set<string>();
          combined.forEach((r) =>
            r.players?.forEach((p) => {
              if (p.phoneNumber) phones.add(p.phoneNumber);
            })
          );

          if (phones.size > 0) {
            const entries = await Promise.all(
              Array.from(phones).map(async (phone) => {
                try {
                  const res = await UserService.getUserByPhone(phone);
                  if (res?.data?.photo) {
                    return [phone, UserService.getPhotoUrl(res.data.photo)] as const;
                  }
                } catch {
                  // ignore
                }
                return null;
              })
            );
            if (cancelled) return;
            const photoMap: Record<string, string> = {};
            entries.forEach((e) => {
              if (e) photoMap[e[0]] = e[1];
            });
            if (Object.keys(photoMap).length > 0) {
              setUmpirePlayerPhotos((prev) => ({ ...prev, ...photoMap }));
            }
          }
        }
      } catch {
        // ignore
      }
    };

    loadMatchRegistrations();
    return () => {
      cancelled = true;
    };
  }, [rawUserMatches, umpireMatches]);

  const displayName = personalProfile?.name || (userEmail ? userEmail.split('@')[0] : 'Athlete');
  const athlonId = personalProfile?.athlonId || 'ATH-0000000';

  /* ── handlers ── */
  function selectRole(role: string) {
    if (role === 'PLAYER' || role === 'PERSONAL') {
      setActiveWorkspace('PERSONAL');
      setActiveRole('PLAYER');
    } else {
      setActiveWorkspace(role);
      router.push(`/org/${role}/dashboard`);
    }
  }

  const activeOrg = useMemo(() => {
    if (activeRole === 'PLAYER' || activeRole === 'PERSONAL') return undefined;
    return organizations.find((o) => o.id === activeRole);
  }, [organizations, activeRole]);

  const activeOrgTournaments = useMemo(() => {
    if (!activeOrg) return [];
    return publicTournaments.filter(
      (t) => t.organizerUuid === activeOrg.id || String(t.organizerId) === activeOrg.id
    );
  }, [publicTournaments, activeOrg]);

  const organizerHeroStats = useMemo(() => {
    if (!activeOrg) {
      return { activeTournaments: 0, registeredPlayers: 0, upcomingMatches: 0 };
    }
    const activeTours = activeOrgTournaments.filter(
      (t) => t.isActive || t.status === 'ACTIVE' || t.status === 'PUBLISHED' || t.status === 'ONGOING'
    );
    const registered = activeOrgTournaments.reduce(
      (sum, t) => sum + (t.playersCount || t.teamCount || 0),
      0
    );
    const tourUuids = new Set(activeOrgTournaments.map((t) => t.tournamentUuid));
    const upcoming = rawUserMatches.filter(
      (m) =>
        (tourUuids.has(m.tournamentUuid) || tourUuids.has(String(m.tournamentId))) &&
        (m.status === 'SCHEDULED' || m.status === 'WAITING_FOR_LINEUPS')
    );
    return {
      activeTournaments: activeTours.length || activeOrgTournaments.length,
      registeredPlayers: registered,
      upcomingMatches: upcoming.length,
    };
  }, [activeOrg, activeOrgTournaments, rawUserMatches]);

  const playerTournamentCount = useMemo(() => {
    if (!rawUserMatches || rawUserMatches.length === 0) return 0;
    const tourIds = new Set(rawUserMatches.map((m) => m.tournamentId).filter(Boolean));
    return tourIds.size;
  }, [rawUserMatches]);

  const playerUpcomingMatchesCount = useMemo(() => {
    if (!rawUserMatches || rawUserMatches.length === 0) return 0;
    return rawUserMatches.filter(
      (m) => m.status === 'SCHEDULED' || m.status === 'WAITING_FOR_LINEUPS'
    ).length;
  }, [rawUserMatches]);

  // Dynamic player telemetry combining backend sports profile + live completed tournament matches
  const effectivePlayerStats = useMemo<SportsProfileResponse>(() => {
    const completedMatches = (rawUserMatches || []).filter((m) => {
      const s = (m.status || '').toUpperCase();
      return s === 'COMPLETED' || s === 'FINISHED';
    });

    const userRegIds = new Set<number>();
    const userRegUuids = new Set<string>();
    const normalizedName = (displayName || '').trim().toLowerCase();

    umpireRegistrations.forEach((reg) => {
      const matchesUser =
        (userId && Number((reg as any).userId) === Number(userId)) ||
        (userUuid && (reg as any).userUuid === userUuid) ||
        reg.players?.some(
          (p: any) =>
            (userId && Number(p.userId) === Number(userId)) ||
            (userUuid && (p.userUuid === userUuid || p.playerUuid === userUuid)) ||
            (normalizedName &&
              normalizedName !== 'athlete' &&
              (p.playerName || '').replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase() === normalizedName)
        );
      if (matchesUser) {
        if (typeof reg.id === 'number') userRegIds.add(reg.id);
        if (reg.registrationUuid) userRegUuids.add(reg.registrationUuid);
        if (reg.uuid) userRegUuids.add(reg.uuid);
      }
    });

    let computedWins = 0;
    completedMatches.forEach((m) => {
      const winRegId = m.winnerRegistrationId;
      const winRegUuid = m.winnerRegistrationUuid;

      if (
        (typeof winRegId === 'number' && userRegIds.has(winRegId)) ||
        (winRegUuid && userRegUuids.has(winRegUuid))
      ) {
        computedWins += 1;
        return;
      }

      if (normalizedName && normalizedName !== 'athlete' && (winRegId || winRegUuid)) {
        const cleanA = (m.teamAName || '').replace(/\s*\([^)]*\)\s*$/, '').toLowerCase();
        const cleanB = (m.teamBName || '').replace(/\s*\([^)]*\)\s*$/, '').toLowerCase();
        const onSideA = cleanA.includes(normalizedName);
        const onSideB = cleanB.includes(normalizedName);

        if (onSideA && !onSideB) {
          const teamAIds = [m.teamARegistrationId, m.teamAId].filter((v): v is number => typeof v === 'number');
          if (
            (typeof winRegId === 'number' && teamAIds.includes(winRegId)) ||
            (winRegUuid && m.teamARegistrationUuid === winRegUuid)
          ) {
            computedWins += 1;
          }
        } else if (onSideB && !onSideA) {
          const teamBIds = [m.teamBRegistrationId, m.teamBId].filter((v): v is number => typeof v === 'number');
          if (
            (typeof winRegId === 'number' && teamBIds.includes(winRegId)) ||
            (winRegUuid && m.teamBRegistrationUuid === winRegUuid)
          ) {
            computedWins += 1;
          }
        }
      }
    });

    const computedTotal = completedMatches.length;
    const apiTotal = playerStats?.totalMatches ?? 0;
    const apiWins = playerStats?.matchesWon ?? 0;

    const totalMatches = Math.max(apiTotal, computedTotal);
    const matchesWon = computedTotal >= apiTotal && computedTotal > 0 ? computedWins : apiWins;
    const winRate =
      totalMatches > 0
        ? Math.round((matchesWon / totalMatches) * 100)
        : playerStats?.winRate
          ? Math.round(playerStats.winRate)
          : 0;

    return {
      uuid: playerStats?.uuid || userUuid || '',
      sportName: playerStats?.sportName || 'Badminton',
      ...(playerStats || {}),
      verificationStatus: playerStats?.verificationStatus || 'UNVERIFIED',
      careerHighlights: playerStats?.careerHighlights || '',
      totalMatches,
      matchesWon,
      matchesLost: Math.max(0, totalMatches - matchesWon),
      winRate,
    } as SportsProfileResponse;
  }, [rawUserMatches, umpireRegistrations, playerStats, userId, userUuid, displayName]);

  const pendingLineups = rawUserMatches.filter((m) => m.status === 'WAITING_FOR_LINEUPS');
  const liveAuctionChampionships = publicChampionships.filter(
    (c) => c.stage === 'AUCTION_STAGE' || c.stage === 'AUCTION_PAUSED' || c.stage === 'AUCTION'
  );

  /* ── search & filter state ── */
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('All');
  const [selectedPlace, setSelectedPlace] = useState('All');

  const availablePlaces = useMemo(() => {
    return extractAvailablePlaces(
      publicTournaments,
      publicChampionships,
      publicVenues,
      publicAcademies,
      publicCoaches
    );
  }, [publicTournaments, publicChampionships, publicVenues, publicAcademies, publicCoaches]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSport('All');
    setSelectedPlace('All');
  };

  const filteredTournaments = useMemo(() => {
    return publicTournaments.filter((t) => {
      const matchesSport = matchSport(t.sport, selectedSport);
      const matchesPlace = matchPlace(t, selectedPlace);
      const matchesQuery = matchSearchQuery(`${t.name} ${t.sport} ${t.location || ''} ${t.description || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [publicTournaments, selectedSport, selectedPlace, searchQuery]);

  const filteredAnnouncements = useMemo(() => {
    return publicAnnouncements.filter((a) => {
      const matchesSport = matchSport(a.sport, selectedSport);
      const matchesPlace = matchPlace({ location: a.venueName, city: a.city, state: a.state }, selectedPlace);
      const matchesQuery = matchSearchQuery(
        `${a.title || ''} ${a.sport || ''} ${a.venueName || ''} ${a.city || ''} ${a.district || ''} ${a.state || ''} ${a.organizerName || ''} ${a.content || ''}`,
        searchQuery
      );
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [publicAnnouncements, selectedSport, selectedPlace, searchQuery]);

  const filteredChampionships = useMemo(() => {
    return publicChampionships.filter((c) => {
      const matchesSport = matchSport(c.sport, selectedSport);
      const matchesPlace = matchPlace(c, selectedPlace);
      const matchesQuery = matchSearchQuery(`${c.name} ${c.sport} ${c.location || ''} ${c.venue || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [publicChampionships, selectedSport, selectedPlace, searchQuery]);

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
      const specsText = Array.isArray(c.profile?.specializations) ? c.profile.specializations.join(' ') : '';
      const sportsText = `${c.profile?.sportsOffered || ''} ${c.sportsOffered || ''} ${c.sportType || ''} ${(c.tags || []).join(' ')} ${specsText} ${c.specialization || ''}`;
      const searchPayload = `${c.name || ''} ${sportsText} ${c.city || ''} ${c.profile?.city || ''} ${c.location || ''} ${c.address || ''} ${c.profile?.bio || ''} ${c.description || ''}`;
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

  const handleSessionRsvp = async (sessionUuid: string, status: 'GOING' | 'NOT_GOING') => {
    try {
      await CommunityService.rsvpSession(sessionUuid, { status });
      const res: any = await CommunityService.getAllSessions();
      const list = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
      setSessions((prev) => {
        const map = new Map<string, SessionResponse>();
        prev.forEach((s: SessionResponse) => map.set(s.sessionUuid, s));
        list.forEach((s: SessionResponse) => map.set(s.sessionUuid, s));
        return Array.from(map.values());
      });
    } catch (err) {
      console.error('Failed to RSVP session:', err);
    }
  };

  const handleMemberPollVote = async (pollId: number, optionId: number) => {
    try {
      await CommunityService.votePoll(pollId, [optionId]);
      // Immediately refresh member polls
      const myCommsMap = new Map<string, { communityUuid: string; name: string }>();
      myCommunities.forEach((c) => {
        if (c.communityUuid) myCommsMap.set(c.communityUuid, { communityUuid: c.communityUuid, name: c.name });
      });
      const currentOrgs = useWorkspaceStore.getState().organizations || [];
      currentOrgs.forEach((o) => {
        if (o.type === 'COMMUNITY' && o.id) myCommsMap.set(o.id, { communityUuid: o.id, name: o.name });
      });
      const activeComms = Array.from(myCommsMap.values());
      const pollsAccumulator: { poll: CommunityPoll; communityName: string }[] = [];
      await Promise.allSettled(
        activeComms.map(async (comm) => {
          try {
            const pollRes: any = await CommunityService.getPolls(comm.communityUuid);
            const pList: CommunityPoll[] = Array.isArray(pollRes)
              ? pollRes
              : Array.isArray(pollRes?.data)
                ? pollRes.data
                : [];
            pList.forEach((poll) => {
              if (poll.pollId) pollsAccumulator.push({ poll, communityName: comm.name });
            });
          } catch { }
        })
      );
      pollsAccumulator.sort((a, b) => {
        if (a.poll.isClosed !== b.poll.isClosed) return a.poll.isClosed ? 1 : -1;
        return new Date(b.poll.createdAt || 0).getTime() - new Date(a.poll.createdAt || 0).getTime();
      });
      setMemberPolls(pollsAccumulator);
    } catch (err) {
      console.error('Failed to vote in community poll:', err);
    }
  };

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
      const matchesQuery = matchSearchQuery(`${cfg.tournamentName || ''} ${cfg.courtName || ''} ${cfg.teamAName || ''} ${cfg.teamBName || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [finishedScores, selectedSport, selectedPlace, searchQuery]);

  const filteredLiveAuctionChampionships = useMemo(() => {
    return liveAuctionChampionships.filter((c) => {
      const matchesSport = matchSport(c.sport, selectedSport);
      const matchesPlace = matchPlace(c, selectedPlace);
      const matchesQuery = matchSearchQuery(`${c.name} ${c.sport} ${c.location || ''} ${c.venue || ''}`, searchQuery);
      return matchesSport && matchesPlace && matchesQuery;
    });
  }, [liveAuctionChampionships, selectedSport, selectedPlace, searchQuery]);

  const totalFilteredMatches =
    filteredTournaments.length +
    filteredAnnouncements.length +
    filteredChampionships.length +
    filteredVenues.length +
    filteredAcademies.length +
    filteredCoaches.length +
    filteredLiveScores.length;

  const isFilteringActive =
    searchQuery.trim() !== '' ||
    selectedSport.toLowerCase() !== 'all' ||
    selectedPlace.toLowerCase() !== 'all';

  return (
    <div className="bg-background text-foreground flex flex-col relative selection:bg-primary selection:text-primary-foreground min-h-screen w-full max-w-full overflow-x-hidden">
      <FestivalExperience
        surface="USER_HOME"
        onFestivalLoaded={setActiveFestival}
      />
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - 100% UNTOUCHED ORIGINAL DESIGN
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden w-full max-w-full pb-8 safe-header">
        {/* ─── 0. TOP NOTCH APP MODE SWITCHER (ATHLON ↔ MARKET) ─── */}
        <div className="px-4 pt-0 pb-0 flex justify-center">
          <AppModeSwitcher />
        </div>

        {/* HERO BANNER AREA (One-time video -> dynamic workspace hero card) */}
        <div className="px-4 relative z-10 mt-1.5 mb-3">
          <HomeIntroHero
            backgroundVideo={backgroundVideo}
            activeRole={activeRole}
            activeOrg={activeOrg}
            playerStats={effectivePlayerStats}
            playerTournamentCount={playerTournamentCount}
            playerUpcomingMatchesCount={playerUpcomingMatchesCount}
            organizerStats={organizerHeroStats}
            videoCompleted={videoCompleted}
            onVideoComplete={() => setVideoCompleted(true)}
            festivalBanner={memoizedFestivalBanner}
            heroBanners={memoizedHeroBanners}
            heroSettings={heroSettings}
          />
        </div>

        {/* ROLE SWITCHER HEADER ─────────────────────── */}
        <div className="px-4 mb-3">
          <HomeRoleHeader
            activeRole={activeRole}
            onSelectRole={selectRole}
            organizations={organizations}
            showSearch={false}
            onAddClick={() => {
              window.location.href = '/home/subscription';
            }}
          />
        </div>

        {/* ── PLAYER & HOME CONTENT ────────────────────────────────────── */}
        {activeRole === 'PLAYER' && (
          <>
            {/* Profile Stats Card */}
            {/* 👤 ATHLON PROFILE HERO CARD */}
            <div className="px-4 mb-3">
              <div
                className="rounded-[16px] shadow-sm overflow-hidden border relative transition-colors"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                {/* Top Subtle Ambient Glow */}
                <div
                  className="absolute top-0 right-0 w-28 h-28 rounded-full blur-2xl pointer-events-none opacity-20"
                  style={{ backgroundColor: 'var(--athlon-primary)' }}
                />

                {/* Profile Info Header */}
                <div className="flex items-center justify-between p-3 border-b relative z-10" style={{ borderColor: 'var(--athlon-border)' }}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative">
                      <div
                        className="w-8 h-8 rounded-lg overflow-hidden shrink-0 shadow-inner flex items-center justify-center border"
                        style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                      >
                        <img
                          src={personalProfile?.avatar || '/placeholder.png'}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div
                        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2"
                        style={{ borderColor: 'var(--athlon-card)' }}
                      />
                    </div>

                    <div className="flex flex-col min-w-0">
                      <span className="text-foreground font-black text-xs sm:text-sm tracking-wide uppercase truncate">
                        {displayName}
                      </span>
                    </div>
                  </div>

                  {/* Win Rate Capsule */}
                  <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/25 rounded-lg px-2 py-1 shrink-0">
                    <div className="flex flex-col items-end">
                      <span className="text-[7px] font-extrabold tracking-widest uppercase text-primary/80 leading-none mb-0.5">
                        WIN RATE
                      </span>
                      <span className="text-primary font-black text-xs sm:text-sm leading-none font-mono">
                        {effectivePlayerStats?.winRate ? `${Math.round(effectivePlayerStats.winRate)}%` : '0%'}
                      </span>
                    </div>
                    <TrendingUp className="w-3 h-3 text-primary shrink-0 opacity-90" />
                  </div>
                </div>

                {/* 3 Stats Grid (Compact) */}
                <div
                  className="grid grid-cols-3 divide-x relative z-10"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  {[
                    { label: 'MATCHES', icon: Activity, value: String(effectivePlayerStats?.totalMatches ?? 0) },
                    { label: 'WINS', icon: Trophy, value: String(effectivePlayerStats?.matchesWon ?? 0) },
                    { label: 'WIN RATE', icon: TrendingUp, value: `${effectivePlayerStats?.winRate ? Math.round(effectivePlayerStats.winRate) : 0}%` },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="flex flex-col items-center justify-center py-2 px-1.5 gap-0.5"
                      style={{ borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="flex items-center gap-1 text-[7.5px] font-extrabold tracking-wider uppercase" style={{ color: 'var(--athlon-icon-muted)' }}>
                        <s.icon className="w-2.5 h-2.5" style={{ color: 'var(--athlon-icon-muted)' }} />
                        <span>{s.label}</span>
                      </div>
                      <div className="text-foreground font-black text-xs sm:text-sm leading-tight font-mono">{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="px-4 pt-1 pb-3 mb-1.5">
              <section className="flex items-center justify-between">
                {quickActions.map((action) => (
                  <Link href={action.id} key={action.id} className="flex flex-col items-center gap-1.5 shrink-0 group">
                    <div
                      className="w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] rounded-[22px] sm:rounded-[24px] p-[3.5px] bg-white border border-black/[0.08] shadow-[0_6px_16px_-4px_rgba(0,0,0,0.14),0_2px_6px_-2px_rgba(0,0,0,0.08)] dark:p-0 dark:bg-transparent dark:border-0 dark:shadow-none transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95"
                    >
                      <div
                        className="w-full h-full rounded-[18.5px] sm:rounded-[20.5px] dark:rounded-[18px] flex flex-col items-center justify-center border dark:shadow-md"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <Athlon3DIcon type={action.icon3d} size={36} active={true} />
                      </div>
                    </div>
                    <span className="text-[11px] font-bold transition-colors group-hover:text-primary" style={{ color: 'var(--athlon-text-secondary)' }}>
                      {action.label}
                    </span>
                  </Link>
                ))}
              </section>
            </div>

            {/* My Memberships (Hidden for Admin / Owner / Creator since their workspace is already shown above) */}
            {(() => {
              const membershipOrganizations = (organizations || []).filter((orgItem) => {
                const roleUpper = (orgItem.role || 'MEMBER').toUpperCase();
                return roleUpper !== 'ADMIN' && roleUpper !== 'OWNER' && roleUpper !== 'CREATOR';
              });
              if (membershipOrganizations.length === 0) return null;

              return (
                <div className="px-4 pb-3.5 pt-0.5 overflow-hidden">
                  <div className="flex items-center justify-between mb-2 pl-0.5 pr-0.5">
                    <div className="flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-primary" />
                      <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                        Membership
                      </h2>
                    </div>
                    <span className="text-[9.5px] font-bold text-foreground/45 uppercase tracking-wider">
                      {membershipOrganizations.length} {membershipOrganizations.length === 1 ? 'Org' : 'Orgs'}
                    </span>
                  </div>

                  <div className="flex items-start gap-3 overflow-x-auto pb-2 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                    {membershipOrganizations.map((orgItem) => {
                      const roleUpper = (orgItem.role || 'MEMBER').toUpperCase();
                      const isManager = roleUpper === 'MANAGER' || roleUpper === 'STAFF';
                      const isCoach = roleUpper === 'COACH';
                      const isStudent = roleUpper === 'STUDENT';

                      const orgTypeStr = String(orgItem.type || '');
                      const studioPalette =
                        orgTypeStr === 'COURT' || orgTypeStr === 'VENUE_MANAGER'
                          ? { wall: '#DDF6F8', floor: '#AEE8EE' }
                          : orgTypeStr === 'ACADEMY'
                            ? { wall: '#DCEEFF', floor: '#B3D7FA' }
                            : orgTypeStr === 'CLUB'
                              ? { wall: '#E4F3D8', floor: '#C2E3A8' }
                              : orgTypeStr === 'COACH'
                                ? { wall: '#ECE6FF', floor: '#D1C4FA' }
                                : { wall: '#DEF7E8', floor: '#B0ECC9' };

                      const orgTypeLabel =
                        orgTypeStr === 'COURT' || orgTypeStr === 'VENUE_MANAGER'
                          ? 'Venue Manager'
                          : orgTypeStr === 'COACH'
                            ? 'Freelance Coach'
                            : orgItem.type;

                      return (
                        <button
                          key={orgItem.id}
                          type="button"
                          onClick={() => {
                            setActiveWorkspace(orgItem.id);
                            router.push(`/org/${orgItem.id}/dashboard`);
                          }}
                          className="snap-start shrink-0 w-[108px] sm:w-[118px] flex flex-col items-center gap-1.5 group cursor-pointer active:scale-95 transition-transform"
                        >
                          {/* Framed Pastel Two-Tone Squircle (Consistent in Light & Dark Theme) */}
                          <div className="w-[100px] h-[90px] sm:w-[110px] sm:h-[96px] rounded-[22px] p-[3.5px] bg-white border border-black/[0.08] shadow-[0_6px_16px_-4px_rgba(0,0,0,0.14),0_2px_6px_-2px_rgba(0,0,0,0.08)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.65)] transition-all duration-300 group-hover:scale-[1.04]">
                            <div
                              className="relative w-full h-full rounded-[18.5px] overflow-hidden flex flex-col items-center justify-center"
                              style={{
                                background: `linear-gradient(to bottom, ${studioPalette.wall} 0%, ${studioPalette.wall} 58%, ${studioPalette.floor} 58%, ${studioPalette.floor} 100%)`,
                              }}
                            >
                              {/* Compact Role Pill */}
                              <span
                                className={`absolute top-1.5 right-1.5 z-20 px-1.5 py-[1px] rounded-full text-[7px] font-black uppercase tracking-wider border shadow-sm ${isManager
                                  ? 'bg-amber-100/95 text-amber-900 border-amber-300/90'
                                  : isCoach
                                    ? 'bg-purple-100/95 text-purple-900 border-purple-300/90'
                                    : isStudent
                                      ? 'bg-blue-100/95 text-blue-900 border-blue-300/90'
                                      : 'bg-emerald-100/95 text-emerald-900 border-emerald-300/90'
                                  }`}
                              >
                                {isManager ? '🛡️ Staff' : isCoach ? '🧢 Coach' : isStudent ? '🎓 Student' : `👤 ${orgItem.role || 'Member'}`}
                              </span>

                              {/* Miniature 3D Icon + Circular Podium Disc */}
                              <div className="relative z-10 flex flex-col items-center justify-end mt-2.5">
                                <div className="relative z-10 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105">
                                  {orgItem.logo ? (
                                    <div className="w-10 h-10 rounded-xl overflow-hidden border-2 border-white/90 shadow-md bg-white">
                                      <img src={orgItem.logo} alt={orgItem.name} className="w-full h-full object-cover" />
                                    </div>
                                  ) : (
                                    <Athlon3DIcon
                                      type={
                                        orgItem.type === 'CLUB'
                                          ? 'members'
                                          : orgItem.type === 'ACADEMY'
                                            ? 'students'
                                            : orgItem.type === 'COACH'
                                              ? 'coaches'
                                              : orgTypeStr === 'COURT' || orgTypeStr === 'VENUE_MANAGER'
                                                ? 'facilities'
                                                : 'tournaments'
                                      }
                                      size={38}
                                      active={true}
                                    />
                                  )}
                                </div>
                                <div className="w-12 h-3 -mt-1.5 rounded-full bg-white/85 border border-black/[0.06] shadow-[0_3px_6px_rgba(0,0,0,0.14)]" />
                              </div>
                            </div>
                          </div>

                          {/* Centered Name & Org Type Below */}
                          <div className="w-full text-center px-0.5">
                            <h4 className="text-[11.5px] font-extrabold text-foreground truncate group-hover:text-primary transition-colors leading-tight">
                              {orgItem.name}
                            </h4>
                            <span className="text-[8.5px] font-bold text-foreground/55 uppercase tracking-wider block truncate mt-0.5">
                              {orgTypeLabel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* 🔍 DISCOVERY SEARCH & FILTRATION (SPORTS & LOCATION) ────────────── */}
            <div className="px-4 pb-1.5 pt-0.5">
              <HomeSearchFilterBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectedSport={selectedSport}
                onSelectSport={setSelectedSport}
                selectedPlace={selectedPlace}
                onSelectPlace={setSelectedPlace}
                availablePlaces={availablePlaces}
                totalResults={totalFilteredMatches}
                onResetFilters={handleResetFilters}
              />
            </div>

            {/* Empty State when Search/Filter returns 0 results */}
            {isFilteringActive && totalFilteredMatches === 0 && (
              <div
                className="mx-4 my-3 p-6 rounded-[20px] border border-dashed text-center space-y-2.5 shadow-sm backdrop-blur-md"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <Search className="w-7 h-7 text-foreground/30 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-xs font-black text-foreground">No matches found</h3>
                  <p className="text-[11px] text-foreground/50 max-w-xs mx-auto">
                    No tournaments, turfs, academies, or live matches found for{' '}
                    {selectedSport !== 'All' && <span className="text-primary font-bold">{selectedSport} </span>}
                    {selectedPlace !== 'All' && <span className="text-emerald-400 font-bold">in {selectedPlace} </span>}
                    {searchQuery && <span>matching "{searchQuery}"</span>}.
                  </p>
                </div>
                <button
                  onClick={handleResetFilters}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-black bg-primary text-black hover:scale-105 active:scale-95 transition-all shadow-sm"
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {/* ── SECTION 0: LIVE PLAYER AUCTIONS (MOBILE) ── */}
            {filteredLiveAuctionChampionships.length > 0 && (
              <div className="px-4 pb-3.5 pt-0.5 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    <h2 className="text-[10.5px] font-black text-red-500 uppercase tracking-wider">
                      Live Player Auctions ({filteredLiveAuctionChampionships.length})
                    </h2>
                  </div>
                  <span className="text-[8.5px] font-black text-red-400 uppercase tracking-wider">
                    🔴 Broadcasting
                  </span>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredLiveAuctionChampionships.map((champ) => (
                    <div
                      key={champ.championshipUuid}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <Link
                        href={`/home/team-championship/${champ.championshipUuid}/auction`}
                        className="block h-full rounded-[18px] overflow-hidden shadow-lg border relative transition-all hover:border-red-500/50 group"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'rgba(239, 68, 68, 0.4)',
                        }}
                      >
                        <div className="h-[2px] w-full bg-gradient-to-r from-red-500 via-rose-500 to-primary animate-pulse" />
                        <div className="p-3.5 space-y-2.5 flex flex-col justify-between h-full">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider bg-red-500/15 text-red-400 border border-red-500/25">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" /> Live Auction
                            </span>
                            <span className="text-[8.5px] font-bold text-foreground/45 uppercase tracking-wider truncate max-w-[140px]">
                              {champ.sport || 'Badminton'}
                            </span>
                          </div>

                          <div className="space-y-0.5">
                            <h3 className="text-xs sm:text-[13px] font-black text-foreground tracking-tight line-clamp-1">
                              {champ.name}
                            </h3>
                            <p className="text-[10.5px] text-foreground/60 line-clamp-1">
                              {champ.location || champ.venue || 'Arena'} • Live Draft Floor
                            </p>
                          </div>

                          <div
                            className="rounded-lg p-2 border flex items-center justify-between text-xs"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border-subtle)',
                            }}
                          >
                            <span className="text-foreground/60 font-semibold text-[10.5px]">Franchises:</span>
                            <span className="font-mono font-black text-primary text-xs">
                              {champ.registeredTeamsCount || champ.maxTeams || 0} Teams
                            </span>
                          </div>

                          <div className="w-full py-2 bg-gradient-to-r from-red-500 via-rose-500 to-primary text-white font-black text-xs rounded-lg flex items-center justify-center gap-1.5 shadow-sm shadow-red-500/25">
                            <Gavel className="w-3.5 h-3.5" />
                            <span>Enter Live Arena</span>
                            <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── SECTION 1: LIVE SCORES (MOBILE) ── */}
            {filteredLiveScores.length > 0 && (
              <div className="px-4 pb-3.5 pt-0.5 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">Live Now</h2>
                  </div>
                  <Link href="/home/live-score" className="text-[9.5px] font-bold text-red-500 hover:underline uppercase tracking-wider">
                    See All ({filteredLiveScores.length})
                  </Link>
                </div>
                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredLiveScores.map((score) => {
                    const meta = score.scoreMeta || {};
                    const config = meta.config || {};
                    const teamAPlayers = config.teamA || [];
                    const teamBPlayers = config.teamB || [];
                    const teamAName = config.teamAName || (teamAPlayers.length ? teamAPlayers.join(' & ') : 'Team A');
                    const teamBName = config.teamBName || (teamBPlayers.length ? teamBPlayers.join(' & ') : 'Team B');
                    const gi = meta.currentGameIndex || 0;
                    const games = meta.games || [];
                    const cur = games[gi] || {};
                    const scoreA = cur.scoreA ?? (score.teamAScore || 0);
                    const scoreB = cur.scoreB ?? (score.teamBScore || 0);
                    const setsWonA = games.filter((g: any) => g.winner === 'A').length;
                    const setsWonB = games.filter((g: any) => g.winner === 'B').length;
                    const isServing = cur.currentServer;
                    return (
                      <div key={score.scoreId} className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] md:w-[340px] max-w-[360px]">
                        <Link
                          href={`/live-score/${score.matchUuid}`}
                          className="block h-full rounded-[18px] overflow-hidden shadow-sm group relative transition-all hover:scale-[1.01] border"
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          <div className="relative rounded-[18px] overflow-hidden h-full flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between px-3.5 pt-3 pb-2 border-b" style={{ borderColor: 'var(--athlon-border)' }}>
                                <span className="inline-flex items-center gap-1.5 px-2 py-[2px] rounded-full text-[8.5px] font-black uppercase tracking-wider bg-red-500/10 text-red-500 border border-red-500/25">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Live
                                </span>
                                <div className="flex items-center gap-1.5 text-[8.5px] font-bold text-foreground/75 dark:text-foreground/50 uppercase tracking-wider">
                                  <span>{config.courtName || 'Court'}</span>
                                  <span className="text-foreground/30">•</span>
                                  <span>Game {gi + 1}</span>
                                </div>
                              </div>

                              <div className="px-3.5 py-2.5">
                                <div className="flex items-stretch gap-2.5">
                                  <div className="flex-1 min-w-0 space-y-1">
                                    <div className="flex items-center gap-1.5 mb-1.5">
                                      <div
                                        className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${isServing === 'A'
                                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/40 border'
                                          : 'bg-surface text-foreground/70 border border-border'
                                          }`}
                                      >
                                        {isServing === 'A' ? <Zap className="w-3 h-3" /> : 'A'}
                                      </div>
                                      <span
                                        className={`text-xl font-black tabular-nums font-mono ${Number(scoreA) > Number(scoreB) ? 'text-emerald-700 dark:text-emerald-400' : 'text-foreground'
                                          }`}
                                      >
                                        {scoreA}
                                      </span>
                                    </div>
                                    {teamAPlayers.length > 0 ? (
                                      teamAPlayers.map((p: string, i: number) => (
                                        <div key={i} className="flex items-center gap-1.5">
                                          <div className="w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/20 flex items-center justify-center shrink-0">
                                            <span className="text-[7.5px] font-black text-emerald-800 dark:text-emerald-400">{p.charAt(0)}</span>
                                          </div>
                                          <span className="text-[10.5px] font-bold text-foreground/90 truncate">{p}</span>
                                        </div>
                                      ))
                                    ) : (
                                      <span className="text-[10.5px] font-bold text-foreground/90 truncate block">{teamAName}</span>
                                    )}
                                  </div>

                                  <div className="flex flex-col items-center justify-center gap-1.5 px-1">
                                    <div className="w-7 h-7 rounded-full bg-surface border border-border flex items-center justify-center">
                                      <span className="text-[8.5px] font-black text-foreground/60 dark:text-foreground/40 uppercase">vs</span>
                                    </div>
                                    {games.length > 1 && (
                                      <div className="flex flex-col items-center gap-[2px]">
                                        {games.map((_: any, idx: number) => (
                                          <div
                                            key={idx}
                                            className={`w-1.5 h-1.5 rounded-full ${idx === gi
                                              ? 'bg-red-500'
                                              : games[idx]?.winner === 'A'
                                                ? 'bg-emerald-600'
                                                : games[idx]?.winner === 'B'
                                                  ? 'bg-amber-600'
                                                  : 'bg-foreground/30'
                                              }`}
                                          />
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0 space-y-1 text-right">
                                    <div className="flex items-center justify-end gap-1.5 mb-1.5">
                                      <span
                                        className={`text-xl font-black tabular-nums font-mono ${Number(scoreB) > Number(scoreA) ? 'text-amber-800 dark:text-amber-400' : 'text-foreground'
                                          }`}
                                      >
                                        {scoreB}
                                      </span>
                                      <div
                                        className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${isServing === 'B'
                                          ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/40 border'
                                          : 'bg-surface text-foreground/70 border border-border'
                                          }`}
                                      >
                                        {isServing === 'B' ? <Zap className="w-3 h-3" /> : 'B'}
                                      </div>
                                    </div>
                                    {teamBPlayers.length > 0 ? (
                                      teamBPlayers.map((p: string, i: number) => (
                                        <div key={i} className="flex items-center justify-end gap-1.5">
                                          <span className="text-[10.5px] font-bold text-foreground/90 truncate">{p}</span>
                                          <div className="w-4 h-4 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 flex items-center justify-center shrink-0">
                                            <span className="text-[7.5px] font-black text-amber-800 dark:text-amber-400">{p.charAt(0)}</span>
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <span className="text-[10.5px] font-bold text-foreground/90 truncate block">{teamBName}</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {(setsWonA > 0 || setsWonB > 0) && (
                                <div className="mx-3.5 mb-2 flex items-center gap-2 text-[8.5px] font-black uppercase tracking-wider text-foreground/40">
                                  <span className="text-emerald-500 dark:text-emerald-400 font-bold">{setsWonA}</span>
                                  <div className="flex-1 h-[2px] rounded-full bg-foreground/10 overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-emerald-500/80 to-emerald-500/30 rounded-full"
                                      style={{ width: `${(setsWonA / (setsWonA + setsWonB || 1)) * 100}%` }}
                                    />
                                  </div>
                                  <span>Sets</span>
                                  <div className="flex-1 h-[2px] rounded-full bg-foreground/10 overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-l from-amber-500/80 to-amber-500/30 rounded-full ml-auto"
                                      style={{ width: `${(setsWonB / (setsWonA + setsWonB || 1)) * 100}%` }}
                                    />
                                  </div>
                                  <span className="text-amber-500 dark:text-amber-400 font-bold">{setsWonB}</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between px-3.5 py-2 bg-surface/50 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                              <span className="text-[8.5px] font-bold text-foreground/50 uppercase tracking-wider truncate max-w-[60%]">
                                {config.tournamentName || 'Live Match'}
                              </span>
                              <span className="text-[8.5px] font-black text-red-500 uppercase tracking-wider flex items-center gap-0.5 group-hover:text-red-400 transition-colors">
                                Watch <ChevronRight className="w-2.5 h-2.5 group-hover:translate-x-0.5 transition-transform" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── SECTION 2: Book Courts & Turfs ── */}
            {filteredVenues.length > 0 && (
              <div className="px-4 pb-3.5 pt-0.5 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Book Courts &amp; Turfs ({filteredVenues.length})
                    </h2>
                  </div>
                  <Link href="/home/venues" className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5">
                    <span>Explore</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredVenues.map((venue: any) => (
                    <div
                      key={venue.venueUuid || venue.venueId || venue.id}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <VenueMarketplaceCard venue={venue} className="h-full shadow-sm" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── SECTION 3: Featured Sports Academies & Coaching Centers ── */}
            {filteredAcademies.length > 0 && (
              <div className="px-4 pb-3.5 pt-0.5 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Training Academies ({filteredAcademies.length})
                    </h2>
                  </div>
                  <Link href="/academies?type=ACADEMY" className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5">
                    <span>Explore</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredAcademies.map((acad: any) => (
                    <div
                      key={acad.uuid || acad.id}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <AcademyMarketplaceCard academy={acad} className="h-full shadow-sm" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── SECTION 4: Professional Coaches & Mentors ── */}
            {filteredCoaches.length > 0 && (
              <div className="px-4 pb-3.5 pt-0.5 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Professional Coaches ({filteredCoaches.length})
                    </h2>
                  </div>
                  <Link href="/coaches" className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5">
                    <span>Explore</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredCoaches.map((coach: any) => (
                    <div
                      key={coach.uuid || coach.id}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <CoachMarketplaceCard coach={coach} className="h-full shadow-sm" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── SECTION: Sports Communities & Game Circles ── */}
            <div className="px-4 pb-4 pt-1 overflow-hidden">
              <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-primary" />
                  <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                    Sports Communities &amp; Circles
                  </h2>
                </div>
                <Link href="/communities" className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5">
                  <span>Explore</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
              </div>

              {/* ── Theme-Adaptive Spotlight Community Card (Light & Dark + Active Theme Color) ── */}
              <Link
                href="/communities"
                className="block relative rounded-[24px] overflow-hidden border shadow-sm hover:shadow-lg hover:border-primary/45 transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.985] group"
                style={{
                  background:
                    'linear-gradient(135deg, var(--athlon-card) 0%, var(--athlon-card) 55%, var(--athlon-primary-soft) 100%)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                {/* Luminous Selected-Theme Spotlight Glows */}
                <div
                  className="absolute -top-16 -right-12 w-56 h-56 rounded-full opacity-20 dark:opacity-30 blur-3xl pointer-events-none group-hover:opacity-30 dark:group-hover:opacity-45 transition-opacity duration-500"
                  style={{ backgroundColor: 'var(--athlon-primary)' }}
                />
                <div
                  className="absolute -bottom-20 -left-12 w-44 h-44 rounded-full opacity-10 dark:opacity-15 blur-3xl pointer-events-none"
                  style={{ backgroundColor: 'var(--athlon-primary)' }}
                />

                {/* Subtle Theme-Tinted Dot-Matrix Texture */}
                <div
                  className="absolute inset-0 opacity-[0.14] dark:opacity-[0.16] pointer-events-none"
                  style={{
                    backgroundImage: 'radial-gradient(circle, var(--athlon-primary) 1px, transparent 1px)',
                    backgroundSize: '16px 16px',
                  }}
                />

                <div className="relative z-10 p-4 sm:p-5 space-y-4">
                  {/* Asymmetric Split Hero: Editorial Copy + Floating Session Preview Tile */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-[0.14em] text-primary">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        <span>Playing Circles</span>
                      </div>

                      <h3 className="text-[20px] sm:text-[22px] font-black tracking-tight leading-[1.1] text-foreground">
                        Find Your Crew.
                        <span className="block text-primary">Play Every Week.</span>
                      </h3>

                      <p className="text-[11px] sm:text-xs text-muted-foreground font-medium leading-snug max-w-[225px]">
                        Join local sports circles for weekly games, match scores &amp; fair expense splits.
                      </p>
                    </div>

                    {/* Floating Theme-Adaptive Session Preview Tile */}
                    <div
                      className="shrink-0 w-[108px] rounded-2xl border p-2.5 space-y-2 shadow-md rotate-2 group-hover:rotate-0 transition-transform duration-300 backdrop-blur-md"
                      style={{
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="w-6 h-6 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                          <Zap className="w-3.5 h-3.5" />
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/25 text-[8px] font-black uppercase tracking-wider">
                          Live
                        </span>
                      </div>
                      <div>
                        <div className="text-[10.5px] font-black text-foreground leading-tight">
                          Let&apos;s Play
                        </div>
                        <div className="text-[8.5px] text-muted-foreground font-semibold mt-0.5">
                          1-Tap RSVP
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
                        <div className="h-full w-3/4 rounded-full bg-primary" />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Integrated Strip */}
                  <div className="pt-3 border-t border-border/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[10.5px] font-bold text-muted-foreground min-w-0 truncate">
                      <span>RSVPs</span>
                      <span className="w-1 h-1 rounded-full bg-primary shrink-0" />
                      <span>Rankings</span>
                      <span className="w-1 h-1 rounded-full bg-primary shrink-0" />
                      <span>Splits</span>
                    </div>

                    <span className="px-4 py-2 rounded-full bg-primary text-primary-foreground font-black text-xs inline-flex items-center gap-1 shadow-sm shadow-primary/25 group-hover:brightness-110 transition-all shrink-0">
                      <span>Explore</span>
                      <ChevronRight className="w-3.5 h-3.5 stroke-[3] group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            {/* Finished Match Results */}
            {filteredFinishedScores.length > 0 && (
              <div className="px-4 pb-4 pt-1 mt-2 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Recent Match Results
                    </h2>
                  </div>
                  <Link
                    href="/home/live-score"
                    className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center"
                  >
                    View All ({filteredFinishedScores.length}) <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredFinishedScores.map((score) => {
                    const meta = score.scoreMeta || {};
                    const config = meta.config || {};
                    const cleanName = (raw?: string) => (raw || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
                    const teamAPlayers = config.teamA || [];
                    const teamBPlayers = config.teamB || [];
                    const teamAName = cleanName(config.teamAName || (teamAPlayers.length ? teamAPlayers.join(' & ') : 'Team A'));
                    const teamBName = cleanName(config.teamBName || (teamBPlayers.length ? teamBPlayers.join(' & ') : 'Team B'));
                    const playersA = teamAName.split(/\s*(?:&|\/)\s*/).filter(Boolean);
                    const playersB = teamBName.split(/\s*(?:&|\/)\s*/).filter(Boolean);
                    const games = meta.games || [];
                    const setsWonA = games.filter((g: any) => g.winner === 'A').length;
                    const setsWonB = games.filter((g: any) => g.winner === 'B').length;
                    const winner = setsWonA > setsWonB ? 'A' : setsWonB > setsWonA ? 'B' : null;
                    const categoryLabel = config.category || '';

                    return (
                      <div
                        key={score.scoreId}
                        className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[350px]"
                      >
                        <Link
                          href={`/live-score/${score.matchUuid}`}
                          className="group h-full rounded-3xl overflow-hidden shadow-xs border transition-all hover:border-primary/45 flex flex-col justify-between"
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          {/* Main Body */}
                          <div className="p-4 space-y-3">
                            {/* Header: Tournament + Category */}
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-black text-foreground truncate leading-tight">
                                {config.tournamentName || 'Tournament Match'}
                              </p>
                              {categoryLabel && (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/55 block mt-0.5">
                                  {categoryLabel}
                                </span>
                              )}
                            </div>

                            {/* Two-Row Team & Per-Set Scoreboard */}
                            <div className="space-y-2">
                              {[
                                {
                                  key: 'A' as const,
                                  players: playersA,
                                  fallback: teamAName,
                                  isWinner: winner === 'A',
                                  setsWon: setsWonA,
                                },
                                {
                                  key: 'B' as const,
                                  players: playersB,
                                  fallback: teamBName,
                                  isWinner: winner === 'B',
                                  setsWon: setsWonB,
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
                                    {games.length > 0 ? (
                                      games.map((g: any, gIdx: number) => {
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
                              {setsWonA}–{setsWonB} Sets
                            </span>
                            <span className="font-black text-primary inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                              <span>View Scorecard</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Team Championships (Auctions & Leagues) */}
            {filteredChampionships.length > 0 && (
              <div className="px-4 pb-4 pt-1 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Team Championships ({filteredChampionships.length})
                    </h2>
                  </div>
                  <Link
                    href="/tournaments"
                    className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center"
                  >
                    View All <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredChampionships.map((c) => (
                    <div
                      key={c.championshipId || c.championshipUuid}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <PublicTeamChampionshipCard championship={c} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tournaments (Open, Ongoing & Finished) */}
            {filteredTournaments.length > 0 && (
              <div className="px-4 pb-4 pt-1 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Tournaments ({filteredTournaments.length})
                    </h2>
                  </div>
                  <Link
                    href="/home/tournaments"
                    className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center"
                  >
                    View All <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredTournaments.map((t) => (
                    <div
                      key={t.tournamentId || t.tournamentUuid}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <PublicTournamentCard tournament={t} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tournament Announcements & Flyers */}
            {filteredAnnouncements.length > 0 && (
              <div className="px-4 pb-4 pt-1 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-amber-500" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Announcements &amp; Flyers ({filteredAnnouncements.length})
                    </h2>
                  </div>
                  <Link
                    href="/tournaments"
                    className="text-[9.5px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center"
                  >
                    View All <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {filteredAnnouncements.map((a) => (
                    <div
                      key={a.uuid || a.id}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <PublicAnnouncementCard announcement={a} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── MOBILE SECTION: COMMUNITY GAME SESSIONS ── */}
            {filteredSessions.length > 0 && (
              <div className="px-4 pb-4 pt-1 overflow-hidden">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[10.5px] font-black text-foreground/80 uppercase tracking-wider">
                      Community Sessions ({filteredSessions.length})
                    </h2>
                  </div>
                  <span className="text-[9.5px] font-bold text-primary/80 uppercase tracking-wider">
                    1-Tap RSVP
                  </span>
                </div>

                <div
                  ref={mobileSessionsScrollRef}
                  className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0"
                >
                  {filteredSessions.map((session) => (
                    <div
                      key={session.sessionUuid}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] max-w-[350px] flex"
                    >
                      <CommunitySessionCard
                        session={session}
                        isLoggedIn={true}
                        onRsvp={handleSessionRsvp}
                        communityName={session.communityName || myCommunities.find((c) => c.communityUuid === session.communityUuid)?.name}
                        className="w-full h-full shadow-md"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}



            {/* Action Required: Pending Lineups */}
            {pendingLineups.length > 0 && (
              <div className="px-4 pb-4 pt-1">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                    <h2 className="text-[10.5px] font-black text-orange-500 uppercase tracking-wider">Action Required</h2>
                  </div>
                  <Link
                    href="/home/matches"
                    className="text-[9.5px] font-bold text-orange-500 hover:underline uppercase tracking-wider flex items-center"
                  >
                    View All <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Link>
                </div>
                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {pendingLineups.map((match) => {
                    const isAApproved = match.teamALineupStatus === 'APPROVED';
                    const isBApproved = match.teamBLineupStatus === 'APPROVED';
                    const isASubmitted = match.teamALineupStatus === 'SUBMITTED' || isAApproved;
                    const isBSubmitted = match.teamBLineupStatus === 'SUBMITTED' || isBApproved;
                    const bothApproved = isAApproved && isBApproved;
                    const hasSubmitted = isASubmitted || isBSubmitted;

                    const statusBadgeText = bothApproved
                      ? 'Lineups Approved'
                      : hasSubmitted
                        ? 'Lineup Submitted'
                        : 'Pending Lineup';

                    const statusBadgeClass = bothApproved
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : hasSubmitted
                        ? 'bg-primary/20 text-primary border border-primary/30'
                        : 'bg-orange-500/20 text-orange-500 border border-orange-500/30';

                    const cardBgClass = bothApproved
                      ? 'bg-emerald-500/5 border-emerald-500/20'
                      : hasSubmitted
                        ? 'bg-primary/5 border-primary/20'
                        : 'bg-orange-500/5 border-orange-500/25';

                    const dateStr = match.scheduledTime || match.matchDate;
                    let formattedDate = 'Date TBA';
                    let formattedTime = 'Time TBA';
                    if (dateStr) {
                      const d = new Date(dateStr);
                      if (!isNaN(d.getTime())) {
                        formattedDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                        formattedTime = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                      }
                    }
                    return (
                      <div
                        key={match.id}
                        className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] md:w-[340px] max-w-[360px]"
                      >
                        <div className={`rounded-[16px] border p-3.5 flex flex-col gap-2.5 h-full transition-all ${cardBgClass}`}>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${statusBadgeClass}`}
                              >
                                {statusBadgeText}
                              </span>
                              <span className="text-[9px] font-black uppercase tracking-wider text-foreground/40">
                                Team Event
                              </span>
                            </div>
                            <AlertCircle
                              className={`w-3.5 h-3.5 shrink-0 ${bothApproved ? 'text-emerald-400' : hasSubmitted ? 'text-primary' : 'text-orange-500'
                                }`}
                            />
                          </div>

                          <h3 className="text-xs sm:text-[13px] font-black tracking-tight text-foreground truncate">
                            {match.teamAName && match.teamBName
                              ? `${match.teamAName} vs ${match.teamBName}`
                              : `Team Event Match #${match.id}`}
                          </h3>

                          <div className="flex flex-wrap items-center gap-2.5 text-[9.5px] font-semibold text-foreground/50">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-primary" /> {formattedDate}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-400" /> {formattedTime}
                            </div>
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-emerald-400" />{' '}
                              {match.courtName || (match.courtId ? `Court ${match.courtId}` : 'Court TBD')}
                            </div>
                          </div>

                          <button
                            onClick={() => router.push(`/home/team-events/${match.uuid}/lineup`)}
                            className={`mt-auto w-full py-2 text-xs font-black uppercase tracking-wider rounded-lg active:scale-95 transition-all shadow-sm flex items-center justify-center gap-1.5 ${bothApproved
                              ? 'bg-emerald-500 hover:bg-emerald-600 text-black'
                              : hasSubmitted
                                ? 'bg-primary hover:bg-primary-hover text-black'
                                : 'bg-orange-500 hover:bg-orange-600 text-white'
                              }`}
                          >
                            {hasSubmitted ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> View Lineup
                              </>
                            ) : (
                              <>
                                <ClipboardList className="w-3.5 h-3.5" /> Submit Lineup
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Matches */}
            {userMatches.length > 0 && (
              <div className="px-4 pb-6">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-primary" />
                    <h2 className="text-[11px] font-black text-foreground/85 uppercase tracking-wider">
                      Matches ({userMatches.length})
                    </h2>
                  </div>
                  <Link
                    href="/home/matches"
                    className="text-[10px] font-bold text-primary uppercase tracking-wider flex items-center hover:underline"
                  >
                    View All <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Link>
                </div>
                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {userMatches.map((match) => {
                    const rawMatch = rawUserMatches.find(
                      (rm) => rm.uuid === match.matchUuid || `match-${rm.id}` === match.id
                    );
                    const isLive = match.status === 'LIVE' || match.status === 'IN_PROGRESS';
                    const isCompleted = match.status === 'COMPLETED';
                    const dateStr = rawMatch?.scheduledTime || rawMatch?.matchDate;
                    let formattedTime = match.date || 'Time TBA';
                    if (dateStr) {
                      const d = new Date(dateStr);
                      if (!isNaN(d.getTime())) {
                        formattedTime = d.toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        });
                      }
                    }

                    const cleanTeamName = (raw?: string, fallback: string = 'Team') =>
                      (raw || fallback).replace(/\s*\([^)]*\)\s*$/, '').trim() || fallback;

                    const findReg = (side: 'A' | 'B'): Registration | undefined => {
                      const regUuid = side === 'A' ? rawMatch?.teamARegistrationUuid : rawMatch?.teamBRegistrationUuid;
                      const regId =
                        side === 'A'
                          ? (rawMatch?.teamARegistrationId ?? rawMatch?.teamAId)
                          : (rawMatch?.teamBRegistrationId ?? rawMatch?.teamBId);
                      const rawName = side === 'A' ? match.teamAName : match.teamBName;

                      if (regUuid) {
                        const hit = umpireRegistrations.find((r) => r.registrationUuid === regUuid || r.uuid === regUuid);
                        if (hit) return hit;
                      }
                      if (regId) {
                        const hit = umpireRegistrations.find((r) => (r as any).id === regId || (r as any).registrationId === regId);
                        if (hit) return hit;
                      }
                      if (rawName) {
                        const target = cleanTeamName(rawName, '').toLowerCase();
                        const hit = umpireRegistrations.find(
                          (r) =>
                            (!rawMatch?.tournamentId || r.tournamentId === rawMatch.tournamentId) &&
                            cleanTeamName(r.teamName, '').toLowerCase() === target
                        );
                        if (hit) return hit;
                      }
                      return undefined;
                    };

                    const resolvePhoto = (p: RegistrationPlayer | { playerName: string; phoneNumber?: string }) => {
                      const anyP = p as any;
                      const direct = anyP.photo || anyP.photoUrl || anyP.avatar || anyP.profilePic || anyP.userPhoto;
                      if (direct) {
                        return direct.startsWith('http') || direct.startsWith('data:') || direct.startsWith('/')
                          ? direct
                          : UserService.getPhotoUrl(direct);
                      }
                      if (p.phoneNumber && umpirePlayerPhotos[p.phoneNumber]) {
                        return umpirePlayerPhotos[p.phoneNumber];
                      }
                      return `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(p.playerName || 'Player')}&backgroundColor=0ea5e9,10b981,8b5cf6,f59e0b`;
                    };

                    const regA = findReg('A');
                    const regB = findReg('B');
                    const teamAPlayers: Array<{ playerName: string; phoneNumber?: string; photo?: string }> =
                      regA?.players && regA.players.length > 0
                        ? regA.players.map((p) => ({
                          playerName: cleanTeamName(p.playerName, 'Player'),
                          phoneNumber: p.phoneNumber,
                          photo: resolvePhoto(p),
                        }))
                        : cleanTeamName(match.teamAName, 'Team A')
                          .split(/\s*&\s*/)
                          .map((name) => ({ playerName: name, photo: resolvePhoto({ playerName: name }) }));

                    const teamBPlayers: Array<{ playerName: string; phoneNumber?: string; photo?: string }> =
                      regB?.players && regB.players.length > 0
                        ? regB.players.map((p) => ({
                          playerName: cleanTeamName(p.playerName, 'Player'),
                          phoneNumber: p.phoneNumber,
                          photo: resolvePhoto(p),
                        }))
                        : cleanTeamName(match.teamBName, 'Team B')
                          .split(/\s*&\s*/)
                          .map((name) => ({ playerName: name, photo: resolvePhoto({ playerName: name }) }));

                    return (
                      <div
                        key={match.id}
                        className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] md:w-[340px] max-w-[360px]"
                      >
                        <div
                          className="rounded-2xl shadow-xs border h-full flex flex-col justify-between p-4 space-y-3 transition-all"
                          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                        >
                          {/* Header: Tournament, Court, Time & Status */}
                          <div className="flex items-start justify-between gap-2.5 pb-2.5 border-b border-border/50">
                            <div className="space-y-1 min-w-0 flex-1">
                              <h3 className="text-[13.5px] font-black text-foreground tracking-tight leading-snug truncate">
                                {match.tournament}
                              </h3>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold text-primary"
                                  style={{
                                    backgroundColor: 'var(--athlon-surface)',
                                    borderColor: 'var(--athlon-border-subtle)',
                                  }}
                                >
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{match.court}</span>
                                </span>
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-muted-foreground">
                                  <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                                  <span>{formattedTime}</span>
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0 ${isLive
                                  ? 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 animate-pulse'
                                  : isCompleted
                                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                                    : 'bg-primary/12 text-primary border-primary/25'
                                }`}
                            >
                              {isLive ? '● LIVE' : match.status}
                            </span>
                          </div>

                          {/* Matchup Container */}
                          <div
                            className="rounded-2xl p-2.5 border space-y-2"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            {/* Team A */}
                            <div
                              className="rounded-xl border px-3 py-2.5 shadow-2xs space-y-2"
                              style={{
                                backgroundColor: 'var(--athlon-card)',
                                borderColor: 'var(--athlon-border)',
                              }}
                            >
                              {teamAPlayers.map((player, pIdx) => (
                                <div key={pIdx} className="flex items-center justify-between gap-2.5">
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className="w-7 h-7 rounded-full overflow-hidden border border-primary/25 bg-surface shrink-0 shadow-2xs">
                                      <img
                                        src={player.photo}
                                        alt={player.playerName}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <span className="text-[13px] font-bold text-foreground truncate">
                                      {player.playerName}
                                    </span>
                                  </div>
                                  {player.phoneNumber && (
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-muted-foreground shrink-0">
                                      <Phone className="w-3 h-3 text-emerald-600/80 dark:text-emerald-400/80 shrink-0" />
                                      <span>{player.phoneNumber}</span>
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>

                            {/* Centered VS Divider */}
                            <div className="flex items-center gap-2 px-1">
                              <div className="h-px flex-1 bg-border/60" />
                              <span
                                className="px-2.5 py-0.5 rounded-full text-[9.5px] font-black italic uppercase tracking-widest border text-emerald-600 dark:text-emerald-400 shadow-2xs shrink-0"
                                style={{
                                  backgroundColor: 'var(--athlon-card)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                VS
                              </span>
                              <div className="h-px flex-1 bg-border/60" />
                            </div>

                            {/* Team B */}
                            <div
                              className="rounded-xl border px-3 py-2.5 shadow-2xs space-y-2"
                              style={{
                                backgroundColor: 'var(--athlon-card)',
                                borderColor: 'var(--athlon-border)',
                              }}
                            >
                              {teamBPlayers.map((player, pIdx) => (
                                <div key={pIdx} className="flex items-center justify-between gap-2.5">
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className="w-7 h-7 rounded-full overflow-hidden border border-emerald-500/25 bg-surface shrink-0 shadow-2xs">
                                      <img
                                        src={player.photo}
                                        alt={player.playerName}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <span className="text-[13px] font-bold text-foreground truncate">
                                      {player.playerName}
                                    </span>
                                  </div>
                                  {player.phoneNumber && (
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-muted-foreground shrink-0">
                                      <Phone className="w-3 h-3 text-emerald-600/80 dark:text-emerald-400/80 shrink-0" />
                                      <span>{player.phoneNumber}</span>
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Umpiring Assignments */}
            {umpireMatches.length > 0 && (
              <div className="px-4 pb-6">
                <div className="flex items-center justify-between mb-2.5 pl-0.5 pr-0.5">
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                    <h2 className="text-[11px] font-black text-foreground/85 uppercase tracking-wider">
                      Umpiring Assignments ({umpireMatches.length})
                    </h2>
                  </div>
                  <Link
                    href="/home/matches"
                    className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center hover:underline"
                  >
                    View All <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Link>
                </div>

                <div className="flex items-stretch gap-3 overflow-x-auto pb-2 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                  {umpireMatches.map((match) => {
                    const isLive = match.status === 'LIVE' || match.status === 'IN_PROGRESS';
                    const isCompleted = match.status === 'COMPLETED';
                    const dateStr = match.scheduledTime || match.matchDate;
                    let formattedTime = 'Time TBA';
                    if (dateStr) {
                      const d = new Date(dateStr);
                      if (!isNaN(d.getTime())) {
                        formattedTime = d.toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        });
                      }
                    }

                    const cleanTeamName = (raw?: string, fallback: string = 'Team') =>
                      (raw || fallback).replace(/\s*\([^)]*\)\s*$/, '').trim() || fallback;

                    const findReg = (side: 'A' | 'B'): Registration | undefined => {
                      const regUuid = side === 'A' ? match.teamARegistrationUuid : match.teamBRegistrationUuid;
                      const regId = side === 'A' ? (match.teamARegistrationId ?? match.teamAId) : (match.teamBRegistrationId ?? match.teamBId);
                      const rawName = side === 'A' ? match.teamAName : match.teamBName;
                      if (regUuid) {
                        const hit = umpireRegistrations.find((r) => r.registrationUuid === regUuid || r.uuid === regUuid);
                        if (hit) return hit;
                      }
                      if (regId) {
                        const hit = umpireRegistrations.find((r) => (r as any).id === regId || (r as any).registrationId === regId);
                        if (hit) return hit;
                      }
                      if (rawName) {
                        const target = cleanTeamName(rawName, '').toLowerCase();
                        const hit = umpireRegistrations.find(
                          (r) =>
                            (!match.tournamentId || r.tournamentId === match.tournamentId) &&
                            cleanTeamName(r.teamName, '').toLowerCase() === target
                        );
                        if (hit) return hit;
                      }
                      return undefined;
                    };

                    const resolvePhoto = (p: RegistrationPlayer | { playerName: string; phoneNumber?: string }) => {
                      const anyP = p as any;
                      const direct = anyP.photo || anyP.photoUrl || anyP.avatar || anyP.profilePic || anyP.userPhoto;
                      if (direct) {
                        return direct.startsWith('http') || direct.startsWith('data:') || direct.startsWith('/')
                          ? direct
                          : UserService.getPhotoUrl(direct);
                      }
                      if (p.phoneNumber && umpirePlayerPhotos[p.phoneNumber]) {
                        return umpirePlayerPhotos[p.phoneNumber];
                      }
                      return `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(p.playerName || 'Player')}&backgroundColor=0ea5e9,10b981,8b5cf6,f59e0b`;
                    };

                    const regA = findReg('A');
                    const regB = findReg('B');
                    const teamAPlayers: Array<{ playerName: string; phoneNumber?: string; photo?: string }> =
                      regA?.players && regA.players.length > 0
                        ? regA.players.map((p) => ({
                          playerName: cleanTeamName(p.playerName, 'Player'),
                          phoneNumber: p.phoneNumber,
                          photo: resolvePhoto(p),
                        }))
                        : cleanTeamName(match.teamAName, 'Team A')
                          .split(/\s*&\s*/)
                          .map((name) => ({ playerName: name, photo: resolvePhoto({ playerName: name }) }));

                    const teamBPlayers: Array<{ playerName: string; phoneNumber?: string; photo?: string }> =
                      regB?.players && regB.players.length > 0
                        ? regB.players.map((p) => ({
                          playerName: cleanTeamName(p.playerName, 'Player'),
                          phoneNumber: p.phoneNumber,
                          photo: resolvePhoto(p),
                        }))
                        : cleanTeamName(match.teamBName, 'Team B')
                          .split(/\s*&\s*/)
                          .map((name) => ({ playerName: name, photo: resolvePhoto({ playerName: name }) }));

                    return (
                      <div
                        key={match.id || match.uuid}
                        className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] md:w-[340px] max-w-[360px]"
                      >
                        <div
                          className="rounded-2xl shadow-xs border h-full flex flex-col justify-between p-4 space-y-3 transition-all"
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          {/* Header: Tournament, Court & Status */}
                          <div className="flex items-start justify-between gap-2.5 pb-2.5 border-b border-border/50">
                            <div className="space-y-1 min-w-0 flex-1">
                              <h3 className="text-[13.5px] font-black text-foreground tracking-tight leading-snug truncate">
                                {match.tournamentName || 'Tournament Match'}
                              </h3>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold text-red-600 dark:text-red-400"
                                  style={{
                                    backgroundColor: 'var(--athlon-surface)',
                                    borderColor: 'var(--athlon-border-subtle)',
                                  }}
                                >
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span className="truncate">
                                    {match.courtName || (match.courtId ? `Court ${match.courtId}` : 'Court TBD')}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-muted-foreground">
                                  <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                                  <span>{formattedTime}</span>
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0 ${isLive
                                  ? 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 animate-pulse'
                                  : isCompleted
                                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                                    : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                }`}
                            >
                              {isLive ? '● LIVE' : isCompleted ? 'Completed' : 'Assigned'}
                            </span>
                          </div>

                          {/* Matchup Container */}
                          <div
                            className="rounded-2xl p-2.5 border space-y-2"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            {/* Team A */}
                            <div
                              className="rounded-xl border px-3 py-2.5 shadow-2xs space-y-2"
                              style={{
                                backgroundColor: 'var(--athlon-card)',
                                borderColor: 'var(--athlon-border)',
                              }}
                            >
                              {teamAPlayers.map((player, pIdx) => (
                                <div key={pIdx} className="flex items-center justify-between gap-2.5">
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className="w-7 h-7 rounded-full overflow-hidden border border-red-500/25 bg-surface shrink-0 shadow-2xs">
                                      <img
                                        src={player.photo}
                                        alt={player.playerName}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <span className="text-[13px] font-bold text-foreground truncate">
                                      {player.playerName}
                                    </span>
                                  </div>
                                  {player.phoneNumber && (
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-muted-foreground shrink-0">
                                      <Phone className="w-3 h-3 text-emerald-600/80 dark:text-emerald-400/80 shrink-0" />
                                      <span>{player.phoneNumber}</span>
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>

                            {/* Centered VS Divider */}
                            <div className="flex items-center gap-2 px-1">
                              <div className="h-px flex-1 bg-border/60" />
                              <span
                                className="px-2.5 py-0.5 rounded-full text-[9.5px] font-black italic uppercase tracking-widest border text-red-600 dark:text-red-400 shadow-2xs shrink-0"
                                style={{
                                  backgroundColor: 'var(--athlon-card)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                VS
                              </span>
                              <div className="h-px flex-1 bg-border/60" />
                            </div>

                            {/* Team B */}
                            <div
                              className="rounded-xl border px-3 py-2.5 shadow-2xs space-y-2"
                              style={{
                                backgroundColor: 'var(--athlon-card)',
                                borderColor: 'var(--athlon-border)',
                              }}
                            >
                              {teamBPlayers.map((player, pIdx) => (
                                <div key={pIdx} className="flex items-center justify-between gap-2.5">
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className="w-7 h-7 rounded-full overflow-hidden border border-emerald-500/25 bg-surface shrink-0 shadow-2xs">
                                      <img
                                        src={player.photo}
                                        alt={player.playerName}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <span className="text-[13px] font-bold text-foreground truncate">
                                      {player.playerName}
                                    </span>
                                  </div>
                                  {player.phoneNumber && (
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-muted-foreground shrink-0">
                                      <Phone className="w-3 h-3 text-emerald-600/80 dark:text-emerald-400/80 shrink-0" />
                                      <span>{player.phoneNumber}</span>
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Action Button */}
                          {isCompleted ? (
                            <button
                              onClick={() => {
                                const isTeamEvent =
                                  match.tournamentType === 'TEAM_EVENT' ||
                                  match.tournamentType === 'TEAM_LEAGUE' ||
                                  match.status === 'WAITING_FOR_LINEUPS';
                                if (isTeamEvent) {
                                  router.push(`/home/team-events/${match.uuid}/score`);
                                } else {
                                  router.push(`/live-score/${match.uuid}`);
                                }
                              }}
                              className="w-full h-10 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 active:scale-[0.98]"
                            >
                              <Trophy className="w-3.5 h-3.5" />
                              <span>Match Results</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                const isTeamEvent =
                                  match.tournamentType === 'TEAM_EVENT' ||
                                  match.tournamentType === 'TEAM_LEAGUE' ||
                                  match.status === 'WAITING_FOR_LINEUPS';
                                if (isTeamEvent) {
                                  router.push(`/home/team-events/${match.uuid}/score`);
                                  return;
                                }

                                const sport = match.sportType || 'Badminton';
                                if (isLive) {
                                  router.push(`/scoring/${match.uuid}?sport=${encodeURIComponent(sport)}`);
                                  return;
                                }
                                const teamAStr = match.teamAName
                                  ? encodeURIComponent(match.teamAName.replace(/\s*&\s*/g, ','))
                                  : '';
                                const teamBStr = match.teamBName
                                  ? encodeURIComponent(match.teamBName.replace(/\s*&\s*/g, ','))
                                  : '';
                                const teamANameStr = match.teamAName ? encodeURIComponent(match.teamAName) : '';
                                const teamBNameStr = match.teamBName ? encodeURIComponent(match.teamBName) : '';
                                const tournamentNameStr = match.tournamentName
                                  ? encodeURIComponent(match.tournamentName)
                                  : '';
                                const courtNameStr = match.courtName
                                  ? encodeURIComponent(match.courtName)
                                  : match.courtId
                                    ? encodeURIComponent(`Court ${match.courtId}`)
                                    : '';

                                router.push(
                                  `/match-setup?matchId=${match.uuid}&sport=${sport}&teamA=${teamAStr}&teamB=${teamBStr}&teamAName=${teamANameStr}&teamBName=${teamBNameStr}&tournamentName=${tournamentNameStr}&courtName=${courtNameStr}&fromUmpire=true`
                                );
                              }}
                              className="w-full h-10 rounded-xl bg-red-500 hover:bg-red-600 text-white font-black text-xs uppercase tracking-wider transition-all shadow-sm shadow-red-500/25 active:scale-[0.98] flex items-center justify-center gap-2"
                            >
                              <Activity className="w-4 h-4 animate-pulse" />
                              <span>{isLive ? 'Resume Scoring' : 'Start Scoring'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
             - ULTRA STYLISH HORIZONTAL SCROLLING RAILS WITH SMOOTH NAV CONTROLS
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen bg-background pb-20 w-full max-w-full overflow-x-hidden">
        {/* ── 1. Consumer Sports Home Hero + Interactive 3D Sports Showcase ── */}
        <section className="relative w-full border-b border-border/70 bg-card/40 overflow-hidden">
          {/* Subtle Ambient Theme Lighting */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <motion.div
              animate={{
                x: [0, 32, -16, 0],
                y: [0, -20, 14, 0],
                scale: [1, 1.1, 0.96, 1],
              }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-28 right-[18%] w-[520px] h-[360px] rounded-full blur-[130px] opacity-35"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            />
            <motion.div
              animate={{
                x: [0, -24, 18, 0],
                y: [0, 18, -14, 0],
                scale: [1, 0.92, 1.06, 1],
              }}
              transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-32 left-[8%] w-[400px] h-[280px] rounded-full blur-[120px] opacity-25"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* ─── LEFT 7 COLS: PERSONALIZED CONSUMER SPORTS HERO ─── */}
            <div className="col-span-7 space-y-6">
              {/* Editorial Consumer Sports Headline */}
              <div className="space-y-3.5">
                <h1 className="text-4xl lg:text-5xl xl:text-[54px] font-black leading-[1.06] tracking-tight uppercase text-foreground">
                  <motion.span
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                    className="block"
                  >
                    Play Today.
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className="relative inline-block text-primary"
                  >
                    Own The Arena.
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.7, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
                      className="block h-[3px] w-full mt-1.5 rounded-full origin-left opacity-70"
                      style={{
                        background: 'linear-gradient(90deg, var(--athlon-primary), transparent)',
                      }}
                    />
                  </motion.span>
                </h1>

                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="text-[15px] lg:text-base text-text-muted leading-relaxed max-w-xl"
                >
                  Book hourly courts and floodlit turfs, train with verified academies, or enter live tournaments near you.
                </motion.p>
              </div>

              {/* Primary CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3.5 pt-0.5"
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
                  href="/home/tournaments"
                  className="group h-12 px-6 rounded-2xl bg-card/90 backdrop-blur-sm border border-border/80 hover:border-primary/50 text-foreground text-sm font-bold inline-flex items-center gap-2 active:scale-[0.98] transition-all shadow-xs hover:bg-card"
                >
                  <Trophy className="w-4 h-4 text-primary transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
                  <span>Browse Tournaments</span>
                </Link>
              </motion.div>

              {/* Slim Consumer Quick-Access Pills (Replaces Dashboard Bento Cards) */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center flex-wrap gap-2 pt-3 border-t border-border/70 max-w-xl"
              >
                {quickActions.map((action) => {
                  const ActionIcon = action.icon;
                  return (
                    <Link
                      key={action.id}
                      href={action.id}
                      className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-card/80 border border-border/75 hover:border-primary/45 text-xs font-semibold text-foreground/85 hover:text-primary transition-all shadow-2xs"
                    >
                      <ActionIcon className="w-3.5 h-3.5 text-primary" />
                      <span>{action.label}</span>
                      <ArrowUpRight className="w-3 h-3 text-text-muted group-hover:text-primary transition-colors" />
                    </Link>
                  );
                })}
              </motion.div>
            </div>

            {/* ─── RIGHT 5 COLS: MODE SWITCHER + 3D SPORTS MODEL SHOWCASE ─── */}
            <div className="col-span-5 space-y-3.5 relative">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.12 }}
                className="w-full"
              >
                <AppModeSwitcher showNotifications={false} />
              </motion.div>

              <Hero3DSportsShowcase />
            </div>
          </div>
        </section>

        {/* ── 2. Desktop Main Content ── */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8 space-y-10">
          {/* Slim Integrated Search & Filter Bar */}
          <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-primary" />
                <h2 className="text-xs font-black uppercase tracking-wider text-text-muted">
                  Explore Sports Ecosystem
                </h2>
              </div>
              {isFilteringActive && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <HomeSearchFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedSport={selectedSport}
              onSelectSport={setSelectedSport}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              availablePlaces={availablePlaces}
              totalResults={totalFilteredMatches}
              onResetFilters={handleResetFilters}
            />
          </div>

          {/* Desktop Empty Results Card */}
          {isFilteringActive && totalFilteredMatches === 0 && (
            <div className="p-12 rounded-3xl border border-dashed border-border bg-card text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-surface border border-border/80 flex items-center justify-center text-text-muted mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-foreground">No matching events, venues, or academies</h3>
                <p className="text-xs text-text-muted max-w-md mx-auto">
                  Try selecting a different sport or clearing your active filters.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-9 px-4 rounded-xl text-xs font-black bg-primary text-primary-foreground hover:brightness-110 transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {/* ── LIVE PLAYER AUCTIONS ── */}
          {filteredLiveAuctionChampionships.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-error/10 border border-error/25 flex items-center justify-center text-error shrink-0">
                    <Gavel className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-foreground tracking-tight">Live Player Auctions</h2>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-error/10 border border-error/25 text-error text-[10.5px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                        {filteredLiveAuctionChampionships.length} Live
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Real-time franchise bidding floors and draft arenas</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollContainer(auctionsScrollRef, 'left')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll auctions left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollContainer(auctionsScrollRef, 'right')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll auctions right"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div
                ref={auctionsScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredLiveAuctionChampionships.map((champ) => (
                  <div key={champ.championshipUuid} className="snap-start shrink-0 w-[370px]">
                    <div className="h-full rounded-2xl border border-error/35 bg-card p-5 shadow-xs hover:border-error/60 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between text-xs pb-3 border-b border-border/60">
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
                          {champ.location || champ.venue || 'Arena'} · Live Franchise Bidding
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
                        className="w-full h-10 bg-error text-white font-black text-xs rounded-xl inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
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

          {/* ── LIVE MATCH BROADCASTS ── */}
          {filteredLiveScores.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-error/10 border border-error/25 flex items-center justify-center text-error shrink-0">
                    <Radio className="w-4.5 h-4.5 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-foreground tracking-tight">Live Broadcast Center</h2>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-error/10 border border-error/25 text-error text-[10.5px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                        {filteredLiveScores.length} Live
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Live digital scoreboards and active court streams</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/home/live-score" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>Live Scoreboard</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(liveScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll live matches left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(liveScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll live matches right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={liveScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredLiveScores.map((score) => {
                  const meta = score.scoreMeta || {};
                  const config = meta.config || {};
                  const teamAPlayers = config.teamA || [];
                  const teamBPlayers = config.teamB || [];
                  const teamAName = config.teamAName || (teamAPlayers.length ? teamAPlayers.join(' & ') : 'Team A');
                  const teamBName = config.teamBName || (teamBPlayers.length ? teamBPlayers.join(' & ') : 'Team B');
                  const gi = meta.currentGameIndex || 0;
                  const games = meta.games || [];
                  const cur = games[gi] || {};
                  const scoreA = cur.scoreA ?? (score.teamAScore || 0);
                  const scoreB = cur.scoreB ?? (score.teamBScore || 0);
                  const isServing = cur.currentServer;

                  return (
                    <div key={score.scoreId} className="snap-start shrink-0 w-[370px]">
                      <Link
                        href={`/live-score/${score.matchUuid}`}
                        className="block h-full rounded-2xl border border-error/35 bg-card p-5 shadow-xs relative overflow-hidden transition-all hover:border-error/60 hover:-translate-y-0.5 group"
                      >
                        <SportCardSkeletonBackground sport={config.sport || config.category || (score as any).sport || 'Badminton'} />
                        <div className="flex items-center justify-between text-xs pb-3 border-b border-border/60 relative z-10">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-error/10 text-error border border-error/25 inline-flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                            Live · Game {gi + 1}
                          </span>
                          <span className="text-xs font-semibold text-text-muted truncate max-w-[160px]">
                            {config.courtName || 'Court Arena'}
                          </span>
                        </div>

                        <div className="p-3.5 my-3 rounded-xl bg-surface border border-border/70 space-y-2.5 relative z-10">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                                  isServing === 'A'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-card border border-border/80 text-text-muted'
                                }`}
                              >
                                A
                              </span>
                              <span className="text-xs font-bold text-foreground truncate">{teamAName}</span>
                            </div>
                            <span className={`text-xl font-black tabular-nums ${Number(scoreA) > Number(scoreB) ? 'text-primary' : 'text-foreground'}`}>
                              {scoreA}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                                  isServing === 'B'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-card border border-border/80 text-text-muted'
                                }`}
                              >
                                B
                              </span>
                              <span className="text-xs font-bold text-foreground truncate">{teamBName}</span>
                            </div>
                            <span className={`text-xl font-black tabular-nums ${Number(scoreB) > Number(scoreA) ? 'text-primary' : 'text-foreground'}`}>
                              {scoreB}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1 text-text-muted relative z-10">
                          <span className="truncate max-w-[200px]">{config.tournamentName || 'Tournament Match'}</span>
                          <span className="text-primary font-bold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            Enter Arena <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── ACTION REQUIRED: PENDING LINEUPS ── */}
          {pendingLineups.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-warning/10 border border-warning/25 flex items-center justify-center text-warning shrink-0">
                    <AlertCircle className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-foreground tracking-tight">Pending Captain Lineups</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-warning/10 border border-warning/25 text-warning tabular-nums">
                        {pendingLineups.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Submit your order of play before match start</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollContainer(lineupsScrollRef, 'left')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll lineups left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollContainer(lineupsScrollRef, 'right')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll lineups right"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div
                ref={lineupsScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {pendingLineups.map((match) => (
                  <div key={match.id} className="snap-start shrink-0 w-[360px]">
                    <div className="p-5 rounded-2xl border border-warning/35 bg-card space-y-3.5 h-full flex flex-col justify-between shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-warning/15 text-warning border border-warning/25">
                          Pending Lineup
                        </span>
                        <span className="text-xs text-text-muted font-semibold">Team Tie</span>
                      </div>

                      <div>
                        <h3 className="text-sm font-black text-foreground">
                          {match.teamAName && match.teamBName ? `${match.teamAName} vs ${match.teamBName}` : `Team Event #${match.id}`}
                        </h3>
                        <div className="text-xs text-text-muted flex items-center gap-1.5 mt-1">
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          <span>{match.scheduledTime ? new Date(match.scheduledTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Time TBA'}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => router.push(`/home/team-events/${match.uuid}/lineup`)}
                        className="w-full h-10 px-4 rounded-xl bg-primary text-primary-foreground font-black text-xs flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Submit Order of Play</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── FEATURED TEAM CHAMPIONSHIPS ── */}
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
                      <h2 className="text-lg font-black text-foreground tracking-tight">Team Championships</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredChampionships.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Franchise leagues, live auctions, and team draft competitions</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/tournaments" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>View All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(champsScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll championships left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(champsScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll championships right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={champsScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredChampionships.map((c) => (
                  <div key={c.championshipId || c.championshipUuid} className="snap-start shrink-0 w-[360px]">
                    <PublicTeamChampionshipCard championship={c} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── OPEN TOURNAMENTS ── */}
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
                      <h2 className="text-lg font-black text-foreground tracking-tight">Open Tournaments</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredTournaments.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Knockout, round-robin &amp; league draws open for registration</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/home/tournaments" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>View All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(tournsScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll tournaments left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(tournsScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll tournaments right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={tournsScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredTournaments.map((t) => (
                  <div key={t.tournamentId || t.tournamentUuid} className="snap-start shrink-0 w-[360px]">
                    <PublicTournamentCard tournament={t} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── TOURNAMENT ANNOUNCEMENTS & FLYERS ── */}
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
                      <h2 className="text-lg font-black text-foreground tracking-tight">Tournament Flyers &amp; Announcements</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredAnnouncements.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Organizer announcements, community flyers &amp; open entries</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/tournaments" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>View All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(announcementsScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll announcements left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(announcementsScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll announcements right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={announcementsScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredAnnouncements.map((a) => (
                  <div key={a.uuid || a.id} className="snap-start shrink-0 w-[360px]">
                    <PublicAnnouncementCard announcement={a} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── WEEKLY COMMUNITY SESSIONS ── */}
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
                      <h2 className="text-lg font-black text-foreground tracking-tight">Community Play Sessions</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredSessions.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Casual games, open rosters &amp; weekly club runs</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollContainer(sessionsScrollRef, 'left')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll sessions left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollContainer(sessionsScrollRef, 'right')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll sessions right"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div
                ref={sessionsScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredSessions.map((session) => (
                  <div key={session.sessionUuid} className="snap-start shrink-0 w-[350px]">
                    <CommunitySessionCard
                      session={session}
                      isLoggedIn={true}
                      onRsvp={handleSessionRsvp}
                      communityName={session.communityName || myCommunities.find((c) => c.communityUuid === session.communityUuid)?.name}
                      className="w-full h-full shadow-xs"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── FEATURED SPORTS VENUES & TURFS ── */}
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
                      <h2 className="text-lg font-black text-foreground tracking-tight">Venues &amp; Turfs</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredVenues.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Instant hourly court bookings, floodlit turfs &amp; arenas</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/home/venues" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>Explore All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(venuesScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll venues left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(venuesScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll venues right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={venuesScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredVenues.map((venue: any) => (
                  <div key={venue.venueUuid || venue.venueId || venue.id} className="snap-start shrink-0 w-[360px]">
                    <VenueMarketplaceCard venue={venue} className="h-full shadow-xs" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── FEATURED SPORTS ACADEMIES ── */}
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
                      <h2 className="text-lg font-black text-foreground tracking-tight">Academies &amp; Training Centers</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredAcademies.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Certified coaching batches and structured training programs</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/academies" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>Explore All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(academiesScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll academies left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(academiesScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll academies right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={academiesScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredAcademies.map((acad: any) => (
                  <div key={acad.uuid || acad.id} className="snap-start shrink-0 w-[360px]">
                    <AcademyMarketplaceCard academy={acad} className="h-full shadow-xs" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── PROFESSIONAL COACHES & MENTORS ── */}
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
                    <Award className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-foreground tracking-tight">Coaches &amp; Mentors</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredCoaches.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Personal training, drills, and private sparring sessions</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/coaches" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>Explore All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(coachesScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll coaches left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(coachesScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll coaches right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={coachesScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredCoaches.map((coach: any) => (
                  <div key={coach.uuid || coach.id} className="snap-start shrink-0 w-[360px]">
                    <CoachMarketplaceCard coach={coach} className="h-full shadow-xs" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── MATCHES & UMPIRING ── */}
          {(userMatches.length > 0 || umpireMatches.length > 0) && (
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
                    <Activity className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-foreground tracking-tight">Matches &amp; Umpiring</h2>
                    <p className="text-xs text-text-muted">Your active matches, tie fixtures, and umpire assignments</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/home/matches" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>Full Calendar</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(schedScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll matches left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(schedScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll matches right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={schedScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {/* Umpire Matches */}
                {umpireMatches.map((match) => (
                  <div key={match.id || match.uuid} className="snap-start shrink-0 w-[360px]">
                    <div className="p-5 rounded-2xl border border-error/35 bg-card space-y-3.5 h-full flex flex-col justify-between shadow-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-error/10 text-error border border-error/25">
                          Umpiring Assignment
                        </span>
                        <span className="font-mono text-[11px] text-text-muted">{match.courtName || 'Court TBD'}</span>
                      </div>

                      <div className="text-sm font-black text-foreground">
                        {match.teamAName || 'Team A'} vs {match.teamBName || 'Team B'}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const sport = match.sportType || 'Badminton';
                          const teamAStr = match.teamAName ? encodeURIComponent(match.teamAName.replace(/\s*(?:\/|&|\+|,|\band\b)\s*/g, ',')) : '';
                          const teamBStr = match.teamBName ? encodeURIComponent(match.teamBName.replace(/\s*(?:\/|&|\+|,|\band\b)\s*/g, ',')) : '';
                          router.push(`/match-setup?matchId=${match.uuid}&sport=${sport}&teamA=${teamAStr}&teamB=${teamBStr}&fromUmpire=true`);
                        }}
                        className="w-full h-10 rounded-xl bg-error text-white font-black text-xs flex items-center justify-center gap-1.5 hover:brightness-110 transition-all cursor-pointer"
                      >
                        <Activity className="w-3.5 h-3.5 animate-pulse" />
                        <span>Start / Resume Digital Score</span>
                      </button>
                    </div>
                  </div>
                ))}

                {/* Player Matches */}
                {userMatches.map((match) => (
                  <div key={match.id} className="snap-start shrink-0 w-[360px]">
                    <div className="p-5 rounded-2xl border border-border/80 bg-card space-y-3.5 h-full flex flex-col justify-between shadow-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-primary truncate max-w-[200px]">{match.tournament}</span>
                        <span className="font-mono text-[11px] text-text-muted">{match.court}</span>
                      </div>

                      <div className="text-sm font-black text-foreground">
                        {match.teamAName} vs {match.teamBName}
                      </div>

                      <div className="flex items-center justify-between text-xs text-text-muted pt-2 border-t border-border/60">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-primary" />
                          <span>{match.date}</span>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded-md font-bold text-[10px]"
                          style={{
                            backgroundColor: 'var(--athlon-primary-soft)',
                            color: 'var(--athlon-primary)',
                          }}
                        >
                          {match.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── RECENT RESULTS ── */}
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
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-foreground tracking-tight">Recent Match Results</h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                        {filteredFinishedScores.length}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">Official scorecards and completed fixture results</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/home/live-score" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    <span>All Results</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollContainer(resultsScrollRef, 'left')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll results left"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollContainer(resultsScrollRef, 'right')}
                      className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                      aria-label="Scroll results right"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={resultsScrollRef}
                className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
              >
                {filteredFinishedScores.map((score) => {
                  const meta = score.scoreMeta || {};
                  const config = meta.config || {};
                  const teamAPlayers = config.teamA || [];
                  const teamBPlayers = config.teamB || [];
                  const teamAName = config.teamAName || (teamAPlayers.length ? teamAPlayers.join(' & ') : 'Team A');
                  const teamBName = config.teamBName || (teamBPlayers.length ? teamBPlayers.join(' & ') : 'Team B');
                  const games = meta.games || [];
                  const setsWonA = games.filter((g: any) => g.winner === 'A').length;
                  const setsWonB = games.filter((g: any) => g.winner === 'B').length;

                  return (
                    <div key={score.scoreId} className="snap-start shrink-0 w-[360px]">
                      <Link
                        href={`/live-score/${score.matchUuid}`}
                        className="block h-full p-5 rounded-2xl border border-border/80 bg-card space-y-3.5 hover:border-primary/50 hover:-translate-y-0.5 transition-all shadow-xs group relative overflow-hidden"
                      >
                        <SportCardSkeletonBackground sport={config.sport || config.category || (score as any).sport || 'Badminton'} />
                        <div className="flex items-center justify-between text-xs relative z-10">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase"
                            style={{
                              backgroundColor: 'var(--athlon-primary-soft)',
                              color: 'var(--athlon-primary)',
                            }}
                          >
                            Finished
                          </span>
                          <span className="text-[11px] text-text-muted truncate max-w-[180px]">{config.tournamentName || 'Tournament'}</span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-2 relative z-10">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-foreground truncate">{teamAName}</span>
                            <span className="font-black tabular-nums text-sm text-primary">{setsWonA}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                            <span className="text-xs font-bold text-foreground truncate">{teamBName}</span>
                            <span className="font-black tabular-nums text-sm text-primary">{setsWonB}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-text-muted pt-1 relative z-10">
                          <span>Scorecard</span>
                          <span className="text-primary font-bold inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                            View <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </main>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `,
        }}
      />
    </div>
  );
}
