'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  Users,
  Calendar,
  Clock,
  Plus,
  Edit2,
  Trash2,
  X,
  Loader2,
  Search,
  Building2,
  MapPin,
  IndianRupee,
  GraduationCap,
  Target,
  ChevronDown,
  ChevronUp,
  Layers,
  ArrowRight,
  Check,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import {
  AcademyService,
  AcademyBatchItem,
  AcademyCentre,
  AcademyFacility,
} from '@/lib/api/academy';
import { useOrgSports } from '@/lib/hooks/useOrgSports';
import { usePermissions } from '@/hooks/use-permissions';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

/* ─── Constants & Metadata ─── */
const DAYS_OF_WEEK = [
  { key: 'MON', label: 'M' },
  { key: 'TUE', label: 'T' },
  { key: 'WED', label: 'W' },
  { key: 'THU', label: 'T' },
  { key: 'FRI', label: 'F' },
  { key: 'SAT', label: 'S' },
  { key: 'SUN', label: 'S' },
];

const LEVEL_OPTIONS = [
  { value: 'BEGINNER', label: 'Beginner', color: 'text-sky-400 bg-sky-500/10 border-sky-500/25' },
  { value: 'INTERMEDIATE', label: 'Intermediate', color: 'text-violet-400 bg-violet-500/10 border-violet-500/25' },
  { value: 'ADVANCED', label: 'Advanced', color: 'text-amber-400 bg-amber-500/10 border-amber-500/25' },
  { value: 'ELITE', label: 'Elite', color: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
  { value: 'PRO', label: 'Pro', color: 'text-primary bg-primary/10 border-primary/25' },
];

const AGE_CATEGORIES = ['U9', 'U11', 'U13', 'U15', 'U17', 'U19', 'OPEN', 'ADULTS', 'MASTERS'];

const SPORT_META: Record<string, { label: string; emoji: string }> = {
  BADMINTON: { label: 'Badminton', emoji: '🏸' },
  CRICKET: { label: 'Cricket', emoji: '🏏' },
  FOOTBALL: { label: 'Football', emoji: '⚽' },
  TENNIS: { label: 'Tennis', emoji: '🎾' },
  TABLE_TENNIS: { label: 'Table Tennis', emoji: '🏓' },
  BASKETBALL: { label: 'Basketball', emoji: '🏀' },
  SWIMMING: { label: 'Swimming', emoji: '🏊' },
  VOLLEYBALL: { label: 'Volleyball', emoji: '🏐' },
  SQUASH: { label: 'Squash', emoji: '🎾' },
  PICKLEBALL: { label: 'Pickleball', emoji: '🏓' },
  OTHER: { label: 'Multi-Sport', emoji: '🏅' },
};

function getSportEmoji(sport?: string) {
  if (!sport) return '🎯';
  const key = sport.toUpperCase().replace(/\s+/g, '_');
  return SPORT_META[key]?.emoji ?? '🎯';
}

/* ─── Time Helper Functions ─── */
function formatTime12h(time24: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) return time24;
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h ? h : 12;
  return `${h.toString().padStart(2, '0')}:${m} ${ampm}`;
}

function parseTimeTo24h(timeStr: string): string {
  if (!timeStr) return '06:00';
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(timeStr)) {
    return timeStr.slice(0, 5);
  }
  const match = timeStr.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return '06:00';
  let [_, hStr, m, period] = match;
  let h = parseInt(hStr, 10);
  if (period) {
    if (period.toUpperCase() === 'PM' && h < 12) h += 12;
    if (period.toUpperCase() === 'AM' && h === 12) h = 0;
  }
  return `${h.toString().padStart(2, '0')}:${m}`;
}

function parseDays(d?: string): string[] {
  return d ? d.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean) : [];
}

/* ─── Tiny Input Component ─── */
function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  colSpan = false,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  colSpan?: boolean;
}) {
  return (
    <div className={colSpan ? 'col-span-2' : ''}>
      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition"
      />
    </div>
  );
}

