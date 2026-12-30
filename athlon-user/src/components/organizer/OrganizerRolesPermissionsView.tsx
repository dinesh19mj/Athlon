'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  X,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Trash2,
  RefreshCw,
  Edit3,
  Check,
  ShieldCheck,
  Award,
  Trophy,
  SlidersHorizontal,
  Lock,
  Eye,
  EyeOff,
  UserCheck,
  Layers,
  Info
} from 'lucide-react';
import {
  OrganizerOfficial,
  OrganizerRolePermission,
  OrganizerAccessLevel,
  ORGANIZER_ROLES_CONFIG,
  ORGANIZER_MODULES_CONFIG,
  OrganizerOfficialService,
  OrganizerPermissionService,
  AddOrganizerOfficialPayload,
  UpdateOrganizerOfficialPayload,
  SaveOrganizerPermissionsPayload
} from '@/lib/api/organizerPermissions';
import { UserResponse } from '@/lib/api/user';
import { useOrgRole } from '@/hooks/use-org-role';
import { useOrganizerEntitlementsStore } from '@/store/useOrganizerEntitlementsStore';

interface OrganizerRolesPermissionsViewProps {
  orgUuid: string;
  orgName: string;
}

export default function OrganizerRolesPermissionsView({ orgUuid, orgName }: OrganizerRolesPermissionsViewProps) {
  const { role, isAdmin } = useOrgRole(orgUuid);
  const canManage = isAdmin || role === 'ADMIN' || role === 'OWNER';

  const {
    walletByOrg,
    loadEntitlements,
    hasFeature,
    getLimit,
    openFeaturePaywall,
    openQuotaPaywall,
  } = useOrganizerEntitlementsStore();
  const organizerWallet = walletByOrg[orgUuid];
  const maxOfficialsLimit = getLimit(orgUuid, 'MAX_OFFICIALS', 2);
  const hasAdvancedPermissions = hasFeature(orgUuid, 'ADVANCED_PERMISSIONS');

  // Navigation Sub-tab
  const [activeTab, setActiveTab] = useState<'OFFICIALS' | 'PERMISSIONS'>('OFFICIALS');

  // Officials State
  const [officials, setOfficials] = useState<OrganizerOfficial[]>([]);
  const [loadingOfficials, setLoadingOfficials] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('ALL');

  // Add Official Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [verifiedUser, setVerifiedUser] = useState<UserResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [formRole, setFormRole] = useState<string>('TOURNAMENT_DIRECTOR');
  const [formDesignation, setFormDesignation] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Edit Official Modal State
  const [editingOfficial, setEditingOfficial] = useState<OrganizerOfficial | null>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Permissions Matrix State
  const [permissionsMatrix, setPermissionsMatrix] = useState<Record<string, Record<string, OrganizerAccessLevel>>>({});
  const [selectedMatrixRole, setSelectedMatrixRole] = useState<string>('TOURNAMENT_DIRECTOR');
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [resettingPermissions, setResettingPermissions] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Initial Data Fetch
  useEffect(() => {
    if (orgUuid) {
      loadEntitlements(orgUuid);
      loadOfficials();
      loadPermissions();
    }
  }, [orgUuid, loadEntitlements]);

  const loadOfficials = async () => {
    try {
      setLoadingOfficials(true);
      const res = await OrganizerOfficialService.getOfficials(orgUuid);
      const list = Array.isArray(res) ? res : (res as any)?.data || [];
      setOfficials(list);
    } catch (err) {
      console.error('Failed to load officials:', err);
    } finally {
      setLoadingOfficials(false);
      setRefreshing(false);
    }
  };

  const loadPermissions = async () => {
    try {
      setLoadingPermissions(true);
      const res = await OrganizerPermissionService.getOrgPermissions(orgUuid);
      const rawList: OrganizerRolePermission[] = Array.isArray(res) ? res : (res as any)?.data || [];

      const matrix: Record<string, Record<string, OrganizerAccessLevel>> = {};
      ORGANIZER_ROLES_CONFIG.forEach((r) => {
        matrix[r.id] = {};
        ORGANIZER_MODULES_CONFIG.forEach((m) => {
          matrix[r.id][m.id] = r.id === 'ADMIN' ? 'MANAGE' : 'VIEW';
        });
      });

      rawList.forEach((item) => {
        if (item.role && item.moduleId) {
          if (!matrix[item.role]) matrix[item.role] = {};
          matrix[item.role][item.moduleId] = item.accessLevel || 'VIEW';
        }
      });

      setPermissionsMatrix(matrix);
    } catch (err) {
      console.error('Failed to load permissions:', err);
    } finally {
      setLoadingPermissions(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    if (activeTab === 'OFFICIALS') loadOfficials();
    else loadPermissions();
  };

  // Phone Lookup
  const handleVerifyPhone = async (phoneVal: string) => {
    const clean = phoneVal.replace(/[^0-9]/g, '');
    if (clean.length < 10) {
      setVerifiedUser(null);
      setVerifyError(null);
      return;
    }

    try {
      setVerifyingPhone(true);
      setVerifyError(null);
      const res = await OrganizerOfficialService.lookupUserByPhone(clean);
      const userData = (res as any)?.data || res;
      if (userData && (userData.uuid || userData.userId)) {
        setVerifiedUser(userData);
      } else {
        setVerifiedUser(null);
        setVerifyError('No registered Athlon user found with this phone number.');
      }
    } catch (err: any) {
      setVerifiedUser(null);
      setVerifyError('No active Athlon user found with phone: ' + phoneVal + '. Please ask them to create an account first.');
    } finally {
      setVerifyingPhone(false);
    }
  };

  const handleOpenAddModal = () => {
    if (officials.length >= maxOfficialsLimit) {
      openQuotaPaywall(orgUuid, 'MAX_OFFICIALS', officials.length, 'Max Tournament Officials & Referees');
      return;
    }
    setPhoneInput('');
    setVerifiedUser(null);
    setVerifyError(null);
    setFormRole('TOURNAMENT_DIRECTOR');
    setFormDesignation('');
    setFormNotes('');
    setIsAddModalOpen(true);
  };

  const handleAddOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (officials.length >= maxOfficialsLimit) {
      setIsAddModalOpen(false);
      openQuotaPaywall(orgUuid, 'MAX_OFFICIALS', officials.length, 'Max Tournament Officials & Referees');
      return;
    }
    if (!phoneInput || phoneInput.trim().length < 10) {
      showToast('Please enter a valid 10-digit phone number', 'error');
      return;
    }

    try {
      setSubmittingAdd(true);
      const payload: AddOrganizerOfficialPayload = {
        organizationUuid: orgUuid,
        phone: phoneInput.trim(),
        role: formRole,
        designation: formDesignation.trim() || undefined,
        notes: formNotes.trim() || undefined,
      };

      await OrganizerOfficialService.addOfficialByPhone(payload);
      showToast('Official appointed successfully!');
      setIsAddModalOpen(false);
      loadOfficials();
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to appoint official.';
      showToast(errorMsg, 'error');
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleUpdateOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOfficial) return;

    try {
      setSubmittingEdit(true);
      const payload: UpdateOrganizerOfficialPayload = {
        officialUuid: editingOfficial.officialUuid,
        role: formRole,
        designation: formDesignation.trim() || undefined,
        notes: formNotes.trim() || undefined,
      };

      await OrganizerOfficialService.updateOfficial(payload);
      showToast('Official details updated successfully!');
      setEditingOfficial(null);
      loadOfficials();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update official.', 'error');
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleRevokeOfficial = async (officialUuid: string, name: string) => {
    if (!confirm(`Are you sure you want to revoke official workspace access for ${name}?`)) return;

    try {
      await OrganizerOfficialService.deleteOfficial(officialUuid);
      showToast('Official access revoked successfully.');
      setOfficials((prev) => prev.filter((o) => o.officialUuid !== officialUuid));
    } catch (err: any) {
      showToast('Failed to revoke access.', 'error');
    }
  };

  // Matrix changes
  const handleToggleMatrixAccess = (moduleId: string, level: OrganizerAccessLevel) => {
    if (!hasAdvancedPermissions) {
      openFeaturePaywall(orgUuid, 'ADVANCED_PERMISSIONS', 'Custom RBAC Role Permissions Matrix');
      return;
    }
    setPermissionsMatrix((prev) => ({
      ...prev,
      [selectedMatrixRole]: {
        ...(prev[selectedMatrixRole] || {}),
        [moduleId]: level,
      },
    }));
  };

  const handleSavePermissions = async () => {
    if (!hasAdvancedPermissions) {
      openFeaturePaywall(orgUuid, 'ADVANCED_PERMISSIONS', 'Custom RBAC Role Permissions Matrix');
      return;
    }
    try {
      setSavingPermissions(true);
      const items: { role: string; moduleId: string; accessLevel: OrganizerAccessLevel }[] = [];

      Object.entries(permissionsMatrix).forEach(([r, modules]) => {
        Object.entries(modules).forEach(([m, level]) => {
          items.push({ role: r, moduleId: m, accessLevel: level });
        });
      });

      const payload: SaveOrganizerPermissionsPayload = { permissions: items };
      await OrganizerPermissionService.savePermissions(orgUuid, payload);
      showToast('Permissions matrix saved successfully!');
    } catch (err) {
      showToast('Failed to save permissions matrix.', 'error');
    } finally {
      setSavingPermissions(false);
    }
  };

  const handleResetPermissions = async () => {
    if (!confirm('Reset all organizer role permissions to standard system default templates?')) return;
    try {
      setResettingPermissions(true);
      await OrganizerPermissionService.resetPermissions(orgUuid);
      showToast('Permissions reset to system defaults.');
      loadPermissions();
    } catch (err) {
      showToast('Failed to reset permissions.', 'error');
    } finally {
      setResettingPermissions(false);
    }
  };

  const filteredOfficials = useMemo(() => {
    return officials.filter((o) => {
      const matchSearch =
        (o.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.phone || '').includes(searchTerm) ||
        (o.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.designation || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchRole = selectedRoleFilter === 'ALL' || o.role === selectedRoleFilter;
      return matchSearch && matchRole;
    });
  }, [officials, searchTerm, selectedRoleFilter]);

  return (
    <div className="md:min-h-[calc(100vh-80px)] md:bg-background md:pb-32">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-50 flex items-center gap-2.5 px-5 py-3 rounded-full shadow-2xl backdrop-blur-md animate-in slide-in-from-top-4 duration-300 border ${toastType === 'success'
            ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-950/95 border-rose-500/40 text-rose-300'
            }`}
        >
          {toastType === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 📱 1. MOBILE VIEW: COMPACT ROLES & OFFICIALS (MATCHES VENUE PERMISSIONS)  */}
      {/* ========================================================================= */}
      <div className="block md:hidden space-y-3.5 animate-in fade-in duration-300">
        {/* Compact Segmented Bar + Add Official */}
        <div className="flex items-center gap-2">
          <div className="flex-1 p-1 rounded-xl bg-card border border-border/80 grid grid-cols-2 gap-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('OFFICIALS')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'OFFICIALS'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-text-muted'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Officials ({officials.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PERMISSIONS')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'PERMISSIONS'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-text-muted'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Roles</span>
            </button>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-3 py-2.5 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1 shadow-xs shrink-0 active:scale-95 transition-transform"
              aria-label="Appoint Official"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          )}
        </div>

        {/* MOBILE TAB 1: OFFICIALS */}
        {activeTab === 'OFFICIALS' && (
          <div className="space-y-3">
            {/* Compact Search Row */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search officials..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-2 rounded-xl bg-card border border-border/80 text-xs font-medium text-foreground outline-none focus:border-primary"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="w-9 h-9 rounded-xl bg-card border border-border/80 flex items-center justify-center text-text-muted shrink-0"
                aria-label="Refresh officials"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-primary' : ''}`} />
              </button>
            </div>

            {loadingOfficials ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 rounded-2xl bg-card border border-border/80 animate-pulse" />
                ))}
              </div>
            ) : filteredOfficials.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-2xl bg-card border border-border/80 space-y-2.5">
                <Users className="w-8 h-8 text-text-muted/50 mx-auto" />
                <p className="text-xs font-bold text-foreground">No officials appointed yet</p>
                {canManage && (
                  <button
                    type="button"
                    onClick={handleOpenAddModal}
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-xs"
                  >
                    + Appoint Official
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredOfficials.map((official) => {
                  const roleCfg =
                    ORGANIZER_ROLES_CONFIG.find((r) => r.id === official.role?.toUpperCase()) ||
                    ORGANIZER_ROLES_CONFIG[1];
                  return (
                    <div
                      key={official.officialUuid}
                      className="p-3.5 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-foreground truncate">
                            {official.fullName || 'Official'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[9.5px] font-bold bg-primary/10 text-primary shrink-0">
                            {roleCfg.label.split('/')[0].trim()}
                          </span>
                        </div>
                        <div className="text-[11px] text-text-muted truncate">
                          {official.phone || official.email || official.designation || 'Active'}
                        </div>
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOfficial(official);
                              setFormRole(official.role);
                              setFormDesignation(official.designation || '');
                              setFormNotes(official.notes || '');
                            }}
                            className="p-2 rounded-xl bg-surface border border-border/70 text-foreground"
                            aria-label="Edit official"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokeOfficial(official.officialUuid, official.fullName)}
                            className="p-2 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20"
                            aria-label="Revoke official"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MOBILE TAB 2: ROLES & ACCESS */}
        {activeTab === 'PERMISSIONS' && (() => {
          const currentRoleObj =
            ORGANIZER_ROLES_CONFIG.find((r) => r.id === selectedMatrixRole) ||
            ORGANIZER_ROLES_CONFIG[1];
          const isAdminRole = selectedMatrixRole === 'ADMIN';

          return (
            <div className="space-y-3">
              {/* Horizontal Role Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
                {ORGANIZER_ROLES_CONFIG.map((r) => {
                  const isSelected = selectedMatrixRole === r.id;
                  const shortLabel = r.label.split('/')[0].trim();
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedMatrixRole(r.id)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                        isSelected
                          ? 'bg-primary/12 border-primary text-primary ring-1 ring-primary/25'
                          : 'bg-card border-border/80 text-text-muted'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Compact Module Access Card */}
              <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
                {/* Single Concise Header Bar */}
                <div className="px-3.5 py-2.5 border-b border-border/70 bg-surface/40 flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-foreground truncate">
                    {currentRoleObj.label.split('/')[0].trim()}
                  </span>
                  {canManage && !isAdminRole && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          ORGANIZER_MODULES_CONFIG.forEach((m) =>
                            handleToggleMatrixAccess(m.id, 'MANAGE')
                          );
                        }}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-primary/10 text-primary"
                      >
                        All Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ORGANIZER_MODULES_CONFIG.forEach((m) =>
                            handleToggleMatrixAccess(m.id, 'VIEW')
                          );
                        }}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-text-muted"
                      >
                        All View
                      </button>
                    </div>
                  )}
                  {isAdminRole && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-primary/10 text-primary shrink-0">
                      Full Access
                    </span>
                  )}
                </div>

                {/* Single-Line Module Permission Rows */}
                <div className="divide-y divide-border/60">
                  {ORGANIZER_MODULES_CONFIG.map((mod) => {
                    const currentLevel: OrganizerAccessLevel =
                      permissionsMatrix[selectedMatrixRole]?.[mod.id] || 'VIEW';

                    return (
                      <div
                        key={mod.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11.5px] font-bold text-foreground truncate min-w-0">
                          {mod.label}
                        </span>

                        <div className="inline-flex items-center p-0.5 rounded-lg bg-surface/90 border border-border/70 shrink-0">
                          {(
                            [
                              { id: 'MANAGE', label: 'Manage' },
                              { id: 'VIEW', label: 'View' },
                              { id: 'NONE', label: 'None' },
                            ] as const
                          ).map((lvl) => {
                            const active = currentLevel === lvl.id;
                            return (
                              <button
                                key={lvl.id}
                                type="button"
                                disabled={!canManage || isAdminRole}
                                onClick={() => handleToggleMatrixAccess(mod.id, lvl.id)}
                                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                                  active
                                    ? lvl.id === 'MANAGE'
                                      ? 'bg-primary text-white shadow-xs'
                                      : lvl.id === 'VIEW'
                                        ? 'bg-sky-500 text-white shadow-xs'
                                        : 'bg-rose-500 text-white shadow-xs'
                                    : 'text-text-muted'
                                }`}
                              >
                                {lvl.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Compact Footer Actions */}
                {canManage && (
                  <div className="px-3.5 py-3 border-t border-border/70 bg-surface/40 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetPermissions}
                      disabled={resettingPermissions}
                      className="px-3 py-2 rounded-xl border border-border/80 bg-card text-xs font-bold text-rose-500 shrink-0"
                    >
                      {resettingPermissions ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        'Reset'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleSavePermissions}
                      disabled={savingPermissions}
                      className="flex-1 py-2 rounded-xl bg-primary text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      {savingPermissions ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Save Permissions</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
      {/* ========================================================================= */}
      {/* 🖥️ 2. DESKTOP VIEW ONLY (REDESIGNED)                                      */}
      {/* ========================================================================= */}
      <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-300">
        {/* Streamlined Header & 4 KPI Pods */}
        <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">
                  Roles &amp; Permissions
                </h1>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted">
                  {officials.length} {officials.length === 1 ? 'Official' : 'Officials'}
                </span>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                Appoint tournament directors, chief umpires, desk scorers, and configure module access across {orgName}.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2.5 shrink-0">
              {canManage && activeTab === 'OFFICIALS' && (
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Appoint Official</span>
                </button>
              )}

              {canManage && activeTab === 'PERMISSIONS' && (
                <>
                  <button
                    type="button"
                    onClick={handleResetPermissions}
                    disabled={resettingPermissions}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-semibold text-foreground hover:border-primary/40 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {resettingPermissions ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reset Defaults'}
                  </button>

                  <button
                    type="button"
                    onClick={handleSavePermissions}
                    disabled={savingPermissions}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {savingPermissions ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Save Permissions</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 4 Metric Pods */}
          <div className="grid grid-cols-4 gap-3.5 pt-4 border-t border-border/70">
            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <span className="text-[11px] font-semibold text-text-muted block truncate">
                  Appointed Roster
                </span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums">
                  {officials.length}
                </div>
                <span className="text-[11px] text-text-muted block truncate">
                  Verified officials
                </span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <span className="text-[11px] font-semibold text-text-muted block truncate">
                  Event Directors
                </span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums">
                  {officials.filter((o) => o.role === 'TOURNAMENT_DIRECTOR' || o.role === 'ADMIN').length}
                </div>
                <span className="text-[11px] text-text-muted block truncate">
                  Directors &amp; admins
                </span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <span className="text-[11px] font-semibold text-text-muted block truncate">
                  Umpires &amp; Scorers
                </span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums">
                  {officials.filter((o) => o.role === 'CHIEF_UMPIRE' || o.role === 'DESK_OFFICIAL').length}
                </div>
                <span className="text-[11px] text-text-muted block truncate">
                  Court operations
                </span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <span className="text-[11px] font-semibold text-text-muted block truncate">
                  Governance Health
                </span>
                <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  100%
                </div>
                <span className="text-[11px] text-text-muted block truncate">
                  9 modules secured
                </span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* View Switcher Bar */}
        <div className="inline-flex items-center gap-1 p-1.5 rounded-2xl bg-card border border-border/80 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('OFFICIALS')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer ${
              activeTab === 'OFFICIALS'
                ? 'bg-primary/12 text-primary font-semibold'
                : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Appointed Officials ({officials.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PERMISSIONS')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer ${
              activeTab === 'PERMISSIONS'
                ? 'bg-primary/12 text-primary font-semibold'
                : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Permissions Matrix</span>
          </button>
        </div>

        {/* ===================================================================== */}
        {/* TAB 1 DESKTOP: OFFICIALS DIRECTORY                                    */}
        {/* ===================================================================== */}
        {activeTab === 'OFFICIALS' && (
          <div className="space-y-5">
            {/* Filter & Search Bar */}
            <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
              {/* Role Filter Chips */}
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setSelectedRoleFilter('ALL')}
                  className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    selectedRoleFilter === 'ALL'
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
                  }`}
                >
                  All Roles ({officials.length})
                </button>
                {ORGANIZER_ROLES_CONFIG.map((r) => {
                  const isSelected = selectedRoleFilter === r.id;
                  const count = officials.filter((o) => o.role === r.id).length;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRoleFilter(isSelected ? 'ALL' : r.id)}
                      className={`px-3 py-2 rounded-xl text-xs whitespace-nowrap transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                        isSelected
                          ? 'bg-primary/12 text-primary font-semibold'
                          : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
                      }`}
                    >
                      <span>{r.label}</span>
                      {count > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-surface text-text-muted tabular-nums font-semibold">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Search Box */}
              <div className="relative w-64 lg:w-72 shrink-0">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search name, phone, or role..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-surface border border-border/80 text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Desktop Officials Table */}
            <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
              {loadingOfficials ? (
                <div className="p-16 text-center text-text-muted font-medium text-xs space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                  <p>Loading appointed officials...</p>
                </div>
              ) : filteredOfficials.length === 0 ? (
                <div className="py-16 px-8 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1">
                    <h3 className="text-base font-bold text-foreground">No officials match your filters</h3>
                    <p className="text-xs text-text-muted">
                      {searchTerm || selectedRoleFilter !== 'ALL'
                        ? 'Try clearing search terms or selecting a different role filter.'
                        : 'No tournament officials have been appointed to this workspace yet.'}
                    </p>
                  </div>
                  {canManage && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleOpenAddModal}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground shadow-xs hover:opacity-90 active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Appoint First Official</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr
                        className="border-b text-[10px] font-black uppercase tracking-wider text-foreground/40"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <th className="py-3.5 px-6">Official &amp; Identity</th>
                        <th className="py-3.5 px-6">Assigned Role</th>
                        <th className="py-3.5 px-6">Direct Contact</th>
                        <th className="py-3.5 px-6">Administrative Memo</th>
                        <th className="py-3.5 px-6">Status</th>
                        <th className="py-3.5 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {filteredOfficials.map((official) => {
                        const roleConfig = ORGANIZER_ROLES_CONFIG.find((r) => r.id === official.role) || {
                          id: official.role,
                          label: official.role,
                          icon: '👤',
                          badgeClass: 'bg-foreground/10 text-foreground border-foreground/20',
                          description: '',
                        };

                        return (
                          <tr
                            key={official.officialUuid}
                            className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors group"
                          >
                            {/* Official & Identity */}
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3.5">
                                {official.photo ? (
                                  <img
                                    src={official.photo}
                                    alt={official.fullName}
                                    className="w-11 h-11 rounded-2xl object-cover border border-foreground/10 shrink-0 group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <div
                                    className="w-11 h-11 rounded-2xl border flex items-center justify-center text-sm font-black text-primary shrink-0 shadow-inner group-hover:scale-105 transition-transform"
                                    style={{
                                      backgroundColor: 'var(--athlon-primary-soft)',
                                      borderColor: 'var(--athlon-primary)',
                                    }}
                                  >
                                    {official.fullName?.charAt(0) || 'O'}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                                      {official.fullName}
                                    </p>
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Verified User" />
                                  </div>
                                  <p className="text-xs font-medium text-foreground/50 mt-0.5 truncate">
                                    {official.designation || 'Tournament Official'}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Assigned Role */}
                            <td className="py-4 px-6">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border shadow-2xs ${roleConfig.badgeClass}`}
                              >
                                <span>{roleConfig.icon}</span>
                                <span>{roleConfig.label}</span>
                              </span>
                            </td>

                            {/* Direct Contact */}
                            <td className="py-4 px-6">
                              <div className="space-y-1">
                                {official.phone && (
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-mono font-bold text-foreground">
                                      {official.phone}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <a
                                        href={`tel:${official.phone}`}
                                        className="p-1 rounded-lg text-foreground/40 hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/10 transition-colors"
                                        title="Call"
                                      >
                                        <Phone className="w-3.5 h-3.5" />
                                      </a>
                                      <a
                                        href={`https://wa.me/91${official.phone.replace(/[^0-9]/g, '')}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-1 rounded-lg text-emerald-500 hover:bg-emerald-500/10 transition-colors"
                                        title="WhatsApp"
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                )}
                                {official.email && (
                                  <p className="text-[11px] text-foreground/40 truncate max-w-xs">
                                    {official.email}
                                  </p>
                                )}
                              </div>
                            </td>

                            {/* Administrative Memo */}
                            <td className="py-4 px-6">
                              {official.notes ? (
                                <p className="text-xs text-foreground/60 italic max-w-xs truncate" title={official.notes}>
                                  &quot;{official.notes}&quot;
                                </p>
                              ) : (
                                <span className="text-xs text-foreground/30 italic">—</span>
                              )}
                            </td>

                            {/* Status */}
                            <td className="py-4 px-6">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Active Staff
                              </span>
                            </td>

                            {/* Actions */}
                            <td className="py-4 px-6 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {canManage && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setEditingOfficial(official);
                                        setFormRole(official.role);
                                        setFormDesignation(official.designation || '');
                                        setFormNotes(official.notes || '');
                                      }}
                                      className="p-2 rounded-xl text-foreground/50 hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/10 transition-colors"
                                      title="Edit Role & Details"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleRevokeOfficial(official.officialUuid, official.fullName)}
                                      className="p-2 rounded-xl text-foreground/30 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                                      title="Revoke Official Access"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 2 DESKTOP: PERMISSIONS MATRIX                                     */}
        {/* ===================================================================== */}
        {activeTab === 'PERMISSIONS' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Role Capsule Selector Grid */}
            <div
              className="p-5 rounded-3xl border shadow-sm space-y-4"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
                    Select Role to Configure
                  </h3>
                  <p className="text-xs text-foreground/50 mt-0.5">
                    Click any role below to view and modify its operational clearance levels.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-foreground/50">
                    Active: <span className="text-primary font-black">{ORGANIZER_ROLES_CONFIG.find((r) => r.id === selectedMatrixRole)?.label}</span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {ORGANIZER_ROLES_CONFIG.map((r) => {
                  const isSelected = selectedMatrixRole === r.id;
                  const roleMatrix = permissionsMatrix[r.id] || {};
                  const mCount = Object.values(roleMatrix).filter((v) => v === 'MANAGE').length;

                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedMatrixRole(r.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden group shadow-xs ${
                        isSelected
                          ? 'border-primary ring-2 ring-primary/20 scale-[1.02]'
                          : 'border-border/70 hover:border-foreground/30 hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                      }`}
                      style={{
                        backgroundColor: isSelected ? 'var(--athlon-surface)' : 'var(--athlon-card)',
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xl group-hover:scale-110 transition-transform">{r.icon}</span>
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md ${
                            isSelected
                              ? 'bg-primary text-black font-black'
                              : 'bg-foreground/5 text-foreground/50'
                          }`}
                        >
                          {mCount}M
                        </span>
                      </div>
                      <p className={`text-xs font-bold truncate ${isSelected ? 'text-primary font-black' : 'text-foreground'}`}>
                        {r.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Role Executive Dossier */}
            {(() => {
              const currentRoleObj = ORGANIZER_ROLES_CONFIG.find((r) => r.id === selectedMatrixRole);
              const roleMatrix = permissionsMatrix[selectedMatrixRole] || {};
              const manageCount = Object.values(roleMatrix).filter((v) => v === 'MANAGE').length;
              const viewCount = Object.values(roleMatrix).filter((v) => v === 'VIEW').length;
              const noneCount = Object.values(roleMatrix).filter((v) => v === 'NONE').length;

              return (
                <div
                  className="relative overflow-hidden p-6 rounded-3xl border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className="w-14 h-14 rounded-2xl border flex items-center justify-center text-3xl shrink-0 shadow-md"
                      style={{
                        backgroundColor: 'var(--athlon-primary-soft)',
                        borderColor: 'var(--athlon-primary)',
                      }}
                    >
                      {currentRoleObj?.icon || '🛡️'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-xl text-foreground tracking-tight leading-none">
                          {currentRoleObj?.label}
                        </h4>
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border"
                          style={{
                            backgroundColor: 'var(--athlon-primary-soft)',
                            borderColor: 'var(--athlon-primary)',
                            color: 'var(--athlon-primary)',
                          }}
                        >
                          Role Scope
                        </span>
                      </div>
                      <p className="text-foreground/70 text-xs font-medium mt-1 leading-snug max-w-2xl">
                        {currentRoleObj?.description}
                      </p>
                    </div>
                  </div>

                  {/* Clearance Count Badges */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-xs font-black shadow-xs">
                      <ShieldCheck className="w-4 h-4" />
                      <span>{manageCount} Manage</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/25 text-xs font-black shadow-xs">
                      <Eye className="w-4 h-4" />
                      <span>{viewCount} View Only</span>
                    </span>
                    {noneCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-xs font-black shadow-xs">
                        <EyeOff className="w-4 h-4" />
                        <span>{noneCount} Locked</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Permissions Matrix Desktop Table */}
            <div
              className="rounded-3xl border overflow-hidden shadow-xs"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[10px] font-black uppercase tracking-wider text-foreground/40"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <th className="py-4 px-6 w-1/3">Module &amp; Scope</th>
                    <th className="py-4 px-6 w-1/3">Description &amp; Operational Clearance</th>
                    <th className="py-4 px-6 text-right w-1/3">Access Level Assignment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {ORGANIZER_MODULES_CONFIG.map((module) => {
                    const currentLevel = permissionsMatrix[selectedMatrixRole]?.[module.id] || 'VIEW';
                    const isAdminRole = selectedMatrixRole === 'ADMIN';

                    return (
                      <tr key={module.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors">
                        {/* Module & Scope */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3.5">
                            <div
                              className="w-11 h-11 rounded-2xl border flex items-center justify-center text-xl shrink-0 shadow-xs"
                              style={{
                                backgroundColor: 'var(--athlon-primary-soft)',
                                borderColor: 'var(--athlon-primary)',
                              }}
                            >
                              {module.icon}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-sm text-foreground truncate">
                                {module.label}
                              </h4>
                              <span className="text-[10px] font-mono font-bold text-foreground/40 uppercase">
                                Module ID: #{module.id}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Description */}
                        <td className="py-4 px-6">
                          <p className="text-xs text-foreground/60 leading-relaxed">
                            {module.desc}
                          </p>
                        </td>

                        {/* Tri-State Control Buttons */}
                        <td className="py-4 px-6 text-right">
                          <div
                            className="inline-flex items-center p-1 rounded-2xl gap-1 shadow-inner border"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            <button
                              type="button"
                              disabled={!canManage || isAdminRole}
                              onClick={() => handleToggleMatrixAccess(module.id, 'MANAGE')}
                              className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer ${
                                currentLevel === 'MANAGE'
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  : 'text-text-muted hover:text-foreground'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Manage</span>
                            </button>

                            <button
                              type="button"
                              disabled={!canManage || isAdminRole}
                              onClick={() => handleToggleMatrixAccess(module.id, 'VIEW')}
                              className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer ${
                                currentLevel === 'VIEW'
                                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                                  : 'text-text-muted hover:text-foreground'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>

                            <button
                              type="button"
                              disabled={!canManage || isAdminRole}
                              onClick={() => handleToggleMatrixAccess(module.id, 'NONE')}
                              className={`py-1.5 px-3.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50 ${
                                currentLevel === 'NONE'
                                  ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/40 scale-[1.02]'
                                  : 'text-foreground/60 hover:text-foreground hover:bg-foreground/5'
                              }`}
                            >
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>NO ACCESS</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Bottom Sticky Action Bar */}
              {canManage && (
                <div
                  className="p-4 border-t flex items-center justify-between"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs text-foreground/50">
                    <Info className="w-4 h-4 text-primary" />
                    <span>Remember to click &quot;Save Clearance Matrix&quot; after making permission changes.</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleResetPermissions}
                      disabled={resettingPermissions}
                      className="px-4 py-2 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/10 transition-all active:scale-95 disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--athlon-card)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      {resettingPermissions ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reset Defaults'}
                    </button>
                    <button
                      onClick={handleSavePermissions}
                      disabled={savingPermissions}
                      className="px-6 py-2 rounded-xl text-xs font-black shadow-lg shadow-primary/25 active:scale-95 transition-all flex items-center gap-2 hover:brightness-110 disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--athlon-primary)',
                        color: '#000000',
                      }}
                    >
                      {savingPermissions ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>Save Clearance Matrix</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ➕ APPOINT OFFICIAL MODAL (MATCHES VENUE ADD STAFF MODAL)                  */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-card border border-border/80 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-border/70 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold tracking-tight text-foreground leading-tight">
                    Appoint Official
                  </h3>
                  <p className="text-[11px] text-text-muted truncate">
                    Verify Athlon account by mobile number
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface border border-border/70 flex items-center justify-center text-text-muted hover:text-foreground transition-colors shrink-0 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleAddOfficial} className="p-5 space-y-4 overflow-y-auto">
              {/* Phone Verification Field */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center flex-1 min-w-0 rounded-xl bg-surface/70 border border-border/80 focus-within:border-primary focus-within:bg-background overflow-hidden transition-colors">
                    <span className="px-2.5 py-2.5 bg-surface border-r border-border/70 text-xs font-extrabold text-foreground shrink-0">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit number"
                      value={phoneInput}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setPhoneInput(digits);
                        setVerifiedUser(null);
                        setVerifyError(null);
                      }}
                      className="min-w-0 flex-1 px-3 py-2.5 bg-transparent text-xs font-bold text-foreground tabular-nums outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVerifyPhone(phoneInput)}
                    disabled={verifyingPhone || phoneInput.trim().length < 10}
                    className="px-3.5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1.5 shrink-0 hover:brightness-105 disabled:opacity-45 transition-all cursor-pointer"
                  >
                    {verifyingPhone ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Verify</span>
                  </button>
                </div>

                {/* Verified User Preview */}
                {verifiedUser && (
                  <div className="p-2.5 rounded-2xl bg-primary/10 border border-primary/25 flex items-center gap-2.5">
                    {verifiedUser.photo ? (
                      <img
                        src={verifiedUser.photo}
                        alt={verifiedUser.firstName}
                        className="w-9 h-9 rounded-xl object-cover border border-primary/30 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-primary text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                        {verifiedUser.firstName?.charAt(0) || 'U'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-extrabold text-foreground truncate">
                          {`${verifiedUser.firstName || ''} ${verifiedUser.lastName || ''}`.trim() ||
                            verifiedUser.email}
                        </p>
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                      </div>
                      <p className="text-[10.5px] text-text-muted tabular-nums truncate">
                        {verifiedUser.phone || `+91 ${phoneInput}`} · Verified
                      </p>
                    </div>
                  </div>
                )}

                {verifyError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-2 text-[11.5px] font-medium text-rose-500">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{verifyError}</span>
                  </div>
                )}
              </div>

              {/* Role Chips */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">
                  Role <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ORGANIZER_ROLES_CONFIG.filter((r) => r.id !== 'ADMIN').map((r) => {
                    const active = formRole === r.id;
                    const shortLabel = r.label.split('/')[0].trim();
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setFormRole(r.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-primary/12 border-primary text-primary ring-1 ring-primary/25'
                            : 'bg-surface/60 border-border/80 text-text-muted hover:text-foreground'
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Details Group */}
              <div className="rounded-2xl bg-surface/50 border border-border/70 p-3.5 space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-text-muted">Designation (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Chief Referee, Desk Head"
                    value={formDesignation}
                    onChange={(e) => setFormDesignation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-card border border-border/80 text-xs font-semibold text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-text-muted">Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="Shift timings or remarks..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-card border border-border/80 text-xs font-medium text-foreground outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd || phoneInput.trim().length < 10}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-45 cursor-pointer"
                >
                  {submittingAdd ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  <span>Appoint Official</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ✏️ EDIT OFFICIAL MODAL                                                     */}
      {/* ========================================================================= */}
      {editingOfficial && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-surface border border-foreground/15 rounded-t-[32px] md:rounded-[28px] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-foreground/10">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center text-lg">
                  ✏️
                </div>
                <div>
                  <h3 className="font-black text-sm text-foreground">Edit Official Role</h3>
                  <p className="text-[11px] font-semibold text-foreground/50 font-mono">
                    {editingOfficial.fullName} ({editingOfficial.phone})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingOfficial(null)}
                className="p-1.5 rounded-full text-foreground/50 hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateOfficial} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-foreground/60">
                  Select Organizer Role
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {ORGANIZER_ROLES_CONFIG.map((r) => {
                    const isSelected = formRole === r.id;
                    return (
                      <button
                        type="button"
                        key={r.id}
                        onClick={() => setFormRole(r.id)}
                        className={`p-2.5 rounded-2xl text-left border transition-all flex items-start gap-2 ${isSelected
                          ? 'bg-primary/20 border-primary text-foreground font-black'
                          : 'bg-background border-foreground/10 text-foreground/70'
                          }`}
                      >
                        <span className="text-lg shrink-0 mt-0.5">{r.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold truncate">{r.label}</div>
                          <div className="text-[10px] text-foreground/50 line-clamp-1 mt-0.5">
                            {r.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-foreground/60">
                  Official Designation / Title
                </label>
                <input
                  type="text"
                  value={formDesignation}
                  onChange={(e) => setFormDesignation(e.target.value)}
                  className="w-full bg-background border border-foreground/10 rounded-2xl px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-foreground/60">
                  Administrative Notes
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full bg-background border border-foreground/10 rounded-2xl px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="w-full py-3 rounded-2xl bg-primary hover:bg-primary/90 text-black text-xs font-black tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-primary/25 active:scale-95 transition-all"
                >
                  {submittingEdit ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Update Official Role</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
