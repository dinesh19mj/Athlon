'use client';

import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Check,
  X,
  CreditCard,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  User,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { AdminService, AdminUserItem, PlatformSubscriptionRequestItem, PageResponse } from '@/lib/api/admin';
import { UserService } from '@/lib/api/user';

export default function AdminSubscriptionRequestsPage() {
  const [requestsPage, setRequestsPage] = useState<PageResponse<PlatformSubscriptionRequestItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [page, setPage] = useState(0);

  // Approval & Details Modals
  const [selectedReq, setSelectedReq] = useState<PlatformSubscriptionRequestItem | null>(null);
  const [detailsReq, setDetailsReq] = useState<PlatformSubscriptionRequestItem | null>(null);
  const [detailsUser, setDetailsUser] = useState<AdminUserItem | null>(null);
  const [loadingDetailsUser, setLoadingDetailsUser] = useState(false);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | null>(null);

  useEffect(() => {
    if (!detailsReq?.userUuid) {
      setDetailsUser(null);
      return;
    }
    let cancelled = false;
    setLoadingDetailsUser(true);
    setDetailsUser(null);

    (async () => {
      try {
        const adminRes = await AdminService.getUserDetail(detailsReq.userUuid).catch(() => null);
        if (!cancelled && adminRes?.data) {
          setDetailsUser(adminRes.data);
          setLoadingDetailsUser(false);
          return;
        }
        const userRes = await UserService.getUserByUuid(detailsReq.userUuid).catch(() => null);
        const u: any = (userRes as any)?.data || userRes;
        if (!cancelled && u) {
          setDetailsUser({
            userId: u.userId ?? detailsReq.userId,
            userUuid: u.userUuid ?? detailsReq.userUuid,
            email: u.email ?? null,
            isActive: u.isActive ?? 1,
            createdAt: u.createdAt ?? '',
            firstName: u.firstName ?? u.profile?.firstName ?? null,
            lastName: u.lastName ?? u.profile?.lastName ?? null,
            phone: u.phone ?? u.profile?.phone ?? null,
            city: u.city ?? u.profile?.city ?? null,
            roles: u.roles ?? [],
            organizationCount: u.organizationCount ?? 0,
          });
        }
      } finally {
        if (!cancelled) setLoadingDetailsUser(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [detailsReq]);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const statusParam = statusFilter === 'ALL' ? undefined : statusFilter;
      const res = await AdminService.getSubscriptionRequests({
        status: statusParam,
        page,
        size: 10,
      });
      if (res?.data) {
        setRequestsPage(res.data);
      }
    } catch (err) {
      console.error('Failed to load subscription requests', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [page, statusFilter]);

  const handleConfirmAction = async () => {
    if (!selectedReq || !actionType) return;
    setSubmitting(true);
    setActionError(null);
    try {
      if (actionType === 'APPROVE') {
        await AdminService.approveSubscriptionRequest(selectedReq.requestUuid);
      } else {
        await AdminService.rejectSubscriptionRequest(selectedReq.requestUuid, rejectReason);
      }
      setSelectedReq(null);
      setActionType(null);
      setRejectReason('');
      fetchRequests();
    } catch (err: any) {
      console.error('Action failed', err);
      setActionError(err?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const formatPaymentMethod = (method?: string): string => {
    if (!method) return 'Manual';
    if (method === 'MANUAL_VERIFICATION') return 'Manual';
    return method
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const formatOrgType = (type?: string): string => {
    if (!type) return '';
    const t = type.toUpperCase();
    if (t === 'COURT' || t === 'VENUE_MANAGER') return 'Venue';
    return t.charAt(0) + t.slice(1).toLowerCase();
  };

  return (
    <div className="space-y-6">
      {/* ─────────────────────────────────────────────────────────────
          MOBILE VIEW (max-width: md) — CLEAN APPROVAL CARDS
          ───────────────────────────────────────────────────────────── */}
      <div className="block md:hidden space-y-3 pb-10">
        {/* 1. Compact Header */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--athlon-primary-soft)',
                borderColor: 'var(--athlon-primary)',
                color: 'var(--athlon-primary)',
              }}
            >
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] font-black uppercase tracking-tight text-foreground truncate leading-none">
                  Approvals
                </h1>
                <span
                  className="text-[10px] font-black font-mono px-1.5 py-0.5 rounded-md border shrink-0 leading-none"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-primary)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  {requestsPage?.totalElements ?? 0}
                </span>
              </div>
              <p className="text-[10.5px] text-text-muted truncate mt-0.5">
                Payment verification &amp; activation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchRequests}
            disabled={loading}
            className="w-9 h-9 rounded-xl bg-card border border-border/80 text-primary flex items-center justify-center transition-all active:scale-95 shadow-xs shrink-0 disabled:opacity-50 cursor-pointer"
            title="Refresh Requests"
            aria-label="Refresh Requests"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* 2. Status Segmented Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-card border border-border/80 shadow-xs">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((tab) => {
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

        {/* 3. Clean 2-Tier Approval Cards */}
        <div className="space-y-2.5">
          {loading ? (
            <div className="py-12 rounded-2xl bg-card border border-border/80 text-center space-y-2 shadow-xs">
              <RefreshCw className="w-5 h-5 mx-auto animate-spin text-primary" />
              <p className="text-xs font-semibold text-text-muted">
                Loading approval requests...
              </p>
            </div>
          ) : !requestsPage?.content || requestsPage.content.length === 0 ? (
            <div className="py-12 rounded-2xl bg-card border border-border/80 text-center space-y-2 shadow-xs">
              <FileCheck2 className="w-6 h-6 mx-auto opacity-40 text-text-muted" />
              <p className="text-xs font-semibold text-text-muted">
                No {statusFilter === 'ALL' ? '' : statusFilter.toLowerCase() + ' '}requests found.
              </p>
            </div>
          ) : (
            requestsPage.content.map((req) => {
              const isPending = req.requestStatus === 'PENDING' || req.requestStatus === 'UNDER_REVIEW';
              const isApproved = req.requestStatus === 'APPROVED';
              const orgName = req.organizationName || `Org #${req.organizationId}`;
              const typeLabel = formatOrgType(req.organizationType);
              const planLabel = req.planName || req.planCode || `Package #${req.packageId}`;

              return (
                <div
                  key={req.requestUuid}
                  className={`rounded-2xl bg-card border p-3 shadow-xs transition-all ${
                    isPending ? 'border-warning/40' : 'border-border/80'
                  }`}
                >
                  {/* Top Tier: Avatar, Org + Plan, Status Pill */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className="w-10 h-10 rounded-xl border flex items-center justify-center font-black text-sm uppercase shrink-0"
                        style={
                          isPending
                            ? {
                                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                borderColor: 'rgba(245, 158, 11, 0.3)',
                                color: 'var(--athlon-warning)',
                              }
                            : isApproved
                              ? {
                                  backgroundColor: 'var(--athlon-primary-soft)',
                                  borderColor: 'var(--athlon-primary)',
                                  color: 'var(--athlon-primary)',
                                }
                              : {
                                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                                  borderColor: 'rgba(239, 68, 68, 0.25)',
                                  color: 'var(--athlon-error)',
                                }
                        }
                      >
                        {orgName.charAt(0)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-[13.5px] font-black text-foreground truncate leading-snug">
                          {orgName}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-text-muted min-w-0">
                          {typeLabel && (
                            <>
                              <span className="font-bold text-primary shrink-0">{typeLabel}</span>
                              <span className="opacity-40 shrink-0">·</span>
                            </>
                          )}
                          <span className="font-medium text-text-secondary truncate">{planLabel}</span>
                        </div>
                      </div>
                    </div>

                    {/* Refined Status Pill */}
                    {isPending ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning/12 text-warning border border-warning/30 text-[9.5px] font-black uppercase tracking-wide shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-warning" />
                        Pending
                      </span>
                    ) : isApproved ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wide shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'var(--athlon-primary)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                        Approved
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error/12 text-error border border-error/25 text-[9.5px] font-black uppercase tracking-wide shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-error" />
                        Rejected
                      </span>
                    )}
                  </div>

                  {/* Bottom Tier: Amount + Method + Reference / Evidence */}
                  <div className="mt-2.5 pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1 shrink-0">
                      <span className="text-sm font-black font-mono text-foreground tabular-nums">
                        ₹{req.amount}
                      </span>
                      <span className="text-[10.5px] font-semibold text-text-muted">
                        / {req.billingPeriodMonths} mo
                      </span>
                      <span className="text-[10px] text-text-muted opacity-50 mx-0.5">·</span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-text-secondary">
                        <CreditCard className="w-3 h-3 text-primary" />
                        {formatPaymentMethod(req.paymentMethod)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                      {req.paymentProofUrl ? (
                        <a
                          href={req.paymentProofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 border border-primary/25 text-[10px] font-bold text-primary shrink-0"
                        >
                          Proof <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ) : req.paymentReference ? (
                        <span className="text-[10px] font-mono text-text-muted truncate max-w-[125px]">
                          {req.paymentReference}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Action Buttons (Details + Approve/Reject) */}
                  <div className="mt-2.5 pt-2 border-t border-border/60 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailsReq(req)}
                      className={`${
                        isPending ? 'px-3' : 'flex-1'
                      } h-8 rounded-xl bg-surface hover:border-primary/40 border border-border/80 text-foreground text-[10.5px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer`}
                    >
                      <Info className="w-3.5 h-3.5 text-primary" /> Details
                    </button>

                    {isPending && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReq(req);
                            setActionType('APPROVE');
                          }}
                          className="flex-1 h-8 rounded-xl bg-primary text-primary-foreground text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 shadow-xs active:scale-95 transition-all cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReq(req);
                            setActionType('REJECT');
                          }}
                          className="flex-1 h-8 rounded-xl bg-surface hover:bg-error/10 border border-border/80 hover:border-error/30 text-text-secondary hover:text-error text-[10.5px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 4. Compact Pagination */}
        {requestsPage && requestsPage.totalPages > 1 && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-card border border-border/80 text-[11px] text-text-muted shadow-xs">
            <span>
              Page <strong className="text-foreground">{requestsPage.number + 1}</strong> of{' '}
              <strong className="text-foreground">{requestsPage.totalPages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={requestsPage.number === 0}
                className="w-7 h-7 rounded-lg bg-surface border border-border/80 text-foreground flex items-center justify-center transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                aria-label="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(requestsPage.totalPages - 1, p + 1))}
                disabled={requestsPage.number >= requestsPage.totalPages - 1}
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
          DESKTOP VIEW (min-width: md) — UNCHANGED DESKTOP DESIGN
          Dynamically styled with Athlon theme tokens
          ───────────────────────────────────────────────────────────── */}
      <div className="hidden md:block space-y-6">
        {/* Header */}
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
                Subscription Requests
              </h1>
              <span
                className="px-2 py-0.5 rounded-full border text-xs font-bold"
                style={{
                  backgroundColor: 'rgba(var(--primary-rgb, 16), 0.1)',
                  borderColor: 'rgba(var(--primary-rgb, 16), 0.25)',
                  color: 'var(--athlon-primary)',
                }}
              >
                {requestsPage?.totalElements ?? 0} Total
              </span>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--athlon-text-muted)' }}>
              Manual payment verification, transaction evidence inspection, and entitlement activations.
            </p>
          </div>

          <button
            onClick={fetchRequests}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all disabled:opacity-50 hover:opacity-90"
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

        {/* Status Filter Tabs */}
        <div
          className="flex items-center gap-1.5 p-1 rounded-xl border self-start"
          style={{
            backgroundColor: 'var(--athlon-surface)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(0);
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all"
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--athlon-primary)',
                        color: '#000000',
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

        {/* Requests Table */}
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
                  <th className="py-3.5 px-4">Organization</th>
                  <th className="py-3.5 px-4">Requested Plan</th>
                  <th className="py-3.5 px-4">Billing / Amount</th>
                  <th className="py-3.5 px-4">Payment Method</th>
                  <th className="py-3.5 px-4">Payment Ref</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Requested On</th>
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
                      colSpan={8}
                      className="py-12 text-center"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <RefreshCw
                        className="w-5 h-5 mx-auto mb-2 animate-spin"
                        style={{ color: 'var(--athlon-primary)' }}
                      />
                      Loading requests...
                    </td>
                  </tr>
                ) : !requestsPage?.content || requestsPage.content.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      No subscription requests found in status: {statusFilter}.
                    </td>
                  </tr>
                ) : (
                  requestsPage.content.map((req) => {
                    const isPending = req.requestStatus === 'PENDING' || req.requestStatus === 'UNDER_REVIEW';
                    const isApproved = req.requestStatus === 'APPROVED';

                    return (
                      <tr
                        key={req.requestUuid}
                        className="hover:bg-black/5 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        {/* Org info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-8 h-8 rounded-xl border flex items-center justify-center"
                              style={{
                                backgroundColor: 'rgba(168, 85, 247, 0.1)',
                                borderColor: 'rgba(168, 85, 247, 0.25)',
                                color: '#A855F7',
                              }}
                            >
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className="font-bold leading-tight"
                                  style={{ color: 'var(--athlon-text)' }}
                                >
                                  {req.organizationName || `Org #${req.organizationId}`}
                                </span>
                                {req.organizationType && (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/25">
                                    {req.organizationType}
                                  </span>
                                )}
                              </div>
                              <div
                                className="text-[10px] font-mono mt-0.5 truncate max-w-[150px]"
                                style={{ color: 'var(--athlon-text-muted)' }}
                              >
                                {req.organizationUuid}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Requested Plan */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-xs text-primary">
                            {req.planName || req.planCode || `Package #${req.packageId}`}
                          </div>
                          <div className="text-[10px]" style={{ color: 'var(--athlon-text-muted)' }}>
                            {req.billingPeriodMonths >= 12 ? 'Yearly (12 Mo)' : `${req.billingPeriodMonths} Month(s)`}
                          </div>
                        </td>

                        {/* Billing & Amount */}
                        <td className="py-3.5 px-4">
                          <div
                            className="font-bold text-[13px] font-mono"
                            style={{ color: 'var(--athlon-text)' }}
                          >
                            ₹{req.amount} {req.currency}
                          </div>
                          <div
                            className="text-[10px]"
                            style={{ color: 'var(--athlon-text-muted)' }}
                          >
                            {req.billingPeriodMonths} Month(s)
                          </div>
                        </td>

                        {/* Payment Method */}
                        <td className="py-3.5 px-4">
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                              color: 'var(--athlon-text)',
                            }}
                          >
                            <CreditCard className="w-2.5 h-2.5" /> {req.paymentMethod}
                          </span>
                        </td>

                        {/* Payment Ref */}
                        <td className="py-3.5 px-4">
                          <div
                            className="font-mono text-[11px] truncate max-w-[140px]"
                            style={{ color: 'var(--athlon-text)' }}
                          >
                            {req.paymentReference || 'N/A'}
                          </div>
                          {req.paymentProofUrl && (
                            <a
                              href={req.paymentProofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] hover:underline mt-0.5 font-bold"
                              style={{ color: 'var(--athlon-primary)' }}
                            >
                              View Evidence <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {isPending ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/25 text-[10px] font-bold uppercase">
                              <Clock className="w-3 h-3" /> Pending Review
                            </span>
                          ) : isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 text-[10px] font-bold uppercase">
                              <CheckCircle2 className="w-3 h-3" /> Approved
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 text-red-500 border border-red-500/25 text-[10px] font-bold uppercase">
                              <XCircle className="w-3 h-3" /> Rejected
                            </span>
                          )}
                        </td>

                        {/* Date */}
                        <td
                          className="py-3.5 px-4 text-[11px]"
                          style={{ color: 'var(--athlon-text-muted)' }}
                        >
                          {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : 'N/A'}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailsReq(req)}
                              className="px-2.5 py-1 rounded-lg bg-surface border border-border text-foreground font-bold text-[11px] hover:border-primary/50 transition-colors inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Info className="w-3 h-3 text-primary" /> Details
                            </button>
                            {isPending ? (
                              <>
                                <button
                                  onClick={() => {
                                    setSelectedReq(req);
                                    setActionType('APPROVE');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500 text-black font-bold text-[11px] hover:bg-emerald-400 transition-colors shadow-sm cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedReq(req);
                                    setActionType('REJECT');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-500 border border-red-500/30 font-bold text-[11px] hover:bg-red-500/25 transition-colors cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {requestsPage && requestsPage.totalPages > 1 && (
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
                  {requestsPage.number + 1}
                </span>{' '}
                of{' '}
                <span className="font-bold" style={{ color: 'var(--athlon-text)' }}>
                  {requestsPage.totalPages}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={requestsPage.number === 0}
                  className="p-1.5 rounded-lg border transition-all disabled:opacity-30 disabled:pointer-events-none hover:opacity-80"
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
                  onClick={() => setPage((p) => Math.min(requestsPage.totalPages - 1, p + 1))}
                  disabled={requestsPage.number >= requestsPage.totalPages - 1}
                  className="p-1.5 rounded-lg border transition-all disabled:opacity-30 disabled:pointer-events-none hover:opacity-80"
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
      {selectedReq && actionType && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="max-w-md w-full border rounded-2xl p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  actionType === 'APPROVE'
                    ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                    : 'bg-red-500/15 text-red-500 border border-red-500/30'
                }`}
              >
                {actionType === 'APPROVE' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h3
                  className="text-sm font-black uppercase"
                  style={{ color: 'var(--athlon-text)' }}
                >
                  {actionType === 'APPROVE' ? 'Approve Subscription Request' : 'Reject Subscription Request'}
                </h3>
                <p
                  className="text-xs truncate"
                  style={{ color: 'var(--athlon-text-muted)' }}
                >
                  Org #{selectedReq.organizationId} • ₹{selectedReq.amount}
                </p>
              </div>
            </div>

            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--athlon-text-muted)' }}
            >
              {actionType === 'APPROVE'
                ? 'Approving this request verifies the manual payment and activates the subscription entitlement for this organization immediately.'
                : 'Rejecting this request will mark the payment as unverified. Please provide a reason.'}
            </p>

            {actionType === 'REJECT' && (
              <div>
                <label
                  className="text-[11px] font-bold uppercase tracking-wider block mb-1"
                  style={{ color: 'var(--athlon-text-muted)' }}
                >
                  Rejection Reason *
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="E.g., Transaction ID not found on desk bank statement..."
                  className="w-full p-2.5 rounded-xl border text-xs focus:outline-none resize-none h-20 transition-colors"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                    color: 'var(--athlon-text)',
                  }}
                />
              </div>
            )}

            {actionError && (
              <div className="text-xs text-red-500 bg-red-500/10 p-2.5 rounded-lg border border-red-500/20">
                {actionError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => {
                  setSelectedReq(null);
                  setActionType(null);
                  setRejectReason('');
                }}
                disabled={submitting}
                className="px-4 py-2 rounded-xl text-xs font-bold border transition-colors hover:opacity-80"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                  color: 'var(--athlon-text-muted)',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                disabled={submitting || (actionType === 'REJECT' && !rejectReason.trim())}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md ${
                  actionType === 'APPROVE'
                    ? 'bg-emerald-500 text-black hover:bg-emerald-400'
                    : 'bg-red-500 text-white hover:bg-red-600'
                }`}
              >
                {submitting ? 'Processing...' : actionType === 'APPROVE' ? 'Confirm Approval' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Subscriber & Request Details Modal */}
      {detailsReq && (() => {
        const isPending = detailsReq.requestStatus === 'PENDING' || detailsReq.requestStatus === 'UNDER_REVIEW';
        const isApproved = detailsReq.requestStatus === 'APPROVED';
        const orgName = detailsReq.organizationName || `Org #${detailsReq.organizationId}`;
        const typeLabel = formatOrgType(detailsReq.organizationType);
        const planLabel = detailsReq.planName || detailsReq.planCode || `Package #${detailsReq.packageId}`;

        const resolvedFullName =
          detailsReq.userName ||
          [detailsUser?.firstName, detailsUser?.lastName].filter(Boolean).join(' ').trim() ||
          `User #${detailsReq.userId}`;
        const resolvedPhone = detailsReq.userPhone || detailsUser?.phone || '';
        const resolvedEmail = detailsReq.userEmail || detailsUser?.email || '';
        const resolvedCity = detailsReq.userCity || detailsUser?.city || '';

        return (
          <div
            className="fixed inset-0 z-50 bg-black/65 dark:bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
            onClick={() => setDetailsReq(null)}
          >
            <div
              className="w-full sm:max-w-md rounded-[28px] border border-border bg-card text-foreground overflow-hidden max-h-[88vh] flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 pt-4 pb-4 border-b border-border/70 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-primary/12 border border-primary/25 text-primary flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black tracking-tight text-foreground truncate">
                      Subscriber Details
                    </h3>
                    <p className="text-[11px] text-text-muted truncate">
                      {orgName} {typeLabel ? `· ${typeLabel}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailsReq(null)}
                  className="w-8 h-8 rounded-full border border-border bg-surface hover:bg-surface-hover flex items-center justify-center text-text-muted hover:text-foreground active:scale-95 transition-all shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="px-5 py-4 space-y-4 overflow-y-auto">
                {/* Subscriber Info Card */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-text-muted">
                      Subscribed By
                    </span>
                    {loadingDetailsUser && (
                      <span className="text-[10px] font-semibold text-primary flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Loading...
                      </span>
                    )}
                  </div>
                  <div className="rounded-2xl bg-surface/75 dark:bg-white/[0.03] border border-border/70 divide-y divide-border/50 overflow-hidden text-xs">
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted flex items-center gap-2 shrink-0">
                        <User className="w-3.5 h-3.5 text-primary" /> Name
                      </span>
                      <span className="font-bold text-foreground truncate">
                        {resolvedFullName}
                      </span>
                    </div>

                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted flex items-center gap-2 shrink-0">
                        <Phone className="w-3.5 h-3.5 text-primary" /> Phone
                      </span>
                      {resolvedPhone ? (
                        <a
                          href={`tel:${resolvedPhone}`}
                          className="font-bold font-mono text-primary hover:underline truncate"
                        >
                          {resolvedPhone}
                        </a>
                      ) : (
                        <span className="text-text-muted">
                          {loadingDetailsUser ? '...' : 'Not provided'}
                        </span>
                      )}
                    </div>

                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted flex items-center gap-2 shrink-0">
                        <Mail className="w-3.5 h-3.5 text-primary" /> Email
                      </span>
                      {resolvedEmail ? (
                        <a
                          href={`mailto:${resolvedEmail}`}
                          className="font-semibold text-foreground hover:text-primary truncate"
                        >
                          {resolvedEmail}
                        </a>
                      ) : (
                        <span className="text-text-muted">
                          {loadingDetailsUser ? '...' : 'Not provided'}
                        </span>
                      )}
                    </div>

                    {resolvedCity && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-text-muted flex items-center gap-2 shrink-0">
                          <MapPin className="w-3.5 h-3.5 text-primary" /> Location
                        </span>
                        <span className="font-semibold text-foreground truncate">
                          {resolvedCity}
                        </span>
                      </div>
                    )}

                    {detailsUser && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-text-muted shrink-0">Workspaces</span>
                        <span className="font-bold text-foreground">
                          {detailsUser.organizationCount ?? 0}
                        </span>
                      </div>
                    )}

                    {detailsUser?.createdAt && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-text-muted shrink-0">Joined</span>
                        <span className="font-medium text-foreground">
                          {new Date(detailsUser.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}

                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted shrink-0">User ID</span>
                      <span className="font-mono text-[11px] font-bold text-foreground">
                        #{detailsReq.userId}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Subscription Request Info Card */}
                <div className="space-y-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-text-muted px-0.5 block">
                    Plan &amp; Payment
                  </span>
                  <div className="rounded-2xl bg-surface/75 dark:bg-white/[0.03] border border-border/70 divide-y divide-border/50 overflow-hidden text-xs">
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted shrink-0">Workspace</span>
                      <span className="font-bold text-foreground truncate">{orgName}</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted shrink-0">Plan</span>
                      <span className="font-bold text-primary truncate">{planLabel}</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted shrink-0">Amount</span>
                      <span className="font-black font-mono text-foreground">
                        ₹{detailsReq.amount}{' '}
                        <span className="text-[10.5px] font-semibold text-text-muted">
                          {detailsReq.billingPeriodMonths > 0 ? `/ ${detailsReq.billingPeriodMonths} mo` : '(One-Time)'}
                        </span>
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted shrink-0">Method</span>
                      <span className="font-semibold text-foreground">
                        {formatPaymentMethod(detailsReq.paymentMethod)}
                      </span>
                    </div>
                    {detailsReq.paymentReference && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-text-muted shrink-0">Reference</span>
                        <span className="font-mono text-[10.5px] text-foreground truncate max-w-[200px]">
                          {detailsReq.paymentReference}
                        </span>
                      </div>
                    )}
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted shrink-0">Submitted</span>
                      <span className="font-medium text-foreground">
                        {detailsReq.createdAt ? new Date(detailsReq.createdAt).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-text-muted shrink-0">Status</span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          isPending
                            ? 'bg-amber-500/15 text-amber-500'
                            : isApproved
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-red-500/15 text-red-500'
                        }`}
                      >
                        {detailsReq.requestStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 border-t border-border/70 bg-card flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailsReq(null)}
                  className="px-4 py-2.5 rounded-xl border border-border bg-surface text-xs font-bold text-foreground active:scale-95 transition-all cursor-pointer"
                >
                  Close
                </button>
                {isPending && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const r = detailsReq;
                        setDetailsReq(null);
                        setSelectedReq(r);
                        setActionType('REJECT');
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-red-500/12 border border-red-500/30 text-red-500 text-xs font-bold active:scale-95 transition-all cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const r = detailsReq;
                        setDetailsReq(null);
                        setSelectedReq(r);
                        setActionType('APPROVE');
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-black active:scale-95 transition-all cursor-pointer"
                    >
                      Approve
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
