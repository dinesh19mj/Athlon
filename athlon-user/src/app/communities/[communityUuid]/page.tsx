'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  MapPin,
  CalendarDays,
  Activity,
  Trophy,
  ShieldCheck,
  Lock,
  Globe,
  Plus,
  CheckCircle2,
  Clock,
  ChevronRight,
  Share2,
  Heart,
  MessageSquare,
  AlertCircle,
  Sparkles,
  ArrowLeft,
  DollarSign,
  Vote,
} from 'lucide-react';
import {
  CommunityService,
  CommunityResponse,
  CommunityMemberDto,
  SessionResponse,
  CommunityPost,
  CommunityPoll,
  CommunityTeam,
  CommunityMatch,
} from '@/lib/api/community';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { FloatingBottomNav } from '@/components/navigation/FloatingBottomNav';

export default function CommunityPublicProfilePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const communityUuid = (params?.communityUuid as string) || '';

  const { isAuthenticated } = useAuthStore();
  const { addOrganization, setActiveWorkspace } = useWorkspaceStore();

  const [community, setCommunity] = useState<CommunityResponse | null>(null);
  const [members, setMembers] = useState<CommunityMemberDto[]>([]);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [polls, setPolls] = useState<CommunityPoll[]>([]);
  const [teams, setTeams] = useState<CommunityTeam[]>([]);
  const [matches, setMatches] = useState<CommunityMatch[]>([]);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'SESSIONS' | 'FEED' | 'TEAMS' | 'MEMBERS'>('SESSIONS');

  const [isJoining, setIsJoining] = useState(false);
  const [joinMessage, setJoinMessage] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const handleShare = async () => {
    try {
      const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
      if (navigator.share && community) {
        await navigator.share({
          title: community.name,
          text: community.description || `Join ${community.name} on Athlon`,
          url: shareUrl,
        });
      } else if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
      }
    } catch {
      // Ignore cancelled share sheet
    }
  };

  const fetchCommunityData = async () => {
    if (!communityUuid) return;
    try {
      setLoading(true);
      const [commRes, memRes, sessRes, postRes, pollRes, teamRes, matchRes] = await Promise.allSettled([
        CommunityService.getCommunity(communityUuid),
        CommunityService.getMembers(communityUuid).catch(() => []),
        CommunityService.getSessions(communityUuid).catch(() => []),
        CommunityService.getFeed(communityUuid).catch(() => []),
        CommunityService.getPolls(communityUuid).catch(() => []),
        CommunityService.getTeams(communityUuid).catch(() => []),
        CommunityService.getMatches(communityUuid).catch(() => []),
      ]);

      if (commRes.status === 'fulfilled') {
        const data = (commRes.value as any)?.data || commRes.value;
        setCommunity(data);
      }
      if (memRes.status === 'fulfilled') {
        const data = (memRes.value as any)?.data || memRes.value;
        setMembers(Array.isArray(data) ? data : []);
      }
      if (sessRes.status === 'fulfilled') {
        const data = (sessRes.value as any)?.data || sessRes.value;
        setSessions(Array.isArray(data) ? data : []);
      }
      if (postRes.status === 'fulfilled') {
        const data = (postRes.value as any)?.data || postRes.value;
        setPosts(Array.isArray(data) ? data : []);
      }
      if (pollRes.status === 'fulfilled') {
        const data = (pollRes.value as any)?.data || pollRes.value;
        setPolls(Array.isArray(data) ? data : []);
      }
      if (teamRes.status === 'fulfilled') {
        const data = (teamRes.value as any)?.data || teamRes.value;
        setTeams(Array.isArray(data) ? data : []);
      }
      if (matchRes.status === 'fulfilled') {
        const data = (matchRes.value as any)?.data || matchRes.value;
        setMatches(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load community details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunityData();
  }, [communityUuid]);

  const handleJoin = async () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/communities/${communityUuid}`);
      return;
    }
    try {
      setIsJoining(true);
      setJoinMessage(null);
      const res = await CommunityService.joinCommunity(communityUuid);
      const member = (res as any)?.data || res;

      if (community) {
        const targetOrgUuid = community.organizationUuid || community.orgUuid || community.communityUuid || communityUuid;
        if (member?.status === 'ACTIVE') {
          addOrganization({
            id: targetOrgUuid,
            name: community.name,
            type: 'COMMUNITY',
            role: 'MEMBER',
          });
          setCommunity({ ...community, currentUserStatus: 'ACTIVE', currentUserRole: 'MEMBER' });
          setJoinMessage('Welcome! You have joined this sports community.');
        } else {
          setCommunity({ ...community, currentUserStatus: 'REQUESTED' });
          setJoinMessage('Your request to join has been submitted for approval.');
        }
      }
    } catch (err: any) {
      console.error('Failed to join community:', err);
      setJoinMessage(err?.response?.data?.message || err?.message || 'Failed to join community. Active joined community limit (3) may be reached.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleRsvp = async (sessionUuid: string, status: 'GOING' | 'MAYBE' | 'NOT_GOING') => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/communities/${communityUuid}`);
      return;
    }
    try {
      await CommunityService.rsvpSession(sessionUuid, { status, guestsCount: 0 });
      fetchCommunityData();
    } catch (err) {
      console.error('Failed to RSVP session:', err);
    }
  };

  const handleVotePoll = async (pollId: number, optionId: number) => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/communities/${communityUuid}`);
      return;
    }
    try {
      await CommunityService.votePoll(pollId, [optionId]);
      fetchCommunityData();
    } catch (err) {
      console.error('Failed to vote:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen py-20 px-4 max-w-5xl mx-auto space-y-6">
        <div className="h-64 rounded-3xl bg-surface animate-pulse" />
        <div className="h-96 rounded-3xl bg-surface animate-pulse" />
      </div>
    );
  }

  if (!community) {
    return (
      <div className="min-h-screen py-20 px-4 max-w-lg mx-auto text-center space-y-4">
        <h2 className="text-xl font-bold text-foreground">Community not found</h2>
        <p className="text-xs text-foreground/60">This community may have been removed or is private.</p>
        <Link href="/communities" className="inline-flex px-4 py-2 rounded-xl bg-primary text-black font-bold text-xs">
          Return to Communities Directory
        </Link>
      </div>
    );
  }

  const isMember = community.currentUserStatus === 'ACTIVE';
  const isPending = community.currentUserStatus === 'REQUESTED';
  const memberCount = members.length || community.memberCount || 1;
  const targetOrgUuid = community.organizationUuid || community.orgUuid || community.communityUuid || communityUuid;

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--athlon-bg)' }}>
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW (< md) — APP-NATIVE COMMUNITY PROFILE
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-28">
        {/* Sticky Mobile Top Header */}
        <header
          className="sticky top-0 z-30 backdrop-blur-xl border-b px-3.5 py-3 flex items-center justify-between gap-2.5"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--athlon-bg) 88%, transparent)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/communities"
              aria-label="Back to Communities"
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 active:scale-95 transition-all"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <ArrowLeft className="w-4 h-4 text-foreground" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                <h1 className="text-xs font-black uppercase tracking-wider text-foreground truncate">
                  {community.name}
                </h1>
              </div>
              <p className="text-[10px] font-semibold text-foreground/55 truncate">
                {community.primarySport} Community · {community.city || community.area || 'All Areas'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share community"
            className="h-9 px-2.5 rounded-xl border flex items-center gap-1.5 text-[10px] font-bold text-foreground/75 active:scale-95 transition-all shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <Share2 className="w-3.5 h-3.5 text-primary" />
            <span>{copiedShare ? 'Copied' : 'Share'}</span>
          </button>
        </header>

        <div className="px-3.5 pt-3.5 space-y-4">
          {/* Compact Athletic Hero Card */}
          <section
            className="rounded-[24px] border p-4 relative overflow-hidden shadow-sm space-y-3.5"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {/* Top Energy Accent Line & Soft Glow */}
            <div
              className="absolute top-0 inset-x-0 h-[2px] opacity-80 pointer-events-none"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, var(--athlon-primary) 50%, transparent 100%)',
              }}
            />
            <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-primary/15 blur-2xl pointer-events-none" />

            {/* Avatar + Name + Badges */}
            <div className="flex items-center gap-3.5 relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/35 flex items-center justify-center text-2xl font-black text-primary shrink-0 shadow-sm overflow-hidden">
                  {community.logoUrl ? (
                    <img src={community.logoUrl} alt={community.name || 'Community'} className="w-full h-full object-cover" />
                  ) : (
                    (community.name || 'C').charAt(0).toUpperCase()
                  )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="text-lg font-black text-foreground tracking-tight leading-tight truncate">
                  {community.name}
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25">
                    {community.primarySport}
                  </span>
                  {community.visibility === 'PUBLIC' ? (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 inline-flex items-center gap-1">
                      <Globe className="w-2.5 h-2.5" /> Public
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 inline-flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" /> Approval
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <p className="text-xs text-foreground/70 leading-relaxed relative z-10">
              {community.description ||
                `Active ${community.primarySport} playing group organizing regular sessions and competitive fixtures.`}
            </p>

            {/* 3-Column Bento Stats Strip */}
            <div className="grid grid-cols-3 gap-2 relative z-10">
              <div
                className="p-2.5 rounded-2xl border text-center"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="flex items-center justify-center gap-1 text-primary mb-0.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[11px] font-black text-foreground truncate">
                  {community.city || community.area || 'All Areas'}
                </div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/45">Location</div>
              </div>

              <div
                className="p-2.5 rounded-2xl border text-center"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="flex items-center justify-center gap-1 text-primary mb-0.5">
                  <Users className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[11px] font-black font-mono text-foreground">{memberCount}</div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/45">
                  {memberCount === 1 ? 'Member' : 'Members'}
                </div>
              </div>

              <div
                className="p-2.5 rounded-2xl border text-center"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="flex items-center justify-center gap-1 text-primary mb-0.5">
                  <Activity className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[11px] font-black font-mono text-foreground">
                  {community.totalSessionsHosted ?? 0}
                </div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/45">Sessions</div>
              </div>
            </div>

            {/* Full-Width Primary CTA */}
            <div className="pt-0.5 relative z-10">
              {isMember ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveWorkspace(targetOrgUuid);
                    router.push(`/org/${targetOrgUuid}/dashboard`);
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer"
                  style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
                >
                  <span>Open Community Workspace</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : isPending ? (
                <div className="w-full py-3 px-4 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 font-extrabold text-xs uppercase tracking-wider border border-amber-500/30 flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Join Request Pending</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={isJoining}
                  className="w-full py-3 px-4 rounded-2xl bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                  style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
                >
                  <Plus className="w-4 h-4" strokeWidth={3} />
                  <span>{isJoining ? 'Joining...' : 'Join Community'}</span>
                </button>
              )}
            </div>

            {joinMessage && (
              <div className="p-3 rounded-2xl bg-primary/10 border border-primary/25 text-primary text-[11px] font-bold flex items-center gap-2 relative z-10">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{joinMessage}</span>
              </div>
            )}
          </section>

          {/* 4-Column Segmented Tab Bar (Zero Overflow / Clipping) */}
          <div
            className="grid grid-cols-4 gap-1 p-1 rounded-2xl border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            {[
              { key: 'SESSIONS', label: 'Sessions', icon: CalendarDays, count: sessions.length },
              { key: 'FEED', label: 'Feed', icon: MessageSquare, count: posts.length + polls.length },
              { key: 'TEAMS', label: 'Teams', icon: Activity, count: teams.length },
              { key: 'MEMBERS', label: 'Members', icon: Users, count: members.length },
            ].map((tab) => {
              const isSelected = activeTab === tab.key;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key as any)}
                  className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground/65 hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {tab.count > 0 && (
                      <span
                        className={`text-[9px] font-mono font-black px-1 rounded ${
                          isSelected ? 'bg-black/20 text-primary-foreground' : 'bg-foreground/10 text-foreground/70'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-black tracking-tight leading-none">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ─── MOBILE TAB 1: SESSIONS ─── */}
          {activeTab === 'SESSIONS' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-foreground/80">
                  Upcoming Games &amp; Sessions
                </h3>
                {isMember && (
                  <Link
                    href={`/org/${targetOrgUuid}/sessions`}
                    className="px-2.5 py-1 rounded-lg bg-primary/15 text-primary text-[10.5px] font-black flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Host Game</span>
                  </Link>
                )}
              </div>

              {sessions.length === 0 ? (
                <div
                  className="p-7 text-center rounded-3xl border border-dashed space-y-2.5"
                  style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-card)' }}
                >
                  <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
                    <CalendarDays className="w-5 h-5 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-black text-foreground">No upcoming sessions yet</p>
                    <p className="text-[11px] text-foreground/55 max-w-[240px] mx-auto leading-snug">
                      {isMember
                        ? 'Be the first to schedule a match or practice session for this group.'
                        : 'Join this community to get notified when new games are posted.'}
                    </p>
                  </div>
                  {isMember && (
                    <Link
                      href={`/org/${targetOrgUuid}/sessions`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-[11px] uppercase tracking-wider mt-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Schedule Session</span>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.map((sess) => (
                    <div
                      key={sess.sessionUuid}
                      className="p-4 rounded-2xl border space-y-3 shadow-xs"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                            {sess.sport}
                          </span>
                          <h4 className="font-black text-sm text-foreground mt-1 leading-snug">{sess.title}</h4>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shrink-0">
                          {sess.status}
                        </span>
                      </div>

                      <div
                        className="p-2.5 rounded-xl border space-y-1.5 text-[11px]"
                        style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-foreground/55 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-primary" /> Time
                          </span>
                          <span className="font-mono font-bold text-foreground">
                            {sess.sessionDate} · {sess.startTime}–{sess.endTime}
                          </span>
                        </div>
                        {sess.venueName && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-foreground/55 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-primary" /> Venue
                            </span>
                            <span className="font-semibold text-primary truncate max-w-[180px]">{sess.venueName}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-foreground/55 flex items-center gap-1">
                            <Users className="w-3 h-3 text-primary" /> Players
                          </span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {sess.goingCount}
                            {sess.maxParticipants ? ` / ${sess.maxParticipants}` : ''} going
                          </span>
                        </div>
                        {sess.costPerPerson ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-foreground/55">Entry / Person</span>
                            <span className="font-mono font-bold text-foreground">₹{sess.costPerPerson}</span>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRsvp(sess.sessionUuid, 'GOING')}
                          className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer ${
                            sess.currentUserRsvp === 'GOING'
                              ? 'bg-emerald-500 text-black shadow-sm'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          ✓ Going ({sess.goingCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRsvp(sess.sessionUuid, 'MAYBE')}
                          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                            sess.currentUserRsvp === 'MAYBE'
                              ? 'bg-amber-500 text-black'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          Maybe
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── MOBILE TAB 2: FEED & POLLS ─── */}
          {activeTab === 'FEED' && (
            <div className="space-y-4">
              {polls.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5 px-0.5">
                    <Vote className="w-3.5 h-3.5" />
                    <span>Active Polls</span>
                  </h3>
                  {polls.map((poll) => (
                    <div
                      key={poll.pollId}
                      className="p-4 rounded-2xl border space-y-2.5 shadow-xs"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <h4 className="font-black text-xs text-foreground leading-snug">{poll.question}</h4>
                      <div className="space-y-2">
                        {poll.options.map((opt) => {
                          const hasVoted = poll.userVotedOptionIds?.includes(opt.optionId);
                          const pct = poll.totalVotes > 0 ? Math.round((opt.votesCount / poll.totalVotes) * 100) : 0;
                          return (
                            <button
                              key={opt.optionId}
                              type="button"
                              onClick={() => handleVotePoll(poll.pollId, opt.optionId)}
                              className="w-full relative p-2.5 rounded-xl border text-left overflow-hidden cursor-pointer"
                              style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                            >
                              <div
                                className="absolute inset-y-0 left-0 bg-primary/20 transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                              <div className="relative z-10 flex items-center justify-between text-[11px] font-bold text-foreground gap-2">
                                <span className="flex items-center gap-1.5 truncate">
                                  {hasVoted && <span className="text-primary font-black">✓</span>}
                                  <span className="truncate">{opt.optionText}</span>
                                </span>
                                <span className="font-mono text-[10px] text-foreground/65 shrink-0">
                                  {pct}% ({opt.votesCount})
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-foreground/75 px-0.5">
                  Community Highlights
                </h3>
                {posts.length === 0 ? (
                  <div
                    className="p-7 text-center rounded-3xl border border-dashed text-xs text-foreground/55 space-y-2"
                    style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-card)' }}
                  >
                    <MessageSquare className="w-6 h-6 text-primary/70 mx-auto" />
                    <p className="font-bold text-foreground/75">No posts yet</p>
                    <p className="text-[11px] text-foreground/50">Community announcements and updates will appear here.</p>
                  </div>
                ) : (
                  posts.map((post) => (
                    <div
                      key={post.postId}
                      className="p-4 rounded-2xl border space-y-2.5 shadow-xs"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-primary/15 text-primary font-black text-xs flex items-center justify-center shrink-0">
                            {post.userName ? post.userName.charAt(0).toUpperCase() : 'A'}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-xs text-foreground truncate">{post.userName}</p>
                            <p className="text-[10px] text-foreground/50">
                              {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Recent'}
                            </p>
                          </div>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-surface text-foreground/60 border shrink-0"
                          style={{ borderColor: 'var(--athlon-border)' }}
                        >
                          {post.type}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/80 whitespace-pre-line leading-relaxed">{post.content}</p>
                      <div
                        className="flex items-center gap-4 pt-2 border-t text-[11px] text-foreground/60"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        <span className="flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5" />
                          <span className="font-mono">{post.likesCount || 0}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="font-mono">{post.commentsCount || 0}</span>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ─── MOBILE TAB 3: TEAMS & MATCHES ─── */}
          {activeTab === 'TEAMS' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-foreground/80 px-0.5">
                  Community Squads ({teams.length})
                </h3>
                {teams.length === 0 ? (
                  <div
                    className="p-7 text-center rounded-3xl border border-dashed text-xs text-foreground/55 space-y-2"
                    style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-card)' }}
                  >
                    <Trophy className="w-6 h-6 text-primary/70 mx-auto" />
                    <p className="font-bold text-foreground/75">No internal teams formed yet</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {teams.map((team) => (
                      <div
                        key={team.teamId}
                        className="p-3.5 rounded-2xl border flex items-center justify-between gap-3"
                        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-black text-sm shrink-0">
                            {(team.name || 'T').charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-black text-xs text-foreground truncate">{team.name}</h4>
                            <p className="text-[10px] text-foreground/50">{team.sport}</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-surface border text-[10.5px] font-mono font-bold text-primary shrink-0" style={{ borderColor: 'var(--athlon-border)' }}>
                          {team.matchesWon}W - {team.matchesLost}L
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {matches.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-foreground/80 px-0.5">
                    Recent Match Results
                  </h3>
                  <div className="space-y-2">
                    {matches.map((match) => (
                      <div
                        key={match.matchId}
                        className="p-3.5 rounded-2xl border space-y-1.5"
                        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="flex items-center justify-between text-[10px] text-foreground/50">
                          <span>{match.matchDate}</span>
                          <span className="text-primary font-bold">{match.sport}</span>
                        </div>
                        <div className="flex items-center justify-between font-black text-xs text-foreground gap-2">
                          <span className="truncate">{match.teamAName}</span>
                          <span className="font-mono text-primary shrink-0">
                            {match.scoreA || '-'} : {match.scoreB || '-'}
                          </span>
                          <span className="truncate text-right">{match.teamBName}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── MOBILE TAB 4: MEMBERS ─── */}
          {activeTab === 'MEMBERS' && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-foreground/80 px-0.5">
                Member Roster ({members.length})
              </h3>
              {members.length === 0 ? (
                <div
                  className="p-7 text-center rounded-3xl border border-dashed text-xs text-foreground/55 space-y-2"
                  style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-card)' }}
                >
                  <Users className="w-6 h-6 text-primary/70 mx-auto" />
                  <p className="font-bold text-foreground/75">No public roster members yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {members.map((m, idx) => {
                    const memberName = m.fullName || (m as any).userName || (m as any).name || 'Member';
                    return (
                    <div
                      key={m.memberId ?? idx}
                      className="p-3 rounded-2xl border flex items-center justify-between gap-2.5"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-full bg-surface border flex items-center justify-center font-black text-xs text-primary shrink-0 overflow-hidden"
                          style={{ borderColor: 'var(--athlon-border)' }}
                        >
                          {m.photoUrl ? (
                            <img src={m.photoUrl} alt={memberName} className="w-full h-full object-cover" />
                          ) : (
                            memberName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-black text-xs text-foreground truncate">{memberName}</p>
                          <p className="text-[10px] text-foreground/50">{m.sessionsAttended ?? 0} sessions attended</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25 shrink-0">
                        {m.role || 'MEMBER'}
                      </span>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Floating Bottom Navigation */}
        <FloatingBottomNav
          zIndexClass="z-40"
          breakpointClass="md:hidden"
          leftItems={[
            { label: 'Home', href: isAuthenticated ? '/home' : '/', iconType: 'home', active: false },
            { label: 'Events', href: isAuthenticated ? '/home/tournaments' : '/tournaments', iconType: 'tournaments', active: false },
          ]}
          rightItems={[
            { label: 'Bookings', href: isAuthenticated ? '/home/bookings' : '/bookings', iconType: 'bookings', active: false },
            { label: 'Profile', href: isAuthenticated ? '/profile' : '/login', iconType: 'profile', active: false },
          ]}
        />
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW (>= md)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block pb-24">
      {/* ─── Hero Cover & Identity Card ─── */}
      <div className="border-b" style={{ borderColor: 'var(--athlon-border)' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-6">
          <Link
            href="/communities"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground/60 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Communities</span>
          </Link>

          <div
            className="p-6 sm:p-8 rounded-3xl border shadow-xl relative overflow-hidden"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="flex items-start gap-4 sm:gap-5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/40 flex items-center justify-center text-3xl font-black text-primary shrink-0 shadow-lg">
                  {community.logoUrl ? (
                    <img src={community.logoUrl} alt={community.name || 'Community'} className="w-full h-full object-cover rounded-3xl" />
                  ) : (
                    (community.name || 'C').charAt(0).toUpperCase()
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                      {community.name}
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
                      {community.primarySport}
                    </span>
                    {community.visibility === 'PUBLIC' ? (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <Globe className="w-2.5 h-2.5" /> Public Group
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Approval Required
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-foreground/70 max-w-2xl leading-relaxed">
                    {community.description || `Active ${community.primarySport} playing group organizing regular sessions and competitive fixtures.`}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-foreground/60 flex-wrap pt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      <span>{community.city || community.area || 'All Areas'}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-primary" />
                      <span className="font-mono font-bold text-foreground">{members.length || community.memberCount || 1}</span> members
                    </span>
                    <span className="flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5 text-primary" />
                      <span>{community.totalSessionsHosted} sessions hosted</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 shrink-0">
                {isMember ? (
                  <button
                    onClick={() => {
                      const targetOrgUuid = community.organizationUuid || community.orgUuid || community.communityUuid || communityUuid;
                      setActiveWorkspace(targetOrgUuid);
                      router.push(`/org/${targetOrgUuid}/dashboard`);
                    }}
                    className="px-6 py-3 rounded-2xl bg-primary text-black font-black text-sm flex items-center gap-2 transition-all shadow-[0_4px_16px_var(--athlon-primary-glow)] active:scale-95 cursor-pointer"
                  >
                    <span>Open Workspace</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : isPending ? (
                  <div className="px-5 py-3 rounded-2xl bg-amber-500/15 text-amber-400 font-bold text-xs border border-amber-500/30 flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>Join Request Pending</span>
                  </div>
                ) : (
                  <button
                    onClick={handleJoin}
                    disabled={isJoining}
                    className="px-6 py-3 rounded-2xl bg-primary hover:bg-primary/90 text-black font-black text-sm flex items-center gap-2 transition-all shadow-[0_4px_16px_var(--athlon-primary-glow)] active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" strokeWidth={3} />
                    <span>{isJoining ? 'Joining...' : 'Join Community'}</span>
                  </button>
                )}
              </div>
            </div>

            {joinMessage && (
              <div className="mt-4 p-3.5 rounded-2xl bg-primary/10 border border-primary/25 text-primary text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{joinMessage}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Navigation Tabs ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div className="flex items-center gap-2 border-b pb-3 overflow-x-auto hide-scrollbar" style={{ borderColor: 'var(--athlon-border)' }}>
          {[
            { key: 'SESSIONS', label: "Let's Play Sessions", icon: CalendarDays, count: sessions.length },
            { key: 'FEED', label: 'Community Feed & Polls', icon: MessageSquare, count: posts.length + polls.length },
            { key: 'TEAMS', label: 'Internal Teams & Matches', icon: Activity, count: teams.length },
            { key: 'MEMBERS', label: 'Member Roster', icon: Users, count: members.length },
          ].map((tab) => {
            const isSelected = activeTab === tab.key;
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-primary text-black shadow-md'
                    : 'text-foreground/70 hover:text-foreground hover:bg-surface'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono font-black ${
                      isSelected ? 'bg-black/20 text-black' : 'bg-surface text-foreground/60'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ─── TAB 1: Let's Play Sessions ─── */}
        {activeTab === 'SESSIONS' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-foreground">Upcoming Games &amp; Sessions</h3>
              {isMember && (
                <Link
                  href={`/org/${community.orgUuid}/sessions`}
                  className="px-3.5 py-1.5 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-black text-xs font-bold transition-all flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Host New Game</span>
                </Link>
              )}
            </div>

            {sessions.length === 0 ? (
              <div
                className="p-12 text-center rounded-3xl border border-dashed space-y-3"
                style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-card)' }}
              >
                <CalendarDays className="w-10 h-10 text-primary mx-auto opacity-70" />
                <p className="text-xs font-bold text-foreground/70">No upcoming sessions scheduled yet</p>
                {isMember ? (
                  <Link
                    href={`/org/${community.orgUuid}/sessions`}
                    className="inline-flex px-4 py-2 rounded-xl bg-primary text-black font-extrabold text-xs"
                  >
                    Schedule &quot;Let&apos;s Play&quot; Session
                  </Link>
                ) : (
                  <p className="text-[11px] text-foreground/50">Join community to be notified when games are posted!</p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sessions.map((sess) => (
                  <div
                    key={sess.sessionUuid}
                    className="p-5 rounded-2xl border space-y-4"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                          {sess.sport}
                        </span>
                        <h4 className="font-black text-base text-foreground mt-1">{sess.title}</h4>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        {sess.status}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface border space-y-1.5 text-xs text-foreground/80" style={{ borderColor: 'var(--athlon-border)' }}>
                      <div className="flex items-center justify-between">
                        <span className="text-foreground/50">Date &amp; Time:</span>
                        <span className="font-mono font-bold text-foreground">
                          {sess.sessionDate} • {sess.startTime} - {sess.endTime}
                        </span>
                      </div>
                      {sess.venueName && (
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/50">Venue:</span>
                          <span className="font-semibold text-primary truncate max-w-[200px]">{sess.venueName}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-foreground/50">RSVP Going:</span>
                        <span className="font-mono font-bold text-emerald-400">
                          {sess.goingCount} {sess.maxParticipants ? `/ ${sess.maxParticipants}` : ''} players
                        </span>
                      </div>
                      {sess.costPerPerson ? (
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/50">Cost / Person:</span>
                          <span className="font-mono font-bold text-foreground">₹{sess.costPerPerson}</span>
                        </div>
                      ) : null}
                    </div>

                    {/* Quick RSVP Buttons */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => handleRsvp(sess.sessionUuid, 'GOING')}
                        className={`flex-1 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                          sess.currentUserRsvp === 'GOING'
                            ? 'bg-emerald-500 text-black shadow-md'
                            : 'bg-surface hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        ✓ Going ({sess.goingCount})
                      </button>
                      <button
                        onClick={() => handleRsvp(sess.sessionUuid, 'MAYBE')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          sess.currentUserRsvp === 'MAYBE'
                            ? 'bg-amber-500 text-black'
                            : 'bg-surface hover:bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        Maybe
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 2: Community Feed & Polls ─── */}
        {activeTab === 'FEED' && (
          <div className="space-y-6 max-w-2xl">
            {/* Polls Section */}
            {polls.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Vote className="w-4 h-4" />
                  <span>Active Community Polls</span>
                </h3>
                {polls.map((poll) => (
                  <div
                    key={poll.pollId}
                    className="p-5 rounded-2xl border space-y-3 shadow-md"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <h4 className="font-black text-sm text-foreground">{poll.question}</h4>
                    <div className="space-y-2">
                      {poll.options.map((opt) => {
                        const hasVoted = poll.userVotedOptionIds?.includes(opt.optionId);
                        const pct = poll.totalVotes > 0 ? Math.round((opt.votesCount / poll.totalVotes) * 100) : 0;

                        return (
                          <button
                            key={opt.optionId}
                            onClick={() => handleVotePoll(poll.pollId, opt.optionId)}
                            className="w-full relative p-3 rounded-xl border text-left overflow-hidden group transition-all cursor-pointer"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            <div
                              className="absolute top-0 left-0 bottom-0 bg-primary/20 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative z-10 flex items-center justify-between text-xs font-bold text-foreground">
                              <span className="flex items-center gap-2">
                                {hasVoted && <span className="text-primary font-black">✓</span>}
                                <span>{opt.optionText}</span>
                              </span>
                              <span className="font-mono text-foreground/60">{pct}% ({opt.votesCount})</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Posts Stream */}
            <div className="space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-foreground/70">Community Highlights</h3>
              {posts.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed text-xs text-foreground/50" style={{ borderColor: 'var(--athlon-border)' }}>
                  No posts yet in this community feed.
                </div>
              ) : (
                posts.map((post) => (
                  <div
                    key={post.postId}
                    className="p-5 rounded-2xl border space-y-3"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold text-xs flex items-center justify-center">
                          {post.userName ? post.userName.charAt(0).toUpperCase() : 'A'}
                        </div>
                        <div>
                          <p className="font-black text-xs text-foreground">{post.userName}</p>
                          <p className="text-[10px] text-foreground/50">{post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Recent'}</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-surface text-foreground/60 border" style={{ borderColor: 'var(--athlon-border)' }}>
                        {post.type}
                      </span>
                    </div>

                    <p className="text-xs text-foreground/80 whitespace-pre-line leading-relaxed">{post.content}</p>

                    <div className="flex items-center gap-4 pt-2 border-t text-xs text-foreground/60" style={{ borderColor: 'var(--athlon-border)' }}>
                      <button className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer">
                        <Heart className="w-3.5 h-3.5" />
                        <span className="font-mono">{post.likesCount || 0}</span>
                      </button>
                      <button className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span className="font-mono">{post.commentsCount || 0}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ─── TAB 3: Internal Teams & Matches ─── */}
        {activeTab === 'TEAMS' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-black text-foreground">Community Squads &amp; Internal Teams</h3>
              {teams.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed text-xs text-foreground/50" style={{ borderColor: 'var(--athlon-border)' }}>
                  No internal teams formed yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {teams.map((team) => (
                    <div
                      key={team.teamId}
                      className="p-4 rounded-2xl border space-y-2"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black text-base">
                          {(team.name || 'T').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-foreground">{team.name}</h4>
                          <p className="text-[10px] text-foreground/50">{team.sport}</p>
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-surface border text-[11px] font-mono flex items-center justify-between text-foreground/70" style={{ borderColor: 'var(--athlon-border)' }}>
                        <span>Record:</span>
                        <span className="font-bold text-primary">{team.matchesWon}W - {team.matchesLost}L</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {matches.length > 0 && (
              <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                <h3 className="text-sm font-black text-foreground">Recent Friendly Match Results</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {matches.map((match) => (
                    <div
                      key={match.matchId}
                      className="p-4 rounded-2xl border space-y-2"
                      style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div className="flex items-center justify-between text-[10px] text-foreground/50">
                        <span>{match.matchDate}</span>
                        <span className="text-primary font-bold">{match.sport}</span>
                      </div>
                      <div className="flex items-center justify-between font-black text-xs text-foreground">
                        <span>{match.teamAName}</span>
                        <span className="font-mono text-primary">{match.scoreA || '-'} : {match.scoreB || '-'}</span>
                        <span>{match.teamBName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 4: Member Roster ─── */}
        {activeTab === 'MEMBERS' && (
          <div className="space-y-4">
            <h3 className="text-sm font-black text-foreground">Community Roster ({members.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {members.map((m, idx) => {
                const memberName = m.fullName || (m as any).userName || (m as any).name || 'Member';
                return (
                <div
                  key={m.memberId ?? idx}
                  className="p-3.5 rounded-2xl border flex items-center justify-between gap-3"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-surface border flex items-center justify-center font-bold text-xs text-primary shrink-0" style={{ borderColor: 'var(--athlon-border)' }}>
                      {m.photoUrl ? (
                        <img src={m.photoUrl} alt={memberName} className="w-full h-full object-cover rounded-full" />
                      ) : (
                        memberName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-black text-xs text-foreground truncate">{memberName}</p>
                      <p className="text-[10px] text-foreground/50">{m.sessionsAttended ?? 0} sessions attended</p>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25 shrink-0">
                    {m.role || 'MEMBER'}
                  </span>
                </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
