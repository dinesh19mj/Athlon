'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Users,
  Search,
  RefreshCw,
  Share2,
  ArrowLeft,
  Shield,
  Crown,
  Zap,
  Coins,
  UserCheck,
  Check,
  X,
  Trash2,
  UserPlus,
  Phone,
  Mail,
  Calendar,
  Activity,
  AlertCircle,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Filter,
  CheckCircle2,
  Award,
  Trophy,
  Flame,
  User,
  SlidersHorizontal,
  Copy,
  CheckCheck,
} from 'lucide-react';
import {
  CommunityService,
  CommunityMemberDto,
  CommunityResponse,
  CommunityRole,
  CommunityMemberStatus,
} from '@/lib/api/community';
import { UserService, UserResponse } from '@/lib/api/user';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgRole } from '@/hooks/use-org-role';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

interface RoleConfig {
  role: CommunityRole;
  label: string;
  icon: any;
  badgeClass: string;
  avatarRing: string;
  description: string;
}

const ROLE_CONFIGS: Record<CommunityRole, RoleConfig> = {
  OWNER: {
    role: 'OWNER',
    label: 'Host',
    icon: Crown,
    badgeClass: 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400 border border-amber-500/35 shadow-[0_2px_10px_rgba(245,158,11,0.15)]',
    avatarRing: 'ring-2 ring-amber-400/70 shadow-[0_0_15px_rgba(245,158,11,0.25)]',
    description: 'Circle creator with full management and ownership privileges',
  },
  ADMIN: {
    role: 'ADMIN',
    label: 'Community Admin',
    icon: Shield,
    badgeClass: 'bg-gradient-to-r from-purple-500/20 to-indigo-500/20 text-purple-400 border border-purple-500/35 shadow-[0_2px_10px_rgba(168,85,247,0.15)]',
    avatarRing: 'ring-2 ring-purple-400/70 shadow-[0_0_15px_rgba(168,85,247,0.25)]',
    description: 'Can schedule sessions, approve requests & manage rosters',
  },
  COORDINATOR: {
    role: 'COORDINATOR',
    label: 'Event Coordinator',
    icon: Zap,
    badgeClass: 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/35 shadow-[0_2px_10px_rgba(6,182,212,0.15)]',
    avatarRing: 'ring-2 ring-cyan-400/70 shadow-[0_0_15px_rgba(6,182,212,0.25)]',
    description: 'Organizes friendly matches, court bookings & lineups',
  },
  CAPTAIN: {
    role: 'CAPTAIN',
    label: 'Team Captain',
    icon: Trophy,
    badgeClass: 'bg-gradient-to-r from-blue-500/20 to-indigo-500/20 text-blue-400 border border-blue-500/35 shadow-[0_2px_10px_rgba(59,130,246,0.15)]',
    avatarRing: 'ring-2 ring-blue-400/70 shadow-[0_0_15px_rgba(59,130,246,0.25)]',
    description: 'Leads squads in team championships and scrimmages',
  },
  TREASURER: {
    role: 'TREASURER',
    label: 'Kitty Treasurer',
    icon: Coins,
    badgeClass: 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-400 border border-emerald-500/35 shadow-[0_2px_10px_rgba(16,185,129,0.15)]',
    avatarRing: 'ring-2 ring-emerald-400/70 shadow-[0_0_15px_rgba(16,185,129,0.25)]',
    description: 'Manages community kitty, shuttle expenses & court funds',
  },
  MEMBER: {
    role: 'MEMBER',
    label: 'Member',
    icon: UserCheck,
    badgeClass: 'bg-surface/80 text-foreground/75 border border-border',
    avatarRing: 'ring-1 ring-border',
    description: 'Active community player participating in weekly sessions',
  },
};

