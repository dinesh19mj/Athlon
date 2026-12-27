'use client';

import { Suspense, useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { ClubMatchService, ClubMatch } from '@/lib/api/clubMatch';
import { OrganizationService } from '@/lib/api/organization';
import AcademyMatchesView from '@/components/academy/AcademyMatchesView';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import {
  Plus,
  Calendar,
  Trophy,
  Trash2,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Crown,
  ChevronLeft,
  ChevronRight,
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

// Helper to get local date formatted as YYYY-MM-DD (avoiding UTC timezone shift)
const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

function MatchesPageContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const org = getActiveOrganization();

  const orgUuid = org?.id || orgIdParam;

  if (org?.type === 'ACADEMY') {
    return <AcademyMatchesView orgUuid={orgUuid} orgName={org.name || 'Academy'} />;
  }

  const initialDateParam = searchParams?.get('date');
  const initialDate =
    initialDateParam && /^\d{4}-\d{2}-\d{2}$/.test(initialDateParam)
      ? initialDateParam
      : getLocalDateString();

  const [matches, setMatches] = useState<ClubMatch[]>([]);
  const [clubSport, setClubSport] = useState<string>('Badminton');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // Date filter: defaults to query param or current local date
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams?.get('recorded') === '1') {
      setToastSuccess('Club match result successfully recorded!');
      const timer = setTimeout(() => setToastSuccess(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  // Date navigation helpers
  const handleShiftDate = (days: number) => {
    const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    base.setDate(base.getDate() + days);
    setSelectedDate(getLocalDateString(base));
  };

  const handleSetToday = () => {
    setSelectedDate(getLocalDateString());
  };

  const handleSetAllDates = () => {
    setSelectedDate('');
  };

  const navigateToRecordMatch = (dateOverride?: string) => {
    const targetDate = dateOverride !== undefined ? dateOverride : selectedDate;
    const query = targetDate ? `?date=${encodeURIComponent(targetDate)}` : '';
    router.push(`/org/${orgUuid}/matches/record${query}`);
  };

  useEffect(() => {
    if (orgUuid) {
      loadData();
    }
  }, [orgUuid]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [matchesRes, profileRes] = await Promise.allSettled([
        ClubMatchService.getMatchesByOrg(orgUuid),
        OrganizationService.getProfileByOrgUuid(orgUuid)
      ]);

      if (matchesRes.status === 'fulfilled') {
        const list = Array.isArray(matchesRes.value)
          ? matchesRes.value
          : ((matchesRes.value as any)?.data || []);
        setMatches(list);
      }

      if (profileRes.status === 'fulfilled') {
        const profData = (profileRes.value as any)?.data || profileRes.value;
        if (profData?.sportsOffered) {
          setClubSport(profData.sportsOffered);
        }
      }
    } catch (err) {
      console.error('Failed to load club matches:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleDeleteMatch = async (matchId?: number) => {
    if (!matchId) return;
    if (!confirm('Are you sure you want to delete this club match record?')) return;

    try {
      await ClubMatchService.deleteMatch(matchId);
      setMatches(prev => prev.filter(m => m.matchId !== matchId));
      setToastSuccess('Match record removed.');
      setTimeout(() => setToastSuccess(null), 4000);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to delete match.');
    }
  };

  const filteredMatches = matches.filter((m) => {
    if (!selectedDate) return true; // Show all if no date selected
    return m.matchDate === selectedDate;
  });

  return (
    <>
      {/* Toast Notification */}
      {toastSuccess && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 px-5 py-3.5 rounded-2xl shadow-2xl backdrop-blur-md animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-bold">{toastSuccess}</span>
        </div>
      )}

    {/* ── MOBILE VIEW (UNTOUCHED) ── */}
    <div className="block md:hidden p-4 sm:p-6 md:p-8 pb-24 md:pb-8 max-w-7xl mx-auto space-y-6 md:space-y-8 animate-in fade-in duration-500">

      {/* ── HEADER SECTION (DESKTOP) ── */}
      <div className="hidden md:flex md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <h2 className="text-3xl font-extrabold text-foreground tracking-tight">Club Matches</h2>
            <span className="px-3 py-1 rounded-full text-xs font-black bg-primary/15 text-primary border border-primary/25">
              {matches.length} Total
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-black bg-blue-500/15 text-blue-400 border border-blue-500/25 flex items-center gap-1.5">
              <span>{AVAILABLE_SPORTS_ICONS[clubSport] || '🏅'}</span>
              <span>{clubSport}</span>
            </span>
          </div>
          <p className="text-foreground/50 font-medium text-sm">
            Record and track daily friendly match results and scores for {org?.name || 'your club'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-foreground/10 text-sm font-bold text-foreground hover:bg-foreground/5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={() => navigateToRecordMatch()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-black tracking-wide hover:opacity-90 transition-all shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Record Match
          </button>
        </div>
      </div>

      {/* ── UNIFIED HEADER & DATE FILTER CARD ── */}
      <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
        {/* Mobile Compact Title Bar */}
        <div className="flex md:hidden items-center justify-between gap-2.5 px-4 pt-4 pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-foreground tracking-tight leading-tight">
                Club Matches
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-primary/12 text-primary border border-primary/25 shrink-0">
                {matches.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-semibold text-muted-foreground truncate">
              <span className="inline-flex items-center gap-1 text-primary font-bold">
                <span>{AVAILABLE_SPORTS_ICONS[clubSport] || '🏅'}</span>
                <span>{clubSport}</span>
              </span>
              <span className="opacity-40">•</span>
              <span className="truncate">{org?.name || 'Club'}</span>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all shrink-0 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>

        {/* Date Controls & Quick Filter Strip */}
        <div className="px-4 py-3 bg-surface/55 border-t md:border-t-0 border-border/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* Clean Day Shifter + Single Date Input (No duplicate calendar icon) */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <button
              onClick={() => handleShiftDate(-1)}
              className="w-9 h-9 rounded-xl bg-card border border-border/80 hover:border-primary/40 text-foreground/70 hover:text-foreground flex items-center justify-center transition-all active:scale-95 shrink-0 cursor-pointer"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 sm:flex-initial flex items-center justify-center bg-card border border-border/80 rounded-xl px-3 h-9 hover:border-primary/40 transition-colors min-w-0">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-xs font-mono font-bold text-foreground focus:outline-none cursor-pointer w-full text-center"
              />
            </div>

            <button
              onClick={() => handleShiftDate(1)}
              className="w-9 h-9 rounded-xl bg-card border border-border/80 hover:border-primary/40 text-foreground/70 hover:text-foreground flex items-center justify-center transition-all active:scale-95 shrink-0 cursor-pointer"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Segmented Today / All Dates + Match Count */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="p-0.5 rounded-full bg-card border border-border/80 flex items-center gap-0.5">
              <button
                onClick={handleSetToday}
                className={`px-3.5 py-1 rounded-full text-[11px] font-black transition-all cursor-pointer ${
                  selectedDate === getLocalDateString()
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-foreground/65 hover:text-foreground'
                }`}
              >
                Today
              </button>

              <button
                onClick={handleSetAllDates}
                className={`px-3.5 py-1 rounded-full text-[11px] font-black transition-all cursor-pointer ${
                  selectedDate === ''
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-foreground/65 hover:text-foreground'
                }`}
              >
                All Dates
              </button>
            </div>

            <span className="text-[11px] font-mono font-bold text-muted-foreground px-1">
              {filteredMatches.length} {filteredMatches.length === 1 ? 'Match' : 'Matches'}
            </span>
          </div>
        </div>
      </div>

      {/* ── MATCHES CONTAINER ── */}
      <div>
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 bg-card border border-border/80 rounded-[22px]">
            <Loader2 className="w-7 h-7 text-primary animate-spin" />
            <p className="text-xs font-semibold text-muted-foreground">Loading club matches...</p>
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3.5 bg-card border border-border/80 rounded-[22px] shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 mx-auto flex items-center justify-center text-primary">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-black text-foreground tracking-tight">
                {selectedDate
                  ? `No Matches on ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
                  : 'No Matches Recorded Yet'}
              </h3>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {selectedDate
                  ? 'Switch dates or log a new friendly match result for this day.'
                  : 'Start recording friendly match results and scores for your club athletes.'}
              </p>
            </div>
            <button
              onClick={() => navigateToRecordMatch(selectedDate || getLocalDateString())}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-black tracking-wide hover:brightness-110 active:scale-95 transition-all shadow-sm shadow-primary/25 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Record Match</span>
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table View (Untouched) */}
            <div className="hidden md:block bg-surface border border-foreground/5 rounded-[24px] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-foreground/5 bg-foreground/[0.02]">
                      <th className="px-6 py-4 text-xs font-black text-foreground/50 uppercase tracking-widest">Date &amp; Sport</th>
                      <th className="px-6 py-4 text-xs font-black text-foreground/50 uppercase tracking-widest">Team A</th>
                      <th className="px-6 py-4 text-xs font-black text-foreground/50 uppercase tracking-widest text-center">Score</th>
                      <th className="px-6 py-4 text-xs font-black text-foreground/50 uppercase tracking-widest">Team B</th>
                      <th className="px-6 py-4 text-xs font-black text-foreground/50 uppercase tracking-widest">Winner</th>
                      <th className="px-6 py-4 text-xs font-black text-foreground/50 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/5">
                    {filteredMatches.map((match) => (
                      <tr key={match.matchId} className="hover:bg-foreground/[0.02] transition-colors group">
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <div className="text-xs font-bold text-foreground">
                              {match.matchDate ? new Date(match.matchDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recent'}
                            </div>
                            <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-primary">
                              <span>{AVAILABLE_SPORTS_ICONS[match.sportType] || '🏅'}</span>
                              <span>{match.matchType || 'Match'}</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 font-black text-xs flex items-center justify-center shrink-0 border border-blue-500/20">
                              A
                            </div>
                            <span className={`font-bold text-sm ${match.winner === match.teamAPlayers ? 'text-primary font-black' : 'text-foreground'}`}>
                              {match.teamAPlayers}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center px-3.5 py-1.5 rounded-xl bg-background border font-mono font-black text-xs text-foreground tracking-wider shadow-inner" style={{ borderColor: 'var(--athlon-border)' }}>
                            {match.score || 'VS'}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 font-black text-xs flex items-center justify-center shrink-0 border border-purple-500/20">
                              B
                            </div>
                            <span className={`font-bold text-sm ${match.winner === match.teamBPlayers ? 'text-primary font-black' : 'text-foreground'}`}>
                              {match.teamBPlayers}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          {match.winner ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <Trophy className="w-3 h-3 text-emerald-400" />
                              {match.winner}
                            </span>
                          ) : (
                            <span className="text-xs text-foreground/40">-</span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteMatch(match.matchId)}
                            className="p-2 rounded-xl text-foreground/40 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-80 group-hover:opacity-100"
                            title="Delete match record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── MOBILE VIEW: ULTRA-STYLISH APP-LIKE MATCH CARDS ── */}
            <div className="block md:hidden space-y-3">
              {filteredMatches.map((match) => {
                const scoreParts = (match.score || '').split('-').map((s) => s.trim());
                const scoreA = scoreParts[0] || (match.score ? match.score : '-');
                const scoreB = scoreParts[1] || '-';
                const isTeamAWinner = match.winner && match.winner === match.teamAPlayers;
                const isTeamBWinner = match.winner && match.winner === match.teamBPlayers;

                return (
                  <div
                    key={match.matchId}
                    className="p-3.5 rounded-2xl border border-border bg-card shadow-sm space-y-3 transition-all hover:border-primary/40"
                  >
                    {/* Top Row: Date + Sport + Match Format + Delete */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm">{AVAILABLE_SPORTS_ICONS[match.sportType] || '🏅'}</span>
                        <span className="font-extrabold text-foreground text-xs">
                          {match.matchDate ? new Date(match.matchDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : 'Recent'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25">
                          {match.matchType || 'SINGLES'}
                        </span>
                      </div>

                      <button
                        onClick={() => handleDeleteMatch(match.matchId)}
                        className="p-1.5 rounded-xl text-foreground/40 hover:text-red-400 hover:bg-red-500/10 transition active:scale-90"
                        title="Delete match"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Scoreboard Card Box */}
                    <div className="rounded-xl bg-surface border border-border p-3 space-y-2.5">
                      {/* Team A */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="w-6 h-6 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 font-black text-[10px] flex items-center justify-center shrink-0">
                            A
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className={`text-xs font-extrabold truncate ${isTeamAWinner ? 'text-emerald-400 font-black' : 'text-foreground'}`}>
                              {match.teamAPlayers}
                            </div>
                            {isTeamAWinner && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-emerald-400">
                                <Crown className="w-2.5 h-2.5" /> Winner
                              </span>
                            )}
                          </div>
                        </div>

                        <div className={`px-2.5 py-1 rounded-lg font-mono font-black text-xs shrink-0 border ${
                          isTeamAWinner
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-background text-foreground/80 border-border'
                        }`}>
                          {scoreA}
                        </div>
                      </div>

                      {/* Divider */}
                      <div className="border-t border-border/60" />

                      {/* Team B */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="w-6 h-6 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-400 font-black text-[10px] flex items-center justify-center shrink-0">
                            B
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className={`text-xs font-extrabold truncate ${isTeamBWinner ? 'text-emerald-400 font-black' : 'text-foreground'}`}>
                              {match.teamBPlayers}
                            </div>
                            {isTeamBWinner && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-emerald-400">
                                <Crown className="w-2.5 h-2.5" /> Winner
                              </span>
                            )}
                          </div>
                        </div>

                        <div className={`px-2.5 py-1 rounded-lg font-mono font-black text-xs shrink-0 border ${
                          isTeamBWinner
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-background text-foreground/80 border-border'
                        }`}>
                          {scoreB}
                        </div>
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
      <Athlon3DFAB
        onClick={() => navigateToRecordMatch(selectedDate || getLocalDateString())}
        label="Record Match"
        title="Record Match"
        ariaLabel="Record Match"
      />
    </div>

    {/* ── DESKTOP VIEW ── */}
    <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
      {/* Header & KPI Pods */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Matches &amp; Games</h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {matches.length} Total
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface border border-border/70 text-foreground/80">
                {clubSport}
              </span>
            </div>
            <p className="text-sm text-text-muted mt-1">
              Record and track friendly match results, scores, and winners for {org?.name || 'your club'}.
            </p>
          </div>

          <button
            onClick={() => navigateToRecordMatch()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 active:scale-[0.99] transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Record Match
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Total Matches</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{matches.length}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">
                {selectedDate ? 'Matches on Selected Date' : 'Showing All Dates'}
              </p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{filteredMatches.length}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Club Sport</p>
              <p className="text-lg font-bold text-foreground truncate mt-1">{clubSport}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Crown className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Unified Date Filter Bar */}
      <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleShiftDate(-1)}
            className="p-2 rounded-xl bg-surface border border-border/70 hover:border-primary/40 text-text-muted hover:text-foreground transition-colors cursor-pointer"
            title="Previous Day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center bg-surface border border-border/70 rounded-xl px-3 py-1.5 hover:border-primary/40 transition-colors">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs font-mono font-semibold text-foreground focus:outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={() => handleShiftDate(1)}
            className="p-2 rounded-xl bg-surface border border-border/70 hover:border-primary/40 text-text-muted hover:text-foreground transition-colors cursor-pointer"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-border/70 mx-1.5" />

          <button
            onClick={handleSetToday}
            className={`px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
              selectedDate === getLocalDateString()
                ? 'bg-primary/12 text-primary font-semibold'
                : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
            }`}
          >
            Today
          </button>

          <button
            onClick={handleSetAllDates}
            className={`px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
              selectedDate === ''
                ? 'bg-primary/12 text-primary font-semibold'
                : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
            }`}
          >
            All Dates
          </button>
        </div>

        <span className="text-xs font-medium text-text-muted px-3">
          {filteredMatches.length} {filteredMatches.length === 1 ? 'match' : 'matches'}
        </span>
      </div>

      {/* Desktop Matches Table */}
      {loading ? (
        <div className="bg-card border border-border/80 rounded-2xl py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
          <p className="text-sm text-text-muted font-medium">Loading club matches...</p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="bg-card border border-border/80 rounded-2xl py-16 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {selectedDate
                ? `No matches on ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
                : 'No matches recorded yet'}
            </h3>
            <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
              {selectedDate
                ? 'Switch dates or log a new friendly match result for this day.'
                : 'Start recording friendly match results and scores for your club athletes.'}
            </p>
          </div>
          <button
            onClick={() => navigateToRecordMatch(selectedDate || getLocalDateString())}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Record Match
          </button>
        </div>
      ) : (
        <div className="bg-card border border-border/80 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border/70 bg-surface/50">
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Date &amp; Format</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Team A</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">Score</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Team B</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Winner</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredMatches.map((match) => (
                  <tr key={match.matchId} className="hover:bg-surface/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="text-xs font-semibold text-foreground">
                        {match.matchDate ? new Date(match.matchDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recent'}
                      </div>
                      <div className="text-[11px] font-medium text-text-muted mt-0.5">
                        {match.matchType || 'Match'}
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center shrink-0">
                          A
                        </span>
                        <span className={`text-sm ${match.winner === match.teamAPlayers ? 'text-primary font-semibold' : 'text-foreground font-medium'}`}>
                          {match.teamAPlayers}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center px-3 py-1 rounded-lg bg-surface border border-border/70 font-mono font-semibold text-xs text-foreground">
                        {match.score || 'VS'}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold text-xs flex items-center justify-center shrink-0">
                          B
                        </span>
                        <span className={`text-sm ${match.winner === match.teamBPlayers ? 'text-primary font-semibold' : 'text-foreground font-medium'}`}>
                          {match.teamBPlayers}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      {match.winner ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <Trophy className="w-3 h-3" />
                          {match.winner}
                        </span>
                      ) : (
                        <span className="text-xs text-text-muted">—</span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleDeleteMatch(match.matchId)}
                        className="p-2 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Delete match record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
    </>
  );
}

export default function MatchesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
        </div>
      }
    >
      <MatchesPageContent />
    </Suspense>
  );
}