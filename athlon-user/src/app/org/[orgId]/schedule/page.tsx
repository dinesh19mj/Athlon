'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Search,
  Plus,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  Phone,
  MessageCircle,
  Mail,
  Filter,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Building2,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Activity,
  Award,
  Zap,
} from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgRole } from '@/hooks/use-org-role';
import { usePermissions } from '@/hooks/use-permissions';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { useOrgSports, getSportEmoji } from '@/lib/hooks/useOrgSports';
import { AcademyStudentService, AcademyBatch } from '@/lib/api/academyStudent';
import { AcademyStaffService, AcademyStaffResponse } from '@/lib/api/academyStaff';
import { AcademyService, AcademyCentre } from '@/lib/api/academy';

/* ─── Day Constants ─── */
const DAYS_OF_WEEK = [
  { key: 'ALL', short: 'All', label: 'All Days' },
  { key: 'MON', short: 'Mon', label: 'Monday' },
  { key: 'TUE', short: 'Tue', label: 'Tuesday' },
  { key: 'WED', short: 'Wed', label: 'Wednesday' },
  { key: 'THU', short: 'Thu', label: 'Thursday' },
  { key: 'FRI', short: 'Fri', label: 'Friday' },
  { key: 'SAT', short: 'Sat', label: 'Saturday' },
  { key: 'SUN', short: 'Sun', label: 'Sunday' },
];

const BATCH_LEVELS = [
  { value: 'ALL', label: 'All Levels' },
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'ELITE', label: 'Elite' },
];

