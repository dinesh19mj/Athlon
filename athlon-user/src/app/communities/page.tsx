'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users,
  Search,
  Plus,
  MapPin,
  CalendarDays,
  Trophy,
  ShieldCheck,
  Activity,
  ChevronRight,
  Filter,
  Sparkles,
  Lock,
  Globe,
  CheckCircle2,
  AlertCircle,
  X,
  Compass,
  Zap,
} from 'lucide-react';
import { Athlon3DIcon } from '@/components/common/Athlon3DIcon';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { FloatingBottomNav } from '@/components/navigation/FloatingBottomNav';
import { CommunityService, CommunityResponse, CreateCommunityRequest } from '@/lib/api/community';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';

interface SportCategory {
  name: string;
  emoji: string;
}

const POPULAR_SPORTS: SportCategory[] = [
  { name: 'All', emoji: '🏆' },
  { name: 'Badminton', emoji: '🏸' },
  { name: 'Tennis', emoji: '🎾' },
  { name: 'Pickleball', emoji: '🏓' },
  { name: 'Cricket', emoji: '🏏' },
  { name: 'Football', emoji: '⚽' },
  { name: 'Basketball', emoji: '🏀' },
  { name: 'Table Tennis', emoji: '🏓' },
  { name: 'Volleyball', emoji: '🏐' },
  { name: 'Squash', emoji: '🎾' },
];

