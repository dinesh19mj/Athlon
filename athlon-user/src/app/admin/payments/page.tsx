'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  TrendingUp,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { AdminService, PlatformSubscriptionRequestItem, PageResponse } from '@/lib/api/admin';

export default function AdminPaymentsPage() {
  const [paymentsPage, setPaymentsPage] = useState<PageResponse<PlatformSubscriptionRequestItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VERIFIED' | 'PENDING'>('ALL');
  const [page, setPage] = useState(0);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await AdminService.getSubscriptionRequests({
        page,
        size: 10,
      });
      if (res?.data) {
        setPaymentsPage(res.data);
      }
    } catch (err) {
      console.error('Failed to load payments ledger', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [page]);

  const allRecords = paymentsPage?.content || [];
  const filteredRecords = allRecords.filter((p) => {
    if (statusFilter === 'VERIFIED') return p.paymentStatus === 'VERIFIED';
    if (statusFilter === 'PENDING') return p.paymentStatus === 'PENDING';
    return true;
  });

  const totalVerifiedVolume = allRecords
    .filter((p) => p.paymentStatus === 'VERIFIED')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalPendingVolume = allRecords
    .filter((p) => p.paymentStatus === 'PENDING')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const formatPaymentMethod = (method?: string): string => {
    if (!method) return 'Manual';
    if (method === 'MANUAL_VERIFICATION') return 'Manual';
    return method
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <div className="space-y-6">
      {/* ─────────────────────────────────────────────────────────────
          MOBILE VIEW (max-width: md) — CLEAN PAYMENTS LEDGER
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
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] font-black uppercase tracking-tight text-foreground truncate leading-none">
                  Payments
                </h1>
                <span
                  className="text-[10px] font-black font-mono px-1.5 py-0.5 rounded-md border shrink-0 leading-none"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-primary)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  {filteredRecords.length}
                </span>
              </div>
              <p className="text-[10.5px] text-text-muted truncate mt-0.5">
                Revenue &amp; settlement ledger
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchPayments}
            disabled={loading}
            className="w-9 h-9 rounded-xl bg-card border border-border/80 text-primary flex items-center justify-center transition-all active:scale-95 shadow-xs shrink-0 disabled:opacity-50 cursor-pointer"
            title="Refresh Payments"
            aria-label="Refresh Payments"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* 2. Unified Revenue Strip */}
        <div className="grid grid-cols-2 divide-x divide-border/70 rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
          <div className="p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted">
                Verified
              </span>
              <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
            </div>
            <div className="text-lg font-black font-mono text-primary leading-tight mt-1 tabular-nums">
              ₹{totalVerifiedVolume.toLocaleString()}
            </div>
            <div className="text-[10px] text-text-muted mt-0.5">Confirmed revenue</div>
          </div>

          <div className="p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted">
                Pending
              </span>
              <span className="w-2 h-2 rounded-full bg-warning shrink-0" />
            </div>
            <div className="text-lg font-black font-mono text-foreground leading-tight mt-1 tabular-nums">
              ₹{totalPendingVolume.toLocaleString()}
            </div>
            <div className="text-[10px] text-text-muted mt-0.5">Awaiting review</div>
          </div>
        </div>

        {/* 3. Status Filter Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-card border border-border/80 shadow-xs">
          {(['ALL', 'VERIFIED', 'PENDING'] as const).map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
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

        {/* 4. Clean 2-Tier Payment Cards */}
        <div className="space-y-2.5">
          {loading ? (
            <div className="py-12 rounded-2xl bg-card border border-border/80 text-center space-y-2 shadow-xs">
              <RefreshCw className="w-5 h-5 mx-auto animate-spin text-primary" />
              <p className="text-xs font-semibold text-text-muted">
                Loading payment records...
              </p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-12 rounded-2xl bg-card border border-border/80 text-center space-y-2 shadow-xs">
              <CreditCard className="w-6 h-6 mx-auto opacity-40 text-text-muted" />
              <p className="text-xs font-semibold text-text-muted">
                No transactions recorded in this status.
              </p>
            </div>
          ) : (
            filteredRecords.map((item) => {
              const isVerified = item.paymentStatus === 'VERIFIED';
              const orgLabel = item.organizationName || `Org #${item.organizationId}`;
              const planLabel = item.planName || item.planCode;
              const methodLabel = formatPaymentMethod(item.paymentMethod);

              return (
                <div
                  key={item.requestUuid}
                  className="rounded-2xl bg-card border border-border/80 p-3 shadow-xs transition-all"
                >
                  {/* Top Tier: Avatar, Org + Method, Status Pill */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className="w-10 h-10 rounded-xl border flex items-center justify-center font-black text-sm uppercase shrink-0"
                        style={
                          isVerified
                            ? {
                                backgroundColor: 'var(--athlon-primary-soft)',
                                borderColor: 'var(--athlon-primary)',
                                color: 'var(--athlon-primary)',
                              }
                            : {
                                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                borderColor: 'rgba(245, 158, 11, 0.3)',
                                color: 'var(--athlon-warning)',
                              }
                        }
                      >
                        {item.organizationName ? (
                          item.organizationName.charAt(0)
                        ) : (
                          <CreditCard className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-[13.5px] font-black text-foreground truncate leading-snug">
                          {orgLabel}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-text-muted min-w-0">
                          {planLabel && (
                            <>
                              <span className="font-bold text-primary shrink-0">{planLabel}</span>
                              <span className="opacity-40 shrink-0">·</span>
                            </>
                          )}
                          <span className="truncate font-medium">{methodLabel}</span>
                        </div>
                      </div>
                    </div>

                    {isVerified ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wide shrink-0"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'var(--athlon-primary)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning/12 text-warning border border-warning/30 text-[9.5px] font-black uppercase tracking-wide shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-warning" />
                        Pending
                      </span>
                    )}
                  </div>

                  {/* Bottom Tier: Amount + Reference */}
                  <div className="mt-2.5 pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1 shrink-0">
                      <span className="text-sm font-black font-mono text-foreground tabular-nums">
                        ₹{Number(item.amount || 0).toLocaleString()}
                      </span>
                      {item.billingPeriodMonths ? (
                        <span className="text-[10.5px] font-semibold text-text-muted">
                          / {item.billingPeriodMonths} mo
                        </span>
                      ) : item.currency && item.currency !== 'INR' ? (
                        <span className="text-[10.5px] font-semibold text-text-muted">
                          {item.currency}
                        </span>
                      ) : null}
                    </div>

                    <span className="text-[10px] font-mono text-text-muted truncate max-w-[175px]">
                      {item.paymentReference || 'No reference'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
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
                Platform Payments Ledger
              </h1>
              <span
                className="px-2 py-0.5 rounded-full border text-xs font-bold"
                style={{
                  backgroundColor: 'rgba(var(--primary-rgb, 16), 0.1)',
                  borderColor: 'rgba(var(--primary-rgb, 16), 0.25)',
                  color: 'var(--athlon-primary)',
                }}
              >
                Financial Oversight
              </span>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--athlon-text-muted)' }}>
              Real-time ledger of verified subscription revenues and pending manual payment references.
            </p>
          </div>

          <button
            onClick={fetchPayments}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all self-start sm:self-auto disabled:opacity-50 hover:opacity-90"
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

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            className="p-5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--athlon-text-muted)' }}
              >
                Verified Revenue
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div
              className="text-2xl font-black"
              style={{ color: 'var(--athlon-text)' }}
            >
              ₹{totalVerifiedVolume.toLocaleString()}
            </div>
            <div className="text-[11px] text-emerald-500 font-bold mt-1">Confirmed &amp; Activated</div>
          </div>

          <div
            className="p-5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--athlon-text-muted)' }}
              >
                Pending Verification
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div
              className="text-2xl font-black"
              style={{ color: 'var(--athlon-text)' }}
            >
              ₹{totalPendingVolume.toLocaleString()}
            </div>
            <div className="text-[11px] text-amber-500 font-bold mt-1">Manual References in Queue</div>
          </div>

          <div
            className="p-5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--athlon-text-muted)' }}
              >
                Gateway Status
              </span>
              <div
                className="w-8 h-8 rounded-lg border flex items-center justify-center"
                style={{
                  backgroundColor: 'rgba(var(--primary-rgb, 16), 0.1)',
                  borderColor: 'rgba(var(--primary-rgb, 16), 0.25)',
                  color: 'var(--athlon-primary)',
                }}
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div
              className="text-2xl font-black"
              style={{ color: 'var(--athlon-text)' }}
            >
              Razorpay &amp; UPI
            </div>
            <div
              className="text-[11px] font-bold mt-1"
              style={{ color: 'var(--athlon-text-muted)' }}
            >
              Idempotent Webhooks Active
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div
          className="flex items-center gap-1.5 p-1 rounded-xl border self-start"
          style={{
            backgroundColor: 'var(--athlon-surface)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {(['ALL', 'VERIFIED', 'PENDING'] as const).map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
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

        {/* Table */}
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
                  <th className="py-3.5 px-4">Transaction / Org</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Payment Method</th>
                  <th className="py-3.5 px-4">Reference ID</th>
                  <th className="py-3.5 px-4">Verification Status</th>
                  <th className="py-3.5 px-4">Recorded Date</th>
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
                      Loading payment records...
                    </td>
                  </tr>
                ) : filteredRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      No transactions recorded in this status.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((item) => (
                    <tr
                      key={item.requestUuid}
                      className="hover:bg-black/5 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-xl border flex items-center justify-center"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                              color: 'var(--athlon-text)',
                            }}
                          >
                            <CreditCard className="w-4 h-4" />
                          </div>
                          <div>
                            <div
                              className="font-bold leading-tight"
                              style={{ color: 'var(--athlon-text)' }}
                            >
                              Org #{item.organizationId}
                            </div>
                            <div
                              className="text-[10px] font-mono mt-0.5 truncate max-w-[150px]"
                              style={{ color: 'var(--athlon-text-muted)' }}
                            >
                              {item.requestUuid}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td
                        className="py-3.5 px-4 font-bold text-[13px]"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        ₹{item.amount} {item.currency}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className="px-2 py-0.5 rounded-full border text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                            color: 'var(--athlon-text)',
                          }}
                        >
                          {item.paymentMethod}
                        </span>
                      </td>

                      <td
                        className="py-3.5 px-4 font-mono text-[11px]"
                        style={{ color: 'var(--athlon-text-muted)' }}
                      >
                        {item.paymentReference || 'N/A'}
                      </td>

                      <td className="py-3.5 px-4">
                        {item.paymentStatus === 'VERIFIED' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 text-[10px] font-bold uppercase">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/25 text-[10px] font-bold uppercase">
                            <Clock className="w-3 h-3" /> Pending Desk Verification
                          </span>
                        )}
                      </td>

                      <td
                        className="py-3.5 px-4 text-[11px]"
                        style={{ color: 'var(--athlon-text-muted)' }}
                      >
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
