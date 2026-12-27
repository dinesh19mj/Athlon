'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Shield,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  UserCheck,
  UserX,
  X,
  Phone,
} from 'lucide-react';
import { AdminService, AdminUserItem, PageResponse } from '@/lib/api/admin';

function getUserDisplayName(user: AdminUserItem): string {
  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  if (fullName) return fullName;
  if (user.phone?.trim()) return user.phone.trim();
  if (user.email?.trim()) return user.email.split('@')[0];
  return 'User';
}

function getUserSecondaryLabel(user: AdminUserItem, displayName: string): string | null {
  const phone = user.phone?.trim();
  const email = user.email?.trim();
  if (phone && phone !== displayName) return phone;
  if (email && email !== displayName) return email;
  return null;
}

function getUserAvatarInitial(user: AdminUserItem): string {
  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  if (fullName) return fullName.charAt(0).toUpperCase();
  if (user.phone?.trim()) {
    const digits = user.phone.replace(/\D/g, '');
    return digits ? digits.slice(-2) : '#';
  }
  if (user.email?.trim()) return user.email.trim().charAt(0).toUpperCase();
  return 'U';
}

function formatCompactDate(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
}

export default function AdminUsersPage() {
  const [usersPage, setUsersPage] = useState<PageResponse<AdminUserItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [page, setPage] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

  // Status Modal State
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [statusAction, setStatusAction] = useState<'SUSPEND' | 'ACTIVATE' | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const statusParam =
        statusFilter === 'ACTIVE' ? 1 : statusFilter === 'SUSPENDED' ? 0 : undefined;
      const res = await AdminService.getUsers({
        search: submittedSearch.trim() || undefined,
        status: statusParam,
        page,
        size: 10,
      });
      if (res?.data) {
        setUsersPage(res.data);
      }
    } catch (err) {
      console.error('Failed to load users', err);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, submittedSearch]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await loadUsers();
    };
    void run();
    return () => {
      active = false;
    };
  }, [loadUsers, refreshTick]);

  const handleRefresh = () => setRefreshTick((t) => t + 1);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    setSubmittedSearch(search);
  };

  const handleClearSearch = () => {
    setSearch('');
    setPage(0);
    setSubmittedSearch('');
  };

  const handleConfirmStatusChange = async () => {
    if (!selectedUser || !statusAction) return;
    setSubmittingAction(true);
    setActionError(null);
    try {
      const targetStatus = statusAction === 'ACTIVATE' ? 'ACTIVE' : 'SUSPENDED';
      await AdminService.updateUserStatus(selectedUser.userUuid, targetStatus, actionReason);
      setSelectedUser(null);
      setStatusAction(null);
      setActionReason('');
      handleRefresh();
    } catch (err: unknown) {
      console.error('Status update failed', err);
      const apiErr = err as { message?: string };
      setActionError(apiErr?.message || 'Failed to update user status.');
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ─────────────────────────────────────────────────────────────
          MOBILE VIEW (max-width: md) — HIGH-DENSITY DIRECTORY
          ───────────────────────────────────────────────────────────── */}
      <div className="block md:hidden space-y-3 pb-10">
        {/* 1. Compact Header */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--athlon-primary-soft)',
                borderColor: 'var(--athlon-primary)',
                color: 'var(--athlon-primary)',
              }}
            >
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] font-black uppercase tracking-tight text-foreground truncate leading-none">
                  Users
                </h1>
                <span
                  className="text-[10px] font-black font-mono px-1.5 py-0.5 rounded-md border shrink-0 leading-none"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-primary)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  {usersPage?.totalElements ?? 0}
                </span>
              </div>
              <p className="text-[10.5px] text-text-muted truncate mt-0.5">
                Identity &amp; account governance
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="w-8 h-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-primary active:scale-95 transition-all shadow-xs shrink-0 disabled:opacity-50 cursor-pointer"
            title="Refresh Users"
            aria-label="Refresh Users"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* 2. Slim Search + Segmented Status Filter */}
        <div className="space-y-2">
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by phone or email..."
              className="w-full h-10 pl-9 pr-8 rounded-xl text-xs font-medium bg-card border border-border/80 text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary shadow-xs transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-text-muted hover:text-foreground cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-card border border-border/80 shadow-xs">
            {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((tab) => {
              const isActive = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab);
                    setPage(0);
                  }}
                  className={`py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all text-center cursor-pointer ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. High-Density Grouped User List */}
        <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-12 text-center space-y-2">
              <RefreshCw className="w-5 h-5 mx-auto animate-spin text-primary" />
              <p className="text-xs font-semibold text-text-muted">Loading users...</p>
            </div>
          ) : !usersPage?.content || usersPage.content.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Users className="w-6 h-6 mx-auto opacity-40 text-text-muted" />
              <p className="text-xs font-semibold text-text-muted">
                No users found matching query.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {usersPage.content.map((user) => {
                const isSuspended = user.isActive === 0;
                const isSuperAdminUser = (user.roles || []).includes('PLATFORM_SUPER_ADMIN');
                const displayName = getUserDisplayName(user);
                const secondaryLabel = getUserSecondaryLabel(user, displayName);
                const joinedDate = formatCompactDate(user.createdAt);

                return (
                  <div
                    key={user.userUuid}
                    className={`px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                      isSuspended ? 'bg-error/[0.03]' : ''
                    }`}
                  >
                    {/* Left: Avatar with live status indicator + Info */}
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="relative shrink-0">
                        <div
                          className="w-9 h-9 rounded-xl border flex items-center justify-center font-black text-xs uppercase"
                          style={
                            isSuperAdminUser
                              ? {
                                  backgroundColor: 'var(--athlon-primary-soft)',
                                  borderColor: 'var(--athlon-primary)',
                                  color: 'var(--athlon-primary)',
                                }
                              : {
                                  backgroundColor: 'var(--athlon-surface)',
                                  borderColor: 'var(--athlon-border)',
                                  color: 'var(--athlon-text)',
                                }
                          }
                        >
                          {getUserAvatarInitial(user)}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-card ${
                            isSuspended ? 'bg-error' : 'bg-primary'
                          }`}
                          title={isSuspended ? 'Suspended' : 'Active'}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-xs text-foreground truncate leading-tight">
                            {displayName}
                          </span>
                          {isSuperAdminUser && (
                            <span
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-black uppercase text-[8.5px] border shrink-0 leading-none"
                              style={{
                                backgroundColor: 'var(--athlon-primary-soft)',
                                borderColor: 'var(--athlon-primary)',
                                color: 'var(--athlon-primary)',
                              }}
                            >
                              <Shield className="w-2.5 h-2.5" /> Admin
                            </span>
                          )}
                          {isSuspended && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-error/12 text-error border border-error/25 text-[8.5px] font-black uppercase shrink-0 leading-none">
                              Suspended
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-0.5 text-[10.5px] text-text-muted">
                          {secondaryLabel && (
                            <span className="inline-flex items-center gap-1 font-mono font-medium truncate">
                              <Phone className="w-2.5 h-2.5 shrink-0 opacity-70" />
                              <span className="truncate">{secondaryLabel}</span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-text-secondary">
                            <Building2 className="w-2.5 h-2.5 opacity-70" />
                            {user.organizationCount}
                          </span>
                          {joinedDate && (
                            <span className="inline-flex items-center gap-0.5 shrink-0 opacity-80">
                              <Calendar className="w-2.5 h-2.5 opacity-70" />
                              {joinedDate}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Compact Action Pill */}
                    {isSuspended ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(user);
                          setStatusAction('ACTIVATE');
                        }}
                        className="shrink-0 h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'var(--athlon-primary)',
                          color: 'var(--athlon-primary)',
                        }}
                        title="Reactivate Account"
                      >
                        <UserCheck className="w-3 h-3" />
                        <span>Restore</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(user);
                          setStatusAction('SUSPEND');
                        }}
                        className="shrink-0 h-8 px-2.5 rounded-xl bg-surface hover:bg-error/10 border border-border/80 hover:border-error/35 text-text-muted hover:text-error text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                        title="Suspend Account"
                      >
                        <UserX className="w-3 h-3" />
                        <span>Suspend</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. Compact Pagination */}
        {usersPage && usersPage.totalPages > 1 && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-card border border-border/80 text-[11px] text-text-muted shadow-xs">
            <span>
              Page <strong className="text-foreground">{usersPage.number + 1}</strong> of{' '}
              <strong className="text-foreground">{usersPage.totalPages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={usersPage.number === 0}
                className="w-7 h-7 rounded-lg bg-surface border border-border/80 text-foreground flex items-center justify-center transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                aria-label="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(usersPage.totalPages - 1, p + 1))}
                disabled={usersPage.number >= usersPage.totalPages - 1}
                className="w-7 h-7 rounded-lg bg-surface border border-border/80 text-foreground flex items-center justify-center transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                aria-label="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          DESKTOP VIEW (min-width: md)
          ───────────────────────────────────────────────────────────── */}
      <div className="hidden md:block space-y-6">
        {/* Page Header */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1
                className="text-2xl font-black uppercase tracking-tight"
                style={{ color: 'var(--athlon-text)' }}
              >
                User Administration
              </h1>
              <span
                className="px-2 py-0.5 rounded-full border text-xs font-bold"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'var(--athlon-primary)',
                  color: 'var(--athlon-primary)',
                }}
              >
                {usersPage?.totalElements ?? 0} Users
              </span>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--athlon-text-muted)' }}>
              Platform-wide identity records, role allocations, account verification, and suspension governance.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all self-start sm:self-auto disabled:opacity-50 hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
              color: 'var(--athlon-text)',
            }}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              style={{ color: 'var(--athlon-primary)' }}
            />
            Refresh
          </button>
        </div>

        {/* Filter and Search Bar */}
        <div
          className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 rounded-2xl border"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--athlon-text-muted)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by phone number or email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border text-xs focus:outline-none transition-colors"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
                color: 'var(--athlon-text)',
              }}
            />
          </form>

          {/* Status Tabs */}
          <div
            className="flex items-center gap-1.5 p-1 rounded-xl border self-start md:self-auto"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((tab) => {
              const isActive = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab);
                    setPage(0);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--athlon-primary)',
                          color: 'var(--athlon-primary-foreground)',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                        }
                      : {
                          color: 'var(--athlon-text-muted)',
                        }
                  }
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Users Table */}
        <div
          className="rounded-2xl border overflow-hidden shadow-xl"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  className="border-b uppercase font-black tracking-wider text-[11px]"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                    color: 'var(--athlon-text-muted)',
                  }}
                >
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Roles</th>
                  <th className="py-3.5 px-4">Workspaces</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Registered</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody
                className="divide-y"
                style={{ borderColor: 'var(--athlon-border)' }}
              >
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <RefreshCw
                        className="w-5 h-5 mx-auto mb-2 animate-spin"
                        style={{ color: 'var(--athlon-primary)' }}
                      />
                      Loading users...
                    </td>
                  </tr>
                ) : !usersPage?.content || usersPage.content.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      No users found matching query.
                    </td>
                  </tr>
                ) : (
                  usersPage.content.map((user) => {
                    const isSuspended = user.isActive === 0;
                    const isSuperAdminUser = (user.roles || []).includes('PLATFORM_SUPER_ADMIN');
                    const displayName = getUserDisplayName(user);
                    const secondaryLabel = getUserSecondaryLabel(user, displayName);

                    return (
                      <tr
                        key={user.userUuid}
                        className="hover:bg-black/5 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        {/* User Info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-8 h-8 rounded-xl border flex items-center justify-center font-bold uppercase"
                              style={{
                                backgroundColor: 'var(--athlon-surface)',
                                borderColor: 'var(--athlon-border)',
                                color: 'var(--athlon-text)',
                              }}
                            >
                              {getUserAvatarInitial(user)}
                            </div>
                            <div>
                              <div
                                className="font-bold leading-tight"
                                style={{ color: 'var(--athlon-text)' }}
                              >
                                {displayName}
                              </div>
                              {secondaryLabel && (
                                <div
                                  className="text-[11px] font-mono mt-0.5"
                                  style={{ color: 'var(--athlon-text-muted)' }}
                                >
                                  {secondaryLabel}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Roles */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isSuperAdminUser ? (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-black text-[10px] uppercase border"
                                style={{
                                  backgroundColor: 'var(--athlon-primary-soft)',
                                  borderColor: 'var(--athlon-primary)',
                                  color: 'var(--athlon-primary)',
                                }}
                              >
                                <Shield className="w-2.5 h-2.5" /> Super Admin
                              </span>
                            ) : (
                              <span
                                className="px-2 py-0.5 rounded-full border text-[10px] font-semibold"
                                style={{
                                  backgroundColor: 'var(--athlon-surface)',
                                  borderColor: 'var(--athlon-border)',
                                  color: 'var(--athlon-text-muted)',
                                }}
                              >
                                Regular User
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Workspaces */}
                        <td className="py-3.5 px-4">
                          <span
                            className="inline-flex items-center gap-1 font-bold"
                            style={{ color: 'var(--athlon-text)' }}
                          >
                            <Building2
                              className="w-3.5 h-3.5"
                              style={{ color: 'var(--athlon-text-muted)' }}
                            />
                            {user.organizationCount} Orgs
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {isSuspended ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error/15 text-error border border-error/25 text-[10px] font-bold uppercase">
                              <XCircle className="w-3 h-3" /> Suspended
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase"
                              style={{
                                backgroundColor: 'var(--athlon-primary-soft)',
                                borderColor: 'var(--athlon-primary)',
                                color: 'var(--athlon-primary)',
                              }}
                            >
                              <CheckCircle2 className="w-3 h-3" /> Active
                            </span>
                          )}
                        </td>

                        {/* Registered Date */}
                        <td
                          className="py-3.5 px-4 text-[11px]"
                          style={{ color: 'var(--athlon-text-muted)' }}
                        >
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString()
                            : 'N/A'}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isSuspended ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setStatusAction('ACTIVATE');
                                }}
                                className="px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer"
                                style={{
                                  backgroundColor: 'var(--athlon-primary-soft)',
                                  borderColor: 'var(--athlon-primary)',
                                  color: 'var(--athlon-primary)',
                                }}
                              >
                                Reactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setStatusAction('SUSPEND');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-error/10 hover:bg-error/20 text-error border border-error/30 text-[11px] font-bold transition-all cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {usersPage && usersPage.totalPages > 1 && (
            <div
              className="flex items-center justify-between p-4 border-t text-xs"
              style={{
                borderColor: 'var(--athlon-border)',
                color: 'var(--athlon-text-muted)',
              }}
            >
              <div>
                Page{' '}
                <span className="font-bold" style={{ color: 'var(--athlon-text)' }}>
                  {usersPage.number + 1}
                </span>{' '}
                of{' '}
                <span className="font-bold" style={{ color: 'var(--athlon-text)' }}>
                  {usersPage.totalPages}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={usersPage.number === 0}
                  className="p-1.5 rounded-lg border transition-all disabled:opacity-30 disabled:pointer-events-none hover:opacity-80 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                    color: 'var(--athlon-text)',
                  }}
                  aria-label="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(usersPage.totalPages - 1, p + 1))}
                  disabled={usersPage.number >= usersPage.totalPages - 1}
                  className="p-1.5 rounded-lg border transition-all disabled:opacity-30 disabled:pointer-events-none hover:opacity-80 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                    color: 'var(--athlon-text)',
                  }}
                  aria-label="Next Page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          CONFIRMATION MODAL (Shared Mobile & Desktop)
          ───────────────────────────────────────────────────────────── */}
      {selectedUser && statusAction && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div
            className="max-w-md w-full border rounded-2xl p-5 shadow-2xl space-y-4 mb-16 sm:mb-0"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  statusAction === 'SUSPEND'
                    ? 'bg-error/15 text-error border-error/30'
                    : 'bg-primary/15 text-primary border-primary/30'
                }`}
              >
                {statusAction === 'SUSPEND' ? (
                  <UserX className="w-5 h-5" />
                ) : (
                  <UserCheck className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black uppercase text-foreground">
                  {statusAction === 'SUSPEND'
                    ? 'Suspend User Account'
                    : 'Reactivate User Account'}
                </h3>
                <p className="text-xs font-mono text-text-muted truncate">
                  {selectedUser.phone?.trim() ||
                    selectedUser.email?.trim() ||
                    getUserDisplayName(selectedUser)}
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-text-muted">
              {statusAction === 'SUSPEND'
                ? 'Suspending this user will prevent them from logging in, creating tournaments, or accessing their workspaces. Their data will be preserved.'
                : 'Reactivating this user will restore their access to all their configured workspaces and platform capabilities.'}
            </p>

            <div>
              <label className="text-[10.5px] font-bold uppercase tracking-wider block mb-1 text-text-muted">
                Reason for Audit Log
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="E.g., Terms of service violation, user requested review..."
                className="w-full p-2.5 rounded-xl border text-xs bg-surface border-border text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary resize-none h-20 transition-colors"
              />
            </div>

            {actionError && (
              <div className="text-xs text-error bg-error/10 p-2.5 rounded-lg border border-error/25">
                {actionError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedUser(null);
                  setStatusAction(null);
                  setActionReason('');
                }}
                disabled={submittingAction}
                className="px-4 py-2 rounded-xl text-xs font-bold border bg-surface border-border text-text-muted hover:text-foreground transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusChange}
                disabled={submittingAction}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md cursor-pointer ${
                  statusAction === 'SUSPEND'
                    ? 'bg-error text-white hover:brightness-110'
                    : 'bg-primary text-primary-foreground hover:brightness-110'
                }`}
              >
                {submittingAction
                  ? 'Processing...'
                  : statusAction === 'SUSPEND'
                    ? 'Confirm Suspension'
                    : 'Confirm Activation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
