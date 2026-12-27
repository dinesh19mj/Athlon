'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  Users,
  ShieldCheck,
  Building2,
  Phone,
  MessageCircle,
  Save,
  Loader2,
  RefreshCw,
  Sparkles,
  Layers,
  ArrowLeft,
  Filter,
  Check,
  X,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { useOrgRole } from '@/hooks/use-org-role';
import { usePermissions } from '@/hooks/use-permissions';
import {
  AcademyAttendanceService,
  AcademyAttendanceRecord,
  AcademyAttendanceSummary,
  AttendanceStatus,
  AttendeeType,
} from '@/lib/api/academyAttendance';
import { AcademyStudentService, AcademyStudent, AcademyBatch } from '@/lib/api/academyStudent';
import { AcademyStaffService, AcademyStaffResponse } from '@/lib/api/academyStaff';
import { getSportEmoji } from '@/lib/hooks/useOrgSports';

const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface Props {
  orgUuid: string;
  orgName: string;
}

export default function AcademyAttendanceView({ orgUuid, orgName }: Props) {
  const { canManageModule } = usePermissions(orgUuid);
  const canTakeAttendance = canManageModule('attendance');

  // Active Channel: STUDENTS | COACHES | STAFF
  const [activeTab, setActiveTab] = useState<'STUDENTS' | 'COACHES' | 'STAFF'>('STUDENTS');
  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateString());

  // Data States
  const [students, setStudents] = useState<AcademyStudent[]>([]);
  const [coaches, setCoaches] = useState<AcademyStaffResponse[]>([]);
  const [staffList, setStaffList] = useState<AcademyStaffResponse[]>([]);
  const [batches, setBatches] = useState<AcademyBatch[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AcademyAttendanceRecord>>({});
  const [summary, setSummary] = useState<AcademyAttendanceSummary | null>(null);

  // Filter States
  const [selectedBatchUuid, setSelectedBatchUuid] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState<boolean>(false);
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);

  const showToast = (msg: string, isErr = false) => {
    if (isErr) {
      setToastError(msg);
      setTimeout(() => setToastError(null), 3500);
    } else {
      setToastSuccess(msg);
      setTimeout(() => setToastSuccess(null), 3500);
    }
  };

  // Load roster data once
  const loadRosterData = async () => {
    if (!orgUuid) return;
    try {
      const [studentsRes, coachesRes, staffRes, batchesRes] = await Promise.allSettled([
        AcademyStudentService.getStudents(orgUuid),
        AcademyStaffService.getCoaches(orgUuid),
        AcademyStaffService.getOperationalStaff(orgUuid),
        AcademyStudentService.getBatches(orgUuid),
      ]);

      if (studentsRes.status === 'fulfilled') {
        const sList = Array.isArray(studentsRes.value) ? studentsRes.value : (studentsRes.value as any)?.data || [];
        setStudents(sList.filter((s: AcademyStudent) => !s.status || s.status.toUpperCase() === 'ACTIVE'));
      }
      if (coachesRes.status === 'fulfilled') {
        const cRaw = coachesRes.value;
        const cList = Array.isArray(cRaw) ? cRaw : (cRaw as any)?.data || [];
        setCoaches(cList);
      }
      if (staffRes.status === 'fulfilled') {
        const stRaw = staffRes.value;
        const stList = Array.isArray(stRaw) ? stRaw : (stRaw as any)?.data || [];
        setStaffList(stList);
      }
      if (batchesRes.status === 'fulfilled') {
        setBatches(batchesRes.value || []);
      }
    } catch (err) {
      console.error('Failed to load roster data:', err);
    }
  };

  // Load Attendance Records & Summary for selected date
  const loadDailyAttendance = async (date: string) => {
    if (!orgUuid) return;
    try {
      setLoading(true);
      const [attRes, sumRes] = await Promise.allSettled([
        AcademyAttendanceService.getDailyAttendance(orgUuid, date),
        AcademyAttendanceService.getSummary(orgUuid, date),
      ]);

      if (attRes.status === 'fulfilled') {
        const raw = attRes.value;
        const records: AcademyAttendanceRecord[] = Array.isArray(raw) ? raw : (raw as any)?.data || [];
        const map: Record<string, AcademyAttendanceRecord> = {};
        records.forEach((r) => {
          map[r.attendeeUuid] = r;
        });
        setAttendanceMap(map);
      }

      if (sumRes.status === 'fulfilled') {
        const sData = (sumRes.value as any)?.data || sumRes.value;
        setSummary(sData);
      }
    } catch (err) {
      console.error('Failed to load daily attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRosterData();
  }, [orgUuid]);

  useEffect(() => {
    loadDailyAttendance(selectedDate);
  }, [orgUuid, selectedDate]);

  // Date stepper handlers
  const handlePrevDay = () => {
    const parts = selectedDate.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() - 1);
    setSelectedDate(getLocalDateString(d));
  };

  const handleNextDay = () => {
    const parts = selectedDate.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + 1);
    setSelectedDate(getLocalDateString(d));
  };

  const handleTodayJump = () => {
    setSelectedDate(getLocalDateString());
  };

  const formattedDateDisplay = useMemo(() => {
    const parts = selectedDate.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDate]);

  // Current Attendees List based on activeTab
  const currentAttendees = useMemo(() => {
    if (activeTab === 'STUDENTS') {
      return students
        .filter((s) => {
          const q = searchTerm.toLowerCase().trim();
          const matchQuery =
            !q ||
            [s.fullName, s.parentPhone, s.batchName, s.level, s.sportType].some((v) =>
              v?.toLowerCase().includes(q)
            );

          const matchBatch =
            selectedBatchUuid === 'ALL' ||
            s.batchUuid === selectedBatchUuid;

          return matchQuery && matchBatch;
        })
        .map((s) => ({
          uuid: s.studentUuid,
          type: 'STUDENT' as AttendeeType,
          name: s.fullName,
          subtext: s.batchName || 'Unassigned Batch',
          tag: s.level || 'Student',
          phone: s.parentPhone,
          batchUuid: s.batchUuid,
          batchName: s.batchName,
        }));
    } else if (activeTab === 'COACHES') {
      return coaches
        .filter((c) => {
          const q = searchTerm.toLowerCase().trim();
          return !q || [c.fullName, c.phone, c.role, c.sportType].some((v) => v?.toLowerCase().includes(q));
        })
        .map((c) => ({
          uuid: c.staffUuid,
          type: 'COACH' as AttendeeType,
          name: c.fullName,
          subtext: c.sportType ? `${c.sportType} Coach` : 'Coaching Staff',
          tag: c.role || 'Coach',
          phone: c.phone,
          batchUuid: undefined,
          batchName: undefined,
        }));
    } else {
      return staffList
        .filter((st) => {
          const q = searchTerm.toLowerCase().trim();
          return !q || [st.fullName, st.phone, st.role, st.centreName].some((v) => v?.toLowerCase().includes(q));
        })
        .map((st) => ({
          uuid: st.staffUuid,
          type: 'STAFF' as AttendeeType,
          name: st.fullName,
          subtext: st.centreName || 'Operations & Admin',
          tag: st.role || 'Staff',
          phone: st.phone,
          batchUuid: undefined,
          batchName: undefined,
        }));
    }
  }, [activeTab, students, coaches, staffList, selectedBatchUuid, searchTerm]);

  // Mark Single Attendance
  const handleMarkStatus = async (
    attendee: { uuid: string; type: AttendeeType; name: string; batchUuid?: string; batchName?: string },
    status: AttendanceStatus
  ) => {
    if (!canTakeAttendance) {
      showToast('Only academy administrators and coaches can take attendance.', true);
      return;
    }

    try {
      setUpdatingId(attendee.uuid);
      const res = await AcademyAttendanceService.markAttendance({
        organizationUuid: orgUuid,
        attendeeType: attendee.type,
        attendeeUuid: attendee.uuid,
        attendeeName: attendee.name,
        batchUuid: attendee.batchUuid,
        batchName: attendee.batchName,
        attendanceDate: selectedDate,
        status: status,
      });

      const updated = (res as any)?.data || res;
      setAttendanceMap((prev) => ({
        ...prev,
        [attendee.uuid]: updated,
      }));

      // Refresh summary in background
      AcademyAttendanceService.getSummary(orgUuid, selectedDate).then((sRes) => {
        const sData = (sRes as any)?.data || sRes;
        if (sData) setSummary(sData);
      });
    } catch (err: any) {
      console.error('Failed to mark attendance:', err);
      showToast('Could not save attendance record.', true);
    } finally {
      setUpdatingId(null);
    }
  };

  // Bulk Mark All Visible Attendees
  const handleBulkMarkAll = async (status: AttendanceStatus) => {
    if (!canTakeAttendance) {
      showToast('Only academy administrators and coaches can take attendance.', true);
      return;
    }
    if (currentAttendees.length === 0) return;

    try {
      setBulkSaving(true);
      const records = currentAttendees.map((a) => ({
        organizationUuid: orgUuid,
        attendeeType: a.type,
        attendeeUuid: a.uuid,
        attendeeName: a.name,
        batchUuid: a.batchUuid,
        batchName: a.batchName,
        attendanceDate: selectedDate,
        status: status,
      }));

      const res = await AcademyAttendanceService.bulkMarkAttendance({
        organizationUuid: orgUuid,
        records: records,
      });

      const list: AcademyAttendanceRecord[] = Array.isArray(res) ? res : (res as any)?.data || [];
      const newMap = { ...attendanceMap };
      list.forEach((r) => {
        newMap[r.attendeeUuid] = r;
      });
      setAttendanceMap(newMap);

      showToast(`Marked ${list.length} ${activeTab.toLowerCase()} as ${status}.`);

      // Refresh summary
      const sumRes = await AcademyAttendanceService.getSummary(orgUuid, selectedDate);
      const sData = (sumRes as any)?.data || sumRes;
      if (sData) setSummary(sData);
    } catch (err) {
      console.error('Bulk attendance error:', err);
      showToast('Failed to complete bulk attendance update.', true);
    } finally {
      setBulkSaving(false);
    }
  };

  // Channel Metrics Computation
  const channelMetrics = useMemo(() => {
    let total = currentAttendees.length;
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;

    currentAttendees.forEach((a) => {
      const rec = attendanceMap[a.uuid];
      if (rec) {
        if (rec.status === 'PRESENT') present++;
        else if (rec.status === 'ABSENT') absent++;
        else if (rec.status === 'LATE') { late++; present++; }
        else if (rec.status === 'EXCUSED') excused++;
      }
    });

    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, late, excused, rate };
  }, [currentAttendees, attendanceMap]);

  return (
    <>
    {/* ── MOBILE VIEW (UNTOUCHED) ── */}
    <div className="block md:hidden min-h-screen bg-background px-4 pt-3 pb-28 sm:p-6 md:p-8 max-w-5xl mx-auto space-y-4">

      {/* ── TOAST NOTIFICATIONS ── */}
      {(toastSuccess || toastError) && (
        <div className="space-y-2">
          {toastSuccess && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{toastSuccess}</span>
            </div>
          )}
          {toastError && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-red-500/12 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{toastError}</span>
            </div>
          )}
        </div>
      )}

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
                  Attendance
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 shrink-0">
                  {channelMetrics.rate}% Present
                </span>
              </div>
              <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {orgName} • Daily Check-ins
              </p>
            </div>
          </div>

          <button
            onClick={() => loadDailyAttendance(selectedDate)}
            className="w-9 h-9 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all cursor-pointer shrink-0"
            title="Refresh Attendance"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-primary' : ''}`} />
          </button>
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
            <span className="text-xs font-black text-foreground truncate">{formattedDateDisplay}</span>
            {selectedDate !== getLocalDateString() && (
              <button
                onClick={handleTodayJump}
                className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-primary/12 text-primary border border-primary/25 hover:bg-primary/20 transition-all cursor-pointer shrink-0"
              >
                Today
              </button>
            )}
          </div>

          <button
            onClick={handleNextDay}
            className="w-8 h-8 rounded-xl bg-card border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/70 hover:text-foreground active:scale-95 transition-all cursor-pointer shrink-0"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Column Live Telemetry Strip */}
        <div className="grid grid-cols-4 divide-x divide-border/60 py-2.5 text-center">
          <div className="px-1">
            <div className="text-sm font-mono font-black text-foreground leading-tight">
              {channelMetrics.total}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Expected
            </div>
          </div>
          <div className="px-1">
            <div className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400 leading-tight">
              {channelMetrics.present}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Present
            </div>
          </div>
          <div className="px-1">
            <div className="text-sm font-mono font-black text-rose-600 dark:text-rose-400 leading-tight">
              {channelMetrics.absent}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Absent
            </div>
          </div>
          <div className="px-1">
            <div className="text-sm font-mono font-black text-amber-600 dark:text-amber-400 leading-tight">
              {channelMetrics.late}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Late
            </div>
          </div>
        </div>

        {/* Quick Bulk Actions */}
        {canTakeAttendance && currentAttendees.length > 0 && (
          <div className="px-4 py-2.5 border-t border-border/60 bg-surface/35 grid grid-cols-2 gap-2">
            <button
              disabled={bulkSaving}
              onClick={() => handleBulkMarkAll('PRESENT')}
              className="py-1.5 px-3 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[11px] font-black transition active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>All Present</span>
            </button>
            <button
              disabled={bulkSaving}
              onClick={() => handleBulkMarkAll('ABSENT')}
              className="py-1.5 px-3 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-[11px] font-black transition active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <X className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>All Absent</span>
            </button>
          </div>
        )}
      </div>

      {/* ── 3-CHANNEL TABS & SEARCH CONTROLS ── */}
      <div className="space-y-2.5">
        <div
          className="grid grid-cols-3 p-1 rounded-2xl border gap-1 shadow-2xs"
          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
        >
          <button
            onClick={() => { setActiveTab('STUDENTS'); setSelectedBatchUuid('ALL'); }}
            className={`py-2 rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === 'STUDENTS'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Students ({students.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('COACHES')}
            className={`py-2 rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === 'COACHES'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Coaches ({coaches.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('STAFF')}
            className={`py-2 rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === 'STAFF'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Staff ({staffList.length})</span>
          </button>
        </div>

        {/* Search & Batch Filter */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${activeTab.toLowerCase()} by name, phone...`}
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

          {activeTab === 'STUDENTS' && batches.length > 0 && (
            <div className="relative shrink-0 max-w-[140px] sm:max-w-xs">
              <select
                value={selectedBatchUuid}
                onChange={(e) => setSelectedBatchUuid(e.target.value)}
                className="w-full pl-3 pr-7 py-2.5 rounded-2xl text-xs font-bold border border-border/80 bg-card text-foreground focus:outline-none focus:border-primary appearance-none cursor-pointer transition-all shadow-2xs truncate"
              >
                <option value="ALL">All Batches</option>
                {batches.map((b) => (
                  <option key={b.batchUuid} value={b.batchUuid}>
                    {b.batchName} ({b.sportType || 'All'})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
          )}
        </div>
      </div>

      {/* ── MAIN ATTENDANCE ROSTER STREAM ── */}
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
            <p className="text-xs text-muted-foreground font-semibold">Fetching attendance records...</p>
          </div>
        ) : currentAttendees.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-3 rounded-[22px] border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <UserCheck className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-foreground tracking-tight">
                No {activeTab.toLowerCase()} found
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchTerm
                  ? 'Try clearing your search term or batch filter.'
                  : activeTab === 'STUDENTS'
                  ? 'Register students via Admissions to enable daily roll call.'
                  : `Add ${activeTab.toLowerCase()} in the staff directory to track daily check-ins.`}
              </p>
            </div>
          </div>
        ) : (
          <div
            className="rounded-[22px] border shadow-xs overflow-hidden divide-y divide-border/60"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            {currentAttendees.map((attendee) => {
              const record = attendanceMap[attendee.uuid];
              const currentStatus: AttendanceStatus | null = record?.status || null;
              const isUpdating = updatingId === attendee.uuid;
              const cleanPhone = (attendee.phone || '').replace(/[^0-9]/g, '');

              return (
                <div
                  key={attendee.uuid}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors"
                >
                  {/* Left: Attendee Info */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-primary font-black text-xs shrink-0 ring-2 ${
                        currentStatus === 'PRESENT'
                          ? 'ring-emerald-500/80 bg-emerald-500/10'
                          : currentStatus === 'ABSENT'
                            ? 'ring-rose-500/80 bg-rose-500/10'
                            : currentStatus === 'LATE'
                              ? 'ring-amber-500/80 bg-amber-500/10'
                              : 'ring-border bg-primary/10'
                      }`}
                    >
                      {attendee.name ? attendee.name.slice(0, 2).toUpperCase() : 'AT'}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-foreground truncate">
                          {attendee.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-surface border border-border/80 text-foreground/75 uppercase shrink-0">
                          {attendee.tag}
                        </span>
                        {record?.checkInTime && (
                          <span className="text-[9.5px] font-mono font-bold text-cyan-600 dark:text-cyan-400">
                            ⏱ {record.checkInTime.slice(0, 5)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate flex items-center gap-1.5 mt-0.5">
                        <span className="truncate">{attendee.subtext}</span>
                        {attendee.phone && (
                          <>
                            <span className="opacity-40">•</span>
                            <span className="font-mono">{attendee.phone}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Status Toggle Chips & Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/50">
                    {canTakeAttendance ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={isUpdating}
                          onClick={() => handleMarkStatus(attendee, 'PRESENT')}
                          className={`w-8 h-8 rounded-full text-[11px] font-black transition-all active:scale-90 cursor-pointer border flex items-center justify-center ${
                            currentStatus === 'PRESENT'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20'
                          }`}
                          title="Mark Present"
                        >
                          P
                        </button>

                        <button
                          disabled={isUpdating}
                          onClick={() => handleMarkStatus(attendee, 'ABSENT')}
                          className={`w-8 h-8 rounded-full text-[11px] font-black transition-all active:scale-90 cursor-pointer border flex items-center justify-center ${
                            currentStatus === 'ABSENT'
                              ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                              : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25 hover:bg-rose-500/20'
                          }`}
                          title="Mark Absent"
                        >
                          A
                        </button>

                        <button
                          disabled={isUpdating}
                          onClick={() => handleMarkStatus(attendee, 'LATE')}
                          className={`w-8 h-8 rounded-full text-[11px] font-black transition-all active:scale-90 cursor-pointer border flex items-center justify-center ${
                            currentStatus === 'LATE'
                              ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/20'
                          }`}
                          title="Mark Late"
                        >
                          L
                        </button>

                        <button
                          disabled={isUpdating}
                          onClick={() => handleMarkStatus(attendee, 'EXCUSED')}
                          className={`w-8 h-8 rounded-full text-[11px] font-black transition-all active:scale-90 cursor-pointer border flex items-center justify-center ${
                            currentStatus === 'EXCUSED'
                              ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                              : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25 hover:bg-cyan-500/20'
                          }`}
                          title="Mark Excused"
                        >
                          E
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black border uppercase ${
                            currentStatus === 'PRESENT'
                              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                              : currentStatus === 'ABSENT'
                              ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/25'
                              : currentStatus === 'LATE'
                              ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25'
                              : currentStatus === 'EXCUSED'
                              ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-400 border-cyan-500/25'
                              : 'bg-surface text-muted-foreground border-border/80'
                          }`}
                        >
                          {currentStatus || 'UNMARKED'}
                        </span>
                      </div>
                    )}

                    {/* WhatsApp Alert */}
                    {cleanPhone && (
                      <a
                        href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${encodeURIComponent(
                          `Hello from ${orgName}, regarding attendance for ${attendee.name} on ${formattedDateDisplay}: Status is ${
                            currentStatus || 'Pending'
                          }.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/25 flex items-center justify-center transition active:scale-95"
                        title="WhatsApp Message"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>

    {/* ── DESKTOP VIEW ── */}
    <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
      {(toastSuccess || toastError) && (
        <div className="space-y-2">
          {toastSuccess && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastSuccess}</span>
            </div>
          )}
          {toastError && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{toastError}</span>
            </div>
          )}
        </div>
      )}

      {/* Header + Date Navigator + 4 KPI Pods */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                Attendance
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                {channelMetrics.rate}% Present
              </span>
            </div>
            <p className="text-sm text-text-muted mt-1">
              {orgName} — Manage daily roll call for students, coaches, and operational staff.
            </p>
          </div>

          {/* Integrated Date Navigator */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrevDay}
              className="p-2 rounded-xl bg-surface border border-border/80 text-foreground/75 hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <label className="relative flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border/80 hover:border-primary/40 transition-colors cursor-pointer">
              <CalendarIcon className="w-4 h-4 text-primary shrink-0" />
              <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                {formattedDateDisplay}
              </span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="Choose date"
              />
            </label>

            <button
              type="button"
              onClick={handleNextDay}
              className="p-2 rounded-xl bg-surface border border-border/80 text-foreground/75 hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {selectedDate !== getLocalDateString() && (
              <button
                type="button"
                onClick={handleTodayJump}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-primary/12 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* 4 KPI Pods */}
        <div className="grid grid-cols-4 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Expected</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                {channelMetrics.total}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Present</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                {channelMetrics.present}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Absent</p>
              <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
                {channelMetrics.absent}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Late</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                {channelMetrics.late}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Unified Channel Tabs, Batch Filter, Bulk Actions & Search Bar */}
      <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => { setActiveTab('STUDENTS'); setSelectedBatchUuid('ALL'); }}
              className={`px-3 py-1.5 rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'STUDENTS'
                  ? 'bg-primary/12 text-primary font-semibold'
                  : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Students ({students.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('COACHES')}
              className={`px-3 py-1.5 rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'COACHES'
                  ? 'bg-primary/12 text-primary font-semibold'
                  : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Coaches ({coaches.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('STAFF')}
              className={`px-3 py-1.5 rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'STAFF'
                  ? 'bg-primary/12 text-primary font-semibold'
                  : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Staff ({staffList.length})</span>
            </button>
          </div>

          {activeTab === 'STUDENTS' && batches.length > 0 && (
            <>
              <div className="h-5 w-px bg-border/70 mx-1" />
              <select
                value={selectedBatchUuid}
                onChange={(e) => setSelectedBatchUuid(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-surface/60 border border-border/70 text-xs font-medium text-foreground focus:outline-none focus:border-primary/60 cursor-pointer max-w-[200px]"
              >
                <option value="ALL">All Batches</option>
                {batches.map((b) => (
                  <option key={b.batchUuid} value={b.batchUuid}>
                    {b.batchName} ({b.sportType || 'All'})
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canTakeAttendance && currentAttendees.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={bulkSaving}
                onClick={() => handleBulkMarkAll('PRESENT')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                All Present
              </button>
              <button
                type="button"
                disabled={bulkSaving}
                onClick={() => handleBulkMarkAll('ABSENT')}
                className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                All Absent
              </button>
            </div>
          )}

          <div className="relative w-60 lg:w-64 shrink-0">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${activeTab.toLowerCase()}...`}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface/60 border border-border/70 text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Attendance Table */}
      {loading ? (
        <div className="bg-card border border-border/80 rounded-2xl py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
          <p className="text-sm text-text-muted font-medium">Fetching attendance records...</p>
        </div>
      ) : currentAttendees.length === 0 ? (
        <div className="bg-card border border-border/80 rounded-2xl py-16 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              No {activeTab.toLowerCase()} found
            </h3>
            <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
              {searchTerm
                ? 'Try clearing your search term or batch filter.'
                : activeTab === 'STUDENTS'
                ? 'Register students in the Students directory to enable daily roll call.'
                : `Add ${activeTab.toLowerCase()} in the directory to track daily check-ins.`}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-card border border-border/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border/70 bg-surface/50">
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Attendee</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">
                    {activeTab === 'STUDENTS' ? 'Batch & Level' : 'Role & Assignment'}
                  </th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">
                    Attendance Status
                  </th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-right">
                    Check-in &amp; Contact
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {currentAttendees.map((attendee) => {
                  const record = attendanceMap[attendee.uuid];
                  const currentStatus: AttendanceStatus | null = record?.status || null;
                  const isUpdating = updatingId === attendee.uuid;
                  const cleanPhone = (attendee.phone || '').replace(/[^0-9]/g, '');

                  return (
                    <tr key={attendee.uuid} className="hover:bg-surface/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                              currentStatus === 'PRESENT'
                                ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                : currentStatus === 'ABSENT'
                                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                : currentStatus === 'LATE'
                                ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                : currentStatus === 'EXCUSED'
                                ? 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400'
                                : 'bg-primary/10 text-primary'
                            }`}
                          >
                            {attendee.name ? attendee.name.slice(0, 2).toUpperCase() : 'AT'}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-foreground truncate">
                              {attendee.name}
                            </div>
                            {attendee.phone && (
                              <div className="text-xs text-text-muted font-mono mt-0.5 flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                <span>{attendee.phone}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-medium text-foreground">
                            {attendee.subtext}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-surface border border-border/70 text-[11px] font-medium text-text-muted">
                            {attendee.tag}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        {canTakeAttendance ? (
                          <div className="flex items-center justify-center gap-1.5">
                            {(
                              [
                                {
                                  key: 'PRESENT' as AttendanceStatus,
                                  label: 'Present',
                                  activeCls: 'bg-emerald-600 text-white shadow-xs',
                                  idleCls: 'bg-surface text-text-muted hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-600/10',
                                },
                                {
                                  key: 'ABSENT' as AttendanceStatus,
                                  label: 'Absent',
                                  activeCls: 'bg-rose-600 text-white shadow-xs',
                                  idleCls: 'bg-surface text-text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10',
                                },
                                {
                                  key: 'LATE' as AttendanceStatus,
                                  label: 'Late',
                                  activeCls: 'bg-amber-500 text-white shadow-xs',
                                  idleCls: 'bg-surface text-text-muted hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10',
                                },
                                {
                                  key: 'EXCUSED' as AttendanceStatus,
                                  label: 'Excused',
                                  activeCls: 'bg-cyan-600 text-white shadow-xs',
                                  idleCls: 'bg-surface text-text-muted hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-cyan-500/10',
                                },
                              ]
                            ).map((opt) => (
                              <button
                                key={opt.key}
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleMarkStatus(attendee, opt.key)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                                  currentStatus === opt.key ? opt.activeCls : opt.idleCls
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="flex justify-center">
                            <span
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                                currentStatus === 'PRESENT'
                                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                  : currentStatus === 'ABSENT'
                                  ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                  : currentStatus === 'LATE'
                                  ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                  : currentStatus === 'EXCUSED'
                                  ? 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400'
                                  : 'bg-surface text-text-muted'
                              }`}
                            >
                              {currentStatus || 'Unmarked'}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2.5">
                          <span className="text-xs font-mono text-text-muted">
                            {record?.checkInTime ? record.checkInTime.slice(0, 5) : '—'}
                          </span>
                          {cleanPhone && (
                            <a
                              href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${encodeURIComponent(
                                `Hello from ${orgName}, regarding attendance for ${attendee.name} on ${formattedDateDisplay}: Status is ${
                                  currentStatus || 'Pending'
                                }.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 inline-flex items-center justify-center transition-colors"
                              title="Send WhatsApp Message"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
