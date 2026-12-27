'use client';

import React, { useState, useEffect, useRef, use, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Activity,
  Shield,
  Trophy,
  User,
  MapPin,
  Calendar,
  Clock,
  RefreshCcw,
  Sparkles,
  Zap,
  Radio,
  ChevronRight,
  Feather,
  Volume2,
  VolumeX,
  BarChart3,
  TrendingUp,
  CheckCircle2,
  Crown,
  Target,
  Timer,
  Percent,
  Home,
  Building2,
  Tv,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import { ScoreService, LiveScore } from '@/lib/api/scores';
import { MatchService, Match } from '@/lib/api/matches';
import { TournamentService, RegistrationService, Registration } from '@/lib/api/tournaments';
import { UserService } from '@/lib/api/user';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { AthlonLogo } from '@/components/common/AthlonLogo';

export default function LiveScoreDetailPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = use(params);
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [scoreData, setScoreData] = useState<LiveScore | null>(null);
  const [matchDetails, setMatchDetails] = useState<Match | null>(null);
  const [playerPhotoMap, setPlayerPhotoMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const lastAnnouncedCallRef = useRef<string | null>(null);

  useEffect(() => {
    let numericMatchId: number | null = null;

    const fetchState = () => {
      ScoreService.getState(matchId)
        .then((res: any) => {
          if (res && res.data) {
            setScoreData(res.data);
          } else {
            return ScoreService.getAll().then((allRes: any) => {
              if (allRes && allRes.data) {
                const byUuid = allRes.data.find((s: any) => s.matchUuid === matchId);
                const byId = numericMatchId
                  ? allRes.data.find((s: any) => s.matchId === numericMatchId)
                  : null;
                const found = byUuid || byId || null;
                if (found) setScoreData(found);
              }
            });
          }
        })
        .catch(() => {
          ScoreService.getAll()
            .then((allRes: any) => {
              if (allRes && allRes.data) {
                const byUuid = allRes.data.find((s: any) => s.matchUuid === matchId);
                const byId = numericMatchId
                  ? allRes.data.find((s: any) => s.matchId === numericMatchId)
                  : null;
                if (byUuid || byId) setScoreData(byUuid || byId);
              }
            })
            .catch(() => {});
        })
        .finally(() => setLoading(false));

      MatchService.getById(matchId)
        .then((res: any) => {
          if (res && res.data) {
            setMatchDetails(res.data);
            if (res.data.id) numericMatchId = res.data.id;
          }
        })
        .catch(() => {});
    };

    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [matchId]);

  // Fetch real player profile photos from tournament registrations
  const tourIdFromMatch = matchDetails?.tournamentId || (scoreData?.scoreMeta?.config?.tournamentId as number | undefined);
  const tourUuidFromMatch = matchDetails?.tournamentUuid || (scoreData?.scoreMeta?.config?.tournamentUuid as string | undefined);

  useEffect(() => {
    let cancelled = false;
    const loadPlayerPhotos = async () => {
      try {
        let resolvedTourId = typeof tourIdFromMatch === 'number' && !isNaN(tourIdFromMatch) ? tourIdFromMatch : undefined;
        if (!resolvedTourId && tourUuidFromMatch) {
          const tRes = await TournamentService.getById(tourUuidFromMatch).catch(() => null);
          const tid = tRes?.data?.tournamentId ?? (tRes?.data as any)?.id;
          if (tid) resolvedTourId = tid;
        }
        if (!resolvedTourId) return;

        const regRes = await RegistrationService.getByTournament(resolvedTourId).catch(() => ({ data: [] as Registration[] }));
        const regs = Array.isArray(regRes?.data) ? regRes.data : [];
        if (regs.length === 0 || cancelled) return;

        // Prioritize the registrations belonging to Team A / Team B of this match
        const matchRegIds = new Set(
          [
            matchDetails?.teamARegistrationId,
            matchDetails?.teamBRegistrationId,
            matchDetails?.teamAId,
            matchDetails?.teamBId,
          ].filter((v): v is number => typeof v === 'number')
        );
        const matchRegUuids = new Set(
          [matchDetails?.teamARegistrationUuid, matchDetails?.teamBRegistrationUuid].filter(
            (v): v is string => Boolean(v)
          )
        );

        const targetRegs = regs.filter(
          (r) =>
            (r.id && matchRegIds.has(r.id)) ||
            (r.registrationUuid && matchRegUuids.has(r.registrationUuid)) ||
            (r.uuid && matchRegUuids.has(r.uuid))
        );
        const regsToScan = targetRegs.length > 0 ? targetRegs : regs;

        const resolved: Record<string, string> = {};
        const phoneLookups: Array<{ key: string; phone: string }> = [];

        regsToScan.forEach((reg) => {
          reg.players?.forEach((p: any) => {
            const clean = (p.playerName || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
            if (!clean) return;
            const key = clean.toLowerCase();

            const direct =
              p.photo ||
              p.photoUrl ||
              p.avatar ||
              p.profilePic ||
              p.userPhoto ||
              p.image ||
              p.profileImage;

            if (direct) {
              resolved[key] =
                direct.startsWith('http') || direct.startsWith('data:') || direct.startsWith('/')
                  ? direct
                  : UserService.getPhotoUrl(direct);
            } else if (p.phoneNumber) {
              phoneLookups.push({ key, phone: p.phoneNumber });
            }
          });
        });

        if (phoneLookups.length > 0) {
          await Promise.all(
            phoneLookups.map(async ({ key, phone }) => {
              try {
                const uRes = await UserService.getUserByPhone(phone);
                if (uRes?.data?.photo) {
                  resolved[key] = UserService.getPhotoUrl(uRes.data.photo);
                }
              } catch {
                // ignore lookup failure
              }
            })
          );
        }

        if (!cancelled && Object.keys(resolved).length > 0) {
          setPlayerPhotoMap((prev) => ({ ...prev, ...resolved }));
        }
      } catch (err) {
        console.error('Failed to resolve live-score player photos:', err);
      }
    };

    if (tourIdFromMatch || tourUuidFromMatch) {
      loadPlayerPhotos();
    }
    return () => {
      cancelled = true;
    };
  }, [
    tourIdFromMatch,
    tourUuidFromMatch,
    matchDetails?.teamARegistrationId,
    matchDetails?.teamBRegistrationId,
    matchDetails?.teamARegistrationUuid,
    matchDetails?.teamBRegistrationUuid,
    matchDetails?.teamAId,
    matchDetails?.teamBId,
  ]);

  const resolvePlayerAvatar = (rawName?: string): string => {
    const cleaned = (rawName || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (cleaned) {
      const exact = playerPhotoMap[cleaned.toLowerCase()];
      if (exact) return exact;
    }
    return `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleaned || 'Player')}&backgroundColor=0ea5e9,10b981,8b5cf6,f59e0b`;
  };

  const meta = scoreData?.scoreMeta || {};
  const config = meta.config || {};
  const games = meta.games || [];
  const currentGameIndex = meta.currentGameIndex || 0;
  const currentGame = games[currentGameIndex] || {};

  // Match finished detection
  const isMatchFinished =
    meta.isFinal === true ||
    (meta.matchWinner !== undefined && meta.matchWinner !== null) ||
    games.some((g: any) => g.isGameOver && !games.some((gg: any) => !gg.isGameOver && gg !== g));
  const matchWinner = meta.matchWinner; // 'A' or 'B'

  const teamAName =
    config.teamAName || matchDetails?.teamAName || (config.teamA ? config.teamA.join(' & ') : 'Team A');
  const teamBName =
    config.teamBName || matchDetails?.teamBName || (config.teamB ? config.teamB.join(' & ') : 'Team B');
  const tournamentName = config.tournamentName || matchDetails?.tournamentName || 'Tournament Match';
  const courtName =
    config.courtName || matchDetails?.courtName || (matchDetails?.courtId ? `Court ${matchDetails.courtId}` : 'Court 1');
  const category = config.category || matchDetails?.tournamentType || 'Doubles';
  const sportType = config.sportType || matchDetails?.sportType || 'Badminton';

  const posA = currentGame.posA || { left: 0, right: 1 };
  const posB = currentGame.posB || { left: 0, right: 1 };
  const currentServer = currentGame.currentServer || 'A';
  const scoreA = currentGame.scoreA || 0;
  const scoreB = currentGame.scoreB || 0;

  const isServeA = currentServer === 'A';
  const isServeB = currentServer === 'B';
  const serveFromRightA = isServeA && scoreA % 2 === 0;
  const serveFromLeftA = isServeA && scoreA % 2 !== 0;
  const serveFromRightB = isServeB && scoreB % 2 === 0;
  const serveFromLeftB = isServeB && scoreB % 2 !== 0;

  const receiveRightB = isServeA && scoreA % 2 === 0;
  const receiveLeftB = isServeA && scoreA % 2 !== 0;
  const receiveRightA = isServeB && scoreB % 2 === 0;
  const receiveLeftA = isServeB && scoreB % 2 !== 0;

  const teamAPlayers =
    config.teamA && config.teamA.length > 0
      ? config.teamA
      : matchDetails?.teamAName
      ? matchDetails.teamAName.split(/\s*&\s*/)
      : ['Player 1 (A)', 'Player 2 (A)'];
  const teamBPlayers =
    config.teamB && config.teamB.length > 0
      ? config.teamB
      : matchDetails?.teamBName
      ? matchDetails.teamBName.split(/\s*&\s*/)
      : ['Player 1 (B)', 'Player 2 (B)'];

  const playerALeft = posA.left !== null && posA.left !== undefined ? teamAPlayers[posA.left] : teamAPlayers[0];
  const playerARight =
    posA.right !== null && posA.right !== undefined ? teamAPlayers[posA.right] : teamAPlayers[1] || teamAPlayers[0];
  const playerBLeft = posB.left !== null && posB.left !== undefined ? teamBPlayers[posB.left] : teamBPlayers[0];
  const playerBRight =
    posB.right !== null && posB.right !== undefined ? teamBPlayers[posB.right] : teamBPlayers[1] || teamBPlayers[0];

  const setsWonA = games.filter((g: any) => g.winner === 'A').length;
  const setsWonB = games.filter((g: any) => g.winner === 'B').length;

  // ── Analytics computation ─────────────────────────────────────────────────
  const totalRallyTimeMs = games.reduce((acc: number, g: any) => acc + (g.totalRallyTimeMs || 0), 0);
  const totalPointsA = games.reduce((acc: number, g: any) => acc + (g.scoreA || 0), 0);
  const totalPointsB = games.reduce((acc: number, g: any) => acc + (g.scoreB || 0), 0);
  const totalPoints = totalPointsA + totalPointsB;
  const winPctA = totalPoints > 0 ? Math.round((totalPointsA / totalPoints) * 100) : 0;
  const winPctB = 100 - winPctA;

  const maxContinuousA = Math.max(...games.map((g: any) => g.maxContinuousPointsA || 0), 0);
  const maxContinuousB = Math.max(...games.map((g: any) => g.maxContinuousPointsB || 0), 0);

  const avgRallyMs = totalPoints > 0 ? Math.round(totalRallyTimeMs / totalPoints) : 0;
  const formatMs = (ms: number) => {
    if (!ms || ms === 0) return '—';
    const s = Math.round(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}m ${rem}s`;
  };

  const winnerName = matchWinner === 'A' ? teamAName : matchWinner === 'B' ? teamBName : null;
  const loserName = matchWinner === 'A' ? teamBName : matchWinner === 'B' ? teamAName : null;

  let serverFullName = '';
  let receiverFullName = '';
  if (isServeA) {
    if (scoreA % 2 === 0) {
      serverFullName = playerARight;
      receiverFullName = playerBRight;
    } else {
      serverFullName = playerALeft;
      receiverFullName = playerBLeft;
    }
  } else {
    if (scoreB % 2 === 0) {
      serverFullName = playerBRight;
      receiverFullName = playerARight;
    } else {
      serverFullName = playerBLeft;
      receiverFullName = playerALeft;
    }
  }

  const generateUmpireCall = () => {
    if (!scoreData || !games.length || isMatchFinished) return '';
    if (scoreA === 0 && scoreB === 0) {
      return `${serverFullName || teamAName} to serve ${receiverFullName || teamBName}. Love all. Play.`;
    }
    const serverScore = isServeA ? scoreA : scoreB;
    const receiverScore = isServeA ? scoreB : scoreA;
    let call = `${serverFullName || 'Server'} to ${receiverFullName || 'Receiver'}. `;
    const ptBreak = config.pointBreak || 21;
    const isGamePointServer = serverScore >= ptBreak - 1 && serverScore > receiverScore;
    const isGamePointReceiver = receiverScore >= ptBreak - 1 && receiverScore > serverScore;
    const cap = ptBreak === 21 ? 30 : ptBreak === 15 ? 21 : 30;
    const isCapPoint = serverScore === cap - 1 && receiverScore === cap - 1;
    const hasGamePoint = isGamePointServer || isGamePointReceiver || isCapPoint;
    if (hasGamePoint) {
      const winningTeam = isGamePointServer
        ? currentServer
        : isGamePointReceiver
        ? currentServer === 'A'
          ? 'B'
          : 'A'
        : null;
      let isMatchPoint = false;
      const requiredWins = Math.ceil((config.bestOfSets || 3) / 2);
      if (winningTeam) {
        const winsWinningTeam = games.filter((g: any) => g.winner === winningTeam).length;
        if (winsWinningTeam + 1 >= requiredWins) isMatchPoint = true;
      } else if (isCapPoint) {
        if (setsWonA + 1 >= requiredWins || setsWonB + 1 >= requiredWins) isMatchPoint = true;
      }
      call += isMatchPoint ? 'Match point. ' : 'Game point. ';
    }
    if (serverScore === receiverScore) call += `${serverScore} all`;
    else call += `${serverScore} - ${receiverScore}`;
    return call;
  };

  const umpireCall = generateUmpireCall();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (!isMuted && umpireCall) {
        if (lastAnnouncedCallRef.current !== umpireCall) {
          lastAnnouncedCallRef.current = umpireCall;
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(umpireCall);
          utterance.rate = 1.0;
          utterance.pitch = 1.0;
          window.speechSynthesis.speak(utterance);
        }
      } else if (isMuted) {
        lastAnnouncedCallRef.current = null;
        window.speechSynthesis.cancel();
      }
    }
  }, [umpireCall, isMuted]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - EXACT PRESERVED MOBILE EXPERIENCE
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-24 overflow-y-auto">
        {/* ── Top Navbar with Safe Area Support ──────────────────────── */}
        <header className="safe-header sticky top-0 z-50 flex items-center justify-between px-4 py-3 bg-surface/90 backdrop-blur-xl border-b border-border/80 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => router.back()}
              className="p-2 -ml-2 rounded-xl text-foreground hover:text-primary hover:bg-white/5 active:scale-95 transition-all"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-black uppercase tracking-wider text-primary truncate">
                {tournamentName}
              </span>
              <span className="text-[10px] font-semibold text-text-muted flex items-center gap-1.5 truncate">
                <span>{courtName}</span>
                <span className="opacity-40">•</span>
                <span>{category}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {!isMatchFinished && (
              <button
                onClick={() => setIsMuted((prev) => !prev)}
                className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all active:scale-95 ${
                  !isMuted
                    ? 'bg-primary/20 text-primary border-primary/40 shadow-[0_0_12px_rgba(84,172,104,0.35)]'
                    : 'bg-surface/80 text-text-muted hover:text-foreground border-border'
                }`}
                aria-label={isMuted ? 'Unmute Voice Announcements' : 'Mute Voice Announcements'}
              >
                {!isMuted ? (
                  <Volume2 className="w-4 h-4 text-primary animate-pulse" />
                ) : (
                  <VolumeX className="w-4 h-4 text-text-muted" />
                )}
              </button>
            )}

            {isMatchFinished ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                <CheckCircle2 className="w-3 h-3" /> Finished
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-red-500/15 text-red-400 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.25)]">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> LIVE
              </span>
            )}
          </div>
        </header>

        <main className="max-w-xl mx-auto p-4 space-y-5">
          {loading ? (
            <div className="py-24 text-center text-text-muted space-y-4">
              <div className="relative w-12 h-12 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping" />
                <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
              </div>
              <p className="text-xs font-black uppercase tracking-widest text-primary">Loading Stadium Live Feed...</p>
            </div>
          ) : !scoreData ? (
            <div className="py-16 text-center space-y-5">
              <div className="w-20 h-20 rounded-3xl bg-surface/80 border border-border/80 flex items-center justify-center mx-auto shadow-xl">
                <Radio className="w-9 h-9 text-text-muted animate-pulse" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-black text-foreground tracking-tight">Scoring Not Started Yet</p>
                <p className="text-xs text-text-muted max-w-xs mx-auto">
                  The umpire hasn&apos;t started live scoring for this match.
                </p>
                <p className="text-[10px] text-text-muted/60 mt-1">
                  This page will automatically update in real-time when play begins.
                </p>
              </div>
              {matchDetails && (
                <div className="bg-surface/80 border border-border/80 rounded-2xl p-4 text-left mx-auto max-w-xs space-y-2.5 shadow-lg backdrop-blur-sm">
                  <div className="flex items-center gap-2 text-xs font-black text-foreground">
                    <Trophy className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    <span className="truncate">{matchDetails.teamAName || 'Team A'} vs {matchDetails.teamBName || 'Team B'}</span>
                  </div>
                  <p className="text-[10px] text-text-muted font-medium">
                    {matchDetails.tournamentName || 'Tournament Match'} • {matchDetails.sportType}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* ══════════════════════════════════════════════════════════
                  A. COMPLETED MATCH: Unified Championship Victory Arena
                 ══════════════════════════════════════════════════════════ */}
              {isMatchFinished ? (
                <section className="space-y-4 animate-in fade-in zoom-in-95 duration-500">
                  <div
                    className="rounded-3xl border shadow-sm overflow-hidden"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="p-4 sm:p-5 space-y-4">
                      {/* Top Result Header */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/12 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-[10px] font-black uppercase tracking-wider">
                          <Crown className="w-3.5 h-3.5" />
                          <span>Final Result</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider text-text-muted tabular-nums"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            {setsWonA}–{setsWonB} Sets
                          </span>
                          <span
                            className="px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider text-text-muted"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            Best of {config.bestOfSets || 3}
                          </span>
                        </div>
                      </div>

                      {/* Full-Width Two-Row Result Panels */}
                      <div className="space-y-2">
                        {[
                          {
                            key: 'A',
                            rawName: teamAName,
                            score: scoreA,
                            setsWon: setsWonA,
                            isWinner: matchWinner === 'A',
                            winBorder: 'border-primary/40 bg-primary/[0.06]',
                            scoreWinBox: 'bg-primary text-primary-foreground shadow-2xs',
                            winBadge: 'bg-primary/15 text-primary',
                          },
                          {
                            key: 'B',
                            rawName: teamBName,
                            score: scoreB,
                            setsWon: setsWonB,
                            isWinner: matchWinner === 'B',
                            winBorder: 'border-emerald-500/40 bg-emerald-500/[0.06]',
                            scoreWinBox: 'bg-emerald-500 text-white shadow-2xs',
                            winBadge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
                          },
                        ].map((side) => {
                          const cleanedName = side.rawName.replace(/\s*\([^)]*\)\s*$/, '').trim();
                          const players = cleanedName.split(/\s*(?:&|\/)\s*/).filter(Boolean);

                          return (
                            <div
                              key={side.key}
                              className={`rounded-2xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-all ${
                                side.isWinner ? side.winBorder : ''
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
                              {/* Left: Real Player Avatars + Full Names + Winner Badge */}
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="relative shrink-0">
                                  <div className="flex -space-x-2">
                                    {(players.length > 0 ? players.slice(0, 2) : [cleanedName]).map((p: string, idx: number) => (
                                      <div
                                        key={idx}
                                        className={`w-8 h-8 rounded-full overflow-hidden border-2 bg-surface shadow-2xs ${
                                          side.isWinner ? 'border-amber-400' : 'border-card'
                                        }`}
                                      >
                                        <img
                                          src={resolvePlayerAvatar(p)}
                                          alt={p}
                                          className="w-full h-full object-cover"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                  {side.isWinner && (
                                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-sm">
                                      <Crown className="w-2.5 h-2.5 fill-slate-950" />
                                    </span>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="space-y-0.5">
                                    {players.length > 1 ? (
                                      players.map((p: string, idx: number) => (
                                        <p
                                          key={idx}
                                          className={`text-[12.5px] font-black leading-tight truncate ${
                                            side.isWinner ? 'text-foreground' : 'text-foreground/75'
                                          }`}
                                        >
                                          {p}
                                        </p>
                                      ))
                                    ) : (
                                      <p
                                        className={`text-[13px] font-black leading-tight truncate ${
                                          side.isWinner ? 'text-foreground' : 'text-foreground/75'
                                        }`}
                                      >
                                        {cleanedName}
                                      </p>
                                    )}
                                  </div>
                                  {side.isWinner && (
                                    <div className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider ${side.winBadge}`}>
                                      <Trophy className="w-2.5 h-2.5" />
                                      <span>Winner</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Right: Compact Per-Set Score Columns (scales cleanly for 1, 2, or 3+ sets) */}
                              <div className="flex items-center gap-1.5 shrink-0">
                                {games.length > 0 ? (
                                  games.map((g: any, idx: number) => {
                                    const pts = side.key === 'A' ? g.scoreA : g.scoreB;
                                    const wonThisSet = g.winner === side.key;
                                    return (
                                      <div
                                        key={idx}
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-[13px] font-black tabular-nums ${
                                          wonThisSet ? side.scoreWinBox : 'text-foreground/70 border'
                                        }`}
                                        style={
                                          !wonThisSet
                                            ? {
                                                backgroundColor: 'var(--athlon-card)',
                                                borderColor: 'var(--athlon-border)',
                                              }
                                            : undefined
                                        }
                                      >
                                        {pts}
                                      </div>
                                    );
                                  })
                                ) : (
                                  <div
                                    className={`w-9 h-8 rounded-lg flex items-center justify-center font-mono text-sm font-black tabular-nums ${
                                      side.isWinner ? side.scoreWinBox : 'text-foreground/70 border'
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
                                    {side.score}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Victory Footer Ribbon */}
                    {winnerName && (
                      <div
                        className="px-4 py-2.5 border-t flex items-center justify-center gap-2 text-center"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border-subtle)',
                        }}
                      >
                        <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <p className="text-[11.5px] font-black text-foreground leading-snug">
                          {winnerName.replace(/\s*\([^)]*\)\s*$/, '').trim()} won the match
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              ) : (
                /* ══════════════════════════════════════════════════════════
                    B. LIVE ONGOING MATCH: Live Broadcast Scoreboard & Court
                   ══════════════════════════════════════════════════════════ */
                <section className="space-y-4">
                  {/* Live Broadcast Scoreboard Card */}
                  <div
                    className="relative rounded-3xl overflow-hidden border shadow-sm"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="p-4 sm:p-5 space-y-3.5">
                      {/* Top Match Status Header */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-wider shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                            Set {currentGameIndex + 1}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-text-muted tabular-nums">
                            Sets {setsWonA}–{setsWonB}
                          </span>
                        </div>
                        <span
                          className="text-[10px] font-black uppercase tracking-wider text-text-muted px-2.5 py-0.5 rounded-full border"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          Best of {config.bestOfSets || 3}
                        </span>
                      </div>

                      {/* Two-Row Full-Width Broadcast Team Score Panels */}
                      <div className="space-y-2">
                        {[
                          {
                            key: 'A',
                            rawName: teamAName,
                            score: scoreA,
                            setsWon: setsWonA,
                            isServing: isServeA,
                            accentBorder: 'border-primary/40 bg-primary/[0.06]',
                            scoreBoxActive: 'bg-primary text-primary-foreground shadow-sm shadow-primary/25',
                            dotColor: 'bg-primary',
                            serveText: 'text-primary',
                          },
                          {
                            key: 'B',
                            rawName: teamBName,
                            score: scoreB,
                            setsWon: setsWonB,
                            isServing: !isServeA,
                            accentBorder: 'border-emerald-500/40 bg-emerald-500/[0.06]',
                            scoreBoxActive: 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25',
                            dotColor: 'bg-emerald-500',
                            serveText: 'text-emerald-700 dark:text-emerald-400',
                          },
                        ].map((side) => {
                          const cleanedName = side.rawName.replace(/\s*\([^)]*\)\s*$/, '').trim();
                          const players = cleanedName.split(/\s*(?:&|\/)\s*/).filter(Boolean);

                          return (
                            <div
                              key={side.key}
                              className={`rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 transition-all ${
                                side.isServing ? side.accentBorder : ''
                              }`}
                              style={
                                !side.isServing
                                  ? {
                                      backgroundColor: 'var(--athlon-surface)',
                                      borderColor: 'var(--athlon-border-subtle)',
                                    }
                                  : undefined
                              }
                            >
                              {/* Left: Avatars + Full Player Names + Serving Pill */}
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="flex -space-x-2 shrink-0">
                                  {(players.length > 0 ? players.slice(0, 2) : [cleanedName]).map((p: string, idx: number) => (
                                    <div
                                      key={idx}
                                      className="w-8 h-8 rounded-full overflow-hidden border-2 border-card bg-surface shadow-2xs"
                                    >
                                      <img
                                        src={resolvePlayerAvatar(p)}
                                        alt={p}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  ))}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="space-y-0.5">
                                    {players.length > 1 ? (
                                      players.map((p: string, idx: number) => (
                                        <p
                                          key={idx}
                                          className="text-[13px] font-black text-foreground leading-tight truncate"
                                        >
                                          {p}
                                        </p>
                                      ))
                                    ) : (
                                      <p className="text-sm font-black text-foreground leading-tight truncate">
                                        {cleanedName}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 mt-1">
                                    {side.isServing && (
                                      <span className={`inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider ${side.serveText}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${side.dotColor} animate-pulse`} />
                                        Serving
                                      </span>
                                    )}
                                    {side.setsWon > 0 && (
                                      <div className="flex items-center gap-1">
                                        {Array.from({ length: side.setsWon }).map((_, i) => (
                                          <span key={i} className={`w-2 h-2 rounded-full ${side.dotColor}`} />
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Right: Huge Tabular Point Box */}
                              <div
                                className={`w-13 h-13 rounded-2xl flex items-center justify-center font-mono font-black text-3xl tabular-nums shrink-0 transition-all ${
                                  side.isServing
                                    ? side.scoreBoxActive
                                    : 'border text-foreground'
                                }`}
                                style={
                                  !side.isServing
                                    ? {
                                        backgroundColor: 'var(--athlon-card)',
                                        borderColor: 'var(--athlon-border)',
                                      }
                                    : undefined
                                }
                              >
                                {side.score}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Live Set Chips */}
                      {games.length > 0 && (
                        <div className="flex items-center justify-center gap-2 flex-wrap pt-0.5">
                          {games.map((g: any, idx: number) => {
                            const isActive = idx === currentGameIndex;
                            const won = g.winner === 'A' ? 'A' : g.winner === 'B' ? 'B' : null;
                            return (
                              <div
                                key={idx}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-black border transition-all ${
                                  isActive
                                    ? 'bg-primary/12 border-primary/35 text-primary'
                                    : won === 'A'
                                    ? 'bg-primary/10 border-primary/20 text-primary'
                                    : won === 'B'
                                    ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                                    : 'text-text-muted'
                                }`}
                                style={
                                  !isActive && !won
                                    ? {
                                        backgroundColor: 'var(--athlon-surface)',
                                        borderColor: 'var(--athlon-border)',
                                      }
                                    : undefined
                                }
                              >
                                <span className="uppercase tracking-wider opacity-65">G{idx + 1}</span>
                                <span className="font-mono font-black tabular-nums">{g.scoreA}–{g.scoreB}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Voice Commentary Call Ribbon */}
                    {umpireCall && (
                      <div
                        onClick={() => setIsMuted((prev) => !prev)}
                        className="border-t flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-all hover:bg-foreground/[0.03] active:scale-[0.99]"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                              !isMuted
                                ? 'bg-primary/12 border-primary/25 text-primary'
                                : 'text-text-muted'
                            }`}
                            style={
                              isMuted
                                ? {
                                    backgroundColor: 'var(--athlon-card)',
                                    borderColor: 'var(--athlon-border)',
                                  }
                                : undefined
                            }
                          >
                            {!isMuted ? (
                              <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                            ) : (
                              <VolumeX className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <p className="text-xs font-semibold text-foreground/85 truncate italic">
                            &ldquo;{umpireCall}&rdquo;
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0 border ${
                            !isMuted
                              ? 'bg-primary/12 text-primary border-primary/25'
                              : 'text-text-muted border-border'
                          }`}
                        >
                          {!isMuted ? 'Voice Live' : 'Muted'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Pro BWF Animated Tactical Live Court */}
                  {(() => {
                    const cleanName = (n?: string) => (n || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
                    const pAR = cleanName(playerARight);
                    const pAL = cleanName(playerALeft);
                    const pBL = cleanName(playerBLeft);
                    const pBR = cleanName(playerBRight);

                    const getAvatar = (name: string) => resolvePlayerAvatar(name);

                    // Determine diagonal serve arc coordinates in viewBox 320x460
                    let servePath = '';
                    if (serveFromRightA) servePath = 'M 90 125 Q 160 215 230 335';
                    else if (serveFromLeftA) servePath = 'M 230 125 Q 160 215 90 335';
                    else if (serveFromLeftB) servePath = 'M 90 335 Q 160 245 230 125';
                    else if (serveFromRightB) servePath = 'M 230 335 Q 160 245 90 125';

                    const renderCourtPlayer = (
                      name: string,
                      isServing: boolean,
                      isReceiving: boolean,
                      side: 'A' | 'B'
                    ) => {
                      if (!name) return <div className="flex-1" />;
                      const ringClass = isServing
                        ? side === 'A'
                          ? 'ring-2 ring-primary border-white shadow-[0_0_20px_color-mix(in_srgb,var(--athlon-primary)_60%,transparent)]'
                          : 'ring-2 ring-emerald-400 border-white shadow-[0_0_20px_rgba(52,211,153,0.55)]'
                        : isReceiving
                        ? 'ring-2 ring-amber-400/80 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.4)]'
                        : 'border-white/75 shadow-lg';

                      return (
                        <div
                          className={`flex-1 flex flex-col items-center justify-center p-2 relative transition-all duration-500 ${
                            isServing
                              ? side === 'A'
                                ? 'bg-primary/[0.14]'
                                : 'bg-emerald-400/[0.14]'
                              : isReceiving
                              ? 'bg-amber-400/[0.08]'
                              : ''
                          }`}
                        >
                          {/* Avatar with Animated Serve/Receive Halo */}
                          <div className={`relative mb-1.5 ${isServing ? 'animate-[courtFloat_2.2s_ease-in-out_infinite]' : ''}`}>
                            {isServing && (
                              <span
                                className={`absolute -inset-2 rounded-full opacity-40 animate-ping ${
                                  side === 'A' ? 'bg-primary' : 'bg-emerald-400'
                                }`}
                              />
                            )}
                            {isReceiving && (
                              <span className="absolute -inset-1.5 rounded-full border border-amber-300/60 animate-pulse" />
                            )}
                            <div
                              className={`relative w-12 h-12 rounded-full overflow-hidden border-2 bg-slate-900 transition-all duration-300 ${ringClass}`}
                            >
                              <img
                                src={getAvatar(name)}
                                alt={name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>

                          {/* Plain Player Name */}
                          <span className="text-[11px] font-black text-white text-center leading-tight max-w-[92%] truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                            {name}
                          </span>
                        </div>
                      );
                    };

                    return (
                      <div
                        className="rounded-3xl border p-3.5 sm:p-4 shadow-sm space-y-3"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        {/* Court Card Header */}
                        <div className="flex items-center justify-between px-0.5">
                          <span className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-foreground">
                            <Radio className="w-3.5 h-3.5 text-primary animate-pulse" />
                            <span>Live Court Positions</span>
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider text-text-muted"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            BWF Tactical
                          </span>
                        </div>

                        {/* Precision BWF Court Container */}
                        <div
                          className="relative w-full max-w-sm mx-auto rounded-2xl overflow-hidden shadow-lg"
                          style={{ aspectRatio: '320 / 460' }}
                        >
                          {/* SVG BWF Badminton Court Markings + Animated Serve Trajectory */}
                          <svg
                            viewBox="0 0 320 460"
                            preserveAspectRatio="xMidYMid meet"
                            className="absolute inset-0 w-full h-full pointer-events-none z-0"
                          >
                            <defs>
                              <linearGradient id="bwfApron" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#09291e" />
                                <stop offset="50%" stopColor="#0b3426" />
                                <stop offset="100%" stopColor="#08241a" />
                              </linearGradient>
                              <radialGradient id="bwfCourtMat" cx="50%" cy="50%" r="70%">
                                <stop offset="0%" stopColor="#167956" />
                                <stop offset="65%" stopColor="#106144" />
                                <stop offset="100%" stopColor="#0c4d36" />
                              </radialGradient>
                              <pattern id="bwfNetMesh" width="5" height="5" patternUnits="userSpaceOnUse">
                                <path d="M 5 0 L 0 0 0 5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.7" />
                              </pattern>
                            </defs>

                            {/* Arena Apron */}
                            <rect x="0" y="0" width="320" height="460" fill="url(#bwfApron)" />

                            {/* BWF Emerald PVC Court Mat */}
                            <rect
                              x="22"
                              y="20"
                              width="276"
                              height="420"
                              rx="4"
                              fill="url(#bwfCourtMat)"
                              stroke="rgba(255,255,255,0.92)"
                              strokeWidth="2.2"
                            />

                            {/* Singles Sidelines (inset 20px) */}
                            <line x1="42" y1="20" x2="42" y2="440" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
                            <line x1="278" y1="20" x2="278" y2="440" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />

                            {/* Doubles Long Service Lines (top & bottom) */}
                            <line x1="22" y1="44" x2="298" y2="44" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
                            <line x1="22" y1="416" x2="298" y2="416" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />

                            {/* Short Service Lines (top & bottom) */}
                            <line x1="22" y1="168" x2="298" y2="168" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" />
                            <line x1="22" y1="292" x2="298" y2="292" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" />

                            {/* Center Service Lines (stopping cleanly at short service lines!) */}
                            <line x1="160" y1="20" x2="160" y2="168" stroke="rgba(255,255,255,0.8)" strokeWidth="1.6" />
                            <line x1="160" y1="292" x2="160" y2="440" stroke="rgba(255,255,255,0.8)" strokeWidth="1.6" />

                            {/* Animated Diagonal Serve Flight Arc + Moving Shuttle Dot */}
                            {servePath && (
                              <g>
                                <path
                                  d={servePath}
                                  fill="none"
                                  stroke="rgba(251, 191, 36, 0.85)"
                                  strokeWidth="2.2"
                                  strokeDasharray="6 6"
                                  strokeLinecap="round"
                                  style={{ animation: 'shuttleServeDash 1.4s linear infinite' }}
                                />
                                <circle r="4.5" fill="#ffffff" stroke="#f59e0b" strokeWidth="1.8">
                                  <animateMotion dur="2s" repeatCount="indefinite" path={servePath} />
                                </circle>
                              </g>
                            )}

                            {/* Center Net Mesh + Posts */}
                            <rect x="12" y="226" width="296" height="8" rx="2" fill="url(#bwfNetMesh)" stroke="rgba(255,255,255,0.92)" strokeWidth="1.4" />
                            <line x1="12" y1="230" x2="308" y2="230" stroke="rgba(255,255,255,0.95)" strokeWidth="1.8" />
                            <circle cx="12" cy="230" r="4" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
                            <circle cx="308" cy="230" r="4" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
                          </svg>

                          {/* Interactive / Positioned Player Grid Overlay */}
                          <div className="relative z-10 w-full h-full flex flex-col">
                            {/* TEAM A HALF (Top) */}
                            <div className="flex-1 relative flex">
                              {renderCourtPlayer(pAR, serveFromRightA, receiveRightA, 'A')}
                              {renderCourtPlayer(pAL, serveFromLeftA, receiveLeftA, 'A')}
                            </div>

                            {/* Center Net Pill */}
                            <div className="h-5 relative z-20 flex items-center justify-center pointer-events-none">
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black uppercase tracking-widest shadow-md">
                                NET
                              </span>
                            </div>

                            {/* TEAM B HALF (Bottom) */}
                            <div className="flex-1 relative flex">
                              {renderCourtPlayer(pBL, serveFromLeftB, receiveLeftB, 'B')}
                              {renderCourtPlayer(pBR, serveFromRightB, receiveRightB, 'B')}
                            </div>
                          </div>
                        </div>

                        <style jsx>{`
                          @keyframes shuttleServeDash {
                            to {
                              stroke-dashoffset: -24;
                            }
                          }
                          @keyframes courtFloat {
                            0%, 100% {
                              transform: translateY(0px);
                            }
                            50% {
                              transform: translateY(-4px);
                            }
                          }
                        `}</style>
                      </div>
                    );
                  })()}
                </section>
              )}

              {/* ══════════════════════════════════════════════════════════
                  C. MATCH ANALYTICS & MOMENTUM (Stats Pro Arena)
                 ══════════════════════════════════════════════════════════ */}
              {isMatchFinished && (
                <section className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center shadow-sm">
                      <BarChart3 className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-wider text-foreground">Match Analytics</h3>
                      <p className="text-[10px] text-text-muted font-medium">Performance telemetry & momentum</p>
                    </div>
                  </div>

                  {/* Points Won Momentum Bar */}
                  <div
                    className="rounded-3xl border p-4 space-y-3.5 shadow-sm"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <Percent className="w-3.5 h-3.5 text-primary" />
                        <span>Points Distribution</span>
                      </span>
                      <span
                        className="px-2.5 py-0.5 rounded-full border text-[10px] font-black tabular-nums text-text-muted"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        {totalPointsA + totalPointsB} total pts
                      </span>
                    </div>

                    {/* Sleek Dual-Segment Progress Bar */}
                    <div
                      className="w-full h-3 rounded-full overflow-hidden flex gap-0.5 p-0.5 border"
                      style={{
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border-subtle)',
                      }}
                    >
                      <div
                        className="h-full rounded-l-full transition-all duration-700"
                        style={{
                          width: `${winPctA}%`,
                          backgroundColor: 'var(--athlon-primary, #54AC68)',
                        }}
                      />
                      <div
                        className="h-full rounded-r-full transition-all duration-700 bg-emerald-500"
                        style={{ width: `${winPctB}%` }}
                      />
                    </div>

                    {/* Two-Row Clean Team Breakdown */}
                    <div className="space-y-2">
                      {[
                        {
                          key: 'A',
                          name: teamAName.replace(/\s*\([^)]*\)\s*$/, '').trim(),
                          pts: totalPointsA,
                          pct: winPctA,
                          dotStyle: { backgroundColor: 'var(--athlon-primary, #54AC68)' },
                          pctClass: 'bg-primary/12 text-primary border-primary/25',
                        },
                        {
                          key: 'B',
                          name: teamBName.replace(/\s*\([^)]*\)\s*$/, '').trim(),
                          pts: totalPointsB,
                          pct: winPctB,
                          dotStyle: { backgroundColor: '#10b981' },
                          pctClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
                        },
                      ].map((row) => (
                        <div
                          key={row.key}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border-subtle)',
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={row.dotStyle}
                            />
                            <span className="text-xs font-bold text-foreground truncate">
                              {row.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-bold font-mono tabular-nums text-text-muted">
                              {row.pts} pts
                            </span>
                            <span
                              className={`min-w-[44px] text-center px-2 py-0.5 rounded-full border text-[10.5px] font-black font-mono tabular-nums ${row.pctClass}`}
                            >
                              {row.pct}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Compact 3-Column Match KPI Strip */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      {
                        label: 'Total Pts',
                        value: String(totalPoints),
                        sub: `${games.length} set${games.length !== 1 ? 's' : ''}`,
                        icon: Target,
                        iconBg: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
                      },
                      {
                        label: 'Avg Rally',
                        value: formatMs(avgRallyMs),
                        sub: 'per point',
                        icon: Timer,
                        iconBg: 'bg-primary/12 text-primary',
                      },
                      {
                        label: 'Match Time',
                        value: formatMs(totalRallyTimeMs),
                        sub: 'active play',
                        icon: Clock,
                        iconBg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
                      },
                    ].map((stat) => {
                      const Icon = stat.icon;
                      return (
                        <div
                          key={stat.label}
                          className="rounded-2xl border p-3 flex flex-col items-center text-center justify-between gap-2 shadow-sm"
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          <span className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${stat.iconBg}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <div className="space-y-0.5">
                            <span className="block text-[9px] font-black uppercase tracking-wider text-text-muted leading-tight">
                              {stat.label}
                            </span>
                            <div className="text-xl font-black font-mono tabular-nums text-foreground leading-tight">
                              {stat.value}
                            </div>
                            <p className="text-[9.5px] font-semibold text-text-muted leading-tight">
                              {stat.sub}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Full-Width Best Scoring Run Card */}
                  <div
                    className="rounded-3xl border p-4 space-y-3 shadow-sm"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-primary" />
                        <span>Best Scoring Run</span>
                      </span>
                      <span
                        className="px-2.5 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider text-text-muted"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        Consecutive Pts
                      </span>
                    </div>

                    <div className="space-y-2">
                      {[
                        {
                          key: 'A',
                          name: teamAName.replace(/\s*\([^)]*\)\s*$/, '').trim(),
                          run: maxContinuousA,
                          dotStyle: { backgroundColor: 'var(--athlon-primary, #54AC68)' },
                          badgeClass: 'bg-primary/12 text-primary border-primary/25',
                        },
                        {
                          key: 'B',
                          name: teamBName.replace(/\s*\([^)]*\)\s*$/, '').trim(),
                          run: maxContinuousB,
                          dotStyle: { backgroundColor: '#10b981' },
                          badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
                        },
                      ].map((row) => (
                        <div
                          key={row.key}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border-subtle)',
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={row.dotStyle}
                            />
                            <span className="text-xs font-bold text-foreground truncate">
                              {row.name}
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-black font-mono tabular-nums shrink-0 ${row.badgeClass}`}
                          >
                            {row.run} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Set-by-Set Breakdown */}
                  {games.length > 0 && (
                    <div
                      className="rounded-3xl border p-4 space-y-3 shadow-sm"
                      style={{
                        backgroundColor: 'var(--athlon-card)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-primary" />
                          <span>Set-by-Set Breakdown</span>
                        </span>
                        <span
                          className="px-2.5 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider text-text-muted"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          {games.length} Set{games.length !== 1 ? 's' : ''}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {games.map((g: any, idx: number) => {
                          const isWinnerA = g.winner === 'A';
                          const isWinnerB = g.winner === 'B';
                          const setWinnerName = isWinnerA
                            ? teamAName.replace(/\s*\([^)]*\)\s*$/, '').trim()
                            : isWinnerB
                            ? teamBName.replace(/\s*\([^)]*\)\s*$/, '').trim()
                            : 'In Progress';
                          const bestRunA = g.maxContinuousPointsA || 0;
                          const bestRunB = g.maxContinuousPointsB || 0;
                          const rallyMs = g.totalRallyTimeMs || 0;
                          const setPoints = (g.scoreA || 0) + (g.scoreB || 0);
                          const setAvgRally = setPoints > 0 ? Math.round(rallyMs / setPoints) : 0;

                          return (
                            <div
                              key={idx}
                              className="rounded-2xl border p-3 space-y-2.5"
                              style={{
                                backgroundColor: 'var(--athlon-surface)',
                                borderColor: 'var(--athlon-border-subtle)',
                              }}
                            >
                              {/* Top Row: Set Badge + Winner Name + Score */}
                              <div className="flex items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span
                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 border ${
                                      isWinnerA
                                        ? 'bg-primary/12 text-primary border-primary/25'
                                        : isWinnerB
                                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                                        : 'text-text-muted'
                                    }`}
                                    style={
                                      !isWinnerA && !isWinnerB
                                        ? {
                                            backgroundColor: 'var(--athlon-card)',
                                            borderColor: 'var(--athlon-border)',
                                          }
                                        : undefined
                                    }
                                  >
                                    Set {idx + 1}
                                  </span>
                                  <div className="flex items-center gap-1 min-w-0">
                                    {(isWinnerA || isWinnerB) && (
                                      <Trophy className="w-3 h-3 text-amber-500 shrink-0" />
                                    )}
                                    <span className="text-xs font-bold text-foreground truncate">
                                      {setWinnerName}
                                    </span>
                                  </div>
                                </div>

                                <span
                                  className={`px-2.5 py-1 rounded-xl border text-xs font-black font-mono tabular-nums shrink-0 ${
                                    isWinnerA
                                      ? 'bg-primary/12 text-primary border-primary/25'
                                      : isWinnerB
                                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                                      : 'text-foreground'
                                  }`}
                                  style={
                                    !isWinnerA && !isWinnerB
                                      ? {
                                          backgroundColor: 'var(--athlon-card)',
                                          borderColor: 'var(--athlon-border)',
                                        }
                                      : undefined
                                  }
                                >
                                  {g.scoreA}–{g.scoreB}
                                </span>
                              </div>

                              {/* Bottom Micro-Stats Strip */}
                              <div
                                className="flex items-center justify-between gap-2 pt-2 border-t text-[10.5px]"
                                style={{ borderColor: 'var(--athlon-border-subtle)' }}
                              >
                                <div className="flex items-center gap-1.5 text-text-muted font-semibold">
                                  <TrendingUp className="w-3 h-3 text-primary" />
                                  <span>Best Run</span>
                                  <span className="font-mono font-black tabular-nums">
                                    <span className="text-primary">{bestRunA}</span>
                                    <span className="mx-0.5 text-text-muted/50">/</span>
                                    <span className="text-emerald-600 dark:text-emerald-400">{bestRunB}</span>
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-text-muted font-semibold">
                                  <Timer className="w-3 h-3 text-text-muted" />
                                  <span>Avg Rally</span>
                                  <span className="font-mono font-black tabular-nums text-foreground">
                                    {formatMs(setAvgRally)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* ══════════════════════════════════════════════════════════
                  D. COMPACT MATCH LINEUPS & MATCH META (Full Details)
                 ══════════════════════════════════════════════════════════ */}
              <section className="space-y-3">
                {/* Compact Side-by-Side Lineups */}
                <div className="bg-surface/90 border border-border/80 rounded-2xl p-3.5 shadow-lg backdrop-blur-sm space-y-2.5">
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-foreground">
                      <User className="w-3.5 h-3.5 text-primary" />
                      <span>Lineups</span>
                    </div>
                    <span className="text-[9px] font-bold text-text-muted/70 uppercase tracking-wider">
                      {category}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Team A */}
                    <div className="bg-background/70 border border-primary/20 rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-1 border-b border-primary/10 pb-1.5">
                        <span className="text-[10px] font-black text-primary uppercase tracking-wider">
                          Team A
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                      </div>
                      <div className="space-y-1.5">
                        {teamAPlayers.map((p: string, idx: number) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-primary/20 border border-primary/30 text-primary text-[9px] font-black flex items-center justify-center flex-shrink-0">
                              {p.charAt(0)}
                            </span>
                            <span className="text-xs font-bold text-foreground leading-tight break-words">{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Team B */}
                    <div className="bg-background/70 border border-emerald-500/20 rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-1 border-b border-emerald-500/10 pb-1.5">
                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">
                          Team B
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                      </div>
                      <div className="space-y-1.5">
                        {teamBPlayers.map((p: string, idx: number) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-emerald-400/20 border border-emerald-400/30 text-emerald-400 text-[9px] font-black flex items-center justify-center flex-shrink-0">
                              {p.charAt(0)}
                            </span>
                            <span className="text-xs font-bold text-foreground leading-tight break-words">{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Match Information Details Card - Full Visibility */}
                <div className="bg-surface/90 border border-border/80 rounded-2xl p-3.5 shadow-lg backdrop-blur-sm divide-y divide-border/30">
                  {/* Tournament & Status */}
                  <div className="flex items-center justify-between gap-3 pb-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[8px] font-black uppercase tracking-wider text-text-muted leading-none mb-0.5">
                          Tournament
                        </p>
                        <p className="text-xs font-bold text-foreground leading-snug break-words">
                          {tournamentName}
                        </p>
                      </div>
                    </div>

                    {isMatchFinished ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex-shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Finished
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-red-500/15 text-red-400 border border-red-500/30 flex-shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Live
                      </span>
                    )}
                  </div>

                  {/* Sport / Category & Court Location */}
                  <div className="flex items-center justify-between gap-3 pt-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                        <Feather className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[8px] font-black uppercase tracking-wider text-text-muted leading-none mb-0.5">
                          Sport / Category
                        </p>
                        <p className="text-xs font-bold text-foreground leading-snug">
                          {sportType} <span className="text-text-muted font-normal">•</span> {category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 pl-3 border-l border-border/30">
                      <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-3.5 h-3.5 text-sky-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[8px] font-black uppercase tracking-wider text-text-muted leading-none mb-0.5">
                          Court
                        </p>
                        <p className="text-xs font-bold text-foreground leading-snug">{courtName}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block">
        {/* Desktop Top Navbar */}
        <header
          className="sticky top-0 z-50 w-full border-b backdrop-blur-xl bg-background/85 transition-all duration-300"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 group shrink-0">
              <AthlonLogo height={96} className="-my-2" />
            </Link>

            <nav className="flex items-center gap-1 bg-surface/40 p-1.5 rounded-2xl border border-foreground/5 backdrop-blur-md">
              <Link
                href="/"
                className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
              >
                <Home className="w-4 h-4 text-primary" />
                <span>Home</span>
              </Link>
              <Link
                href="/tournaments"
                className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
              >
                <Trophy className="w-4 h-4 text-primary" />
                <span>Tournaments</span>
              </Link>
              <Link
                href="/academies"
                className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
              >
                <Building2 className="w-4 h-4 text-emerald-400" />
                <span>Academies</span>
              </Link>
              <Link
                href="/live-score"
                className="px-4 py-2 rounded-xl text-sm font-black bg-red-500 text-white transition-all flex items-center gap-2 shadow-lg shadow-red-500/25"
              >
                <Radio className="w-4 h-4 text-white animate-pulse" />
                <span>Live Arena</span>
              </Link>
            </nav>

            <div className="flex items-center gap-3">
              {!isMatchFinished && (
                <button
                  onClick={() => setIsMuted((prev) => !prev)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-black transition-all ${
                    !isMuted
                      ? 'bg-primary/20 text-primary border-primary/40 shadow-md'
                      : 'bg-surface/80 text-foreground/60 border-foreground/10 hover:text-foreground'
                  }`}
                >
                  {!isMuted ? (
                    <Volume2 className="w-4 h-4 text-primary animate-pulse" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-foreground/40" />
                  )}
                  <span>{isMuted ? 'Voice Calls: OFF' : 'Voice Calls: ON'}</span>
                </button>
              )}

              <Link
                href="/live-score"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-foreground/10 text-xs font-bold text-foreground/70 hover:text-foreground hover:bg-white/5 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Live Matches</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Desktop Header Command Strip */}
        <section
          className="relative w-full border-b overflow-hidden"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 flex items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-black uppercase tracking-wider">
                  {tournamentName}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-surface border border-foreground/10 text-xs font-bold text-foreground/70">
                  {courtName} • {category}
                </span>
                {isMatchFinished ? (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-black uppercase tracking-widest flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Match Completed
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/25 text-xs font-black uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> LIVE IN PLAY
                  </span>
                )}
              </div>
              <h1 className="text-2xl lg:text-3xl font-black text-foreground tracking-tight">
                {teamAName} vs {teamBName}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <div
                className="p-3.5 px-5 rounded-2xl border flex items-center gap-3 text-xs"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="text-center">
                  <span className="text-[10px] font-extrabold uppercase text-foreground/50 block">Best Of</span>
                  <span className="text-sm font-black text-foreground font-mono">{config.bestOfSets || 3} Sets</span>
                </div>
                <div className="h-6 w-[1px] bg-foreground/10" />
                <div className="text-center">
                  <span className="text-[10px] font-extrabold uppercase text-foreground/50 block">Current Game</span>
                  <span className="text-sm font-black text-primary font-mono">
                    {isMatchFinished ? 'Final Result' : `Game ${currentGameIndex + 1}`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Desktop Main Arena Workspace */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
          {loading ? (
            <div className="py-32 text-center text-foreground/50 text-xs font-bold uppercase tracking-widest flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 border-4 border-red-500/20 border-t-red-500 rounded-full animate-spin" />
              <span>Streaming match scorecard...</span>
            </div>
          ) : !scoreData ? (
            <div
              className="py-28 px-8 rounded-[36px] border border-dashed flex flex-col items-center justify-center text-center"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            >
              <Radio className="w-12 h-12 text-foreground/30 mb-4" />
              <h3 className="text-xl font-black text-foreground mb-2">Scoring Not Started</h3>
              <p className="text-xs text-foreground/60 max-w-md mb-6 leading-relaxed">
                The match referee has not launched live scorekeeping yet. This command deck will auto-update upon umpire initialization.
              </p>
              <Link href="/live-score" className="px-5 py-2.5 rounded-2xl bg-primary text-black font-black text-xs shadow-md">
                Return to Live Match Arena
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-12 gap-8 items-start">
              {/* Left Column (Scoreboard + Live Court / Analytics) */}
              <div className="col-span-12 lg:col-span-8 space-y-6">
                {/* 1. Giant Scoreboard Display */}
                <div
                  className="rounded-[32px] border overflow-hidden shadow-2xl relative"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="h-[3px] w-full bg-gradient-to-r from-red-500 via-primary to-emerald-400" />

                  <div className="p-8 space-y-8">
                    {/* Head-to-Head Giant Pods */}
                    <div
                      className="p-8 rounded-[24px] border flex items-center justify-between gap-8"
                      style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                    >
                      {/* Team A */}
                      <div className="flex flex-col items-center text-center flex-1 gap-3">
                        <div className="w-20 h-20 rounded-3xl bg-primary/10 border-2 border-primary/30 flex items-center justify-center text-primary text-2xl font-black shadow-lg shadow-primary/10">
                          {teamAName.charAt(0)}
                        </div>
                        <div>
                          <h2 className="text-lg font-black text-foreground leading-tight">{teamAName}</h2>
                          {isMatchFinished && matchWinner === 'A' && (
                            <span className="inline-flex items-center gap-1 text-xs font-black text-primary mt-1">
                              <Trophy className="w-3.5 h-3.5" /> Match Winner
                            </span>
                          )}
                        </div>
                        <div className="text-6xl font-black font-mono text-primary tabular-nums tracking-tight">
                          {scoreA}
                        </div>
                      </div>

                      {/* Sets Won Meter */}
                      <div className="flex flex-col items-center justify-center gap-2 px-6">
                        <span className="text-[10px] font-black uppercase tracking-widest text-foreground/40">
                          Sets Won
                        </span>
                        <div className="px-5 py-2 rounded-2xl bg-background border border-foreground/10 font-mono font-black text-lg text-foreground shadow-inner">
                          {setsWonA} - {setsWonB}
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-red-400 animate-pulse">
                          {isMatchFinished ? 'COMPLETED' : 'IN PLAY'}
                        </span>
                      </div>

                      {/* Team B */}
                      <div className="flex flex-col items-center text-center flex-1 gap-3">
                        <div className="w-20 h-20 rounded-3xl bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center text-emerald-400 text-2xl font-black shadow-lg shadow-emerald-500/10">
                          {teamBName.charAt(0)}
                        </div>
                        <div>
                          <h2 className="text-lg font-black text-foreground leading-tight">{teamBName}</h2>
                          {isMatchFinished && matchWinner === 'B' && (
                            <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-400 mt-1">
                              <Trophy className="w-3.5 h-3.5" /> Match Winner
                            </span>
                          )}
                        </div>
                        <div className="text-6xl font-black font-mono text-emerald-400 tabular-nums tracking-tight">
                          {scoreB}
                        </div>
                      </div>
                    </div>

                    {/* Game History Breakdown */}
                    {games.length > 0 && (
                      <div className="flex items-center justify-center gap-3 flex-wrap">
                        {games.map((g: any, idx: number) => {
                          const isActive = !isMatchFinished && idx === currentGameIndex;
                          const won = g.winner === 'A' ? 'A' : g.winner === 'B' ? 'B' : null;
                          return (
                            <div
                              key={idx}
                              className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-black border transition-all ${
                                isActive
                                  ? 'bg-primary/15 border-primary/40 text-primary scale-105 shadow-md'
                                  : won === 'A'
                                  ? 'bg-primary/10 border-primary/25 text-primary'
                                  : won === 'B'
                                  ? 'bg-emerald-400/10 border-emerald-400/25 text-emerald-400'
                                  : 'bg-surface border-foreground/10 text-foreground/50'
                              }`}
                            >
                              <span className="uppercase tracking-wider opacity-60 text-[10px]">Game {idx + 1}:</span>
                              <span className="font-mono">{g.scoreA} – {g.scoreB}</span>
                              {won && (
                                <span className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded ${won === 'A' ? 'bg-primary/20 text-primary' : 'bg-emerald-400/20 text-emerald-400'}`}>
                                  {won === 'A' ? teamAName.split(' ')[0] : teamBName.split(' ')[0]} Won
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Umpire Spoken Call Bar */}
                    {umpireCall && !isMatchFinished && (
                      <div
                        onClick={() => setIsMuted((prev) => !prev)}
                        className="p-4 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.04] transition-colors"
                        style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                            {!isMuted ? <Volume2 className="w-4 h-4 animate-pulse" /> : <VolumeX className="w-4 h-4 text-foreground/40" />}
                          </div>
                          <p className="text-xs font-semibold text-foreground/90 italic tracking-wide truncate">
                            &ldquo;{umpireCall}&rdquo;
                          </p>
                        </div>
                        <span className="text-[11px] font-black text-primary shrink-0">
                          {!isMuted ? 'Voice Active' : 'Click to Enable Speech'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Interactive Live 2D Badminton Court */}
                {!isMatchFinished && (
                  <div className="bg-gradient-to-b from-[#0F472E] via-[#0D3B26] to-[#0A3320] border-2 border-emerald-500/30 rounded-[32px] p-6 shadow-2xl relative overflow-hidden">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-300">
                        <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                        <span>Live Court Positions & Serving Radar</span>
                      </div>
                      <span className="text-xs text-emerald-300/60 font-mono">Real-time Diagonal Tracking</span>
                    </div>

                    <div className="relative w-full aspect-[16/9] bg-[#0E422B] border-4 border-white/90 rounded-2xl overflow-hidden shadow-inner flex">
                      {/* Court Line Markings */}
                      <div className="absolute inset-0 pointer-events-none z-0">
                        <div className="absolute top-0 bottom-0 left-[6%] w-[1px] bg-white/70" />
                        <div className="absolute top-0 bottom-0 right-[6%] w-[1px] bg-white/70" />
                        <div className="absolute left-0 right-0 top-[6%] h-[1px] bg-white/70" />
                        <div className="absolute left-0 right-0 bottom-[6%] h-[1px] bg-white/70" />
                        <div className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-amber-300/80" />
                        <div className="absolute top-[6%] bottom-[6%] left-[30%] w-[1px] bg-white/70" />
                        <div className="absolute top-[6%] bottom-[6%] right-[30%] w-[1px] bg-white/70" />
                        <div className="absolute top-1/2 left-[6%] right-[6%] h-[1px] bg-white/70" />
                      </div>

                      {/* Team A Half (Left) */}
                      <div className="flex-1 relative flex flex-col z-10 border-r-2 border-amber-300">
                        <div className="absolute top-3 left-3 z-20 px-3 py-1 bg-black/70 backdrop-blur-md text-primary rounded-xl text-[10px] font-black uppercase tracking-wider border border-primary/30">
                          {teamAName} (Team A)
                        </div>

                        <div className="flex-1 flex">
                          <div
                            className={`flex-1 flex flex-col items-center justify-center p-4 relative transition-all ${
                              serveFromRightA ? 'bg-primary/20 ring-2 ring-primary ring-inset' : receiveRightA ? 'bg-amber-400/10 ring-2 ring-amber-400/50 ring-inset' : ''
                            }`}
                          >
                            <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/40 text-primary font-black text-sm flex items-center justify-center mb-1.5 shadow-md">
                              <User className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-black text-white text-center leading-tight drop-shadow-md">
                              {playerARight}
                            </span>
                            {serveFromRightA && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-primary text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg animate-bounce">
                                SERVE 🏸
                              </span>
                            )}
                            {receiveRightA && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-amber-400 text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg">
                                RECEIVE
                              </span>
                            )}
                          </div>

                          <div
                            className={`flex-1 flex flex-col items-center justify-center p-4 relative transition-all ${
                              serveFromLeftA ? 'bg-primary/20 ring-2 ring-primary ring-inset' : receiveLeftA ? 'bg-amber-400/10 ring-2 ring-amber-400/50 ring-inset' : ''
                            }`}
                          >
                            <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/40 text-primary font-black text-sm flex items-center justify-center mb-1.5 shadow-md">
                              <User className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-black text-white text-center leading-tight drop-shadow-md">
                              {playerALeft}
                            </span>
                            {serveFromLeftA && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-primary text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg animate-bounce">
                                SERVE 🏸
                              </span>
                            )}
                            {receiveLeftA && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-amber-400 text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg">
                                RECEIVE
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Team B Half (Right) */}
                      <div className="flex-1 relative flex flex-col z-10">
                        <div className="absolute top-3 right-3 z-20 px-3 py-1 bg-black/70 backdrop-blur-md text-emerald-400 rounded-xl text-[10px] font-black uppercase tracking-wider border border-emerald-500/30">
                          {teamBName} (Team B)
                        </div>

                        <div className="flex-1 flex">
                          <div
                            className={`flex-1 flex flex-col items-center justify-center p-4 relative transition-all ${
                              serveFromLeftB ? 'bg-emerald-500/20 ring-2 ring-emerald-400 ring-inset' : receiveLeftB ? 'bg-amber-400/10 ring-2 ring-amber-400/50 ring-inset' : ''
                            }`}
                          >
                            <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-black text-sm flex items-center justify-center mb-1.5 shadow-md">
                              <User className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-black text-white text-center leading-tight drop-shadow-md">
                              {playerBLeft}
                            </span>
                            {serveFromLeftB && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-emerald-400 text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg animate-bounce">
                                SERVE 🏸
                              </span>
                            )}
                            {receiveLeftB && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-amber-400 text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg">
                                RECEIVE
                              </span>
                            )}
                          </div>

                          <div
                            className={`flex-1 flex flex-col items-center justify-center p-4 relative transition-all ${
                              serveFromRightB ? 'bg-emerald-500/20 ring-2 ring-emerald-400 ring-inset' : receiveRightB ? 'bg-amber-400/10 ring-2 ring-amber-400/50 ring-inset' : ''
                            }`}
                          >
                            <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-black text-sm flex items-center justify-center mb-1.5 shadow-md">
                              <User className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-black text-white text-center leading-tight drop-shadow-md">
                              {playerBRight}
                            </span>
                            {serveFromRightB && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-emerald-400 text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg animate-bounce">
                                SERVE 🏸
                              </span>
                            )}
                            {receiveRightB && (
                              <span className="mt-1.5 px-2.5 py-0.5 bg-amber-400 text-black font-black text-[9px] uppercase tracking-widest rounded-full shadow-lg">
                                RECEIVE
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Match Analytics (when finished) */}
                {isMatchFinished && (
                  <div
                    className="p-8 rounded-[32px] border space-y-6 shadow-xl"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--athlon-border)' }}>
                      <div className="flex items-center gap-2.5">
                        <BarChart3 className="w-5 h-5 text-primary" />
                        <h3 className="text-base font-black text-foreground">Post-Match Telemetry & Analytics</h3>
                      </div>
                      <span className="text-xs text-foreground/50">{totalPoints} Total Rally Points Scored</span>
                    </div>

                    {/* Points Share Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-black">
                        <span className="text-primary">{teamAName} ({winPctA}%)</span>
                        <span className="text-foreground/40">{totalPointsA} vs {totalPointsB} Points</span>
                        <span className="text-emerald-400">{teamBName} ({winPctB}%)</span>
                      </div>
                      <div className="w-full h-3.5 bg-white/5 rounded-full overflow-hidden flex">
                        <div className="h-full bg-primary transition-all duration-700" style={{ width: `${winPctA}%` }} />
                        <div className="h-full bg-emerald-400 transition-all duration-700" style={{ width: `${winPctB}%` }} />
                      </div>
                    </div>

                    {/* 4 Metric Pills */}
                    <div className="grid grid-cols-4 gap-4">
                      <div className="p-4 rounded-2xl border bg-surface/50 space-y-1" style={{ borderColor: 'var(--athlon-border)' }}>
                        <span className="text-[10px] font-extrabold uppercase text-foreground/50">Avg Rally</span>
                        <div className="text-lg font-black text-foreground">{formatMs(avgRallyMs)}</div>
                      </div>
                      <div className="p-4 rounded-2xl border bg-surface/50 space-y-1" style={{ borderColor: 'var(--athlon-border)' }}>
                        <span className="text-[10px] font-extrabold uppercase text-foreground/50">Match Time</span>
                        <div className="text-lg font-black text-foreground">{formatMs(totalRallyTimeMs)}</div>
                      </div>
                      <div className="p-4 rounded-2xl border bg-surface/50 space-y-1" style={{ borderColor: 'var(--athlon-border)' }}>
                        <span className="text-[10px] font-extrabold uppercase text-primary">Best Run (A)</span>
                        <div className="text-lg font-black text-primary">{maxContinuousA} pts</div>
                      </div>
                      <div className="p-4 rounded-2xl border bg-surface/50 space-y-1" style={{ borderColor: 'var(--athlon-border)' }}>
                        <span className="text-[10px] font-extrabold uppercase text-emerald-400">Best Run (B)</span>
                        <div className="text-lg font-black text-emerald-400">{maxContinuousB} pts</div>
                      </div>
                    </div>

                    {/* Set-by-Set Table */}
                    {games.length > 0 && (
                      <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--athlon-border)' }}>
                        <div className="grid grid-cols-5 gap-0 text-[11px] font-black uppercase text-foreground/50 bg-surface/80 p-3 border-b" style={{ borderColor: 'var(--athlon-border)' }}>
                          <div>Set</div>
                          <div className="text-center">Score</div>
                          <div className="text-center">Winner</div>
                          <div className="text-center">Rally Time</div>
                          <div className="text-center">Best Run</div>
                        </div>
                        {games.map((g: any, idx: number) => {
                          const isWinnerA = g.winner === 'A';
                          return (
                            <div
                              key={idx}
                              className="grid grid-cols-5 gap-0 p-3.5 border-b last:border-0 text-xs font-bold items-center"
                              style={{ borderColor: 'var(--athlon-border)' }}
                            >
                              <div className="font-mono font-black text-foreground/60">Set {idx + 1}</div>
                              <div className={`text-center font-mono font-black text-sm ${isWinnerA ? 'text-primary' : 'text-emerald-400'}`}>
                                {g.scoreA} – {g.scoreB}
                              </div>
                              <div className="text-center">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${isWinnerA ? 'bg-primary/15 text-primary' : 'bg-emerald-400/15 text-emerald-400'}`}>
                                  {isWinnerA ? teamAName.split(' ')[0] : teamBName.split(' ')[0]}
                                </span>
                              </div>
                              <div className="text-center text-foreground/60">{formatMs(g.totalRallyTimeMs || 0)}</div>
                              <div className="text-center font-mono">
                                <span className="text-primary">{g.maxContinuousPointsA || 0}</span> / <span className="text-emerald-400">{g.maxContinuousPointsB || 0}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column (Podium Winner + Rosters + Match Info) */}
              <div className="col-span-12 lg:col-span-4 space-y-6">
                {/* Winner Card (if completed) */}
                {isMatchFinished && winnerName && (
                  <div
                    className="p-6 rounded-[28px] border text-center space-y-4 shadow-xl relative overflow-hidden"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="w-16 h-16 rounded-3xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary mx-auto shadow-lg shadow-primary/15">
                      <Crown className="w-8 h-8" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-primary">Match Winner 🏆</span>
                      <h3 className="text-xl font-black text-foreground mt-1">{winnerName}</h3>
                      {loserName && <p className="text-xs text-foreground/50 mt-0.5">defeated {loserName}</p>}
                    </div>
                    <div className="px-4 py-2 rounded-2xl bg-primary/10 border border-primary/20 text-primary font-black text-xs inline-block">
                      {setsWonA > setsWonB ? `${setsWonA}–${setsWonB}` : `${setsWonB}–${setsWonA}`} Sets Victory
                    </div>
                  </div>
                )}

                {/* Team Rosters */}
                <div
                  className="p-6 rounded-[28px] border space-y-4 shadow-md"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
                    <User className="w-4 h-4 text-primary" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Player Rosters</h3>
                  </div>

                  <div className="space-y-4">
                    {/* Team A */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-extrabold uppercase text-primary tracking-wider">{teamAName}</span>
                      <div className="space-y-1.5">
                        {teamAPlayers.map((p: string, idx: number) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl border flex items-center gap-3 bg-surface/50"
                            style={{ borderColor: 'var(--athlon-border)' }}
                          >
                            <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-black text-xs">
                              {p.charAt(0)}
                            </div>
                            <span className="text-xs font-bold text-foreground truncate">{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Team B */}
                    <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                      <span className="text-[10px] font-extrabold uppercase text-emerald-400 tracking-wider">{teamBName}</span>
                      <div className="space-y-1.5">
                        {teamBPlayers.map((p: string, idx: number) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl border flex items-center gap-3 bg-surface/50"
                            style={{ borderColor: 'var(--athlon-border)' }}
                          >
                            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-black text-xs">
                              {p.charAt(0)}
                            </div>
                            <span className="text-xs font-bold text-foreground truncate">{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Match Information Card */}
                <div
                  className="p-6 rounded-[28px] border space-y-4 shadow-md text-xs"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
                    <Trophy className="w-4 h-4 text-primary" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Competition Details</h3>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-foreground/50 font-medium">Tournament:</span>
                      <span className="font-bold text-foreground text-right truncate max-w-[200px]">{tournamentName}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-foreground/50 font-medium">Category:</span>
                      <span className="font-bold text-foreground">{sportType} • {category}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-foreground/50 font-medium">Court:</span>
                      <span className="font-bold text-emerald-400">{courtName}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-foreground/50 font-medium">Format:</span>
                      <span className="font-bold text-foreground">Best of {config.bestOfSets || 3} Sets</span>
                    </div>

                    <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--athlon-border)' }}>
                      <span className="text-foreground/50 font-medium">Status:</span>
                      <span className={`font-black ${isMatchFinished ? 'text-emerald-400' : 'text-red-400 animate-pulse'}`}>
                        {isMatchFinished ? 'Completed' : 'Live Broadcast Active'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Desktop Branded Footer */}
        <footer
          className="mt-20 border-t pt-12 pb-10 text-xs"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-500 font-black">
                  <Radio className="w-4 h-4" />
                </div>
                <span className="font-black text-foreground text-sm tracking-wide">ATHLON LIVE ARENA</span>
              </div>

              <div className="flex items-center gap-8 text-foreground/60 font-medium">
                <Link href="/" className="hover:text-primary transition-colors">Home</Link>
                <Link href="/tournaments" className="hover:text-primary transition-colors">Tournaments</Link>
                <Link href="/academies" className="hover:text-primary transition-colors">Academies</Link>
                <Link href="/live-score" className="hover:text-red-400 transition-colors">Live Scoring</Link>
                <Link href="/login" className="hover:text-primary transition-colors">Organizer Hub</Link>
              </div>
            </div>

            <div className="border-t pt-6 flex items-center justify-between text-foreground/40 text-[11px]" style={{ borderColor: 'var(--athlon-border)' }}>
              <p>© 2026 Athlon Sports Platform. All rights reserved.</p>
              <p>Real-time tournament radar and scoring engine.</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}