'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { ClubMatchService, ClubMatch } from '@/lib/api/clubMatch';
import { UserService } from '@/lib/api/user';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import {
  Trophy,
  Medal,
  Search,
  TrendingUp,
  Activity,
  Star,
  Crown,
  Loader2,
  Plus,
  Flame,
  ArrowUpRight,
  Shield,
  User,
  Sparkles,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

const AVAILABLE_SPORTS_ICONS: Record<string, string> = {
  Badminton: '🏸',
  Cricket: '🏏',
  Football: '⚽',
  Tennis: '🎾',
  'Table Tennis': '🏓',
  Pickleball: '🥒',
  Basketball: '🏀',
  Volleyball: '🏐',
  Squash: '🎾'
};

// Helper to get local date formatted as YYYY-MM-DD
const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface MemberStats {
  memberUuid: string;
  fullName: string;
  photo?: string;
  phone?: string;
  role?: string;
  matchesPlayed: number;
  wins: number;
  losses: number;
  winRate: number; // percentage
  points: number; // 3 pts per win, 1 pt per match played
  form: ('W' | 'L')[];
}

export default function LeaderboardPage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const org = getActiveOrganization();

  const orgUuid = org?.id || orgIdParam;

  const [members, setMembers] = useState<OrganizationMemberResponse[]>([]);
  const [matches, setMatches] = useState<ClubMatch[]>([]);
  const [clubSport, setClubSport] = useState<string>('Badminton');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'POINTS' | 'WIN_RATE' | 'WINS'>('POINTS');
  
  // Date-wise filtering
  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateString());
  const [isAllTime, setIsAllTime] = useState<boolean>(true);

  useEffect(() => {
    if (orgUuid) {
      loadData();
    }
  }, [orgUuid]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [membersRes, matchesRes, profileRes] = await Promise.allSettled([
        OrganizationService.getMembers(orgUuid),
        ClubMatchService.getMatchesByOrg(orgUuid),
        OrganizationService.getProfileByOrgUuid(orgUuid)
      ]);

      if (membersRes.status === 'fulfilled') {
        const memList = Array.isArray(membersRes.value)
          ? membersRes.value
          : ((membersRes.value as any)?.data || []);
        setMembers(memList);
      }

      if (matchesRes.status === 'fulfilled') {
        const matchList = Array.isArray(matchesRes.value)
          ? matchesRes.value
          : ((matchesRes.value as any)?.data || []);
        setMatches(matchList);
      }

      if (profileRes.status === 'fulfilled') {
        const profData = (profileRes.value as any)?.data || profileRes.value;
        if (profData?.sportsOffered) {
          setClubSport(profData.sportsOffered);
        }
      }
    } catch (err) {
      console.error('Failed to load leaderboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleShiftDate = (days: number) => {
    setIsAllTime(false);
    const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    base.setDate(base.getDate() + days);
    setSelectedDate(getLocalDateString(base));
  };

  const handleSetToday = () => {
    setIsAllTime(false);
    setSelectedDate(getLocalDateString());
  };

  const handleSetAllTime = () => {
    setIsAllTime(true);
  };

  // Filter matches based on selected date or All-Time
  const filteredMatches = useMemo(() => {
    if (isAllTime) return matches;
    return matches.filter((m) => {
      const matchDateStr = (m.matchDate || '').split('T')[0];
      return matchDateStr === selectedDate;
    });
  }, [matches, selectedDate, isAllTime]);

  // Compute live player standings from filtered matches & members
  const leaderboardData: MemberStats[] = useMemo(() => {
    if (!members.length) return [];

    return members.map((member) => {
      const name = member.fullName.trim().toLowerCase();

      // Find all matches where this member played in the selected timeframe
      const playerMatches = filteredMatches.filter((m) => {
        const teamA = (m.teamAPlayers || '').toLowerCase();
        const teamB = (m.teamBPlayers || '').toLowerCase();
        return teamA.includes(name) || teamB.includes(name);
      });

      let wins = 0;
      let losses = 0;
      const form: ('W' | 'L')[] = [];

      // Sort matches chronologically to calculate form (recent matches first)
      const sortedMatches = [...playerMatches].sort(
        (a, b) => new Date(b.matchDate || 0).getTime() - new Date(a.matchDate || 0).getTime()
      );

      sortedMatches.forEach((m) => {
        const winner = (m.winner || '').toLowerCase();
        const isWinner = winner.includes(name);

        if (isWinner) {
          wins++;
          if (form.length < 5) form.push('W');
        } else {
          losses++;
          if (form.length < 5) form.push('L');
        }
      });

      const mp = wins + losses;
      const winRate = mp > 0 ? Math.round((wins / mp) * 100) : 0;
      const points = wins * 3 + mp * 1; // Standard: 3 pts per win, 1 pt participation

      return {
        memberUuid: member.organizationMemberUuid,
        fullName: member.fullName,
        photo: member.photo,
        phone: member.phone,
        role: member.role,
        matchesPlayed: mp,
        wins,
        losses,
        winRate,
        points,
        form: form.reverse()
      };
    });
  }, [members, filteredMatches]);

  // Sort and filter leaderboard
  const sortedLeaderboard = useMemo(() => {
    const filtered = leaderboardData.filter((m) =>
      m.fullName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      // Prioritize athletes who played in this timeframe
      if (b.matchesPlayed > 0 && a.matchesPlayed === 0) return 1;
      if (a.matchesPlayed > 0 && b.matchesPlayed === 0) return -1;

      if (sortBy === 'POINTS') {
        if (b.points !== a.points) return b.points - a.points;
        return b.winRate - a.winRate;
      }
      if (sortBy === 'WIN_RATE') {
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        return b.points - a.points;
      }
      if (sortBy === 'WINS') {
        if (b.wins !== a.wins) return b.wins - a.wins;
        return b.points - a.points;
      }
      return 0;
    });
  }, [leaderboardData, searchTerm, sortBy]);

  const activePlayers = sortedLeaderboard.filter((m) => m.matchesPlayed > 0);
  const topThree = (activePlayers.length > 0 ? activePlayers : sortedLeaderboard).slice(0, 3);

  return (
    <div className="min-h-[calc(100vh-80px)] bg-background">
      <div className="relative px-4 pt-3 pb-28 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-3.5 md:space-y-6 animate-in fade-in duration-500">
        {/* ── HEADER SECTION (DESKTOP) ── */}
        <div className="hidden md:block bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">
                  Club Leaderboard
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                  {activePlayers.length} Ranked
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface border border-border/70 text-foreground/80">
                  {clubSport}
                </span>
              </div>
              <p className="text-sm text-text-muted mt-1">
                {isAllTime
                  ? `All-time standings computed from official match results for ${org?.name || 'your club'}.`
                  : `Daily standings for ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}.`}
              </p>
            </div>

            <Link
              href={`/org/${orgUuid}/matches`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 active:scale-[0.99] transition-all shrink-0"
            >
              <Plus className="w-4 h-4" /> Record Match
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
            <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Ranked Athletes</p>
                <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{activePlayers.length}</p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Matches Analyzed</p>
                <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{filteredMatches.length}</p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Leading Score</p>
                <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                  {topThree[0]?.points ?? 0} <span className="text-xs font-medium text-text-muted">PTS</span>
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Crown className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* ── HEADER SECTION (MOBILE COMPACT CARD) ── */}
        <div
          className="flex md:hidden items-center justify-between gap-3 rounded-[20px] border px-4 py-3 shadow-xs !mt-0"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-foreground tracking-tight leading-tight truncate">
                Club Leaderboard
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-primary/12 text-primary border border-primary/25 shrink-0">
                {activePlayers.length} Ranked
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-muted-foreground truncate">
              <span className="inline-flex items-center gap-1 text-primary font-bold shrink-0">
                <span>{AVAILABLE_SPORTS_ICONS[clubSport] || '🏅'}</span>
                <span>{clubSport}</span>
              </span>
              <span className="opacity-40">•</span>
              <span className="truncate">
                {isAllTime
                  ? 'All-Time'
                  : new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              </span>
              <span className="opacity-40">•</span>
              <span className="truncate">{org?.name || 'Club'}</span>
            </div>
          </div>

          <div className="w-9 h-9 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-500 shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 bg-surface border border-foreground/5 rounded-3xl">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs font-semibold text-foreground/50">Calculating standings...</p>
          </div>
        ) : members.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3 bg-surface border border-foreground/5 rounded-3xl">
            <div className="w-14 h-14 rounded-2xl bg-foreground/5 border border-foreground/10 mx-auto flex items-center justify-center text-foreground/40">
              <Trophy className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">No Club Members Found</h3>
              <p className="text-xs text-foreground/50 max-w-sm mx-auto mt-1">
                Add athletes in the Members section to start calculating rankings and standings.
              </p>
            </div>
            <Link
              href={`/org/${orgUuid}/members`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-black text-xs font-black tracking-wide hover:opacity-90 shadow-lg shadow-primary/20"
            >
              <Plus className="w-3.5 h-3.5" /> Add Club Members
            </Link>
          </div>
        ) : (
          <>
            {/* TOP 3 PODIUM ARENA */}
            {activePlayers.length > 0 ? (
              <div className="flex justify-center items-end gap-2 sm:gap-4 md:gap-6 pt-5 sm:pt-4 pb-0 max-w-4xl mx-auto px-0.5 sm:px-2">
                {/* 2nd Place (Silver) */}
                {topThree[1] && (
                  <div className="flex flex-col items-center w-1/3 max-w-[220px] group transition-all">
                    <div className="relative mb-3 sm:mb-5 transform transition-transform group-hover:-translate-y-1.5 duration-300">
                      <div className="absolute -top-6 sm:-top-7 left-1/2 -translate-x-1/2 animate-bounce" style={{ animationDelay: '0.15s' }}>
                        <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-slate-300 drop-shadow-[0_0_10px_rgba(203,213,225,0.6)] fill-slate-300" />
                      </div>
                      <div className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden ring-3 sm:ring-4 ring-slate-300 shadow-[0_0_25px_rgba(203,213,225,0.25)] bg-surface flex items-center justify-center">
                        {topThree[1].photo ? (
                          <img
                            src={UserService.getPhotoUrl(topThree[1].photo)}
                            alt={topThree[1].fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-base sm:text-2xl font-black text-slate-300">
                            {topThree[1].fullName?.charAt(0)?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="absolute -bottom-2.5 sm:-bottom-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-slate-200 to-slate-400 text-slate-900 px-2 py-0.2 sm:px-2.5 sm:py-0.5 rounded-full font-black text-[9px] sm:text-xs shadow-md whitespace-nowrap">
                        2ND
                      </div>
                    </div>
                    <div className="w-full bg-gradient-to-b from-slate-500/10 to-surface border-t border-x border-slate-500/20 rounded-t-[20px] sm:rounded-t-[28px] h-[96px] sm:h-[180px] flex flex-col items-center justify-end pb-2.5 sm:pb-5 px-1.5 sm:px-2 text-center backdrop-blur-md">
                      <h3 className="font-black text-foreground text-xs sm:text-sm md:text-base truncate w-full mb-0.5">
                        {topThree[1].fullName}
                      </h3>
                      <div className="text-[9px] sm:text-xs font-bold text-slate-400 mb-0.5 sm:mb-1">
                        {topThree[1].wins}W - {topThree[1].losses}L ({topThree[1].winRate}%)
                      </div>
                      <div className="text-xs sm:text-xl font-black text-foreground">
                        {topThree[1].points} <span className="text-[9px] sm:text-[10px] text-foreground/50">PTS</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 1st Place (Gold) */}
                {topThree[0] && (
                  <div className="flex flex-col items-center w-1/3 max-w-[260px] z-10 group transition-all">
                    <div className="relative mb-4 sm:mb-6 transform transition-transform group-hover:-translate-y-2 duration-300">
                      <div className="absolute -top-7 sm:-top-8 left-1/2 -translate-x-1/2 animate-bounce">
                        <Crown className="w-6 h-6 sm:w-7 sm:h-7 text-yellow-400 drop-shadow-[0_0_12px_rgba(250,204,21,0.6)] fill-yellow-400" />
                      </div>
                      <div className="w-16 h-16 sm:w-24 sm:h-24 md:w-30 md:h-30 rounded-2xl overflow-hidden ring-3 sm:ring-4 ring-yellow-400 shadow-[0_0_35px_rgba(250,204,21,0.4)] bg-surface flex items-center justify-center">
                        {topThree[0].photo ? (
                          <img
                            src={UserService.getPhotoUrl(topThree[0].photo)}
                            alt={topThree[0].fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-lg sm:text-3xl font-black text-yellow-400">
                            {topThree[0].fullName?.charAt(0)?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="absolute -bottom-3 sm:-bottom-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-yellow-400 to-amber-500 text-yellow-950 px-2.5 py-0.5 sm:px-3.5 sm:py-1 rounded-full font-black text-[10px] sm:text-sm shadow-xl whitespace-nowrap">
                        1ST CHAMP
                      </div>
                    </div>
                    <div className="w-full bg-gradient-to-b from-yellow-500/15 via-yellow-500/5 to-surface border-t border-x border-yellow-500/30 rounded-t-[22px] sm:rounded-t-[32px] h-[116px] sm:h-[220px] flex flex-col items-center justify-end pb-3 sm:pb-6 px-1.5 sm:px-2 text-center backdrop-blur-md relative overflow-hidden">
                      <h3 className="font-black text-foreground text-xs sm:text-base md:text-lg truncate w-full mb-0.5">
                        {topThree[0].fullName}
                      </h3>
                      <div className="text-[10px] sm:text-xs font-bold text-yellow-500/90 mb-0.5 sm:mb-1">
                        {topThree[0].wins}W - {topThree[0].losses}L ({topThree[0].winRate}%)
                      </div>
                      <div className="text-sm sm:text-2xl font-black text-primary">
                        {topThree[0].points} <span className="text-[10px] sm:text-xs text-foreground/50">PTS</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3rd Place (Bronze) */}
                {topThree[2] && (
                  <div className="flex flex-col items-center w-1/3 max-w-[220px] group transition-all">
                    <div className="relative mb-3 sm:mb-5 transform transition-transform group-hover:-translate-y-1.5 duration-300">
                      <div className="absolute -top-6 sm:-top-7 left-1/2 -translate-x-1/2 animate-bounce" style={{ animationDelay: '0.3s' }}>
                        <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.6)] fill-amber-500" />
                      </div>
                      <div className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden ring-3 sm:ring-4 ring-amber-700/80 shadow-[0_0_25px_rgba(180,83,9,0.25)] bg-surface flex items-center justify-center">
                        {topThree[2].photo ? (
                          <img
                            src={UserService.getPhotoUrl(topThree[2].photo)}
                            alt={topThree[2].fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-base sm:text-2xl font-black text-amber-500">
                            {topThree[2].fullName?.charAt(0)?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="absolute -bottom-2.5 sm:-bottom-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-600 to-amber-800 text-amber-100 px-2 py-0.2 sm:px-2.5 sm:py-0.5 rounded-full font-black text-[9px] sm:text-xs shadow-md whitespace-nowrap">
                        3RD
                      </div>
                    </div>
                    <div className="w-full bg-gradient-to-b from-amber-700/10 to-surface border-t border-x border-amber-700/20 rounded-t-[20px] sm:rounded-t-[28px] h-[84px] sm:h-[155px] flex flex-col items-center justify-end pb-2.5 sm:pb-5 px-1.5 sm:px-2 text-center backdrop-blur-md">
                      <h3 className="font-black text-foreground text-xs sm:text-sm md:text-base truncate w-full mb-0.5">
                        {topThree[2].fullName}
                      </h3>
                      <div className="text-[9px] sm:text-xs font-bold text-amber-500/80 mb-0.5 sm:mb-1">
                        {topThree[2].wins}W - {topThree[2].losses}L ({topThree[2].winRate}%)
                      </div>
                      <div className="text-xs sm:text-xl font-black text-foreground">
                        {topThree[2].points} <span className="text-[9px] sm:text-[10px] text-foreground/50">PTS</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center bg-surface border border-foreground/5 rounded-2xl">
                <div className="text-xs font-bold text-foreground/50">
                  No matches recorded on this date. Use <strong>All Time</strong> or choose a different date to see standings.
                </div>
              </div>
            )}

            {/* ── DATE NAVIGATION & CALENDAR BAR (MOBILE UNTOUCHED) ── */}
            <div className="flex md:hidden flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-surface border border-foreground/10 rounded-2xl p-2.5 sm:p-4 shadow-xs">
              {/* Left Side: Day Steppers & Date Picker */}
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleShiftDate(-1)}
                    className="p-2 rounded-xl bg-background border border-foreground/10 hover:bg-foreground/5 text-foreground/70 hover:text-foreground transition-colors active:scale-90"
                    title="Previous Day"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {/* Calendar Date Input Picker */}
                  <div className="relative flex items-center bg-background border border-foreground/10 rounded-xl px-3 py-1.5 text-xs font-bold text-foreground hover:border-primary/40 transition-colors shadow-inner">
                    <CalendarIcon className="w-3.5 h-3.5 text-primary shrink-0 mr-1.5" />
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => {
                        setIsAllTime(false);
                        setSelectedDate(e.target.value);
                      }}
                      className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
                    />
                  </div>

                  <button
                    onClick={() => handleShiftDate(1)}
                    className="p-2 rounded-xl bg-background border border-foreground/10 hover:bg-foreground/5 text-foreground/70 hover:text-foreground transition-colors active:scale-90"
                    title="Next Day"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {!isAllTime && selectedDate && (
                  <span className="text-[11px] font-bold text-foreground/60">
                    {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </span>
                )}
              </div>

              {/* Right Side: Quick Selectors (Today, All Time) */}
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  onClick={handleSetToday}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                    !isAllTime && selectedDate === getLocalDateString()
                      ? 'bg-primary text-black shadow-md shadow-primary/20'
                      : 'bg-background/80 text-foreground/70 hover:text-foreground border border-foreground/10'
                  }`}
                >
                  Today
                </button>

                <button
                  onClick={handleSetAllTime}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                    isAllTime
                      ? 'bg-primary text-black shadow-md shadow-primary/20'
                      : 'bg-background/80 text-foreground/70 hover:text-foreground border border-foreground/10'
                  }`}
                >
                  All Time
                </button>
              </div>
            </div>
            {/* ── FILTER & SORT BAR (MOBILE UNTOUCHED) ── */}
            <div className="flex md:hidden flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-surface border border-foreground/10 rounded-2xl p-2.5 sm:p-4 shadow-xs">
              {/* Search Box */}
              <div className="relative flex-grow max-w-md">
                <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" />
                <input
                  type="text"
                  placeholder="Search athlete by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-background border border-foreground/10 rounded-xl pl-9 pr-8 py-2 text-xs font-bold text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary transition-all shadow-inner"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
                <span className="text-[10px] font-black uppercase tracking-wider text-foreground/40 mr-0.5 shrink-0 hidden sm:inline">
                  Sort:
                </span>
                {[
                  { id: 'POINTS', label: 'Points (PTS)' },
                  { id: 'WIN_RATE', label: 'Win Rate (%)' },
                  { id: 'WINS', label: 'Total Wins' }
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSortBy(s.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all shrink-0 active:scale-95 ${
                      sortBy === s.id
                        ? 'bg-primary text-black shadow-md shadow-primary/20'
                        : 'bg-background/80 text-foreground/60 hover:text-foreground border border-foreground/10'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── DESKTOP UNIFIED TOOLBAR (DATE + SORT + SEARCH) ── */}
            <div className="hidden md:flex p-2 rounded-2xl bg-card border border-border/80 items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  onClick={handleSetAllTime}
                  className={`px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    isAllTime
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
                  }`}
                >
                  All Time
                </button>
                <button
                  onClick={handleSetToday}
                  className={`px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    !isAllTime && selectedDate === getLocalDateString()
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
                  }`}
                >
                  Today
                </button>

                <div className="flex items-center gap-1 ml-1">
                  <button
                    onClick={() => handleShiftDate(-1)}
                    className="p-1.5 rounded-lg bg-surface border border-border/70 text-text-muted hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
                    title="Previous Day"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center bg-surface border border-border/70 rounded-lg px-2.5 py-1 hover:border-primary/40 transition-colors">
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => {
                        setIsAllTime(false);
                        setSelectedDate(e.target.value);
                      }}
                      className="bg-transparent text-xs font-mono font-medium text-foreground focus:outline-none cursor-pointer"
                    />
                  </div>
                  <button
                    onClick={() => handleShiftDate(1)}
                    className="p-1.5 rounded-lg bg-surface border border-border/70 text-text-muted hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
                    title="Next Day"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="h-5 w-px bg-border/70 mx-1.5" />

                <div className="flex items-center gap-1">
                  {[
                    { id: 'POINTS', label: 'Points' },
                    { id: 'WIN_RATE', label: 'Win %' },
                    { id: 'WINS', label: 'Wins' }
                  ].map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSortBy(s.id as any)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        sortBy === s.id
                          ? 'bg-primary/12 text-primary font-semibold'
                          : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-60 shrink-0">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search athlete..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface/60 border border-border/70 text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 transition-colors"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* FULL STANDINGS TABLE (DESKTOP) */}
            <div className="hidden md:block bg-card border border-border/80 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/70 bg-surface/50">
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center w-16">Rank</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Athlete</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">Played</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">Won</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">Lost</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">Win %</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">Recent Form</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {sortedLeaderboard.map((item, index) => {
                      const rank = index + 1;
                      const hasPlayed = item.matchesPlayed > 0;
                      const isGold = rank === 1 && hasPlayed;
                      const isSilver = rank === 2 && hasPlayed;
                      const isBronze = rank === 3 && hasPlayed;

                      return (
                        <tr key={item.memberUuid} className="hover:bg-surface/40 transition-colors">
                          <td className="px-5 py-3.5 text-center">
                            {isGold ? (
                              <span className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold text-xs inline-flex items-center justify-center">
                                #1
                              </span>
                            ) : isSilver ? (
                              <span className="w-7 h-7 rounded-lg bg-slate-400/15 text-slate-600 dark:text-slate-300 font-bold text-xs inline-flex items-center justify-center">
                                #2
                              </span>
                            ) : isBronze ? (
                              <span className="w-7 h-7 rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-400 font-bold text-xs inline-flex items-center justify-center">
                                #3
                              </span>
                            ) : (
                              <span className="font-mono font-medium text-xs text-text-muted">#{rank}</span>
                            )}
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-primary/10 overflow-hidden flex items-center justify-center shrink-0">
                                {item.photo ? (
                                  <img
                                    src={UserService.getPhotoUrl(item.photo)}
                                    alt={item.fullName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs font-bold text-primary">
                                    {item.fullName?.charAt(0)?.toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <div>
                                <div className={`text-sm font-semibold ${isGold ? 'text-primary' : 'text-foreground'}`}>
                                  {item.fullName}
                                </div>
                                <div className="text-xs font-mono text-text-muted">
                                  {item.phone ? `+91 ${item.phone}` : item.role || 'Member'}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5 text-center font-mono text-xs font-semibold text-foreground">
                            {item.matchesPlayed}
                          </td>

                          <td className="px-5 py-3.5 text-center font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {item.wins}
                          </td>

                          <td className="px-5 py-3.5 text-center font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                            {item.losses}
                          </td>

                          <td className="px-5 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <span className="font-mono text-xs font-semibold text-foreground">{item.winRate}%</span>
                              <div className="w-12 h-1.5 rounded-full bg-surface overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    item.winRate >= 70
                                      ? 'bg-emerald-500'
                                      : item.winRate >= 50
                                      ? 'bg-primary'
                                      : 'bg-text-muted/40'
                                  }`}
                                  style={{ width: `${item.winRate}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5 text-center">
                            {item.form.length > 0 ? (
                              <div className="flex items-center justify-center gap-1">
                                {item.form.map((res, i) => (
                                  <span
                                    key={i}
                                    className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center ${
                                      res === 'W'
                                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                    }`}
                                  >
                                    {res}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-text-muted">—</span>
                            )}
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-primary/10 font-mono font-bold text-xs text-primary">
                              {item.points} PTS
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── MOBILE VIEW: ULTRA-STYLISH APP-LIKE STANDINGS CARDS ── */}
            <div className="block md:hidden space-y-3">
              {sortedLeaderboard.map((item, index) => {
                const rank = index + 1;
                const hasPlayed = item.matchesPlayed > 0;
                const isGold = rank === 1 && hasPlayed;
                const isSilver = rank === 2 && hasPlayed;
                const isBronze = rank === 3 && hasPlayed;

                return (
                  <div
                    key={item.memberUuid}
                    className="p-3.5 rounded-2xl border border-border bg-card shadow-sm space-y-3 transition-all hover:border-primary/40"
                  >
                    {/* Top Row: Rank + Avatar + Name + Points */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Rank Badge */}
                        <span className={`w-7 h-7 rounded-xl font-mono font-black text-xs flex items-center justify-center shrink-0 ${
                          isGold
                            ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                            : isSilver
                            ? 'bg-slate-300/20 text-slate-300 border border-slate-300/30'
                            : isBronze
                            ? 'bg-amber-700/20 text-amber-500 border border-amber-700/30'
                            : 'bg-surface text-foreground/50 border border-border'
                        }`}>
                          {isGold ? '🥇' : isSilver ? '🥈' : isBronze ? '🥉' : `#${rank}`}
                        </span>

                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-2xl bg-surface border border-border overflow-hidden flex items-center justify-center shrink-0 shadow-sm relative">
                          {item.photo ? (
                            <img
                              src={UserService.getPhotoUrl(item.photo)}
                              alt={item.fullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs font-black text-primary">
                              {item.fullName?.charAt(0)?.toUpperCase()}
                            </span>
                          )}
                        </div>

                        {/* Name & Record */}
                        <div className="min-w-0">
                          <h4 className={`text-sm font-black truncate leading-tight ${isGold ? 'text-primary' : 'text-foreground'}`}>
                            {item.fullName}
                          </h4>
                          <div className="text-[11px] font-mono text-foreground/50 mt-0.5">
                            <span className="text-emerald-400 font-bold">{item.wins}W</span>
                            {' - '}
                            <span className="text-red-400/80 font-bold">{item.losses}L</span>
                            <span className="text-foreground/30 mx-1">•</span>
                            <span>{item.matchesPlayed} MP</span>
                          </div>
                        </div>
                      </div>

                      {/* Points Capsule */}
                      <div className="text-right shrink-0">
                        <div className="px-3 py-1 rounded-xl bg-surface border border-border font-mono font-black text-xs text-primary shadow-inner">
                          {item.points} PTS
                        </div>
                        <div className="text-[10px] font-black text-emerald-400 mt-0.5">
                          {item.winRate}% Win
                        </div>
                      </div>
                    </div>

                    {/* Bottom Row: Win Rate Bar + Recent Form Chips */}
                    <div className="pt-2 border-t border-border flex items-center justify-between gap-3 text-xs">
                      {/* Win Rate Progress Bar */}
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className="w-full max-w-[120px] h-1.5 rounded-full bg-surface overflow-hidden border border-border">
                          <div
                            className={`h-full rounded-full ${
                              item.winRate >= 70
                                ? 'bg-emerald-400'
                                : item.winRate >= 50
                                ? 'bg-primary'
                                : 'bg-foreground/40'
                            }`}
                            style={{ width: `${item.winRate}%` }}
                          />
                        </div>
                      </div>

                      {/* Form Pills */}
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[10px] font-black uppercase text-foreground/40 mr-1">Form:</span>
                        {item.form.length > 0 ? (
                          item.form.map((res, i) => (
                            <span
                              key={i}
                              className={`w-4 h-4 rounded-md text-[9px] font-black flex items-center justify-center ${
                                res === 'W'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-red-500/20 text-red-400 border border-red-500/30'
                              }`}
                            >
                              {res}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-foreground/30 italic">No matches</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ── MOBILE FLOATING ACTION BUTTON (FAB) ── */}
      <div className="block md:hidden">
        <Athlon3DFAB
          href={`/org/${orgUuid}/matches`}
          label="Record Match"
          title="Record Match"
          ariaLabel="Record Match"
        />
      </div>
    </div>
  );
}
