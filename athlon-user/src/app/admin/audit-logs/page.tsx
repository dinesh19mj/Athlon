'use client';

import React, { useState, useEffect } from 'react';
import {
  History,
  Shield,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Activity,
  Calendar,
  User,
} from 'lucide-react';
import { AdminService, PlatformAdminAuditLogItem, PageResponse } from '@/lib/api/admin';

export default function AdminAuditLogsPage() {
  const [logsPage, setLogsPage] = useState<PageResponse<PlatformAdminAuditLogItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await AdminService.getAuditLogs({ page, size: 20 });
      if (res?.data) {
        setLogsPage(res.data);
      }
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page]);

  const formatEnumLabel = (raw?: string): string => {
    if (!raw) return 'Action';
    return raw
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const formatShortId = (id?: string): string => {
    if (!id) return '';
    return id.length > 12 ? `#${id.slice(0, 8)}` : `#${id}`;
  };

  const formatCompactTimestamp = (dateStr?: string): string => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const datePart = d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
    const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${datePart} · ${timePart}`;
  };

  const getActionBadge = (action: string) => {
    const label = formatEnumLabel(action);
    if (action.includes('SUSPEND') || action.includes('REJECT') || action.includes('DELETE')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error/12 text-error border border-error/25 text-[9.5px] font-black uppercase tracking-wide truncate max-w-[210px]">
          <span className="w-1.5 h-1.5 rounded-full bg-error shrink-0" />
          <span className="truncate">{label}</span>
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wide truncate max-w-[210px]"
        style={{
          backgroundColor: 'var(--athlon-primary-soft)',
          borderColor: 'var(--athlon-primary)',
          color: 'var(--athlon-primary)',
        }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
        <span className="truncate">{label}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* ─────────────────────────────────────────────────────────────
          MOBILE VIEW (max-width: md) — CLEAN AUDIT TRAIL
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
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] font-black uppercase tracking-tight text-foreground truncate leading-none">
                  Audit Trail
                </h1>
                <span
                  className="text-[10px] font-black font-mono px-1.5 py-0.5 rounded-md border shrink-0 leading-none"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-primary)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  {logsPage?.totalElements ?? 0}
                </span>
              </div>
              <p className="text-[10.5px] text-text-muted truncate mt-0.5">
                Platform governance logs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
            className="w-9 h-9 rounded-xl bg-card border border-border/80 text-primary flex items-center justify-center transition-all active:scale-95 shadow-xs shrink-0 disabled:opacity-50 cursor-pointer"
            title="Refresh Logs"
            aria-label="Refresh Logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* 2. Clean 2-Tier Audit Cards */}
        <div className="space-y-2.5">
          {loading ? (
            <div className="py-12 rounded-2xl bg-card border border-border/80 text-center space-y-2 shadow-xs">
              <RefreshCw className="w-5 h-5 mx-auto animate-spin text-primary" />
              <p className="text-xs font-semibold text-text-muted">Loading audit trail...</p>
            </div>
          ) : !logsPage?.content || logsPage.content.length === 0 ? (
            <div className="py-12 rounded-2xl bg-card border border-border/80 text-center space-y-2 shadow-xs">
              <History className="w-6 h-6 mx-auto opacity-40 text-text-muted" />
              <p className="text-xs font-semibold text-text-muted">
                No administrative audit actions recorded yet.
              </p>
            </div>
          ) : (
            logsPage.content.map((log) => (
              <div
                key={log.auditUuid || log.auditId}
                className="rounded-2xl bg-card border border-border/80 p-3 shadow-xs space-y-2"
              >
                {/* Top Row: Action Pill + Timestamp */}
                <div className="flex items-center justify-between gap-2">
                  {getActionBadge(log.action)}
                  <span className="text-[10px] font-mono text-text-muted shrink-0 tabular-nums">
                    {formatCompactTimestamp(log.createdAt)}
                  </span>
                </div>

                {/* Middle: Reason & Clean Entity Meta */}
                <div className="space-y-1">
                  <p className="text-xs font-bold text-foreground leading-snug">
                    {log.reason || 'Standard administrative operation'}
                  </p>
                  <div className="flex items-center gap-1.5 text-[10.5px] text-text-muted min-w-0">
                    <span className="font-semibold text-text-secondary truncate">
                      {formatEnumLabel(log.entityType)}
                    </span>
                    {log.entityId && (
                      <>
                        <span className="opacity-40 shrink-0">·</span>
                        <span className="font-mono text-[10px] shrink-0">
                          {formatShortId(log.entityId)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Bottom Footer: Admin & IP */}
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-[10px] text-text-muted">
                  <span className="inline-flex items-center gap-1 min-w-0 truncate">
                    <User className="w-3 h-3 shrink-0 text-primary" />
                    <span className="truncate">{log.adminEmail || 'admin@athlon.co.in'}</span>
                  </span>
                  <span className="font-mono shrink-0">{log.requestIp || '127.0.0.1'}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 3. Compact Pagination */}
        {logsPage && logsPage.totalPages > 1 && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-card border border-border/80 text-[11px] text-text-muted shadow-xs">
            <span>
              Page <strong className="text-foreground">{logsPage.number + 1}</strong> of{' '}
              <strong className="text-foreground">{logsPage.totalPages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={logsPage.number === 0}
                className="w-7 h-7 rounded-lg bg-surface border border-border/80 text-foreground flex items-center justify-center transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                aria-label="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(logsPage.totalPages - 1, p + 1))}
                disabled={logsPage.number >= logsPage.totalPages - 1}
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
                Platform Audit Trail
              </h1>
              <span
                className="px-2 py-0.5 rounded-full border text-xs font-bold"
                style={{
                  backgroundColor: 'rgba(var(--primary-rgb, 16), 0.1)',
                  borderColor: 'rgba(var(--primary-rgb, 16), 0.25)',
                  color: 'var(--athlon-primary)',
                }}
              >
                {logsPage?.totalElements ?? 0} Recorded Actions
              </span>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--athlon-text-muted)' }}>
              Immutable log of all administrative actions, user account suspensions, plan updates, and entitlement grants.
            </p>
          </div>

          <button
            onClick={fetchLogs}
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
            Refresh Logs
          </button>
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
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Entity Target</th>
                  <th className="py-3.5 px-4">Admin Operator</th>
                  <th className="py-3.5 px-4">Reason / Notes</th>
                  <th className="py-3.5 px-4">IP Address</th>
                  <th className="py-3.5 px-4">Timestamp</th>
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
                      Loading audit trail...
                    </td>
                  </tr>
                ) : !logsPage?.content || logsPage.content.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      No administrative audit actions recorded yet.
                    </td>
                  </tr>
                ) : (
                  logsPage.content.map((log) => (
                    <tr
                      key={log.auditUuid || log.auditId}
                      className="hover:bg-black/5 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3.5 px-4">{getActionBadge(log.action)}</td>

                      <td className="py-3.5 px-4">
                        <div
                          className="font-bold"
                          style={{ color: 'var(--athlon-text)' }}
                        >
                          {log.entityType}
                        </div>
                        <div
                          className="text-[10px] font-mono mt-0.5 truncate max-w-[130px]"
                          style={{ color: 'var(--athlon-text-muted)' }}
                        >
                          {log.entityId}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div
                          className="font-medium"
                          style={{ color: 'var(--athlon-text)' }}
                        >
                          {log.adminEmail || 'admin@athlon.co.in'}
                        </div>
                        <div
                          className="text-[10px]"
                          style={{ color: 'var(--athlon-text-muted)' }}
                        >
                          ID #{log.adminUserId}
                        </div>
                      </td>

                      <td
                        className="py-3.5 px-4 max-w-xs truncate"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        {log.reason || 'Standard administrative operation'}
                      </td>

                      <td
                        className="py-3.5 px-4 font-mono text-[11px]"
                        style={{ color: 'var(--athlon-text-muted)' }}
                      >
                        {log.requestIp || '127.0.0.1'}
                      </td>

                      <td
                        className="py-3.5 px-4 text-[11px] whitespace-nowrap"
                        style={{ color: 'var(--athlon-text-muted)' }}
                      >
                        {log.createdAt ? new Date(log.createdAt).toLocaleString() : 'N/A'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {logsPage && logsPage.totalPages > 1 && (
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
                  {logsPage.number + 1}
                </span>{' '}
                of{' '}
                <span className="font-bold" style={{ color: 'var(--athlon-text)' }}>
                  {logsPage.totalPages}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={logsPage.number === 0}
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
                  onClick={() => setPage((p) => Math.min(logsPage.totalPages - 1, p + 1))}
                  disabled={logsPage.number >= logsPage.totalPages - 1}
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
    </div>
  );
}
