'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { ClubAttendanceService, ClubMemberAttendance, AttendanceSummary } from '@/lib/api/clubAttendance';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { UserService } from '@/lib/api/user';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Clock,
  User,
  Users,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Sparkles,
  Shield,
  Phone,
  Search,
  CheckCheck,
  Zap,
} from 'lucide-react';
import { useOrgRole } from '@/hooks/use-org-role';
import { useAuthStore } from '@/lib/store/useAuthStore';
import AcademyAttendanceView from '@/components/academy/AcademyAttendanceView';
import CoachAttendanceView from '@/components/coach/CoachAttendanceView';

// Helper to get local date formatted as YYYY-MM-DD (avoiding UTC timezone shift)
const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Deduplicate attendance records by member UUID / user UUID / user ID
const deduplicateAttendance = (items: ClubMemberAttendance[]): ClubMemberAttendance[] => {
  const seenUuids = new Set<string>();
  const seenUserUuids = new Set<string>();
  const seenUserIds = new Set<string>();

  return items.filter((m) => {
    if (m.organizationMemberUuid) {
      if (seenUuids.has(m.organizationMemberUuid)) return false;
      seenUuids.add(m.organizationMemberUuid);
    }
    if (m.userUuid) {
      const lower = m.userUuid.toLowerCase();
      if (seenUserUuids.has(lower)) return false;
      seenUserUuids.add(lower);
    }
    if (m.userId) {
      const idStr = String(m.userId);
      if (seenUserIds.has(idStr)) return false;
      seenUserIds.add(idStr);
    }
    return true;
  });
};

export default function AttendancePage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const org = getActiveOrganization();
  const orgUuid = org?.id || orgIdParam;

  if (org?.type === 'ACADEMY') {
    return <AcademyAttendanceView orgUuid={orgUuid} orgName={org.name || 'Academy'} />;
  }

  if (org?.type === 'COACH') {
    return <CoachAttendanceView orgUuid={orgUuid} orgName={org.name || 'Coach Workspace'} />;
  }

  return <ClubAttendanceView orgUuid={orgUuid} orgName={org?.name || 'Club'} org={org} />;
}

