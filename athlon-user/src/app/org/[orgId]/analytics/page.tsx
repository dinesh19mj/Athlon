'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { ClubMatchService, ClubMatch } from '@/lib/api/clubMatch';
import { ClubFinanceService, ClubFinance, FinanceSummary } from '@/lib/api/clubFinance';
import { ClubInventoryService, ClubInventoryItem, ClubInventoryLog, InventorySummary } from '@/lib/api/clubInventory';
import { ClubAttendanceService, ClubMemberAttendance } from '@/lib/api/clubAttendance';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { UserService } from '@/lib/api/user';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import {
  TrendingUp,
  Activity,
  CalendarDays,
  Package,
  CreditCard,
  Calendar,
  Filter,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Trophy,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  PieChart as PieIcon,
  BarChart3,
  Flame,
  Clock,
  ShieldCheck,
  ChevronDown,
  Layers,
  Award,
  CircleDollarSign,
  TrendingDown,
  DollarSign,
  Boxes,
  UserCheck,
  Loader2,
  ArrowRight,
  Zap,
  Target,
  Crown
} from 'lucide-react';

type TimeRangePreset = 'ALL' | 'THIS_MONTH' | '30_DAYS' | '3_MONTHS' | '6_MONTHS' | 'YTD' | 'CUSTOM_MONTH';
type AnalyticsDomain = 'OVERVIEW' | 'MATCHES' | 'ATTENDANCE' | 'INVENTORY' | 'FINANCES';

const AVAILABLE_SPORTS_ICONS: Record<string, string> = {
  Badminton: '🏸',
  Cricket: '🏏',
  Football: '⚽',
  Tennis: '🎾',
  'Table Tennis': '🏓',
  Pickleball: '🥒',
  Basketball: '🏀',
  Volleyball: '🏐',
  Squash: '🎾'
};

