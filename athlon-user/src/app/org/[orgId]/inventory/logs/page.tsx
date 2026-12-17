'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  History,
  RefreshCw,
  Search,
  X,
  Loader2,
  MapPin,
  User,
  ArrowUpRight,
  ArrowDownRight,
  Package,
} from 'lucide-react';
import {
  OrganizerInventoryLog,
  OrganizerInventoryService,
} from '@/lib/api/organizerInventory';

type FlowFilter = 'ALL' | 'INFLOW' | 'OUTFLOW';

export default function OrganizerInventoryLogsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const orgId = Array.isArray(params?.orgId) ? params.orgId[0] : (params?.orgId as string);
  const itemUuidParam = searchParams.get('itemUuid') || undefined;
  const itemNameParam = searchParams.get('itemName') || undefined;

  const [logs, setLogs] = useState<OrganizerInventoryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [flowFilter, setFlowFilter] = useState<FlowFilter>('ALL');

  const loadLogs = useCallback(
    async (isRefresh = false) => {
      if (!orgId) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const res = await OrganizerInventoryService.getLogs(orgId, itemUuidParam);
        setLogs(Array.isArray(res) ? res : []);
      } catch (err) {
        console.error('Failed to load inventory logs:', err);
        setLogs([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orgId, itemUuidParam]
  );

  useEffect(() => {
    loadLogs(false);
  }, [loadLogs]);

  const stats = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    for (const log of logs) {
      if (log.quantityChange > 0) inflow += 1;
      else if (log.quantityChange < 0) outflow += 1;
    }
    return { total: logs.length, inflow, outflow };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((log) => {
      if (flowFilter === 'INFLOW' && log.quantityChange <= 0) return false;
      if (flowFilter === 'OUTFLOW' && log.quantityChange >= 0) return false;
      if (!q) return true;
      return (
        (log.itemName || '').toLowerCase().includes(q) ||
        (log.changeType || '').toLowerCase().includes(q) ||
        (log.courtNumber || '').toLowerCase().includes(q) ||
        (log.recipientName || '').toLowerCase().includes(q) ||
        (log.loggedByName || '').toLowerCase().includes(q) ||
        (log.notes || '').toLowerCase().includes(q)
      );
    });
  }, [logs, flowFilter, searchTerm]);

  return (
    <div className="px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-6 pb-28 md:pb-12 max-w-4xl mx-auto space-y-4 animate-in fade-in duration-300">
      {/* Unified Hero + 3-Column Interactive Telemetry Card */}
      <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
        <div className="px-3.5 sm:px-5 py-3.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[16px] sm:text-lg font-black text-foreground tracking-tight leading-tight whitespace-nowrap">
                Vault Logs
              </h1>
              <p className="text-[11px] font-semibold text-foreground/55 truncate mt-0.5">
                {itemNameParam ? `Filtered: ${itemNameParam}` : 'Inventory movement history'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadLogs(true)}
            disabled={refreshing}
            className="w-9 h-9 rounded-xl bg-surface border border-border/80 text-foreground/70 hover:text-primary flex items-center justify-center active:scale-95 transition-all disabled:opacity-50 shrink-0"
            title="Refresh logs"
            aria-label="Refresh logs"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>

        {/* 3-Column Interactive Telemetry Strip */}
        <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
          <button
            type="button"
            onClick={() => setFlowFilter('ALL')}
            className={`py-2.5 px-2 text-center transition-colors ${flowFilter === 'ALL' ? 'bg-primary/10' : 'hover:bg-foreground/[0.03]'
              }`}
          >
            <div className="text-[15px] sm:text-base font-black text-foreground leading-none tabular-nums">
              {stats.total}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              All Logs
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFlowFilter(flowFilter === 'INFLOW' ? 'ALL' : 'INFLOW')}
            className={`py-2.5 px-2 text-center transition-colors ${flowFilter === 'INFLOW' ? 'bg-emerald-500/12' : 'hover:bg-foreground/[0.03]'
              }`}
          >
            <div className="text-[15px] sm:text-base font-black text-emerald-600 dark:text-emerald-400 leading-none tabular-nums">
              {stats.inflow}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Restocks
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFlowFilter(flowFilter === 'OUTFLOW' ? 'ALL' : 'OUTFLOW')}
            className={`py-2.5 px-2 text-center transition-colors ${flowFilter === 'OUTFLOW' ? 'bg-rose-500/12' : 'hover:bg-foreground/[0.03]'
              }`}
          >
            <div className="text-[15px] sm:text-base font-black text-rose-600 dark:text-rose-400 leading-none tabular-nums">
              {stats.outflow}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Allocated
            </div>
          </button>
        </div>
      </div>

      {/* Item Scope Pill (when filtered to a single item) */}
      {itemUuidParam && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-primary/10 border border-primary/20 text-xs">
          <div className="flex items-center gap-2 min-w-0 font-bold text-primary">
            <Package className="w-4 h-4 shrink-0" />
            <span className="truncate">Showing logs for {itemNameParam || 'selected item'}</span>
          </div>
          <Link
            href={`/org/${orgId}/inventory/logs`}
            className="text-[11px] font-black text-primary hover:underline shrink-0"
          >
            Show All
          </Link>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-foreground/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search item, court, recipient, staff, notes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-card border border-border/80 text-xs font-semibold text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-primary/60 transition-all shadow-xs"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-foreground/45 hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Logs List */}
      {loading ? (
        <div className="py-14 flex flex-col items-center justify-center gap-2.5">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-foreground/45">
            Loading Audit Trail
          </p>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="py-12 px-5 rounded-[22px] bg-card border border-border/80 shadow-xs text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
            <History className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-black text-foreground">No Activity Recorded Yet</h2>
            <p className="text-xs text-foreground/55 max-w-[260px] mx-auto leading-relaxed">
              {searchTerm || flowFilter !== 'ALL'
                ? 'No logs match your current search or filter.'
                : 'Stock refills, court allocations, and adjustments will appear here automatically.'}
            </p>
          </div>
          <div className="pt-1">
            <Link
              href={`/org/${orgId}/inventory`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:text-primary active:scale-95 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Vault
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredLogs.map((log) => {
            const isPositive = log.quantityChange > 0;
            return (
              <div
                key={log.logUuid || log.logId}
                className="p-3.5 sm:p-4 rounded-[20px] bg-card border border-border/80 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${isPositive
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                          : 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                        }`}
                    >
                      {isPositive ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-black text-foreground truncate">
                        {log.itemName || 'Tournament Item'}
                      </h3>
                      <span className="inline-block text-[10px] font-bold text-primary mt-0.5">
                        {log.changeType?.replace(/_/g, ' ') || 'Adjustment'}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-black font-mono px-2.5 py-1 rounded-full shrink-0 border ${isPositive
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                      }`}
                  >
                    {isPositive ? `+${log.quantityChange}` : log.quantityChange} {log.unit || 'Units'}
                  </span>
                </div>

                {(log.courtNumber || log.recipientName) && (
                  <div className="flex items-center gap-1.5 text-[11px] text-foreground/70 font-semibold flex-wrap">
                    {log.courtNumber && (
                      <span className="bg-surface px-2.5 py-0.5 rounded-lg border border-border/80 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-primary" /> {log.courtNumber}
                      </span>
                    )}
                    {log.recipientName && (
                      <span className="bg-surface px-2.5 py-0.5 rounded-lg border border-border/80 flex items-center gap-1">
                        <User className="w-3 h-3 text-primary" /> {log.recipientName}
                      </span>
                    )}
                  </div>
                )}

                {log.notes && (
                  <p className="text-[11px] text-foreground/65 italic bg-surface/70 border border-border/70 px-3 py-2 rounded-xl">
                    &ldquo;{log.notes}&rdquo;
                  </p>
                )}

                <div className="flex items-center justify-between text-[10px] font-semibold text-foreground/50 pt-2 border-t border-border/70">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3 text-primary/70" /> {log.loggedByName || 'Staff'}
                  </span>
                  <span className="tabular-nums">
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString([], {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                      : 'Recent'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
