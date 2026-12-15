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
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6 pb-24">
      {/* Compact Full-Width Editorial Header & Date Range Card */}
      <div className="rounded-[22px] bg-card border border-border/80 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between md:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-[9.5px] font-black text-primary tracking-wider uppercase">
                <TrendingUp className="w-3 h-3" />
                <span>Venue Analytics</span>
              </span>
              {!hasAdvancedAnalytics && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25">
                  <Crown className="w-3 h-3" />
                  <span>Pro</span>
                </span>
              )}
            </div>

            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-foreground leading-tight">
              Revenue &amp; Utilization
            </h1>
            <p className="text-[11.5px] sm:text-xs text-muted-foreground leading-relaxed">
              Track court occupancy, sport demand, and treasury collections.
            </p>
          </div>

          {/* Overflow-Free 2-Column Date Range Picker */}
          <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:min-w-[300px]">
            <label className="px-2.5 py-1.5 rounded-xl bg-surface/75 border border-border/70 flex flex-col gap-0.5 min-w-0">
              <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">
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
              <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">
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
      </div>

      {/* Compact Pro Upgrade Banner */}
      {!hasAdvancedAnalytics && (
        <div className="rounded-[20px] bg-card border border-amber-500/30 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
              <Crown className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-foreground leading-snug">
                Unlock Advanced Analytics
              </h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                Get court utilization heatmaps, channel attribution &amp; financial exports.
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
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:brightness-110 text-black font-black text-xs active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            Upgrade Plan
          </button>
        </div>
      )}

      {/* Compact 2x2 (Mobile) / 4-Col (Desktop) KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3.5 sm:p-5 rounded-[20px] bg-card border border-border/80 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10.5px] font-black text-muted-foreground uppercase tracking-wider truncate">
              Total Revenue
            </span>
            <span className="w-6 h-6 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <IndianRupee className="w-3 h-3" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-foreground tracking-tight">
            ₹{(report?.totalRevenue ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[10px] sm:text-xs text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            <span className="truncate">₹{(report?.paidRevenue ?? 0).toLocaleString('en-IN')} Paid</span>
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-[20px] bg-card border border-border/80 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10.5px] font-black text-muted-foreground uppercase tracking-wider truncate">
              Pending
            </span>
            <span className="w-6 h-6 rounded-lg bg-amber-500/12 border border-amber-500/25 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-3 h-3" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-amber-700 dark:text-amber-400 tracking-tight">
            ₹{(report?.pendingRevenue ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[10px] sm:text-xs text-muted-foreground truncate">
            Unpaid court fees
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-[20px] bg-card border border-border/80 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10.5px] font-black text-muted-foreground uppercase tracking-wider truncate">
              Bookings
            </span>
            <span className="w-6 h-6 rounded-lg bg-primary/12 border border-primary/25 text-primary flex items-center justify-center shrink-0">
              <ClipboardList className="w-3 h-3" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-foreground tracking-tight">
            {report?.totalBookings ?? 0}
          </div>
          <div className="text-[10px] sm:text-xs text-muted-foreground truncate">
            {report?.confirmedBookings ?? 0} Confirmed · {report?.cancelledBookings ?? 0} Cancelled
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-[20px] bg-card border border-border/80 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10.5px] font-black text-muted-foreground uppercase tracking-wider truncate">
              Utilization
            </span>
            <span className="w-6 h-6 rounded-lg bg-sky-500/12 border border-sky-500/25 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
              <BarChart3 className="w-3 h-3" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-primary tracking-tight">
            {report?.averageUtilizationPercentage ?? 0}%
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, report?.averageUtilizationPercentage ?? 0)}%` }}
            />
          </div>
        </div>
      </div>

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