export default function CommunityMembersPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';

  const { getActiveOrganization, organizations } = useWorkspaceStore();
  const org = getActiveOrganization() || organizations.find((o) => o.id === orgId);
  const { isAdmin, canManage } = useOrgRole(orgId);

  const [community, setCommunity] = useState<CommunityResponse | null>(null);
  const [members, setMembers] = useState<CommunityMemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'ADMINS' | 'REQUESTS'>('ALL');
  const [sortBy, setSortBy] = useState<'ACTIVITY' | 'RECENT' | 'NAME'>('ACTIVITY');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Invite / Add Member Modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [searchingUser, setSearchingUser] = useState(false);
  const [foundUser, setFoundUser] = useState<UserResponse | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<CommunityRole>('MEMBER');
  const [isAddingMember, setIsAddingMember] = useState(false);

  // Role Edit & Delete Confirmation
  const [memberToEditRole, setMemberToEditRole] = useState<CommunityMemberDto | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<CommunityMemberDto | null>(null);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadData = async () => {
    if (!orgId) return;
    try {
      setRefreshing(true);
      const [commRes, memRes] = await Promise.allSettled([
        CommunityService.getCommunity(orgId),
        CommunityService.getMembers(orgId),
      ]);

      if (commRes.status === 'fulfilled') {
        const commData = (commRes.value as any)?.data || commRes.value;
        if (commData) setCommunity(commData);
      }

      if (memRes.status === 'fulfilled') {
        const memData = (memRes.value as any)?.data || memRes.value;
        setMembers(Array.isArray(memData) ? memData : []);
      }
    } catch (err) {
      console.error('Failed to load community members:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orgId]);

  const handleCopyInviteLink = () => {
    const inviteUrl = `${window.location.origin}/communities?join=${orgId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      showToast('Community invite link copied to clipboard!');
      setTimeout(() => setCopiedLink(false), 2500);
    } else {
      showToast(inviteUrl);
    }
  };

  const handleResolveJoin = async (targetUserUuid: string, status: CommunityMemberStatus) => {
    if (status === 'ACTIVE') {
      const entStore = useOrgEntitlementsStore.getState();
      if (!entStore.canAddCommunityMember(orgId, activeMembers.length)) {
        entStore.openQuotaPaywall(
          orgId,
          'COMMUNITY',
          'MAX_MEMBERS',
          'Community Member Limit Reached',
          entStore.communityByOrg[orgId]?.currentMembers ?? activeMembers.length,
          entStore.communityByOrg[orgId]?.maxMembers ?? 50
        );
        return;
      }
    }
    try {
      setIsProcessingAction(true);
      await CommunityService.resolveJoinRequest(orgId, targetUserUuid, status);
      showToast(status === 'ACTIVE' ? 'Player approved to community!' : 'Join request declined');
      await loadData();
      useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'COMMUNITY');
    } catch (err: any) {
      alert(err?.data?.message || err?.response?.data?.message || err?.message || 'Failed to resolve request');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToDelete) return;
    try {
      setIsProcessingAction(true);
      await CommunityService.removeMember(orgId, memberToDelete.userUuid);
      showToast('Member removed from circle');
      setMemberToDelete(null);
      await loadData();
      useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'COMMUNITY');
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to remove member');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleUpdateRole = async (newRole: CommunityRole) => {
    if (!memberToEditRole) return;
    if (newRole === 'ADMIN' || newRole === 'COORDINATOR' || newRole === 'CAPTAIN' || newRole === 'TREASURER') {
      const entStore = useOrgEntitlementsStore.getState();
      const wasCoordinator =
        memberToEditRole.role === 'ADMIN' ||
        memberToEditRole.role === 'COORDINATOR' ||
        memberToEditRole.role === 'CAPTAIN' ||
        memberToEditRole.role === 'TREASURER' ||
        memberToEditRole.role === 'OWNER';
      if (!wasCoordinator && !entStore.canAddCoordinator(orgId, adminMembers.length)) {
        setMemberToEditRole(null);
        entStore.openQuotaPaywall(
          orgId,
          'COMMUNITY',
          'MAX_COORDINATORS',
          'Community Coordinator Limit Reached',
          entStore.communityByOrg[orgId]?.currentCoordinators ?? adminMembers.length,
          entStore.communityByOrg[orgId]?.maxCoordinators ?? 2
        );
        return;
      }
    }
    try {
      setIsProcessingAction(true);
      await CommunityService.updateMemberRole(orgId, memberToEditRole.userUuid, newRole);
      showToast(`Role updated to ${ROLE_CONFIGS[newRole]?.label || newRole}`);
      setMemberToEditRole(null);
      await loadData();
      useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'COMMUNITY');
    } catch (err: any) {
      alert(err?.data?.message || err?.response?.data?.message || err?.message || 'Failed to update role');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleLookupUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim()) return;
    setSearchingUser(true);
    setSearchError(null);
    setFoundUser(null);
    try {
      const res = await UserService.getUserByPhone(phoneInput.trim());
      const u = (res as any)?.data || res;
      if (u && (u.uuid || u.phone || u.firstName)) {
        setFoundUser(u);
      } else {
        setSearchError('No athlete found with this phone number. Ask them to sign up first.');
      }
    } catch {
      setSearchError('User lookup failed. Please verify the phone number.');
    } finally {
      setSearchingUser(false);
    }
  };

  const handleAddFoundUser = async () => {
    if (!foundUser) return;
    try {
      setIsAddingMember(true);
      const athleteName = [foundUser.firstName, foundUser.lastName].filter(Boolean).join(' ') || 'Athlete';
      await CommunityService.joinCommunity(orgId, 'Added by community admin');
      showToast(`${athleteName} added to community`);
      setShowInviteModal(false);
      setFoundUser(null);
      setPhoneInput('');
      await loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to add member');
    } finally {
      setIsAddingMember(false);
    }
  };

  // Filtered members calculation
  const { activeMembers, requestedMembers, adminMembers, totalGamesPlayed } = useMemo(() => {
    const active = members.filter((m) => m.status === 'ACTIVE');
    const requested = members.filter((m) => m.status === 'REQUESTED');
    const admins = active.filter((m) => m.role === 'OWNER' || m.role === 'ADMIN' || m.role === 'COORDINATOR' || m.role === 'CAPTAIN');
    const totalGames = active.reduce((sum, m) => sum + (m.sessionsJoined ?? m.sessionsAttended ?? 0), 0);
    return {
      activeMembers: active,
      requestedMembers: requested,
      adminMembers: admins,
      totalGamesPlayed: totalGames,
    };
  }, [members]);

  const filteredMembers = useMemo(() => {
    let list = [...members];
    if (activeTab === 'ACTIVE') list = [...activeMembers];
    else if (activeTab === 'ADMINS') list = [...adminMembers];
    else if (activeTab === 'REQUESTS') list = [...requestedMembers];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((m) => {
        const name = (m.fullName || m.userName || '').toLowerCase();
        const role = (m.role || '').toLowerCase();
        const skill = (m.skillLevel || '').toLowerCase();
        return name.includes(q) || role.includes(q) || skill.includes(q);
      });
    }

    // Sort
    list.sort((a, b) => {
      // Owners always first
      if (a.role === 'OWNER') return -1;
      if (b.role === 'OWNER') return 1;
      if (sortBy === 'ACTIVITY') {
        const gamesA = a.sessionsJoined ?? a.sessionsAttended ?? 0;
        const gamesB = b.sessionsJoined ?? b.sessionsAttended ?? 0;
        return gamesB - gamesA;
      }
      if (sortBy === 'NAME') {
        const nameA = a.fullName || a.userName || '';
        const nameB = b.fullName || b.userName || '';
        return nameA.localeCompare(nameB);
      }
      return 0;
    });

    return list;
  }, [members, activeTab, activeMembers, adminMembers, requestedMembers, searchQuery, sortBy]);

  const formatJoinedDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const sportName = community?.primarySport || org?.name || 'Badminton';
  const locationLabel = community?.location || community?.city || (org as any)?.city || 'Local Circle';

  return (
    <div
      className="min-h-full w-full pb-28 md:pb-16 text-foreground"
      style={{
        backgroundColor: 'var(--athlon-bg)',
        paddingTop: 'max(1.25rem, calc(env(safe-area-inset-top, 0px) + 0.75rem))',
      }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-emerald-500 text-black font-extrabold text-xs shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - PRESERVED UNTOUCHED
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden w-full max-w-lg mx-auto px-3.5 sm:px-6 flex flex-col gap-3.5 pt-3">
        {/* ── UNIFIED HERO + 3-COLUMN TELEMETRY CARD ── */}
        <section className="w-full rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
          <div className="px-3.5 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <Users className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[15.5px] sm:text-xl font-black tracking-tight text-foreground leading-tight whitespace-nowrap">
                  Community Members
                </h1>
                <p className="text-[11px] font-semibold text-foreground/55 leading-snug mt-0.5">
                  {sportName} · Roster &amp; captains
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleCopyInviteLink}
                className={`w-8 h-8 sm:w-auto sm:h-9 sm:px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                  copiedLink
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-surface border-border/80 text-primary hover:bg-primary/10'
                }`}
                title={copiedLink ? 'Invite Link Copied' : 'Copy Invite Link'}
                aria-label={copiedLink ? 'Invite link copied' : 'Copy invite link'}
              >
                {copiedLink ? <CheckCheck className="w-4 h-4 stroke-[2.5]" /> : <Share2 className="w-4 h-4" />}
                <span className="hidden sm:inline">{copiedLink ? 'Copied' : 'Invite'}</span>
              </button>

              <button
                onClick={loadData}
                disabled={refreshing}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-primary active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                title="Refresh Roster"
                aria-label="Refresh roster"
              >
                <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
              </button>
            </div>
          </div>

          {/* 3-Column Inline Telemetry Strip */}
          <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-foreground leading-none tabular-nums">
                {loading ? '—' : activeMembers.length}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Roster
              </div>
            </div>

            <div className="py-2.5 px-2 text-center">
              <div className="text-[15px] font-black text-primary leading-none tabular-nums">
                {loading ? '—' : totalGamesPlayed}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                Sessions
              </div>
            </div>

            <button
              type="button"
              onClick={() => requestedMembers.length > 0 && setActiveTab('REQUESTS')}
              className={`py-2.5 px-2 text-center transition-colors ${
                requestedMembers.length > 0 ? 'cursor-pointer hover:bg-foreground/[0.03]' : 'cursor-default'
              }`}
            >
              <div
                className={`text-[15px] font-black leading-none tabular-nums ${
                  requestedMembers.length > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {loading ? '—' : requestedMembers.length > 0 ? requestedMembers.length : adminMembers.length}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
                {requestedMembers.length > 0 ? 'Requests' : 'Captains'}
              </div>
            </button>
          </div>
        </section>

        {/* ── SEARCH & FILTER CONTROLS ── */}
        <div className="space-y-2.5">
          {/* Search Input */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-foreground/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search member by name, role, or skill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-card border border-border/80 text-xs font-semibold text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-primary/60 shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-foreground/45 hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Rounded Filter Pills + Sort */}
          <div className="flex items-center justify-between gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            <div className="flex items-center gap-1.5 shrink-0">
              {[
                { id: 'ALL', label: 'All', count: members.length },
                { id: 'ACTIVE', label: 'Active Players', count: activeMembers.length },
                { id: 'ADMINS', label: 'Host & Captains', count: adminMembers.length },
                ...(requestedMembers.length > 0
                  ? [{ id: 'REQUESTS', label: 'Join Requests', count: requestedMembers.length, urgent: true }]
                  : []),
              ].map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all border cursor-pointer active:scale-95 flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                        : 'bg-card border-border/80 text-foreground/65 hover:text-foreground'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold leading-none ${
                        isSelected
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-foreground/10 text-foreground/60'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sort Toggle */}
            <button
              onClick={() => setSortBy(sortBy === 'ACTIVITY' ? 'NAME' : 'ACTIVITY')}
              className="shrink-0 px-2.5 py-1.5 rounded-full bg-card border border-border/80 flex items-center gap-1 text-[11px] font-bold text-foreground/70 hover:text-foreground cursor-pointer ml-auto"
              title="Toggle Sort"
            >
              <SlidersHorizontal className="w-3 h-3 text-primary" />
              <span>{sortBy === 'ACTIVITY' ? 'Active' : 'Name'}</span>
            </button>
          </div>
        </div>

        {/* ── PENDING REQUESTS URGENT CARD (WHEN TAB IS REQUESTS OR REQUESTS EXIST) ── */}
        {requestedMembers.length > 0 && (activeTab === 'REQUESTS' || activeTab === 'ALL') && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-amber-400">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Pending Membership Requests ({requestedMembers.length})</span>
              </span>
            </div>

            <div className="space-y-2">
              {requestedMembers.map((req) => {
                const name = req.fullName || req.userName || 'New Athlete';
                return (
                  <div
                    key={req.communityMemberUuid || req.userUuid}
                    className="p-3.5 rounded-2xl border border-amber-500/35 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-md"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-black text-xs text-foreground truncate">{name}</h4>
                          <span className="px-2 py-0.2 rounded-full text-[8.5px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            Requested
                          </span>
                        </div>
                        {req.requestMessage ? (
                          <p className="text-[11px] text-foreground/75 italic line-clamp-1">
                            &quot;{req.requestMessage}&quot;
                          </p>
                        ) : (
                          <p className="text-[10px] text-foreground/50 font-medium">
                            Requested to join via session link
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        onClick={() => handleResolveJoin(req.userUuid, 'ACTIVE')}
                        disabled={isProcessingAction}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 text-black font-bold text-[9.5px] uppercase tracking-wider hover:bg-emerald-400 active:scale-95 transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Approve</span>
                      </button>
                      <button
                        onClick={() => handleResolveJoin(req.userUuid, 'REJECTED')}
                        disabled={isProcessingAction}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 font-bold text-[9.5px] uppercase tracking-wider hover:bg-rose-500/25 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SECTION TITLE ROW (Design System Section 2) ── */}
        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-primary" />
            <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <span>Roster List</span>
              <span className="text-[9.5px] font-mono text-primary font-bold bg-primary/10 px-1.5 py-0.2 rounded-full">
                ({filteredMembers.length})
              </span>
            </h2>
          </div>
          {filteredMembers.length > 0 && (
            <span className="text-[10px] text-foreground/50 font-bold uppercase tracking-wider">
              {activeTab === 'ALL' ? 'All Members' : activeTab === 'ACTIVE' ? 'Active Players' : 'Captains'}
            </span>
          )}
        </div>

        {/* ── MEMBERS GRID / ROSTER LIST ── */}
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-bold text-foreground/50">Loading player roster...</p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div
            className="py-12 text-center rounded-[26px] border space-y-3 p-6"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="w-12 h-12 rounded-2xl bg-surface border flex items-center justify-center text-foreground/40 mx-auto shadow-sm">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-foreground">No members found</h3>
            <p className="text-xs text-foreground/50 max-w-sm mx-auto">
              {searchQuery
                ? `No members match "${searchQuery}". Try searching for another name or role.`
                : activeTab === 'REQUESTS'
                  ? 'No pending join requests right now.'
                  : 'No players have joined this circle yet. Share your community invite link with athletes!'}
            </p>
            {canManage && (
              <button
                onClick={handleCopyInviteLink}
                className="mt-1 px-4 py-2 rounded-xl bg-primary text-black font-bold text-[9.5px] uppercase tracking-wider hover:bg-primary/90 active:scale-95 transition-all shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Community Invite</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
            {filteredMembers.map((member) => {
              const name = member.fullName || member.userName || 'Community Athlete';
              const initial = name.charAt(0).toUpperCase();
              const isOwner = member.role === 'OWNER';
              const roleConfig = ROLE_CONFIGS[member.role] || ROLE_CONFIGS.MEMBER;
              const RoleIcon = roleConfig.icon;
              const isPending = member.status === 'REQUESTED';
              const gamesPlayed = member.sessionsJoined ?? member.sessionsAttended ?? 0;

              return (
                <div
                  key={member.communityMemberUuid || member.userUuid || member.memberId}
                  className="rounded-[20px] border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col justify-between gap-3 shadow-xs hover:border-primary/40 transition-all duration-200 relative overflow-hidden group"
                >
                  {/* Top: Avatar, Names & Badges */}
                  <div className="flex items-start justify-between gap-2.5 relative z-10">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Avatar with Halo Ring */}
                      <div className="relative shrink-0">
                        <div
                          className={`w-11 h-11 rounded-xl text-sm font-black flex items-center justify-center text-primary shadow-sm overflow-hidden transition-transform group-hover:scale-105 ${roleConfig.avatarRing}`}
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                          }}
                        >
                          {member.userAvatar || member.photoUrl ? (
                            <img
                              src={member.userAvatar || member.photoUrl}
                              alt={name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="font-extrabold">{initial}</span>
                          )}
                        </div>

                        {/* Pulsating Active Status Indicator */}
                        {member.status === 'ACTIVE' && (
                          <span className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-card absolute -bottom-0.5 -right-0.5 shadow-md flex items-center justify-center">
                            <span className="w-1 h-1 rounded-full bg-white animate-pulse" />
                          </span>
                        )}
                      </div>

                      {/* Name & Role Badge */}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-black text-sm text-foreground tracking-tight truncate group-hover:text-primary transition-colors">
                            {name}
                          </h3>

                          {/* Role Badge */}
                          <span
                            className={`px-2 py-0.2 rounded-md text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${roleConfig.badgeClass}`}
                          >
                            <RoleIcon className="w-2.5 h-2.5 stroke-[2.5]" />
                            <span>{roleConfig.label}</span>
                          </span>
                        </div>

                        {/* Subtitle Details: Joined Date & Skill */}
                        <div className="flex items-center gap-1.5 text-[10.5px] text-foreground/50 font-medium flex-wrap">
                          {member.joinedAt && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-foreground/40" />
                              <span>Joined {formatJoinedDate(member.joinedAt)}</span>
                            </span>
                          )}

                          {member.skillLevel && member.skillLevel !== 'ALL' && (
                            <>
                              <span className="text-foreground/30">•</span>
                              <span className="text-primary font-bold px-1.5 py-0.2 rounded bg-primary/10 border border-primary/20 text-[9.5px]">
                                {member.skillLevel}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Admin Action Buttons */}
                    {canManage && !isOwner && !isPending && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setMemberToEditRole(member)}
                          className="px-2.5 py-1 rounded-lg border text-[9.5px] font-bold uppercase tracking-wider hover:bg-surface transition-all cursor-pointer text-foreground/75 active:scale-95 shadow-sm"
                          style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-surface)' }}
                          title="Change Role"
                        >
                          Edit Role
                        </button>
                        <button
                          onClick={() => setMemberToDelete(member)}
                          className="w-7 h-7 rounded-lg border border-rose-500/25 text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-sm"
                          style={{ backgroundColor: 'var(--athlon-surface)' }}
                          title="Remove Member"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bento Performance Mini-Bar inside Card */}
                  <div
                    className="p-2.5 rounded-xl border flex items-center justify-between gap-2.5 text-xs"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      {/* Games Counter */}
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-md bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
                          <Activity className="w-3 h-3" />
                        </div>
                        <div>
                          <div className="font-mono font-black text-foreground text-xs leading-none">
                            {gamesPlayed} {gamesPlayed === 1 ? 'game' : 'games'}
                          </div>
                          <div className="text-[8.5px] font-bold text-foreground/45 uppercase tracking-wider">
                            Sessions
                          </div>
                        </div>
                      </div>

                      {/* Matches Counter if present */}
                      {member.matchesPlayed !== undefined && member.matchesPlayed > 0 && (
                        <div className="flex items-center gap-1.5 border-l pl-2.5 border-border/50">
                          <div className="w-5 h-5 rounded-md bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400">
                            <Trophy className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="font-mono font-black text-foreground text-xs leading-none">
                              {member.matchesPlayed} matches
                            </div>
                            <div className="text-[8.5px] font-bold text-foreground/45 uppercase tracking-wider">
                              Record
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Member Status Pill */}
                    <div className="flex items-center gap-1">
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>{member.status || 'ACTIVE'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (>= md) - CLEAN WORKSPACE ROSTER DIRECTORY
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block w-full max-w-7xl mx-auto px-6 lg:px-8 pt-4 pb-16 space-y-6">
        {/* Top Workspace Header */}
        <section className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl border border-primary/25 flex items-center justify-center text-primary shrink-0"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                <Users className="w-6 h-6" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight text-foreground truncate">
                    Community Members
                  </h1>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-primary/25 text-primary shrink-0"
                    style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                  >
                    {sportName}
                  </span>
                </div>
                <p className="text-xs text-text-muted">
                  {locationLabel} · Manage player roster, captains, permissions, and membership requests.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canManage && (
                <button
                  type="button"
                  onClick={() => setShowInviteModal(true)}
                  className="h-10 px-4 rounded-xl border border-border/80 bg-surface hover:border-primary/40 text-xs font-bold text-foreground inline-flex items-center gap-2 transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-primary" />
                  <span>Add Player</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-xs"
              >
                {copiedLink ? <CheckCheck className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                <span>{copiedLink ? 'Link Copied' : 'Invite Link'}</span>
              </button>

              <button
                type="button"
                onClick={loadData}
                disabled={refreshing}
                title="Refresh Roster"
                className="w-10 h-10 rounded-xl border border-border/80 bg-surface hover:border-primary/40 flex items-center justify-center text-text-muted hover:text-foreground transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
              </button>
            </div>
          </div>

          {/* 4-Column Divided KPI Strip */}
          <div className="grid grid-cols-4 divide-x divide-border/70 rounded-xl border border-border/70 bg-surface/60">
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-text-muted">Active Roster</div>
                <div className="text-2xl font-black tabular-nums text-foreground mt-0.5">
                  {loading ? '—' : activeMembers.length}
                </div>
              </div>
              <Users className="w-4 h-4 text-primary shrink-0" />
            </div>

            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-text-muted">Sessions Joined</div>
                <div className="text-2xl font-black tabular-nums text-foreground mt-0.5">
                  {loading ? '—' : totalGamesPlayed}
                </div>
              </div>
              <Activity className="w-4 h-4 text-primary shrink-0" />
            </div>

            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-text-muted">Host &amp; Captains</div>
                <div className="text-2xl font-black tabular-nums text-foreground mt-0.5">
                  {loading ? '—' : adminMembers.length}
                </div>
              </div>
              <Crown className="w-4 h-4 text-primary shrink-0" />
            </div>

            <button
              type="button"
              onClick={() => requestedMembers.length > 0 && setActiveTab('REQUESTS')}
              className={`px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
                requestedMembers.length > 0 ? 'cursor-pointer hover:bg-card/60' : 'cursor-default'
              }`}
            >
              <div>
                <div className="text-[11px] font-semibold text-text-muted">Pending Requests</div>
                <div
                  className={`text-2xl font-black tabular-nums mt-0.5 ${
                    requestedMembers.length > 0 ? 'text-amber-500' : 'text-foreground'
                  }`}
                >
                  {loading ? '—' : requestedMembers.length}
                </div>
              </div>
              <Sparkles
                className={`w-4 h-4 shrink-0 ${
                  requestedMembers.length > 0 ? 'text-amber-500' : 'text-text-muted'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Pending Membership Requests (Desktop) */}
        {requestedMembers.length > 0 && (activeTab === 'REQUESTS' || activeTab === 'ALL') && (
          <section className="rounded-2xl border border-amber-500/35 bg-card overflow-hidden shadow-xs">
            <div className="px-5 py-3 border-b border-border/70 bg-amber-500/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
                <Sparkles className="w-4 h-4" />
                <span>Pending Membership Requests ({requestedMembers.length})</span>
              </div>
            </div>
            <div className="divide-y divide-border/60">
              {requestedMembers.map((req) => {
                const name = req.fullName || req.userName || 'New Athlete';
                return (
                  <div key={req.communityMemberUuid || req.userUuid} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 font-black text-sm flex items-center justify-center shrink-0">
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-foreground truncate">{name}</div>
                        <p className="text-xs text-text-muted truncate">
                          {req.requestMessage ? `"${req.requestMessage}"` : 'Requested to join via invite link'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleResolveJoin(req.userUuid, 'ACTIVE')}
                        disabled={isProcessingAction}
                        className="h-9 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveJoin(req.userUuid, 'REJECTED')}
                        disabled={isProcessingAction}
                        className="h-9 px-3 rounded-xl border border-error/30 bg-error/10 text-error text-xs font-bold inline-flex items-center gap-1.5 hover:bg-error/15 transition-all cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter Tabs, Search & Sort Toolbar */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'ALL', label: 'All Members', count: members.length },
              { id: 'ACTIVE', label: 'Active Players', count: activeMembers.length },
              { id: 'ADMINS', label: 'Host & Captains', count: adminMembers.length },
              ...(requestedMembers.length > 0
                ? [{ id: 'REQUESTS', label: 'Join Requests', count: requestedMembers.length }]
                : []),
            ].map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer inline-flex items-center gap-2 ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold leading-none ${
                      isSelected
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-surface text-text-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search name, role, or skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-8 rounded-xl bg-card border border-border/80 text-xs font-medium text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSortBy(sortBy === 'ACTIVITY' ? 'NAME' : 'ACTIVITY')}
              className="h-9 px-3 rounded-xl bg-card border border-border/80 hover:border-primary/40 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground cursor-pointer transition-all"
              title="Toggle Sort"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
              <span>Sort: {sortBy === 'ACTIVITY' ? 'Most Active' : 'Name A–Z'}</span>
            </button>
          </div>
        </div>

        {/* Structured Roster Table */}
        <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-7 h-7 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
              <p className="text-xs font-medium text-text-muted">Loading community roster...</p>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-primary mx-auto border border-primary/20"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-foreground">No members found</h3>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                {searchQuery
                  ? `No members match "${searchQuery}". Try another name or role.`
                  : 'Share your invite link to grow your community roster.'}
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copy Invite Link</span>
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border/70 bg-surface/60 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <th className="py-3 px-5">Member</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Skill Level</th>
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4">Status</th>
                  {canManage && <th className="py-3 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-sm">
                {filteredMembers.map((member) => {
                  const name = member.fullName || member.userName || 'Community Athlete';
                  const initial = name.charAt(0).toUpperCase();
                  const isOwner = member.role === 'OWNER';
                  const roleConfig = ROLE_CONFIGS[member.role] || ROLE_CONFIGS.MEMBER;
                  const RoleIcon = roleConfig.icon;
                  const isPending = member.status === 'REQUESTED';
                  const gamesPlayed = member.sessionsJoined ?? member.sessionsAttended ?? 0;

                  return (
                    <tr
                      key={member.communityMemberUuid || member.userUuid || member.memberId}
                      className="hover:bg-surface/50 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <div
                              className={`w-10 h-10 rounded-xl text-sm font-black flex items-center justify-center text-primary overflow-hidden bg-surface ${roleConfig.avatarRing}`}
                            >
                              {member.userAvatar || member.photoUrl ? (
                                <img
                                  src={member.userAvatar || member.photoUrl}
                                  alt={name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{initial}</span>
                              )}
                            </div>
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-foreground truncate">{name}</div>
                            {member.joinedAt && (
                              <div className="text-[11px] text-text-muted flex items-center gap-1 mt-0.5">
                                <Calendar className="w-3 h-3 shrink-0" />
                                <span>Joined {formatJoinedDate(member.joinedAt)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${roleConfig.badgeClass}`}
                        >
                          <RoleIcon className="w-3 h-3" />
                          <span>{roleConfig.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {member.skillLevel && member.skillLevel !== 'ALL' ? (
                          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface border border-border/70 text-foreground">
                            {member.skillLevel}
                          </span>
                        ) : (
                          <span className="text-xs text-text-muted">All Levels</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {gamesPlayed} {gamesPlayed === 1 ? 'session' : 'sessions'}
                          </span>
                          {member.matchesPlayed !== undefined && member.matchesPlayed > 0 && (
                            <span className="text-text-muted font-mono tabular-nums">
                              · {member.matchesPlayed} matches
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border ${
                            isPending
                              ? 'bg-amber-500/10 text-amber-500 border-amber-500/25'
                              : 'bg-primary/10 text-primary border-primary/25'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isPending ? 'bg-amber-500' : 'bg-primary'
                            }`}
                          />
                          <span>{member.status || 'ACTIVE'}</span>
                        </span>
                      </td>

                      {canManage && (
                        <td className="py-3.5 px-5 text-right">
                          {!isOwner && !isPending ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setMemberToEditRole(member)}
                                className="h-8 px-3 rounded-lg border border-border/80 bg-surface hover:border-primary/40 text-xs font-semibold text-foreground transition-all cursor-pointer"
                              >
                                Edit Role
                              </button>
                              <button
                                type="button"
                                onClick={() => setMemberToDelete(member)}
                                title="Remove Member"
                                className="w-8 h-8 rounded-lg border border-error/25 bg-error/10 text-error hover:bg-error/15 flex items-center justify-center transition-all cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-text-muted">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── ROLE EDIT BOTTOM SHEET / MODAL ── */}
      {memberToEditRole && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div
            className="w-full max-w-md rounded-[32px] border p-6 space-y-4 shadow-2xl animate-in zoom-in-95"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
              <div>
                <h3 className="text-base font-black text-foreground">Assign Community Role</h3>
                <p className="text-xs text-foreground/50 font-semibold mt-0.5">
                  Update permissions for <span className="text-primary font-bold">{memberToEditRole.fullName || memberToEditRole.userName}</span>
                </p>
              </div>
              <button
                onClick={() => setMemberToEditRole(null)}
                className="w-8 h-8 rounded-xl border flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-surface"
                style={{ borderColor: 'var(--athlon-border)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 pt-1 max-h-[60vh] overflow-y-auto pr-1">
              {(Object.keys(ROLE_CONFIGS) as CommunityRole[])
                .filter((r) => r !== 'OWNER')
                .map((roleKey) => {
                  const cfg = ROLE_CONFIGS[roleKey];
                  const Icon = cfg.icon;
                  const isSelected = memberToEditRole.role === roleKey;

                  return (
                    <button
                      key={roleKey}
                      onClick={() => handleUpdateRole(roleKey)}
                      disabled={isProcessingAction}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 cursor-pointer ${isSelected
                        ? 'border-primary bg-primary/15 shadow-sm'
                        : 'hover:bg-surface border-border'
                        }`}
                      style={{
                        backgroundColor: !isSelected ? 'var(--athlon-surface)' : undefined,
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${cfg.badgeClass}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className={`text-xs font-black ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                            {cfg.label}
                          </div>
                          <div className="text-[11px] text-foreground/50 font-medium mt-0.5">
                            {cfg.description}
                          </div>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-primary shrink-0 mt-1 stroke-[3]" />}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE MEMBER CONFIRMATION MODAL ── */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div
            className="w-full max-w-sm rounded-[32px] border p-6 space-y-4 shadow-2xl animate-in zoom-in-95"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto shadow-lg shadow-rose-500/10">
              <Trash2 className="w-7 h-7 stroke-[2]" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-foreground">Remove from Circle?</h3>
              <p className="text-xs text-foreground/60 font-medium">
                Are you sure you want to remove <span className="text-foreground font-bold">{memberToDelete.fullName || memberToDelete.userName}</span> from this community roster?
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => setMemberToDelete(null)}
                className="flex-1 py-3 rounded-2xl border text-xs font-bold hover:bg-surface transition-colors cursor-pointer text-foreground"
                style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-surface)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleRemoveMember}
                disabled={isProcessingAction}
                className="flex-1 py-3 rounded-2xl bg-rose-500 text-white text-xs font-black hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/25 cursor-pointer active:scale-95"
              >
                {isProcessingAction ? 'Removing...' : 'Remove Player'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── INVITE & ADD MEMBER MODAL (MODERN LUXURY ATHLON MODAL) ── */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-3.5 sm:p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md rounded-[32px] border shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] flex flex-col relative overflow-hidden animate-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {/* Ambient Energy Glow */}
            <div
              className="absolute -top-20 -right-20 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-25"
              style={{ backgroundColor: 'var(--athlon-primary)' }}
            />

            {/* Modal Header */}
            <div
              className="p-5 sm:p-6 pb-4 border-b flex items-center justify-between shrink-0 relative z-10"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-xs">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary shrink-0 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-primary truncate">
                      Community Roster
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight truncate">
                    Add Community Player
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowInviteModal(false);
                  setFoundUser(null);
                  setPhoneInput('');
                  setSearchError(null);
                }}
                className="w-8 h-8 rounded-full bg-foreground/5 hover:bg-foreground/10 text-foreground/60 hover:text-foreground flex items-center justify-center transition-all shrink-0 active:scale-95 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-grow relative z-10">
              {/* Quick Share Link Banner */}
              <div
                className="p-4 rounded-2xl border space-y-2.5"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-foreground flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-primary" />
                    <span>Instant 1-Tap Invite Link</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 font-black flex items-center gap-1.5 cursor-pointer text-[11px] transition-all active:scale-95"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy Link</span>
                  </button>
                </div>
                <p className="text-[11px] text-foreground/60 leading-relaxed font-medium">
                  Share this invite link with your WhatsApp or Telegram group so players can join instantly.
                </p>
              </div>

              {/* Athlete Phone Lookup Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs px-0.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-foreground/60 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-primary" />
                    <span>Lookup Registered Athlete</span>
                  </label>
                  <span className={`text-[10px] font-mono font-bold ${
                    phoneInput.replace(/[^0-9]/g, '').length === 10
                      ? 'text-primary'
                      : 'text-foreground/40'
                  }`}>
                    {phoneInput.replace(/[^0-9]/g, '').length}/10 digits
                  </span>
                </div>

                <div
                  className="p-1.5 rounded-2xl border flex items-center gap-2 shadow-2xs transition-all focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="px-3 py-2 rounded-xl bg-foreground/5 border border-foreground/10 text-xs font-black text-foreground font-mono shrink-0 select-none flex items-center gap-1">
                    <span>+91</span>
                  </div>

                  <input
                    type="tel"
                    placeholder="Enter 10-digit mobile..."
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    maxLength={10}
                    className="w-full bg-transparent px-2 py-2 text-sm font-mono font-black text-foreground placeholder:text-foreground/30 focus:outline-none flex-grow min-w-0"
                  />

                  {searchingUser ? (
                    <div className="p-2 shrink-0">
                      <RefreshCw className="w-4 h-4 text-primary animate-spin" />
                    </div>
                  ) : phoneInput.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneInput('');
                        setFoundUser(null);
                        setSearchError(null);
                      }}
                      className="p-2 text-foreground/30 hover:text-foreground transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : null}

                  {!foundUser && (
                    <button
                      type="button"
                      onClick={handleLookupUser}
                      disabled={searchingUser || phoneInput.replace(/[^0-9]/g, '').length < 10}
                      className="px-3.5 py-2 rounded-xl bg-primary text-black text-[11px] font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none shrink-0 shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 fill-black" />
                      <span>Lookup</span>
                    </button>
                  )}
                </div>
              </div>

              {searchError && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1.5 animate-in zoom-in-95 duration-200">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-[11px] font-black text-amber-300 uppercase tracking-wider">
                        Athlete Not Found
                      </h4>
                      <p className="text-xs text-foreground/75 font-medium leading-relaxed mt-0.5">
                        {searchError}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Found Athlete Card */}
              {foundUser && (
                <div
                  className="p-4 rounded-3xl border space-y-3 animate-in zoom-in-95 duration-200 shadow-sm relative overflow-hidden"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-emerald-400 via-primary to-emerald-400" />

                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      Verified Athlete
                    </span>
                    <span className="text-[10px] font-bold text-foreground/50">
                      Ready to Add
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 pt-1">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/25 overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                      {foundUser.photo ? (
                        <img
                          src={UserService.getPhotoUrl(foundUser.photo)}
                          alt={foundUser.firstName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-base font-black text-primary font-mono">
                          {foundUser.firstName ? foundUser.firstName.charAt(0).toUpperCase() : 'A'}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-black text-foreground truncate">
                        {[foundUser.firstName, foundUser.lastName].filter(Boolean).join(' ') || 'Athlete'}
                      </h4>
                      <p className="text-xs text-foreground/60 font-mono font-bold mt-0.5">
                        +91 {foundUser.phone || phoneInput}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Bottom Actions Footer */}
            <div
              className="p-4 sm:p-5 border-t flex items-center gap-3 shrink-0 relative z-10"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setShowInviteModal(false);
                  setFoundUser(null);
                  setPhoneInput('');
                  setSearchError(null);
                }}
                className="w-1/3 py-2.5 px-3 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground transition-all active:scale-95 text-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                Cancel
              </button>

              {foundUser ? (
                <button
                  type="button"
                  onClick={handleAddFoundUser}
                  disabled={isAddingMember}
                  className="w-2/3 py-2.5 px-4 rounded-xl bg-primary text-black text-xs font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  {isAddingMember ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Adding to Circle...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>Add to Circle</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLookupUser}
                  disabled={searchingUser || phoneInput.replace(/[^0-9]/g, '').length < 10}
                  className="w-2/3 py-2.5 px-4 rounded-xl bg-primary text-black text-xs font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  {searchingUser ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Searching...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 fill-black" />
                      <span>Lookup Athlete</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── 3D FLOATING ACTION BUTTON ── */}
      {canManage && (
        <Athlon3DFAB
          onClick={() => setShowInviteModal(true)}
          label="Add Player"
          title="Add / Invite Member"
          ariaLabel="Add / Invite Member"
          className="fixed bottom-22 right-4 md:bottom-8 md:right-8 z-40"
        />
      )}
    </div>
  );
}