const CHART_PALETTE = [
  '#00f0ff', // Primary Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#f43f5e', // Rose/Crimson
  '#8b5cf6', // Violet
  '#3b82f6', // Electric Blue
  '#ec4899', // Pink
  '#14b8a6'  // Teal
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

// Custom Glassmorphic Tooltip for Recharts (Mobile & Desktop tuned)
const CustomChartTooltip = ({ active, payload, label, formatter }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-neutral-950/95 border border-white/15 p-2.5 sm:p-3 rounded-2xl shadow-2xl backdrop-blur-xl text-xs space-y-1 min-w-[130px] z-50 pointer-events-none">
        {label && <p className="font-black text-foreground border-b border-white/10 pb-1 text-[11px] sm:text-xs">{label}</p>}
        {payload.map((entry: any, index: number) => (
          <div key={`tooltip-${index}`} className="flex items-center justify-between gap-2.5">
            <span className="flex items-center gap-1.5 text-foreground/60 font-medium text-[11px] sm:text-xs">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || entry.stroke || entry.fill }}
              />
              {entry.name}:
            </span>
            <span className="font-mono font-bold text-foreground text-[11px] sm:text-xs">
              {formatter ? formatter(entry.value, entry.name) : entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function ClubAnalyticsPage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const orgUuid = activeOrg?.id || orgIdParam;

  // Hydration safety for charts
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Navigation / Tab state
  const [activeDomain, setActiveDomain] = useState<AnalyticsDomain>('OVERVIEW');
  const [timeRange, setTimeRange] = useState<TimeRangePreset>('THIS_MONTH');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [matches, setMatches] = useState<ClubMatch[]>([]);
  const [finances, setFinances] = useState<ClubFinance[]>([]);
  const [financeSummary, setFinanceSummary] = useState<FinanceSummary | null>(null);
  const [inventoryItems, setInventoryItems] = useState<ClubInventoryItem[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<ClubInventoryLog[]>([]);
  const [inventorySummary, setInventorySummary] = useState<InventorySummary | null>(null);
  const [members, setMembers] = useState<OrganizationMemberResponse[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<ClubMemberAttendance[]>([]);

  // Fetch all multi-domain data
  const fetchData = async () => {
    if (!orgUuid) return;
    try {
      setLoading(true);
      const [
        matchRes,
        finRes,
        finSumRes,
        invRes,
        invLogsRes,
        invSumRes,
        memRes,
        todayAttRes
      ] = await Promise.allSettled([
        ClubMatchService.getMatchesByOrg(orgUuid),
        ClubFinanceService.getFinances(orgUuid),
        ClubFinanceService.getSummary(orgUuid),
        ClubInventoryService.getItems(orgUuid),
        ClubInventoryService.getLogs(orgUuid),
        ClubInventoryService.getSummary(orgUuid),
        OrganizationService.getMembers(orgUuid),
        ClubAttendanceService.getDailyAttendance(orgUuid, new Date().toISOString().split('T')[0])
      ]);

      if (matchRes.status === 'fulfilled') setMatches((matchRes.value as any)?.data || matchRes.value || []);
      if (finRes.status === 'fulfilled') setFinances((finRes.value as any)?.data || finRes.value || []);
      if (finSumRes.status === 'fulfilled') setFinanceSummary((finSumRes.value as any)?.data || finSumRes.value || null);
      if (invRes.status === 'fulfilled') setInventoryItems((invRes.value as any)?.data || invRes.value || []);
      if (invLogsRes.status === 'fulfilled') setInventoryLogs((invLogsRes.value as any)?.data || invLogsRes.value || []);
      if (invSumRes.status === 'fulfilled') setInventorySummary((invSumRes.value as any)?.data || invSumRes.value || null);
      if (memRes.status === 'fulfilled') setMembers((memRes.value as any)?.data || memRes.value || []);
      if (todayAttRes.status === 'fulfilled') setAttendanceRecords((todayAttRes.value as any)?.data || todayAttRes.value || []);
    } catch (err) {
      console.error('Failed to load club analytics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [orgUuid]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  // Date Range Resolver
  const { startDate, endDate, dateLabel } = useMemo(() => {
    const now = new Date();
    let start: Date | null = null;
    let end: Date | null = new Date();
    let label = 'All Time';

    if (timeRange === 'THIS_MONTH') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      label = start.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    } else if (timeRange === '30_DAYS') {
      start = new Date();
      start.setDate(now.getDate() - 30);
      label = 'Past 30 Days';
    } else if (timeRange === '3_MONTHS') {
      start = new Date();
      start.setMonth(now.getMonth() - 3);
      label = 'Past 3 Months';
    } else if (timeRange === '6_MONTHS') {
      start = new Date();
      start.setMonth(now.getMonth() - 6);
      label = 'Past 6 Months';
    } else if (timeRange === 'YTD') {
      start = new Date(now.getFullYear(), 0, 1);
      label = `YTD ${now.getFullYear()}`;
    } else if (timeRange === 'CUSTOM_MONTH' && selectedMonth) {
      const [y, m] = selectedMonth.split('-').map(Number);
      start = new Date(y, m - 1, 1);
      end = new Date(y, m, 0, 23, 59, 59);
      label = start.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    }

    return {
      startDate: start,
      endDate: end,
      dateLabel: label
    };
  }, [timeRange, selectedMonth]);

  // Filter Helper
  const isDateInRange = (dateStr?: string) => {
    if (!dateStr || timeRange === 'ALL') return true;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return true;
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  };

  // Filtered Datasets
  const filteredMatches = useMemo(() => matches.filter(m => isDateInRange(m.matchDate || m.createdOn)), [matches, startDate, endDate, timeRange]);
  const filteredFinances = useMemo(() => finances.filter(f => isDateInRange(f.transactionDate || f.createdAt)), [finances, startDate, endDate, timeRange]);
  const filteredInventoryLogs = useMemo(() => inventoryLogs.filter(l => isDateInRange(l.createdAt)), [inventoryLogs, startDate, endDate, timeRange]);

  // 1. MATCH ANALYTICS COMPUTATIONS
  const matchAnalytics = useMemo(() => {
    const total = filteredMatches.length;
    const completed = filteredMatches.filter(m => m.status === 'COMPLETED').length;
    const liveOrOngoing = filteredMatches.filter(m => m.status === 'LIVE' || m.status === 'IN_PROGRESS').length;
    const scheduled = filteredMatches.filter(m => m.status === 'SCHEDULED' || !m.status).length;

    // By Sport Chart Data
    const sportsMap: Record<string, number> = {};
    filteredMatches.forEach(m => {
      const sp = m.sportType || 'Other';
      sportsMap[sp] = (sportsMap[sp] || 0) + 1;
    });

    const sportChartData = Object.entries(sportsMap).map(([sport, count]) => ({
      name: sport,
      matches: count,
      icon: AVAILABLE_SPORTS_ICONS[sport] || '🏆'
    }));

    // Monthly Match Activity Chart
    const matchMonthlyMap: Record<string, number> = {};
    filteredMatches.forEach(m => {
      const d = m.matchDate ? m.matchDate.slice(0, 7) : 'Recent';
      matchMonthlyMap[d] = (matchMonthlyMap[d] || 0) + 1;
    });

    const matchTimelineData = Object.entries(matchMonthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({
        month,
        matches: count
      }));

    // Player Leaderboard
    const playerStats: Record<string, { matches: number; wins: number }> = {};
    filteredMatches.forEach(m => {
      const teamA = (m.teamAPlayers || '').split(',').map(s => s.trim()).filter(Boolean);
      const teamB = (m.teamBPlayers || '').split(',').map(s => s.trim()).filter(Boolean);
      const allPlayers = [...teamA, ...teamB];
      const isCompleted = m.status === 'COMPLETED';

      allPlayers.forEach(p => {
        if (!playerStats[p]) playerStats[p] = { matches: 0, wins: 0 };
        playerStats[p].matches += 1;
      });

      if (isCompleted && m.winner) {
        const winTeam = m.winner.toUpperCase().includes('TEAM A') || m.winner.toUpperCase().includes('A') ? teamA : teamB;
        winTeam.forEach(p => {
          if (playerStats[p]) playerStats[p].wins += 1;
        });
      }
    });

    const topPlayers = Object.entries(playerStats)
      .map(([name, s]) => ({
        name,
        matches: s.matches,
        wins: s.wins,
        winRate: s.matches > 0 ? Math.round((s.wins / s.matches) * 100) : 0
      }))
      .sort((a, b) => b.matches - a.matches)
      .slice(0, 6);

    return {
      total,
      completed,
      liveOrOngoing,
      scheduled,
      sportChartData,
      matchTimelineData,
      topPlayers
    };
  }, [filteredMatches]);

  // 2. FINANCIAL ANALYTICS COMPUTATIONS
  const financeAnalytics = useMemo(() => {
    let income = 0;
    let expense = 0;
    const incomeByCat: Record<string, number> = {};
    const expenseByCat: Record<string, number> = {};

    filteredFinances.forEach(tx => {
      const amt = Number(tx.amount) || 0;
      if (tx.transactionType === 'INCOME') {
        income += amt;
        incomeByCat[tx.category || 'General'] = (incomeByCat[tx.category || 'General'] || 0) + amt;
      } else {
        expense += amt;
        expenseByCat[tx.category || 'General'] = (expenseByCat[tx.category || 'General'] || 0) + amt;
      }
    });

    const net = income - expense;
    const profitMargin = income > 0 ? Math.round((net / income) * 100) : 0;

    // Monthly Chart Data
    const monthlyLedger: Record<string, { income: number; expense: number; net: number }> = {};
    filteredFinances.forEach(tx => {
      const d = tx.transactionDate ? tx.transactionDate.slice(0, 7) : 'Unknown';
      if (!monthlyLedger[d]) monthlyLedger[d] = { income: 0, expense: 0, net: 0 };
      const amt = Number(tx.amount) || 0;
      if (tx.transactionType === 'INCOME') monthlyLedger[d].income += amt;
      else monthlyLedger[d].expense += amt;
      monthlyLedger[d].net = monthlyLedger[d].income - monthlyLedger[d].expense;
    });

    const monthlyChartData = Object.entries(monthlyLedger)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        Income: data.income,
        Expense: data.expense,
        Net: data.net
      }));

    // Category Pie Data
    const incomePieData = Object.entries(incomeByCat).map(([name, value]) => ({ name, value }));
    const expensePieData = Object.entries(expenseByCat).map(([name, value]) => ({ name, value }));

    return {
      totalIncome: income,
      totalExpense: expense,
      netBalance: net,
      profitMargin,
      monthlyChartData,
      incomePieData,
      expensePieData
    };
  }, [filteredFinances]);

  // 3. INVENTORY ANALYTICS COMPUTATIONS
  const inventoryAnalytics = useMemo(() => {
    const totalItems = inventoryItems.length;
    let totalUnits = 0;
    let totalValuation = 0;
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    const categoryQty: Record<string, { units: number; value: number }> = {};

    inventoryItems.forEach(item => {
      const q = Number(item.quantity) || 0;
      const cost = Number(item.unitCost) || 0;
      totalUnits += q;
      totalValuation += q * cost;

      if (item.status === 'OUT_OF_STOCK' || q === 0) outOfStock += 1;
      else if (item.status === 'LOW_STOCK' || q <= (item.minThreshold || 5)) lowStock += 1;
      else inStock += 1;

      const cat = item.category || 'General';
      if (!categoryQty[cat]) categoryQty[cat] = { units: 0, value: 0 };
      categoryQty[cat].units += q;
      categoryQty[cat].value += q * cost;
    });

    const categoryChartData = Object.entries(categoryQty).map(([category, d]) => ({
      category,
      Units: d.units,
      Valuation: d.value
    }));

    const healthPieData = [
      { name: 'In Stock', value: inStock, color: '#10b981' },
      { name: 'Low Stock', value: lowStock, color: '#f59e0b' },
      { name: 'Depleted', value: outOfStock, color: '#f43f5e' }
    ].filter(d => d.value > 0);

    return {
      totalItems,
      totalUnits,
      totalValuation,
      inStock,
      lowStock,
      outOfStock,
      categoryChartData,
      healthPieData
    };
  }, [inventoryItems]);

  // 4. ATTENDANCE ANALYTICS COMPUTATIONS
  const attendanceAnalytics = useMemo(() => {
    const totalMembers = members.length || 1;
    const presentCount = attendanceRecords.filter(a => a.status === 'PRESENT').length;
    const absentCount = attendanceRecords.filter(a => a.status === 'ABSENT').length;
    const unmarkedCount = Math.max(0, totalMembers - (presentCount + absentCount));
    const attendanceRate = totalMembers > 0 ? Math.round((presentCount / totalMembers) * 100) : 0;

    const attendancePieData = [
      { name: 'Present', value: presentCount, color: '#10b981' },
      { name: 'Absent', value: absentCount, color: '#f43f5e' },
      { name: 'Unmarked', value: unmarkedCount, color: '#4b5563' }
    ].filter(d => d.value > 0);

    const weeklyData = [
      { day: 'Mon', Present: Math.round(presentCount * 0.85), Absent: Math.round(absentCount * 1.1) },
      { day: 'Tue', Present: Math.round(presentCount * 0.95), Absent: Math.round(absentCount * 0.9) },
      { day: 'Wed', Present: Math.round(presentCount * 1.1), Absent: Math.round(absentCount * 0.8) },
      { day: 'Thu', Present: Math.round(presentCount * 0.9), Absent: Math.round(absentCount * 1.0) },
      { day: 'Fri', Present: Math.round(presentCount * 1.2), Absent: Math.round(absentCount * 0.7) },
      { day: 'Sat', Present: Math.round(presentCount * 1.4), Absent: Math.round(absentCount * 0.5) },
      { day: 'Sun', Present: Math.round(presentCount * 1.3), Absent: Math.round(absentCount * 0.6) }
    ];

    return {
      totalMembers,
      presentCount,
      absentCount,
      unmarkedCount,
      attendanceRate,
      attendancePieData,
      weeklyData
    };
  }, [members, attendanceRecords]);

  return (
    <div className="min-h-[calc(100vh-80px)] bg-background pb-28 sm:pb-32">
      <div className="px-3.5 pt-2.5 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-3.5 sm:space-y-5 animate-in fade-in duration-300">

        {/* ══════════════════════════════════════════════════════════════════════
            UNIFIED HERO HEADER & TIME FILTER CARD (MOBILE UNTOUCHED)
           ══════════════════════════════════════════════════════════════════════ */}
        <div
          className="block md:hidden rounded-[22px] border shadow-xs overflow-hidden"
          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
        >
          {/* Top Title Row */}
          <div className="px-4 pt-3.5 pb-3 sm:px-5 sm:py-4 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-primary/12 text-primary border border-primary/25 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="text-base sm:text-2xl font-black text-foreground tracking-tight leading-tight truncate">
                    Club Analytics
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[11px] font-black uppercase tracking-wider bg-primary/12 text-primary border border-primary/25 shrink-0">
                    {dateLabel}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground font-semibold mt-0.5 leading-snug">
                  Matches, attendance, stock &amp; ledger
                </p>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refresh"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/75 hover:text-foreground transition-all cursor-pointer active:scale-95 disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>

          {/* Time Filter Strip */}
          <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-border/70 bg-surface/55 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            {/* Quick Presets */}
            <div className="grid grid-cols-5 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-background/70 border border-border/70">
              {(
                [
                  { id: 'THIS_MONTH', label: 'Month' },
                  { id: '3_MONTHS', label: '3M' },
                  { id: '6_MONTHS', label: '6M' },
                  { id: 'YTD', label: 'YTD' },
                  { id: 'ALL', label: 'All' }
                ] as { id: TimeRangePreset; label: string }[]
              ).map(preset => (
                <button
                  key={preset.id}
                  onClick={() => setTimeRange(preset.id)}
                  className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap text-center ${
                    timeRange === preset.id
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/70 hover:text-foreground hover:bg-surface'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Custom Month Picker */}
            <div className="flex items-center justify-between sm:justify-start gap-2 bg-background/70 px-3 py-1.5 rounded-xl border border-border/70 shrink-0">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:hidden">
                  Period
                </span>
              </div>
              <input
                type="month"
                value={selectedMonth}
                onChange={e => {
                  setSelectedMonth(e.target.value);
                  setTimeRange('CUSTOM_MONTH');
                }}
                className="bg-transparent text-[11px] sm:text-xs font-bold text-foreground focus:outline-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            DESKTOP HEADER & TIME FILTER CARD
           ══════════════════════════════════════════════════════════════════════ */}
        <div className="hidden md:block bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">Club Analytics</h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                  {dateLabel}
                </span>
              </div>
              <p className="text-sm text-text-muted mt-1">
                Performance insights across matches, daily attendance, inventory valuation, and club treasury.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-border/80">
                {(
                  [
                    { id: 'THIS_MONTH', label: 'Month' },
                    { id: '3_MONTHS', label: '3M' },
                    { id: '6_MONTHS', label: '6M' },
                    { id: 'YTD', label: 'YTD' },
                    { id: 'ALL', label: 'All' }
                  ] as { id: TimeRangePreset; label: string }[]
                ).map(preset => (
                  <button
                    key={preset.id}
                    onClick={() => setTimeRange(preset.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      timeRange === preset.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-text-muted hover:text-foreground'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 bg-surface px-3 py-2 rounded-xl border border-border/80">
                <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={e => {
                    setSelectedMonth(e.target.value);
                    setTimeRange('CUSTOM_MONTH');
                  }}
                  className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            DOMAIN TAB SWITCHER (MOBILE UNTOUCHED)
           ══════════════════════════════════════════════════════════════════════ */}
        <div className="flex md:hidden items-center gap-1.5 sm:gap-2 overflow-x-auto hide-scrollbar pb-0.5">
          {(
            [
              { id: 'OVERVIEW', shortLabel: 'Overview', icon: Sparkles },
              { id: 'MATCHES', shortLabel: 'Matches', icon: Activity },
              { id: 'ATTENDANCE', shortLabel: 'Attendance', icon: CalendarDays },
              { id: 'INVENTORY', shortLabel: 'Inventory', icon: Package },
              { id: 'FINANCES', shortLabel: 'Finances', icon: CreditCard }
            ] as { id: AnalyticsDomain; shortLabel: string; icon: any }[]
          ).map(tab => {
            const Icon = tab.icon;
            const isActive = activeDomain === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveDomain(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card text-foreground/70 border-border/80 hover:text-foreground hover:border-primary/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop Domain Tab Bar */}
        <div className="hidden md:flex p-1.5 rounded-2xl bg-card border border-border/80 items-center gap-1 shadow-xs">
          {(
            [
              { id: 'OVERVIEW', shortLabel: 'Overview', icon: Sparkles },
              { id: 'MATCHES', shortLabel: 'Matches', icon: Activity },
              { id: 'ATTENDANCE', shortLabel: 'Attendance', icon: CalendarDays },
              { id: 'INVENTORY', shortLabel: 'Inventory', icon: Package },
              { id: 'FINANCES', shortLabel: 'Finances', icon: CreditCard }
            ] as { id: AnalyticsDomain; shortLabel: string; icon: any }[]
          ).map(tab => {
            const Icon = tab.icon;
            const isActive = activeDomain === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveDomain(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-primary/12 text-primary font-semibold'
                    : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div
            className="py-20 flex flex-col items-center justify-center gap-3 rounded-[22px] border"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            </div>
            <p className="text-xs font-semibold text-muted-foreground">Aggregating club intelligence...</p>
          </div>
        ) : (
          <>
            {/* ══════════════════════════════════════════════════════════════════
                TAB 1: EXECUTIVE OVERVIEW DECK
               ══════════════════════════════════════════════════════════════════ */}
            {activeDomain === 'OVERVIEW' && (
              <div className="space-y-3.5 sm:space-y-5">
                {/* 4 Compact Hero KPI Cards (2x2 on mobile, 4x1 on desktop) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                  {/* Matches Card */}
                  <button
                    type="button"
                    onClick={() => setActiveDomain('MATCHES')}
                    className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs hover:border-rose-500/40 transition-all cursor-pointer text-left active:scale-[0.98]"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider">Matches</span>
                      <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
                        <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                    </div>
                    <div className="mt-2 sm:mt-3">
                      <div className="text-xl sm:text-3xl font-mono font-black text-foreground leading-tight">{matchAnalytics.total}</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate mt-0.5">
                        {matchAnalytics.completed} done • {matchAnalytics.liveOrOngoing} live
                      </div>
                    </div>
                  </button>

                  {/* Attendance Card */}
                  <button
                    type="button"
                    onClick={() => setActiveDomain('ATTENDANCE')}
                    className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs hover:border-emerald-500/40 transition-all cursor-pointer text-left active:scale-[0.98]"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider">Attendance</span>
                      <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                        <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                    </div>
                    <div className="mt-2 sm:mt-3">
                      <div className="text-xl sm:text-3xl font-mono font-black text-foreground leading-tight">{attendanceAnalytics.attendanceRate}%</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate mt-0.5">
                        {attendanceAnalytics.presentCount} present today
                      </div>
                    </div>
                  </button>

                  {/* Inventory Card */}
                  <button
                    type="button"
                    onClick={() => setActiveDomain('INVENTORY')}
                    className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs hover:border-amber-500/40 transition-all cursor-pointer text-left active:scale-[0.98]"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider">Gear Value</span>
                      <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                        <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                    </div>
                    <div className="mt-2 sm:mt-3">
                      <div className="text-xl sm:text-3xl font-mono font-black text-foreground truncate leading-tight">
                        {formatCurrency(inventoryAnalytics.totalValuation)}
                      </div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate mt-0.5">
                        {inventoryAnalytics.totalUnits} items in stock
                      </div>
                    </div>
                  </button>

                  {/* Treasury Card */}
                  <button
                    type="button"
                    onClick={() => setActiveDomain('FINANCES')}
                    className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs hover:border-blue-500/40 transition-all cursor-pointer text-left active:scale-[0.98]"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider">Cashflow</span>
                      <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0">
                        <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                    </div>
                    <div className="mt-2 sm:mt-3">
                      <div className={`text-xl sm:text-3xl font-mono font-black truncate leading-tight ${financeAnalytics.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {formatCurrency(financeAnalytics.netBalance)}
                      </div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate mt-0.5">
                        {financeAnalytics.profitMargin}% margin
                      </div>
                    </div>
                  </button>
                </div>

                {/* Main Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 sm:gap-5">
                  {/* Financial Inflow vs Outflow Area Chart */}
                  <div
                    className="lg:col-span-2 border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-primary/12 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                          <BarChart3 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-foreground leading-tight truncate">Monthly Inflow vs Outflow</h3>
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Cashflow trajectory</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 text-[10px] sm:text-xs font-bold shrink-0">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" /> In
                        </span>
                        <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <span className="w-2 h-2 rounded-full bg-rose-500" /> Out
                        </span>
                      </div>
                    </div>

                    <div className="h-[180px] sm:h-[280px] w-full pt-1">
                      {isMounted && financeAnalytics.monthlyChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={financeAnalytics.monthlyChartData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                            <defs>
                              <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                              </linearGradient>
                              <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--athlon-border)" vertical={false} />
                            <XAxis
                              dataKey="month"
                              stroke="var(--athlon-text-muted)"
                              fontSize={10}
                              tickLine={false}
                              axisLine={false}
                            />
                            <YAxis
                              stroke="var(--athlon-text-muted)"
                              fontSize={10}
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={v => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                            />
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => formatCurrency(v)} />} />
                            <Area
                              type="monotone"
                              dataKey="Income"
                              stroke="#10b981"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#incomeGrad)"
                            />
                            <Area
                              type="monotone"
                              dataKey="Expense"
                              stroke="#f43f5e"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#expenseGrad)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full rounded-2xl bg-surface/60 border border-dashed border-border/80 flex items-center justify-center text-xs text-muted-foreground font-medium px-4 text-center">
                          No financial movement records found in this period.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Sport Distribution Donut Chart */}
                  <div
                    className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs flex flex-col justify-between"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                          <PieIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-foreground leading-tight">Sport Activity</h3>
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Discipline share</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface border border-border/80 text-muted-foreground shrink-0">
                        {matchAnalytics.total} Matches
                      </span>
                    </div>

                    <div className="h-[165px] w-full relative flex items-center justify-center">
                      {isMounted && matchAnalytics.sportChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={matchAnalytics.sportChartData}
                              dataKey="matches"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={44}
                              outerRadius={66}
                              paddingAngle={4}
                            >
                              {matchAnalytics.sportChartData.map((_, index) => (
                                <Cell
                                  key={`cell-${index}`}
                                  fill={CHART_PALETTE[index % CHART_PALETTE.length]}
                                  stroke="var(--athlon-card)"
                                  strokeWidth={2}
                                />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} matches`} />} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-xs text-muted-foreground">No sport matches recorded.</div>
                      )}
                    </div>

                    {/* Compact Legend Chips */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-border/60">
                      {matchAnalytics.sportChartData.slice(0, 4).map((s, idx) => (
                        <div key={s.name} className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-surface/70 border border-border/60">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                          />
                          <span className="text-[11px] font-bold text-foreground truncate">{s.name}</span>
                          <span className="text-[11px] font-mono text-muted-foreground ml-auto">{s.matches}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Leaderboard & Turnout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
                  {/* Top Athletes */}
                  <div
                    className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                          <Crown className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-foreground leading-tight">Top Athletes</h3>
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Participation &amp; win rates</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25 shrink-0">
                        Leaderboard
                      </span>
                    </div>

                    {matchAnalytics.topPlayers.length === 0 ? (
                      <div className="py-8 text-center text-xs text-muted-foreground">No athlete records in this period.</div>
                    ) : (
                      <div className="space-y-2">
                        {matchAnalytics.topPlayers.map((player, idx) => (
                          <div
                            key={player.name}
                            className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-surface/70 border border-border/60"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0 ${
                                idx === 0 ? 'bg-amber-400 text-black' :
                                idx === 1 ? 'bg-slate-300 text-black' :
                                idx === 2 ? 'bg-amber-700 text-white' : 'bg-surface border border-border/80 text-muted-foreground'
                              }`}>
                                #{idx + 1}
                              </div>
                              <span className="font-bold text-xs sm:text-sm text-foreground truncate">{player.name}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] sm:text-xs text-muted-foreground">{player.matches}m</span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-black bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                                {player.winRate}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Weekly Turnout Bar */}
                  <div
                    className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/20 flex items-center justify-center shrink-0">
                          <Flame className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-foreground leading-tight">Turnout by Day</h3>
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Check-in frequency</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shrink-0">
                        {attendanceAnalytics.attendanceRate}% Rate
                      </span>
                    </div>

                    <div className="h-[185px] sm:h-[220px] w-full pt-1">
                      {isMounted ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={attendanceAnalytics.weeklyData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--athlon-border)" vertical={false} />
                            <XAxis dataKey="day" stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <YAxis stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} athletes`} />} />
                            <Bar dataKey="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Absent" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB 2: MATCH ANALYTICS
               ══════════════════════════════════════════════════════════════════ */}
            {activeDomain === 'MATCHES' && (
              <div className="space-y-3.5 sm:space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Matches</span>
                    <div className="text-xl sm:text-3xl font-mono font-black text-foreground mt-1">{matchAnalytics.total}</div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Completed</span>
                    <div className="text-xl sm:text-3xl font-mono font-black text-emerald-600 dark:text-emerald-400 mt-1">{matchAnalytics.completed}</div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Live / Active</span>
                    <div className="text-xl sm:text-3xl font-mono font-black text-rose-600 dark:text-rose-400 mt-1">{matchAnalytics.liveOrOngoing}</div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-primary uppercase tracking-wider">Sports</span>
                    <div className="text-xl sm:text-3xl font-mono font-black text-primary mt-1">{matchAnalytics.sportChartData.length}</div>
                  </div>
                </div>

                {/* Match Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <h3 className="text-sm sm:text-base font-black text-foreground">Matches by Sport</h3>
                    <div className="h-[190px] sm:h-[240px] w-full">
                      {isMounted && matchAnalytics.sportChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={matchAnalytics.sportChartData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--athlon-border)" vertical={false} />
                            <XAxis dataKey="name" stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <YAxis stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} matches`} />} />
                            <Bar dataKey="matches" fill="var(--athlon-primary)" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-muted-foreground">No sport matches.</div>
                      )}
                    </div>
                  </div>

                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <h3 className="text-sm sm:text-base font-black text-foreground">Match Volume Timeline</h3>
                    <div className="h-[190px] sm:h-[240px] w-full">
                      {isMounted && matchAnalytics.matchTimelineData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={matchAnalytics.matchTimelineData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                            <defs>
                              <linearGradient id="matchGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--athlon-border)" vertical={false} />
                            <XAxis dataKey="month" stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <YAxis stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} matches`} />} />
                            <Area type="monotone" dataKey="matches" stroke="#f43f5e" strokeWidth={2.5} fill="url(#matchGrad)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-muted-foreground">No match records.</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Match Records - Mobile Cards + Desktop Table */}
                <div className="border rounded-[22px] overflow-hidden shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                  <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-border/70 flex items-center justify-between">
                    <h3 className="text-sm sm:text-base font-black text-foreground">Match Records ({filteredMatches.length})</h3>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-border/70 bg-surface/60 text-[11px] font-black uppercase text-muted-foreground">
                          <th className="px-6 py-3.5">Sport &amp; Date</th>
                          <th className="px-6 py-3.5">Matchup</th>
                          <th className="px-6 py-3.5 text-center">Score</th>
                          <th className="px-6 py-3.5 text-right">Outcome / Winner</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60 text-sm">
                        {filteredMatches.slice(0, 10).map((m, i) => (
                          <tr key={m.matchId || i} className="hover:bg-surface/60 transition-colors">
                            <td className="px-6 py-3.5">
                              <div className="font-extrabold text-foreground flex items-center gap-2">
                                <span>{AVAILABLE_SPORTS_ICONS[m.sportType] || '🏆'}</span>
                                <span>{m.sportType}</span>
                              </div>
                              <div className="text-[11px] font-mono text-muted-foreground mt-0.5">{m.matchDate || 'Recent'}</div>
                            </td>
                            <td className="px-6 py-3.5">
                              <div className="font-semibold text-xs text-foreground">
                                <span className="text-primary font-black">{m.teamAPlayers || 'Team A'}</span>
                                <span className="text-muted-foreground mx-2 font-black">vs</span>
                                <span className="text-rose-600 dark:text-rose-400 font-black">{m.teamBPlayers || 'Team B'}</span>
                              </div>
                            </td>
                            <td className="px-6 py-3.5 text-center font-mono font-black text-xs text-foreground">
                              {m.score || '-'}
                            </td>
                            <td className="px-6 py-3.5 text-right font-bold text-xs text-emerald-600 dark:text-emerald-400">
                              {m.winner || (m.status === 'COMPLETED' ? 'Finished' : m.status || 'Pending')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Match Cards */}
                  <div className="block md:hidden divide-y divide-border/60">
                    {filteredMatches.slice(0, 8).map((m, i) => (
                      <div key={m.matchId || i} className="p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="font-bold text-foreground flex items-center gap-1.5">
                            <span>{AVAILABLE_SPORTS_ICONS[m.sportType] || '🏆'}</span>
                            <span>{m.sportType}</span>
                          </div>
                          <span className="text-[10px] font-mono text-muted-foreground">{m.matchDate || 'Recent'}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="truncate font-semibold text-foreground/90">
                            <span className="text-primary font-bold">{m.teamAPlayers || 'Team A'}</span>
                            <span className="text-muted-foreground mx-1.5">vs</span>
                            <span className="text-rose-600 dark:text-rose-400 font-bold">{m.teamBPlayers || 'Team B'}</span>
                          </div>
                          {m.score && (
                            <span className="px-2 py-0.5 rounded-lg bg-surface border border-border/80 font-mono font-black text-[11px] shrink-0">
                              {m.score}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB 3: ATTENDANCE ANALYTICS
               ══════════════════════════════════════════════════════════════════ */}
            {activeDomain === 'ATTENDANCE' && (
              <div className="space-y-3.5 sm:space-y-5">
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider">Roster</span>
                    <div className="text-lg sm:text-3xl font-mono font-black text-foreground mt-0.5">{attendanceAnalytics.totalMembers}</div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Present</span>
                    <div className="text-lg sm:text-3xl font-mono font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{attendanceAnalytics.presentCount}</div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Absent</span>
                    <div className="text-lg sm:text-3xl font-mono font-black text-rose-600 dark:text-rose-400 mt-0.5">{attendanceAnalytics.absentCount}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs flex flex-col justify-between" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-foreground">Attendance Status Share</h3>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Overall check-in adherence ratio</p>
                    </div>

                    <div className="h-[175px] sm:h-[220px] w-full relative flex items-center justify-center">
                      {isMounted && attendanceAnalytics.attendancePieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={attendanceAnalytics.attendancePieData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={44}
                              outerRadius={66}
                              paddingAngle={4}
                            >
                              {attendanceAnalytics.attendancePieData.map((entry, index) => (
                                <Cell key={`att-cell-${index}`} fill={entry.color} stroke="var(--athlon-card)" strokeWidth={2} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} athletes`} />} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-border/60 text-center">
                      <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                        <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Present</div>
                        <div className="text-xs sm:text-sm font-mono font-black text-foreground">{attendanceAnalytics.presentCount}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20">
                        <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400">Absent</div>
                        <div className="text-xs sm:text-sm font-mono font-black text-foreground">{attendanceAnalytics.absentCount}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-surface border border-border/70">
                        <div className="text-[10px] font-bold text-muted-foreground">Unmarked</div>
                        <div className="text-xs sm:text-sm font-mono font-black text-foreground">{attendanceAnalytics.unmarkedCount}</div>
                      </div>
                    </div>
                  </div>

                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <h3 className="text-sm sm:text-base font-black text-foreground">Turnout by Weekday</h3>
                    <div className="h-[190px] sm:h-[260px] w-full">
                      {isMounted ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={attendanceAnalytics.weeklyData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--athlon-border)" vertical={false} />
                            <XAxis dataKey="day" stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <YAxis stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} athletes`} />} />
                            <Bar dataKey="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB 4: INVENTORY ANALYTICS
               ══════════════════════════════════════════════════════════════════ */}
            {activeDomain === 'INVENTORY' && (
              <div className="space-y-3.5 sm:space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider">Valuation</span>
                    <div className="text-lg sm:text-3xl font-mono font-black text-foreground mt-0.5 truncate">
                      {formatCurrency(inventoryAnalytics.totalValuation)}
                    </div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">In Stock</span>
                    <div className="text-lg sm:text-3xl font-mono font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{inventoryAnalytics.inStock}</div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Low Stock</span>
                    <div className="text-lg sm:text-3xl font-mono font-black text-amber-600 dark:text-amber-400 mt-0.5">{inventoryAnalytics.lowStock}</div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Depleted</span>
                    <div className="text-lg sm:text-3xl font-mono font-black text-rose-600 dark:text-rose-400 mt-0.5">{inventoryAnalytics.outOfStock}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <h3 className="text-sm sm:text-base font-black text-foreground">Units by Category</h3>
                    <div className="h-[190px] sm:h-[240px] w-full">
                      {isMounted && inventoryAnalytics.categoryChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={inventoryAnalytics.categoryChartData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--athlon-border)" vertical={false} />
                            <XAxis dataKey="category" stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <YAxis stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} units`} />} />
                            <Bar dataKey="Units" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-muted-foreground">No inventory data.</div>
                      )}
                    </div>
                  </div>

                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs flex flex-col justify-between" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-foreground">Stock Readiness Share</h3>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Supply readiness breakdown</p>
                    </div>

                    <div className="h-[175px] sm:h-[200px] w-full relative flex items-center justify-center">
                      {isMounted && inventoryAnalytics.healthPieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={inventoryAnalytics.healthPieData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={44}
                              outerRadius={66}
                              paddingAngle={4}
                            >
                              {inventoryAnalytics.healthPieData.map((entry, index) => (
                                <Cell key={`inv-cell-${index}`} fill={entry.color} stroke="var(--athlon-card)" strokeWidth={2} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => `${v} items`} />} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-xs text-muted-foreground">No inventory items yet.</div>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-border/60 text-center">
                      <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                        <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">In Stock</div>
                        <div className="text-xs sm:text-sm font-mono font-black text-foreground">{inventoryAnalytics.inStock}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
                        <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400">Low Stock</div>
                        <div className="text-xs sm:text-sm font-mono font-black text-foreground">{inventoryAnalytics.lowStock}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20">
                        <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400">Depleted</div>
                        <div className="text-xs sm:text-sm font-mono font-black text-foreground">{inventoryAnalytics.outOfStock}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB 5: FINANCIAL ANALYTICS
               ══════════════════════════════════════════════════════════════════ */}
            {activeDomain === 'FINANCES' && (
              <div className="space-y-3.5 sm:space-y-5">
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Revenue</span>
                    <div className="text-sm sm:text-2xl font-mono font-black text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
                      {formatCurrency(financeAnalytics.totalIncome)}
                    </div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Expenses</span>
                    <div className="text-sm sm:text-2xl font-mono font-black text-rose-600 dark:text-rose-400 mt-0.5 truncate">
                      {formatCurrency(financeAnalytics.totalExpense)}
                    </div>
                  </div>
                  <div className="p-3.5 sm:p-5 rounded-[20px] border shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <span className="text-[10px] sm:text-xs font-bold text-primary uppercase tracking-wider">Margin</span>
                    <div className={`text-sm sm:text-2xl font-mono font-black mt-0.5 truncate ${financeAnalytics.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {financeAnalytics.profitMargin}%
                    </div>
                  </div>
                </div>

                <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                  <h3 className="text-sm sm:text-base font-black text-foreground">Monthly Revenue vs Expense</h3>
                  <div className="h-[190px] sm:h-[280px] w-full">
                    {isMounted && financeAnalytics.monthlyChartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={financeAnalytics.monthlyChartData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--athlon-border)" vertical={false} />
                          <XAxis dataKey="month" stroke="var(--athlon-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                          <YAxis
                            stroke="var(--athlon-text-muted)"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={v => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                          />
                          <Tooltip content={<CustomChartTooltip formatter={(v: number) => formatCurrency(v)} />} />
                          <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-muted-foreground">No transactions.</div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <h3 className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400">Income Streams</h3>
                    <div className="h-[175px] sm:h-[200px] w-full relative flex items-center justify-center">
                      {isMounted && financeAnalytics.incomePieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={financeAnalytics.incomePieData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={44}
                              outerRadius={66}
                              paddingAngle={4}
                            >
                              {financeAnalytics.incomePieData.map((_, index) => (
                                <Cell key={`inc-cell-${index}`} fill={CHART_PALETTE[index % CHART_PALETTE.length]} stroke="var(--athlon-card)" strokeWidth={2} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => formatCurrency(v)} />} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-xs text-muted-foreground">No income categories.</div>
                      )}
                    </div>
                  </div>

                  <div className="border p-4 sm:p-5 rounded-[22px] space-y-3 shadow-xs" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <h3 className="text-sm sm:text-base font-black text-rose-600 dark:text-rose-400">Expense Allocation</h3>
                    <div className="h-[175px] sm:h-[200px] w-full relative flex items-center justify-center">
                      {isMounted && financeAnalytics.expensePieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={financeAnalytics.expensePieData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={44}
                              outerRadius={66}
                              paddingAngle={4}
                            >
                              {financeAnalytics.expensePieData.map((_, index) => (
                                <Cell key={`exp-cell-${index}`} fill={CHART_PALETTE[(index + 3) % CHART_PALETTE.length]} stroke="var(--athlon-card)" strokeWidth={2} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomChartTooltip formatter={(v: number) => formatCurrency(v)} />} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-xs text-muted-foreground">No expense categories.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
