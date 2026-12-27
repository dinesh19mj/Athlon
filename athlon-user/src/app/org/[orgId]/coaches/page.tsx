'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Award,
  Users,
  Search,
  Plus,
  Phone,
  Mail,
  MessageCircle,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  X,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Trash2,
  Building2,
  Calendar,
  Layers,
  Star,
  Activity,
  ShieldCheck,
  Check,
  UserCheck,
} from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgRole } from '@/hooks/use-org-role';
import { usePermissions } from '@/hooks/use-permissions';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { useOrgSports, getSportEmoji } from '@/lib/hooks/useOrgSports';
import { AcademyStaffService, AcademyStaffResponse } from '@/lib/api/academyStaff';
import { OrganizationService } from '@/lib/api/organization';
import { AcademyStudentService, AcademyBatch } from '@/lib/api/academyStudent';
import { UserService } from '@/lib/api/user';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

/* ─── Coach Role Config ─── */
const COACH_ROLES = [
  { value: 'HEAD_COACH', label: 'Head Coach', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { value: 'SENIOR_COACH', label: 'Senior Coach', badgeClass: 'bg-primary/15 text-primary border-primary/30' },
  { value: 'COACH', label: 'Coach', badgeClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
  { value: 'ASSISTANT_COACH', label: 'Assistant Coach', badgeClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
  { value: 'FITNESS_TRAINER', label: 'Fitness & Conditioning', badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
];

export default function CoachesPage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const orgUuid = activeOrg?.id || orgIdParam;
  const orgName = activeOrg?.name ?? 'Academy';

  const { role, isAdmin } = useOrgRole();
  const { canManageModule } = usePermissions(orgUuid);
  const canManage = canManageModule('coaches');
  const { sports: orgSports } = useOrgSports(orgUuid);

  // States
  const [coaches, setCoaches] = useState<AcademyStaffResponse[]>([]);
  const [batches, setBatches] = useState<AcademyBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSport, setSelectedSport] = useState('ALL');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Add Coach Modal State (Top-of-page Dialog)
  const [showAddModal, setShowAddModal] = useState(false);
  const [addPhone, setAddPhone] = useState('');
  const [addRole, setAddRole] = useState('COACH');
  const [addSport, setAddSport] = useState(orgSports[0] || 'Badminton');
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [verifiedUser, setVerifiedUser] = useState<any | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [submittingAdd, setSubmittingAdd] = useState(false);

  const showToast = (msg: string, isErr = false) => {
    if (isErr) {
      setToastError(msg);
      setTimeout(() => setToastError(null), 3500);
    } else {
      setToastSuccess(msg);
      setTimeout(() => setToastSuccess(null), 3500);
    }
  };

  // Load Coaches & Batches
  const loadData = async () => {
    if (!orgUuid) return;
    try {
      setLoading(true);
      const [coachesRes, batchesRes] = await Promise.allSettled([
        AcademyStaffService.getCoaches(orgUuid),
        AcademyStudentService.getBatches(orgUuid),
      ]);

      let staffList: AcademyStaffResponse[] = [];
      if (coachesRes.status === 'fulfilled') {
        const raw = coachesRes.value;
        staffList = Array.isArray(raw) ? raw : (raw as any)?.data || [];
      }

      setCoaches(staffList);

      if (batchesRes.status === 'fulfilled') {
        setBatches(batchesRes.value || []);
      }
    } catch (err) {
      console.error('Failed to load coaches data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orgUuid]);

  // Set default sport when orgSports loads
  useEffect(() => {
    if (orgSports.length > 0 && !orgSports.includes(addSport)) {
      setAddSport(orgSports[0]);
    }
  }, [orgSports]);

  // Compute batches per coach
  const getCoachBatches = (coach: AcademyStaffResponse) => {
    return batches.filter((b) => {
      if (b.coachUuid && coach.userUuid && b.coachUuid === coach.userUuid) return true;
      if (b.coachName && coach.fullName && b.coachName.toLowerCase() === coach.fullName.toLowerCase()) return true;
      return false;
    });
  };

  // Filtered coaches
  const filteredCoaches = useMemo(() => {
    return coaches.filter((c) => {
      const q = searchTerm.toLowerCase().trim();
      const matchQuery =
        !q ||
        [c.fullName, c.phone, c.email, c.role, c.sportType].some((v) => v?.toLowerCase().includes(q));

      const matchRole =
        selectedRole === 'ALL' ||
        (c.role && c.role.toUpperCase() === selectedRole.toUpperCase());

      const coachBatches = getCoachBatches(c);
      const matchSport =
        selectedSport === 'ALL' ||
        (c.sportType && c.sportType.toLowerCase() === selectedSport.toLowerCase()) ||
        coachBatches.some((b) => b.sportType?.toLowerCase() === selectedSport.toLowerCase());

      return matchQuery && matchRole && matchSport;
    });
  }, [coaches, searchTerm, selectedRole, selectedSport, batches]);

  // Smart Phone Lookup for Athlon User
  const handleVerifyPhone = async (phoneVal: string) => {
    const clean = phoneVal.replace(/[^0-9]/g, '');
    if (clean.length < 10) {
      setVerifiedUser(null);
      setLookupError(null);
      return;
    }

    try {
      setVerifyingPhone(true);
      setLookupError(null);
      const res = await UserService.getUserByPhone(clean);
      const user = (res as any)?.data || res;

      if (user && (user.uuid || user.userId || user.userUuid)) {
        setVerifiedUser(user);
        setLookupError(null);
      } else {
        setVerifiedUser(null);
        setLookupError('No Athlon user found with this phone number. The coach must have a registered Athlon account.');
      }
    } catch (err: any) {
      setVerifiedUser(null);
      setLookupError('No Athlon user found with this phone number. Please ask the coach to create an Athlon account.');
    } finally {
      setVerifyingPhone(false);
    }
  };

  const handlePhoneInputChange = (val: string) => {
    setAddPhone(val);
    const clean = val.replace(/[^0-9]/g, '');
    if (clean.length === 10) {
      handleVerifyPhone(clean);
    } else {
      setVerifiedUser(null);
      setLookupError(null);
    }
  };

  const openAddCoachModal = () => {
    const entStore = useOrgEntitlementsStore.getState();
    if (activeOrg?.type === 'ACADEMY') {
      if (entStore.isExpired(orgUuid, 'ACADEMY')) {
        entStore.openTrialExpiredPaywall(orgUuid, 'ACADEMY');
        return;
      }
      if (!entStore.canAddCoach(orgUuid, coaches.length)) {
        entStore.openQuotaPaywall(
          orgUuid,
          'ACADEMY',
          'MAX_COACHES',
          'Coach Staff Capacity Reached',
          entStore.academyByOrg[orgUuid]?.currentCoaches ?? coaches.length,
          entStore.academyByOrg[orgUuid]?.maxCoaches ?? 1
        );
        return;
      }
    }

    setAddPhone('');
    setAddRole('COACH');
    setAddSport(orgSports[0] || 'Badminton');
    setVerifiedUser(null);
    setLookupError(null);
    setShowAddModal(true);
  };

  // Handle Add Coach to academy_staff table
  const handleAddCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgUuid || !addPhone.trim()) return;

    try {
      setSubmittingAdd(true);
      const res = await AcademyStaffService.addStaff(orgUuid, {
        phone: addPhone.trim(),
        role: addRole,
        sportType: addSport,
      });

      const added = (res as any)?.data || res;
      showToast(`🎉 Coach "${added.fullName || addPhone}" added successfully!`);
      setShowAddModal(false);
      setAddPhone('');
      setVerifiedUser(null);
      await loadData();
      if (activeOrg?.type === 'ACADEMY') {
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'ACADEMY');
      }
    } catch (err: any) {
      console.error('Failed to add coach:', err);
      const msg = err?.data?.message || err?.response?.data?.message || err?.message || 'Could not add coach to staff.';
      showToast(msg, true);
    } finally {
      setSubmittingAdd(false);
    }
  };

  // Handle Remove Coach
  const handleRemoveCoach = async (coach: AcademyStaffResponse) => {
    if (!confirm(`Are you sure you want to remove ${coach.fullName} from the coaching staff?`)) return;
    try {
      const idToRemove = coach.staffUuid || (coach as any).organizationMemberUuid;
      if (idToRemove) {
        await AcademyStaffService.removeStaff(orgUuid, idToRemove);
      }
      setCoaches((prev) => prev.filter((m) => m.staffUuid !== idToRemove && (m as any).organizationMemberUuid !== idToRemove));
      showToast(`${coach.fullName} removed from coaching staff.`);
      if (activeOrg?.type === 'ACADEMY') {
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'ACADEMY');
      }
    } catch (err: any) {
      console.error('Failed to remove coach:', err);
      const msg = err?.response?.data?.message || err?.message || 'Could not remove coach.';
      showToast(msg, true);
    }
  };

  return (
    <>
    {/* ── MOBILE VIEW (< md) — UNTOUCHED ── */}
    <div className="block md:hidden min-h-screen bg-background px-4 pt-3 pb-28 sm:p-6 max-w-5xl mx-auto space-y-4">

      {/* ── TOAST NOTIFICATIONS ── */}
      {(toastSuccess || toastError) && (
        <div className="space-y-2">
          {toastSuccess && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{toastSuccess}</span>
            </div>
          )}
          {toastError && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-red-500/12 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{toastError}</span>
            </div>
          )}
        </div>
      )}

      {/* ── UNIFIED HERO HEADER & TELEMETRY CARD ── */}
      <div
        className="rounded-[22px] border shadow-xs overflow-hidden"
        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
      >
        <div className="px-4 pt-3.5 pb-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href={`/org/${orgUuid}/dashboard`}
              className="w-9 h-9 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/75 hover:text-foreground shrink-0 active:scale-95 transition-all"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-tight whitespace-nowrap">
                  Coaches
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-primary/12 text-primary border border-primary/25 shrink-0">
                  {coaches.length}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {orgName} • {batches.length} Active Batch{batches.length !== 1 ? 'es' : ''}
              </p>
            </div>
          </div>

          <Link
            href={`/org/${orgUuid}/batches`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 shrink-0"
            title="Manage Batches"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Batches</span>
          </Link>
        </div>

        {/* 3-Column Live Telemetry Strip */}
        <div className="grid grid-cols-3 divide-x divide-border/60 border-t border-border/70 bg-surface/55 py-2.5 text-center">
          <div className="px-2">
            <div className="text-sm font-mono font-black text-primary leading-tight">
              {coaches.length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Coaches
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-amber-600 dark:text-amber-400 leading-tight">
              {coaches.filter((c) => (c.role || '').toUpperCase().includes('HEAD')).length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Head Coach
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-cyan-600 dark:text-cyan-400 leading-tight">
              {batches.length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Batches
            </div>
          </div>
        </div>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ── */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search coach by name, phone..."
              className="w-full pl-10 pr-8 py-2.5 rounded-2xl text-xs font-medium text-foreground placeholder:text-muted-foreground/70 bg-card border border-border/80 focus:outline-none focus:border-primary transition-all shadow-2xs"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Role Filter Selector */}
          <div className="relative shrink-0">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="pl-3 pr-7 py-2.5 rounded-2xl text-xs font-bold border border-border/80 bg-card text-foreground focus:outline-none focus:border-primary appearance-none cursor-pointer transition-all shadow-2xs"
            >
              <option value="ALL">All Roles</option>
              {COACH_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Sport Discipline Filter Chips */}
        {orgSports.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            <button
              onClick={() => setSelectedSport('ALL')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                selectedSport === 'ALL'
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
              }`}
            >
              All Sports
            </button>
            {orgSports.map((sport) => (
              <button
                key={sport}
                onClick={() => setSelectedSport(sport)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                  selectedSport === sport
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <span>{getSportEmoji(sport)}</span>
                <span>{sport}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── MAIN COACHES STREAM ── */}
      <div className="space-y-3">
        {/* Loading / Empty States */}
        {loading ? (
          <div
            className="flex flex-col items-center justify-center py-16 gap-3 rounded-[22px] border"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            </div>
            <p className="text-xs text-muted-foreground font-semibold">Fetching coaching roster...</p>
          </div>
        ) : filteredCoaches.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4 rounded-[22px] border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <Award className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-foreground tracking-tight">
                {searchTerm ? 'No matching coaches' : 'No coaching staff yet'}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchTerm
                  ? 'Try clearing your search query or changing the role filter.'
                  : 'Add verified Athlon coaches via phone number to assign them to batches and schedules.'}
              </p>
            </div>
            {canManage && (
              <button
                onClick={openAddCoachModal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-black shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Add First Coach</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredCoaches.map((coach) => {
              const isExpanded = expandedId === coach.staffUuid;
              const coachBatches = getCoachBatches(coach);
              const cleanPhone = (coach.phone || '').replace(/[^0-9]/g, '');
              const sportName = coach.sportType || coachBatches[0]?.sportType;
              const roleObj =
                COACH_ROLES.find((r) => r.value === (coach.role || '').toUpperCase()) || {
                  value: coach.role || 'COACH',
                  label: coach.role || 'Coach',
                  badgeClass: 'bg-primary/10 text-primary border-primary/20',
                };

              return (
                <div
                  key={coach.staffUuid || coach.phone}
                  className="rounded-[20px] border overflow-hidden transition-all shadow-2xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  {/* ── Card Main Header ── */}
                  <div className="p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full bg-primary/12 border border-primary/25 flex items-center justify-center text-primary font-black text-xs shrink-0">
                          {coach.fullName ? coach.fullName.slice(0, 2).toUpperCase() : 'CO'}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-black text-foreground truncate">
                              {coach.fullName || 'Athlon Coach'}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border uppercase shrink-0 ${roleObj.badgeClass}`}>
                              {roleObj.label}
                            </span>
                            {sportName && (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-surface border border-border/80 text-foreground/80 shrink-0 flex items-center gap-0.5">
                                <span>{getSportEmoji(sportName)}</span>
                                <span>{sportName}</span>
                              </span>
                            )}
                            {coach.userUuid && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-[9px] font-bold">
                                ✓ Verified
                              </span>
                            )}
                          </div>

                          {/* Batches Assigned Info */}
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground flex-wrap">
                            <span className="font-semibold text-foreground/80 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-primary shrink-0" />
                              <span>{coachBatches.length} {coachBatches.length === 1 ? 'Batch' : 'Batches'} Assigned</span>
                            </span>
                            {coach.phone && (
                              <>
                                <span className="opacity-40">•</span>
                                <span className="font-mono text-foreground/70">{coach.phone}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expand Toggle */}
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : coach.staffUuid)}
                        className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-surface transition shrink-0 cursor-pointer"
                        title="Toggle details"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* ── Direct Communication Row ── */}
                    <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border/60">
                      <div className="flex items-center gap-1.5">
                        {coach.phone && (
                          <a
                            href={`tel:${coach.phone}`}
                            className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition active:scale-95"
                            title="Call Coach"
                          >
                            <Phone className="w-3 h-3" />
                          </a>
                        )}
                        {cleanPhone && (
                          <a
                            href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${encodeURIComponent(
                              `Hello Coach ${coach.fullName}, regarding training batches at ${orgName}.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition active:scale-95"
                            title="WhatsApp Chat"
                          >
                            <MessageCircle className="w-3 h-3" />
                          </a>
                        )}
                        {coach.email && (
                          <a
                            href={`mailto:${coach.email}?subject=${encodeURIComponent(
                              `Academy Coaching Updates - ${orgName}`
                            )}`}
                            className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 transition active:scale-95"
                            title="Email Coach"
                          >
                            <Mail className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {/* Right: Quick Batch Allocations Pill */}
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/org/${orgUuid}/batches`}
                          className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-foreground/60 hover:text-foreground text-[10px] font-bold transition active:scale-95 flex items-center gap-1"
                        >
                          <Layers className="w-3 h-3 text-cyan-400" />
                          <span>Batches</span>
                        </Link>
                        {canManage && (
                          <button
                            onClick={() => handleRemoveCoach(coach)}
                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition active:scale-95 cursor-pointer"
                            title="Remove Coach"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ── Expanded Batches & Profile View ── */}
                  {isExpanded && (
                    <div className="border-t space-y-2 p-3 bg-black/20" style={{ borderColor: 'var(--athlon-border)' }}>
                      <div className="space-y-1 text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/40">Email</span>
                          <span className="text-foreground truncate max-w-[200px]">{coach.email || 'Not provided'}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/40">Staff ID</span>
                          <span className="font-mono text-foreground/70">{coach.staffId || '#'}</span>
                        </div>
                      </div>

                      {/* Batches Assigned */}
                      <div className="pt-2 border-t border-white/5">
                        <span className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1.5">
                          Assigned Coaching Batches ({coachBatches.length})
                        </span>
                        {coachBatches.length === 0 ? (
                          <p className="text-[10px] text-foreground/40 italic">
                            No batches assigned yet. You can assign this coach when creating or editing batches.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {coachBatches.map((b) => (
                              <div
                                key={b.batchUuid}
                                className="p-2 rounded-lg bg-white/5 border border-white/5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1 font-bold text-foreground text-[11px] truncate">
                                    <span>{getSportEmoji(b.sportType)}</span>
                                    <span className="truncate">{b.batchName}</span>
                                  </div>
                                  <div className="text-[9px] text-cyan-400 font-mono mt-0.5">
                                    {b.startTime || '06:00'} - {b.endTime || '07:30'}
                                  </div>
                                </div>
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 shrink-0">
                                  {b.level || 'All'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── FLOATING ACTION BUTTON (MATCHING CAMPUSES PAGE) ── */}
      {canManage && (
        <Athlon3DFAB
          onClick={openAddCoachModal}
          label="Add Coach"
          title="Add Coach"
          ariaLabel="Add Coach"
        />
      )}
    </div>

    {/* ── DESKTOP VIEW (md and above) — REDESIGNED ── */}
    <div className="hidden md:block min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-300">
        {(toastSuccess || toastError) && (
          <div className="space-y-2">
            {toastSuccess && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toastSuccess}</span>
              </div>
            )}
            {toastError && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-error/10 border border-error/25 text-error text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{toastError}</span>
              </div>
            )}
          </div>
        )}

        {/* Streamlined Header & 3 KPI Pods */}
        <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">Coaches</h1>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted">
                  {coaches.length} {coaches.length === 1 ? 'Coach' : 'Coaches'}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                Manage coaching staff, role assignments, and training batches for {orgName}.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={`/org/${orgUuid}/batches`}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground transition-colors"
              >
                <Layers className="w-4 h-4 text-primary" />
                <span>Batches ({batches.length})</span>
              </Link>
              {canManage && (
                <button
                  type="button"
                  onClick={openAddCoachModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Coach</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Total Coaches</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{coaches.length}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Head Coaches</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">
                  {coaches.filter((c) => (c.role || '').toUpperCase().includes('HEAD')).length}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Active Batches</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{batches.length}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Unified Filter & Search Bar */}
        <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSelectedRole('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                selectedRole === 'ALL'
                  ? 'bg-primary/12 text-primary font-semibold'
                  : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
              }`}
            >
              All Roles ({coaches.length})
            </button>
            {COACH_ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setSelectedRole(r.value)}
                className={`px-3 py-2 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  selectedRole === r.value
                    ? 'bg-primary/12 text-primary font-semibold'
                    : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {orgSports.length > 1 && (
              <select
                value={selectedSport}
                onChange={(e) => setSelectedSport(e.target.value)}
                className="px-3 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="ALL">All Sports</option>
                {orgSports.map((sport) => (
                  <option key={sport} value={sport}>
                    {sport}
                  </option>
                ))}
              </select>
            )}

            <div className="relative w-64 lg:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search coach by name or phone..."
                className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-surface border border-border/80 text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop 3-Column Coaches Grid */}
        {loading ? (
          <div className="py-20 text-center space-y-2 rounded-2xl bg-card border border-border/80">
            <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
            <p className="text-xs text-text-muted font-medium">Loading coaching roster...</p>
          </div>
        ) : filteredCoaches.length === 0 ? (
          <div className="py-16 px-8 text-center rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                {searchTerm ? 'No matching coaches' : 'No coaching staff yet'}
              </h3>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                {searchTerm
                  ? 'Try clearing your search query or changing the role filter.'
                  : 'Add verified Athlon coaches via phone number to assign them to batches and schedules.'}
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={openAddCoachModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Coach</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCoaches.map((coach) => {
              const coachBatches = getCoachBatches(coach);
              const cleanPhone = (coach.phone || '').replace(/[^0-9]/g, '');
              const sportName = coach.sportType || coachBatches[0]?.sportType;
              const roleObj =
                COACH_ROLES.find((r) => r.value === (coach.role || '').toUpperCase()) || {
                  value: coach.role || 'COACH',
                  label: coach.role || 'Coach',
                  badgeClass: 'bg-primary/10 text-primary border-primary/20',
                };

              return (
                <div
                  key={coach.staffUuid || coach.phone}
                  className="p-5 rounded-2xl bg-card border border-border/80 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {coach.fullName ? coach.fullName.slice(0, 2).toUpperCase() : 'CO'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-foreground truncate">{coach.fullName || 'Athlon Coach'}</h3>
                          <p className="text-xs text-text-muted font-mono truncate">{coach.phone || 'Verified Coach'}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${roleObj.badgeClass}`}>
                        {roleObj.label}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface/60 border border-border/70 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-text-muted">Assigned Batches</span>
                        <span className="font-semibold text-foreground tabular-nums">{coachBatches.length}</span>
                      </div>
                      {sportName && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text-muted">Discipline</span>
                          <span className="font-medium text-foreground">{sportName}</span>
                        </div>
                      )}
                      {coach.email && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text-muted">Email</span>
                          <span className="font-medium text-foreground truncate max-w-[180px]">{coach.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {coach.phone && (
                        <a
                          href={`tel:${coach.phone}`}
                          className="p-2 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-foreground/75 hover:text-primary transition-colors"
                          title="Call Coach"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {cleanPhone && (
                        <a
                          href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-surface border border-border/80 hover:border-emerald-500/40 text-emerald-600 dark:text-emerald-400 transition-colors"
                          title="WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {coach.email && (
                        <a
                          href={`mailto:${coach.email}`}
                          className="p-2 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-foreground/75 hover:text-primary transition-colors"
                          title="Email"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/org/${orgUuid}/batches`}
                        className="px-2.5 py-1.5 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground hover:text-primary transition-colors"
                      >
                        Batches
                      </Link>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCoach(coach)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                          title="Remove Coach"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>

      {/* ══════════════════════════════════════════════════════════════════
          TOP-PLACED DIALOG MODAL: ADD ATHLON COACH VIA PHONE VERIFICATION
         ══════════════════════════════════════════════════════════════════ */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-md animate-in fade-in p-3 sm:p-4 pt-10 sm:pt-16 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div
            className="relative w-full max-w-md rounded-2xl overflow-hidden flex flex-col animate-in slide-in-from-top-4 sm:zoom-in-95 shadow-2xl border"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            {/* Modal Header */}
            <div
              className="flex items-center justify-between px-4 py-3 border-b"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
                  <UserPlus className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-foreground leading-tight">
                    Add Coach to Staff
                  </h3>
                  <p className="text-[10px] text-foreground/45">
                    Saved in Academy Staff database
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-white/5 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddCoach} className="p-4 space-y-3.5">
              {/* Phone Lookup Input with Live Validation */}
              <div>
                <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                  Coach Phone Number <span className="text-primary">*</span>
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    placeholder="Enter 10-digit mobile (e.g. 9876543210)"
                    value={addPhone}
                    onChange={(e) => handlePhoneInputChange(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 font-mono transition"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {verifyingPhone ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : verifiedUser ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : addPhone.replace(/[^0-9]/g, '').length >= 10 && lookupError ? (
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                    ) : null}
                  </div>
                </div>
                <p className="text-[10px] text-foreground/40 mt-1">
                  Automatically verifies registered Athlon player or coach account.
                </p>
              </div>

              {/* Verified User Preview Card */}
              {verifiedUser && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-3 animate-in fade-in">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 font-black text-xs flex items-center justify-center shrink-0 border border-emerald-500/30">
                    {(verifiedUser.firstName || verifiedUser.name || 'C').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-foreground">
                        {`${verifiedUser.firstName || ''} ${verifiedUser.lastName || ''}`.trim() || verifiedUser.name || 'Athlon User'}
                      </span>
                      <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        ✓ Athlon Verified
                      </span>
                    </div>
                    <div className="text-[10px] text-foreground/50 truncate font-mono mt-0.5">
                      {verifiedUser.phone || addPhone} {verifiedUser.email && `• ${verifiedUser.email}`}
                    </div>
                  </div>
                </div>
              )}

              {/* Lookup Error Banner */}
              {lookupError && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10px] flex items-start gap-2 animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                  <span>{lookupError}</span>
                </div>
              )}

              {/* Sport Discipline Selection */}
              <div>
                <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1.5">
                  Sport Discipline <span className="text-primary">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {orgSports.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setAddSport(s)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                        addSport.toLowerCase() === s.toLowerCase()
                          ? 'bg-primary text-black border-primary font-extrabold shadow-sm'
                          : 'bg-background/40 text-foreground/70 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <span>{getSportEmoji(s)}</span>
                      <span>{s}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Coaching Role / Designation */}
              <div>
                <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                  Coaching Designation *
                </label>
                <div className="relative">
                  <select
                    value={addRole}
                    onChange={(e) => setAddRole(e.target.value)}
                    className="w-full px-3 py-2 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 transition appearance-none cursor-pointer"
                  >
                    {COACH_ROLES.map((r) => (
                      <option key={r.value} value={r.value} className="bg-[#18181b] text-white font-medium">
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground transition cursor-pointer"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd || verifyingPhone || (!verifiedUser && addPhone.replace(/[^0-9]/g, '').length >= 10 && Boolean(lookupError))}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-black text-xs font-extrabold shadow-sm active:scale-95 transition disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {submittingAdd ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Adding...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Confirm &amp; Add Coach</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}