export default function CommunitiesDirectoryPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { addOrganization, setActiveWorkspace } = useWorkspaceStore();

  const [communities, setCommunities] = useState<CommunityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSport, setSelectedSport] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'DISCOVER' | 'MY_COMMUNITIES'>('DISCOVER');

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateCommunityRequest>({
    name: '',
    description: '',
    primarySport: 'Badminton',
    city: '',
    area: '',
    venueName: '',
    visibility: 'PUBLIC',
  });

  const fetchCommunities = async () => {
    try {
      setLoading(true);
      if (activeTab === 'MY_COMMUNITIES') {
        const res = await CommunityService.getMyCommunities();
        const data = (res as any)?.data || res;
        setCommunities(Array.isArray(data) ? data : []);
      } else {
        const res = await CommunityService.listCommunities({
          sport: selectedSport !== 'All' ? selectedSport : undefined,
          query: searchQuery.trim() || undefined,
        });
        const data = (res as any)?.data || res;
        setCommunities(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load communities:', err);
      setCommunities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, [selectedSport, activeTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCommunities();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setCreateError('Please enter a community name');
      return;
    }
    try {
      setIsCreating(true);
      setCreateError(null);
      const res = await CommunityService.createCommunity(formData);
      const created = (res as any)?.data || res;

      if (created && created.orgUuid) {
        addOrganization({
          id: created.orgUuid,
          name: created.name,
          type: 'COMMUNITY',
          role: 'OWNER',
        });
        setActiveWorkspace(created.orgUuid);
        setShowCreateModal(false);
        router.push(`/org/${created.orgUuid}/dashboard`);
      } else {
        setShowCreateModal(false);
        fetchCommunities();
      }
    } catch (err: any) {
      console.error('Failed to create community:', err);
      setCreateError(err?.response?.data?.message || err?.message || 'Failed to create community. Free plan limit may be reached.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="max-w-7xl mx-auto px-3.5 pt-3 sm:px-6 lg:px-8 sm:pt-6 space-y-3.5 sm:space-y-5">

        {/* ─── Unified Hero Header & Controls Card ─── */}
        <div
          className="rounded-[22px] border shadow-xs overflow-hidden relative"
          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
        >
          {/* Ambient Glow */}
          <div
            className="absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-15 blur-3xl pointer-events-none"
            style={{ backgroundColor: 'var(--athlon-primary)' }}
          />

          {/* Top Title Row */}
          <div className="relative z-10 px-4 pt-3.5 pb-3 sm:px-5 sm:py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-primary/12 border border-primary/25 text-primary flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-xl font-black text-foreground tracking-tight leading-tight truncate">
                    Sports Communities
                  </h1>
                  {!loading && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-primary/12 text-primary border border-primary/25 shrink-0">
                      {communities.length}
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground font-semibold mt-0.5 leading-snug">
                  Join local circles, RSVP for games &amp; play together
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (!isAuthenticated) {
                  router.push('/login?redirect=/communities');
                  return;
                }
                setShowCreateModal(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Create Circle</span>
            </button>
          </div>

          {/* Controls Strip: Cleanly Stacked on Mobile, Inline on Desktop */}
          <div className="relative z-10 px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-border/70 bg-surface/55 flex flex-col sm:flex-row sm:items-center gap-2.5">
            {/* 2-Column Segmented Switcher */}
            <div
              className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl border bg-background/70 shrink-0"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <button
                onClick={() => setActiveTab('DISCOVER')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'DISCOVER'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-foreground/70 hover:text-foreground'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explore</span>
              </button>
              <button
                onClick={() => setActiveTab('MY_COMMUNITIES')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'MY_COMMUNITIES'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-foreground/70 hover:text-foreground'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>My Circles</span>
              </button>
            </div>

            {/* Full-Width Search Bar (Zero Squishing on Mobile) */}
            <form onSubmit={handleSearchSubmit} className="flex-1 min-w-0">
              <div
                className="flex items-center h-9 px-3 rounded-xl border bg-card transition-all focus-within:border-primary gap-2"
                style={{ borderColor: 'var(--athlon-border)' }}
              >
                <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search circles by name or city..."
                  className="w-full min-w-0 bg-transparent text-xs font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      fetchCommunities();
                    }}
                    className="p-0.5 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-primary/12 hover:bg-primary/20 text-primary text-[11px] font-black shrink-0 transition-colors cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ─── Sport Category Horizontal Filter Pills ─── */}
        {activeTab === 'DISCOVER' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            {POPULAR_SPORTS.map((sport) => {
              const isSelected = selectedSport === sport.name;
              return (
                <button
                  key={sport.name}
                  onClick={() => setSelectedSport(sport.name)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border cursor-pointer active:scale-95 flex items-center gap-1.5 shrink-0 ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs font-black'
                      : 'bg-card text-foreground/75 hover:text-foreground hover:border-primary/40 border-border/80'
                  }`}
                >
                  <span>{sport.emoji}</span>
                  <span>{sport.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* ─── Communities Cards Grid ─── */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-36 rounded-[22px] bg-card animate-pulse border"
                style={{ borderColor: 'var(--athlon-border)' }}
              />
            ))}
          </div>
        ) : communities.length === 0 ? (
          <div
            className="py-10 px-6 text-center rounded-[22px] border shadow-xs flex flex-col items-center gap-3"
            style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-card)' }}
          >
            <div className="w-12 h-12 rounded-2xl bg-primary/12 border border-primary/25 text-primary flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black text-foreground">No Communities Found</h3>
              <p className="text-xs text-muted-foreground max-w-[260px] mx-auto leading-relaxed">
                {activeTab === 'MY_COMMUNITIES'
                  ? "You haven't joined or created any sports circles yet."
                  : 'Be the first to start a sports circle for this sport or city!'}
              </p>
            </div>
            <button
              onClick={() => {
                if (!isAuthenticated) {
                  router.push('/login?redirect=/communities');
                  return;
                }
                setShowCreateModal(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs inline-flex items-center gap-1.5 shadow-sm shadow-primary/25 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Create Circle</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {communities.map((comm, idx) => {
              const commUuid = comm.organizationUuid || comm.orgUuid || comm.communityUuid || String(comm.organizationId || idx);
              const isJoined = comm.currentUserStatus === 'ACTIVE';
              const isPending = comm.currentUserStatus === 'REQUESTED';
              const gamesHosted = comm.sessionsCount ?? comm.totalSessionsHosted ?? 0;
              const memberTotal = comm.memberCount || 1;
              const locationDisplay = comm.city || comm.location || comm.area || 'All Areas';

              return (
                <div
                  key={commUuid}
                  className="rounded-[22px] border shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-200 flex flex-col justify-between relative overflow-hidden group"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  {/* Subtle Top-Right Accent Wash */}
                  <div
                    className="absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-10 blur-2xl pointer-events-none group-hover:opacity-20 transition-opacity"
                    style={{ backgroundColor: 'var(--athlon-primary)' }}
                  />

                  {/* Card Main Content */}
                  <div className="relative z-10 p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-base font-black text-primary shrink-0 overflow-hidden">
                          {comm.logoUrl ? (
                            <img src={comm.logoUrl} alt={comm.name} className="w-full h-full object-cover" />
                          ) : (
                            (comm.name || 'C').charAt(0).toUpperCase()
                          )}
                        </div>

                        <div className="min-w-0 space-y-1">
                          <Link href={`/communities/${commUuid}`} className="block">
                            <h3 className="font-black text-sm text-foreground group-hover:text-primary transition-colors tracking-tight truncate leading-tight">
                              {comm.name}
                            </h3>
                          </Link>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9.5px] font-black uppercase tracking-wider text-primary px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
                              {comm.primarySport}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-semibold flex items-center gap-0.5 truncate">
                              <MapPin className="w-3 h-3 text-primary shrink-0" />
                              <span className="truncate max-w-[115px]">{locationDisplay}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {comm.visibility === 'PUBLIC' ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 inline-flex items-center gap-1">
                            <Globe className="w-2.5 h-2.5" /> Public
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25 inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> Request
                          </span>
                        )}
                      </div>
                    </div>

                    {comm.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {comm.description}
                      </p>
                    )}
                  </div>

                  {/* Card Footer Strip */}
                  <div className="relative z-10 px-4 py-2.5 border-t border-border/60 bg-surface/50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-primary" />
                        <span className="font-mono font-black text-foreground">{memberTotal}</span>
                        <span>{memberTotal === 1 ? 'player' : 'players'}</span>
                      </span>
                      {gamesHosted > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5 text-primary" />
                          <span className="font-mono font-black text-foreground">{gamesHosted}</span>
                          <span>{gamesHosted === 1 ? 'game' : 'games'}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isJoined ? (
                        <Link
                          href={`/org/${commUuid}/dashboard`}
                          className="h-8 px-3 rounded-xl bg-primary text-primary-foreground font-black text-[11px] inline-flex items-center gap-1 shadow-xs hover:brightness-110 active:scale-95 transition-all"
                        >
                          <span>Workspace</span>
                          <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                        </Link>
                      ) : isPending ? (
                        <span className="px-2.5 py-1 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 font-bold text-[10.5px] border border-amber-500/25">
                          Pending
                        </span>
                      ) : (
                        <Link
                          href={`/communities/${commUuid}`}
                          className="h-8 px-3 rounded-xl bg-primary/12 hover:bg-primary hover:text-primary-foreground text-primary border border-primary/25 font-black text-[11px] inline-flex items-center gap-1 transition-all active:scale-95"
                        >
                          <span>View Circle</span>
                          <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── Floating Action Button (Create Circle) ─── */}
      <Athlon3DFAB
        onClick={() => {
          if (!isAuthenticated) {
            router.push('/login?redirect=/communities');
            return;
          }
          setShowCreateModal(true);
        }}
        label="Create Circle"
        title="Create Circle"
        ariaLabel="Create Circle"
      />

      {/* ─── Mobile Floating Pill Bottom Navigation Bar ─── */}
      <FloatingBottomNav
        zIndexClass="z-30"
        leftItems={[
          { label: 'Home', href: isAuthenticated ? '/home' : '/', iconType: 'home', active: false },
          { label: 'Events', href: isAuthenticated ? '/home/tournaments' : '/tournaments', iconType: 'tournaments', active: false },
        ]}
        rightItems={[
          { label: 'Live', href: '/live-score', iconType: 'live-score', active: false },
          { label: 'Profile', href: isAuthenticated ? '/profile' : '/login?redirect=/profile', iconType: 'profile', active: false },
        ]}
      />

      {/* ─── Create Community Modal ─── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div
            className="w-full max-w-lg rounded-2xl sm:rounded-3xl border shadow-2xl p-4 sm:p-6 space-y-4 relative overflow-hidden max-h-[92vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-black text-sm">
                  🏸
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-foreground">Create Sports Circle</h3>
                  <p className="text-[10px] text-foreground/60">Free Tier • Upgrade to PRO anytime</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-foreground/40 hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 flex items-start gap-2 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              <div className="text-[11px] text-foreground/80 leading-snug">
                <span className="font-bold text-foreground">Free Tier:</span> Unlimited members, weekly sessions, feed, friendly matches &amp; expense ledger. You can upgrade to <span className="font-bold text-amber-600 dark:text-amber-400">PRO</span> anytime to unlock Tournaments &amp; Cups.
              </div>
            </div>

            {createError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-foreground/70">
                  Community Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Bangalore Smashers Club"
                  className="w-full px-3 py-2 rounded-xl bg-surface border text-xs text-foreground focus:outline-none focus:border-primary transition-colors"
                  style={{ borderColor: 'var(--athlon-border)' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-foreground/70">
                    Primary Sport *
                  </label>
                  <select
                    value={formData.primarySport}
                    onChange={(e) => setFormData({ ...formData, primarySport: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-surface border text-xs text-foreground focus:outline-none focus:border-primary transition-colors"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    {POPULAR_SPORTS.filter((s) => s.name !== 'All').map((sport) => (
                      <option key={sport.name} value={sport.name} className="bg-neutral-900 text-white">
                        {sport.emoji} {sport.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-foreground/70">
                    City / Location
                  </label>
                  <input
                    type="text"
                    value={formData.city || ''}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Bengaluru"
                    className="w-full px-3 py-2 rounded-xl bg-surface border text-xs text-foreground focus:outline-none focus:border-primary transition-colors"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-foreground/70">
                  Description / Bio
                </label>
                <textarea
                  rows={2}
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description about regular sessions and play style..."
                  className="w-full px-3 py-2 rounded-xl bg-surface border text-xs text-foreground focus:outline-none focus:border-primary transition-colors resize-none"
                  style={{ borderColor: 'var(--athlon-border)' }}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-foreground/70">
                  Access &amp; Privacy
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, visibility: 'PUBLIC' })}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      formData.visibility === 'PUBLIC'
                        ? 'bg-primary/15 border-primary text-foreground font-bold'
                        : 'bg-surface border-border text-foreground/60'
                    }`}
                    style={{ borderColor: formData.visibility === 'PUBLIC' ? 'var(--athlon-primary)' : 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center gap-1 text-[11px] font-black">
                      <Globe className="w-3 h-3 text-primary" />
                      <span>Public</span>
                    </div>
                    <p className="text-[9px] text-foreground/50 mt-0.5">Instant join</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, visibility: 'APPROVAL_REQUIRED' })}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      formData.visibility === 'APPROVAL_REQUIRED'
                        ? 'bg-primary/15 border-primary text-foreground font-bold'
                        : 'bg-surface border-border text-foreground/60'
                    }`}
                    style={{ borderColor: formData.visibility === 'APPROVAL_REQUIRED' ? 'var(--athlon-primary)' : 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center gap-1 text-[11px] font-black">
                      <Lock className="w-3 h-3 text-amber-400" />
                      <span>Approval Req.</span>
                    </div>
                    <p className="text-[9px] text-foreground/50 mt-0.5">Admin approval</p>
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 rounded-xl bg-surface hover:bg-card text-foreground font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-black font-black text-xs flex items-center gap-1.5 transition-all shadow-[0_2px_10px_var(--athlon-primary-glow)] disabled:opacity-50 cursor-pointer"
                >
                  {isCreating ? 'Creating...' : 'Create Circle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
