'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Search,
  MapPin,
  Calendar,
  Users,
  DollarSign,
  Trophy,
  ChevronLeft,
  ChevronRight,
  ActivityIcon,
  Shield,
  Sparkles,
  Layers,
  ArrowRight,
  Filter,
  Flame,
  CheckCircle2,
  Tv,
  Building2,
  Building,
  GraduationCap,
  X,
  Plus,
  Home,
  LayoutGrid,
  List,
  Columns3,
  GalleryHorizontal,
  Clock,
  Megaphone,
} from 'lucide-react';
import Link from 'next/link';
import { FloatingBottomNav } from '@/components/navigation/FloatingBottomNav';
import { TournamentService, Tournament } from '@/lib/api/tournaments';
import { TeamChampionshipService, TeamChampionship } from '@/lib/api/teamChampionship';
import { TournamentAnnouncementService, TournamentAnnouncement } from '@/lib/api/tournamentAnnouncement';
import { PublicTournamentCard } from '@/components/tournaments/PublicTournamentCard';
import { PublicTeamChampionshipCard } from '@/components/tournaments/PublicTeamChampionshipCard';
import { PublicAnnouncementCard } from '@/components/tournaments/PublicAnnouncementCard';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { themeController } from '@/config/theme';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import { AthlonLogo } from '@/components/common/AthlonLogo';

