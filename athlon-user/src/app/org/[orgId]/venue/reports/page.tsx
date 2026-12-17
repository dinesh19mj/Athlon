'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  TrendingUp,
  Calendar,
  IndianRupee,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Clock,
  PieChart,
  BarChart3,
  Building2,
  Activity,
  ArrowUpRight,
  Filter
} from 'lucide-react';
import {
  venueApi,
  VenueDto,
  VenueReportSummaryDto
} from '@/lib/api/venue';
import { Crown } from 'lucide-react';
import { useVenueEntitlementsStore } from '@/store/useVenueEntitlementsStore';

export default function VenueReportsPage() {
  const params = useParams();
  const orgId = params?.orgId as string;

  const { loadEntitlements, hasFeature, openFeaturePaywall } = useVenueEntitlementsStore();
  const hasAdvancedAnalytics = orgId ? hasFeature(orgId, 'VENUE_ADVANCED_ANALYTICS') : true;

  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [report, setReport] = useState<VenueReportSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);

  // Date range filter
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const orgVenues = await venueApi.getVenuesByOrganization(orgId);
        if (orgVenues.success && orgVenues.data && orgVenues.data.length > 0) {
          const v = orgVenues.data[0];
          setVenue(v);
          await loadReport(v.venueId, startDate, endDate);
        }
      } catch (err) {
        console.error('Failed to load reports:', err);
      } finally {
        setLoading(false);
      }
    }
    if (orgId) {
      loadData();
      loadEntitlements(orgId);
    }
  }, [orgId, startDate, endDate, loadEntitlements]);

  const loadReport = async (venueId: number, start: string, end: string) => {
    const res = await venueApi.getVenueReport(venueId, start, end);
    if (res.success && res.data) {
      setReport(res.data);
    }
  };

  return (
    <div className="px-3.5 sm:px-6 md:p-8 pt-3 md:pt-8 pb-28 md:pb-12 max-w-7xl mx-auto space-y-3.5 sm:space-y-5 animate-in fade-in duration-300">
      {/* Unified Hero + Date Range + 4-Column Inline Telemetry Card */}
      <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-5 pt-4 pb-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[16px] sm:text-xl font-black tracking-tight text-foreground leading-tight whitespace-nowrap">
                  Venue Analytics
                </h1>
                <p className="text-[11px] sm:text-xs font-semibold text-foreground/55 truncate mt-0.5">
                  Occupancy, demand &amp; collections
                </p>
              </div>
            </div>

            {!hasAdvancedAnalytics && (
              <span className="md:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25 shrink-0">
                <Crown className="w-3 h-3" />
                <span>Pro</span>
              </span>
            )}
          </div>

          {/* Compact 2-Column Date Range Picker */}
          <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:min-w-[290px]">
            <label className="px-2.5 py-1.5 rounded-xl bg-surface/75 border border-border/70 flex flex-col gap-0.5 min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-foreground/50">
                From
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-[11px] font-mono font-bold text-foreground outline-none cursor-pointer w-full min-w-0"
              />
            </label>
            <label className="px-2.5 py-1.5 rounded-xl bg-surface/75 border border-border/70 flex flex-col gap-0.5 min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-foreground/50">
                To
              </span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-[11px] font-mono font-bold text-foreground outline-none cursor-pointer w-full min-w-0"
              />
            </label>
          </div>
        </div>

        {/* 4-Column Inline Telemetry Strip */}
        <div className="grid grid-cols-4 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div className="text-[13px] sm:text-lg font-black text-emerald-600 dark:text-emerald-400 leading-none tabular-nums truncate">
              ₹{(report?.totalRevenue ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Revenue
            </div>
          </div>

          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div className="text-[13px] sm:text-lg font-black text-amber-600 dark:text-amber-400 leading-none tabular-nums truncate">
              ₹{(report?.pendingRevenue ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Pending
            </div>
          </div>

          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div className="text-[13px] sm:text-lg font-black text-foreground leading-none tabular-nums">
              {report?.totalBookings ?? 0}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Bookings
            </div>
          </div>

          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div className="text-[13px] sm:text-lg font-black text-primary leading-none tabular-nums">
              {report?.averageUtilizationPercentage ?? 0}%
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Util.
            </div>
          </div>
        </div>
      </div>

      {/* Sleek Compact Pro Upgrade Strip */}
      {!hasAdvancedAnalytics && (
        <div className="rounded-[20px] bg-amber-500/[0.08] border border-amber-500/25 px-3.5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Crown className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-black text-foreground leading-tight truncate">
                Unlock Advanced Analytics
              </h3>
              <p className="text-[10.5px] font-medium text-foreground/60 truncate mt-0.5">
                Heatmaps, channel attribution &amp; exports
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              openFeaturePaywall(
                orgId,
                'VENUE_ADVANCED_ANALYTICS',
                'Advanced Revenue & Utilization Analytics',
                'Track court occupancy percentages, sport revenue attribution, and treasury ledger exports.'
              )
            }
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:brightness-110 text-white font-bold text-[11px] active:scale-95 transition-all shrink-0 cursor-pointer shadow-xs"
          >
            Upgrade
          </button>
        </div>
      )}

      {/* Sport Share & Source Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sport Distribution */}
        <div className="p-4 sm:p-5 rounded-[22px] bg-card border border-border/80 shadow-xs space-y-3.5">
          <h3 className="text-xs sm:text-sm font-black text-foreground flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" /> Bookings by Sport
          </h3>

          {report?.bookingsBySport && Object.keys(report.bookingsBySport).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(report.bookingsBySport).map(([sport, count]) => {
                const total = report.totalBookings || 1;
                const pct = Math.round((Number(count) / total) * 100);
                return (
                  <div key={sport} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-foreground">{sport}</span>
                      <span className="text-muted-foreground font-mono text-[11px]">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground py-6 text-center rounded-xl bg-surface/60 border border-border/60">
              No sport booking data in this period.
            </div>
          )}
        </div>

        {/* Source Distribution */}
        <div className="p-4 sm:p-5 rounded-[22px] bg-card border border-border/80 shadow-xs space-y-3.5">
          <h3 className="text-xs sm:text-sm font-black text-foreground flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-primary" /> Booking Channels
          </h3>

          {report?.bookingsBySource && Object.keys(report.bookingsBySource).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(report.bookingsBySource).map(([src, count]) => {
                const total = report.totalBookings || 1;
                const pct = Math.round((Number(count) / total) * 100);
                return (
                  <div key={src} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-foreground">{src.replace(/_/g, ' ')}</span>
                      <span className="text-muted-foreground font-mono text-[11px]">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full bg-sky-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground py-6 text-center rounded-xl bg-surface/60 border border-border/60">
              No channel distribution data in this period.
            </div>
          )}
        </div>
      </div>

      {/* Facility Performance Matrix (Cards on Mobile, Table on Desktop) */}
      <div className="rounded-[22px] bg-card border border-border/80 shadow-xs p-4 sm:p-6 space-y-4">
        <h3 className="text-xs sm:text-sm font-black text-foreground flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" /> Facility Performance Matrix
        </h3>

        {!report?.facilityPerformances || report.facilityPerformances.length === 0 ? (
          <div className="text-xs text-muted-foreground py-6 text-center rounded-xl bg-surface/60 border border-border/60">
            No facility performance data recorded for this date range.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="grid grid-cols-1 gap-2.5 sm:hidden">
              {report.facilityPerformances.map((fac) => (
                <div
                  key={fac.facilityId}
                  className="p-3.5 rounded-2xl bg-surface/70 border border-border/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-foreground truncate">{fac.facilityName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-primary/12 border border-primary/25 text-primary font-mono font-black text-[10px] shrink-0">
                      {fac.utilizationPercentage}% util
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-border/60">
                    <span className="text-muted-foreground font-semibold">
                      {fac.totalBookings} bookings
                    </span>
                    <span className="font-mono font-black text-foreground">
                      ₹{fac.revenue.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="p-3 font-black uppercase tracking-wider">Facility Name</th>
                    <th className="p-3 font-black uppercase tracking-wider">Total Bookings</th>
                    <th className="p-3 font-black uppercase tracking-wider">Total Revenue</th>
                    <th className="p-3 font-black uppercase tracking-wider text-right">Utilization %</th>
                  </tr>
                </thead>
                <tbody>
                  {report.facilityPerformances.map((fac) => (
                    <tr key={fac.facilityId} className="border-b border-border/50 hover:bg-surface/40 transition-colors">
                      <td className="p-3 font-bold text-foreground">{fac.facilityName}</td>
                      <td className="p-3 text-muted-foreground font-mono">{fac.totalBookings}</td>
                      <td className="p-3 font-bold font-mono text-foreground">₹{fac.revenue.toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right">
                        <span className="px-2.5 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary font-mono font-bold">
                          {fac.utilizationPercentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
