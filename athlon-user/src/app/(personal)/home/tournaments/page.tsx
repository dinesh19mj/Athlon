'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Search,
  MapPin,
  Calendar,
  Users,
  DollarSign,
  Trophy,
  ChevronRight,
  ChevronLeft,
  ActivityIcon,
  Shield,
  Filter,
  Sparkles,
  Radio,
  Clock,
  CheckCircle2,
  Zap,
  Tv,
  X,
  ArrowRight,
  LayoutGrid,
  List,
  Columns3,
  GalleryHorizontal,
  Megaphone,
  Plus,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import { TournamentService, Tournament } from '@/lib/api/tournaments';
import { TeamChampionshipService, TeamChampionship } from '@/lib/api/teamChampionship';
import { TournamentAnnouncementService, TournamentAnnouncement } from '@/lib/api/tournamentAnnouncement';
import { OrganizationService } from '@/lib/api/organization';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { PublicTournamentCard } from '@/components/tournaments/PublicTournamentCard';
import { PublicTeamChampionshipCard } from '@/components/tournaments/PublicTeamChampionshipCard';
import { PublicAnnouncementCard } from '@/components/tournaments/PublicAnnouncementCard';

export default function TournamentsPage() {
  const { userUuid } = useAuthStore();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [selectedSport, setSelectedSport] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'carousel'>('grid');
  const [desktopViewMode, setDesktopViewMode] = useState<'scroll' | 'grid'>('scroll');
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [academyTournaments, setAcademyTournaments] = useState<Tournament[]>([]);
  const [championships, setChampionships] = useState<TeamChampionship[]>([]);
  const [announcements, setAnnouncements] = useState<TournamentAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const champsScrollRef = useRef<HTMLDivElement>(null);
  const tournsScrollRef = useRef<HTMLDivElement>(null);
  const announcementsScrollRef = useRef<HTMLDivElement>(null);

  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const fetchTournaments = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const [res, champRes, annRes, userOrgsRes] = await Promise.allSettled([
        TournamentService.getAll(),
        TeamChampionshipService.getAllPublic(),
        TournamentAnnouncementService.getAll(),
        userUuid ? OrganizationService.getByUserUuid(userUuid) : Promise.resolve(null as any),
      ]);
      if (res.status === 'fulfilled' && res.value?.data) {
        const activePublic = (res.value.data || []).filter((t: Tournament) => t.visibility === 'PUBLIC');
        setTournaments(activePublic);
      }
      if (champRes.status === 'fulfilled' && champRes.value) {
        const val = champRes.value as any;
        const list = Array.isArray(val) ? val : Array.isArray(val?.data) ? val.data : [];
        setChampionships(list);
      }
      if (annRes.status === 'fulfilled' && annRes.value?.data) {
        const list = Array.isArray(annRes.value.data) ? annRes.value.data : [];
        setAnnouncements(list);
      }
      if (userOrgsRes.status === 'fulfilled' && userOrgsRes.value) {
        const orgVal = userOrgsRes.value as any;
        const orgList = Array.isArray(orgVal) ? orgVal : Array.isArray(orgVal?.data) ? orgVal.data : [];
        const internalOrgs = orgList.filter(
          (o: any) => o.type === 'ACADEMY' || o.type === 'CLUB' || !o.type
        );
        if (internalOrgs.length > 0) {
          const orgTournsResults = await Promise.allSettled(
            internalOrgs.map((o: any) => TournamentService.getByOrg(o.uuid || o.organizationUuid))
          );
          const internalTourns: Tournament[] = [];
          orgTournsResults.forEach((r) => {
            if (r.status === 'fulfilled' && r.value?.data) {
              const list = r.value.data as Tournament[];
              list.forEach((t) => {
                if (t.visibility === 'PRIVATE' && !internalTourns.some((it) => it.tournamentUuid === t.tournamentUuid)) {
                  internalTourns.push(t);
                }
              });
            }
          });
          setAcademyTournaments(internalTourns);
        }
      }
    } catch (err) {
      console.error('Failed to load tournaments and championships', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [userUuid]);

  useEffect(() => {
    fetchTournaments();
  }, [fetchTournaments]);

  const tabs = [
    { id: 'all', label: 'All Events', count: tournaments.length + championships.length + academyTournaments.length + announcements.length },
    ...(academyTournaments.length > 0 ? [{ id: 'academy', label: 'Club & Academy', count: academyTournaments.length }] : []),
    { id: 'announcements', label: 'Community Flyers', count: announcements.length },
    { id: 'championships', label: 'Team Championships', count: championships.length },
    { id: 'tournaments', label: 'Tournaments', count: tournaments.length },
    { id: 'live', label: 'Live Now' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'completed', label: 'Completed' },
  ];

  const mobileTabs = [
    { id: 'all', label: 'All' },
    { id: 'announcements', label: 'Flyers' },
    ...(academyTournaments.length > 0 ? [{ id: 'academy', label: 'My Club' }] : []),
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'championships', label: 'Championships' },
    { id: 'live', label: 'Live' },
    { id: 'completed', label: 'Completed' },
  ];

  const sports = ['ALL', 'Badminton', 'Pickleball', 'Tennis', 'Table Tennis', 'Squash'];
  const sportsList = ['all', 'Badminton', 'Cricket', 'Football', 'Volleyball'];

  const combinedTournaments = activeTab === 'academy' ? academyTournaments : [...tournaments, ...academyTournaments];

  // Mobile filtered tournaments
  const mobileFilteredTournaments = combinedTournaments.filter((t) => {
    const now = new Date().getTime();
    const start = new Date(t.startDate).getTime();
    const end = new Date(t.endDate).getTime();

    let matchesTab = true;
    if (activeTab === 'live') {
      matchesTab = t.status === 'LIVE' || (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
    } else if (activeTab === 'upcoming') {
      matchesTab = t.status === 'UPCOMING' || isNaN(start) || now < start;
    } else if (activeTab === 'completed') {
      matchesTab = t.status === 'COMPLETED' || (!isNaN(end) && now > end);
    } else if (activeTab === 'championships' || activeTab === 'announcements') {
      return false;
    }

    if (!matchesTab) return false;

    if (selectedSport !== 'all' && selectedSport !== 'ALL' && t.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
      return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.location?.toLowerCase().includes(q) ||
      t.sport?.toLowerCase().includes(q)
    );
  });

  // Mobile filtered championships
  const mobileFilteredChampionships = championships.filter((c) => {
    const now = new Date().getTime();
    const start = c.startDate ? new Date(c.startDate).getTime() : NaN;
    const end = c.endDate ? new Date(c.endDate).getTime() : NaN;

    let matchesTab = true;
    if (activeTab === 'live') {
      matchesTab =
        c.stage === 'LEAGUE_STAGE' ||
        c.stage === 'KNOCKOUT_STAGE' ||
        (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
    } else if (activeTab === 'upcoming') {
      matchesTab =
        c.stage === 'REGISTRATION_OPEN' ||
        c.stage === 'AUCTION_STAGE' ||
        isNaN(start) ||
        now < start;
    } else if (activeTab === 'completed') {
      matchesTab = c.stage === 'COMPLETED' || (!isNaN(end) && now > end);
    } else if (activeTab === 'tournaments' || activeTab === 'announcements') {
      return false;
    }

    if (!matchesTab) return false;

    if (selectedSport !== 'all' && selectedSport !== 'ALL' && c.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
      return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.location?.toLowerCase().includes(q) ||
      c.sport?.toLowerCase().includes(q)
    );
  });

  // Mobile filtered announcements
  const mobileFilteredAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      if (activeTab !== 'all' && activeTab !== 'announcements') return false;
      if (selectedSport !== 'all' && selectedSport !== 'ALL' && a.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.city?.toLowerCase().includes(q) ||
        a.venueName?.toLowerCase().includes(q) ||
        a.sport?.toLowerCase().includes(q)
      );
    });
  }, [announcements, activeTab, selectedSport, searchQuery]);

  // Desktop filtered announcements
  const desktopAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      if (activeTab !== 'all' && activeTab !== 'announcements') return false;
      if (selectedSport !== 'ALL' && selectedSport !== 'all' && a.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.city?.toLowerCase().includes(q) ||
        a.venueName?.toLowerCase().includes(q) ||
        a.sport?.toLowerCase().includes(q)
      );
    });
  }, [announcements, activeTab, selectedSport, searchQuery]);

  const mobileTotalVisible =
    (activeTab === 'championships' || activeTab === 'announcements' ? 0 : mobileFilteredTournaments.length) +
    (activeTab === 'tournaments' || activeTab === 'announcements' ? 0 : mobileFilteredChampionships.length) +
    mobileFilteredAnnouncements.length;

  const liveCount =
    tournaments.filter((t) => t.status === 'LIVE').length +
    championships.filter((c) => c.stage === 'LEAGUE_STAGE' || c.stage === 'KNOCKOUT_STAGE').length;

  const upcomingCount =
    tournaments.filter((t) => t.status === 'UPCOMING').length +
    championships.filter((c) => c.stage === 'REGISTRATION_OPEN' || c.stage === 'AUCTION_STAGE').length;

  const totalChampionships = championships.length;
  const totalTournaments = tournaments.length;
  const totalAnnouncements = announcements.length;
  const totalCount = totalTournaments + totalChampionships + totalAnnouncements;

  // Desktop Filter Tournaments
  const filteredTournaments = combinedTournaments.filter((t) => {
    const now = new Date().getTime();
    const start = new Date(t.startDate).getTime();
    const end = new Date(t.endDate).getTime();

    let matchesTab = true;
    if (activeTab === 'championships' || activeTab === 'announcements') {
      return false;
    } else if (activeTab === 'academy') {
      matchesTab = t.visibility === 'PRIVATE';
    } else if (activeTab === 'tournaments' || activeTab === 'all') {
      matchesTab = true;
    } else if (activeTab === 'live') {
      matchesTab = t.status === 'LIVE' || (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
    } else if (activeTab === 'completed') {
      matchesTab = t.status === 'COMPLETED' || (!isNaN(end) && now > end);
    } else if (activeTab === 'upcoming') {
      matchesTab = t.status === 'UPCOMING' || isNaN(start) || now < start;
    }

    if (!matchesTab) return false;

    if (selectedSport !== 'ALL' && selectedSport !== 'all' && t.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
      return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.location?.toLowerCase().includes(q) ||
      t.sport?.toLowerCase().includes(q)
    );
  });

  // Desktop Filter Championships
  const filteredChampionships = championships.filter((c) => {
    const now = new Date().getTime();
    const start = c.startDate ? new Date(c.startDate).getTime() : NaN;
    const end = c.endDate ? new Date(c.endDate).getTime() : NaN;

    let matchesTab = true;
    if (activeTab === 'tournaments' || activeTab === 'academy' || activeTab === 'announcements') {
      return false;
    } else if (activeTab === 'championships' || activeTab === 'all') {
      matchesTab = true;
    } else if (activeTab === 'live') {
      matchesTab =
        c.stage === 'LEAGUE_STAGE' ||
        c.stage === 'KNOCKOUT_STAGE' ||
        (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
    } else if (activeTab === 'completed') {
      matchesTab = c.stage === 'COMPLETED' || (!isNaN(end) && now > end);
    } else if (activeTab === 'upcoming') {
      matchesTab =
        c.stage === 'REGISTRATION_OPEN' ||
        c.stage === 'AUCTION_STAGE' ||
        isNaN(start) ||
        now < start;
    }

    if (!matchesTab) return false;

    if (selectedSport !== 'ALL' && selectedSport !== 'all' && c.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
      return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.location?.toLowerCase().includes(q) ||
      c.sport?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen w-full bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - REDESIGNED STYLISH & COMPACT EXPERIENCE
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-28 min-h-screen">
        {/* Compact Sticky Top Navbar */}
        <header className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 bg-background/90 backdrop-blur-md border-b border-foreground/5 safe-header">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/home"
              className="w-8 h-8 rounded-xl flex items-center justify-center border text-foreground/80 hover:text-foreground transition-all hover:scale-105 active:scale-95 shrink-0"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
              aria-label="Back to Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-xs font-black uppercase tracking-wider text-foreground truncate">
                Tournaments
              </h1>
              <p className="text-[10px] text-foreground/50 font-bold truncate">
                {mobileTotalVisible} active events
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {liveCount > 0 && (
              <Link
                href="/home/live-score"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-black bg-red-500/15 border border-red-500/30 text-red-400 animate-pulse"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <span>{liveCount} Live</span>
              </Link>
            )}
          </div>
        </header>

        <main className="w-full max-w-lg mx-auto px-3.5 flex flex-col gap-3.5 pt-3">
          {/* Search Bar */}
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border text-xs font-medium outline-none focus:border-primary transition-all text-foreground placeholder:text-foreground/40"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sport Filter Pills (Smooth Horizontal Scroll) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scroll-px-3 hide-scrollbar -mx-3.5 px-3.5">
            {sportsList.map((sport) => {
              const isSelected = selectedSport.toLowerCase() === sport.toLowerCase();
              const sportIcon =
                sport === 'all'
                  ? '⚡'
                  : sport === 'Badminton'
                    ? '🏸'
                    : sport === 'Cricket'
                      ? '🏏'
                      : sport === 'Football'
                        ? '⚽'
                        : sport === 'Volleyball'
                          ? '🏐'
                          : '🏆';

              return (
                <button
                  key={sport}
                  onClick={() => setSelectedSport(sport)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 transition-all cursor-pointer border ${isSelected
                    ? 'bg-primary text-black border-primary shadow-sm shadow-primary/20 scale-[1.02]'
                    : 'border-transparent text-foreground/70 hover:text-foreground hover:bg-white/5'
                    }`}
                  style={{
                    backgroundColor: isSelected ? undefined : 'var(--athlon-surface)',
                    borderColor: isSelected ? undefined : 'var(--athlon-border)',
                  }}
                >
                  <span className="text-xs">{sportIcon}</span>
                  <span className="capitalize">{sport === 'all' ? 'All' : sport}</span>
                </button>
              );
            })}
          </div>

          {/* Segmented Status Tabs */}
          <div
            className="flex items-center p-1 rounded-xl border relative gap-1 overflow-x-auto hide-scrollbar"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {mobileTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              let tabCount = 0;
              if (tab.id === 'all') tabCount = totalCount;
              else if (tab.id === 'upcoming') tabCount = upcomingCount;
              else if (tab.id === 'championships') tabCount = totalChampionships;
              else if (tab.id === 'live') tabCount = liveCount;
              else if (tab.id === 'completed') {
                tabCount =
                  tournaments.filter((t) => t.status === 'COMPLETED').length +
                  championships.filter((c) => c.stage === 'COMPLETED').length;
              }

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-1.5 px-2 text-[10.5px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1 shrink-0 ${isActive
                    ? 'bg-primary text-black shadow-sm font-black'
                    : 'text-foreground/60 hover:text-foreground'
                    }`}
                >
                  <span>{tab.label}</span>
                  {tabCount > 0 && (
                    <span
                      className={`text-[9px] font-mono font-bold px-1 rounded-full ${isActive ? 'bg-black/20 text-black' : 'bg-foreground/10 text-foreground/60'
                        }`}
                    >
                      {tabCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle Header */}
          <div className="flex items-center justify-between px-0.5 pt-0.5">
            <div className="text-[10.5px] font-bold text-foreground/60">
              Showing <span className="text-foreground font-black font-mono">{mobileTotalVisible}</span> {mobileTotalVisible === 1 ? 'competition' : 'competitions'}
            </div>

            {/* View Mode Switcher: Grid, List, Scroll */}
            <div
              className="flex items-center p-0.5 rounded-xl border"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <button
                onClick={() => setViewMode('grid')}
                title="Grid View"
                aria-label="Grid View"
                className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${viewMode === 'grid'
                  ? 'bg-primary text-black font-black shadow-sm'
                  : 'text-foreground/50 hover:text-foreground'
                  }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-bold hidden sm:inline">Grid</span>
              </button>

              <button
                onClick={() => setViewMode('list')}
                title="List View"
                aria-label="List View"
                className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${viewMode === 'list'
                  ? 'bg-primary text-black font-black shadow-sm'
                  : 'text-foreground/50 hover:text-foreground'
                  }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-bold hidden sm:inline">List</span>
              </button>

              <button
                onClick={() => setViewMode('carousel')}
                title="Horizontal Scroll View"
                aria-label="Horizontal Scroll View"
                className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${viewMode === 'carousel'
                  ? 'bg-primary text-black font-black shadow-sm'
                  : 'text-foreground/50 hover:text-foreground'
                  }`}
              >
                <GalleryHorizontal className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-bold hidden sm:inline">Scroll</span>
              </button>
            </div>
          </div>

          {/* Cards / List / Carousel Content Section */}
          <div className="flex flex-col gap-3.5 pt-0.5">
            {loading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="w-full h-36 rounded-2xl animate-pulse border"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  />
                ))}
              </div>
            ) : mobileTotalVisible === 0 ? (
              <div
                className="py-12 px-4 text-center rounded-2xl border flex flex-col items-center justify-center space-y-3"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="w-12 h-12 rounded-2xl bg-foreground/5 border border-foreground/10 flex items-center justify-center text-foreground/40">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
                    No Tournaments Found
                  </h3>
                  <p className="text-[11px] text-foreground/50 mt-1 max-w-xs mx-auto">
                    {searchQuery || selectedSport !== 'all'
                      ? 'No events match your current search and sport filters.'
                      : 'There are no active tournaments in this category yet.'}
                  </p>
                </div>

                {(searchQuery || selectedSport !== 'all' || activeTab !== 'all') && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedSport('all');
                      setActiveTab('all');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/25 text-primary text-[11px] font-bold hover:bg-primary/20 transition-all"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : viewMode === 'grid' ? (
              /* ── 1. GRID VIEW (Rich Stacked Bento Cards) ── */
              <>
                {/* Community Announcements / Flyers */}
                {mobileFilteredAnnouncements.length > 0 && (
                  <div className="space-y-3">
                    {activeTab === 'all' && (
                      <div className="flex items-center justify-between px-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-500">
                          <Megaphone className="w-3.5 h-3.5" />
                          <span>Community Flyers ({mobileFilteredAnnouncements.length})</span>
                        </div>
                        <Link href="/tournaments/announce" className="text-[10px] font-bold text-primary flex items-center gap-1">
                          <Plus className="w-3 h-3" /> Post Flyer
                        </Link>
                      </div>
                    )}
                    {mobileFilteredAnnouncements.map((announcement) => (
                      <PublicAnnouncementCard
                        key={announcement.uuid}
                        announcement={announcement}
                      />
                    ))}
                  </div>
                )}

                {/* Team Championships */}
                {activeTab !== 'announcements' && mobileFilteredChampionships.length > 0 && (
                  <div className="space-y-3">
                    {activeTab === 'all' && (
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary px-0.5">
                        <Shield className="w-3.5 h-3.5" />
                        <span>Team Championships ({mobileFilteredChampionships.length})</span>
                      </div>
                    )}
                    {mobileFilteredChampionships.map((c) => (
                      <PublicTeamChampionshipCard
                        key={c.championshipId || c.championshipUuid}
                        championship={c}
                      />
                    ))}
                  </div>
                )}

                {/* Individual Tournaments */}
                {activeTab !== 'championships' && activeTab !== 'announcements' && mobileFilteredTournaments.length > 0 && (
                  <div className="space-y-3">
                    {activeTab === 'all' && (mobileFilteredChampionships.length > 0 || mobileFilteredAnnouncements.length > 0) && (
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary px-0.5 pt-2">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Tournaments &amp; Knockouts ({mobileFilteredTournaments.length})</span>
                      </div>
                    )}
                    {mobileFilteredTournaments.map((tournament) => (
                      <PublicTournamentCard
                        key={tournament.tournamentId || tournament.tournamentUuid}
                        tournament={tournament}
                        hrefPrefix="/home/tournaments"
                      />
                    ))}
                  </div>
                )}
              </>
            ) : viewMode === 'list' ? (
              /* ── 2. LIST VIEW (Compact High-Density Rows) ── */
              <div className="space-y-2">
                {/* Community Flyers in List View */}
                {mobileFilteredAnnouncements.map((a) => (
                  <Link
                    href={`/tournaments/announcements/${a.uuid}`}
                    key={a.uuid}
                    className="flex items-center justify-between p-3 rounded-2xl border transition-all hover:scale-[1.01] active:scale-[0.99] group shadow-sm"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0 group-hover:scale-105 transition-transform">
                        <Megaphone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-black text-foreground truncate group-hover:text-primary transition-colors">
                            {a.title}
                          </h4>
                          <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[8px] font-black uppercase shrink-0">
                            Flyer
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[9.5px] text-foreground/55 font-medium truncate mt-0.5">
                          <span className="truncate">{a.sport || 'Sports'}</span>
                          <span>•</span>
                          <span className="truncate">{a.city || a.venueName || 'Venue TBA'}</span>
                          {a.organizerName && (
                            <>
                              <span>•</span>
                              <span className="text-foreground/75 font-bold truncate">By {a.organizerName}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="text-[9.5px] font-mono font-black text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                        {a.entryFee ? `₹${a.entryFee}` : 'Free'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                ))}

                {/* Team Championships in List View */}
                {activeTab !== 'announcements' && mobileFilteredChampionships.map((c) => (
                  <Link
                    href={`/home/team-championship/${c.championshipUuid || c.championshipId}`}
                    key={c.championshipId || c.championshipUuid}
                    className="flex items-center justify-between p-3 rounded-2xl border transition-all hover:scale-[1.01] active:scale-[0.99] group shadow-sm"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 group-hover:scale-105 transition-transform">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-black text-foreground truncate group-hover:text-primary transition-colors">
                            {c.name}
                          </h4>
                          <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[8px] font-black uppercase shrink-0">
                            {c.auctionMode?.replace('_', ' ') || 'Auction'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[9.5px] text-foreground/55 font-medium truncate mt-0.5">
                          <span className="truncate">{c.sport || 'Sports'}</span>
                          <span>•</span>
                          <span className="truncate">{c.location || 'Venue TBA'}</span>
                          <span>•</span>
                          <span className="text-foreground/75 font-bold">{c.maxTeams || 6} Teams</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="text-[9.5px] font-mono font-black text-primary bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">
                        {c.teamRegistrationFee ? `₹${c.teamRegistrationFee}` : 'Free'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                ))}

                {/* Individual Tournaments in List View */}
                {activeTab !== 'championships' && activeTab !== 'announcements' &&
                  mobileFilteredTournaments.map((tournament) => {
                    const isFinished = tournament.status === 'COMPLETED' || tournament.status === 'FINISHED';
                    return (
                      <Link
                        href={`/home/tournaments/${tournament.tournamentUuid || tournament.tournamentId}`}
                        key={tournament.tournamentId || tournament.tournamentUuid}
                        className="flex items-center justify-between p-3 rounded-2xl border transition-all hover:scale-[1.01] active:scale-[0.99] group shadow-sm"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <h4 className="text-xs font-black text-foreground truncate group-hover:text-primary transition-colors">
                                {tournament.name}
                              </h4>
                              {tournament.status === 'LIVE' ? (
                                <span className="px-1.5 py-0.2 rounded bg-red-500/15 text-red-400 border border-red-500/30 text-[8px] font-black uppercase shrink-0">
                                  LIVE
                                </span>
                              ) : isFinished ? (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-[8px] font-black uppercase shrink-0">
                                  Done
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-1.5 text-[9.5px] text-foreground/55 font-medium truncate mt-0.5">
                              <span className="truncate">{tournament.sport || 'Badminton'}</span>
                              <span>•</span>
                              <span className="truncate">{tournament.location || 'Venue TBA'}</span>
                              {tournament.category && (
                                <>
                                  <span>•</span>
                                  <span className="truncate">{tournament.category.split(',')[0]}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9.5px] font-mono font-black text-primary bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">
                            {tournament.registrationFees ? `₹${tournament.registrationFees}` : 'Free'}
                          </span>
                          <ChevronRight className="w-4 h-4 text-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </Link>
                    );
                  })}
              </div>
            ) : (
              /* ── 3. HORIZONTAL SCROLL / CAROUSEL VIEW ── */
              <div className="space-y-4">
                {/* Community Flyers Carousel */}
                {mobileFilteredAnnouncements.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-500">
                        <Megaphone className="w-3.5 h-3.5" />
                        <span>Community Flyers ({mobileFilteredAnnouncements.length})</span>
                      </div>
                      <Link href="/tournaments/announce" className="text-[10px] font-bold text-primary flex items-center gap-1">
                        <Plus className="w-3 h-3" /> Post Flyer
                      </Link>
                    </div>

                    <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x scroll-px-3.5 hide-scrollbar -mx-3.5 px-3.5">
                      {mobileFilteredAnnouncements.map((announcement) => (
                        <div
                          key={announcement.uuid}
                          className="snap-start shrink-0 w-[84vw] sm:w-[320px] max-w-[340px]"
                        >
                          <PublicAnnouncementCard announcement={announcement} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Team Championships Carousel */}
                {activeTab !== 'announcements' && mobileFilteredChampionships.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-400">
                        <Shield className="w-3.5 h-3.5" />
                        <span>Team Championships ({mobileFilteredChampionships.length})</span>
                      </div>
                      <span className="text-[9.5px] font-bold text-foreground/40 uppercase tracking-widest flex items-center gap-0.5">

                      </span>
                    </div>

                    <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x scroll-px-3.5 hide-scrollbar -mx-3.5 px-3.5">
                      {mobileFilteredChampionships.map((c) => (
                        <div
                          key={c.championshipId || c.championshipUuid}
                          className="snap-start shrink-0 w-[84vw] sm:w-[320px] max-w-[340px]"
                        >
                          <PublicTeamChampionshipCard championship={c} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Individual Tournaments Carousel */}
                {activeTab !== 'championships' && activeTab !== 'announcements' && mobileFilteredTournaments.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between px-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Tournaments &amp; Knockouts ({mobileFilteredTournaments.length})</span>
                      </div>
                      <span className="text-[9.5px] font-bold text-foreground/40 uppercase tracking-widest flex items-center gap-0.5">

                      </span>
                    </div>

                    <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x scroll-px-3.5 hide-scrollbar -mx-3.5 px-3.5">
                      {mobileFilteredTournaments.map((tournament) => (
                        <div
                          key={tournament.tournamentId || tournament.tournamentUuid}
                          className="snap-start shrink-0 w-[84vw] sm:w-[320px] max-w-[340px]"
                        >
                          <PublicTournamentCard
                            tournament={tournament}
                            hrefPrefix="/home/tournaments"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
             - STYLISH ATHLETE TOURNAMENT CIRCUIT COCKPIT
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen pb-20 bg-background">
        {/* ── 1. Desktop Compact Editorial Header + Search Console (Unified with Venues & Academies) ── */}
        <section className="relative w-full border-b border-border/70 bg-card/40 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div
              className="absolute -top-24 right-1/4 w-[480px] h-[300px] rounded-full blur-[110px] opacity-30"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-12 space-y-6">
            <div className="flex items-end justify-between gap-8">
              <div className="space-y-2.5 max-w-2xl">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Athlete Competition Circuit</span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                  Tournaments &amp; <span className="text-primary">Championships</span>
                </h1>
                <p className="text-sm text-text-muted leading-relaxed">
                  Enter sanctioned knockout draws, franchise team championships, and regional flyers with live digital brackets.
                </p>
              </div>

              {/* 2 Compact Highlight Pills (Matching Venues & Academies) */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-2xl bg-card border border-border/80 flex items-center gap-2.5 shadow-xs">
                  <Zap className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <div className="text-xs font-black text-foreground leading-tight">Live Brackets</div>
                    <div className="text-[10.5px] text-text-muted">Real-time draws</div>
                  </div>
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-card border border-border/80 flex items-center gap-2.5 shadow-xs">
                  <Shield className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <div className="text-xs font-black text-foreground leading-tight">Direct Entry</div>
                    <div className="text-[10.5px] text-text-muted">Instant registration</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Unified Search Console */}
            <div className="p-2 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tournaments, championships, sports, or cities..."
                  className="w-full h-11 pl-10 pr-9 rounded-xl bg-transparent text-sm text-foreground placeholder:text-text-muted focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'live' ? 'all' : 'live')}
                className={`h-11 px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                  activeTab === 'live'
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-surface border-border/80 text-foreground/80 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${activeTab === 'live' ? '' : 'text-primary'}`} />
                <span>Live Now</span>
                {liveCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-primary/15 text-primary">
                    {liveCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-6 space-y-6">
          {/* ── 2. Spacious Category Tabs, Sport Pills & View Switcher ── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              {/* Category Tabs */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 shrink-0 border cursor-pointer ${
                        isActive
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.count !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold leading-none ${
                            isActive
                              ? 'bg-primary-foreground/20 text-primary-foreground'
                              : 'bg-surface text-text-muted'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* View Switcher */}
              <div className="flex items-center p-0.5 rounded-xl bg-card border border-border/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setDesktopViewMode('scroll')}
                  title="Scrolling Cards"
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    desktopViewMode === 'scroll'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDesktopViewMode('grid')}
                  title="Grid View"
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    desktopViewMode === 'grid'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Sport Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {sports.map((sport) => {
                const isSelected = selectedSport.toLowerCase() === sport.toLowerCase();
                return (
                  <button
                    key={sport}
                    type="button"
                    onClick={() => setSelectedSport(sport)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all border shrink-0 cursor-pointer ${
                      isSelected
                        ? 'border-primary/40 text-primary'
                        : 'bg-card border-border/70 text-text-muted hover:text-foreground hover:border-border'
                    }`}
                    style={isSelected ? { backgroundColor: 'var(--athlon-primary-soft)' } : undefined}
                  >
                    {sport === 'all' ? 'All Sports' : sport}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── 3. Main Competitions Content ── */}
          <main className="space-y-10">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-72 rounded-2xl border border-border/70 animate-pulse bg-card"
                  />
                ))}
              </div>
            ) : filteredTournaments.length === 0 && filteredChampionships.length === 0 && desktopAnnouncements.length === 0 ? (
              <div className="text-center py-16 rounded-3xl border border-dashed border-border p-8 space-y-3 max-w-xl mx-auto bg-card shadow-xs">
                <div
                  className="w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  <Trophy className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-foreground">No Events Match Your Filters</h3>
                  <p className="text-xs text-text-muted">
                    Try choosing a different sport, clearing your search, or switching categories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('all');
                    setSelectedSport('all');
                    setSearchQuery('');
                  }}
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 transition-all cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="space-y-10">
                {/* 1. Team Championships Group */}
                {(activeTab === 'all' || activeTab === 'championships' || activeTab === 'live' || activeTab === 'upcoming' || activeTab === 'completed') &&
                  filteredChampionships.length > 0 && (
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
                            <p className="text-xs text-text-muted">
                              Multi-category franchise leagues, live auctions, and player draft events
                            </p>
                          </div>
                        </div>

                        {desktopViewMode === 'scroll' && (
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
                        )}
                      </div>

                      {desktopViewMode === 'scroll' ? (
                        <div
                          ref={champsScrollRef}
                          className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                        >
                          {filteredChampionships.map((c) => (
                            <div key={c.championshipId || c.championshipUuid} className="snap-start shrink-0 w-[360px] lg:w-[380px] flex">
                              <PublicTeamChampionshipCard championship={c} />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {filteredChampionships.map((c) => (
                            <div key={c.championshipId || c.championshipUuid} className="h-full">
                              <PublicTeamChampionshipCard championship={c} />
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                {/* 2. Open Tournaments Group */}
                {(activeTab === 'all' || activeTab === 'tournaments' || activeTab === 'academy' || activeTab === 'live' || activeTab === 'upcoming' || activeTab === 'completed') &&
                  filteredTournaments.length > 0 && (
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
                                {activeTab === 'academy' ? 'Academy Competitions' : 'Open Tournaments'}
                              </h2>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                                {filteredTournaments.length}
                              </span>
                            </div>
                            <p className="text-xs text-text-muted">
                              Knockout draws &amp; league championships open for athlete registration
                            </p>
                          </div>
                        </div>

                        {desktopViewMode === 'scroll' && (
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
                        )}
                      </div>

                      {desktopViewMode === 'scroll' ? (
                        <div
                          ref={tournsScrollRef}
                          className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                        >
                          {filteredTournaments.map((t) => (
                            <div key={t.tournamentId || t.tournamentUuid} className="snap-start shrink-0 w-[360px] lg:w-[380px] flex">
                              <PublicTournamentCard tournament={t} hrefPrefix="/home/tournaments" />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {filteredTournaments.map((t) => (
                            <div key={t.tournamentId || t.tournamentUuid} className="h-full">
                              <PublicTournamentCard tournament={t} hrefPrefix="/home/tournaments" />
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                {/* 3. Community Flyers Group */}
                {(activeTab === 'all' || activeTab === 'announcements') &&
                  desktopAnnouncements.length > 0 && (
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
                                Community Tournament Flyers
                              </h2>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                                {desktopAnnouncements.length}
                              </span>
                            </div>
                            <p className="text-xs text-text-muted">
                              Direct entry and contact announcements from regional organizers
                            </p>
                          </div>
                        </div>

                        {desktopViewMode === 'scroll' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => scrollContainer(announcementsScrollRef, 'left')}
                              className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                              aria-label="Scroll flyers left"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => scrollContainer(announcementsScrollRef, 'right')}
                              className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                              aria-label="Scroll flyers right"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {desktopViewMode === 'scroll' ? (
                        <div
                          ref={announcementsScrollRef}
                          className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                        >
                          {desktopAnnouncements.map((a) => (
                            <div key={a.uuid} className="snap-start shrink-0 w-[360px] lg:w-[380px] flex">
                              <PublicAnnouncementCard announcement={a} />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {desktopAnnouncements.map((a) => (
                            <div key={a.uuid} className="h-full">
                              <PublicAnnouncementCard announcement={a} />
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}
              </div>
            )}
          </main>
        </div>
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