export default function TournamentsPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isUserLoggedIn = mounted && isAuthenticated;
  const [activeTab, setActiveTab] = useState('upcoming');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'carousel'>('grid');
  const [desktopViewMode, setDesktopViewMode] = useState<'scroll' | 'grid'>('scroll');
  const desktopAnnouncementsRef = useRef<HTMLDivElement>(null);
  const desktopChampionshipsRef = useRef<HTMLDivElement>(null);
  const desktopTournamentsRef = useRef<HTMLDivElement>(null);

  const scrollDesktopRail = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (!ref.current) return;
    ref.current.scrollBy({
      left: direction === 'left' ? -400 : 400,
      behavior: 'smooth',
    });
  };
  const [desktopFilter, setDesktopFilter] = useState<'all' | 'announcements' | 'championships' | 'upcoming' | 'live' | 'completed'>('all');
  const [selectedSport, setSelectedSport] = useState<string>('all');
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [championships, setChampionships] = useState<TeamChampionship[]>([]);
  const [announcements, setAnnouncements] = useState<TournamentAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // When user is not logged in, ensure standard default Athlon theme is active
    if (!isAuthenticated) {
      themeController.setTheme('algae');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const fetchTournaments = async () => {
      try {
        const [res, champRes, annRes] = await Promise.allSettled([
          TournamentService.getAll(),
          TeamChampionshipService.getAllPublic(),
          TournamentAnnouncementService.getAll(),
        ]);
        if (res.status === 'fulfilled' && res.value?.data) {
          const activePublic = (res.value.data || []).filter((t: Tournament) => t.visibility === 'PUBLIC');
          setTournaments(activePublic);
        }
        if (champRes.status === 'fulfilled' && champRes.value) {
          const val = champRes.value as any;
          const list = Array.isArray(val) ? val : (Array.isArray(val?.data) ? val.data : []);
          setChampionships(list);
        }
        if (annRes.status === 'fulfilled' && annRes.value?.data) {
          const list = Array.isArray(annRes.value.data) ? annRes.value.data : [];
          setAnnouncements(list);
        }
      } catch (err) {
        console.error('Failed to load tournaments, championships, and announcements', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTournaments();
  }, []);

  const mobileTabs = [
    { id: 'all', label: 'All' },
    { id: 'announcements', label: 'Flyers' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'championships', label: 'Championships' },
    { id: 'live', label: 'Live' },
    { id: 'completed', label: 'Completed' },
  ];

  // Mobile filtered tournaments
  const mobileFilteredTournaments = tournaments.filter((t) => {
    const now = new Date().getTime();
    const start = new Date(t.startDate).getTime();
    const end = new Date(t.endDate).getTime();

    let matchesTab = true;
    if (activeTab === 'live') {
      matchesTab = t.status === 'LIVE' || (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
    } else if (activeTab === 'completed') {
      matchesTab = t.status === 'COMPLETED' || (!isNaN(end) && now > end);
    } else if (activeTab === 'upcoming') {
      matchesTab = t.status === 'UPCOMING' || isNaN(start) || now < start;
    } else if (activeTab === 'championships') {
      matchesTab = false;
    }

    if (!matchesTab) return false;

    if (selectedSport !== 'all' && t.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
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
      matchesTab = c.stage === 'LEAGUE_STAGE' || c.stage === 'KNOCKOUT_STAGE' || (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
    } else if (activeTab === 'completed') {
      matchesTab = c.stage === 'COMPLETED' || (!isNaN(end) && now > end);
    } else if (activeTab === 'upcoming') {
      matchesTab = c.stage === 'REGISTRATION_OPEN' || c.stage === 'AUCTION_STAGE' || isNaN(start) || now < start;
    } else if (activeTab === 'championships' || activeTab === 'all') {
      matchesTab = true;
    }

    if (!matchesTab) return false;

    if (selectedSport !== 'all' && c.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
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
      if (activeTab === 'championships' || activeTab === 'live' || activeTab === 'completed') {
        return false;
      }
      if (selectedSport !== 'all' && a.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.venueName?.toLowerCase().includes(q) ||
        a.city?.toLowerCase().includes(q) ||
        a.sport?.toLowerCase().includes(q) ||
        a.organizerName?.toLowerCase().includes(q)
      );
    });
  }, [announcements, activeTab, selectedSport, searchQuery]);

  const mobileTotalVisible = 
    (activeTab === 'championships' || activeTab === 'announcements' ? 0 : mobileFilteredTournaments.length) + 
    (activeTab === 'announcements' ? 0 : mobileFilteredChampionships.length) +
    mobileFilteredAnnouncements.length;

  // Desktop Metrics
  const totalCount = tournaments.length + championships.length + announcements.length;
  const totalChampionships = championships.length;
  const totalAnnouncements = announcements.length;
  const liveCount =
    tournaments.filter((t) => t.status === 'LIVE').length +
    championships.filter((c) => c.stage === 'LEAGUE_STAGE' || c.stage === 'KNOCKOUT_STAGE').length;
  const upcomingCount = tournaments.length + championships.length - liveCount;

  // Desktop filtered announcements
  const desktopAnnouncements = useMemo(() => {
    if (desktopFilter === 'championships' || desktopFilter === 'live' || desktopFilter === 'completed') {
      return [];
    }
    return announcements.filter((a) => {
      if (selectedSport !== 'all' && a.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.venueName?.toLowerCase().includes(q) ||
        a.city?.toLowerCase().includes(q) ||
        a.sport?.toLowerCase().includes(q) ||
        a.organizerName?.toLowerCase().includes(q)
      );
    });
  }, [announcements, desktopFilter, selectedSport, searchQuery]);

  // Desktop filtered tournaments
  const desktopTournaments = useMemo(() => {
    if (desktopFilter === 'championships') return [];
    return tournaments.filter((t) => {
      const now = new Date().getTime();
      const start = new Date(t.startDate).getTime();
      const end = new Date(t.endDate).getTime();

      let matchesFilter = true;
      if (desktopFilter === 'live') {
        matchesFilter = t.status === 'LIVE' || (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
      } else if (desktopFilter === 'completed') {
        matchesFilter = t.status === 'COMPLETED' || (!isNaN(end) && now > end);
      } else if (desktopFilter === 'upcoming') {
        matchesFilter = t.status === 'UPCOMING' || isNaN(start) || now < start;
      }

      if (!matchesFilter) return false;

      if (selectedSport !== 'all' && t.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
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
  }, [tournaments, desktopFilter, selectedSport, searchQuery]);

  // Desktop filtered championships
  const desktopChampionships = useMemo(() => {
    return championships.filter((c) => {
      const now = new Date().getTime();
      const start = c.startDate ? new Date(c.startDate).getTime() : NaN;
      const end = c.endDate ? new Date(c.endDate).getTime() : NaN;

      let matchesFilter = true;
      if (desktopFilter === 'live') {
        matchesFilter = c.stage === 'LEAGUE_STAGE' || c.stage === 'KNOCKOUT_STAGE' || (!isNaN(start) && !isNaN(end) && now >= start && now <= end);
      } else if (desktopFilter === 'completed') {
        matchesFilter = c.stage === 'COMPLETED' || (!isNaN(end) && now > end);
      } else if (desktopFilter === 'upcoming') {
        matchesFilter = c.stage === 'REGISTRATION_OPEN' || c.stage === 'AUCTION_STAGE' || isNaN(start) || now < start;
      }

      if (!matchesFilter) return false;

      if (selectedSport !== 'all' && c.sport?.toLowerCase() !== selectedSport.toLowerCase()) {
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
  }, [championships, desktopFilter, selectedSport, searchQuery]);

  const sportsList = ['all', 'Badminton', 'Cricket', 'Football', 'Volleyball'];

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
              href="/"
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
              <div className="flex items-center gap-1.5">
                <h1 className="text-xs font-black uppercase tracking-wider text-foreground truncate">
                  Tournaments
                </h1>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25 font-mono shrink-0">
                  {mobileTotalVisible}
                </span>
              </div>
              <p className="text-[10px] text-foreground/50 font-bold truncate">
                Find and compete in sports events
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isUserLoggedIn && (
              <Link
                href="/tournaments/announce"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-black bg-amber-500/15 border border-amber-500/30 text-amber-500 hover:bg-amber-500/25 transition-all shadow-sm"
              >
                <Megaphone className="w-3 h-3" />
                <span>Announce</span>
              </Link>
            )}
            {liveCount > 0 && (
              <Link
                href="/live-score"
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black bg-red-500/15 border border-red-500/30 text-red-400 animate-pulse"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <span>{liveCount} Live</span>
              </Link>
            )}
          </div>
        </header>

        <main className="w-full max-w-lg mx-auto px-3.5 flex flex-col gap-3.5 pt-3">
          {/* Live Arena Ribbon (if live matches exist) */}
          {liveCount > 0 && (
            <Link
              href="/live-score"
              className="flex items-center justify-between p-2.5 rounded-2xl border transition-all hover:scale-[1.01] active:scale-[0.99] shadow-sm group"
              style={{
                background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.12) 0%, rgba(0, 229, 255, 0.08) 100%)',
                borderColor: 'rgba(239, 68, 68, 0.3)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                  <Tv className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping shrink-0" />
                    <span className="text-[11px] font-black text-foreground uppercase tracking-tight truncate">
                      {liveCount} Active Competition{liveCount > 1 ? 's' : ''} in Arena
                    </span>
                  </div>
                  <span className="text-[9.5px] text-foreground/60 font-medium truncate block">
                    Watch real-time live scores and court points
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-primary group-hover:translate-x-0.5 transition-transform shrink-0 ml-1.5" />
            </Link>
          )}

          {/* Search Bar & Clear Action */}
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tournament, venue, or sport..."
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
                aria-label="Clear search"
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
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-primary text-black border-primary shadow-sm shadow-primary/20 scale-[1.02]'
                      : 'border-transparent text-foreground/70 hover:text-foreground hover:bg-white/5'
                  }`}
                  style={{
                    backgroundColor: isSelected ? undefined : 'var(--athlon-surface)',
                    borderColor: isSelected ? undefined : 'var(--athlon-border)',
                  }}
                >
                  <span className="text-xs">{sportIcon}</span>
                  <span className="capitalize">{sport === 'all' ? 'All Sports' : sport}</span>
                </button>
              );
            })}
          </div>

          {/* Segmented Status Tabs (Compact & Count-Aware) */}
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
                  className={`flex-1 py-1.5 px-2 text-[10.5px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1 shrink-0 ${
                    isActive
                      ? 'bg-primary text-black shadow-sm font-black'
                      : 'text-foreground/60 hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tabCount > 0 && (
                    <span
                      className={`text-[9px] font-mono font-bold px-1 rounded-full ${
                        isActive ? 'bg-black/20 text-black' : 'bg-foreground/10 text-foreground/60'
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
                className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${
                  viewMode === 'grid'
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
                className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${
                  viewMode === 'list'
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
                className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${
                  viewMode === 'carousel'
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
                        {isUserLoggedIn && (
                          <Link href="/tournaments/announce" className="text-[10px] font-bold text-primary flex items-center gap-1">
                            <Plus className="w-3 h-3" /> Post Flyer
                          </Link>
                        )}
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
                        <span>Tournaments & Knockouts ({mobileFilteredTournaments.length})</span>
                      </div>
                    )}
                    {mobileFilteredTournaments.map((tournament) => (
                      <PublicTournamentCard
                        key={tournament.tournamentId || tournament.tournamentUuid}
                        tournament={tournament}
                        hrefPrefix="/tournaments"
                      />
                    ))}
                  </div>
                )}
              </>
            ) : viewMode === 'list' ? (
              /* ── 2. LIST VIEW (Compact High-Density Rows) ── */
              <div className="space-y-2">
                {/* Team Championships in List View */}
                {mobileFilteredChampionships.map((c) => (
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
                {activeTab !== 'championships' &&
                  mobileFilteredTournaments.map((tournament) => {
                    const isFinished = tournament.status === 'COMPLETED' || tournament.status === 'FINISHED';
                    return (
                      <Link
                        href={`/tournaments/${tournament.tournamentUuid || tournament.tournamentId}`}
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
                {/* Team Championships Carousel */}
                {mobileFilteredChampionships.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-400">
                        <Shield className="w-3.5 h-3.5" />
                        <span>Team Championships ({mobileFilteredChampionships.length})</span>
                      </div>
                      <span className="text-[9.5px] font-bold text-foreground/40 uppercase tracking-widest flex items-center gap-0.5">
                        Swipe <ArrowRight className="w-2.5 h-2.5" />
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
                {activeTab !== 'championships' && mobileFilteredTournaments.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between px-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Tournaments & Knockouts ({mobileFilteredTournaments.length})</span>
                      </div>
                      <span className="text-[9.5px] font-bold text-foreground/40 uppercase tracking-widest flex items-center gap-0.5">
                        Swipe <ArrowRight className="w-2.5 h-2.5" />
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
                            hrefPrefix="/tournaments"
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

        {/* Mobile Floating Pill Bottom Nav */}
        <FloatingBottomNav
          leftItems={[
            { label: 'Home', href: '/', iconType: 'home', active: false },
            { label: 'Events', href: '/tournaments', iconType: 'tournaments', active: true },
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
      <div className="hidden md:block bg-background">
        {/* Desktop Top Navbar (Unified with Home, Venues & Academies) */}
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
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Home className="w-3.5 h-3.5 text-primary" />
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
                onClick={() => setDesktopFilter('all')}
                className="px-4 py-2 rounded-xl text-[13px] font-bold bg-primary text-primary-foreground transition-all flex items-center gap-2 shadow-xs"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Tournaments</span>
              </Link>

              <Link
                href="/live-score"
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Tv className="w-3.5 h-3.5 text-primary" />
                <span>Live Arena</span>
                {liveCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
                )}
              </Link>
            </nav>

            {/* Right Action CTAs */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/tournaments/announce"
                className="h-10 px-4 rounded-xl bg-card border border-border/80 hover:border-primary/50 text-foreground text-[13px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
              >
                <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>Host Tournament</span>
              </Link>

              <Link
                href={isUserLoggedIn ? '/home' : '/login'}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-[13px] font-bold inline-flex items-center gap-1.5 hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
              >
                <span>{isUserLoggedIn ? 'Go to App' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          </div>
        </header>

        {/* Desktop Compact Editorial Header + Search Console */}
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
                  <span>Public Sports Competition Hub</span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                  Tournaments &amp; <span className="text-primary">Team Championships</span>
                </h1>
                <p className="text-sm lg:text-[15px] text-text-muted leading-relaxed">
                  Join franchise draft auctions, register your squad for pool leagues, or enter singles and doubles knockout brackets with live scoring.
                </p>
              </div>

              {/* Right Quick Trust Cards */}
              <div className="hidden lg:flex items-center gap-2.5 shrink-0 pb-1">
                <div className="px-3.5 py-2.5 rounded-xl bg-card border border-border/80 flex items-center gap-2 shadow-xs">
                  <Shield className="w-4 h-4 text-primary shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-black text-foreground">Live Brackets</div>
                    <div className="text-[10.5px] text-text-muted">Draws &amp; schedules</div>
                  </div>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-card border border-border/80 flex items-center gap-2 shadow-xs">
                  <Tv className="w-4 h-4 text-primary shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-black text-foreground">Digital Scoring</div>
                    <div className="text-[10.5px] text-text-muted">Real-time arena</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Unified Search Bar */}
            <div className="p-2 rounded-2xl bg-card border border-border/80 shadow-sm flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tournaments, championships, venues, or sports..."
                  className="w-full h-11 bg-surface border border-border/70 rounded-xl pl-10 pr-9 text-[13px] text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 font-medium transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-card border border-border/80 text-text-muted hover:text-foreground flex items-center justify-center cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDesktopFilter(desktopFilter === 'live' ? 'all' : 'live')}
                className={`h-11 px-4 rounded-xl text-[13px] font-bold flex items-center gap-2 border transition-all cursor-pointer shrink-0 ${
                  desktopFilter === 'live'
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-surface border-border/70 text-foreground/80 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${liveCount > 0 ? 'bg-error animate-pulse' : 'bg-primary'}`} />
                <span>Live Now</span>
                {liveCount > 0 && (
                  <span className="text-[11px] font-mono font-black opacity-85">({liveCount})</span>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Sticky Filter & View Ribbon */}
        <div className="border-b border-border/70 bg-background/90 backdrop-blur-xl sticky top-[76px] z-40">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-3 space-y-2.5">
            {/* Row 1: Stage Tabs + View Switcher */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                {[
                  { id: 'all', label: 'All Events', count: totalCount },
                  { id: 'announcements', label: 'Flyers', count: totalAnnouncements },
                  { id: 'championships', label: 'Championships', count: totalChampionships },
                  { id: 'upcoming', label: 'Upcoming', count: upcomingCount },
                  { id: 'live', label: 'Live', count: liveCount, isLive: true },
                  { id: 'completed', label: 'Completed' },
                ].map((tab) => {
                  const isSelected = desktopFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDesktopFilter(tab.id as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border inline-flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      {tab.isLive && liveCount > 0 && !isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                      )}
                      <span>{tab.label}</span>
                      {tab.count !== undefined && (
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md ${
                            isSelected
                              ? 'bg-primary-foreground/15 text-primary-foreground'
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

              {/* Right: Sport Filter + Scrolling/Grid Switcher */}
              <div className="flex items-center gap-2.5 shrink-0">
                {sportsList.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    {sportsList.slice(0, 5).map((sport) => {
                      const isSelected = selectedSport === sport;
                      return (
                        <button
                          key={sport}
                          type="button"
                          onClick={() => setSelectedSport(sport)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border cursor-pointer ${
                            isSelected
                              ? 'border-primary/40 text-primary'
                              : 'bg-card border-border/70 text-text-muted hover:text-foreground'
                          }`}
                          style={isSelected ? { backgroundColor: 'var(--athlon-primary-soft)' } : undefined}
                        >
                          {sport === 'all' ? 'All Sports' : sport}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center p-0.5 rounded-xl bg-card border border-border/80">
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
            </div>
          </div>
        </div>

        {/* Desktop Content Section */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8 space-y-10">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-[300px] rounded-2xl bg-card border border-border/70 animate-pulse" />
              ))}
            </div>
          ) : desktopAnnouncements.length === 0 && desktopChampionships.length === 0 && desktopTournaments.length === 0 ? (
            <div className="py-16 px-8 rounded-3xl border border-dashed border-border bg-card flex flex-col items-center justify-center text-center max-w-xl mx-auto shadow-xs space-y-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center border"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                  color: 'var(--athlon-primary)',
                }}
              >
                <Trophy className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-foreground">No Competitions Found</h3>
                <p className="text-sm text-text-muted max-w-md leading-relaxed">
                  {searchQuery
                    ? `No events matched "${searchQuery}". Try clearing search filters or selecting another sport.`
                    : 'There are currently no public competitions matching your selected filter.'}
                </p>
              </div>
              {(searchQuery || selectedSport !== 'all' || desktopFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedSport('all');
                    setDesktopFilter('all');
                  }}
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 transition-all cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-12">
              {/* 0. Community Tournament Flyers */}
              {desktopAnnouncements.length > 0 && (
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
                        <p className="text-xs text-text-muted">Direct entry &amp; organizer event posters</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {isUserLoggedIn && (
                        <Link
                          href="/tournaments/announce"
                          className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Announce Yours</span>
                        </Link>
                      )}
                      {desktopViewMode === 'scroll' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollDesktopRail(desktopAnnouncementsRef, 'left')}
                            className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                            aria-label="Scroll flyers left"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollDesktopRail(desktopAnnouncementsRef, 'right')}
                            className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                            aria-label="Scroll flyers right"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {desktopViewMode === 'scroll' ? (
                    <div
                      ref={desktopAnnouncementsRef}
                      className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                    >
                      {desktopAnnouncements.map((announcement) => (
                        <div key={announcement.uuid} className="snap-start shrink-0 w-[360px] lg:w-[380px] flex">
                          <PublicAnnouncementCard announcement={announcement} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {desktopAnnouncements.map((announcement) => (
                        <div key={announcement.uuid} className="h-full">
                          <PublicAnnouncementCard announcement={announcement} />
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* 1. Team Championships */}
              {desktopFilter !== 'announcements' && desktopChampionships.length > 0 && (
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
                            {desktopChampionships.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">Franchise leagues &amp; player auction arenas</p>
                      </div>
                    </div>

                    {desktopViewMode === 'scroll' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollDesktopRail(desktopChampionshipsRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll championships left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollDesktopRail(desktopChampionshipsRef, 'right')}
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
                      ref={desktopChampionshipsRef}
                      className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                    >
                      {desktopChampionships.map((champ) => (
                        <div key={champ.championshipId || champ.championshipUuid} className="snap-start shrink-0 w-[360px] lg:w-[380px] flex">
                          <PublicTeamChampionshipCard championship={champ} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {desktopChampionships.map((champ) => (
                        <div key={champ.championshipId || champ.championshipUuid} className="h-full">
                          <PublicTeamChampionshipCard championship={champ} />
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* 2. Tournaments & Draws */}
              {desktopFilter !== 'announcements' && desktopTournaments.length > 0 && (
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
                            {desktopTournaments.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">Single &amp; double elimination knockout brackets</p>
                      </div>
                    </div>

                    {desktopViewMode === 'scroll' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollDesktopRail(desktopTournamentsRef, 'left')}
                          className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                          aria-label="Scroll tournaments left"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollDesktopRail(desktopTournamentsRef, 'right')}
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
                      ref={desktopTournamentsRef}
                      className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar"
                    >
                      {desktopTournaments.map((tournament) => (
                        <div key={tournament.tournamentId || tournament.tournamentUuid} className="snap-start shrink-0 w-[360px] lg:w-[380px] flex">
                          <PublicTournamentCard tournament={tournament} hrefPrefix="/tournaments" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {desktopTournaments.map((tournament) => (
                        <div key={tournament.tournamentId || tournament.tournamentUuid} className="h-full">
                          <PublicTournamentCard tournament={tournament} hrefPrefix="/tournaments" />
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </main>

        {/* Desktop Editorial Footer (Unified with Home) */}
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
                  <li><Link href="/tournaments/announce" className="hover:text-primary transition-colors">Host Tournament</Link></li>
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
              <p>© 2026 Athlon Sports Platform. All rights reserved.</p>
              <p>Play, book, and compete in one arena.</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