function ClubAttendanceView({
  orgUuid,
  orgName,
  org,
}: {
  orgUuid: string;
  orgName: string;
  org?: any;
}) {
  const { personalProfile } = useWorkspaceStore();
  const { userUuid: authUserUuid, userId: authUserId } = useAuthStore();
  const { role, isAdmin, isCoach, canManage } = useOrgRole(orgUuid);
  const canTakeAttendance = isAdmin || isCoach;

  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateString());
  const [attendanceList, setAttendanceList] = useState<ClubMemberAttendance[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT' | 'UNMARKED'>('ALL');
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMemberSelf = (member: ClubMemberAttendance) => {
    if (authUserUuid && member.userUuid && member.userUuid.toLowerCase() === authUserUuid.toLowerCase()) return true;
    if (authUserId && member.userId && String(member.userId) === String(authUserId)) return true;
    if (personalProfile?.id && member.userUuid && member.userUuid.toLowerCase() === personalProfile.id.toLowerCase()) return true;
    if (personalProfile?.name && member.fullName && member.fullName.trim().toLowerCase() === personalProfile.name.trim().toLowerCase()) return true;
    return false;
  };

  const myAttendanceRecord = attendanceList.find(isMemberSelf);

  useEffect(() => {
    if (orgUuid) {
      loadAttendanceData(selectedDate);
    }
  }, [orgUuid, selectedDate]);

  const loadAttendanceData = async (date: string) => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const [listRes, summaryRes] = await Promise.allSettled([
        ClubAttendanceService.getDailyAttendance(orgUuid, date),
        ClubAttendanceService.getSummary(orgUuid, date),
      ]);

      if (listRes.status === 'fulfilled') {
        const list = Array.isArray(listRes.value)
          ? listRes.value
          : ((listRes.value as any)?.data || []);
        setAttendanceList(deduplicateAttendance(list));
      } else {
        // Fallback to club members list
        try {
          const members = await OrganizationService.getMembers(orgUuid);
          const memberList = Array.isArray(members) ? members : ((members as any)?.data || []);
          const fallbackAttendance: ClubMemberAttendance[] = memberList.map(
            (m: OrganizationMemberResponse) => ({
              organizationMemberUuid: m.organizationMemberUuid,
              organizationMemberId: m.organizationMemberId,
              userUuid: m.userUuid,
              userId: m.userId,
              fullName: m.fullName,
              photo: m.photo,
              phone: m.phone,
              role: m.role,
              attendanceDate: date,
              status: 'UNMARKED',
            })
          );
          setAttendanceList(deduplicateAttendance(fallbackAttendance));
        } catch (memErr) {
          console.error('Failed to load fallback members:', memErr);
        }
      }

      if (summaryRes.status === 'fulfilled') {
        const sumData = (summaryRes.value as any)?.data || summaryRes.value;
        setSummary(sumData);
      }
    } catch (err: any) {
      console.error('Error loading attendance:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadAttendanceData(selectedDate);
  };

  const handleShiftDate = (days: number) => {
    const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    base.setDate(base.getDate() + days);
    setSelectedDate(getLocalDateString(base));
  };

  const handleSetToday = () => {
    setSelectedDate(getLocalDateString());
  };

  // Single member status change with optimistic update & instant persistence
  const handleStatusChange = async (memberUuid: string, newStatus: 'PRESENT' | 'ABSENT') => {
    const isSelfRecord = myAttendanceRecord?.organizationMemberUuid === memberUuid;

    // Optimistic UI update
    setAttendanceList((prev) =>
      prev.map((m) =>
        m.organizationMemberUuid === memberUuid ? { ...m, status: newStatus } : m
      )
    );

    try {
      await ClubAttendanceService.markAttendance({
        organizationUuid: orgUuid,
        organizationMemberUuid: memberUuid,
        attendanceDate: selectedDate,
        status: newStatus,
      });

      if (isSelfRecord) {
        setToastSuccess(
          newStatus === 'PRESENT'
            ? 'Checked in as Present!'
            : 'Marked as Absent.'
        );
      } else {
        setToastSuccess('Attendance record updated.');
      }
      setTimeout(() => setToastSuccess(null), 3000);

      // Reload summary in background
      ClubAttendanceService.getSummary(orgUuid, selectedDate)
        .then((res) => {
          const sumData = (res as any)?.data || res;
          setSummary(sumData);
        })
        .catch(() => { });
    } catch (err: any) {
      console.error('Failed to update attendance:', err);
      setToastSuccess('Failed to save status update.');
      setTimeout(() => setToastSuccess(null), 3000);
    }
  };

  // Bulk mark all members on this day
  const handleBulkMark = async (status: 'PRESENT' | 'ABSENT') => {
    if (attendanceList.length === 0) return;

    // Optimistic UI update
    setAttendanceList((prev) => prev.map((m) => ({ ...m, status })));

    try {
      setSaving(true);
      await ClubAttendanceService.bulkMarkAttendance({
        organizationUuid: orgUuid,
        attendanceDate: selectedDate,
        records: attendanceList.map((m) => ({
          organizationMemberUuid: m.organizationMemberUuid,
          status,
        })),
      });

      setToastSuccess(`All athletes marked as ${status.toLowerCase()}!`);
      setTimeout(() => setToastSuccess(null), 3000);
      loadAttendanceData(selectedDate);
    } catch (err: any) {
      console.error('Bulk mark failed:', err);
      setErrorMessage('Failed to bulk mark attendance.');
    } finally {
      setSaving(false);
    }
  };

  // Filter by search & status
  const filteredMembers = useMemo(() => {
    return attendanceList.filter((m) => {
      const matchSearch =
        (m.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.phone || '').includes(searchTerm);

      if (!matchSearch) return false;

      if (statusFilter === 'ALL') return true;
      return (m.status || 'UNMARKED') === statusFilter;
    });
  }, [attendanceList, searchTerm, statusFilter]);

  // FIX FOR DUPLICATE: Exclude self from the bottom roster because they are already prominently featured in the Top Check-In Card
  const displayRoster = useMemo(() => {
    if (myAttendanceRecord) {
      return filteredMembers.filter((m) => !isMemberSelf(m));
    }
    return filteredMembers;
  }, [filteredMembers, myAttendanceRecord]);

  const presentCount = attendanceList.filter((m) => m.status === 'PRESENT').length;
  const absentCount = attendanceList.filter((m) => m.status === 'ABSENT').length;
  const unmarkedCount = attendanceList.filter((m) => m.status === 'UNMARKED').length;
  const totalCount = attendanceList.length;
  const attendanceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  const formattedDate = useMemo(() => {
    const d = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    return {
      weekday: d.toLocaleDateString('en-GB', { weekday: 'short' }),
      day: d.toLocaleDateString('en-GB', { day: '2-digit' }),
      month: d.toLocaleDateString('en-GB', { month: 'short' }),
      year: d.getFullYear(),
      full: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
    };
  }, [selectedDate]);

  const isToday = selectedDate === getLocalDateString();
  const todayStr = getLocalDateString();

  // Build 7-day interactive strip centered around selectedDate (-3 to +3 days)
  const weekDays = useMemo(() => {
    const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + (i - 3));
      const iso = getLocalDateString(d);
      return {
        iso,
        shortDay: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3),
        dayNum: d.getDate(),
        isSelected: iso === selectedDate,
        isToday: iso === todayStr,
      };
    });
  }, [selectedDate, todayStr]);

  // SVG Ring geometry (r=27 -> circumference ~ 169.65)
  const ringRadius = 27;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (attendanceRate / 100) * ringCircumference;

  return (
    <div className="p-3.5 sm:p-6 md:p-8 pb-28 md:pb-10 max-w-7xl mx-auto space-y-4 sm:space-y-6 md:space-y-8 animate-in fade-in duration-300">
      {/* Toast Notification Banner */}
      {toastSuccess && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2.5 bg-emerald-950/95 border border-emerald-500/40 text-emerald-200 px-4 py-2.5 rounded-2xl shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-bold">{toastSuccess}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 sm:p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ── HEADER SECTION (DESKTOP) ── */}
      <div className="hidden md:block bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                Club Attendance
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {totalCount} {totalCount === 1 ? 'Member' : 'Members'}
              </span>
              {!canTakeAttendance && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface border border-border/70 text-text-muted">
                  <User className="w-3 h-3 text-primary" />
                  Athlete Mode
                </span>
              )}
            </div>
            <p className="text-sm text-text-muted mt-1">
              Track daily athlete check-ins and attendance records for {orgName}.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleShiftDate(-1)}
              className="p-2 rounded-xl bg-surface border border-border/80 text-foreground/75 hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border/80 hover:border-primary/40 transition-colors">
              <CalendarIcon className="w-4 h-4 text-primary shrink-0" />
              <div className="flex items-baseline gap-1.5 text-xs font-semibold text-foreground whitespace-nowrap">
                <span>{formattedDate.weekday},</span>
                <span className="tabular-nums">
                  {formattedDate.day} {formattedDate.month} {formattedDate.year}
                </span>
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="Choose custom date"
              />
            </div>

            <button
              type="button"
              onClick={() => handleShiftDate(1)}
              className="p-2 rounded-xl bg-surface border border-border/80 text-foreground/75 hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {!isToday && (
              <button
                type="button"
                onClick={handleSetToday}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-primary/12 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
              >
                Today
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Total Roster</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{totalCount}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Present</p>
              <div className="flex items-baseline gap-1.5 tabular-nums mt-0.5">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{presentCount}</span>
                <span className="text-xs font-semibold text-text-muted">({attendanceRate}%)</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Check className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Absent</p>
              <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">{absentCount}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <X className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Unmarked</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{unmarkedCount}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* ── STYLISH MOBILE ATTENDANCE EXPERIENCE ── */}
      <div className="block md:hidden space-y-4">
        {/* 1. Clean Editorial Top Bar */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-foreground tracking-tight leading-none">
                Club Attendance
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/12 text-primary border border-primary/20">
                {formattedDate.month} {formattedDate.year}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-muted-foreground mt-1 truncate">
              {orgName} • {totalCount} {totalCount === 1 ? 'Member' : 'Members'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isToday && (
              <button
                onClick={handleSetToday}
                className="h-9 px-3 rounded-full bg-primary/12 text-primary border border-primary/25 text-[11px] font-black active:scale-95 transition-all cursor-pointer"
              >
                Today
              </button>
            )}
            <label
              className="relative w-9 h-9 rounded-full bg-card border border-border/80 flex items-center justify-center text-foreground/75 hover:text-primary active:scale-95 transition-all cursor-pointer shadow-2xs"
              title="Pick date"
            >
              <CalendarIcon className="w-4 h-4" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
            </label>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="w-9 h-9 rounded-full bg-card border border-border/80 flex items-center justify-center text-foreground/75 hover:text-primary active:scale-95 transition-all cursor-pointer shadow-2xs"
              title="Sync"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>
        </div>

        {/* 2. Sleek Unified 7-Day Week Strip */}
        <div
          className="rounded-2xl border px-1.5 py-2 shadow-xs flex items-center gap-0.5"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <button
            onClick={() => handleShiftDate(-7)}
            className="w-6 h-10 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface active:scale-90 transition-all shrink-0 cursor-pointer"
            title="Previous Week"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="grid grid-cols-7 gap-0.5 flex-1">
            {weekDays.map((d) => (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelectedDate(d.iso)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer active:scale-95 ${d.isSelected
                  ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                  : 'hover:bg-surface text-foreground'
                  }`}
              >
                <span
                  className={`text-[9px] font-bold uppercase tracking-wide leading-none ${d.isSelected
                    ? 'text-primary-foreground/80'
                    : d.isToday
                      ? 'text-primary'
                      : 'text-muted-foreground'
                    }`}
                >
                  {d.shortDay}
                </span>
                <span
                  className={`text-xs font-black font-mono mt-1.5 leading-none ${!d.isSelected && d.isToday ? 'text-primary' : ''
                    }`}
                >
                  {d.dayNum}
                </span>
                <span
                  className={`w-3 h-[2px] rounded-full mt-1 ${d.isToday
                    ? d.isSelected
                      ? 'bg-primary-foreground/80'
                      : 'bg-primary'
                    : 'bg-transparent'
                    }`}
                />
              </button>
            ))}
          </div>

          <button
            onClick={() => handleShiftDate(7)}
            className="w-6 h-10 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface active:scale-90 transition-all shrink-0 cursor-pointer"
            title="Next Week"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3. Hero Attendance Ring Card */}
        <div
          className="rounded-[24px] border p-4 shadow-xs space-y-3.5"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="flex items-center gap-3.5">
            {/* Circular SVG Attendance Gauge */}
            <div className="relative w-[70px] h-[70px] shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 68 68">
                <circle
                  cx="34"
                  cy="34"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-foreground/10"
                />
                <circle
                  cx="34"
                  cy="34"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="text-emerald-500 transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-black font-mono text-foreground leading-none">
                  {attendanceRate}%
                </span>
              </div>
            </div>

            {/* Live Attendance Breakdown */}
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-sm font-black text-foreground tracking-tight leading-tight truncate">
                  {presentCount === 0
                    ? 'Attendance Open'
                    : presentCount === totalCount && totalCount > 0
                      ? 'All Members Present'
                      : `${presentCount} of ${totalCount} Checked In`}
                </div>
                <span className="text-[10.5px] font-semibold text-muted-foreground shrink-0">
                  {isToday ? `Today, ${formattedDate.day} ${formattedDate.month}` : `${formattedDate.day} ${formattedDate.month}`}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10px] font-black bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>{presentCount} In</span>
                </div>
                <div className="flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10px] font-black bg-rose-500/12 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span>{absentCount} Out</span>
                </div>
                <div className="flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10px] font-bold bg-surface text-muted-foreground border border-border/70">
                  <span>{unmarkedCount} Left</span>
                </div>
              </div>
            </div>
          </div>

          {/* Admin / Coach Quick Bulk Pill Row */}
          {canTakeAttendance && totalCount > 0 && (
            <div className="pt-3 border-t border-border/60 grid grid-cols-2 gap-2">
              <button
                onClick={() => handleBulkMark('PRESENT')}
                disabled={saving}
                className="py-2 px-3 rounded-xl text-[11px] font-black bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark All In</span>
              </button>
              <button
                onClick={() => handleBulkMark('ABSENT')}
                disabled={saving}
                className="py-2 px-3 rounded-xl text-[11px] font-black bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <X className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Mark All Out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── DESKTOP BULK ACTIONS MOVED TO TOOLBAR ── */}

      {/* ── DESKTOP SELF ATTENDANCE CARD ── */}
      {myAttendanceRecord && (
        <div className="hidden md:flex items-center justify-between gap-6 rounded-2xl bg-card border border-border/80 px-5 py-4 shadow-xs">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-xl bg-primary/10 overflow-hidden flex items-center justify-center">
                  {myAttendanceRecord.photo ? (
                    <img
                      src={UserService.getPhotoUrl(myAttendanceRecord.photo)}
                      alt={myAttendanceRecord.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-base font-bold text-primary">
                      {myAttendanceRecord.fullName?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ring-2 ring-card ${
                    myAttendanceRecord.status === 'PRESENT'
                      ? 'bg-emerald-600'
                      : myAttendanceRecord.status === 'ABSENT'
                      ? 'bg-rose-600'
                      : 'bg-amber-400'
                  }`}
                />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground truncate">
                  {myAttendanceRecord.fullName}
                </h3>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-primary/12 text-primary">
                  You
                </span>
                <span className="text-[11px] font-medium text-text-muted capitalize">
                  · {(myAttendanceRecord.role || role || 'Member').toLowerCase()}
                </span>
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                {myAttendanceRecord.status === 'PRESENT' ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    Checked in{myAttendanceRecord.checkInTime ? ` at ${String(myAttendanceRecord.checkInTime).slice(0, 5)}` : ''}
                    {isToday ? ' today' : ` · ${formattedDate.full}`}
                  </span>
                ) : myAttendanceRecord.status === 'ABSENT' ? (
                  <span className="text-rose-600 dark:text-rose-400 font-medium">
                    Marked absent{isToday ? ' today' : ` · ${formattedDate.full}`}
                  </span>
                ) : (
                  <span>
                    {isToday ? 'Mark your own attendance for today' : `Your attendance for ${formattedDate.full}`}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-border/80 shrink-0">
            <button
              type="button"
              onClick={() => handleStatusChange(myAttendanceRecord.organizationMemberUuid, 'PRESENT')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                myAttendanceRecord.status === 'PRESENT'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-text-muted hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Present</span>
            </button>
            <button
              type="button"
              onClick={() => handleStatusChange(myAttendanceRecord.organizationMemberUuid, 'ABSENT')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                myAttendanceRecord.status === 'ABSENT'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-text-muted hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              <X className="w-3.5 h-3.5" />
              <span>Absent</span>
            </button>
          </div>
        </div>
      )}

      {/* ── STYLISH MOBILE SELF CHECK-IN CARD ── */}
      {myAttendanceRecord && (
        <div
          className={`block md:hidden px-4 py-3.5 rounded-[22px] border shadow-xs transition-all ${myAttendanceRecord.status === 'PRESENT'
            ? 'bg-emerald-500/8 dark:bg-emerald-500/12 border-emerald-500/35'
            : myAttendanceRecord.status === 'ABSENT'
              ? 'bg-rose-500/8 dark:bg-rose-500/12 border-rose-500/35'
              : 'bg-primary/6 dark:bg-primary/10 border-primary/25'
            }`}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Left: Circular Avatar with Status Ring + Name */}
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-full overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-offset-2 ring-offset-background ${myAttendanceRecord.status === 'PRESENT'
                  ? 'ring-emerald-500 bg-emerald-500/15'
                  : myAttendanceRecord.status === 'ABSENT'
                    ? 'ring-rose-500 bg-rose-500/15'
                    : 'ring-primary/50 bg-primary/15'
                  }`}
              >
                {myAttendanceRecord.photo ? (
                  <img
                    src={UserService.getPhotoUrl(myAttendanceRecord.photo)}
                    alt={myAttendanceRecord.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-black text-primary font-mono">
                    {myAttendanceRecord.fullName?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-foreground truncate">
                    {myAttendanceRecord.fullName}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-primary text-primary-foreground shrink-0">
                    You
                  </span>
                </div>
                <div className="text-[11px] font-semibold truncate mt-0.5">
                  {myAttendanceRecord.status === 'PRESENT' ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                      Checked in{myAttendanceRecord.checkInTime ? ` at ${String(myAttendanceRecord.checkInTime).slice(0, 5)}` : ''}
                    </span>
                  ) : myAttendanceRecord.status === 'ABSENT' ? (
                    <span className="text-rose-700 dark:text-rose-400 font-bold">Marked absent</span>
                  ) : (
                    <span className="text-muted-foreground">Tap ✓ to check yourself in</span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Tactile Circular Check-In / Out Buttons */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleStatusChange(myAttendanceRecord.organizationMemberUuid, 'PRESENT')}
                aria-label="Mark yourself present"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${myAttendanceRecord.status === 'PRESENT'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 scale-105'
                  : 'bg-card border border-border/80 text-foreground/60 hover:border-emerald-500/50 hover:text-emerald-600'
                  }`}
              >
                <Check className="w-4 h-4 stroke-[3]" />
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange(myAttendanceRecord.organizationMemberUuid, 'ABSENT')}
                aria-label="Mark yourself absent"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${myAttendanceRecord.status === 'ABSENT'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 scale-105'
                  : 'bg-card border border-border/80 text-foreground/60 hover:border-rose-500/50 hover:text-rose-600'
                  }`}
              >
                <X className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── ATHLETE ROSTER DIRECTORY ── */}
      <div className="space-y-3 sm:space-y-4">
        {/* Search & Status Filter Bar (Mobile Untouched) */}
        <div className="flex md:hidden flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search athletes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary border transition-all"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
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

          {/* Status Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar shrink-0">
            {(
              [
                { key: 'ALL', label: 'All', count: totalCount },
                { key: 'PRESENT', label: 'Present', count: presentCount },
                { key: 'ABSENT', label: 'Absent', count: absentCount },
                { key: 'UNMARKED', label: 'Pending', count: unmarkedCount },
              ] as const
            ).map((filter) => {
              const active = statusFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  onClick={() => setStatusFilter(filter.key)}
                  className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold tracking-tight transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'border text-foreground/70 hover:text-foreground'
                    }`}
                  style={{
                    backgroundColor: !active ? 'var(--athlon-card)' : undefined,
                    borderColor: !active ? 'var(--athlon-border)' : undefined,
                  }}
                >
                  <span>{filter.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${active
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-surface text-muted-foreground'
                      }`}
                  >
                    {filter.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Unified Filter, Bulk Actions & Search Bar */}
        <div className="hidden md:flex p-2 rounded-2xl bg-card border border-border/80 items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-1">
            {(
              [
                { key: 'ALL', label: 'All', count: totalCount },
                { key: 'PRESENT', label: 'Present', count: presentCount },
                { key: 'ABSENT', label: 'Absent', count: absentCount },
                { key: 'UNMARKED', label: 'Pending', count: unmarkedCount },
              ] as const
            ).map((filter) => {
              const active = statusFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  onClick={() => setStatusFilter(filter.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
                  }`}
                >
                  <span>{filter.label}</span>
                  <span className={`text-[11px] tabular-nums ${active ? 'text-primary' : 'text-text-muted/70'}`}>
                    {filter.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canTakeAttendance && totalCount > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleBulkMark('PRESENT')}
                  disabled={saving}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  All Present
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkMark('ABSENT')}
                  disabled={saving}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <X className="w-3.5 h-3.5" />
                  All Absent
                </button>
              </div>
            )}

            <div className="relative w-64 shrink-0">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search athletes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface/60 border border-border/70 text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 transition-colors"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Roster List or Empty State */}
        {loading ? (
          <div
            className="py-16 sm:py-20 flex flex-col items-center justify-center gap-2.5 rounded-3xl border shadow-sm"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <Loader2 className="w-7 h-7 text-primary animate-spin" />
            <p className="text-xs font-semibold text-foreground/50">Loading club attendance...</p>
          </div>
        ) : displayRoster.length === 0 ? (
          <div
            className="py-12 sm:py-16 px-4 sm:px-6 text-center space-y-2.5 rounded-3xl border shadow-sm"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="w-12 h-12 rounded-2xl bg-foreground/5 border border-foreground/10 mx-auto flex items-center justify-center text-foreground/40">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-foreground">
                {searchTerm || statusFilter !== 'ALL'
                  ? 'No matching athletes found'
                  : myAttendanceRecord
                    ? 'No Other Club Athletes'
                    : 'No Club Athletes Found'}
              </h3>
              <p className="text-xs text-foreground/50 max-w-sm mx-auto mt-1">
                {searchTerm || statusFilter !== 'ALL'
                  ? 'Try clearing your search query or switching your status filter.'
                  : myAttendanceRecord
                    ? 'Your attendance is marked above. Other club athletes will appear here once added.'
                    : 'Add members in the Club Members tab to track daily team attendance.'}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* ── DESKTOP TABLE VIEW ── */}
            <div className="hidden md:block rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/70 bg-surface/50">
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Athlete</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted">Role</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-center">Attendance Status</th>
                      <th className="px-5 py-3.5 text-xs font-semibold text-text-muted text-right">Check-in Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {displayRoster.map((member) => {
                      const isPresent = member.status === 'PRESENT';
                      const isAbsent = member.status === 'ABSENT';
                      const canModify = canTakeAttendance;

                      return (
                        <tr
                          key={member.organizationMemberUuid}
                          className="hover:bg-surface/40 transition-colors"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-primary/10 overflow-hidden flex items-center justify-center shrink-0">
                                {member.photo ? (
                                  <img
                                    src={UserService.getPhotoUrl(member.photo)}
                                    alt={member.fullName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs font-bold text-primary">
                                    {member.fullName?.charAt(0)?.toUpperCase() || 'A'}
                                  </span>
                                )}
                              </div>
                              <div>
                                <div className="font-semibold text-sm text-foreground">
                                  {member.fullName}
                                </div>
                                <div className="text-xs font-mono text-text-muted flex items-center gap-1 mt-0.5">
                                  <Phone className="w-3 h-3 text-primary/70" />
                                  <span>{member.phone ? `+91 ${member.phone}` : '—'}</span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-surface border border-border/70 text-foreground/80 inline-flex items-center gap-1.5">
                              {member.role === 'ADMIN' ? (
                                <Shield className="w-3.5 h-3.5 text-purple-500" />
                              ) : member.role === 'COACH' ? (
                                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                              ) : (
                                <User className="w-3.5 h-3.5 text-primary/70" />
                              )}
                              <span>{member.role || 'MEMBER'}</span>
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            {canModify ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(member.organizationMemberUuid, 'PRESENT')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer border ${
                                    isPresent
                                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                                      : 'bg-card border-border/80 text-text-muted hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-600/40'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Present</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(member.organizationMemberUuid, 'ABSENT')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer border ${
                                    isAbsent
                                      ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                                      : 'bg-card border-border/80 text-text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-600/40'
                                  }`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Absent</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex justify-center">
                                <span
                                  className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 ${
                                    isPresent
                                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                      : isAbsent
                                      ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                      : 'bg-surface text-text-muted'
                                  }`}
                                >
                                  {member.status || 'Unmarked'}
                                </span>
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <span className="text-xs font-mono text-text-muted">
                              {member.checkInTime ? String(member.checkInTime).slice(0, 5) : '—'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── STYLISH MOBILE ATHLETE ROLL-CALL LIST ── */}
            <div
              className="block md:hidden rounded-[24px] border shadow-xs overflow-hidden divide-y divide-border/50"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              {displayRoster.map((member) => {
                const isPresent = member.status === 'PRESENT';
                const isAbsent = member.status === 'ABSENT';
                const canModify = canTakeAttendance;

                return (
                  <div
                    key={member.organizationMemberUuid}
                    className={`px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${isPresent
                      ? 'bg-emerald-500/[0.04]'
                      : isAbsent
                        ? 'bg-rose-500/[0.04]'
                        : ''
                      }`}
                  >
                    {/* Left: Circular Avatar with Status Ring + Athlete Name & Meta */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center shrink-0 ring-2 ${isPresent
                          ? 'ring-emerald-500/80 bg-emerald-500/10'
                          : isAbsent
                            ? 'ring-rose-500/80 bg-rose-500/10'
                            : 'ring-border bg-primary/10'
                          }`}
                      >
                        {member.photo ? (
                          <img
                            src={UserService.getPhotoUrl(member.photo)}
                            alt={member.fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-black text-primary font-mono">
                            {member.fullName?.charAt(0)?.toUpperCase() || 'M'}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-black text-foreground truncate leading-tight">
                            {member.fullName}
                          </h4>
                          {member.phone && (
                            <a
                              href={`tel:${member.phone}`}
                              className="w-5 h-5 rounded-full bg-surface border border-border/70 flex items-center justify-center text-muted-foreground hover:text-primary active:scale-90 transition shrink-0"
                              title="Call Athlete"
                            >
                              <Phone className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground truncate mt-0.5">
                          <span className="capitalize">{(member.role || 'Member').toLowerCase()}</span>
                          {isPresent ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                              • In{member.checkInTime ? ` ${String(member.checkInTime).slice(0, 5)}` : ''}
                            </span>
                          ) : isAbsent ? (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">• Absent</span>
                          ) : (
                            <span className="opacity-70">• Pending</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Tactile Circular Check / Cross Toggle Buttons */}
                    {canModify ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(member.organizationMemberUuid, 'PRESENT')}
                          aria-label={`Mark ${member.fullName} present`}
                          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${isPresent
                            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 scale-105'
                            : 'bg-surface border border-border/80 text-foreground/55 hover:border-emerald-500/50 hover:text-emerald-600'
                            }`}
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStatusChange(member.organizationMemberUuid, 'ABSENT')}
                          aria-label={`Mark ${member.fullName} absent`}
                          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${isAbsent
                            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 scale-105'
                            : 'bg-surface border border-border/80 text-foreground/55 hover:border-rose-500/50 hover:text-rose-600'
                            }`}
                        >
                          <X className="w-4 h-4 stroke-[3]" />
                        </button>
                      </div>
                    ) : (
                      <div className="shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 border ${isPresent
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                            : isAbsent
                              ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/25'
                              : 'bg-surface text-muted-foreground border-border/80'
                            }`}
                        >
                          {isPresent ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : isAbsent ? <X className="w-2.5 h-2.5 stroke-[3]" /> : null}
                          {member.status || 'PENDING'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}