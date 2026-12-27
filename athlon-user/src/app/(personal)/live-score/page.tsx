'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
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
  GraduationCap,
  Home,
  ArrowRight,
  X,
  Zap,
  Flame,
  Layers,
  RefreshCw,
  Gavel,
  LayoutGrid,
  Columns3,
} from 'lucide-react';
import Link from 'next/link';
import { ScoreService, LiveScore, isTournamentScore } from '@/lib/api/scores';
import { TeamChampionshipService, TeamChampionship } from '@/lib/api/teamChampionship';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import { AthlonLogo } from '@/components/common/AthlonLogo';
import { SportCardSkeletonBackground } from '@/components/common/SportCardSkeletonBackground';

export default function LiveScorePage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [activeTab, setActiveTab] = useState<'live' | 'finished'>('live');
  const [desktopViewMode, setDesktopViewMode] = useState<'scroll' | 'grid'>('scroll');
  const [liveScores, setLiveScores] = useState<LiveScore[]>([]);
  const [allScores, setAllScores] = useState<LiveScore[]>([]);
  const [liveAuctions, setLiveAuctions] = useState<TeamChampionship[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const liveTrackRef = useRef<HTMLDivElement>(null);
  const finishedTrackRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const amount = direction === 'left' ? -420 : 420;
      ref.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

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
      setLiveAuctions(champList.filter((c: TeamChampionship) => c.stage === 'AUCTION_STAGE' || c.stage === 'AUCTION_PAUSED'));
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to load live/finished scores', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScores();
    const interval = setInterval(fetchScores, 5000);
    return () => clearInterval(interval);
  }, []);

  // Helper parser for score objects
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

  // Sort matches in descending order (newest/latest first)
  const displayedLiveMatches = useMemo(() => {
    const filtered = filterBySearch(parsedLiveMatches);
    return [...filtered].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }, [parsedLiveMatches, searchQuery]);

  const displayedFinishedMatches = useMemo(() => {
    const filtered = filterBySearch(parsedFinishedMatches);
    return [...filtered].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }, [parsedFinishedMatches, searchQuery]);

  // Group finished matches by tournament in descending order
  const finishedMatchesByTournament = useMemo(() => {
    const groups: { [tournamentName: string]: typeof displayedFinishedMatches } = {};
    displayedFinishedMatches.forEach((match) => {
      const tName = match.tournament || 'Championship Tournament';
      if (!groups[tName]) {
        groups[tName] = [];
      }
      groups[tName].push(match);
    });

    // Sort matches within each tournament group in descending order
    Object.keys(groups).forEach((key) => {
      groups[key].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
    });

    return groups;
  }, [displayedFinishedMatches]);

  return (
    <div className="min-h-screen w-full bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - COMPACT & REFINED MOBILE EXPERIENCE
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-24 overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 bg-background/90 backdrop-blur-md border-b border-foreground/5 safe-header">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="p-1 -ml-1 text-foreground hover:text-primary transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-sm font-extrabold uppercase tracking-wider flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
              <span>Match Center</span>
            </h1>
          </div>

          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live Radar</span>
          </div>
        </header>

        <main className="w-full max-w-lg mx-auto px-4 flex flex-col gap-3.5 pt-3">
          {/* Search Bar for Mobile */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search matches, players, courts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-8 py-2 rounded-xl text-xs font-medium border bg-surface/60 backdrop-blur-sm placeholder:text-foreground/40 focus:outline-none focus:border-primary transition-all"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground text-xs p-0.5"
              >
                ✕
              </button>
            )}
          </div>

          {/* Segmented Control: Live Now vs Finished Results */}
          <div
            className="flex p-1 rounded-xl border grid grid-cols-2 gap-1 shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <button
              onClick={() => setActiveTab('live')}
              className={`py-2 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 ${activeTab === 'live'
                ? parsedLiveMatches.length > 0
                  ? 'bg-red-500 text-white shadow-sm shadow-red-500/20'
                  : 'bg-surface text-foreground border shadow-xs'
                : 'text-foreground/50 hover:text-foreground hover:bg-white/5'
                }`}
              style={{
                borderColor: activeTab === 'live' && parsedLiveMatches.length === 0 ? 'var(--athlon-border)' : undefined,
              }}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${parsedLiveMatches.length > 0 ? 'bg-red-400 animate-pulse' : 'bg-foreground/30'
                  }`}
              />
              <span>Live Now ({parsedLiveMatches.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('finished')}
              className={`py-2 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 ${activeTab === 'finished'
                ? 'bg-primary text-black shadow-sm shadow-primary/20'
                : 'text-foreground/50 hover:text-foreground hover:bg-white/5'
                }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Results ({parsedFinishedMatches.length})</span>
            </button>
          </div>

          {loading && (
            <div className="py-12 text-center text-foreground/50">
              <div className="w-7 h-7 border-3 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-2.5" />
              <p className="text-[11px] font-bold uppercase tracking-wider">Connecting to Match Radar...</p>
            </div>
          )}

          {/* Mobile LIVE TAB */}
          {!loading && activeTab === 'live' && (
            <div className="space-y-3.5 animate-in fade-in duration-300">
              {/* Live Player Auctions List */}
              {liveAuctions.map((champ) => (
                <section
                  key={champ.championshipUuid}
                  className="rounded-2xl border p-3.5 shadow-md space-y-2.5 relative overflow-hidden bg-gradient-to-br from-red-500/10 via-transparent to-transparent"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'rgba(239, 68, 68, 0.4)',
                    boxShadow: '0 4px 20px rgba(239, 68, 68, 0.1)',
                  }}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-rose-500 to-primary animate-pulse" />

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                      <span className="text-red-500 font-black text-[10.5px] uppercase tracking-wider">LIVE AUCTION FLOOR</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[8.5px] font-black uppercase">
                      BROADCASTING
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-foreground tracking-tight">{champ.name}</h3>
                    <p className="text-[10.5px] text-foreground/60 mt-0.5">
                      {champ.location || champ.venue || 'Badminton Championship'} • Squad Floor Draft &amp; Live Bids
                    </p>
                  </div>

                  <Link
                    href={`/home/team-championship/${champ.championshipUuid}/auction`}
                    className="w-full py-2 bg-gradient-to-r from-red-500 via-rose-500 to-primary text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-red-500/25 hover:brightness-110 active:scale-95 transition-all"
                  >
                    <Gavel className="w-3.5 h-3.5" />
                    <span>Enter Live Auction Floor</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </section>
              ))}

              {displayedLiveMatches.length === 0 && liveAuctions.length === 0 ? (
                <div
                  className="rounded-2xl border p-6 text-center space-y-3 relative overflow-hidden shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  {/* Subtle pulsing background radar ring */}
                  <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto relative">
                    <Radio className="w-6 h-6 animate-pulse" />
                    <span className="absolute inset-0 rounded-full border border-primary/30 animate-ping opacity-40" />
                  </div>

                  <div className="space-y-1 max-w-xs mx-auto">
                    <p className="text-sm font-black text-foreground tracking-tight">No Active Live Matches</p>
                    <p className="text-[11px] text-foreground/60 leading-relaxed">
                      Court umpire scoreboards and live streams will broadcast here in real-time as matches start.
                    </p>
                  </div>

                  {parsedFinishedMatches.length > 0 && (
                    <div className="pt-1">
                      <button
                        onClick={() => setActiveTab('finished')}
                        className="px-4 py-2 bg-primary text-black text-xs font-black rounded-xl shadow-md shadow-primary/20 hover:brightness-110 active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>View {parsedFinishedMatches.length} Match Results</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {displayedLiveMatches.map((match, idx) => (
                    <section
                      key={match.id || match.matchUuid || idx}
                      className="rounded-2xl border p-3.5 shadow-md space-y-2.5 relative overflow-hidden"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-pulse" />

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                          <span className="text-red-500 font-black text-[11px] tracking-wider">LIVE</span>
                          <span className="text-foreground/70 font-bold text-[11px]">{match.status}</span>
                        </div>
                        <span className="text-foreground/50 text-[11px] font-medium">{match.court}</span>
                      </div>

                      <div className="flex items-center justify-center">
                        <span className="px-2.5 py-0.5 bg-background rounded-full text-[9px] font-bold text-foreground/60 uppercase tracking-widest border border-foreground/5 text-center">
                          {match.tournament} • {match.category}
                        </span>
                      </div>

                      <div className="flex items-center justify-between px-2 py-1">
                        {/* Player 1 */}
                        <div className="flex flex-col items-center gap-1.5 max-w-[100px]">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-b from-primary to-transparent p-[2px]">
                            <div className="w-full h-full rounded-full bg-background border-2 border-transparent overflow-hidden flex items-center justify-center">
                              <span className="text-base font-black text-primary">{match.player1.avatar}</span>
                            </div>
                          </div>
                          <span className="font-bold text-[11px] tracking-wider uppercase text-center line-clamp-2 leading-tight">
                            {match.player1.name}
                          </span>
                          <span className="text-2xl font-black text-primary leading-none tabular-nums font-mono">
                            {match.player1.currentScore}
                          </span>
                        </div>

                        {/* VS & Games Won */}
                        <div className="flex flex-col items-center justify-center gap-1 shrink-0">
                          <div className="px-2.5 py-0.5 bg-white/5 rounded-full border border-white/10 text-[11px] font-black font-mono">
                            {match.player1.gamesWon} - {match.player2.gamesWon}
                          </div>
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-foreground/40">
                            Games
                          </span>
                        </div>

                        {/* Player 2 */}
                        <div className="flex flex-col items-center gap-1.5 max-w-[100px]">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-b from-white/20 to-transparent p-[2px]">
                            <div className="w-full h-full rounded-full bg-background border-2 border-transparent overflow-hidden flex items-center justify-center">
                              <span className="text-base font-black text-foreground">{match.player2.avatar}</span>
                            </div>
                          </div>
                          <span className="font-bold text-[11px] tracking-wider uppercase text-center line-clamp-2 leading-tight">
                            {match.player2.name}
                          </span>
                          <span className="text-2xl font-black text-foreground leading-none tabular-nums font-mono">
                            {match.player2.currentScore}
                          </span>
                        </div>
                      </div>

                      <Link
                        href={`/live-score/${match.matchUuid}`}
                        className="w-full py-2.5 bg-red-500 text-white rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-red-500/20 hover:scale-[1.01] active:scale-95 transition-all"
                      >
                        WATCH LIVE STREAM &amp; SCORING <Tv className="w-3.5 h-3.5" />
                      </Link>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mobile FINISHED TAB */}
          {!loading && activeTab === 'finished' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {displayedFinishedMatches.length === 0 ? (
                <div
                  className="rounded-2xl border border-dashed p-10 text-center"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <Trophy className="w-10 h-10 text-foreground/25 mx-auto mb-3" />
                  <p className="text-sm font-bold text-foreground mb-1">No Finished Matches Yet</p>
                  <p className="text-xs text-foreground/50 max-w-xs mx-auto">
                    Completed match summaries, final scores, and winner recaps will be listed here.
                  </p>
                </div>
              ) : (
                /* Grouped by Tournament - One horizontal scrolling track per tournament */
                <div className="space-y-6">
                  {Object.entries(finishedMatchesByTournament).map(([tournamentName, matches], tIdx) => (
                    <div key={tIdx} className="space-y-2.5">
                      {/* Tournament Header Strip */}
                      <div className="flex items-center justify-between px-0.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                            <Trophy className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xs font-black text-foreground truncate uppercase tracking-tight">
                              {tournamentName}
                            </h3>
                            <span className="text-[9.5px] font-bold text-foreground/50">
                              {matches.length} {matches.length === 1 ? 'match' : 'matches'} completed
                            </span>
                          </div>
                        </div>


                      </div>

                      {/* Horizontal Scrolling Match Results Track */}
                      <div className="flex items-stretch gap-3 overflow-x-auto pb-2 pt-0.5 snap-x scroll-px-3.5 hide-scrollbar -mx-4 px-4">
                        {matches.map((match, idx) => (
                          <Link
                            key={match.id || match.matchUuid || idx}
                            href={`/live-score/${match.matchUuid}`}
                            className="w-[82vw] sm:w-[310px] max-w-[330px] shrink-0 snap-start rounded-2xl border p-3.5 shadow-md flex flex-col justify-between transition-all hover:scale-[1.01] active:scale-[0.99] group relative overflow-hidden"
                            style={{
                              backgroundColor: 'var(--athlon-card)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            <SportCardSkeletonBackground sport={match.sport || match.category || 'Badminton'} />
                            {/* Top Accent line */}
                            <div className="h-[2px] w-full bg-primary absolute top-0 inset-x-0 z-10" />

                            <div className="space-y-2.5 relative z-10">
                              {/* Header: Category & Court */}
                              <div className="flex items-center justify-between text-[10px] gap-2 pt-0.5">
                                <span className="px-2 py-0.5 rounded-md font-bold bg-primary/10 text-primary border border-primary/20 truncate">
                                  {match.category}
                                </span>
                                <span className="text-foreground/50 font-bold truncate shrink-0">
                                  {match.court}
                                </span>
                              </div>

                              {/* Scores Pod */}
                              <div
                                className="p-2.5 rounded-xl border space-y-2"
                                style={{
                                  backgroundColor: 'var(--athlon-surface)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                {/* Team A */}
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-5 h-5 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-[10px] text-primary shrink-0">
                                      {match.player1.avatar}
                                    </div>
                                    <span
                                      className={`text-xs truncate ${match.player1.isWinner ? 'text-foreground font-black' : 'text-foreground/70 font-semibold'
                                        }`}
                                    >
                                      {match.player1.name}
                                    </span>
                                    {match.player1.isWinner && (
                                      <Trophy className="w-3 h-3 text-primary shrink-0" />
                                    )}
                                  </div>
                                  <span
                                    className={`text-xs font-black font-mono tabular-nums ${match.player1.isWinner ? 'text-primary' : 'text-foreground/50'
                                      }`}
                                  >
                                    {match.player1.gamesWon}
                                  </span>
                                </div>

                                {/* Team B */}
                                <div
                                  className="flex items-center justify-between gap-2 border-t pt-1.5"
                                  style={{ borderColor: 'var(--athlon-border)' }}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-5 h-5 rounded-md bg-white/5 border border-white/10 flex items-center justify-center font-bold text-[10px] text-foreground/70 shrink-0">
                                      {match.player2.avatar}
                                    </div>
                                    <span
                                      className={`text-xs truncate ${match.player2.isWinner ? 'text-foreground font-black' : 'text-foreground/70 font-semibold'
                                        }`}
                                    >
                                      {match.player2.name}
                                    </span>
                                    {match.player2.isWinner && (
                                      <Trophy className="w-3 h-3 text-primary shrink-0" />
                                    )}
                                  </div>
                                  <span
                                    className={`text-xs font-black font-mono tabular-nums ${match.player2.isWinner ? 'text-primary' : 'text-foreground/50'
                                      }`}
                                  >
                                    {match.player2.gamesWon}
                                  </span>
                                </div>
                              </div>

                              {/* Sets Breakdown */}
                              {match.gamesList.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap text-[9px] text-foreground/60">
                                  <span className="font-bold uppercase text-foreground/40">Sets:</span>
                                  {match.gamesList.map((g: any, gIdx: number) => (
                                    <span
                                      key={gIdx}
                                      className="px-1.5 py-0.2 rounded bg-black/40 border border-foreground/10 font-mono font-bold text-foreground/80"
                                    >
                                      {g.scoreA ?? 0}-{g.scoreB ?? 0}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Footer CTA */}
                            <div
                              className="flex items-center justify-between pt-2 border-t mt-2 text-[10px]"
                              style={{ borderColor: 'var(--athlon-border)' }}
                            >
                              <span className="text-[9px] font-black uppercase tracking-wider text-primary">
                                Final Result
                              </span>
                              <span className="font-bold text-primary flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                                Scorecard <ChevronRight className="w-3 h-3" />
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block bg-background">
        {/* Desktop Top Navbar (Unified across all desktop pages) */}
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
                className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-foreground/75 hover:text-foreground hover:bg-surface transition-all flex items-center gap-2"
              >
                <Trophy className="w-3.5 h-3.5 text-primary" />
                <span>Tournaments</span>
              </Link>

              <Link
                href="/live-score"
                className="px-4 py-2 rounded-xl text-[13px] font-bold bg-primary text-primary-foreground transition-all flex items-center gap-2 shadow-xs"
              >
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>Live Arena</span>
                {parsedLiveMatches.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
                )}
              </Link>
            </nav>

            {/* Right Action CTAs */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={isAuthenticated ? '/home' : '/login'}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-[13px] font-bold inline-flex items-center gap-1.5 hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
              >
                <span>{isAuthenticated ? 'Go to App' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          </div>
        </header>

        {/* Desktop Compact Editorial Header + Search Bar */}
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
                  <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
                  <span>Real-Time Courtside Radar</span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                  Live Match Arena &amp; <span className="text-primary">Scoresheets</span>
                </h1>
                <p className="text-sm lg:text-[15px] text-text-muted leading-relaxed">
                  Track point-by-point scoring, set rallies, umpire calls, and courtside streams across all active tournament matches in real time.
                </p>
              </div>

              {/* Right Quick Trust Cards */}
              <div className="hidden lg:flex items-center gap-2.5 shrink-0 pb-1">
                <div className="px-3.5 py-2.5 rounded-xl bg-card border border-border/80 flex items-center gap-2 shadow-xs">
                  <Zap className="w-4 h-4 text-primary shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-black text-foreground">5s Live Sync</div>
                    <div className="text-[10.5px] text-text-muted">Auto-updating scores</div>
                  </div>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-card border border-border/80 flex items-center gap-2 shadow-xs">
                  <Tv className="w-4 h-4 text-primary shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-black text-foreground">HD Streams</div>
                    <div className="text-[10.5px] text-text-muted">Courtside broadcasts</div>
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
                  placeholder="Search player, team, tournament, or court..."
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
                onClick={fetchScores}
                className="h-11 px-4 rounded-xl bg-surface border border-border/70 hover:border-primary/40 text-foreground text-[13px] font-bold inline-flex items-center gap-2 transition-all cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 text-primary" />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </section>

        {/* Sticky Tab & View Ribbon */}
        <div className="border-b border-border/70 bg-background/90 backdrop-blur-xl sticky top-[76px] z-40">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            {/* Left: Live vs Completed Tabs */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('live')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border inline-flex items-center gap-2 ${
                  activeTab === 'live'
                    ? 'bg-error text-white border-error shadow-xs'
                    : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${parsedLiveMatches.length > 0 ? 'animate-pulse' : ''}`} />
                <span>Live Matches</span>
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md leading-none ${
                    activeTab === 'live' ? '' : 'bg-surface text-text-muted'
                  }`}
                  style={
                    activeTab === 'live'
                      ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                      : undefined
                  }
                >
                  {parsedLiveMatches.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('finished')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border inline-flex items-center gap-2 ${
                  activeTab === 'finished'
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Completed Results</span>
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md ${
                    activeTab === 'finished' ? 'bg-primary-foreground/15 text-primary-foreground' : 'bg-surface text-text-muted'
                  }`}
                >
                  {parsedFinishedMatches.length}
                </span>
              </button>
            </div>

            {/* Right: Scrolling/Grid Switcher + Scroll Arrows */}
            <div className="flex items-center gap-2.5 shrink-0">
              {desktopViewMode === 'scroll' && activeTab === 'live' && displayedLiveMatches.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollTrack(liveTrackRef, 'left')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll live matches left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTrack(liveTrackRef, 'right')}
                    className="w-8 h-8 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:text-primary flex items-center justify-center text-text-muted transition-all active:scale-95 cursor-pointer"
                    aria-label="Scroll live matches right"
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
        </div>

        {/* Desktop Main Content */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8 space-y-10">
          {/* Live Auctions Banner Rail (if any active) */}
          {activeTab === 'live' && liveAuctions.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-error/10 border border-error/25 flex items-center justify-center text-error shrink-0">
                  <Gavel className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-foreground tracking-tight">Live Player Auctions</h2>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-error/10 border border-error/25 text-error text-[10.5px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                      {liveAuctions.length} Live
                    </span>
                  </div>
                  <p className="text-xs text-text-muted">Active franchise bidding floors</p>
                </div>
              </div>

              <div className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x hide-scrollbar">
                {liveAuctions.map((champ) => (
                  <Link
                    key={champ.championshipUuid}
                    href={`/home/team-championship/${champ.championshipUuid}/auction`}
                    className="snap-start shrink-0 w-[360px] rounded-2xl border border-error/35 bg-card p-5 shadow-xs hover:border-error/60 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-error/10 text-error border border-error/25 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                        Live Auction
                      </span>
                      <span className="text-xs font-semibold text-text-muted">{champ.sport || 'Championship'}</span>
                    </div>
                    <h3 className="text-base font-black text-foreground line-clamp-1">{champ.name}</h3>
                    <span className="text-xs font-bold text-error inline-flex items-center gap-1">
                      <span>Enter Bidding Floor</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-[280px] rounded-2xl bg-card border border-border/70 animate-pulse" />
              ))}
            </div>
          ) : activeTab === 'live' ? (
            displayedLiveMatches.length === 0 ? (
              <div className="py-16 px-8 rounded-3xl border border-dashed border-border bg-card flex flex-col items-center justify-center text-center max-w-xl mx-auto shadow-xs space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-surface border border-border/80 flex items-center justify-center text-text-muted">
                  <Radio className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-foreground">No Active Live Matches</h3>
                  <p className="text-sm text-text-muted max-w-md leading-relaxed">
                    {searchQuery
                      ? `No live matches matched "${searchQuery}". Try clearing your search.`
                      : 'Real-time scores will stream here immediately once an umpire starts a match.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('finished')}
                  className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 transition-all cursor-pointer"
                >
                  View Completed Matches
                </button>
              </div>
            ) : (
              <div
                ref={liveTrackRef}
                className={
                  desktopViewMode === 'scroll'
                    ? 'flex items-stretch gap-5 overflow-x-auto pb-3 snap-x scroll-px-6 hide-scrollbar'
                    : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                }
              >
                {displayedLiveMatches.map((match, idx) => (
                  <div
                    key={match.id || match.matchUuid || idx}
                    className={`${
                      desktopViewMode === 'scroll' ? 'w-[370px] lg:w-[390px] shrink-0 snap-start' : 'w-full'
                    } group rounded-2xl border border-error/35 bg-card overflow-hidden flex flex-col justify-between shadow-xs hover:border-error/60 hover:-translate-y-0.5 transition-all`}
                  >
                    <div className="p-5 space-y-4">
                      {/* Top Header Strip */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-error/10 text-error text-[10px] font-black uppercase tracking-wider border border-error/25 inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                          Live · {match.status}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-surface border border-border/80 text-[10.5px] font-bold text-text-muted truncate max-w-[140px]">
                          {match.court}
                        </span>
                      </div>

                      {/* Tournament & Category */}
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-black text-foreground truncate">{match.tournament}</h3>
                        <p className="text-[11px] font-semibold text-text-muted truncate">{match.category}</p>
                      </div>

                      {/* Head-to-Head Scoreboard Pod */}
                      <div className="p-4 rounded-xl bg-surface border border-border/70 flex items-center justify-between gap-3">
                        {/* Player 1 */}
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

                        {/* Sets Meter */}
                        <div className="flex flex-col items-center justify-center gap-1 px-2 shrink-0">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Sets</span>
                          <div className="px-2.5 py-1 rounded-lg bg-card border border-border/80 font-mono font-black text-xs text-foreground">
                            {match.player1.gamesWon} - {match.player2.gamesWon}
                          </div>
                        </div>

                        {/* Player 2 */}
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
                    </div>

                    {/* Bottom Action CTA */}
                    <div className="p-3.5 border-t border-border/60 bg-surface/50">
                      <Link
                        href={`/live-score/${match.matchUuid}`}
                        className="w-full h-10 bg-primary text-primary-foreground rounded-xl font-black text-xs flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
                      >
                        <Tv className="w-3.5 h-3.5" />
                        <span>Watch Live Stream &amp; Scoring</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : displayedFinishedMatches.length === 0 ? (
            <div className="py-16 px-8 rounded-3xl border border-dashed border-border bg-card flex flex-col items-center justify-center text-center max-w-xl mx-auto shadow-xs space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-surface border border-border/80 flex items-center justify-center text-text-muted">
                <Trophy className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-foreground">No Finished Matches Yet</h3>
                <p className="text-sm text-text-muted max-w-md leading-relaxed">
                  {searchQuery
                    ? `No finished matches matched "${searchQuery}". Try clearing your search.`
                    : 'Completed match summaries and verified scorecards will appear here.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('live')}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 transition-all cursor-pointer"
              >
                Check Live Matches
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {Object.entries(finishedMatchesByTournament).map(([tournamentName, matches], tIdx) => (
                <section key={tIdx} className="space-y-4">
                  {/* Tournament Group Header */}
                  <div className="flex items-center justify-between gap-4">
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
                          <h3 className="text-base font-black text-foreground tracking-tight">
                            {tournamentName}
                          </h3>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted tabular-nums">
                            {matches.length}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          {matches.length} {matches.length === 1 ? 'match' : 'matches'} completed
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Scrolling Rail (default) OR Grid View */}
                  <div
                    className={
                      desktopViewMode === 'scroll'
                        ? 'flex items-stretch gap-5 overflow-x-auto pb-2 snap-x scroll-px-6 hide-scrollbar'
                        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                    }
                  >
                    {matches.map((match, idx) => (
                      <Link
                        key={match.id || match.matchUuid || idx}
                        href={`/live-score/${match.matchUuid}`}
                        className={`${
                          desktopViewMode === 'scroll' ? 'w-[360px] lg:w-[380px] shrink-0 snap-start' : 'w-full'
                        } group rounded-2xl border border-border/80 bg-card overflow-hidden flex flex-col justify-between shadow-xs hover:border-primary/50 hover:-translate-y-0.5 transition-all relative`}
                      >
                        <SportCardSkeletonBackground sport={match.sport || match.category || 'Badminton'} />

                        <div className="p-5 space-y-3.5 relative z-10">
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
                            <span className="text-[11px] font-semibold text-text-muted truncate max-w-[170px]">
                              {match.category}{match.court ? ` · ${match.court}` : ''}
                            </span>
                          </div>

                          {/* Score Rows */}
                          <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div
                                  className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0"
                                  style={{
                                    backgroundColor: 'var(--athlon-primary-soft)',
                                    color: 'var(--athlon-primary)',
                                  }}
                                >
                                  {match.player1.avatar}
                                </div>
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
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="w-7 h-7 rounded-lg bg-card border border-border/80 flex items-center justify-center font-bold text-xs text-text-muted shrink-0">
                                  {match.player2.avatar}
                                </div>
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

                          {/* Set Breakdown Chips */}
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

                        <div className="px-5 py-2.5 border-t border-border/60 bg-surface/50 flex items-center justify-between text-xs relative z-10">
                          <span className="text-[11px] font-medium text-text-muted">Match Summary</span>
                          <span className="text-primary font-bold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            <span>View Scorecard</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>

        {/* Desktop Editorial Footer (Unified across all desktop pages) */}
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
              <p>Real-time tournament radar and scoring engine.</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