export default function SchedulePage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const orgUuid = activeOrg?.id || orgIdParam;
  const orgName = activeOrg?.name ?? 'Academy';

  const { role, isAdmin } = useOrgRole();
  const { canManageModule } = usePermissions(orgUuid);
  const canManage = canManageModule('schedule');
  const { sports: orgSports } = useOrgSports(orgUuid);

  // States
  const [batches, setBatches] = useState<AcademyBatch[]>([]);
  const [coaches, setCoaches] = useState<AcademyStaffResponse[]>([]);
  const [centres, setCentres] = useState<AcademyCentre[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Selected Day
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>('TODAY');
  const [selectedSport, setSelectedSport] = useState<string>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [selectedCoachUuid, setSelectedCoachUuid] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [viewMode, setViewMode] = useState<'CARDS' | 'TIMELINE' | 'WEEKLY'>('CARDS');

  // Load Data
  const loadData = async () => {
    if (!orgUuid) return;
    try {
      setLoading(true);
      const [batchesRes, coachesRes, centresRes] = await Promise.allSettled([
        AcademyStudentService.getBatches(orgUuid),
        AcademyStaffService.getCoaches(orgUuid),
        AcademyService.getCentres(orgUuid),
      ]);

      if (batchesRes.status === 'fulfilled') {
        setBatches(batchesRes.value || []);
      }
      if (coachesRes.status === 'fulfilled') {
        const raw = coachesRes.value;
        setCoaches(Array.isArray(raw) ? raw : (raw as any)?.data || []);
      }
      if (centresRes.status === 'fulfilled') {
        setCentres(centresRes.value || []);
      }
    } catch (err) {
      console.error('Failed to load schedule data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orgUuid]);

  // Determine current day of week key (e.g. 'MON', 'TUE', etc.)
  const getTodayKey = (d: Date) => {
    const map = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    return map[d.getDay()];
  };

  const currentDayKey = getTodayKey(currentDate);

  // Helper to check if batch runs on given day
  const batchRunsOnDay = (batch: AcademyBatch, dayKey: string) => {
    if (dayKey === 'ALL') return true;
    const daysStr = (batch.daysOfWeek || '').toUpperCase();
    if (!daysStr || daysStr.includes('DAILY') || daysStr.includes('ALL')) return true;
    if (daysStr.includes('WEEKDAY') && ['MON', 'TUE', 'WED', 'THU', 'FRI'].includes(dayKey)) return true;
    if (daysStr.includes('WEEKEND') && ['SAT', 'SUN'].includes(dayKey)) return true;
    return daysStr.includes(dayKey);
  };

  // Active day key for filter
  const activeDayKey = selectedDayFilter === 'TODAY' ? currentDayKey : selectedDayFilter;

  // Filtered batches
  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      const q = searchTerm.toLowerCase().trim();
      const matchQuery =
        !q ||
        [b.batchName, b.coachName, b.courtName, b.sportType, b.level, b.startTime, b.endTime].some((v) =>
          v?.toLowerCase().includes(q)
        );

      const matchDay = batchRunsOnDay(b, activeDayKey);

      const matchSport =
        selectedSport === 'ALL' ||
        (b.sportType && b.sportType.toLowerCase() === selectedSport.toLowerCase());

      const matchLevel =
        selectedLevel === 'ALL' ||
        (b.level && b.level.toUpperCase() === selectedLevel.toUpperCase());

      const matchCoach =
        selectedCoachUuid === 'ALL' ||
        b.coachUuid === selectedCoachUuid ||
        (b.coachName && coaches.find((c) => c.staffUuid === selectedCoachUuid)?.fullName === b.coachName);

      return matchQuery && matchDay && matchSport && matchLevel && matchCoach;
    });
  }, [batches, searchTerm, activeDayKey, selectedSport, selectedLevel, selectedCoachUuid, coaches]);

  // Sort batches by Start Time
  const sortedBatches = useMemo(() => {
    return [...filteredBatches].sort((a, b) => {
      const timeA = a.startTime || '00:00';
      const timeB = b.startTime || '00:00';
      return timeA.localeCompare(timeB);
    });
  }, [filteredBatches]);

  // Format Date String (e.g. "Wednesday, 2 Sep")
  const formattedDate = useMemo(() => {
    return currentDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }, [currentDate]);

  // Navigation handlers for date picker
  const handlePrevDay = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() - 1);
    setCurrentDate(next);
    setSelectedDayFilter('TODAY');
  };

  const handleNextDay = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + 1);
    setCurrentDate(next);
    setSelectedDayFilter('TODAY');
  };

  const handleTodayJump = () => {
    setCurrentDate(new Date());
    setSelectedDayFilter('TODAY');
  };

  // Find coach details helper
  const getCoachDetails = (batch: AcademyBatch) => {
    if (!batch.coachUuid && !batch.coachName) return null;
    return coaches.find(
      (c) =>
        (batch.coachUuid && c.userUuid === batch.coachUuid) ||
        (batch.coachUuid && c.staffUuid === batch.coachUuid) ||
        (batch.coachName && c.fullName?.toLowerCase() === batch.coachName.toLowerCase())
    );
  };

  // Time slot helper for status badge
  const getBatchTimeStatus = (batch: AcademyBatch) => {
    if (!batch.startTime || !batch.endTime) return null;
    try {
      const now = new Date();
      const [sh, sm] = batch.startTime.split(':').map(Number);
      const [eh, em] = batch.endTime.split(':').map(Number);

      const start = new Date(now);
      start.setHours(sh || 0, sm || 0, 0, 0);

      const end = new Date(now);
      end.setHours(eh || 0, em || 0, 0, 0);

      if (now >= start && now <= end) {
        return { label: 'LIVE NOW', class: 'bg-red-500/20 text-red-400 border-red-500/30 animate-pulse' };
      }
      if (now < start && start.getTime() - now.getTime() < 3600000) {
        const mins = Math.round((start.getTime() - now.getTime()) / 60000);
        return { label: `IN ${mins}M`, class: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
      }
      if (now > end) {
        return { label: 'COMPLETED', class: 'bg-white/5 text-foreground/40 border-white/10' };
      }
      return { label: 'UPCOMING', class: 'bg-primary/10 text-primary border-primary/20' };
    } catch {
      return null;
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 pt-3 pb-28 sm:p-6 md:p-8 max-w-5xl mx-auto space-y-4">

      {/* ── UNIFIED HERO HEADER, DATE NAVIGATOR & TELEMETRY CARD ── */}
      <div
        className="rounded-[22px] border shadow-xs overflow-hidden"
        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
      >
        {/* Top Title Row */}
        <div className="px-4 pt-3.5 pb-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href={`/org/${orgUuid}/dashboard`}
              className="w-9 h-9 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/75 hover:text-foreground shrink-0 active:scale-95 transition-all"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-tight whitespace-nowrap">
                  Schedule
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-primary/12 text-primary border border-primary/25 shrink-0">
                  {filteredBatches.length} Sessions
                </span>
              </div>
              <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {orgName} • Training Timetable
              </p>
            </div>
          </div>

          <Link
            href={`/org/${orgUuid}/batches`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 shrink-0"
            title="Manage Batches"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Batches</span>
          </Link>
        </div>

        {/* Integrated Date Navigator Strip */}
        <div className="px-3 py-2.5 bg-surface/55 border-y border-border/70 flex items-center justify-between gap-2">
          <button
            onClick={handlePrevDay}
            className="w-8 h-8 rounded-xl bg-card border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all cursor-pointer shrink-0"
            title="Previous Day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <CalendarIcon className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="text-xs font-black text-foreground truncate">{formattedDate}</span>
            <button
              onClick={handleTodayJump}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-primary/12 text-primary border border-primary/25 hover:bg-primary/20 transition-all cursor-pointer shrink-0"
            >
              Today
            </button>
          </div>

          <button
            onClick={handleNextDay}
            className="w-8 h-8 rounded-xl bg-card border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all cursor-pointer shrink-0"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Column Live Telemetry Strip */}
        <div className="grid grid-cols-3 divide-x divide-border/60 py-2.5 text-center">
          <div className="px-2">
            <div className="text-sm font-mono font-black text-primary leading-tight">
              {sortedBatches.length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Scheduled
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-cyan-600 dark:text-cyan-400 leading-tight">
              {coaches.length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Coaches
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-amber-600 dark:text-amber-400 leading-tight">
              {sortedBatches.reduce((sum, b) => sum + (b.enrolledCount || 0), 0)}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Athletes
            </div>
          </div>
        </div>
      </div>

      {/* ── SEARCH, LEVEL & DAY FILTER CONTROLS ── */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search session, coach, court..."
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

          {/* Level Filter Selector */}
          <div className="relative shrink-0">
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="pl-3 pr-7 py-2.5 rounded-2xl text-xs font-bold border border-border/80 bg-card text-foreground focus:outline-none focus:border-primary appearance-none cursor-pointer transition-all shadow-2xs"
            >
              {BATCH_LEVELS.map((lvl) => (
                <option key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Days of Week Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
          <button
            onClick={() => setSelectedDayFilter('TODAY')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
              selectedDayFilter === 'TODAY'
                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
            }`}
          >
            Today ({currentDayKey})
          </button>
          {DAYS_OF_WEEK.map((d) => (
            <button
              key={d.key}
              onClick={() => setSelectedDayFilter(d.key)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                selectedDayFilter === d.key
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Sport Discipline Filter Chips */}
        {orgSports.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            <button
              onClick={() => setSelectedSport('ALL')}
              className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                selectedSport === 'ALL'
                  ? 'bg-primary/15 text-primary border-primary/35'
                  : 'bg-card text-muted-foreground border-border/80 hover:text-foreground'
              }`}
            >
              All Sports
            </button>
            {orgSports.map((sport) => (
              <button
                key={sport}
                onClick={() => setSelectedSport(sport)}
                className={`flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                  selectedSport === sport
                    ? 'bg-primary/15 text-primary border-primary/35'
                    : 'bg-card text-muted-foreground border-border/80 hover:text-foreground'
                }`}
              >
                <span>{getSportEmoji(sport)}</span>
                <span>{sport}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── MAIN SCHEDULE STREAM ── */}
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
            <p className="text-xs text-muted-foreground font-semibold">Fetching training schedule...</p>
          </div>
        ) : sortedBatches.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4 rounded-[22px] border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <CalendarIcon className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-foreground tracking-tight">
                No sessions scheduled for this day
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchTerm
                  ? 'Try clearing your search query or adjusting day and level filters.'
                  : 'Create coaching batches to automatically populate the calendar timetable.'}
              </p>
            </div>
            {canManage && (
              <Link
                href={`/org/${orgUuid}/batches`}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-black shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Create Training Batch</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedBatches.map((batch) => {
              const coachObj = getCoachDetails(batch);
              const timeStatus = getBatchTimeStatus(batch);
              const enrolled = batch.enrolledCount || 0;
              const capacity = batch.maxCapacity || 15;
              const capacityPct = Math.min(100, Math.round((enrolled / capacity) * 100));
              const cleanPhone = (coachObj?.phone || '').replace(/[^0-9]/g, '');

              return (
                <div
                  key={batch.batchUuid}
                  className="rounded-[20px] border overflow-hidden transition-all shadow-2xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="p-3.5 sm:p-4">
                    {/* Header: Sport Emoji, Batch Name, Time Status */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black shrink-0">
                          <span className="text-lg">{getSportEmoji(batch.sportType)}</span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-black text-foreground truncate">
                              {batch.batchName}
                            </span>
                            {batch.level && (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-cyan-500/12 text-cyan-700 dark:text-cyan-400 border border-cyan-500/25 uppercase">
                                {batch.level}
                              </span>
                            )}
                            {batch.sportType && (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-surface border border-border/80 text-foreground/75">
                                {batch.sportType}
                              </span>
                            )}
                            {timeStatus && (
                              <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black border uppercase ${timeStatus.class}`}>
                                {timeStatus.label}
                              </span>
                            )}
                          </div>

                          {/* Time & Days Subtitle */}
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground flex-wrap">
                            <span className="font-mono font-bold text-primary flex items-center gap-1">
                              <Clock className="w-3 h-3 text-primary" />
                              <span>{batch.startTime || '06:00'} - {batch.endTime || '07:30'}</span>
                            </span>
                            <span className="opacity-40">•</span>
                            <span className="font-medium">{batch.daysOfWeek || 'Daily'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Coach & Court Row */}
                    <div className="grid grid-cols-2 gap-2.5 mt-3 p-2.5 rounded-xl bg-surface/80 border border-border/60 text-[11px]">
                      {/* Coach Assignment */}
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-400 font-black flex items-center justify-center shrink-0 text-[9.5px]">
                          {coachObj?.fullName ? coachObj.fullName.slice(0, 2).toUpperCase() : 'CO'}
                        </div>
                        <div className="min-w-0 truncate">
                          <span className="text-muted-foreground text-[8.5px] font-bold block uppercase leading-none">Coach</span>
                          <span className="font-bold text-foreground truncate block mt-0.5">
                            {coachObj?.fullName || batch.coachName || 'Unassigned'}
                          </span>
                        </div>
                      </div>

                      {/* Court / Venue */}
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                        <div className="min-w-0 truncate">
                          <span className="text-muted-foreground text-[8.5px] font-bold block uppercase leading-none">Venue / Court</span>
                          <span className="font-bold text-foreground truncate block mt-0.5">
                            {batch.courtName || 'Main Training Facility'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Capacity Progress Bar */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="text-muted-foreground font-semibold flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          <span>Roster Capacity</span>
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {enrolled} / {capacity} ({capacityPct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden border border-border/50">
                        <div
                          className={`h-full rounded-full transition-all ${
                            capacityPct >= 100
                              ? 'bg-rose-500'
                              : capacityPct >= 75
                              ? 'bg-amber-500'
                              : 'bg-primary'
                          }`}
                          style={{ width: `${capacityPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Bottom Action Strip */}
                    <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border/60">
                      {/* Contact Coach Actions */}
                      <div className="flex items-center gap-1.5">
                        {coachObj?.phone && (
                          <a
                            href={`tel:${coachObj.phone}`}
                            className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition active:scale-95"
                            title="Call Coach"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {cleanPhone && (
                          <a
                            href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${encodeURIComponent(
                              `Hello Coach ${coachObj?.fullName || ''}, regarding ${batch.batchName} session at ${orgName}.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition active:scale-95"
                            title="WhatsApp Coach"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      {/* Manage Batch Button */}
                      <Link
                        href={`/org/${orgUuid}/batches`}
                        className="px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover border border-border/80 text-foreground/80 hover:text-foreground text-[11px] font-bold transition active:scale-95 flex items-center gap-1.5"
                      >
                        <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>Manage Batch</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── FLOATING ACTION BUTTON (CREATE/MANAGE BATCH) ── */}
      {canManage && (
        <Athlon3DFAB
          href={`/org/${orgUuid}/batches`}
          label="Manage Batches"
          title="Create & Manage Batches"
          ariaLabel="Create & Manage Batches"
        />
      )}
    </div>
  );
}