export default function CoachingBatchesPage() {
  const params = useParams();
  const orgId = (params?.orgId as string) || '';
  const { getActiveOrganization, organizations } = useWorkspaceStore();
  const activeOrg = getActiveOrganization() || organizations.find((o) => o.id === orgId);
  const orgName = activeOrg?.name ?? 'Academy Workspace';
  const { sports: orgSports } = useOrgSports(orgId);
  const { canManageModule } = usePermissions(orgId);
  const canManage = canManageModule('batches');

  const sportOptions = useMemo(() => {
    if (orgSports.length > 0) {
      return orgSports.map((s) => {
        const key = s.toUpperCase().replace(/[\s\-_/]+/g, '_');
        const meta = SPORT_META[key] || { label: s, emoji: getSportEmoji(s) };
        return {
          value: key,
          label: `${meta.emoji} ${meta.label}`,
          emoji: meta.emoji,
          name: meta.label,
        };
      });
    }
    return [
      {
        value: 'BADMINTON',
        label: '🏸 Badminton',
        emoji: '🏸',
        name: 'Badminton',
      },
    ];
  }, [orgSports]);

  const [batches, setBatches] = useState<AcademyBatchItem[]>([]);
  const [centres, setCentres] = useState<AcademyCentre[]>([]);
  const [facilities, setFacilities] = useState<AcademyFacility[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSport, setSelectedSport] = useState('ALL');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<AcademyBatchItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deletingBatch, setDeletingBatch] = useState<AcademyBatchItem | null>(null);

  const [batchName, setBatchName] = useState('');
  const [sportType, setSportType] = useState('BADMINTON');
  const [level, setLevel] = useState('BEGINNER');
  const [ageCategory, setAgeCategory] = useState('U15');
  const [programFocus, setProgramFocus] = useState('');
  const [coachName, setCoachName] = useState('');
  const [centreUuid, setCentreUuid] = useState('');
  const [facilityUuid, setFacilityUuid] = useState('');
  const [selectedDays, setSelectedDays] = useState<string[]>(['MON', 'WED', 'FRI']);
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('07:30');
  const [maxCapacity, setMaxCapacity] = useState(20);
  const [monthlyFee, setMonthlyFee] = useState<number | ''>(3500);
  const [status, setStatus] = useState<'ACTIVE' | 'FULL' | 'ARCHIVED'>('ACTIVE');

  const loadData = async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const [batchData, centreData, facilityData] = await Promise.all([
        AcademyService.getBatches(orgId),
        AcademyService.getCentres(orgId),
        AcademyService.getFacilities(orgId),
      ]);
      setBatches(batchData || []);
      setCentres(centreData || []);
      setFacilities(facilityData || []);
    } catch (e) {
      console.error('Failed to load coaching batches:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orgId]);

  const openCreateModal = () => {
    const entStore = useOrgEntitlementsStore.getState();
    if (activeOrg?.type === 'ACADEMY') {
      if (entStore.isExpired(orgId, 'ACADEMY')) {
        entStore.openTrialExpiredPaywall(orgId, 'ACADEMY');
        return;
      }
      if (!entStore.canAddBatch(orgId, batches.length)) {
        entStore.openQuotaPaywall(
          orgId,
          'ACADEMY',
          'MAX_BATCHES',
          'Active Batch Schedule Limit Reached',
          entStore.academyByOrg[orgId]?.currentBatches ?? batches.length,
          entStore.academyByOrg[orgId]?.maxBatches ?? 1
        );
        return;
      }
    } else if (activeOrg?.type === 'COACH') {
      if (entStore.isExpired(orgId, 'COACH')) {
        entStore.openTrialExpiredPaywall(orgId, 'COACH');
        return;
      }
    }

    const defaultKey = sportOptions[0]?.value || 'BADMINTON';
    setEditingBatch(null);
    setBatchName('');
    setSportType(defaultKey);
    setLevel('BEGINNER');
    setAgeCategory('U15');
    setProgramFocus('');
    setCoachName('');
    setCentreUuid(centres[0]?.centreUuid || '');
    setFacilityUuid('');
    setSelectedDays(['MON', 'WED', 'FRI']);
    setStartTime('06:00');
    setEndTime('07:30');
    setMaxCapacity(20);
    setMonthlyFee(3500);
    setStatus('ACTIVE');
    setShowModal(true);
  };

  const openEditModal = (batch: AcademyBatchItem) => {
    setEditingBatch(batch);
    setBatchName(batch.batchName || '');
    setSportType((batch.sportType || 'BADMINTON').toUpperCase());
    setLevel((batch.level || 'BEGINNER').toUpperCase());
    setAgeCategory(batch.ageCategory || 'U15');
    setProgramFocus(batch.programFocus || '');
    setCoachName(batch.coachName || '');
    setCentreUuid(batch.centreUuid || '');
    setFacilityUuid(batch.facilityUuid || '');
    setSelectedDays(parseDays(batch.daysOfWeek));
    setStartTime(parseTimeTo24h(batch.startTime || '06:00'));
    setEndTime(parseTimeTo24h(batch.endTime || '07:30'));
    setMaxCapacity(batch.maxCapacity ?? 20);
    setMonthlyFee(batch.monthlyFee !== undefined ? batch.monthlyFee : '');
    setStatus((batch.status as any) || 'ACTIVE');
    setShowModal(true);
  };

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim()) return;
    setSaving(true);
    setErrorMsg('');

    try {
      const matchedCentre = centres.find((c) => c.centreUuid === centreUuid);
      const matchedFacility = facilities.find((f) => f.facilityUuid === facilityUuid);

      const payload: Partial<AcademyBatchItem> = {
        organizationUuid: orgId,
        batchName,
        sportType,
        level,
        ageCategory,
        programFocus,
        coachName,
        centreUuid: centreUuid || undefined,
        centreName: matchedCentre?.name || undefined,
        facilityUuid: facilityUuid || undefined,
        courtName: matchedFacility?.name || undefined,
        daysOfWeek: selectedDays.join(','),
        startTime,
        endTime,
        maxCapacity: Number(maxCapacity) || 20,
        monthlyFee: monthlyFee !== '' ? Number(monthlyFee) : undefined,
        status,
      };

      if (editingBatch) {
        const updated = await AcademyService.updateBatch({
          ...payload,
          batchUuid: editingBatch.batchUuid,
        });
        setBatches((prev) =>
          prev.map((b) => (b.batchUuid === updated.batchUuid ? updated : b))
        );
        setSuccessMsg(`"${batchName}" updated`);
      } else {
        const created = await AcademyService.createBatch(payload);
        setBatches((prev) => [created, ...prev]);
        setSuccessMsg(`"${batchName}" created`);
      }

      setShowModal(false);
      await loadData();
      if (activeOrg?.type === 'ACADEMY') {
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'ACADEMY');
      }
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err: any) {
      console.error('Failed to save batch:', err);
      setErrorMsg(err?.data?.message || err.message || 'Failed to save batch.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (batch: AcademyBatchItem) => {
    setDeletingBatch(null);
    try {
      await AcademyService.deleteBatch(batch.batchUuid);
      setBatches((p) => p.filter((b) => b.batchUuid !== batch.batchUuid));
      if (activeOrg?.type === 'ACADEMY') {
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'ACADEMY');
      }
      setSuccessMsg(`"${batch.batchName}" removed`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      console.error(e);
      alert('Could not delete batch.');
    }
  };

  const filteredBatches = batches.filter((b) => {
    const q = searchTerm.toLowerCase().trim();
    const matchQuery =
      !q ||
      [b.batchName, b.coachName, b.sportType, b.courtName, b.centreName, b.ageCategory, b.level].some(
        (v) => v?.toLowerCase().includes(q)
      );
    const matchSport =
      selectedSport === 'ALL' ||
      b.sportType?.toUpperCase() === selectedSport.toUpperCase();
    const matchLevel =
      selectedLevel === 'ALL' ||
      b.level?.toUpperCase() === selectedLevel.toUpperCase();
    const matchStatus =
      selectedStatus === 'ALL' ||
      b.status?.toUpperCase() === selectedStatus.toUpperCase();

    return matchQuery && matchSport && matchLevel && matchStatus;
  });

  const totalBatches = batches.length;
  const activeBatches = batches.filter((b) => (b.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length;
  const totalEnrolled = batches.reduce((s, b) => s + (b.enrolledCount ?? 0), 0);
  const totalCapacity = batches.reduce((s, b) => s + (b.maxCapacity ?? 20), 0);

  const modalFilteredFacilities = centreUuid
    ? facilities.filter((f) => f.centreUuid === centreUuid)
    : facilities;

  return (
    <>
    {/* ── MOBILE VIEW (< md) — UNTOUCHED ── */}
    <div className="block md:hidden min-h-screen bg-background px-4 pt-3 pb-28 sm:p-6 max-w-5xl mx-auto space-y-4">

      {/* ── TOAST NOTIFICATIONS ── */}
      {(successMsg || errorMsg) && (
        <div className="space-y-2">
          {successMsg && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-red-500/12 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errorMsg}
            </div>
          )}
        </div>
      )}

      {/* ── UNIFIED HERO HEADER & TELEMETRY CARD ── */}
      <div
        className="rounded-[22px] border shadow-xs overflow-hidden"
        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
      >
        <div className="px-4 pt-3.5 pb-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-tight whitespace-nowrap">
                Coaching Batches
              </h1>
              <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {orgName} • {totalBatches} batch{totalBatches !== 1 ? 'es' : ''}
              </p>
            </div>
          </div>

          <Link
            href={`/org/${orgId}/facilities`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 shrink-0"
          >
            <Layers className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
            <span>Courts</span>
            <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/12 text-cyan-700 dark:text-cyan-400 font-mono text-[10px] font-black">
              {facilities.length}
            </span>
          </Link>
        </div>

        {/* 3-Column Live Telemetry Strip */}
        <div className="grid grid-cols-3 divide-x divide-border/60 border-t border-border/70 bg-surface/55 py-2.5 text-center">
          <div className="px-2">
            <div className="text-sm font-mono font-black text-indigo-600 dark:text-indigo-400 leading-tight">
              {activeBatches}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Batches
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400 leading-tight">
              {totalEnrolled}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Enrolled
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-primary leading-tight">
              {totalCapacity}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Total Seats
            </div>
          </div>
        </div>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ── */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search batch, coach, court, sport..."
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl text-xs sm:text-sm font-medium text-foreground placeholder:text-muted-foreground/70 bg-card border border-border/80 focus:outline-none focus:border-primary transition-all shadow-2xs"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sport Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedSport('ALL')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${selectedSport === 'ALL'
                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
              }`}
          >
            All Sports ({totalBatches})
          </button>

          {sportOptions.map((sport) => {
            const count = batches.filter(
              (b) => b.sportType?.toUpperCase() === sport.value
            ).length;
            const active = selectedSport === sport.value;
            return (
              <button
                key={sport.value}
                type="button"
                onClick={() => setSelectedSport(sport.value)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${active
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
                  }`}
              >
                <span>{sport.emoji}</span>
                <span>{sport.name}</span>
                {count > 0 && (
                  <span
                    className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-mono font-bold ${active
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-surface text-muted-foreground'
                      }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Level Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
          <button
            onClick={() => setSelectedLevel('ALL')}
            className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition-all shrink-0 border cursor-pointer ${selectedLevel === 'ALL'
                ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/35'
                : 'bg-card text-muted-foreground border-border/80 hover:text-foreground'
              }`}
          >
            All Levels
          </button>
          {LEVEL_OPTIONS.map((lvl) => (
            <button
              key={lvl.value}
              onClick={() => setSelectedLevel(lvl.value)}
              className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition-all shrink-0 border cursor-pointer ${selectedLevel === lvl.value
                  ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/35'
                  : 'bg-card text-muted-foreground border-border/80 hover:text-foreground'
                }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="space-y-3">
        {!loading && filteredBatches.length > 0 && (
          <p className="text-[11px] text-muted-foreground font-semibold px-1">
            Showing {filteredBatches.length} of {totalBatches}
          </p>
        )}

        {loading ? (
          <div
            className="flex flex-col items-center justify-center py-16 gap-3 rounded-[22px] border"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-500 dark:text-indigo-400" />
            </div>
            <p className="text-xs text-muted-foreground font-semibold">Loading coaching batches…</p>
          </div>
        ) : filteredBatches.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4 rounded-[22px] border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Target className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-foreground tracking-tight">
                {searchTerm || selectedSport !== 'ALL' || selectedLevel !== 'ALL'
                  ? 'No matching batches'
                  : 'No coaching batches yet'}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchTerm || selectedSport !== 'ALL' || selectedLevel !== 'ALL'
                  ? 'Try adjusting your search or clearing sport and level filters.'
                  : 'Create your first coaching batch to assign coaches, schedules, courts, and students.'}
              </p>
            </div>
            {!searchTerm && canManage && (
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground text-xs font-black rounded-xl shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Create First Batch</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredBatches.map((batch) => {
              const isExpanded = expandedId === batch.batchUuid;
              const emoji = getSportEmoji(batch.sportType);
              const enrolled = batch.enrolledCount ?? 0;
              const capacity = batch.maxCapacity ?? 20;
              const pct = capacity > 0 ? Math.min(100, Math.round((enrolled / capacity) * 100)) : 0;
              const days = parseDays(batch.daysOfWeek);
              const lvlObj = LEVEL_OPTIONS.find((l) => l.value === (batch.level || 'BEGINNER').toUpperCase()) || LEVEL_OPTIONS[0];

              return (
                <div
                  key={batch.batchUuid}
                  className="rounded-[20px] border overflow-hidden transition-all shadow-2xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <button
                    className="w-full text-left p-3.5 sm:p-4 flex items-start justify-between gap-3 hover:bg-surface/40 transition cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : batch.batchUuid)}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 text-xl">
                        {emoji}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-foreground truncate leading-tight">
                            {batch.batchName}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border uppercase shrink-0 ${lvlObj.color}`}>
                            {batch.level || 'Beginner'}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase shrink-0 ${batch.status === 'ACTIVE'
                                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25'
                                : batch.status === 'FULL'
                                  ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25'
                                  : 'bg-surface text-muted-foreground border border-border/80'
                              }`}
                          >
                            {batch.status || 'ACTIVE'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 mt-1 flex-wrap text-[11px] text-muted-foreground">
                          {(batch.startTime || batch.endTime) && (
                            <span className="flex items-center gap-1 font-semibold text-foreground/80">
                              <Clock className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
                              {formatTime12h(batch.startTime || '')} – {formatTime12h(batch.endTime || '')}
                            </span>
                          )}

                          {days.length > 0 && (
                            <span className="flex items-center gap-0.5">
                              {DAYS_OF_WEEK.map((d) => (
                                <span
                                  key={d.key}
                                  className={`w-4 h-4 rounded text-[8.5px] font-bold flex items-center justify-center ${days.includes(d.key)
                                      ? 'bg-primary/15 text-primary font-black border border-primary/25'
                                      : 'text-foreground/25'
                                    }`}
                                >
                                  {d.label}
                                </span>
                              ))}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-1 text-[10.5px] text-muted-foreground truncate">
                          {batch.coachName && (
                            <span className="flex items-center gap-1 truncate font-medium">
                              <GraduationCap className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                              {batch.coachName}
                            </span>
                          )}
                          {(batch.courtName || batch.centreName) && (
                            <span className="flex items-center gap-1 truncate font-medium">
                              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                              {batch.courtName || batch.centreName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-foreground/30">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  <div className="px-4 pb-3">
                    <div className="flex items-center justify-between text-[10px] mb-1">
                      <span className="text-foreground/40 font-medium flex items-center gap-1">
                        <Users className="w-3 h-3 text-indigo-400" />
                        Roster
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {enrolled} / {capacity} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${pct >= 90 ? 'bg-rose-400' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-400'
                          }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t space-y-2.5 px-4 py-3" style={{ borderColor: 'var(--athlon-border)' }}>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        {batch.ageCategory && (
                          <div className="flex items-center justify-between">
                            <span className="text-foreground/40">Age Group</span>
                            <span className="text-foreground font-semibold">{batch.ageCategory}</span>
                          </div>
                        )}

                        {batch.monthlyFee != null && (
                          <div className="flex items-center justify-between">
                            <span className="text-foreground/40">Monthly Fee</span>
                            <span className="text-primary font-bold font-mono">
                              ₹{Number(batch.monthlyFee).toLocaleString('en-IN')}
                            </span>
                          </div>
                        )}
                      </div>

                      {batch.programFocus && (
                        <div className="text-[10px] text-foreground/50 bg-white/[0.02] p-2 rounded-xl border border-white/5 italic">
                          🎯 {batch.programFocus}
                        </div>
                      )}

                      <div
                        className="flex items-center justify-between pt-2.5 border-t"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        <Link
                          href={`/org/${orgId}/students?batchUuid=${batch.batchUuid}`}
                          className="flex items-center gap-1 text-[11px] font-bold text-primary active:opacity-70"
                        >
                          <Users className="w-3.5 h-3.5" />
                          View Students
                          <ArrowRight className="w-3 h-3" />
                        </Link>

                        {canManage && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(batch)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold text-foreground/60 hover:text-foreground border border-transparent hover:border-white/10 transition active:scale-95"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              onClick={() => setDeletingBatch(batch)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold text-red-400/70 hover:text-red-400 border border-transparent hover:border-red-500/20 transition active:scale-95"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {canManage && (
        <Athlon3DFAB
          onClick={openCreateModal}
          label="New Batch"
          title="New Batch"
          ariaLabel="New Batch"
        />
      )}
    </div>

    {/* ── DESKTOP VIEW (md and above) — REDESIGNED ── */}
    <div className="hidden md:block min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-300">
        {(successMsg || errorMsg) && (
          <div className="space-y-2">
            {successMsg && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-error/10 border border-error/25 text-error text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errorMsg}
              </div>
            )}
          </div>
        )}

        {/* Streamlined Header & 3 KPI Pods */}
        <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">
                  Coaching &amp; Batches
                </h1>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted">
                  {totalBatches} {totalBatches === 1 ? 'Batch' : 'Batches'}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                Organize training schedules, coach assignments, court slots, and student capacity for {orgName}.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={`/org/${orgId}/facilities`}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground transition-colors"
              >
                <Layers className="w-4 h-4 text-primary" />
                <span>Courts ({facilities.length})</span>
              </Link>
              {canManage && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Batch</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Active Batches</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{activeBatches}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Enrolled Trainees</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{totalEnrolled}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Total Seat Capacity</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{totalCapacity}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Unified Filter & Search Bar */}
        <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSelectedSport('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                selectedSport === 'ALL'
                  ? 'bg-primary/12 text-primary font-semibold'
                  : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
              }`}
            >
              All Sports ({totalBatches})
            </button>
            {sportOptions.map((sport) => {
              const count = batches.filter((b) => b.sportType?.toUpperCase() === sport.value).length;
              const active = selectedSport === sport.value;
              return (
                <button
                  key={sport.value}
                  type="button"
                  onClick={() => setSelectedSport(sport.value)}
                  className={`px-3 py-2 rounded-xl text-xs whitespace-nowrap transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    active
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
                  }`}
                >
                  <span>{sport.name}</span>
                  {count > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-surface text-text-muted tabular-nums font-semibold">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="px-3 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="ALL">All Levels</option>
              {LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </option>
              ))}
            </select>

            <div className="relative w-64 lg:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search batch, coach, court..."
                className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-surface border border-border/80 text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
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

        {/* Desktop 3-Column Batches Grid */}
        {loading ? (
          <div className="py-20 text-center space-y-2 rounded-2xl bg-card border border-border/80">
            <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
            <p className="text-xs text-text-muted font-medium">Loading coaching batches...</p>
          </div>
        ) : filteredBatches.length === 0 ? (
          <div className="py-16 px-8 text-center rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
              <Target className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                {searchTerm || selectedSport !== 'ALL' || selectedLevel !== 'ALL'
                  ? 'No matching batches'
                  : 'No coaching batches yet'}
              </h3>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                {searchTerm || selectedSport !== 'ALL' || selectedLevel !== 'ALL'
                  ? 'Try adjusting your search or clearing sport and level filters.'
                  : 'Create your first coaching batch to assign coaches, schedules, courts, and trainees.'}
              </p>
            </div>
            {!searchTerm && canManage && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Batch</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredBatches.map((batch) => {
              const enrolled = batch.enrolledCount ?? 0;
              const capacity = batch.maxCapacity ?? 20;
              const pct = capacity > 0 ? Math.min(100, Math.round((enrolled / capacity) * 100)) : 0;
              const days = parseDays(batch.daysOfWeek);
              const lvlObj = LEVEL_OPTIONS.find((l) => l.value === (batch.level || 'BEGINNER').toUpperCase()) || LEVEL_OPTIONS[0];

              return (
                <div
                  key={batch.batchUuid}
                  className="p-5 rounded-2xl bg-card border border-border/80 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-foreground truncate">{batch.batchName}</h3>
                        {(batch.startTime || batch.endTime) && (
                          <p className="text-xs text-text-muted flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{formatTime12h(batch.startTime || '')} – {formatTime12h(batch.endTime || '')}</span>
                          </p>
                        )}
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${lvlObj.color}`}>
                        {batch.level || 'Beginner'}
                      </span>
                    </div>

                    {days.length > 0 && (
                      <div className="flex items-center gap-1">
                        {DAYS_OF_WEEK.map((d) => (
                          <span
                            key={d.key}
                            className={`w-6 h-6 rounded-md text-[10px] font-semibold flex items-center justify-center ${
                              days.includes(d.key)
                                ? 'bg-primary/12 text-primary border border-primary/20'
                                : 'bg-surface/60 text-text-muted/50'
                            }`}
                          >
                            {d.label}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="p-3 rounded-xl bg-surface/60 border border-border/70 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-text-muted flex items-center gap-1.5 truncate">
                          <GraduationCap className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{batch.coachName || 'Unassigned'}</span>
                        </span>
                        {batch.monthlyFee != null && (
                          <span className="font-bold text-foreground tabular-nums">
                            ₹{Number(batch.monthlyFee).toLocaleString('en-IN')}/mo
                          </span>
                        )}
                      </div>
                      {(batch.courtName || batch.centreName) && (
                        <div className="flex items-center gap-1.5 text-text-muted truncate">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">{batch.courtName || batch.centreName}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted font-medium">Roster</span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {enrolled} / {capacity} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-surface rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            pct >= 90 ? 'bg-error' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                    <Link
                      href={`/org/${orgId}/students?batchUuid=${batch.batchUuid}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>View Students</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {canManage && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(batch)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-foreground/75 hover:text-foreground hover:bg-surface transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingBatch(batch)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                          title="Remove Batch"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div
            className="relative w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95"
            style={{ backgroundColor: 'var(--athlon-card)', maxHeight: '92dvh' }}
          >
            <div className="flex justify-center pt-3 pb-1 sm:hidden">
              <div className="w-10 h-1 rounded-full bg-white/15" />
            </div>

            <div
              className="flex items-center justify-between px-5 py-3 border-b"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                </div>
                <span className="text-sm font-extrabold text-foreground">
                  {editingBatch ? 'Edit Coaching Batch' : 'New Coaching Batch'}
                </span>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-white/5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBatch} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-cyan-400 mb-2">Batch Identity</p>
                <div className="space-y-3">
                  <Field
                    label="Batch Name"
                    value={batchName}
                    onChange={setBatchName}
                    placeholder="e.g. Morning Elite Shuttlers (B1)"
                    required
                  />

                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1.5">
                      Sport
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {sportOptions.map((sport) => {
                        const isSelected = sportType === sport.value;
                        return (
                          <button
                            key={sport.value}
                            type="button"
                            onClick={() => setSportType(sport.value)}
                            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition text-left border ${isSelected
                                ? 'bg-primary text-black border-primary font-extrabold shadow-sm'
                                : 'bg-background/40 text-foreground/70 border-white/10 hover:border-white/20'
                              }`}
                          >
                            <span className="text-base shrink-0">{sport.emoji}</span>
                            <span className="truncate text-[11px]">{sport.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Skill Level */}
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        Skill Level
                      </label>
                      <div className="relative">
                        <select
                          value={level}
                          onChange={(e) => setLevel(e.target.value)}
                          className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition appearance-none cursor-pointer"
                        >
                          {LEVEL_OPTIONS.map((l) => (
                            <option key={l.value} value={l.value} className="bg-card text-foreground">
                              {l.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                      </div>
                    </div>

                    {/* Age Group */}
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        Age Category
                      </label>
                      <div className="relative">
                        <select
                          value={ageCategory}
                          onChange={(e) => setAgeCategory(e.target.value)}
                          className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition appearance-none cursor-pointer"
                        >
                          {AGE_CATEGORIES.map((a) => (
                            <option key={a} value={a} className="bg-card text-foreground">
                              {a}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section: Training Schedule */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-2">Training Schedule</p>
                <div className="space-y-3">
                  {/* Days Toggle */}
                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1.5">
                      Days of Week ({selectedDays.length} Selected)
                    </label>
                    <div className="flex gap-1.5">
                      {DAYS_OF_WEEK.map((d) => {
                        const isSelected = selectedDays.includes(d.key);
                        return (
                          <button
                            key={d.key}
                            type="button"
                            onClick={() => toggleDay(d.key)}
                            className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition ${isSelected
                                ? 'bg-primary text-black border-primary shadow-sm'
                                : 'bg-background/40 text-foreground/50 border-white/10 hover:border-white/20'
                              }`}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Clock Time Pickers */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        Start Time ⏰
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground font-mono focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition cursor-pointer [color-scheme:dark]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        End Time ⏰
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground font-mono focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition cursor-pointer [color-scheme:dark]"
                      />
                    </div>
                  </div>

                  {/* Live preview */}
                  <div className="p-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-[11px] font-bold text-foreground/70">
                      {formatTime12h(startTime)} – {formatTime12h(endTime)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section: Location & Coach */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-2">Location &amp; Coach</p>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {/* Campus Select */}
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        Campus
                      </label>
                      <div className="relative">
                        <select
                          value={centreUuid}
                          onChange={(e) => {
                            setCentreUuid(e.target.value);
                            setFacilityUuid('');
                          }}
                          className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition appearance-none cursor-pointer"
                        >
                          <option value="" className="bg-card text-foreground">
                            Main Hub (Default)
                          </option>
                          {centres.map((c) => (
                            <option key={c.centreUuid} value={c.centreUuid} className="bg-card text-foreground">
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                      </div>
                    </div>

                    {/* Facility Select */}
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        Court / Facility
                      </label>
                      <div className="relative">
                        <select
                          value={facilityUuid}
                          onChange={(e) => setFacilityUuid(e.target.value)}
                          className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition appearance-none cursor-pointer"
                        >
                          <option value="" className="bg-card text-foreground">
                            Select Court…
                          </option>
                          {modalFilteredFacilities.map((f) => (
                            <option key={f.facilityUuid} value={f.facilityUuid} className="bg-card text-foreground">
                              {f.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <Field
                    label="Assigned Coach"
                    value={coachName}
                    onChange={setCoachName}
                    placeholder="e.g. Coach Rajesh Kumar"
                  />
                </div>
              </div>

              {/* Section: Capacity, Pricing & Status */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400 mb-2">
                  Capacity, Fee &amp; Status
                </p>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label="Max Capacity"
                      value={maxCapacity}
                      onChange={(v) => setMaxCapacity(Number(v) || 0)}
                      type="number"
                      placeholder="20"
                    />

                    <Field
                      label="Monthly Fee (₹)"
                      value={monthlyFee}
                      onChange={(v) => setMonthlyFee(v === '' ? '' : Number(v))}
                      type="number"
                      placeholder="3500"
                    />
                  </div>

                  <Field
                    label="Program Focus (Optional)"
                    value={programFocus}
                    onChange={setProgramFocus}
                    placeholder="e.g. Grassroots Foundation, Tournament Circuit"
                  />

                  {/* Status Dropdown */}
                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                      Batch Status
                    </label>
                    <div className="relative">
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as any)}
                        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition appearance-none cursor-pointer"
                      >
                        <option value="ACTIVE" className="bg-card text-foreground">Active</option>
                        <option value="FULL" className="bg-card text-foreground">Full</option>
                        <option value="ARCHIVED" className="bg-card text-foreground">Archived</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errorMsg}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-2xl text-xs font-bold text-foreground/70 border transition active:scale-95"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 rounded-2xl text-xs font-extrabold text-black bg-primary shadow-lg shadow-primary/25 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingBatch ? 'Update Batch' : 'Create Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION DIALOG ── */}
      {deletingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div
            className="relative w-full max-w-sm rounded-3xl p-6 border shadow-2xl animate-in zoom-in-95 space-y-4"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/25 flex items-center justify-center text-red-400">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-foreground">Remove Batch?</h3>
              <p className="text-xs text-foreground/50 mt-1">
                &quot;{deletingBatch.batchName}&quot; will be deleted.
                {(deletingBatch.enrolledCount ?? 0) > 0 && (
                  <span className="text-red-400 font-semibold block mt-1">
                    {deletingBatch.enrolledCount} enrolled students will be unassigned.
                  </span>
                )}
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeletingBatch(null)}
                className="flex-1 py-2.5 rounded-xl border text-xs font-bold text-foreground/70 transition active:scale-95"
                style={{ borderColor: 'var(--athlon-border)' }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deletingBatch)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-extrabold transition active:scale-95"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
