'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Shield,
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
  Briefcase,
  MapPin,
  HeartPulse,
} from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgRole } from '@/hooks/use-org-role';
import { usePermissions } from '@/hooks/use-permissions';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { AcademyStaffService, AcademyStaffResponse } from '@/lib/api/academyStaff';
import { OrganizationService } from '@/lib/api/organization';
import { AcademyService, AcademyCentre } from '@/lib/api/academy';
import { UserService } from '@/lib/api/user';
import OrganizerRolesPermissionsView from '@/components/organizer/OrganizerRolesPermissionsView';

/* ─── Non-Coach Staff Role Configuration ─── */
const STAFF_ROLES = [
  { value: 'MANAGER', label: 'Campus / Facility Manager', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { value: 'RECEPTIONIST', label: 'Front Desk & Reception', badgeClass: 'bg-primary/15 text-primary border-primary/30' },
  { value: 'OPERATIONS', label: 'Court & Operations Supervisor', badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
  { value: 'PHYSIOTHERAPIST', label: 'Physiotherapist & Medical', badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
  { value: 'ACCOUNTANT', label: 'Accountant & Administration', badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  { value: 'INVENTORY_MANAGER', label: 'Equipment & Inventory', badgeClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
  { value: 'SUPPORT_STAFF', label: 'Support & Maintenance', badgeClass: 'bg-white/10 text-foreground/80 border-white/20' },
  { value: 'STAFF', label: 'General Staff', badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
];

export default function StaffPage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const orgUuid = activeOrg?.id || orgIdParam;
  const orgName = activeOrg?.name ?? 'Academy';

  if (activeOrg?.type === 'ORGANIZER' || activeOrg?.type === 'ASSOCIATION') {
    return <OrganizerRolesPermissionsView orgUuid={orgUuid} orgName={orgName} />;
  }

  const { role, isAdmin } = useOrgRole();
  const { canManageModule } = usePermissions(orgUuid);
  const canManage = canManageModule('staff');

  // States
  const [staffList, setStaffList] = useState<AcademyStaffResponse[]>([]);
  const [centres, setCentres] = useState<AcademyCentre[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Add Staff Modal State (Top-of-page Dialog)
  const [showAddModal, setShowAddModal] = useState(false);
  const [addPhone, setAddPhone] = useState('');
  const [addRole, setAddRole] = useState('MANAGER');
  const [addCentreUuid, setAddCentreUuid] = useState<string>('');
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

  // Load Staff Members & Campuses
  const loadData = async () => {
    if (!orgUuid) return;
    try {
      setLoading(true);
      const [staffRes, centresRes] = await Promise.allSettled([
        AcademyStaffService.getOperationalStaff(orgUuid),
        AcademyService.getCentres(orgUuid),
      ]);

      let staffData: AcademyStaffResponse[] = [];
      if (staffRes.status === 'fulfilled') {
        const raw = staffRes.value;
        staffData = Array.isArray(raw) ? raw : (raw as any)?.data || [];
      }

      setStaffList(staffData);

      if (centresRes.status === 'fulfilled') {
        const cList = centresRes.value || [];
        setCentres(cList);
        if (cList.length > 0 && !addCentreUuid) {
          setAddCentreUuid(cList[0].centreUuid);
        }
      }
    } catch (err) {
      console.error('Failed to load staff data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orgUuid]);

  // Filtered Staff
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const q = searchTerm.toLowerCase().trim();
      const matchQuery =
        !q ||
        [s.fullName, s.phone, s.email, s.role, s.centreName].some((v) => v?.toLowerCase().includes(q));

      const matchRole =
        selectedRole === 'ALL' ||
        (s.role && s.role.toUpperCase() === selectedRole.toUpperCase());

      return matchQuery && matchRole;
    });
  }, [staffList, searchTerm, selectedRole]);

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
        setLookupError('No Athlon user found with this phone number. The staff member must have a registered Athlon account.');
      }
    } catch (err: any) {
      setVerifiedUser(null);
      setLookupError('No Athlon user found with this phone number. Please ask the staff member to create an Athlon account.');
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

  const openAddStaffModal = () => {
    setAddPhone('');
    setAddRole('MANAGER');
    setAddCentreUuid(centres[0]?.centreUuid || '');
    setVerifiedUser(null);
    setLookupError(null);
    setShowAddModal(true);
  };

  // Handle Add Staff Member to academy_staff table
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgUuid || !addPhone.trim()) return;

    try {
      setSubmittingAdd(true);
      const res = await AcademyStaffService.addStaff(orgUuid, {
        phone: addPhone.trim(),
        role: addRole,
        centreUuid: addCentreUuid || undefined,
      });

      const added = (res as any)?.data || res;
      showToast(`🎉 Staff member "${added.fullName || addPhone}" added successfully!`);
      setShowAddModal(false);
      setAddPhone('');
      setVerifiedUser(null);
      await loadData();
    } catch (err: any) {
      console.error('Failed to add staff member:', err);
      const msg = err?.response?.data?.message || err?.message || 'Could not add staff member.';
      showToast(msg, true);
    } finally {
      setSubmittingAdd(false);
    }
  };

  // Handle Remove Staff Member
  const handleRemoveStaff = async (staff: AcademyStaffResponse) => {
    if (!confirm(`Are you sure you want to remove ${staff.fullName} from the staff roster?`)) return;
    try {
      const idToRemove = staff.staffUuid || (staff as any).organizationMemberUuid;
      if (idToRemove) {
        await AcademyStaffService.removeStaff(orgUuid, idToRemove);
      }
      setStaffList((prev) => prev.filter((m) => m.staffUuid !== idToRemove && (m as any).organizationMemberUuid !== idToRemove));
      showToast(`${staff.fullName} removed from staff.`);
    } catch (err: any) {
      console.error('Failed to remove staff member:', err);
      const msg = err?.response?.data?.message || err?.message || 'Could not remove staff member.';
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
              title="Back to Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-tight whitespace-nowrap">
                  Staff
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-primary/12 text-primary border border-primary/25 shrink-0">
                  {staffList.length}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {orgName} • Operations &amp; Admin
              </p>
            </div>
          </div>

          <Link
            href={`/org/${orgUuid}/centres`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 shrink-0"
            title="View Campuses"
          >
            <Building2 className="w-3.5 h-3.5 text-primary" />
            <span>Campuses</span>
          </Link>
        </div>

        {/* 3-Column Live Telemetry Strip */}
        <div className="grid grid-cols-3 divide-x divide-border/60 border-t border-border/70 bg-surface/55 py-2.5 text-center">
          <div className="px-2">
            <div className="text-sm font-mono font-black text-primary leading-tight">
              {staffList.length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Total Staff
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-amber-600 dark:text-amber-400 leading-tight">
              {staffList.filter((s) => (s.role || '').toUpperCase().includes('MANAGER') || (s.role || '').toUpperCase().includes('ADMIN')).length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Management
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-cyan-600 dark:text-cyan-400 leading-tight">
              {centres.length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Campuses
            </div>
          </div>
        </div>
      </div>

      {/* ── SEARCH & DEPARTMENT FILTER CONTROLS ── */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search staff by name, phone..."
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

        {/* Department Filter Selector */}
        <div className="relative shrink-0">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="pl-3 pr-7 py-2.5 rounded-2xl text-xs font-bold border border-border/80 bg-card text-foreground focus:outline-none focus:border-primary appearance-none cursor-pointer transition-all shadow-2xs"
          >
            <option value="ALL">All Departments</option>
            {STAFF_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {/* ── MAIN STAFF STREAM ── */}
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
            <p className="text-xs text-muted-foreground font-semibold">Fetching staff roster...</p>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4 rounded-[22px] border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <Briefcase className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-foreground tracking-tight">
                {searchTerm ? 'No matching staff' : 'No staff members yet'}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchTerm
                  ? 'Try clearing your search query or switching the department filter.'
                  : 'Register campus managers, receptionists, supervisors, and administrative staff.'}
              </p>
            </div>
            {canManage && (
              <button
                onClick={openAddStaffModal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-black shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Add First Staff Member</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredStaff.map((staff) => {
              const isExpanded = expandedId === staff.staffUuid;
              const cleanPhone = (staff.phone || '').replace(/[^0-9]/g, '');
              const roleObj =
                STAFF_ROLES.find((r) => r.value === (staff.role || '').toUpperCase()) || {
                  value: staff.role || 'STAFF',
                  label: staff.role || 'Staff Member',
                  badgeClass: 'bg-primary/10 text-primary border-primary/20',
                };

              return (
                <div
                  key={staff.staffUuid || staff.phone}
                  className="rounded-[20px] border overflow-hidden transition-all shadow-2xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  {/* ── Card Main Header ── */}
                  <div className="p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full bg-primary/12 border border-primary/25 flex items-center justify-center text-primary font-black text-xs shrink-0">
                          {staff.fullName ? staff.fullName.slice(0, 2).toUpperCase() : 'ST'}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-black text-foreground truncate">
                              {staff.fullName || 'Athlon Staff'}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border uppercase shrink-0 ${roleObj.badgeClass}`}>
                              {roleObj.label}
                            </span>
                            {staff.centreName && (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-surface border border-border/80 text-foreground/80 shrink-0 flex items-center gap-0.5">
                                <MapPin className="w-2.5 h-2.5 text-primary" />
                                <span>{staff.centreName}</span>
                              </span>
                            )}
                            {staff.userUuid && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-[9px] font-bold">
                                ✓ Verified
                              </span>
                            )}
                          </div>

                          {/* Contact and Department Subtitle */}
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground flex-wrap">
                            <span className="font-semibold text-foreground/80 flex items-center gap-1">
                              <Briefcase className="w-3 h-3 text-primary shrink-0" />
                              <span>{roleObj.label}</span>
                            </span>
                            {staff.phone && (
                              <>
                                <span className="opacity-40">•</span>
                                <span className="font-mono text-foreground/70">{staff.phone}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expand Toggle */}
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : staff.staffUuid)}
                        className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-surface transition shrink-0 cursor-pointer"
                        title="Toggle details"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* ── Direct Communication Row ── */}
                    <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border/60">
                      <div className="flex items-center gap-1.5">
                        {staff.phone && (
                          <a
                            href={`tel:${staff.phone}`}
                            className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition active:scale-95"
                            title="Call Staff"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {cleanPhone && (
                          <a
                            href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${encodeURIComponent(
                              `Hello ${staff.fullName}, regarding academy operations at ${orgName}.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition active:scale-95"
                            title="WhatsApp Chat"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {staff.email && (
                          <a
                            href={`mailto:${staff.email}?subject=${encodeURIComponent(
                              `Academy Operations - ${orgName}`
                            )}`}
                            className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 transition active:scale-95"
                            title="Email Staff"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      {/* Right: Quick Remove Action */}
                      <div className="flex items-center gap-1.5">
                        {canManage && (
                          <button
                            onClick={() => handleRemoveStaff(staff)}
                            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-600 dark:text-rose-400 transition active:scale-95 cursor-pointer"
                            title="Remove Staff Member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ── Expanded Detail View ── */}
                  {isExpanded && (
                    <div className="border-t space-y-2 p-3 bg-black/20" style={{ borderColor: 'var(--athlon-border)' }}>
                      <div className="space-y-1 text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/40">Email Address</span>
                          <span className="text-foreground truncate max-w-[200px]">{staff.email || 'Not provided'}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/40">Staff ID</span>
                          <span className="font-mono text-foreground/70">{staff.staffId || '#'}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/40">Campus / Centre</span>
                          <span className="text-foreground">{staff.centreName || 'All Campuses'}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/40">Status</span>
                          <span className="text-emerald-400 font-bold">{staff.status || 'Active'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── FLOATING ACTION BUTTON (MATCHING CAMPUSES & COACHES) ── */}
      {canManage && (
        <Athlon3DFAB
          onClick={openAddStaffModal}
          label="Add Staff"
          title="Add Staff Member"
          ariaLabel="Add Staff Member"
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
                <h1 className="text-2xl font-bold text-foreground tracking-tight">Staff</h1>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted">
                  {staffList.length} {staffList.length === 1 ? 'Member' : 'Members'}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                Manage operations managers, front desk executives, and administrative staff for {orgName}.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={`/org/${orgUuid}/centres`}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground transition-colors"
              >
                <Building2 className="w-4 h-4 text-primary" />
                <span>Campuses ({centres.length})</span>
              </Link>
              {canManage && (
                <button
                  type="button"
                  onClick={openAddStaffModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Staff</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Total Staff</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{staffList.length}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Management</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">
                  {staffList.filter((s) => (s.role || '').toUpperCase().includes('MANAGER') || (s.role || '').toUpperCase().includes('ADMIN')).length}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Campuses</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{centres.length}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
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
              All Departments ({staffList.length})
            </button>
            {STAFF_ROLES.map((r) => (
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

          <div className="relative w-64 lg:w-72 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search staff by name or phone..."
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

        {/* Desktop 3-Column Staff Grid */}
        {loading ? (
          <div className="py-20 text-center space-y-2 rounded-2xl bg-card border border-border/80">
            <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
            <p className="text-xs text-text-muted font-medium">Loading staff roster...</p>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="py-16 px-8 text-center rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
              <Briefcase className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                {searchTerm ? 'No matching staff' : 'No staff members yet'}
              </h3>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                {searchTerm
                  ? 'Try clearing your search query or switching the department filter.'
                  : 'Register campus managers, receptionists, supervisors, and administrative staff.'}
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={openAddStaffModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Staff Member</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredStaff.map((staff) => {
              const cleanPhone = (staff.phone || '').replace(/[^0-9]/g, '');
              const roleObj =
                STAFF_ROLES.find((r) => r.value === (staff.role || '').toUpperCase()) || {
                  value: staff.role || 'STAFF',
                  label: staff.role || 'Staff Member',
                  badgeClass: 'bg-primary/10 text-primary border-primary/20',
                };

              return (
                <div
                  key={staff.staffUuid || staff.phone}
                  className="p-5 rounded-2xl bg-card border border-border/80 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {staff.fullName ? staff.fullName.slice(0, 2).toUpperCase() : 'ST'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-foreground truncate">{staff.fullName || 'Athlon Staff'}</h3>
                          <p className="text-xs text-text-muted font-mono truncate">{staff.phone || 'Verified Staff'}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${roleObj.badgeClass}`}>
                        {roleObj.label}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface/60 border border-border/70 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-text-muted">Campus</span>
                        <span className="font-medium text-foreground truncate">{staff.centreName || 'All Campuses'}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-text-muted">Status</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{staff.status || 'Active'}</span>
                      </div>
                      {staff.email && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text-muted">Email</span>
                          <span className="font-medium text-foreground truncate max-w-[180px]">{staff.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {staff.phone && (
                        <a
                          href={`tel:${staff.phone}`}
                          className="p-2 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-foreground/75 hover:text-primary transition-colors"
                          title="Call Staff"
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
                      {staff.email && (
                        <a
                          href={`mailto:${staff.email}`}
                          className="p-2 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-foreground/75 hover:text-primary transition-colors"
                          title="Email"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStaff(staff)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                        title="Remove Staff"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>

      {/* ══════════════════════════════════════════════════════════════════
          TOP-PLACED DIALOG MODAL: ADD STAFF VIA PHONE VERIFICATION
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
                    Add Staff Member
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
            <form onSubmit={handleAddStaff} className="p-4 space-y-3.5">
              {/* Phone Lookup Input with Live Validation */}
              <div>
                <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                  Staff Phone Number <span className="text-primary">*</span>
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
                  Verifies registered Athlon account for operations/facility staff.
                </p>
              </div>

              {/* Verified User Preview Card */}
              {verifiedUser && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-3 animate-in fade-in">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 font-black text-xs flex items-center justify-center shrink-0 border border-emerald-500/30">
                    {(verifiedUser.firstName || verifiedUser.name || 'S').slice(0, 2).toUpperCase()}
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

              {/* Role / Designation Selector */}
              <div>
                <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                  Designation / Role *
                </label>
                <div className="relative">
                  <select
                    value={addRole}
                    onChange={(e) => setAddRole(e.target.value)}
                    className="w-full px-3 py-2 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 transition appearance-none cursor-pointer"
                  >
                    {STAFF_ROLES.map((r) => (
                      <option key={r.value} value={r.value} className="bg-[#18181b] text-white font-medium">
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                </div>
              </div>

              {/* Assigned Campus Dropdown if available */}
              {centres.length > 0 && (
                <div>
                  <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                    Assigned Campus / Venue
                  </label>
                  <div className="relative">
                    <select
                      value={addCentreUuid}
                      onChange={(e) => setAddCentreUuid(e.target.value)}
                      className="w-full px-3 py-2 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 transition appearance-none cursor-pointer"
                    >
                      {centres.map((c) => (
                        <option key={c.centreUuid} value={c.centreUuid} className="bg-[#18181b] text-white font-medium">
                          {c.name} {c.city ? `(${c.city})` : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                  </div>
                </div>
              )}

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
                      <span>Confirm &amp; Add Staff</span>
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
