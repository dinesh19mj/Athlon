'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Plus,
  Calendar,
  MapPin,
  Trophy,
  Search,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Phone,
  Tag,
  Ticket,
  Sparkles,
  Layers,
  Activity,
  Globe,
  Lock,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Flame,
  Swords,
  Shield,
  X,
  Gavel,
  Users,
  SlidersHorizontal,
  Zap,
  CheckCircle2,
  Sliders,
  Filter,
  Crown,
  Award,
  Medal,
} from 'lucide-react';
import { TournamentService, Tournament } from '@/lib/api/tournaments';
import { TeamChampionshipService, TeamChampionship } from '@/lib/api/teamChampionship';
import { CommunityService, CommunityResponse } from '@/lib/api/community';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { usePermissions } from '@/hooks/use-permissions';
import { useOrganizerEntitlementsStore } from '@/store/useOrganizerEntitlementsStore';

export default function TournamentsPage() {
  const params = useParams();
  const orgId = params.orgId as string;
  const router = useRouter();
  const { organizations, getActiveOrganization } = useWorkspaceStore();
  const currentOrg = organizations.find((o) => o.id === orgId) || getActiveOrganization();
  const isAcademy = currentOrg?.type === 'ACADEMY';
  const isClub = currentOrg?.type === 'CLUB';
  const isCommunity = currentOrg?.type === 'COMMUNITY';
  const isInternalOrg = isAcademy || isClub || isCommunity;
  const isOrganizerOrg = !isInternalOrg;
  const { canManageModule } = usePermissions(orgId);
  const canManage = canManageModule('tournaments');

  const {
    walletByOrg,
    hasFeature,
    openFeaturePaywall,
    openCreditPaywall,
  } = useOrganizerEntitlementsStore();
  const organizerWallet = isOrganizerOrg ? walletByOrg[orgId] : undefined;
  const canCreateChampionship = !isOrganizerOrg || hasFeature(orgId, 'TEAM_CHAMPIONSHIP');

  const handleCreateTournamentClick = () => {
    if (isOrganizerOrg && organizerWallet && organizerWallet.tournamentCreditsAvailable < 1) {
      openCreditPaywall(orgId, 'TOURNAMENT_CREDIT');
      return;
    }
    router.push(`/org/${orgId}/tournaments/create`);
  };

  const handleCreateChampionshipClick = () => {
    if (isOrganizerOrg && !canCreateChampionship) {
      openFeaturePaywall(orgId, 'TEAM_CHAMPIONSHIP', 'Team Championships & Franchise Leagues');
      return;
    }
    if (isOrganizerOrg && organizerWallet && organizerWallet.tournamentCreditsAvailable < 1) {
      openCreditPaywall(orgId, 'TOURNAMENT_CREDIT');
      return;
    }
    router.push(`/org/${orgId}/team-championship/create`);
  };

  const [communityPlan, setCommunityPlan] = useState<CommunityResponse | null>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  const handleUpgradeToPro = async () => {
    try {
      setIsUpgrading(true);
      const res = await CommunityService.updatePlan(orgId, 'COMMUNITY_PRO');
      const updated = (res as any)?.data || res;
      setCommunityPlan(updated);
    } catch (err) {
      console.error('Failed to upgrade community plan:', err);
    } finally {
      setIsUpgrading(false);
    }
  };

  const championshipsTrackRef = useRef<HTMLDivElement>(null);
  const tournamentsTrackRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const formatEventDates = (start?: string, end?: string) => {
    if (!start) return 'Dates TBA';
    try {
      const s = new Date(start);
      const e = end ? new Date(end) : null;
      if (isNaN(s.getTime())) return 'Dates TBA';

      if (!e || isNaN(e.getTime()) || s.toDateString() === e.toDateString()) {
        return s.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      }

      const sStr = s.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const eStr = e.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      return `${sStr} – ${eStr}`;
    } catch {
      return 'Dates TBA';
    }
  };

  const [eventType, setEventType] = useState<'all' | 'tournaments' | 'championships'>('all');
  const [activeTab, setActiveTab] = useState<'all' | 'public' | 'private'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [championships, setChampionships] = useState<TeamChampionship[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setIsLoading(true);
        const [tRes, cRes, commRes] = await Promise.allSettled([
          TournamentService.getByOrg(orgId),
          !isInternalOrg ? TeamChampionshipService.getByOrganizer(orgId) : Promise.resolve([] as any),
          isCommunity ? CommunityService.getCommunity(orgId) : Promise.resolve(null),
        ]);

        if (tRes.status === 'fulfilled' && tRes.value?.data) {
          setTournaments(tRes.value.data as Tournament[]);
        }
        if (!isInternalOrg && cRes.status === 'fulfilled' && cRes.value) {
          const list = Array.isArray(cRes.value) ? cRes.value : ((cRes.value as any)?.data || []);
          setChampionships(list);
        } else {
          setChampionships([]);
        }
        if (isCommunity && commRes.status === 'fulfilled' && commRes.value) {
          const c = (commRes.value as any)?.data || commRes.value;
          if (c) setCommunityPlan(c as CommunityResponse);
        }
      } catch (error) {
        console.error('Failed to fetch events:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAll();
  }, [orgId, isInternalOrg, isCommunity]);

  // Compute metrics
  const totalTournaments = tournaments.length;
  const totalChampionships = isInternalOrg ? 0 : championships.length;
  const totalCount = isInternalOrg ? totalTournaments : totalTournaments + totalChampionships;

  const publicCount =
    tournaments.filter((t) => (t.visibility || 'PRIVATE').toUpperCase() === 'PUBLIC').length +
    championships.filter((c) => (c.visibility || 'PUBLIC').toUpperCase() === 'PUBLIC').length;

  const privateCount =
    tournaments.filter((t) => (t.visibility || 'PRIVATE').toUpperCase() === 'PRIVATE').length +
    championships.filter((c) => (c.visibility || 'PUBLIC').toUpperCase() === 'PRIVATE').length;

  // Filter tournaments
  const filteredTournaments = useMemo(() => {
    if (eventType === 'championships') return [];
    return tournaments.filter((t) => {
      const matchesTab =
        activeTab === 'all'
          ? true
          : (t.visibility || 'PRIVATE').toLowerCase() === activeTab;

      if (!matchesTab) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.name?.toLowerCase().includes(q) ||
        t.sport?.toLowerCase().includes(q) ||
        t.location?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q)
      );
    });
  }, [tournaments, activeTab, searchQuery, eventType]);

  // Filter championships
  const filteredChampionships = useMemo(() => {
    if (isInternalOrg || eventType === 'tournaments') return [];
    return championships.filter((c) => {
      const matchesTab =
        activeTab === 'all'
          ? true
          : (c.visibility || 'PUBLIC').toLowerCase() === activeTab;

      if (!matchesTab) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.name?.toLowerCase().includes(q) ||
        c.sport?.toLowerCase().includes(q) ||
        c.location?.toLowerCase().includes(q)
      );
    });
  }, [championships, activeTab, searchQuery, isInternalOrg, eventType]);

  const getPosterUrl = (posterPath: string) => {
    if (!posterPath) return '';
    const cleanPath = posterPath.startsWith('/') && posterPath.includes(':') ? posterPath.substring(1) : posterPath;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';
    return `${baseUrl}/api/tournament/tournaments/getFile?filePath=${encodeURIComponent(cleanPath)}`;
  };

  const getChampPosterUrl = (posterPath?: string) => {
    if (!posterPath) return '';
    if (posterPath.startsWith('http') || posterPath.startsWith('data:')) return posterPath;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';
    return `${baseUrl}/api/tournament/team-championship/getFile?filePath=${encodeURIComponent(posterPath)}`;
  };

  const getStageBadge = (stage = 'REGISTRATION_OPEN') => {
    switch (stage) {
      case 'REGISTRATION_OPEN':
        return { label: 'Registration Open', class: 'bg-primary/15 text-primary border-primary/30' };
      case 'AUCTION_STAGE':
        return { label: 'Auction Live', class: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' };
      case 'LEAGUE_STAGE':
        return { label: 'League Stage', class: 'bg-primary/15 text-primary border-primary/30' };
      case 'KNOCKOUT_STAGE':
        return { label: 'Knockouts', class: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30' };
      case 'COMPLETED':
        return { label: 'Completed', class: 'bg-foreground/10 text-foreground/70 border-foreground/20' };
      default:
        return { label: stage.replace('_', ' '), class: 'bg-primary/15 text-primary border-primary/30' };
    }
  };

  const hasEvents = isInternalOrg
    ? filteredTournaments.length > 0
    : filteredTournaments.length > 0 || filteredChampionships.length > 0;

  const orgArenaLabel = isClub ? 'Club Arena' : isAcademy ? 'Academy Arena' : isCommunity ? 'Community Arena' : 'Organizer Hub';
  const orgTournamentsTitle = isClub ? 'Club Tournaments' : isAcademy ? 'Academy Tournaments' : isCommunity ? 'Community Tournaments' : 'Tournaments & Championships';

  // ─── COMMUNITY FREE TIER LOCK SCREEN (Light & Dark Theme Adaptive) ───
  if (isCommunity && (!communityPlan?.planType || communityPlan.planType === 'COMMUNITY_FREE')) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 text-center">
        <div
          className="w-full max-w-lg p-6 sm:p-8 rounded-[32px] border border-amber-500/30 shadow-2xl relative overflow-hidden text-foreground space-y-6"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'rgba(245, 158, 11, 0.35)',
          }}
        >
          {/* Ambient Glow */}
          <div className="absolute -top-24 -right-24 w-60 h-60 rounded-full bg-gradient-to-br from-amber-500/15 dark:from-amber-500/25 via-yellow-500/10 dark:via-yellow-500/15 to-transparent blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-56 h-56 rounded-full bg-yellow-500/10 blur-3xl pointer-events-none" />

          {/* Floating Glowing Badge */}
          <div className="relative mx-auto w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-amber-400 to-yellow-500 opacity-25 dark:opacity-35 blur-lg animate-pulse" />
            <div className="relative w-full h-full rounded-2xl sm:rounded-3xl bg-gradient-to-b from-amber-300 via-amber-400 to-yellow-500 p-[1.5px] shadow-2xl shadow-amber-500/30">
              <div
                className="w-full h-full rounded-[14px] sm:rounded-[22px] flex items-center justify-center"
                style={{ backgroundColor: 'var(--athlon-surface)' }}
              >
                <Trophy className="w-8 h-8 sm:w-10 sm:h-10 text-amber-500 dark:text-amber-400 filter drop-shadow-[0_4px_10px_rgba(245,158,11,0.4)]" />
                <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-md">
                  <Crown className="w-3.5 h-3.5 text-black fill-black" />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1 relative z-10 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest shadow-sm">
              <Sparkles className="w-3 h-3 text-amber-500 dark:text-amber-400" />
              <span>PRO WORKSPACE FEATURE</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
              Unlock Community Tournaments
            </h1>
            <p className="text-xs text-foreground/65 leading-relaxed max-w-sm mx-auto font-medium">
              Knockout cups, bracket generators, round-robin pool draws &amp; court live scoring are exclusive to{' '}
              <span className="font-bold text-amber-500 dark:text-amber-400">Community PRO</span>.
            </p>
          </div>

          {/* 2x2 Feature Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 relative z-10 text-left">
            <div
              className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h4 className="text-xs font-black text-foreground">Knockout Cups</h4>
                <p className="text-[10px] text-foreground/60 leading-tight">Single &amp; double elimination brackets.</p>
              </div>
            </div>

            <div
              className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="w-8 h-8 rounded-xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center text-yellow-600 dark:text-yellow-400 shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h4 className="text-xs font-black text-foreground">League Pool Draws</h4>
                <p className="text-[10px] text-foreground/60 leading-tight">Round-robin groups &amp; auto points.</p>
              </div>
            </div>

            <div
              className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h4 className="text-xs font-black text-foreground">Live Ref Desk</h4>
                <p className="text-[10px] text-foreground/60 leading-tight">Public court scoreboard &amp; points.</p>
              </div>
            </div>

            <div
              className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="w-8 h-8 rounded-xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center text-yellow-600 dark:text-yellow-400 shrink-0">
                <Medal className="w-4 h-4" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h4 className="text-xs font-black text-foreground">Leaderboard &amp; Badges</h4>
                <p className="text-[10px] text-foreground/60 leading-tight">Player Elo ratings &amp; hall of fame.</p>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-1 relative z-10">
            <button
              type="button"
              disabled={isUpgrading}
              onClick={handleUpgradeToPro}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-black font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_20px_rgba(245,158,11,0.35)] dark:shadow-[0_4px_25px_rgba(245,158,11,0.45)] hover:shadow-[0_6px_30px_rgba(245,158,11,0.55)] flex items-center justify-center gap-2.5 active:scale-98 transition-all disabled:opacity-50 cursor-pointer group"
            >
              {isUpgrading ? (
                <>
                  <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Upgrading Workspace...</span>
                </>
              ) : (
                <>
                  <Crown className="w-4 h-4 fill-black group-hover:scale-110 transition-transform" />
                  <span>Upgrade to PRO (Instant Unlock)</span>
                </>
              )}
            </button>

            <Link
              href={`/org/${orgId}/dashboard`}
              className="inline-block text-xs font-bold text-foreground/50 hover:text-foreground transition-colors"
            >
              &larr; Back to Workspace Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 md:pb-16 selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - REDESIGNED SLEEK MOBILE EXPERIENCE
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden">
        {/* Modern Sticky Mobile Header */}
        <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-xl border-b border-border/80 safe-header pb-3 px-3.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => router.push(`/org/${orgId}/dashboard`)}
                title="Back to Home"
                className="w-9 h-9 rounded-xl border border-border/80 bg-surface/80 hover:bg-surface text-foreground/80 hover:text-foreground flex items-center justify-center transition-all active:scale-95 shadow-xs shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-[9px] font-black uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    {orgArenaLabel}
                  </span>
                </div>
                <h1 className="text-base font-black text-foreground tracking-tight truncate mt-0.5">
                  {orgTournamentsTitle}
                </h1>
              </div>
            </div>
          </div>
        </header>

        {/* Hero Banner & Summary Metrics Bar */}
        <div className="p-4 space-y-3.5">
          {/* Action Cards / Hero Quick Launch */}
          {isInternalOrg ? (
            canManage ? (
              <button
                onClick={() => router.push(`/org/${orgId}/tournaments/create`)}
                className="w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all active:scale-98 group hover:border-primary/50 shadow-sm relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-foreground group-hover:text-primary transition-colors">
                      + Host {isClub ? 'Club' : 'Academy'} Tournament
                    </div>
                    <div className="text-[10px] text-foreground/50 font-medium">
                      {isClub ? 'Internal member & knockout tournaments' : 'Internal inter-batch & open knockout draws'}
                    </div>
                  </div>
                </div>
                <span className="text-sm font-mono font-black text-foreground">{totalTournaments}</span>
              </button>
            ) : (
              <div
                className="w-full p-4 rounded-2xl border text-left flex items-center justify-between shadow-sm relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-foreground">
                      {isClub ? 'Club Tournaments' : 'Academy Tournaments'}
                    </div>
                    <div className="text-[10px] text-foreground/50 font-medium">
                      {isClub ? 'Internal member & knockout tournaments' : 'Internal inter-batch & open knockout draws'}
                    </div>
                  </div>
                </div>
                <span className="text-sm font-mono font-black text-foreground">{totalTournaments}</span>
              </div>
            )
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={handleCreateTournamentClick}
                className="p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-2.5 transition-all active:scale-98 group hover:border-primary/50 shadow-sm relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono font-black text-foreground">{totalTournaments}</span>
                </div>
                <div>
                  <div className="text-xs font-black text-foreground group-hover:text-primary transition-colors">+ Tournament</div>
                  <div className="text-[9.5px] text-foreground/50 font-medium">Knockout & Groups</div>
                </div>
              </button>

              <button
                onClick={handleCreateChampionshipClick}
                className="p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-2.5 transition-all active:scale-98 group hover:border-primary/50 shadow-sm relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                    <Shield className="w-4 h-4" />
                  </div>
                  {!canCreateChampionship ? (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[8.5px] font-black text-amber-400 flex items-center gap-0.5">
                      <Lock className="w-2.5 h-2.5" /> PRO
                    </span>
                  ) : (
                    <span className="text-xs font-mono font-black text-amber-500">{totalChampionships}</span>
                  )}
                </div>
                <div>
                  <div className="text-xs font-black text-foreground group-hover:text-amber-500 transition-colors">+ Championship</div>
                  <div className="text-[9.5px] text-foreground/50 font-medium">Franchise & Auctions</div>
                </div>
              </button>
            </div>
          )}

          {/* Quick Metrics Strip */}
          <div
            className="p-2 rounded-xl border flex items-center justify-around text-center"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div>
              <div className="text-[9.5px] font-extrabold uppercase text-foreground/45">Total</div>
              <div className="text-xs font-black font-mono text-foreground">{totalCount}</div>
            </div>
            {!isInternalOrg && (
              <>
                <div className="w-[1px] h-5 bg-foreground/10" />
                <div>
                  <div className="text-[9.5px] font-extrabold uppercase text-foreground/45">Public</div>
                  <div className="text-xs font-black font-mono text-primary">{publicCount}</div>
                </div>
              </>
            )}
            <div className="w-[1px] h-5 bg-foreground/10" />
            <div>
              <div className="text-[9.5px] font-extrabold uppercase text-foreground/45">{isInternalOrg ? 'Internal' : 'Private'}</div>
              <div className="text-xs font-black font-mono text-primary">{isInternalOrg ? totalTournaments : privateCount}</div>
            </div>
            {isInternalOrg && (
              <>
                <div className="w-[1px] h-5 bg-foreground/10" />
                <div>
                  <div className="text-[9.5px] font-extrabold uppercase text-foreground/45">Active</div>
                  <div className="text-xs font-black font-mono text-emerald-500">
                    {tournaments.filter(t => t.status === 'LIVE' || t.status === 'IN_PROGRESS' || t.status === 'REGISTRATION_OPEN').length}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Mobile Filters Bar */}
        <div className="p-3.5 space-y-4">
          <div
            className="p-2 rounded-[20px] border space-y-2"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            {/* Row 1: Primary Segmented Type Selector (Only for non-academy) */}
            {!isAcademy && (
              <div
                className="p-1 rounded-xl border flex items-center gap-1"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                {[
                  { id: 'all', label: 'All', count: totalCount },
                  { id: 'championships', label: 'Championships', count: totalChampionships },
                  { id: 'tournaments', label: 'Tournaments', count: totalTournaments },
                ].map((tab) => {
                  const isSelected = eventType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setEventType(tab.id as any)}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg text-[11px] font-black transition-all ${
                        isSelected
                          ? 'bg-primary text-black shadow-sm'
                          : 'text-foreground/60 hover:text-foreground'
                      }`}
                    >
                      <span className="truncate">{tab.label}</span>
                      <span
                        className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-mono shrink-0 ${
                          isSelected ? 'bg-black/20 text-black font-black' : 'bg-white/10 text-foreground/40'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Row 2: Visibility Filter & Search Bar */}
            <div className="flex items-center justify-between gap-2">
              {!isAcademy && (
                <div
                  className="p-0.5 rounded-xl border flex items-center gap-1 shrink-0"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'public', label: 'Public' },
                    { id: 'private', label: 'Private' },
                  ].map((tab) => {
                    const isSelected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all text-center ${
                          isSelected
                            ? 'bg-foreground/15 text-foreground font-black'
                            : 'text-foreground/50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-foreground/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events..."
                  className="w-full pl-7 pr-6 py-1 rounded-xl border text-[11px] font-medium focus:outline-none focus:border-primary transition-all placeholder:text-foreground/30"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                    color: 'var(--athlon-text)',
                  }}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Cards List */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-7 h-7 text-primary animate-spin" />
              <span className="text-xs font-bold uppercase tracking-widest text-foreground/50">Loading events...</span>
            </div>
          ) : hasEvents ? (
            <div className="space-y-6">
              {/* Championships (Only for non-academy) */}
              {!isAcademy && filteredChampionships.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b pb-2" style={{ borderColor: 'var(--athlon-border)' }}>
                    <Shield className="w-4 h-4 text-primary" />
                    <h2 className="text-xs font-black uppercase tracking-wider text-foreground">
                      Team Championships ({filteredChampionships.length})
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {filteredChampionships.map((champ) => {
                      const posterUrl = getChampPosterUrl(champ.posterUrl);
                      const stageBadge = getStageBadge(champ.stage);
                      const startDate = champ.startDate
                        ? new Date(champ.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                        : 'TBA';

                      return (
                        <Link
                          key={champ.championshipUuid}
                          href={`/org/${orgId}/team-championship/${champ.championshipUuid}`}
                          className="group rounded-2xl border overflow-hidden flex flex-col justify-between transition-all active:scale-[0.99] relative block"
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          <div className="h-[2.5px] w-full bg-primary shadow-[0_0_8px_var(--athlon-primary)]" />
                          <div className="p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${stageBadge.class}`}>
                                {stageBadge.label}
                              </span>
                              <span className="text-[10px] font-extrabold text-primary flex items-center gap-1">
                                <Shield className="w-3 h-3" /> {champ.sport}
                              </span>
                            </div>

                            <h3 className="text-sm font-black text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                              {champ.name}
                            </h3>

                            <div className="flex items-center justify-between text-[11px] text-foreground/70">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-primary" />
                                <span>{formatEventDates(champ.startDate, champ.endDate)}</span>
                              </div>
                              <div className="flex items-center gap-1 font-bold text-foreground">
                                <Users className="w-3 h-3 text-primary" />
                                <span>Max {champ.maxTeams || 6} Teams</span>
                              </div>
                            </div>
                          </div>

                          <div
                            className="p-2.5 px-3.5 border-t flex items-center justify-between text-[11px]"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            <span className="font-extrabold text-foreground">
                              {champ.teamRegistrationFee ? `₹${champ.teamRegistrationFee}/Team` : 'Free Entry'}
                            </span>
                            <span className="text-primary font-black flex items-center gap-0.5">
                              Manage Hub <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tournaments */}
              {filteredTournaments.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-primary" />
                      <h2 className="text-xs font-black uppercase tracking-wider text-foreground">
                        Tournaments
                      </h2>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary/12 text-primary border border-primary/20 leading-none">
                        {filteredTournaments.length}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {filteredTournaments.map((tournament) => {
                      const statusRaw = (tournament.status || '').toUpperCase();
                      const isLive = statusRaw === 'LIVE' || statusRaw === 'IN_PROGRESS' || statusRaw === 'ONGOING';
                      const isCompleted = statusRaw === 'COMPLETED' || statusRaw === 'FINISHED';

                      return (
                        <Link
                          key={tournament.tournamentUuid}
                          href={`/org/${orgId}/tournaments/${tournament.tournamentUuid}`}
                          className="group rounded-[26px] border overflow-hidden transition-all active:scale-[0.99] shadow-xs hover:border-primary/45 block"
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          {/* Main Body */}
                          <div className="p-4 space-y-3.5">
                            {/* Header: Title + Sport/Format Pills */}
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-[16px] font-black text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                                  {tournament.name}
                                </h3>
                                {isLive && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[9px] font-black uppercase tracking-wider shrink-0 inline-flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    Live
                                  </span>
                                )}
                                {isCompleted && (
                                  <span
                                    className="px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider text-muted-foreground shrink-0"
                                    style={{
                                      backgroundColor: 'var(--athlon-surface)',
                                      borderColor: 'var(--athlon-border)',
                                    }}
                                  >
                                    Done
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center flex-wrap gap-1.5">
                                <span className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-[9.5px] font-black uppercase tracking-wider">
                                  {tournament.sport || 'Sports'}
                                </span>
                                {tournament.tournamentType && (
                                  <span
                                    className="px-2 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground"
                                    style={{
                                      backgroundColor: 'var(--athlon-surface)',
                                      borderColor: 'var(--athlon-border-subtle)',
                                    }}
                                  >
                                    {tournament.tournamentType.replace(/_/g, ' ')}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* 2-Column Metadata Tiles */}
                            <div className="grid grid-cols-2 gap-2">
                              <div
                                className="flex items-center gap-2.5 px-3 py-2 rounded-2xl border min-w-0"
                                style={{
                                  backgroundColor: 'var(--athlon-surface)',
                                  borderColor: 'var(--athlon-border-subtle)',
                                }}
                              >
                                <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                  <Calendar className="w-3.5 h-3.5" />
                                </div>
                                <div className="min-w-0">
                                  <span className="block text-[8.5px] font-bold uppercase tracking-wider text-muted-foreground leading-none">
                                    Date
                                  </span>
                                  <span className="block text-[11.5px] font-extrabold text-foreground truncate mt-0.5">
                                    {formatEventDates(tournament.startDate, tournament.endDate)}
                                  </span>
                                </div>
                              </div>

                              <div
                                className="flex items-center gap-2.5 px-3 py-2 rounded-2xl border min-w-0"
                                style={{
                                  backgroundColor: 'var(--athlon-surface)',
                                  borderColor: 'var(--athlon-border-subtle)',
                                }}
                              >
                                <div className="w-7 h-7 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                  <MapPin className="w-3.5 h-3.5" />
                                </div>
                                <div className="min-w-0">
                                  <span className="block text-[8.5px] font-bold uppercase tracking-wider text-muted-foreground leading-none">
                                    Venue
                                  </span>
                                  <span className="block text-[11.5px] font-extrabold text-foreground truncate mt-0.5">
                                    {tournament.location || 'TBA'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Sleek Bottom Footer Band */}
                          <div
                            className="px-4 py-3 border-t flex items-center justify-between gap-2"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border-subtle)',
                            }}
                          >
                            <div className="flex flex-col">
                              <span className="text-[8.5px] font-bold uppercase tracking-wider text-muted-foreground leading-none">
                                Entry Fee
                              </span>
                              <span className="text-[15px] font-black font-mono tabular-nums text-foreground leading-tight mt-0.5">
                                {tournament.registrationFees ? `₹${tournament.registrationFees}` : 'Free'}
                              </span>
                            </div>

                            <span className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-[11px] uppercase tracking-wider inline-flex items-center gap-1 shadow-xs group-hover:opacity-95 transition-all">
                              <span>Manage</span>
                              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              className="py-14 px-4 rounded-2xl border border-dashed flex flex-col items-center justify-center text-center"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            >
              <Trophy className="w-8 h-8 text-primary mb-3" />
              <h3 className="text-base font-black text-foreground mb-1">
                {isClub ? 'No Club Tournaments' : isAcademy ? 'No Tournaments Scheduled' : 'No Matching Events'}
              </h3>
              <p className="text-xs text-foreground/60 mb-5">
                {isClub
                  ? 'Create an internal club tournament or member draw to get started.'
                  : isAcademy
                  ? 'Create an internal inter-batch tournament or open draw to get started.'
                  : 'Create a championship or tournament to get started.'}
              </p>
              <div className="flex flex-col gap-2 w-full max-w-xs">
                {!isInternalOrg && (
                  <button
                    onClick={handleCreateChampionshipClick}
                    className="w-full py-2.5 rounded-xl bg-primary text-black font-black text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <span>+ Create Team Championship</span>
                    {!canCreateChampionship && <Lock className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  onClick={handleCreateTournamentClick}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs ${
                    isInternalOrg ? 'bg-primary text-black font-black shadow-lg shadow-primary/20' : 'border text-foreground'
                  }`}
                  style={!isInternalOrg ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' } : undefined}
                >
                  + Create Tournament
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Floating Action Dock */}
        <div
          className="fixed bottom-20 inset-x-0 z-30 backdrop-blur-xl border-t p-3 max-w-lg mx-auto"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--athlon-card) 90%, transparent)',
            borderColor: 'var(--athlon-border)',
            transform: 'translate3d(0, 0, 0)',
            WebkitTransform: 'translate3d(0, 0, 0)',
          }}
        >
          <div className="flex items-stretch gap-2.5">
            {!isInternalOrg && (
              <button
                onClick={handleCreateChampionshipClick}
                className="flex-1 min-w-0 h-11 inline-flex items-center justify-center gap-1.5 px-3 rounded-2xl border font-black text-xs text-primary shadow-sm active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-primary)',
                }}
              >
                <Shield className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="truncate">Championship</span>
                {!canCreateChampionship && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[8.5px] font-black text-amber-500 shrink-0 leading-none">
                    PRO
                  </span>
                )}
              </button>
            )}

            <button
              onClick={handleCreateTournamentClick}
              className="flex-1 min-w-0 h-11 inline-flex items-center justify-center gap-1.5 px-3 rounded-2xl bg-primary text-black font-black text-xs shadow-xl shadow-primary/25 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              <span className="truncate">Tournament</span>
            </button>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
          {/* Streamlined Header & 4 KPI Pods */}
          <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-start justify-between gap-6">
              <div className="space-y-1 max-w-2xl">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">
                  {orgTournamentsTitle}
                </h1>
                <p className="text-xs text-text-muted leading-relaxed">
                  {isClub
                    ? 'Host internal club leagues, member knockouts, live scoring, and leaderboards.'
                    : isAcademy
                    ? 'Host internal academy leagues, inter-batch draws, live scoring, and streams.'
                    : 'Manage tournaments, franchise team championships, live auctions, draws, and scoring.'}
                </p>
              </div>

              {/* Top Quick Actions */}
              <div className="flex items-center gap-2.5 shrink-0">
                {!isInternalOrg && (
                  <button
                    onClick={handleCreateChampionshipClick}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-surface border border-border/80 text-foreground hover:border-primary/40 hover:text-primary transition-all cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-primary" />
                    <span>Team Championship</span>
                    {!canCreateChampionship && (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[10px] font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" /> PRO
                      </span>
                    )}
                  </button>
                )}

                <button
                  onClick={handleCreateTournamentClick}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Tournament</span>
                </button>
              </div>
            </div>

            {/* 4 Dashboard Metric Widgets */}
            <div className="grid grid-cols-4 gap-3.5 pt-4 border-t border-border/70">
              <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted block truncate">
                    {isInternalOrg ? 'Total Tournaments' : 'Total Competitions'}
                  </span>
                  <div className="text-2xl font-extrabold text-foreground tabular-nums">
                    {totalCount}
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
              </div>

              <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted block truncate">
                    {isInternalOrg ? 'Internal Tournaments' : 'Team Championships'}
                  </span>
                  <div className="text-2xl font-extrabold text-foreground tabular-nums">
                    {isInternalOrg ? privateCount : totalChampionships}
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  {isInternalOrg ? <Lock className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                </div>
              </div>

              <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted block truncate">
                    {isInternalOrg ? 'Active / Live Draws' : 'Public Discoverable'}
                  </span>
                  <div className="text-2xl font-extrabold text-foreground tabular-nums">
                    {isInternalOrg
                      ? tournaments.filter((t) => t.status === 'ONGOING' || t.status === 'LIVE').length
                      : publicCount}
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  {isInternalOrg ? <Activity className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                </div>
              </div>

              <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted block truncate">
                    {isInternalOrg ? 'Completed Events' : 'Private (Internal)'}
                  </span>
                  <div className="text-2xl font-extrabold text-foreground tabular-nums">
                    {isInternalOrg
                      ? tournaments.filter((t) => t.status === 'COMPLETED').length
                      : privateCount}
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  {isInternalOrg ? <CheckCircle2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </div>
              </div>
            </div>
          </div>

          {/* Unified Single-Row Filter & Search Dock */}
          <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
            {/* Left: Primary Segmented Type Selector (Only for non-internal) */}
            {!isInternalOrg ? (
              <div className="flex items-center gap-1 min-w-0">
                {[
                  { id: 'all', label: 'All', count: totalCount, icon: Layers },
                  { id: 'championships', label: 'Championships', count: totalChampionships, icon: Shield },
                  { id: 'tournaments', label: 'Tournaments', count: totalTournaments, icon: Trophy },
                ].map((tab) => {
                  const isSelected = eventType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEventType(tab.id as any)}
                      className={`inline-flex items-center gap-2 py-2 px-3.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-primary/12 text-primary font-semibold'
                          : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
                      }`}
                    >
                      <tab.icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums font-semibold ${
                          isSelected ? 'bg-primary/15 text-primary' : 'bg-surface text-text-muted'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-2.5 px-2">
                <Trophy className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs font-semibold text-foreground">{orgTournamentsTitle}</span>
                <span className="text-xs text-text-muted">({totalTournaments})</span>
              </div>
            )}

            {/* Right: Visibility Pills & Search Box */}
            <div className="flex items-center gap-2.5 shrink-0">
              {!isInternalOrg && (
                <div className="p-0.5 rounded-xl bg-surface border border-border/70 flex items-center gap-0.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'public', label: 'Public' },
                    { id: 'private', label: 'Private' },
                  ].map((tab) => {
                    const isSelected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-card text-foreground font-semibold shadow-2xs'
                            : 'text-text-muted hover:text-foreground font-medium'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Desktop Search Input */}
              <div className="relative w-64 lg:w-72">
                <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, sports, locations..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface border border-border/80 text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Content Grid */}
          {isLoading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <span className="text-xs font-medium text-text-muted">
                Loading competitions...
              </span>
            </div>
          ) : hasEvents ? (
            <div className="space-y-8">
              {/* 1. Team Championships Section (Only for non-internal orgs) */}
              {!isInternalOrg && filteredChampionships.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-foreground">
                        Team Championships ({filteredChampionships.length})
                      </h2>
                      <p className="text-xs text-text-muted">Franchise leagues &amp; live auction hubs</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollTrack(championshipsTrackRef, 'left')}
                        className="w-8 h-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground hover:border-primary/40 transition-all cursor-pointer"
                        title="Scroll Left"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollTrack(championshipsTrackRef, 'right')}
                        className="w-8 h-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground hover:border-primary/40 transition-all cursor-pointer"
                        title="Scroll Right"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={championshipsTrackRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x hide-scrollbar"
                  >
                    {filteredChampionships.map((champ) => {
                      const posterUrl = getChampPosterUrl(champ.posterUrl);
                      const stageBadge = getStageBadge(champ.stage);

                      return (
                        <div key={champ.championshipUuid} className="snap-start shrink-0 w-[360px]">
                          <Link
                            href={`/org/${orgId}/team-championship/${champ.championshipUuid}`}
                            className="group rounded-2xl bg-card border border-border/80 shadow-xs hover:border-primary/40 overflow-hidden flex flex-col justify-between h-full transition-all block"
                          >
                            <div>
                              {posterUrl ? (
                                <div className="w-full h-44 relative bg-surface overflow-hidden border-b border-border/70">
                                  <img
                                    src={posterUrl}
                                    alt={champ.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25" />

                                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-md border ${stageBadge.class}`}>
                                      {stageBadge.label}
                                    </span>

                                    <div className="w-7 h-7 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white group-hover:text-primary transition-colors">
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </div>
                                  </div>

                                  <div className="absolute bottom-3 left-3 z-10">
                                    <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/15 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                                      <Shield className="w-3 h-3 text-primary" /> {champ.sport} League
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <div className="w-full h-32 relative bg-surface/80 border-b border-border/70 p-4 flex flex-col justify-between">
                                  <div className="flex items-center justify-between">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${stageBadge.class}`}>
                                      {stageBadge.label}
                                    </span>
                                    <ArrowUpRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
                                  </div>
                                  <div>
                                    <span className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[10px] font-semibold inline-flex items-center gap-1">
                                      <Shield className="w-3 h-3" /> {champ.sport} League
                                    </span>
                                  </div>
                                </div>
                              )}

                              <div className="p-4 space-y-3">
                                <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                                  {champ.name}
                                </h3>

                                <div className="space-y-1.5 text-xs text-text-muted">
                                  <div className="flex items-center gap-2">
                                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>{formatEventDates(champ.startDate, champ.endDate)}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    <span className="truncate">{champ.location || champ.venue || 'Venue TBA'}</span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-border/60 text-xs text-text-muted">
                                  <div className="flex items-center gap-1.5 font-medium">
                                    <Users className="w-3.5 h-3.5 text-primary" />
                                    <span>Max {champ.maxTeams || 6} Teams</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                                    <Gavel className="w-3.5 h-3.5" />
                                    <span>{champ.auctionMode?.replace('_', ' ')}</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="px-4 py-3 bg-surface/60 border-t border-border/70 flex items-center justify-between text-xs">
                              <div className="flex items-center gap-1.5">
                                <Ticket className="w-3.5 h-3.5 text-primary" />
                                <span className="font-bold text-foreground">
                                  {champ.teamRegistrationFee ? `₹${champ.teamRegistrationFee}/Team` : 'Free Entry'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-primary font-semibold group-hover:translate-x-0.5 transition-transform">
                                <span>Manage</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </div>
                            </div>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 2. Tournaments Section */}
              {filteredTournaments.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-foreground">
                        Tournaments &amp; Draws ({filteredTournaments.length})
                      </h2>
                      <p className="text-xs text-text-muted">Single &amp; double elimination draws</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollTrack(tournamentsTrackRef, 'left')}
                        className="w-8 h-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground hover:border-primary/40 transition-all cursor-pointer"
                        title="Scroll Left"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollTrack(tournamentsTrackRef, 'right')}
                        className="w-8 h-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground hover:border-primary/40 transition-all cursor-pointer"
                        title="Scroll Right"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={tournamentsTrackRef}
                    className="flex items-stretch gap-5 overflow-x-auto pb-2 snap-x hide-scrollbar"
                  >
                    {filteredTournaments.map((tournament) => {
                      const posterUrl = getPosterUrl(tournament.poster);
                      const isPublic = (tournament.visibility || 'PRIVATE').toUpperCase() === 'PUBLIC';

                      return (
                        <div key={tournament.tournamentUuid} className="snap-start shrink-0 w-[360px]">
                          <Link
                            href={`/org/${orgId}/tournaments/${tournament.tournamentUuid}`}
                            className="group rounded-2xl bg-card border border-border/80 shadow-xs hover:border-primary/40 overflow-hidden flex flex-col justify-between h-full transition-all block"
                          >
                            <div>
                              {posterUrl ? (
                                <div className="w-full h-44 relative bg-surface overflow-hidden border-b border-border/70">
                                  <img
                                    src={posterUrl}
                                    alt={tournament.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25" />

                                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-md border ${
                                        isPublic
                                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                                          : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                                      }`}
                                    >
                                      {tournament.visibility || 'PRIVATE'}
                                    </span>

                                    <div className="w-7 h-7 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white group-hover:text-primary transition-colors">
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </div>
                                  </div>

                                  <div className="absolute bottom-3 left-3 z-10">
                                    <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/15 text-white text-[10px] font-semibold">
                                      {tournament.sport || 'Sports'}
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <div className="w-full h-32 relative bg-surface/80 border-b border-border/70 p-4 flex flex-col justify-between">
                                  <div className="flex items-center justify-between">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                                        isPublic
                                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                                      }`}
                                    >
                                      {tournament.visibility || 'PRIVATE'}
                                    </span>
                                    <ArrowUpRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
                                  </div>
                                  <div>
                                    <span className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[10px] font-semibold">
                                      {tournament.sport || 'Sports'}
                                    </span>
                                  </div>
                                </div>
                              )}

                              <div className="p-4 space-y-3">
                                <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                                  {tournament.name}
                                </h3>

                                <div className="space-y-1.5 text-xs text-text-muted">
                                  <div className="flex items-center gap-2">
                                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>{formatEventDates(tournament.startDate, tournament.endDate)}</span>
                                  </div>

                                  {tournament.location && (
                                    <div className="flex items-center gap-2">
                                      <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                      <span className="truncate">{tournament.location}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="px-4 py-3 bg-surface/60 border-t border-border/70 flex items-center justify-between text-xs">
                              <div className="flex items-center gap-1.5">
                                <Ticket className="w-3.5 h-3.5 text-primary" />
                                <span className="font-bold text-foreground">
                                  {tournament.registrationFees ? `₹${tournament.registrationFees}` : 'Free Entry'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-primary font-semibold group-hover:translate-x-0.5 transition-transform">
                                <span>Manage</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </div>
                            </div>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          ) : (
            /* Desktop Empty State */
            <div className="py-16 px-8 rounded-2xl bg-card border border-border/80 shadow-xs flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4">
                <Trophy className="w-6 h-6" />
              </div>

              <h3 className="text-lg font-bold text-foreground mb-1">
                {searchQuery
                  ? 'No Matching Events Found'
                  : isClub
                  ? 'Host Your First Club Tournament'
                  : isAcademy
                  ? 'Host Your First Academy Tournament'
                  : 'Launch Your First Competition'}
              </h3>

              <p className="text-xs max-w-md mb-6 leading-relaxed text-text-muted">
                {searchQuery
                  ? `No competitions matched "${searchQuery}". Try searching with a different keyword or reset filters.`
                  : isClub
                  ? 'Create internal club tournaments, member friendly knockouts, or skill draws with automated brackets and live scoreboards.'
                  : isAcademy
                  ? 'Create internal inter-batch leagues, skill-level draws, or open knockout tournaments with automated brackets and live scoreboards.'
                  : 'Create franchise team championships with live player auctions and pool leagues, or knockout tournaments with automated draws.'}
              </p>

              <div className="flex items-center gap-3">
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-4 py-2 rounded-xl bg-surface border border-border/80 text-foreground font-semibold text-xs hover:border-primary/40 transition-all cursor-pointer"
                  >
                    Clear Search Filter
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleCreateTournamentClick}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {isClub
                          ? 'Create Club Tournament'
                          : isAcademy
                          ? 'Create Academy Tournament'
                          : 'Create Tournament'}
                      </span>
                    </button>

                    {!isInternalOrg && (
                      <button
                        type="button"
                        onClick={handleCreateChampionshipClick}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-border/80 text-foreground hover:border-primary/40 hover:text-primary font-semibold text-xs transition-all cursor-pointer"
                      >
                        <Shield className="w-4 h-4 text-primary" />
                        <span>Create Team Championship</span>
                        {!canCreateChampionship && <Lock className="w-3.5 h-3.5 text-amber-500" />}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}