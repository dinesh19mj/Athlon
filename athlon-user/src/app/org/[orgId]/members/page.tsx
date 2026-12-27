'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { UserService, UserResponse } from '@/lib/api/user';
import { useOrgRole } from '@/hooks/use-org-role';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  Mail,
  Shield,
  User,
  Phone,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  X,
  UserPlus,
  Trash2,
  RefreshCw,
  Trophy,
  Users,
  Sparkles,
  Lock,
  BadgeCheck,
  Award,
  ArrowRight,
  Check,
} from 'lucide-react';

const ROLES = [
  { value: 'MEMBER', label: 'Member' },
  { value: 'COACH', label: 'Coach' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'STUDENT', label: 'Student' }
];

const AVAILABLE_SPORTS = [
  { name: 'Badminton', icon: '🏸' },
  { name: 'Cricket', icon: '🏏' },
  { name: 'Football', icon: '⚽' },
  { name: 'Tennis', icon: '🎾' },
  { name: 'Table Tennis', icon: '🏓' },
  { name: 'Pickleball', icon: '🥒' },
  { name: 'Basketball', icon: '🏀' },
  { name: 'Volleyball', icon: '🏐' },
  { name: 'Squash', icon: '🎾' }
];

export default function MembersPage() {
  const params = useParams();
  const router = useRouter();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const org = getActiveOrganization();
  const orgUuid = org?.id || orgIdParam;
  const { role, isAdmin, canManage } = useOrgRole(orgUuid);

  useEffect(() => {
    if (org?.type === 'COMMUNITY') {
      router.replace(`/org/${orgUuid}/community-members`);
    }
  }, [org?.type, orgUuid, router]);

  const [members, setMembers] = useState<OrganizationMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Club Primary Sport State
  const [clubSport, setClubSport] = useState<string>('');
  const [selectedSportToSave, setSelectedSportToSave] = useState<string>('Badminton');
  const [isSavingSport, setIsSavingSport] = useState<boolean>(false);
  const [sportLoaded, setSportLoaded] = useState<boolean>(false);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [selectedRole, setSelectedRole] = useState('MEMBER');
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [verifiedUser, setVerifiedUser] = useState<UserResponse | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Unified In-App Alert / Confirmation Modal State
  const [alertModal, setAlertModal] = useState<{
    open: boolean;
    variant: 'warning' | 'error' | 'danger';
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm?: () => Promise<void> | void;
  } | null>(null);
  const [alertConfirming, setAlertConfirming] = useState(false);

  const showAlertModal = (
    title: string,
    message: string,
    variant: 'warning' | 'error' | 'danger' = 'warning',
    confirmLabel?: string,
    onConfirm?: () => Promise<void> | void
  ) => {
    setAlertModal({ open: true, variant, title, message, confirmLabel, onConfirm });
  };

  useEffect(() => {
    if (orgUuid) {
      loadMembers();
      loadOrgProfile();
    }
  }, [orgUuid]);

  const loadOrgProfile = async () => {
    try {
      const profileRes = await OrganizationService.getProfileByOrgUuid(orgUuid);
      const profileData = (profileRes as any)?.data || profileRes;
      if (profileData?.sportsOffered) {
        setClubSport(profileData.sportsOffered);
      }
    } catch (err) {
      console.error('Failed to load organization profile:', err);
    } finally {
      setSportLoaded(true);
    }
  };

  const loadMembers = async () => {
    try {
      setLoading(true);
      const res = await OrganizationService.getMembers(orgUuid);
      const rawList: OrganizationMemberResponse[] = Array.isArray(res) ? res : ((res as any)?.data || []);
      // Deduplicate by userUuid / userId / normalized phone (preferring ADMIN/OWNER role)
      const dedupedMap = new Map<string, OrganizationMemberResponse>();
      rawList.forEach((m) => {
        const key = String(m.userUuid || m.userId || (m.phone ? m.phone.replace(/\D/g, '').slice(-10) : m.organizationMemberUuid));
        const existing = dedupedMap.get(key);
        if (!existing) {
          dedupedMap.set(key, m);
        } else {
          const incomingAdmin = ['ADMIN', 'OWNER'].includes((m.role || '').toUpperCase());
          const existingAdmin = ['ADMIN', 'OWNER'].includes((existing.role || '').toUpperCase());
          if (incomingAdmin && !existingAdmin) {
            dedupedMap.set(key, m);
          }
        }
      });
      setMembers(Array.from(dedupedMap.values()));
    } catch (err: any) {
      console.error('Failed to load organization members:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadMembers();
    loadOrgProfile();
  };

  // Save Club Sport
  const handleSaveClubSport = async () => {
    if (!selectedSportToSave) return;
    try {
      setIsSavingSport(true);
      await OrganizationService.saveProfile({
        organizationUuid: orgUuid,
        sportsOffered: selectedSportToSave
      });
      setClubSport(selectedSportToSave);
      setActionSuccess(`Successfully configured club sport as ${selectedSportToSave}! You can now add members.`);
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: any) {
      showAlertModal(
        'Could Not Save Sport',
        err?.response?.data?.message || 'Failed to save club sport. Please try again.',
        'error'
      );
    } finally {
      setIsSavingSport(false);
    }
  };

  // Verify Phone Number
  const handleVerifyPhone = async () => {
    const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      setVerificationError('Please enter a valid 10-digit phone number.');
      setVerifiedUser(null);
      return;
    }

    try {
      setVerifyingPhone(true);
      setVerificationError(null);
      setVerifiedUser(null);
      setActionError(null);

      const res = await UserService.getUserByPhone(cleanPhone);
      const user = (res as any)?.data || (res as any);
      if (user && user.uuid) {
        setVerifiedUser(user);
      } else {
        setVerificationError(
          `No active Athlon user found with phone number +91 ${cleanPhone}. Please ask the user to register an account or create their profile first.`
        );
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        `No active Athlon user found with phone number +91 ${cleanPhone}. Please ask the user to register on Athlon first.`;
      setVerificationError(msg);
      setVerifiedUser(null);
    } finally {
      setVerifyingPhone(false);
    }
  };

  // Auto-trigger verification when 10 digits are typed
  const handlePhoneChange = (val: string) => {
    setPhoneInput(val);
    setVerifiedUser(null);
    setVerificationError(null);
    setActionError(null);

    const clean = val.replace(/[^0-9]/g, '');
    if (clean.length === 10) {
      setTimeout(() => {
        handleVerifyPhoneExplicit(clean);
      }, 300);
    }
  };

  const handleVerifyPhoneExplicit = async (cleanPhone: string) => {
    try {
      setVerifyingPhone(true);
      setVerificationError(null);
      setVerifiedUser(null);

      const res = await UserService.getUserByPhone(cleanPhone);
      const user = (res as any)?.data || (res as any);
      if (user && user.uuid) {
        setVerifiedUser(user);
      } else {
        setVerificationError(
          `No active Athlon user found with phone number +91 ${cleanPhone}. Please ask the user to create their account/profile first.`
        );
      }
    } catch (err: any) {
      setVerificationError(
        `No active Athlon user found with phone number +91 ${cleanPhone}. Please create the user account first.`
      );
      setVerifiedUser(null);
    } finally {
      setVerifyingPhone(false);
    }
  };

  // Submit Add Member
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedUser) return;

    if (org?.type === 'CLUB') {
      const entStore = useOrgEntitlementsStore.getState();
      if (entStore.isExpired(orgUuid, 'CLUB')) {
        setIsAddModalOpen(false);
        entStore.openTrialExpiredPaywall(orgUuid, 'CLUB');
        return;
      }
      if (!entStore.canAddClubMember(orgUuid, members.length)) {
        setIsAddModalOpen(false);
        entStore.openQuotaPaywall(
          orgUuid,
          'CLUB',
          'MAX_MEMBERS',
          'Club Member Capacity Reached',
          entStore.clubByOrg[orgUuid]?.currentMembers ?? members.length,
          entStore.clubByOrg[orgUuid]?.maxMembers ?? 100
        );
        return;
      }
      if ((selectedRole === 'ADMIN' || selectedRole === 'COACH') && !entStore.canAddClubManager(orgUuid)) {
        setIsAddModalOpen(false);
        entStore.openQuotaPaywall(
          orgUuid,
          'CLUB',
          'MAX_MANAGERS',
          'Club Admin & Captain Seat Limit Reached',
          entStore.clubByOrg[orgUuid]?.currentManagers ?? 3,
          entStore.clubByOrg[orgUuid]?.maxManagers ?? 3
        );
        return;
      }
    }

    try {
      setIsSubmitting(true);
      setActionError(null);

      const cleanPhone = phoneInput.replace(/[^0-9]/g, '');
      await OrganizationService.addMemberByPhone(orgUuid, {
        phone: cleanPhone,
        role: selectedRole
      });

      setActionSuccess(`Successfully added ${verifiedUser.firstName} to the club directory.`);
      setIsAddModalOpen(false);
      resetModal();
      loadMembers();
      if (org?.type === 'CLUB') {
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'CLUB');
      }

      setTimeout(() => {
        setActionSuccess(null);
      }, 4000);
    } catch (err: any) {
      const msg = err?.data?.message || err?.response?.data?.message || err?.message || 'Failed to add member to club.';
      setActionError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Remove Member (with proper in-app confirmation modal)
  const handleRemoveMember = (memberUuid: string, memberName: string) => {
    showAlertModal(
      'Remove Club Member?',
      `Are you sure you want to remove ${memberName} from this club? They will lose access to club sessions and matches.`,
      'danger',
      'Remove Member',
      async () => {
        try {
          await OrganizationService.removeMember(orgUuid, memberUuid);
          setMembers((prev) => prev.filter((m) => m.organizationMemberUuid !== memberUuid));
          setActionSuccess(`${memberName} was removed from the club.`);
          if (org?.type === 'CLUB') {
            useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'CLUB');
          }
          setTimeout(() => setActionSuccess(null), 4000);
        } catch (err: any) {
          showAlertModal(
            'Could Not Remove Member',
            err?.response?.data?.message || 'Failed to remove member. Please try again.',
            'error'
          );
        }
      }
    );
  };

  const resetModal = () => {
    setPhoneInput('');
    setSelectedRole('MEMBER');
    setVerifiedUser(null);
    setVerificationError(null);
    setActionError(null);
  };

  const openAddMemberModal = () => {
    if (org?.type === 'CLUB') {
      const entStore = useOrgEntitlementsStore.getState();
      if (entStore.isExpired(orgUuid, 'CLUB')) {
        entStore.openTrialExpiredPaywall(orgUuid, 'CLUB');
        return;
      }
      if (!entStore.canAddClubMember(orgUuid, members.length)) {
        entStore.openQuotaPaywall(
          orgUuid,
          'CLUB',
          'MAX_MEMBERS',
          'Club Member Capacity Reached',
          entStore.clubByOrg[orgUuid]?.currentMembers ?? members.length,
          entStore.clubByOrg[orgUuid]?.maxMembers ?? 100
        );
        return;
      }
    }
    resetModal();
    setIsAddModalOpen(true);
  };

  const filteredMembers = members.filter(m => {
    const matchesSearch =
      (m.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.role || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.phone || '').includes(searchTerm);

    const matchesRole =
      roleFilter === 'ALL' || (m.role || '').toUpperCase() === roleFilter.toUpperCase();

    return matchesSearch && matchesRole;
  });

  return (
    <div className="px-4 pt-3 pb-28 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-3.5 md:space-y-6 animate-in fade-in duration-500">
      {/* Toast Notification */}
      {actionSuccess && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 px-5 py-3.5 rounded-2xl shadow-2xl backdrop-blur-md animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-bold">{actionSuccess}</span>
        </div>
      )}

      {/* ── HEADER SECTION (DESKTOP) ── */}
      <div className="hidden md:block bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl font-bold text-foreground tracking-tight">Club Members</h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {members.length} {members.length === 1 ? 'Member' : 'Members'}
              </span>
              {clubSport && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface border border-border/70 text-foreground/80">
                  {clubSport}
                </span>
              )}
            </div>
            <p className="text-sm text-text-muted mt-1">
              Manage club roster, roles, and athlete contact details for {org?.name || 'your club'}.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {canManage ? (
              clubSport ? (
                <button
                  onClick={openAddMemberModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" /> Add Member
                </button>
              ) : (
                <button
                  onClick={() =>
                    showAlertModal(
                      'Primary Sport Required',
                      'Please select and save your club’s primary sport below before adding members.',
                      'warning'
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-border/80 text-text-muted text-sm font-semibold cursor-not-allowed opacity-75"
                  title="Configure club sport first"
                >
                  <Lock className="w-4 h-4" /> Add Member
                </button>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-text-muted">
                <Lock className="w-3.5 h-3.5" /> Read-Only
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Total Members</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{members.length}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Admins &amp; Coaches</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                {members.filter((m) => ['ADMIN', 'COACH', 'OWNER'].includes((m.role || '').toUpperCase())).length}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Primary Sport</p>
              <p className="text-lg font-bold text-foreground truncate mt-1">
                {clubSport || 'Not Set'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* ── HEADER SECTION (MOBILE APP-LIKE COMPACT CARD) ── */}
      <div className="flex md:hidden flex-col gap-2 !mt-0">
        <div className="rounded-[20px] bg-card border border-border/80 px-4 py-3.5 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-[9.5px] font-black text-primary tracking-wider uppercase">
              <span>Club Roster</span>
              <span className="px-1.5 py-0.2 rounded-full bg-primary/15 font-mono text-[9px]">
                {members.length}
              </span>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="w-8 h-8 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-black text-foreground tracking-tight leading-tight">
              Club Members
            </h2>
            <span className="text-[11px] font-semibold text-muted-foreground truncate">
              {org?.name || 'Club'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            {clubSport ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 font-extrabold text-primary">
                <span>{AVAILABLE_SPORTS.find(s => s.name === clubSport)?.icon || '🏅'}</span>
                <span>{clubSport}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/12 border border-amber-500/25 font-bold text-amber-700 dark:text-amber-300">
                <Sparkles className="w-3 h-3" />
                <span>Primary sport not set</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* REQUIREMENT: SINGLE SPORT CONFIGURATION CARD (WHEN NO SPORT CONFIGURED) */}
      {sportLoaded && !clubSport && canManage && (
        <div className="rounded-[22px] border border-border/80 bg-card shadow-sm overflow-hidden animate-in fade-in duration-300">
          <div className="p-4 sm:p-6 space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-primary/12 text-primary border border-primary/25">
                <Sparkles className="w-3 h-3" />
                <span>Setup Required</span>
              </div>
              <h3 className="text-base sm:text-xl font-black text-foreground tracking-tight">
                Select Primary Sport
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                This club is dedicated to <strong className="text-foreground">one sport</strong>. Choose your sport to unlock member management.
              </p>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {AVAILABLE_SPORTS.map((sport) => {
                const isSelected = selectedSportToSave === sport.name;
                return (
                  <button
                    key={sport.name}
                    type="button"
                    onClick={() => setSelectedSportToSave(sport.name)}
                    className={`relative py-3 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center active:scale-[0.97] cursor-pointer ${isSelected
                      ? 'bg-primary text-primary-foreground font-black border-primary shadow-sm shadow-primary/25'
                      : 'bg-surface/75 border-border/70 text-foreground/80 hover:text-foreground hover:border-primary/40'
                      }`}
                  >
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-black/15 flex items-center justify-center">
                        <CheckCircle2 className="w-3 h-3" />
                      </span>
                    )}
                    <span className="text-xl sm:text-2xl leading-none">{sport.icon}</span>
                    <span className="text-[10.5px] sm:text-xs font-black tracking-tight leading-tight">
                      {sport.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tinted Action Footer Band */}
          <div className="px-4 sm:px-6 py-3 bg-surface/65 border-t border-border/70 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground block leading-none">
                Selected Sport
              </span>
              <span className="text-xs font-black text-foreground flex items-center gap-1 mt-1 truncate">
                <span>{AVAILABLE_SPORTS.find(s => s.name === selectedSportToSave)?.icon || '🏅'}</span>
                <span>{selectedSportToSave}</span>
              </span>
            </div>

            <button
              onClick={handleSaveClubSport}
              disabled={isSavingSport}
              className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-black tracking-wide hover:brightness-110 active:scale-95 transition-all shadow-sm shadow-primary/25 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isSavingSport ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Sport</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── SEARCH & FILTER CONTROLS (MOBILE UNTOUCHED) ── */}
      <div className="block md:hidden space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" />
          <input
            type="text"
            placeholder="Search name, phone, email, or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-surface border border-foreground/10 rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all shadow-sm"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Role Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
          {['ALL', 'MEMBER', 'COACH', 'ADMIN', 'STUDENT'].map((roleKey) => {
            const count = roleKey === 'ALL'
              ? members.length
              : members.filter(m => (m.role || '').toUpperCase() === roleKey).length;
            const active = roleFilter === roleKey;
            return (
              <button
                key={roleKey}
                onClick={() => setRoleFilter(roleKey)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black tracking-tight transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${active
                  ? 'bg-primary text-black shadow-md shadow-primary/20'
                  : 'bg-surface text-foreground/60 hover:text-foreground border border-foreground/10'
                  }`}
              >
                <span>{roleKey === 'ALL' ? 'All' : roleKey.charAt(0) + roleKey.slice(1).toLowerCase()}</span>
                <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${active ? 'bg-black/20 text-black font-extrabold' : 'bg-foreground/10 text-foreground/60'
                  }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── DESKTOP UNIFIED FILTER & SEARCH BAR ── */}
      <div className="hidden md:flex p-2 rounded-2xl bg-card border border-border/80 items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-1">
          {['ALL', 'MEMBER', 'COACH', 'ADMIN', 'STUDENT'].map((roleKey) => {
            const count = roleKey === 'ALL'
              ? members.length
              : members.filter(m => (m.role || '').toUpperCase() === roleKey).length;
            const active = roleFilter === roleKey;
            return (
              <button
                key={roleKey}
                onClick={() => setRoleFilter(roleKey)}
                className={`px-3 py-1.5 rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-primary/12 text-primary font-semibold'
                    : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
                }`}
              >
                <span>{roleKey === 'ALL' ? 'All' : roleKey.charAt(0) + roleKey.slice(1).toLowerCase()}</span>
                <span className={`text-[11px] tabular-nums ${active ? 'text-primary' : 'text-text-muted/70'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-72 shrink-0">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search name, phone, email, role..."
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

      {/* ── MEMBERS DIRECTORY ── */}
      <div>
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 bg-surface border border-foreground/5 rounded-3xl">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs font-semibold text-foreground/50">Loading club members...</p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3 bg-surface border border-foreground/5 rounded-3xl">
            <div className="w-14 h-14 rounded-2xl bg-foreground/5 border border-foreground/10 mx-auto flex items-center justify-center text-foreground/40">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                {searchTerm || roleFilter !== 'ALL' ? 'No matching members found' : 'No members added yet'}
              </h3>
              <p className="text-xs text-foreground/50 max-w-sm mx-auto mt-1">
                {searchTerm || roleFilter !== 'ALL'
                  ? 'Try broadening your search query or role filter.'
                  : clubSport
                    ? 'Start building your club directory by adding members.'
                    : 'Please configure your club sport above to begin adding members.'}
              </p>
            </div>
            {!searchTerm && roleFilter === 'ALL' && clubSport && canManage && (
              <button
                onClick={() => {
                  resetModal();
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-black text-xs font-black tracking-wide hover:opacity-90 shadow-lg shadow-primary/20"
              >
                <Plus className="w-3.5 h-3.5" /> Add First Member
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block bg-card border border-border/80 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/70 bg-surface/50">
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Member</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Phone &amp; Contact</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Role</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Status</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Joined</th>
                      {canManage && (
                        <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-right">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {filteredMembers.map((member) => (
                      <tr key={member.organizationMemberUuid} className="hover:bg-surface/40 transition-colors group">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-primary/10 overflow-hidden flex items-center justify-center text-primary font-bold shrink-0">
                              {member.photo ? (
                                <img
                                  src={UserService.getPhotoUrl(member.photo)}
                                  alt={member.fullName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-xs font-bold text-primary">
                                  {member.fullName?.charAt(0)?.toUpperCase() || 'A'}
                                </span>
                              )}
                            </div>
                            <div className="font-semibold text-sm text-foreground">
                              {member.fullName}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5 text-xs font-mono text-text-muted">
                            <Phone className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                            <span>{member.phone ? `+91 ${member.phone}` : '—'}</span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-surface border border-border/70 text-foreground/80">
                            {member.role === 'ADMIN' ? (
                              <Shield className="w-3.5 h-3.5 text-purple-500" />
                            ) : member.role === 'COACH' ? (
                              <Trophy className="w-3.5 h-3.5 text-amber-500" />
                            ) : (
                              <User className="w-3.5 h-3.5 text-primary/70" />
                            )}
                            <span>{member.role || 'MEMBER'}</span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {member.status || 'Active'}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-xs text-text-muted">
                          {member.joinedAt ? new Date(member.joinedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recently'}
                        </td>

                        {canManage && (
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => handleRemoveMember(member.organizationMemberUuid, member.fullName)}
                              className="p-2 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Remove member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── MOBILE VIEW: ULTRA-STYLISH APP-LIKE MEMBER CARDS ── */}
            <div className="block md:hidden space-y-2.5">
              {filteredMembers.map((member) => {
                const roleUpper = (member.role || 'MEMBER').toUpperCase();
                const isAdminRole = roleUpper === 'ADMIN' || roleUpper === 'OWNER';
                const isCoachRole = roleUpper === 'COACH';
                const isStudentRole = roleUpper === 'STUDENT';

                return (
                  <div
                    key={member.organizationMemberUuid}
                    className="p-3.5 rounded-2xl border border-border bg-card shadow-sm space-y-2.5 transition-all hover:border-primary/40"
                  >
                    {/* Top Row: Avatar + Name + Role Badge + Actions */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar */}
                        <div className="w-11 h-11 rounded-2xl bg-surface border border-border overflow-hidden flex items-center justify-center shrink-0 shadow-sm relative">
                          {member.photo ? (
                            <img
                              src={UserService.getPhotoUrl(member.photo)}
                              alt={member.fullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-black text-primary">
                              {member.fullName?.charAt(0)?.toUpperCase() || 'M'}
                            </span>
                          )}
                          <span className="absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-card" />
                        </div>

                        {/* Name & Role Tag */}
                        <div className="min-w-0">
                          <h4 className="text-sm font-black text-foreground leading-tight truncate">
                            {member.fullName}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border ${isAdminRole
                                ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                                : isCoachRole
                                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                  : isStudentRole
                                    ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                                    : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                }`}
                            >
                              {isAdminRole ? (
                                <Shield className="w-2.5 h-2.5" />
                              ) : isCoachRole ? (
                                <Trophy className="w-2.5 h-2.5" />
                              ) : (
                                <User className="w-2.5 h-2.5" />
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Action Menu / Trash */}
                      {canManage && (
                        <button
                          onClick={() => handleRemoveMember(member.organizationMemberUuid, member.fullName)}
                          className="p-2 rounded-xl text-foreground/40 hover:text-red-400 hover:bg-red-500/10 transition active:scale-90 shrink-0"
                          title="Remove member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Bottom Row: Quick 1-Tap Call & Joined Tag */}
                    <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                      {member.phone ? (
                        <a
                          href={`tel:${member.phone}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-surface hover:bg-surface-hover border border-border text-primary font-mono text-[11px] font-bold active:scale-95 transition"
                        >
                          <Phone className="w-3 h-3 text-primary" />
                          <span>+91 {member.phone}</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-text-muted italic">No phone added</span>
                      )}

                      <span className="text-[10px] text-text-muted font-medium">
                        Joined {member.joinedAt ? new Date(member.joinedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : 'Recently'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ADD MEMBER MODAL (MODERN LUXURY ATHLON MODAL) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3.5 sm:p-4 bg-black/80 backdrop-blur-xl overflow-y-auto animate-in fade-in duration-200">
          <div
            className="w-full max-w-md rounded-[32px] border shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] flex flex-col relative overflow-hidden animate-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {/* Ambient Energy Glow on Top Right */}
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
                      Club Roster
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight truncate">
                    Add Club Member
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  resetModal();
                }}
                className="w-8 h-8 rounded-full bg-foreground/5 hover:bg-foreground/10 text-foreground/60 hover:text-foreground flex items-center justify-center transition-all shrink-0 active:scale-95 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-grow relative z-10">
              {actionError && (
                <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-bold flex items-center gap-2.5 animate-in fade-in duration-200">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span className="leading-snug">{actionError}</span>
                </div>
              )}

              {/* Phone Input Box */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs px-0.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-foreground/60 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-primary" />
                    <span>Athlete Mobile Number</span>
                  </label>
                  <span className={`text-[10px] font-mono font-bold ${phoneInput.replace(/[^0-9]/g, '').length === 10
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
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    maxLength={10}
                    autoFocus
                    className="w-full bg-transparent px-2 py-2 text-sm font-mono font-black text-foreground placeholder:text-foreground/30 focus:outline-none flex-grow min-w-0"
                  />

                  {verifyingPhone ? (
                    <div className="p-2 shrink-0">
                      <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    </div>
                  ) : phoneInput.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneInput('');
                        setVerifiedUser(null);
                        setVerificationError(null);
                      }}
                      className="p-2 text-foreground/30 hover:text-foreground transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : null}

                  {!verifiedUser && (
                    <button
                      type="button"
                      onClick={handleVerifyPhone}
                      disabled={verifyingPhone || phoneInput.replace(/[^0-9]/g, '').length < 10}
                      className="px-3.5 py-2 rounded-xl bg-primary text-black text-[11px] font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none shrink-0 shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 fill-black" />
                      <span>Verify</span>
                    </button>
                  )}
                </div>
              </div>

              {/* VERIFIED ATHLETE PROFILE CARD */}
              {verifiedUser && (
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
                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-500" />
                      Verified Athlete
                    </span>

                    <span className="text-[10px] font-bold text-foreground/50">
                      Athlon ID Active
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 pt-1">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/25 overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                      {verifiedUser.photo ? (
                        <img
                          src={UserService.getPhotoUrl(verifiedUser.photo)}
                          alt={verifiedUser.firstName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-base font-black text-primary font-mono">
                          {verifiedUser.firstName?.charAt(0)?.toUpperCase() || 'A'}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-black text-foreground truncate">
                        {verifiedUser.firstName} {verifiedUser.lastName || ''}
                      </h4>
                      <p className="text-xs text-foreground/60 font-mono font-bold mt-0.5">
                        +91 {phoneInput}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* USER NOT FOUND / ERROR BANNER */}
              {verificationError && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1.5 animate-in zoom-in-95 duration-200">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-[11px] font-black text-amber-300 uppercase tracking-wider">
                        No Registered Account
                      </h4>
                      <p className="text-xs text-foreground/75 font-medium leading-relaxed mt-0.5">
                        {verificationError}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ROLE SELECTOR TILES */}
              {verifiedUser && (
                <div className="space-y-2 pt-1 animate-in fade-in duration-300">
                  <label className="text-[10px] font-black uppercase tracking-wider text-foreground/60 px-0.5 flex items-center gap-1.5">
                    <Shield className="w-3 h-3 text-primary" /> Assign Club Role
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map((r) => {
                      const isSelected = selectedRole === r.value;
                      return (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => setSelectedRole(r.value)}
                          className={`p-3 rounded-2xl border text-xs font-bold transition-all flex items-center justify-between gap-2 active:scale-95 cursor-pointer shadow-2xs ${isSelected
                            ? 'bg-primary text-black font-black border-primary shadow-sm'
                            : 'text-foreground/70 hover:text-foreground'
                            }`}
                          style={{
                            backgroundColor: isSelected ? undefined : 'var(--athlon-surface)',
                            borderColor: isSelected ? undefined : 'var(--athlon-border)',
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {r.value === 'COACH' ? (
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            ) : r.value === 'ADMIN' ? (
                              <Shield className="w-3.5 h-3.5 shrink-0" />
                            ) : r.value === 'STUDENT' ? (
                              <Award className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <User className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span className="truncate">{r.label}</span>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 fill-black text-primary shrink-0" />
                          )}
                        </button>
                      );
                    })}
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
                  setIsAddModalOpen(false);
                  resetModal();
                }}
                className="w-1/3 py-2.5 px-3 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground transition-all active:scale-95 text-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                Cancel
              </button>

              {verifiedUser ? (
                <button
                  type="button"
                  onClick={handleAddMember}
                  disabled={isSubmitting}
                  className="w-2/3 py-2.5 px-4 rounded-xl bg-primary text-black text-xs font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Adding...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Add to Club</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleVerifyPhone}
                  disabled={verifyingPhone || phoneInput.replace(/[^0-9]/g, '').length < 10}
                  className="w-2/3 py-2.5 px-4 rounded-xl bg-primary text-black text-xs font-black uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  {verifyingPhone ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 fill-black" />
                      <span>Verify Number</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE FLOATING ACTION BUTTON (FAB) ── */}
      {canManage && (
        <Athlon3DFAB
          onClick={() => {
            if (!clubSport) {
              showAlertModal(
                'Primary Sport Required',
                'Please select and save your club’s primary sport before adding members.',
                'warning'
              );
              return;
            }
            openAddMemberModal();
          }}
          label="Add Member"
          title="Add Member"
          ariaLabel="Add Member"
        />
      )}

      {/* ── PROPER IN-APP ALERT & CONFIRMATION MODAL ── */}
      {alertModal?.open && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => !alertConfirming && setAlertModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${alertModal.variant === 'danger' || alertModal.variant === 'error'
                    ? 'bg-rose-500/12 border-rose-500/25 text-rose-600 dark:text-rose-400'
                    : 'bg-amber-500/12 border-amber-500/25 text-amber-600 dark:text-amber-400'
                    }`}
                >
                  <AlertCircle className="w-5 h-5" />
                </div>

                <button
                  type="button"
                  disabled={alertConfirming}
                  onClick={() => setAlertModal(null)}
                  aria-label="Close alert"
                  className="w-8 h-8 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/60 hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-black text-foreground tracking-tight">
                  {alertModal.title}
                </h3>
                <p className="text-xs text-foreground/70 leading-relaxed">
                  {alertModal.message}
                </p>
              </div>
            </div>

            <div
              className="px-5 py-3.5 border-t flex items-center justify-end gap-2"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              {alertModal.onConfirm ? (
                <>
                  <button
                    type="button"
                    disabled={alertConfirming}
                    onClick={() => setAlertModal(null)}
                    className="px-4 py-2 rounded-xl border text-xs font-bold text-foreground/75 hover:text-foreground transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={alertConfirming}
                    onClick={async () => {
                      const fn = alertModal.onConfirm;
                      if (!fn) return;
                      try {
                        setAlertConfirming(true);
                        await fn();
                        setAlertModal((curr) => (curr?.onConfirm === fn ? null : curr));
                      } finally {
                        setAlertConfirming(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black shadow-sm flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {alertConfirming && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{alertModal.confirmLabel || 'Confirm'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setAlertModal(null)}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-black hover:brightness-110 active:scale-95 transition-all shadow-xs cursor-pointer"
                >
                  Got It
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}