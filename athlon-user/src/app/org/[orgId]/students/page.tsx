'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgSports, getSportEmoji } from '@/lib/hooks/useOrgSports';
import { useOrgRole } from '@/hooks/use-org-role';
import { usePermissions } from '@/hooks/use-permissions';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { UserService, UserResponse } from '@/lib/api/user';
import {
  AcademyStudentService,
  AcademyStudent,
  AcademyBatch,
  AcademyCourt,
  AcademySummary,
  EnrollStudentPayload,
  UpdateStudentPayload,
} from '@/lib/api/academyStudent';
import { CoachService, CoachTrainee, CoachFeePackage } from '@/lib/api/coach';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';
import {
  Search,
  Plus,
  Phone,
  GraduationCap,
  AlertCircle,
  CheckCircle2,
  Clock,
  Users,
  Layers,
  Sparkles,
  Edit2,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  Mail,
  Loader2,
  Building2,
  MapPin,
  Check,
  UserPlus,
  ArrowRight,
  HeartPulse,
} from 'lucide-react';

/* ─── Level & Fee Config ─── */
const LEVEL_OPTIONS = [
  { value: 'BEGINNER', label: 'Beginner', color: 'text-sky-400 bg-sky-500/10 border-sky-500/25' },
  { value: 'INTERMEDIATE', label: 'Intermediate', color: 'text-violet-400 bg-violet-500/10 border-violet-500/25' },
  { value: 'ADVANCED', label: 'Advanced', color: 'text-amber-400 bg-amber-500/10 border-amber-500/25' },
  { value: 'ELITE', label: 'Elite', color: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
  { value: 'PRO', label: 'Pro', color: 'text-primary bg-primary/10 border-primary/25' },
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function formatCurrency(amount?: number) {
  if (amount === undefined || amount === null) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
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

export default function StudentsPage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const orgUuid = activeOrg?.id || orgIdParam;
  const orgName = activeOrg?.name ?? 'Academy Workspace';

  const { role, isAdmin } = useOrgRole();
  const { canManageModule } = usePermissions(orgUuid);
  const canManage = canManageModule('students');
  const { sports: orgSports } = useOrgSports(orgUuid);

  // Data states
  const [courts, setCourts] = useState<AcademyCourt[]>([]);
  const [batches, setBatches] = useState<AcademyBatch[]>([]);
  const [students, setStudents] = useState<AcademyStudent[]>([]);
  const [summary, setSummary] = useState<AcademySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Modal State
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<AcademyStudent | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState<AcademyStudent | null>(null);

  // Smart Phone Lookup State
  const [phoneQuery, setPhoneQuery] = useState('');
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [verifiedUser, setVerifiedUser] = useState<UserResponse | null>(null);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [sportType, setSportType] = useState('Badminton');
  const [gender, setGender] = useState('MALE');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [level, setLevel] = useState('BEGINNER');
  const [courtUuid, setCourtUuid] = useState('');
  const [batchUuid, setBatchUuid] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [address, setAddress] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');

  const fetchData = async () => {
    if (!orgUuid) return;
    try {
      setLoading(true);

      if (activeOrg?.type === 'COACH') {
        const [traineesRes, pkgsRes, dashRes] = await Promise.allSettled([
          CoachService.getTrainees(orgUuid),
          CoachService.getPackages(orgUuid),
          CoachService.getDashboardSummary(orgUuid),
        ]);

        if (pkgsRes.status === 'fulfilled') {
          const pList = Array.isArray(pkgsRes.value) ? pkgsRes.value : ((pkgsRes.value as any)?.data || []);
          const mappedBatches: AcademyBatch[] = pList.map((p: CoachFeePackage) => ({
            batchUuid: p.packageUuid,
            organizationUuid: orgUuid,
            batchName: p.name,
            sportType: p.categoryLabel || 'Coaching',
            courtName: 'Personal Coaching Arena',
            startTime: '06:00',
            endTime: '21:00',
            days: 'Flexible',
            capacity: p.maxTrainees || 1,
            enrolledCount: p.enrolledCount || 0,
            feeMonthly: p.price || 0,
            active: p.active,
          }));
          setBatches(mappedBatches);
        }

        if (traineesRes.status === 'fulfilled') {
          const tList = Array.isArray(traineesRes.value) ? traineesRes.value : ((traineesRes.value as any)?.data || []);
          const mappedStudents: AcademyStudent[] = tList.map((t: CoachTrainee) => ({
            studentUuid: t.traineeUuid,
            organizationUuid: orgUuid,
            fullName: t.fullName,
            sportType: t.sportType || 'Coaching',
            gender: t.gender || 'MALE',
            dob: t.dob,
            age: t.age,
            bloodGroup: t.bloodGroup,
            level: t.skillLevel || 'BEGINNER',
            batchUuid: t.packageUuid,
            batchName: t.packageName || 'Personal Coaching',
            parentName: t.parentName,
            parentPhone: t.parentPhone || t.phone,
            parentEmail: t.parentEmail || t.email,
            emergencyContact: t.emergencyContact,
            address: t.address,
            medicalNotes: t.medicalNotes,
            status: t.status || 'ACTIVE',
            enrollmentDate: t.enrollmentDate,
            feeStatus: 'PAID',
          }));
          setStudents(mappedStudents);
        }

        if (dashRes.status === 'fulfilled') {
          const d = (dashRes.value as any)?.data || dashRes.value;
          if (d) {
            setSummary({
              totalStudents: d.activeTraineesCount || 0,
              activeStudents: d.activeTraineesCount || 0,
              totalBatches: d.activePackages?.length || 0,
              paidCount: d.completedSessionsToday || 0,
              pendingCount: 0,
              overdueCount: 0,
              feeCollectionPercentage: 100,
              studentsByLevel: {},
              studentsByBatch: {},
            });
          }
        }
        setLoading(false);
        return;
      }

      const [courtsRes, batchesRes, studentsRes, summaryRes] = await Promise.allSettled([
        AcademyStudentService.getCourts(orgUuid),
        AcademyStudentService.getBatches(orgUuid),
        AcademyStudentService.getStudents(orgUuid),
        AcademyStudentService.getSummary(orgUuid),
      ]);

      if (courtsRes.status === 'fulfilled') setCourts(courtsRes.value || []);
      if (batchesRes.status === 'fulfilled') setBatches(batchesRes.value || []);
      if (studentsRes.status === 'fulfilled') setStudents(studentsRes.value || []);
      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value || null);
    } catch (err) {
      console.error('Failed to load students roster data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [orgUuid]);

  const showToast = (msg: string, isErr = false) => {
    if (isErr) {
      setToastError(msg);
      setTimeout(() => setToastError(null), 3500);
    } else {
      setToastSuccess(msg);
      setTimeout(() => setToastSuccess(null), 3500);
    }
  };

  const openEnrollModal = () => {
    const entStore = useOrgEntitlementsStore.getState();
    if (activeOrg?.type === 'COACH') {
      if (entStore.isExpired(orgUuid, 'COACH')) {
        entStore.openTrialExpiredPaywall(orgUuid, 'COACH');
        return;
      }
      if (!entStore.canAddTrainee(orgUuid, students.length)) {
        entStore.openQuotaPaywall(
          orgUuid,
          'COACH',
          'MAX_TRAINEES',
          'Trainee Roster Capacity Reached',
          entStore.coachByOrg[orgUuid]?.currentTrainees ?? students.length,
          entStore.coachByOrg[orgUuid]?.maxTrainees ?? 15
        );
        return;
      }
    } else if (activeOrg?.type === 'ACADEMY') {
      if (entStore.isExpired(orgUuid, 'ACADEMY')) {
        entStore.openTrialExpiredPaywall(orgUuid, 'ACADEMY');
        return;
      }
      if (!entStore.canAddStudent(orgUuid, students.length)) {
        entStore.openQuotaPaywall(
          orgUuid,
          'ACADEMY',
          'MAX_STUDENTS',
          'Active Student Capacity Reached',
          entStore.academyByOrg[orgUuid]?.currentStudents ?? students.length,
          entStore.academyByOrg[orgUuid]?.maxStudents ?? 15
        );
        return;
      }
    }

    setEditingStudent(null);
    setPhoneQuery('');
    setVerifiedUser(null);
    setFullName('');
    setSportType(orgSports[0] || 'Badminton');
    setGender('MALE');
    setDob('');
    setAge('');
    setBloodGroup('');
    setLevel('BEGINNER');
    setCourtUuid(courts[0]?.courtUuid || '');
    setBatchUuid(batches[0]?.batchUuid || '');
    setParentName('');
    setParentPhone('');
    setParentEmail('');
    setEmergencyContact('');
    setAddress('');
    setMedicalNotes('');
    setShowEnrollModal(true);
  };

  const openEditModal = (student: AcademyStudent) => {
    setEditingStudent(student);
    setPhoneQuery(student.parentPhone || '');
    setVerifiedUser(null);
    setFullName(student.fullName || '');
    setSportType(student.sportType || orgSports[0] || 'Badminton');
    setGender(student.gender || 'MALE');
    setDob(student.dob || '');
    setAge(student.age !== undefined ? String(student.age) : '');
    setBloodGroup(student.bloodGroup || '');
    setLevel(student.level || 'BEGINNER');
    setCourtUuid(student.courtUuid || '');
    setBatchUuid(student.batchUuid || '');
    setParentName(student.parentName || '');
    setParentPhone(student.parentPhone || '');
    setParentEmail(student.parentEmail || '');
    setEmergencyContact(student.emergencyContact || '');
    setAddress(student.address || '');
    setMedicalNotes(student.medicalNotes || '');
    setShowEnrollModal(true);
  };

  // Smart Phone Lookup
  const handleVerifyPhone = async (cleanPhone: string) => {
    if (cleanPhone.length < 10) return;
    try {
      setVerifyingPhone(true);
      const res = await UserService.getUserByPhone(cleanPhone);
      const user = (res as any)?.data || res;

      if (user && user.uuid) {
        setVerifiedUser(user);
        const name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Athlete';
        if (!fullName) setFullName(name);
        setParentPhone(user.phone || cleanPhone);
        if (user.email) setParentEmail(user.email);
        showToast('Athlon account linked!');
      } else {
        setVerifiedUser(null);
        setParentPhone(cleanPhone);
      }
    } catch {
      setVerifiedUser(null);
      setParentPhone(cleanPhone);
    } finally {
      setVerifyingPhone(false);
    }
  };

  const handlePhoneInputChange = (val: string) => {
    setPhoneQuery(val);
    const clean = val.replace(/[^0-9]/g, '');
    if (clean.length === 10) {
      handleVerifyPhone(clean);
    }
  };

  // Save / Update Student
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !orgUuid) return;

    try {
      setSubmitting(true);
      const selectedB = batches.find((b) => b.batchUuid === batchUuid);
      const selectedC = courts.find((c) => c.courtUuid === courtUuid);

      if (activeOrg?.type === 'COACH') {
        if (editingStudent) {
          const res = await CoachService.updateTrainee({
            traineeUuid: editingStudent.studentUuid,
            fullName: fullName.trim(),
            gender,
            dob: dob || undefined,
            age: age ? parseInt(age) : undefined,
            bloodGroup,
            skillLevel: level,
            packageUuid: batchUuid || undefined,
            packageName: selectedB?.batchName,
            parentName,
            phone: parentPhone || phoneQuery,
            email: parentEmail,
            emergencyContact,
            address,
            medicalNotes,
          });
          if (res) {
            const updatedT = res as CoachTrainee;
            setStudents((prev) =>
              prev.map((s) => (s.studentUuid === updatedT.traineeUuid ? {
                ...s,
                fullName: updatedT.fullName,
                gender: updatedT.gender || s.gender,
                age: updatedT.age ?? s.age,
                level: updatedT.skillLevel || s.level,
                batchName: updatedT.packageName || s.batchName,
                parentPhone: updatedT.parentPhone || updatedT.phone || s.parentPhone,
                parentEmail: updatedT.parentEmail || updatedT.email || s.parentEmail,
              } : s))
            );
            showToast(`"${fullName}" updated!`);
          }
        } else {
          const res = await CoachService.createTrainee({
            organizationUuid: orgUuid,
            userUuid: verifiedUser?.uuid,
            fullName: fullName.trim(),
            gender,
            dob: dob || undefined,
            age: age ? parseInt(age) : undefined,
            bloodGroup,
            skillLevel: level,
            sportType: selectedB?.sportType || sportType || orgSports[0] || 'Badminton',
            packageUuid: batchUuid || undefined,
            packageName: selectedB?.batchName,
            parentName,
            phone: parentPhone || phoneQuery,
            email: parentEmail,
            emergencyContact,
            address,
            medicalNotes,
            enrollmentDate: new Date().toISOString().split('T')[0],
            status: 'ACTIVE',
          });
          if (res) {
            const createdT = res as CoachTrainee;
            const createdS: AcademyStudent = {
              studentUuid: createdT.traineeUuid,
              organizationUuid: orgUuid,
              fullName: createdT.fullName,
              sportType: createdT.sportType || 'Coaching',
              gender: createdT.gender || 'MALE',
              dob: createdT.dob,
              age: createdT.age,
              bloodGroup: createdT.bloodGroup,
              level: createdT.skillLevel || 'BEGINNER',
              batchUuid: createdT.packageUuid,
              batchName: createdT.packageName || 'Personal Coaching',
              parentName: createdT.parentName,
              parentPhone: createdT.parentPhone || createdT.phone,
              parentEmail: createdT.parentEmail || createdT.email,
              emergencyContact: createdT.emergencyContact,
              address: createdT.address,
              medicalNotes: createdT.medicalNotes,
              status: createdT.status || 'ACTIVE',
              enrollmentDate: createdT.enrollmentDate,
              feeStatus: 'PAID',
            };
            setStudents((prev) => [createdS, ...prev]);
            showToast(`"${fullName}" enrolled successfully!`);
            useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'COACH');
          }
        }
        setShowEnrollModal(false);
        return;
      }

      if (editingStudent) {
        const payload: UpdateStudentPayload = {
          studentUuid: editingStudent.studentUuid,
          fullName: fullName.trim(),
          gender,
          dob: dob || undefined,
          age: age ? parseInt(age) : undefined,
          bloodGroup,
          level,
          courtUuid: selectedC?.courtUuid || selectedB?.courtUuid,
          batchUuid: batchUuid || undefined,
          batchName: selectedB?.batchName,
          batchTiming: selectedB ? `${selectedB.startTime} - ${selectedB.endTime}` : undefined,
          parentName,
          parentPhone: parentPhone || phoneQuery,
          parentEmail,
          emergencyContact,
          address,
          medicalNotes,
        };
        const updated = await AcademyStudentService.updateStudent(payload);
        setStudents((prev) =>
          prev.map((s) => (s.studentUuid === updated.studentUuid ? updated : s))
        );
        showToast(`"${fullName}" updated!`);
      } else {
        const payload: EnrollStudentPayload = {
          organizationUuid: orgUuid,
          userUuid: verifiedUser?.uuid,
          fullName: fullName.trim(),
          gender,
          dob: dob || undefined,
          age: age ? parseInt(age) : undefined,
          bloodGroup,
          level,
          courtUuid: selectedC?.courtUuid || selectedB?.courtUuid,
          batchUuid: batchUuid || undefined,
          batchName: selectedB?.batchName,
          batchTiming: selectedB ? `${selectedB.startTime} - ${selectedB.endTime}` : undefined,
          sportType: selectedB?.sportType || sportType || orgSports[0] || 'Badminton',
          parentName,
          parentPhone: parentPhone || phoneQuery,
          parentEmail,
          emergencyContact,
          address,
          medicalNotes,
        };
        const created = await AcademyStudentService.enrollStudent(payload);
        setStudents((prev) => [created, ...prev]);
        showToast(`"${fullName}" enrolled successfully!`);
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'ACADEMY');
      }

      setShowEnrollModal(false);
      AcademyStudentService.getSummary(orgUuid).then((res) => setSummary(res));
    } catch (err: any) {
      console.error('Failed to save student:', err);
      const errMsg = err?.data?.message || err?.response?.data?.message || err?.message || 'Failed to save athlete.';
      showToast(errMsg, true);
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Student
  const handleDeleteStudent = async (student: AcademyStudent) => {
    setDeletingStudent(null);
    try {
      if (activeOrg?.type === 'COACH') {
        await CoachService.deleteTrainee(student.studentUuid);
        setStudents((prev) => prev.filter((s) => s.studentUuid !== student.studentUuid));
        showToast(`"${student.fullName}" removed.`);
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'COACH');
        return;
      }

      await AcademyStudentService.deleteStudent(student.studentUuid);
      setStudents((prev) => prev.filter((s) => s.studentUuid !== student.studentUuid));
      showToast(`"${student.fullName}" removed.`);
      if (orgUuid) {
        AcademyStudentService.getSummary(orgUuid).then((res) => setSummary(res));
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgUuid, 'ACADEMY');
      }
    } catch (err) {
      console.error('Failed to delete student:', err);
      showToast('Could not delete athlete.', true);
    }
  };

  // Filtered Students List
  const filteredStudents = students.filter((s) => {
    const q = searchTerm.toLowerCase().trim();
    const matchQuery =
      !q ||
      [s.fullName, s.parentName, s.parentPhone, s.batchName, s.courtName, s.level, s.sportType].some((v) =>
        v?.toLowerCase().includes(q)
      );
    const matchLevel =
      selectedLevel === 'ALL' || s.level?.toUpperCase() === selectedLevel.toUpperCase();
    const matchBatch =
      selectedBatch === 'ALL' || s.batchUuid === selectedBatch;

    return matchQuery && matchLevel && matchBatch;
  });

  const totalStudentsCount = students.length;
  const assignedCount = students.filter((s) => !!s.batchUuid).length;
  const unassignedCount = totalStudentsCount - assignedCount;

  const isCoach = activeOrg?.type === 'COACH';

  return (
    <>
    {/* ── MOBILE VIEW (< md) — UNTOUCHED ── */}
    <div className="block md:hidden min-h-screen bg-background px-4 pt-3 pb-28 sm:p-6 max-w-5xl mx-auto space-y-4">

      {/* ── TOAST NOTIFICATIONS ── */}
      {(toastSuccess || toastError) && (
        <div className="space-y-2">
          {toastSuccess && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {toastSuccess}
            </div>
          )}
          {toastError && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-red-500/12 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {toastError}
            </div>
          )}
        </div>
      )}

      {/* ── UNIFIED HERO HEADER & TELEMETRY CARD ── */}
      <div
        className="rounded-[22px] border shadow-xs overflow-hidden"
        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
      >
        {/* Title Row */}
        <div className="px-4 pt-3.5 pb-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-tight whitespace-nowrap">
                {isCoach ? 'Trainee Roster' : 'Student Roster'}
              </h1>
              <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {orgName} • {totalStudentsCount} {isCoach ? 'trainee' : 'athlete'}{totalStudentsCount !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <Link
            href={`/org/${orgUuid}/batches`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 shrink-0"
          >
            <Sparkles className="w-3 h-3 text-indigo-500 dark:text-indigo-400" />
            <span>Batches</span>
            <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 font-mono text-[10px] font-black">
              {batches.length}
            </span>
          </Link>
        </div>

        {/* 3-Column Live Telemetry Strip */}
        <div className="grid grid-cols-3 divide-x divide-border/60 border-t border-border/70 bg-surface/55 py-2.5 text-center">
          <div className="px-2">
            <div className="text-sm font-mono font-black text-primary leading-tight">
              {totalStudentsCount}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              {isCoach ? 'Trainees' : 'Athletes'}
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-indigo-600 dark:text-indigo-400 leading-tight">
              {assignedCount}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              In Batches
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-amber-600 dark:text-amber-400 leading-tight">
              {unassignedCount}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Unassigned
            </div>
          </div>
        </div>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ── */}
      <div className="space-y-2.5">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search athlete, parent, phone, batch..."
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

        {/* Horizontal Level Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedLevel('ALL')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
              selectedLevel === 'ALL'
                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
            }`}
          >
            All Levels ({totalStudentsCount})
          </button>

          {LEVEL_OPTIONS.map((lvl) => {
            const count = students.filter(
              (s) => s.level?.toUpperCase() === lvl.value
            ).length;
            const active = selectedLevel === lvl.value;
            return (
              <button
                key={lvl.value}
                type="button"
                onClick={() => setSelectedLevel(lvl.value)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card text-foreground/70 border-border/80 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <span>{lvl.label}</span>
                {count > 0 && (
                  <span
                    className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                      active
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

        {/* Batch Filter Chips */}
        {batches.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            <button
              onClick={() => setSelectedBatch('ALL')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                selectedBatch === 'ALL'
                  ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/35'
                  : 'bg-card text-muted-foreground border-border/80 hover:text-foreground'
              }`}
            >
              All Batches
            </button>
            {batches.map((b) => (
              <button
                key={b.batchUuid}
                onClick={() => setSelectedBatch(b.batchUuid)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer ${
                  selectedBatch === b.batchUuid
                    ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/35 shadow-2xs'
                    : 'bg-card text-muted-foreground border-border/80 hover:text-foreground'
                }`}
              >
                <span>{b.batchName}</span>
                {b.level && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-surface text-muted-foreground">
                    {b.level}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="space-y-3">
        {/* Count hint */}
        {!loading && filteredStudents.length > 0 && (
          <p className="text-[11px] text-muted-foreground font-semibold px-1">
            Showing {filteredStudents.length} of {totalStudentsCount}
          </p>
        )}

        {/* Loading / Empty / List */}
        {loading ? (
          <div
            className="flex flex-col items-center justify-center py-16 gap-3 rounded-[22px] border"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
            <p className="text-xs text-muted-foreground font-semibold">Loading athlete roster…</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4 rounded-[22px] border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-foreground tracking-tight">
                {searchTerm || selectedLevel !== 'ALL' || selectedBatch !== 'ALL'
                  ? 'No matching students'
                  : 'No students enrolled yet'}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchTerm || selectedLevel !== 'ALL' || selectedBatch !== 'ALL'
                  ? 'Try adjusting your search query or clearing your level and batch filters.'
                  : 'Enroll your first academy athlete to organize batches, track attendance, and manage fees.'}
              </p>
            </div>
            {!searchTerm && canManage && (
              <button
                onClick={openEnrollModal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground text-xs font-black rounded-xl shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>{isCoach ? 'Add Trainee' : 'Enroll Student'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredStudents.map((student) => {
              const isExpanded = expandedId === student.studentUuid;
              const lvlObj =
                LEVEL_OPTIONS.find((l) => l.value === (student.level || 'BEGINNER').toUpperCase()) ||
                LEVEL_OPTIONS[0];
              const sportName = student.sportType || 'Badminton';
              const sportIcon = getSportEmoji(sportName);

              return (
                <div
                  key={student.studentUuid}
                  className="rounded-[20px] border overflow-hidden transition-all shadow-2xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  {/* ── Card Header (Always Visible) ── */}
                  <button
                    className="w-full text-left p-3.5 sm:p-4 flex items-start justify-between gap-3 hover:bg-surface/40 transition cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : student.studentUuid)}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {/* Athlete Initials Badge */}
                      <div className="w-10 h-10 rounded-full bg-primary/12 border border-primary/25 flex items-center justify-center text-primary font-black text-xs shrink-0">
                        {student.fullName.slice(0, 2).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-foreground truncate leading-tight">
                            {student.fullName}
                          </span>
                          {student.userUuid && (
                            <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-[9px] font-bold">
                              ✓ Athlon
                            </span>
                          )}
                          <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border uppercase shrink-0 ${lvlObj.color}`}>
                            {student.level || 'Beginner'}
                          </span>
                        </div>

                        {/* Age, Gender & Blood Group */}
                        <div className="flex items-center gap-2 mt-1 flex-wrap text-[11px] text-muted-foreground">
                          <span>
                            {student.age ? `${student.age} yrs` : 'Athlete'} {student.gender ? `• ${student.gender}` : ''}
                          </span>
                          {student.bloodGroup && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-surface text-foreground/75 border border-border/80 font-mono font-bold">
                              🩸 {student.bloodGroup}
                            </span>
                          )}
                        </div>

                        {/* Batch & Court Location */}
                        <div className="flex items-center gap-2 mt-1 text-[10.5px] text-muted-foreground truncate">
                          <span className="flex items-center gap-1 text-primary font-bold truncate">
                            <Sparkles className="w-3 h-3 text-primary shrink-0" />
                            {student.batchName || 'Unassigned Batch'}
                          </span>
                          {student.courtName && (
                            <span className="flex items-center gap-1 truncate text-cyan-600 dark:text-cyan-400 font-semibold">
                              <Building2 className="w-3 h-3 shrink-0" />
                              {student.courtName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-surface border-border/80 text-foreground/80 flex items-center gap-1">
                        <span>{sportIcon}</span>
                        <span>{sportName}</span>
                      </span>
                      <span className="text-muted-foreground mt-1">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    </div>
                  </button>

                  {/* ── Quick Spec Strip (Always Visible) ── */}
                  <div
                    className="grid grid-cols-3 divide-x divide-white/5 border-t text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="py-2 px-1">
                      <div className="text-xs font-extrabold text-primary flex items-center justify-center gap-1 truncate px-1">
                        <span>{sportIcon}</span>
                        <span className="truncate">{sportName}</span>
                      </div>
                      <div className="text-[8px] text-foreground/40 font-bold uppercase tracking-wide">Discipline</div>
                    </div>
                    <div className="py-2 px-1">
                      <div className="text-xs font-extrabold text-cyan-400 truncate px-1">
                        {student.batchTiming || 'Flexible'}
                      </div>
                      <div className="text-[8px] text-foreground/40 font-bold uppercase tracking-wide">Timing</div>
                    </div>
                    <div className="py-2 px-1 flex items-center justify-center">
                      {student.parentPhone ? (
                        <a
                          href={`tel:${student.parentPhone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold active:scale-95 transition"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Call</span>
                        </a>
                      ) : (
                        <span className="text-[10px] text-foreground/30 font-medium">No Phone</span>
                      )}
                    </div>
                  </div>

                  {/* ── Expanded Detail View ── */}
                  {isExpanded && (
                    <div className="border-t space-y-2.5 px-4 py-3" style={{ borderColor: 'var(--athlon-border)' }}>
                      {/* Guardian & Contact */}
                      <div className="space-y-1.5 text-[11px] bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/40">Guardian</span>
                          <span className="text-foreground font-semibold">{student.parentName || 'Self / Not Listed'}</span>
                        </div>
                        {student.parentPhone && (
                          <div className="flex items-center justify-between">
                            <span className="text-foreground/40">Phone</span>
                            <span className="font-mono text-primary">{student.parentPhone}</span>
                          </div>
                        )}
                        {student.parentEmail && (
                          <div className="flex items-center justify-between">
                            <span className="text-foreground/40">Email</span>
                            <span className="text-foreground truncate max-w-[180px]">{student.parentEmail}</span>
                          </div>
                        )}
                        {student.emergencyContact && (
                          <div className="flex items-center justify-between">
                            <span className="text-foreground/40">Emergency</span>
                            <span className="text-red-400 font-mono">{student.emergencyContact}</span>
                          </div>
                        )}
                      </div>

                      {/* Medical Notes */}
                      {student.medicalNotes && (
                        <div className="text-[10px] text-foreground/50 bg-red-500/5 border border-red-500/10 p-2 rounded-xl flex items-start gap-1.5">
                          <HeartPulse className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                          <span>{student.medicalNotes}</span>
                        </div>
                      )}

                      {/* Actions */}
                      <div
                        className="flex items-center justify-between pt-2.5 border-t"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        <span className="text-[10px] text-foreground/40">Athlete Record</span>

                        {canManage && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(student)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-foreground/60 hover:text-foreground border border-transparent hover:border-white/10 transition active:scale-95"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-cyan-400" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(student)}
                              className="p-1.5 rounded-xl text-foreground/40 hover:text-red-400 hover:bg-red-500/10 transition active:scale-95"
                              title="Delete Student"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

      {/* ── FLOATING ACTION BUTTON (FAB) ── */}
      {canManage && (
        <Athlon3DFAB
          onClick={openEnrollModal}
          label="Enroll Student"
          title="Enroll Student"
          ariaLabel="Enroll Student"
        />
      )}
    </div>

    {/* ── DESKTOP VIEW (md and above) — REDESIGNED ── */}
    <div className="hidden md:block min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-300">
        {(toastSuccess || toastError) && (
          <div className="space-y-2">
            {toastSuccess && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {toastSuccess}
              </div>
            )}
            {toastError && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-error/10 border border-error/25 text-error text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {toastError}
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
                  {isCoach ? 'Trainee Roster' : 'Students'}
                </h1>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted">
                  {totalStudentsCount} {isCoach ? 'Trainees' : 'Athletes'}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                Manage enrolled trainees, batch allocations, guardian contacts, and skill levels for {orgName}.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={`/org/${orgUuid}/batches`}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground transition-colors"
              >
                <Sparkles className="w-4 h-4 text-primary" />
                <span>Batches ({batches.length})</span>
              </Link>
              {canManage && (
                <button
                  type="button"
                  onClick={openEnrollModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isCoach ? 'Add Trainee' : 'Enroll Student'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Total {isCoach ? 'Trainees' : 'Athletes'}</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{totalStudentsCount}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Assigned to Batches</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{assignedCount}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>

            <div className="px-4 py-3.5 rounded-xl bg-surface/60 border border-border/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Unassigned</span>
                <div className="text-2xl font-extrabold text-foreground tabular-nums mt-0.5">{unassignedCount}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Unified Filter & Search Bar */}
        <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSelectedLevel('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                selectedLevel === 'ALL'
                  ? 'bg-primary/12 text-primary font-semibold'
                  : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
              }`}
            >
              All Levels ({totalStudentsCount})
            </button>
            {LEVEL_OPTIONS.map((lvl) => {
              const count = students.filter((s) => s.level?.toUpperCase() === lvl.value).length;
              const active = selectedLevel === lvl.value;
              return (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => setSelectedLevel(lvl.value)}
                  className={`px-3 py-2 rounded-xl text-xs whitespace-nowrap transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    active
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
                  }`}
                >
                  <span>{lvl.label}</span>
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
            {batches.length > 0 && (
              <select
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="px-3 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="ALL">All Batches</option>
                {batches.map((b) => (
                  <option key={b.batchUuid} value={b.batchUuid}>
                    {b.batchName}
                  </option>
                ))}
              </select>
            )}

            <div className="relative w-64 lg:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search athlete, parent, phone..."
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

        {/* Desktop 3-Column Students Grid */}
        {loading ? (
          <div className="py-20 text-center space-y-2 rounded-2xl bg-card border border-border/80">
            <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
            <p className="text-xs text-text-muted font-medium">Loading athlete roster...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-16 px-8 text-center rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                {searchTerm || selectedLevel !== 'ALL' || selectedBatch !== 'ALL'
                  ? 'No matching students'
                  : 'No students enrolled yet'}
              </h3>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                {searchTerm || selectedLevel !== 'ALL' || selectedBatch !== 'ALL'
                  ? 'Try adjusting your search query or clearing your level and batch filters.'
                  : 'Enroll your first academy athlete to organize batches, track attendance, and manage fees.'}
              </p>
            </div>
            {!searchTerm && canManage && (
              <button
                type="button"
                onClick={openEnrollModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isCoach ? 'Add Trainee' : 'Enroll First Student'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredStudents.map((student) => {
              const lvlObj =
                LEVEL_OPTIONS.find((l) => l.value === (student.level || 'BEGINNER').toUpperCase()) ||
                LEVEL_OPTIONS[0];
              const sportName = student.sportType || 'Badminton';

              return (
                <div
                  key={student.studentUuid}
                  className="p-5 rounded-2xl bg-card border border-border/80 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {student.fullName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-foreground truncate">{student.fullName}</h3>
                          <p className="text-xs text-text-muted truncate">
                            {student.age ? `${student.age} yrs` : 'Athlete'}
                            {student.gender ? ` · ${student.gender}` : ''}
                            {student.bloodGroup ? ` · ${student.bloodGroup}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${lvlObj.color}`}>
                        {student.level || 'Beginner'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface/60 border border-border/70 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-text-muted">Batch</span>
                        <span className="font-semibold text-foreground truncate">
                          {student.batchName || 'Unassigned'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-text-muted">Discipline</span>
                        <span className="font-medium text-foreground">{sportName}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-text-muted">Guardian</span>
                        <span className="font-medium text-foreground truncate">
                          {student.parentName || 'Self / Not Listed'}
                        </span>
                      </div>
                      {student.parentPhone && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text-muted">Phone</span>
                          <span className="font-mono font-medium text-primary">{student.parentPhone}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                    {student.parentPhone ? (
                      <a
                        href={`tel:${student.parentPhone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground hover:text-primary transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-primary" />
                        <span>Call</span>
                      </a>
                    ) : (
                      <span className="text-xs text-text-muted">No phone</span>
                    )}

                    {canManage && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-foreground/75 hover:text-foreground hover:bg-surface transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStudent(student)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                          title="Delete Student"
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

      {/* ══════════════════════════════════════════════════════════════════
          BOTTOM SHEET MODAL: ENROLL / EDIT STUDENT
         ══════════════════════════════════════════════════════════════════ */}
      {showEnrollModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEnrollModal(false);
          }}
        >
          <div
            className="relative w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95"
            style={{ backgroundColor: 'var(--athlon-card)', maxHeight: '92dvh' }}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden">
              <div className="w-10 h-1 rounded-full bg-white/15" />
            </div>

            {/* Sheet header */}
            <div
              className="flex items-center justify-between px-5 py-3 border-b"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
                  <UserPlus className="w-3.5 h-3.5 text-primary" />
                </div>
                <span className="text-sm font-extrabold text-foreground">
                  {editingStudent
                    ? (isCoach ? 'Edit Trainee Profile' : 'Edit Athlete Profile')
                    : (isCoach ? 'Enrol Private Trainee / Client' : 'Enroll Academy Student')}
                </span>
              </div>
              <button
                onClick={() => setShowEnrollModal(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-white/5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveStudent} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">

              {/* Step 1: Smart Phone Lookup (for new enrollments) */}
              {!editingStudent && (
                <div className="bg-primary/5 border border-primary/20 p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-black text-primary uppercase tracking-wider">
                      Smart Athlon Phone Lookup
                    </label>
                    {verifyingPhone && <Loader2 className="w-3 h-3 text-primary animate-spin" />}
                  </div>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phoneQuery}
                      onChange={(e) => handlePhoneInputChange(e.target.value)}
                      placeholder="Enter 10-digit mobile number"
                      maxLength={10}
                      className="w-full px-3 py-2 bg-background/80 border border-white/10 rounded-xl text-xs text-foreground font-mono placeholder:text-foreground/30 focus:outline-none focus:border-primary/60 transition"
                    />
                    {verifiedUser && (
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-400 text-xs font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Verified
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Section: Athlete Identity */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-cyan-400 mb-2">Athlete Profile</p>
                <div className="space-y-3">
                  <Field
                    label="Full Name"
                    value={fullName}
                    onChange={setFullName}
                    placeholder="e.g. Rohan Sharma"
                    required
                  />

                  <div className="grid grid-cols-3 gap-2">
                    {/* Gender */}
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        Gender
                      </label>
                      <div className="relative">
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full px-2.5 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 transition appearance-none cursor-pointer"
                        >
                          <option value="MALE" className="bg-card text-foreground">Male</option>
                          <option value="FEMALE" className="bg-card text-foreground">Female</option>
                          <option value="OTHER" className="bg-card text-foreground">Other</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                      </div>
                    </div>

                    {/* Age */}
                    <Field
                      label="Age (Years)"
                      value={age}
                      onChange={setAge}
                      type="number"
                      placeholder="14"
                    />

                    {/* Blood Group */}
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                        Blood Group
                      </label>
                      <div className="relative">
                        <select
                          value={bloodGroup}
                          onChange={(e) => setBloodGroup(e.target.value)}
                          className="w-full px-2.5 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 transition appearance-none cursor-pointer"
                        >
                          <option value="" className="bg-card text-foreground">Select…</option>
                          {BLOOD_GROUPS.map((bg) => (
                            <option key={bg} value={bg} className="bg-card text-foreground">
                              {bg}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Sport selection if academy offers multiple sports */}
                  {orgSports.length > 1 && (
                    <div>
                      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1.5">
                        Primary Sport
                      </label>
                      <div className="flex gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
                        {orgSports.map((s) => {
                          const isSelected = sportType.toLowerCase() === s.toLowerCase();
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setSportType(s)}
                              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition border shrink-0 ${
                                isSelected
                                  ? 'bg-primary text-black border-primary font-extrabold shadow-sm'
                                  : 'bg-background/40 text-foreground/70 border-white/10 hover:border-white/20'
                              }`}
                            >
                              <span>{getSportEmoji(s)}</span>
                              <span>{s}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Skill Level */}
                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1.5">
                      Skill Level
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                      {LEVEL_OPTIONS.map((lvl) => {
                        const isSelected = level === lvl.value;
                        return (
                          <button
                            key={lvl.value}
                            type="button"
                            onClick={() => setLevel(lvl.value)}
                            className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition ${
                              isSelected
                                ? 'bg-primary text-black border-primary font-extrabold shadow-sm'
                                : 'bg-background/40 text-foreground/60 border-white/10 hover:border-white/20'
                            }`}
                          >
                            {lvl.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section: Batch & Court Placement */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-2">Batch &amp; Court</p>
                <div className="grid grid-cols-2 gap-3">
                  {/* Batch Select */}
                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                      Coaching Batch
                    </label>
                    <div className="relative">
                      <select
                        value={batchUuid}
                        onChange={(e) => setBatchUuid(e.target.value)}
                        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 transition appearance-none cursor-pointer truncate pr-7"
                      >
                        <option value="" className="bg-card text-foreground">Unassigned</option>
                        {batches.map((b) => (
                          <option key={b.batchUuid} value={b.batchUuid} className="bg-card text-foreground">
                            {b.batchName} ({b.level || 'All'})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                    </div>
                  </div>

                  {/* Court Select */}
                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                      Court / Venue
                    </label>
                    <div className="relative">
                      <select
                        value={courtUuid}
                        onChange={(e) => setCourtUuid(e.target.value)}
                        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 transition appearance-none cursor-pointer truncate pr-7"
                      >
                        <option value="" className="bg-card text-foreground">Main Venue</option>
                        {courts.map((c) => (
                          <option key={c.courtUuid} value={c.courtUuid} className="bg-card text-foreground">
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section: Guardian & Contact Details */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-2">Guardian &amp; Emergency</p>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label="Parent / Guardian Name"
                      value={parentName}
                      onChange={setParentName}
                      placeholder="e.g. Suresh Sharma"
                    />

                    <Field
                      label="Primary Phone"
                      value={parentPhone}
                      onChange={setParentPhone}
                      placeholder="+91 98765 43210"
                      type="tel"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label="Email Address"
                      value={parentEmail}
                      onChange={setParentEmail}
                      placeholder="parent@example.com"
                      type="email"
                    />

                    <Field
                      label="Emergency Contact"
                      value={emergencyContact}
                      onChange={setEmergencyContact}
                      placeholder="e.g. +91 98450 11223"
                      type="tel"
                    />
                  </div>

                  <Field
                    label="Medical Notes / Allergies"
                    value={medicalNotes}
                    onChange={setMedicalNotes}
                    placeholder="e.g. Asthma inhaler, Dust allergy"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => setShowEnrollModal(false)}
                  className="flex-1 py-3 rounded-2xl text-xs font-bold text-foreground/70 border transition active:scale-95"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-2xl text-xs font-extrabold text-black bg-primary shadow-lg shadow-primary/25 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingStudent ? 'Update Athlete' : 'Enroll Athlete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION DIALOG ── */}
      {deletingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div
            className="relative w-full max-w-sm rounded-3xl p-6 border shadow-2xl animate-in zoom-in-95 space-y-4"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/25 flex items-center justify-center text-red-400">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-foreground">Remove from Roster?</h3>
              <p className="text-xs text-foreground/50 mt-1">
                &quot;{deletingStudent.fullName}&quot; will be removed from the academy roster and batch allocations.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeletingStudent(null)}
                className="flex-1 py-2.5 rounded-xl border text-xs font-bold text-foreground/70 transition active:scale-95"
                style={{ borderColor: 'var(--athlon-border)' }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteStudent(deletingStudent)}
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