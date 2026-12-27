'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Search,
  Tv,
  Trophy,
  Activity,
  Clock,
  Shield,
  Radio,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Medal,
  Calendar,
  Sparkles,
  Building2,
  ArrowRight,
  X,
  Zap,
  Flame,
  Layers,
  RefreshCw,
  Gavel,
  Tag,
  MapPin,
  ExternalLink,
  LayoutGrid,
  Columns3,
} from 'lucide-react';
import { ScoreService, LiveScore, isTournamentScore } from '@/lib/api/scores';
import { TeamChampionshipService, TeamChampionship } from '@/lib/api/teamChampionship';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';

export default function LoggedInLiveScorePage() {
  const router = useRouter();
  const { mode } = useAthlonTheme();
  const { isAuthenticated } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'live' | 'finished' | 'auctions'>('live');
  const [desktopViewMode, setDesktopViewMode] = useState<'scroll' | 'grid'>('scroll');
  const desktopRailRef = useRef<HTMLDivElement>(null);

  const scrollDesktopRail = (direction: 'left' | 'right') => {
    if (!desktopRailRef.current) return;
    desktopRailRef.current.scrollBy({
      left: direction === 'left' ? -400 : 400,
      behavior: 'smooth',
    });
  };
  const [liveScores, setLiveScores] = useState<LiveScore[]>([]);
  const [allScores, setAllScores] = useState<LiveScore[]>([]);
  const [liveAuctions, setLiveAuctions] = useState<TeamChampionship[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchScores = async () => {
    try {
      const [liveRes, allRes, champRes] = await Promise.all([
        ScoreService.getLive().catch(() => ({ data: [] })),
        ScoreService.getAll().catch(() => ({ data: [] })),
        TeamChampionshipService.getAllPublic().catch(() => []),
      ]);

      if (liveRes && liveRes.data) {
        setLiveScores(liveRes.data.filter(isTournamentScore));
      }
      if (allRes && allRes.data) {
        setAllScores(allRes.data.filter(isTournamentScore));
      }
      const champList = (Array.isArray(champRes) ? champRes : ((champRes as any)?.data || [])) as TeamChampionship[];
      setLiveAuctions(
        champList.filter((c: TeamChampionship) => c.stage === 'AUCTION_STAGE' || c.stage === 'AUCTION_PAUSED')
      );
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to load live or finished scores:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchScores();
    const interval = setInterval(fetchScores, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchScores();
  };

  // Helper parser for match scorecards
  const parseMatchCard = (score: LiveScore) => {
    const meta = score.scoreMeta || {};
    const teamAName = meta.config?.teamAName || (meta.config?.teamA ? meta.config.teamA.join(' & ') : 'Team A');
    const teamBName = meta.config?.teamBName || (meta.config?.teamB ? meta.config.teamB.join(' & ') : 'Team B');
    const currentGameIndex = meta.currentGameIndex || 0;
    const games = meta.games || [];
    const currentGame = games[currentGameIndex] || {};
    const scoreA = currentGame.scoreA ?? (score.teamAScore || 0);
    const scoreB = currentGame.scoreB ?? (score.teamBScore || 0);

    const gamesWonA = games.filter((g: any) => g.winner === 'A').length;
    const gamesWonB = games.filter((g: any) => g.winner === 'B').length;

    const isFinished = score.isFinal === true || meta.isCompleted === true || gamesWonA >= 2 || gamesWonB >= 2;
    const matchWinner = isFinished ? (gamesWonA > gamesWonB ? teamAName : teamBName) : null;

    return {
      id: score.scoreId,
      matchUuid: score.matchUuid,
      tournament: meta.config?.tournamentName || 'Tournament Match',
      category: meta.config?.category || 'Doubles',
      court: meta.config?.courtName || 'Court 1',
      sport: meta.config?.sport || 'Badminton',
      player1: {
        name: teamAName,
        currentScore: scoreA,
        gamesWon: gamesWonA,
        avatar: teamAName.charAt(0),
        isWinner: isFinished && gamesWonA > gamesWonB,
      },
      player2: {
        name: teamBName,
        currentScore: scoreB,
        gamesWon: gamesWonB,
        avatar: teamBName.charAt(0),
        isWinner: isFinished && gamesWonB > gamesWonA,
      },
      status: isFinished ? 'Final Result' : `Game ${currentGameIndex + 1}`,
      isFinished,
      matchWinner,
      gamesList: games,
    };
  };

  const parsedLiveMatches = useMemo(() => liveScores.map(parseMatchCard), [liveScores]);

  const parsedFinishedMatches = useMemo(() => {
    return allScores
      .map(parseMatchCard)
      .filter((m) => m.isFinished || !liveScores.some((l) => l.matchUuid === m.matchUuid));
  }, [allScores, liveScores]);

  // Search filter
  const filterBySearch = (matches: ReturnType<typeof parseMatchCard>[]) => {
    if (!searchQuery.trim()) return matches;
    const q = searchQuery.toLowerCase();
    return matches.filter(
      (m) =>
        m.player1.name.toLowerCase().includes(q) ||
        m.player2.name.toLowerCase().includes(q) ||
        m.tournament.toLowerCase().includes(q) ||
        m.court.toLowerCase().includes(q)
    );
  };

  const displayedLiveMatches = useMemo(() => {
    const filtered = filterBySearch(parsedLiveMatches);
    return [...filtered].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }, [parsedLiveMatches, searchQuery]);

  const displayedFinishedMatches = useMemo(() => {
    const filtered = filterBySearch(parsedFinishedMatches);
    return [...filtered].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }, [parsedFinishedMatches, searchQuery]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-24 overflow-y-auto">
        {/* Mobile Header */}
        <header className="px-4 py-3 border-b border-foreground/10 bg-surface/85 backdrop-blur-md sticky top-0 z-20 flex justify-between items-center safe-header">
          <div className="flex items-center gap-2.5">
            <Link
              href="/home"
              className="w-8 h-8 rounded-lg border border-foreground/10 flex items-center justify-center text-foreground/80 hover:text-foreground active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-sm font-black uppercase tracking-wide flex items-center gap-1.5 text-foreground">
                <Radio className="w-4 h-4 text-red-500 animate-pulse" /> Live Match Radar
              </h1>
              <p className="text-text-muted font-medium text-[10px] leading-tight">
                Real-time scores &amp; courtside streams
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="w-8 h-8 rounded-lg border border-foreground/10 flex items-center justify-center text-foreground/60 active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        {/* Mobile Search & Tabs */}
        <main className="p-3.5 space-y-3.5 max-w-lg mx-auto">
          {/* Search Bar */}
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl border text-xs"
            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
          >
            <Search className="w-4 h-4 text-foreground/40 shrink-0" />
            <input
              type="text"
              placeholder="Search player, tournament, court..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs text-foreground placeholder:text-foreground/40 focus:outline-none w-full"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-foreground/40 p-0.5">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Segmented Controls */}
          <div
            className="flex p-1 rounded-xl border grid grid-cols-2 gap-1 shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <button
              onClick={() => setActiveTab('live')}
              className={`py-2 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 ${
                activeTab === 'live'
                  ? 'bg-red-500 text-white shadow-xs'
                  : 'text-foreground/60 hover:text-foreground hover:bg-white/5'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  displayedLiveMatches.length > 0 ? 'bg-white animate-pulse' : 'bg-foreground/30'
                }`}
              />
              <span>Live Now ({displayedLiveMatches.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('finished')}
              className={`py-2 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 ${
                activeTab === 'finished'
                  ? 'bg-primary text-black shadow-xs'
                  : 'text-foreground/60 hover:text-foreground hover:bg-white/5'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Results ({displayedFinishedMatches.length})</span>
            </button>
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="py-12 text-center text-foreground/50">
              <div className="w-7 h-7 border-3 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-2.5" />
              <p className="text-[11px] font-bold uppercase tracking-wider">Connecting to Match Radar...</p>
            </div>
          )}

          {/* Mobile Live Feed */}
          {!loading && activeTab === 'live' && (
            <div className="space-y-3.5 animate-in fade-in duration-300">
              {/* Live Auctions Bar if any */}
              {liveAuctions.map((champ) => (
                <div
                  key={champ.championshipUuid}
                  className="rounded-2xl border p-3.5 space-y-2 relative overflow-hidden bg-gradient-to-br from-red-500/10 via-transparent to-transparent shadow-xs"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'rgba(239, 68, 68, 0.4)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-red-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                      Live Auction Floor
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[8.5px] font-black uppercase">
                      Broadcasting
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-foreground">{champ.name}</h3>
                  <Link
                    href={`/home/team-championship/${champ.championshipUuid}/auction`}
                    className="w-full py-2 bg-gradient-to-r from-red-500 to-rose-600 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Gavel className="w-3.5 h-3.5" />
                    <span>Enter Live Auction Floor</span>
                  </Link>
                </div>
              ))}

              {displayedLiveMatches.length === 0 && liveAuctions.length === 0 ? (
                <div
                  className="rounded-2xl border p-8 text-center space-y-3 shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mx-auto">
                    <Radio className="w-5 h-5 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-black text-foreground">No Matches Currently Live</p>
                    <p className="text-xs text-foreground/60 max-w-xs mx-auto">
                      Real-time umpire scoresheets and streams broadcast here as tournament rounds begin.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('finished')}
                    className="px-4 py-2 bg-primary text-black text-xs font-black rounded-xl uppercase tracking-wider"
                  >
                    View Completed Results ({displayedFinishedMatches.length})
                  </button>
                </div>
              ) : (
                displayedLiveMatches.map((match) => (
                  <div
                    key={match.id || match.matchUuid}
                    className="rounded-2xl border p-4 space-y-3 relative overflow-hidden shadow-xs"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-pulse" />

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-red-500 font-black text-xs">LIVE</span>
                        <span className="text-foreground/70 font-bold text-xs">{match.status}</span>
                      </div>
                      <span className="text-foreground/50 text-xs font-semibold">{match.court}</span>
                    </div>

                    <div className="text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold text-foreground/60 uppercase tracking-widest bg-surface border border-foreground/5">
                        {match.tournament} • {match.category}
                      </span>
                    </div>

                    {/* Head to head scoreboard */}
                    <div className="flex items-center justify-between px-2 py-1">
                      <div className="flex flex-col items-center gap-1 max-w-[100px]">
                        <span className="font-bold text-xs uppercase text-center line-clamp-1">
                          {match.player1.name}
                        </span>
                        <span className="text-2xl font-black text-primary font-mono tabular-nums">
                          {match.player1.currentScore}
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-0.5">
                        <div className="px-2 py-0.5 rounded-md bg-foreground/10 text-xs font-mono font-black">
                          {match.player1.gamesWon} - {match.player2.gamesWon}
                        </div>
                        <span className="text-[9px] font-bold text-foreground/40 uppercase">Games</span>
                      </div>

                      <div className="flex flex-col items-center gap-1 max-w-[100px]">
                        <span className="font-bold text-xs uppercase text-center line-clamp-1">
                          {match.player2.name}
                        </span>
                        <span className="text-2xl font-black text-foreground font-mono tabular-nums">
                          {match.player2.currentScore}
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/home/live-score/${match.matchUuid}`}
                      className="w-full py-2.5 bg-red-500 text-white rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all"
                    >
                      <span>Watch Live Stream &amp; Scoring</span>
                      <Tv className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Mobile Finished Results Feed */}
          {!loading && activeTab === 'finished' && (
            <div className="space-y-3.5 animate-in fade-in duration-300">
              {displayedFinishedMatches.length === 0 ? (
                <div
                  className="rounded-2xl border p-8 text-center space-y-2 shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <Trophy className="w-10 h-10 text-foreground/30 mx-auto" />
                  <p className="text-sm font-black uppercase text-foreground">No Results Found</p>
                  <p className="text-xs text-foreground/60 max-w-xs mx-auto">
                    Completed tournament scorecards will be listed here.
                  </p>
                </div>
              ) : (
                displayedFinishedMatches.map((match) => (
                  <Link
                    key={match.id || match.matchUuid}
                    href={`/home/live-score/${match.matchUuid}`}
                    className="block p-4 rounded-2xl border space-y-3 shadow-xs hover:border-primary/40 transition-all"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between text-xs text-foreground/50">
                      <span className="font-bold truncate max-w-[200px]">{match.tournament}</span>
                      <span className="font-mono">{match.court}</span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-sm font-bold truncate ${
                            match.player1.isWinner ? 'text-primary font-black' : 'text-foreground'
                          }`}
                        >
                          {match.player1.name} {match.player1.isWinner ? '🏆' : ''}
                        </span>
                        <span className="font-mono font-bold text-sm text-foreground">
                          {match.player1.gamesWon}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span
                          className={`text-sm font-bold truncate ${
                            match.player2.isWinner ? 'text-primary font-black' : 'text-foreground'
                          }`}
                        >
                          {match.player2.name} {match.player2.isWinner ? '🏆' : ''}
                        </span>
                        <span className="font-mono font-bold text-sm text-foreground">
                          {match.player2.gamesWon}
                        </span>
                      </div>
                    </div>

                    {match.gamesList.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-foreground/5">
                        <span className="text-[10px] font-bold text-foreground/40 uppercase">Sets:</span>
                        {match.gamesList.map((g: any, gIdx: number) => (
                          <span
                            key={gIdx}
                            className="px-1.5 py-0.2 rounded bg-surface border border-foreground/10 text-[10px] font-mono font-bold"
                          >
                            {g.scoreA ?? 0}-{g.scoreB ?? 0}
                          </span>
                        ))}
                      </div>
                    )}
                  </Link>
                ))
              )}
            </div>
          )}
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
             - STYLISH COURTSIDE LIVE RADAR COCKPIT
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen pb-20 bg-background">
        {/* ── 1. Desktop Compact Editorial Header + Search Console (Unified with Venues, Academies & Tournaments) ── */}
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
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-error/10 border border-error/25 text-error text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                  <span>Courtside Match Radar</span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                  Live Match Arena &amp; <span className="text-primary">Scoresheets</span>
                </h1>
                <p className="text-sm text-text-muted leading-relaxed">
                  Track real-time point-by-point scoring, set rallies, umpire decisions, and verified match scorecards.
                </p>
              </div>

              {/* 2 Compact Highlight Pills (Matching Venues, Academies & Tournaments) */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-2xl bg-card border border-border/80 flex items-center gap-2.5 shadow-xs">
                  <Zap className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <div className="text-xs font-black text-foreground leading-tight">Auto Radar</div>
                    <div className="text-[10.5px] text-text-muted">5s live polling</div>
                  </div>
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-card border border-border/80 flex items-center gap-2.5 shadow-xs">
                  <Trophy className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <div className="text-xs font-black text-foreground leading-tight">Official Scores</div>
                    <div className="text-[10.5px] text-text-muted">Verified scorecards</div>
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
                  placeholder="Search player, tournament, or court..."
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
                onClick={() => setActiveTab(activeTab === 'live' ? 'finished' : 'live')}
                className={`h-11 px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                  activeTab === 'live'
                    ? 'bg-error text-white border-error shadow-xs'
                    : 'bg-surface border-border/80 text-foreground/80 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${activeTab === 'live' ? '' : 'text-error'} ${displayedLiveMatches.length > 0 ? 'animate-pulse' : ''}`} />
                <span>Live Now</span>
                {displayedLiveMatches.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                      activeTab === 'live' ? '' : 'bg-error/15 text-error'
                    }`}
                    style={
                      activeTab === 'live'
                        ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                        : undefined
                    }
                  >
                    {displayedLiveMatches.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-6 space-y-6">
          {/* ── 2. Clean Tab Bar & Scrolling/Grid Switcher ── */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab('live')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 border ${
                  activeTab === 'live'
                    ? 'bg-error text-white border-error shadow-xs'
                    : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${displayedLiveMatches.length > 0 ? 'animate-pulse' : ''}`} />
                <span>Live Matches</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md font-bold leading-none ${
                    activeTab === 'live' ? '' : 'bg-surface text-text-muted'
                  }`}
                  style={
                    activeTab === 'live'
                      ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                      : undefined
                  }
                >
                  {displayedLiveMatches.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('finished')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 border ${
                  activeTab === 'finished'
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Completed Results</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md font-bold leading-none ${
                    activeTab === 'finished'
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-surface text-text-muted'
                  }`}
                >
                  {displayedFinishedMatches.length}
                </span>
              </button>

              {liveAuctions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('auctions')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 border ${
                    activeTab === 'auctions'
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <Gavel className="w-3.5 h-3.5" />
                  <span>Live Auctions</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md font-bold leading-none ${
                      activeTab === 'auctions'
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-surface text-text-muted'
                    }`}
                  >
                    {liveAuctions.length}
                  </span>
                </button>
              )}
            </div>

            {/* Right: Scroll Arrows + Scrolling/Grid Switcher */}
            <div className="flex items-center gap-2 shrink-0">
              {desktopViewMode === 'scroll' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollDesktopRail('left')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollDesktopRail('right')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll right"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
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

          {/* ── 3. Desktop Main Content Feed ── */}
          <main className="space-y-8">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-[270px] rounded-2xl bg-card border border-border/70 animate-pulse" />
                ))}
              </div>
            ) : activeTab === 'live' ? (
              <div className="space-y-6">
                {/* Live Auctions Banner if any */}
                {liveAuctions.map((champ) => (
                  <div
                    key={champ.championshipUuid}
                    className="rounded-2xl border border-error/35 bg-card p-5 shadow-xs flex items-center justify-between gap-4 flex-wrap"
                  >
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error/10 border border-error/25 text-error text-[10px] font-black uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                        Live Auction Broadcasting
                      </span>
                      <h3 className="text-base font-black text-foreground">{champ.name}</h3>
                      <p className="text-xs text-text-muted">
                        {champ.location || champ.venue || 'Championship Arena'} · Squad Bidding Floor
                      </p>
                    </div>

                    <Link
                      href={`/home/team-championship/${champ.championshipUuid}/auction`}
                      className="h-10 px-5 rounded-xl bg-error text-white font-black text-xs inline-flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
                    >
                      <Gavel className="w-3.5 h-3.5" />
                      <span>Enter Auction Floor</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}

                {displayedLiveMatches.length > 0 ? (
                  <div
                    ref={desktopRailRef}
                    className={
                      desktopViewMode === 'scroll'
                        ? 'flex items-stretch gap-5 overflow-x-auto pb-3 snap-x scroll-px-6 hide-scrollbar'
                        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                    }
                  >
                    {displayedLiveMatches.map((match) => (
                      <div
                        key={match.id || match.matchUuid}
                        className={`${
                          desktopViewMode === 'scroll' ? 'w-[370px] lg:w-[390px] shrink-0 snap-start' : 'w-full'
                        } rounded-2xl border border-error/35 bg-card overflow-hidden flex flex-col justify-between shadow-xs hover:border-error/60 hover:-translate-y-0.5 transition-all`}
                      >
                        <div className="p-5 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-error/10 text-error border border-error/25 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                              Live · {match.status}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-surface border border-border/80 text-[10.5px] font-bold text-text-muted truncate max-w-[140px]">
                              {match.court}
                            </span>
                          </div>

                          <div className="space-y-0.5">
                            <h3 className="text-sm font-black text-foreground truncate">{match.tournament}</h3>
                            <p className="text-[11px] font-semibold text-text-muted truncate">{match.category}</p>
                          </div>

                          <div className="p-4 rounded-xl bg-surface border border-border/70 flex items-center justify-between gap-3">
                            <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0 text-center">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm border"
                                style={{
                                  backgroundColor: 'var(--athlon-primary-soft)',
                                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                                  color: 'var(--athlon-primary)',
                                }}
                              >
                                {match.player1.avatar}
                              </div>
                              <span className="text-xs font-bold text-foreground line-clamp-1">
                                {match.player1.name}
                              </span>
                              <span className="text-2xl font-black text-primary tabular-nums leading-none">
                                {match.player1.currentScore}
                              </span>
                            </div>

                            <div className="flex flex-col items-center gap-1 shrink-0 px-2">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Sets</span>
                              <div className="px-2.5 py-1 rounded-lg bg-card border border-border/80 text-xs font-mono font-black text-foreground">
                                {match.player1.gamesWon} - {match.player2.gamesWon}
                              </div>
                            </div>

                            <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0 text-center">
                              <div className="w-10 h-10 rounded-xl bg-card border border-border/80 flex items-center justify-center font-black text-foreground text-sm">
                                {match.player2.avatar}
                              </div>
                              <span className="text-xs font-bold text-foreground line-clamp-1">
                                {match.player2.name}
                              </span>
                              <span className="text-2xl font-black text-foreground tabular-nums leading-none">
                                {match.player2.currentScore}
                              </span>
                            </div>
                          </div>

                          {match.gamesList.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] text-text-muted">
                              <span className="font-bold uppercase tracking-wider text-[10px]">Sets:</span>
                              {match.gamesList.map((g: any, gIdx: number) => (
                                <span
                                  key={gIdx}
                                  className="px-2 py-0.5 rounded-md bg-surface border border-border/70 font-mono font-bold text-foreground/85"
                                >
                                  {g.scoreA ?? 0}-{g.scoreB ?? 0}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="p-3.5 border-t border-border/60 bg-surface/50">
                          <Link
                            href={`/home/live-score/${match.matchUuid}`}
                            className="w-full h-10 bg-primary text-primary-foreground rounded-xl font-black text-xs flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
                          >
                            <Tv className="w-3.5 h-3.5" />
                            <span>Watch Live Stream &amp; Scoring</span>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-16 px-8 rounded-3xl border border-dashed border-border bg-card text-center flex flex-col items-center justify-center max-w-lg mx-auto shadow-xs space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-surface border border-border/80 flex items-center justify-center text-text-muted">
                      <Radio className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No Matches Currently Live</h3>
                      <p className="text-xs text-text-muted max-w-xs leading-relaxed">
                        Active scoreboards will stream here automatically once tournament rounds begin.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('finished')}
                      className="h-10 px-5 rounded-xl text-xs font-black bg-primary text-primary-foreground hover:brightness-110 transition-all cursor-pointer"
                    >
                      View Completed Results ({displayedFinishedMatches.length})
                    </button>
                  </div>
                )}
              </div>
            ) : activeTab === 'finished' ? (
              displayedFinishedMatches.length > 0 ? (
                <div
                  ref={desktopRailRef}
                  className={
                    desktopViewMode === 'scroll'
                      ? 'flex items-stretch gap-5 overflow-x-auto pb-3 snap-x scroll-px-6 hide-scrollbar'
                      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  }
                >
                  {displayedFinishedMatches.map((match) => (
                    <Link
                      key={match.id || match.matchUuid}
                      href={`/home/live-score/${match.matchUuid}`}
                      className={`${
                        desktopViewMode === 'scroll' ? 'w-[360px] lg:w-[380px] shrink-0 snap-start' : 'w-full'
                      } group rounded-2xl border border-border/80 bg-card overflow-hidden flex flex-col justify-between shadow-xs hover:border-primary/50 hover:-translate-y-0.5 transition-all`}
                    >
                      <div className="p-5 space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1"
                            style={{
                              backgroundColor: 'var(--athlon-primary-soft)',
                              color: 'var(--athlon-primary)',
                            }}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Final
                          </span>
                          <span className="text-[11px] font-semibold text-text-muted truncate max-w-[150px]">
                            {match.court}
                          </span>
                        </div>

                        <h3 className="text-sm font-black text-foreground truncate">{match.tournament}</h3>

                        <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span
                                className={`text-xs truncate ${
                                  match.player1.isWinner ? 'font-black text-foreground' : 'font-medium text-text-muted'
                                }`}
                              >
                                {match.player1.name}
                              </span>
                              {match.player1.isWinner && <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />}
                            </div>
                            <span
                              className={`text-sm font-black tabular-nums ${
                                match.player1.isWinner ? 'text-primary' : 'text-text-muted'
                              }`}
                            >
                              {match.player1.gamesWon}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span
                                className={`text-xs truncate ${
                                  match.player2.isWinner ? 'font-black text-foreground' : 'font-medium text-text-muted'
                                }`}
                              >
                                {match.player2.name}
                              </span>
                              {match.player2.isWinner && <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />}
                            </div>
                            <span
                              className={`text-sm font-black tabular-nums ${
                                match.player2.isWinner ? 'text-primary' : 'text-text-muted'
                              }`}
                            >
                              {match.player2.gamesWon}
                            </span>
                          </div>
                        </div>

                        {match.gamesList.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] text-text-muted">
                            <span className="font-bold uppercase tracking-wider text-[10px]">Sets:</span>
                            {match.gamesList.map((g: any, gIdx: number) => (
                              <span
                                key={gIdx}
                                className="px-2 py-0.5 rounded-md bg-surface border border-border/70 font-mono font-bold text-foreground/85"
                              >
                                {g.scoreA ?? 0}-{g.scoreB ?? 0}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="px-5 py-2.5 border-t border-border/60 bg-surface/50 flex items-center justify-between text-xs">
                        <span className="text-[11px] font-medium text-text-muted">Official Scorecard</span>
                        <span className="text-primary font-bold inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                          <span>View Details</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="py-16 px-8 rounded-3xl border border-dashed border-border bg-card text-center flex flex-col items-center justify-center max-w-lg mx-auto shadow-xs space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-surface border border-border/80 flex items-center justify-center text-text-muted">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-black text-foreground">No Completed Matches Found</h3>
                  <p className="text-xs text-text-muted max-w-xs leading-relaxed">
                    {searchQuery
                      ? `No finished matches matching "${searchQuery}".`
                      : 'Completed match summaries and verified scorecards will appear here.'}
                  </p>
                </div>
              )
            ) : (
              <div
                ref={desktopRailRef}
                className={
                  desktopViewMode === 'scroll'
                    ? 'flex items-stretch gap-5 overflow-x-auto pb-3 snap-x scroll-px-6 hide-scrollbar'
                    : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                }
              >
                {liveAuctions.map((champ) => (
                  <div
                    key={champ.championshipUuid}
                    className={`${
                      desktopViewMode === 'scroll' ? 'w-[360px] lg:w-[380px] shrink-0 snap-start' : 'w-full'
                    } rounded-2xl border border-error/35 bg-card p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-error/60 hover:-translate-y-0.5 transition-all`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-error/10 text-error border border-error/25 inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                          Auction Active
                        </span>
                        <span className="text-xs font-semibold text-text-muted">{champ.sport || 'Badminton'}</span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-base font-black text-foreground">{champ.name}</h3>
                        <p className="text-xs text-text-muted">
                          {champ.location || champ.venue || 'Championship Arena'}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/home/team-championship/${champ.championshipUuid}/auction`}
                      className="w-full h-10 bg-error text-white font-black text-xs rounded-xl inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
                    >
                      <Gavel className="w-3.5 h-3.5" />
                      <span>Enter Auction Room</span>
                    </Link>
                  </div>
                ))}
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

