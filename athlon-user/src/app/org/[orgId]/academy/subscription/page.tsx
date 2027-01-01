'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  GraduationCap,
  Users,
  Building2,
  Check,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Calendar,
  CreditCard,
  Crown,
  Flame,
  AlertCircle,
  Plus,
  RefreshCw,
  Clock,
  ChevronRight,
  TrendingUp,
  Layers,
  HelpCircle,
  Award,
  Info,
  LayoutGrid,
  List,
  GalleryHorizontalEnd,
  CheckCircle2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import {
  AcademySubscriptionService,
  AcademyEntitlements,
  AcademySubscriptionPlan
} from '@/lib/api/academySubscription';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

export default function AcademySubscriptionHubPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';

  const { organizations, getActiveOrganization } = useWorkspaceStore();
  const currentOrganization = organizations.find((o) => o.id === orgId) || getActiveOrganization();
  const [entitlements, setEntitlements] = useState<AcademyEntitlements | null>(null);
  const [plans, setPlans] = useState<AcademySubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [mobileLayout, setMobileLayout] = useState<'scroll' | 'grid' | 'list'>('scroll');
  const [planDetailsModal, setPlanDetailsModal] = useState<{
    code: string;
    name: string;
    monthlyPrice: number;
    yearlyPrice: number;
    students: string;
    centres: string;
    features: string[];
  } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [entData, plansData] = await Promise.all([
        AcademySubscriptionService.getEntitlements(orgId),
        AcademySubscriptionService.getPlans(),
      ]);
      setEntitlements(entData);
      setPlans(plansData);
      if (entData?.billingCycle) {
        setBillingCycle((entData.billingCycle.toUpperCase() as 'MONTHLY' | 'YEARLY') || 'MONTHLY');
      }
    } catch (err: any) {
      console.error('Failed to load academy entitlements:', err);
      // Fallback when entitlements API is unavailable: No Active Plan (no free/trial plan)
      setEntitlements({
        organizationId: 0,
        organizationUuid: orgId,
        organizationName: currentOrganization?.name || 'Academy Hub',
        activePlanCode: 'NONE',
        activePlanName: 'No Active Plan',
        subscriptionStatus: 'INACTIVE',
        billingCycle: 'MONTHLY',
        startDate: null,
        endDate: null,
        daysRemaining: 0,
        isExpired: true,
        maxStudents: 0,
        currentStudents: 0,
        studentsRemaining: 0,
        maxCoaches: 0,
        currentCoaches: 0,
        coachesRemaining: 0,
        maxCentres: 0,
        currentCentres: 0,
        centresRemaining: 0,
        activeAddons: [],
        features: {},
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) {
      loadData();
    }
  }, [orgId]);

  const handleSubscribe = async (planCode: string) => {
    setActionLoading(`plan-${planCode}`);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const updated = await AcademySubscriptionService.subscribe({
        organizationUuid: orgId,
        planCode,
        billingCycle,
        paymentReference: `WEB_ACADEMY_${Date.now()}`,
      });
      setEntitlements(updated);
      await useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'ACADEMY');
      if (updated?.pendingRequestStatus === 'PENDING') {
        setSuccessMessage(`Upgrade request for ${planCode.replace('ACADEMY_', '')} submitted for Admin Approval! Your plan will activate once approved.`);
      } else {
        setSuccessMessage(`Successfully switched to ${planCode.replace('ACADEMY_', '')} plan!`);
      }
    } catch (err: any) {
      setErrorMessage(err?.data?.message || err?.message || 'Failed to update academy subscription.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleBuyAddon = async (addonType: 'STUDENT_PACK' | 'CAMPUS' | 'COACH') => {
    setActionLoading(`addon-${addonType}`);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const updated = await AcademySubscriptionService.purchaseAddon({
        organizationUuid: orgId,
        addonType,
        quantity: 1,
        durationMonths: 1,
        paymentReference: `ADDON_${addonType}_${Date.now()}`,
      });
      setEntitlements(updated);
      await useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'ACADEMY');
      if (updated?.pendingRequestStatus === 'PENDING') {
        setSuccessMessage(`Capacity booster request submitted for Admin Approval! It will be activated once verified.`);
      } else {
        setSuccessMessage(`Added capacity booster pack successfully!`);
      }
    } catch (err: any) {
      setErrorMessage(err?.data?.message || err?.message || 'Failed to purchase add-on.');
    } finally {
      setActionLoading(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <h3 className="text-sm font-bold text-foreground">Loading Academy Capacity & Billing...</h3>
        <p className="text-[11px] text-text-muted mt-0.5">Fetching trainee ceilings and active add-on boosters</p>
      </div>
    );
  }

  const isUnlimitedStudents = (entitlements?.maxStudents ?? 0) < 0;
  const isUnlimitedCoaches = (entitlements?.maxCoaches ?? 0) < 0;
  const isUnlimitedCentres = (entitlements?.maxCentres ?? 0) < 0;
  const isInactive = !entitlements || entitlements.isExpired || entitlements.activePlanCode === 'NONE';

  const studentPct = !isUnlimitedStudents && entitlements?.maxStudents && entitlements.maxStudents > 0
    ? Math.min(100, Math.round((entitlements.currentStudents / entitlements.maxStudents) * 100))
    : 0;
  const coachPct = !isUnlimitedCoaches && entitlements?.maxCoaches && entitlements.maxCoaches > 0
    ? Math.min(100, Math.round((entitlements.currentCoaches / entitlements.maxCoaches) * 100))
    : 0;
  const centrePct = !isUnlimitedCentres && entitlements?.maxCentres && entitlements.maxCentres > 0
    ? Math.min(100, Math.round((entitlements.currentCentres / entitlements.maxCentres) * 100))
    : 0;

  return (
    <>
    {/* ── MOBILE VIEW (< md) — CLEAN COMPACT REDESIGN ── */}
    <div className="block md:hidden px-4 pt-4 pb-24 space-y-4 text-foreground">
      {/* ── Compact Header & Current Plan Card ────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black tracking-tight text-foreground truncate">
                Academy Subscription
              </h1>
              <p className="text-[11px] text-text-muted truncate">
                Trainee quotas, centres &amp; billing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="w-9 h-9 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-muted hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
            title="Refresh Quotas"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-surface/60 border-t border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isInactive ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted shrink-0">
              Plan:
            </span>
            <span className="text-xs font-extrabold text-foreground truncate">
              {entitlements?.activePlanName || 'No Active Plan'}
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-card border border-border text-foreground/80 shrink-0">
            {entitlements?.billingCycle || 'MONTHLY'}
          </span>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ── Pending Admin Approval Banner ─────────────────────────────────── */}
      {entitlements?.pendingRequestStatus === 'PENDING' && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <span className="font-bold text-xs text-foreground truncate">
                Pending Admin Approval
              </span>
            </div>
            <span className="text-[9.5px] uppercase font-black px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 whitespace-nowrap shrink-0">
              Pending
            </span>
          </div>
          <p className="text-[11px] text-foreground/75 leading-relaxed">
            Requested <strong className="text-foreground">{entitlements.pendingPlanName || 'New Tier'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your plan will activate once approved by Admin.
          </p>
        </div>
      )}

      {/* ── Compact 2×2 Quotas Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Students */}
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              Students
            </span>
            <GraduationCap className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono text-foreground">
              {entitlements?.currentStudents ?? 0}
            </span>
            <span className="text-[10px] text-text-muted font-mono truncate">
              / {isUnlimitedStudents ? 'Unlimited' : (entitlements?.maxStudents ?? 0) === 0 ? 'Plan Req.' : entitlements?.maxStudents}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
            <div
              className={`h-full rounded-full ${studentPct > 90 ? 'bg-rose-500' : 'bg-primary'}`}
              style={{ width: `${studentPct}%` }}
            />
          </div>
        </div>

        {/* Centres */}
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              Centres
            </span>
            <Building2 className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono text-foreground">
              {entitlements?.currentCentres ?? 0}
            </span>
            <span className="text-[10px] text-text-muted font-mono truncate">
              / {isUnlimitedCentres ? 'Unlimited' : (entitlements?.maxCentres ?? 0) === 0 ? 'Plan Req.' : entitlements?.maxCentres}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
            <div
              className={`h-full rounded-full ${centrePct >= 100 ? 'bg-rose-500' : 'bg-emerald-500'}`}
              style={{ width: `${centrePct}%` }}
            />
          </div>
        </div>

        {/* Coaches */}
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              Coaches
            </span>
            <Users className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono text-foreground">
              {entitlements?.currentCoaches ?? 0}
            </span>
            <span className="text-[10px] text-text-muted font-mono truncate">
              / {isUnlimitedCoaches ? 'Unlimited' : (entitlements?.maxCoaches ?? 0) === 0 ? 'Plan Req.' : entitlements?.maxCoaches}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
            <div
              className={`h-full rounded-full ${coachPct >= 100 ? 'bg-rose-500' : 'bg-indigo-500'}`}
              style={{ width: `${coachPct}%` }}
            />
          </div>
        </div>

        {/* Modules */}
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              Modules
            </span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-sm font-black pt-1">
            {isInactive ? (
              <span className="text-amber-600 dark:text-amber-400">Locked</span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400">All Active</span>
            )}
          </div>
          <p className="text-[10px] text-text-muted truncate">
            {isInactive ? 'Select a plan below' : `${entitlements?.daysRemaining ?? 0} days left`}
          </p>
        </div>
      </div>

      {/* ── Plans Header, View Switcher & Billing Cycle Toggle ───────────── */}
      <div className="pt-1 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-foreground">Available Plans</h2>
            <p className="text-[11px] text-text-muted">Choose the right tier for your academy</p>
          </div>
          <div className="inline-flex items-center p-0.5 rounded-xl bg-card border border-border gap-0.5 shrink-0">
            {([
              { key: 'scroll' as const, Icon: GalleryHorizontalEnd, label: 'Scroll view' },
              { key: 'grid' as const, Icon: LayoutGrid, label: 'Grid view' },
              { key: 'list' as const, Icon: List, label: 'List view' },
            ]).map(({ key, Icon, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMobileLayout(key)}
                aria-label={label}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  mobileLayout === key
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-xl bg-card border border-border gap-1">
          <button
            type="button"
            onClick={() => setBillingCycle('MONTHLY')}
            className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              billingCycle === 'MONTHLY'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-text-muted hover:text-foreground'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('YEARLY')}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              billingCycle === 'YEARLY'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-text-muted hover:text-foreground'
            }`}
          >
            <span>Yearly</span>
            <span
              className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                billingCycle === 'YEARLY'
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              -20%
            </span>
          </button>
        </div>
      </div>

      {/* ── Stylish Membership Plan Cards (Matching Subscription Page) ────── */}
      {(() => {
        const academyTiers = [
          {
            code: 'ACADEMY_STARTER',
            name: 'Starter Plan',
            monthlyPrice: 499,
            yearlyPrice: 4999,
            students: 'Max 50',
            centres: '1 Centre',
            popular: false,
            features: [
              'Single Sport Academy',
              'Maximum 50 Students',
              '1 Training Centre',
              'Full access to all academy modules',
              'Attendance, Fee Invoicing & Parent Portal',
            ],
          },
          {
            code: 'ACADEMY_PRO',
            name: 'Pro Plan',
            monthlyPrice: 999,
            yearlyPrice: 9999,
            students: 'Max 150',
            centres: '2 Centres',
            popular: true,
            features: [
              'Single Sport Academy',
              'Maximum 150 Students',
              '2 Training Centres',
              'Full access to all academy modules',
              'Attendance, Fee Invoicing & Parent Portal',
            ],
          },
          {
            code: 'ACADEMY_BUSINESS',
            name: 'Business Plan',
            monthlyPrice: 1499,
            yearlyPrice: 14999,
            students: 'Max 250',
            centres: '5 Centres',
            popular: false,
            features: [
              'Single Sport Academy',
              'Maximum 250 Students',
              'Maximum 5 Training Centres',
              'Full access to all academy modules',
              'Multi-campus Analytics & Coach Payroll',
            ],
          },
          {
            code: 'ACADEMY_ENTERPRISE',
            name: 'Enterprise Plan',
            monthlyPrice: 2499,
            yearlyPrice: 24999,
            students: 'Unlimited',
            centres: 'Unlimited',
            popular: false,
            features: [
              'Single Sport Academy',
              'Unlimited Students',
              'Unlimited Training Centres',
              'Full access to all academy modules',
              'Dedicated Priority Support & Reports',
            ],
          },
        ];

        const getCardPalette = (code: string) => {
          if (code.includes('PRO')) {
            return {
              isDarkHero: true,
              cardBorder: 'border-primary/45 shadow-[0_14px_34px_-10px_var(--athlon-primary-glow,rgba(249,115,22,0.35))]',
              heroBg: 'bg-gradient-to-br from-zinc-900 via-neutral-900 to-stone-900 text-white',
              orbClass: 'bg-primary/40',
              iconBg: 'bg-primary text-primary-foreground shadow-md shadow-primary/30',
              priceText: 'text-white',
              unitText: 'text-zinc-200',
              unitStyle: { color: 'rgba(255, 255, 255, 0.82)' } as React.CSSProperties,
              titleStyle: { color: '#ffffff' } as React.CSSProperties,
              badgeClass: 'bg-amber-400/20 text-amber-200 border border-amber-300/35',
              badgeStyle: { color: '#fde68a', backgroundColor: 'rgba(251, 191, 36, 0.18)', borderColor: 'rgba(253, 230, 138, 0.35)' } as React.CSSProperties,
              ctaClass: 'bg-primary text-primary-foreground shadow-md shadow-primary/25 hover:opacity-95',
              Icon: Crown,
            };
          }
          if (code.includes('ENTERPRISE')) {
            return {
              isDarkHero: true,
              cardBorder: 'border-violet-500/40 shadow-[0_14px_30px_-10px_rgba(139,92,246,0.28)]',
              heroBg: 'bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white',
              orbClass: 'bg-violet-500/35',
              iconBg: 'bg-violet-600 text-white shadow-md shadow-violet-500/30',
              priceText: 'text-white',
              unitText: 'text-indigo-100',
              unitStyle: { color: 'rgba(224, 231, 255, 0.85)' } as React.CSSProperties,
              titleStyle: { color: '#ffffff' } as React.CSSProperties,
              badgeClass: 'bg-violet-400/20 text-violet-200 border border-violet-300/35',
              badgeStyle: { color: '#ddd6fe', backgroundColor: 'rgba(167, 139, 250, 0.18)', borderColor: 'rgba(221, 214, 254, 0.35)' } as React.CSSProperties,
              ctaClass: 'bg-violet-600 text-white shadow-md shadow-violet-500/25 hover:opacity-95',
              Icon: Sparkles,
            };
          }
          if (code.includes('BUSINESS')) {
            return {
              isDarkHero: false,
              cardBorder: 'border-emerald-500/35 shadow-[0_12px_28px_-10px_rgba(16,185,129,0.2)]',
              heroBg: 'bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent text-foreground',
              orbClass: 'bg-emerald-400/25',
              iconBg: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25',
              priceText: 'text-foreground',
              unitText: 'text-text-muted',
              unitStyle: undefined,
              titleStyle: undefined,
              badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
              badgeStyle: undefined,
              ctaClass: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:opacity-95',
              Icon: ShieldCheck,
            };
          }
          return {
            isDarkHero: false,
            cardBorder: 'border-primary/25 shadow-[0_12px_28px_-10px_var(--athlon-primary-glow,rgba(249,115,22,0.18))]',
            heroBg: 'bg-gradient-to-br from-primary/14 via-primary/5 to-transparent text-foreground',
            orbClass: 'bg-primary/25',
            iconBg: 'bg-primary text-primary-foreground shadow-md shadow-primary/25',
            priceText: 'text-foreground',
            unitText: 'text-text-muted',
            unitStyle: undefined,
            titleStyle: undefined,
            badgeClass: 'bg-primary/15 text-primary border border-primary/30',
            badgeStyle: undefined,
            ctaClass: 'bg-foreground text-background shadow-md',
            Icon: Zap,
          };
        };

        const unit = billingCycle === 'YEARLY' ? '/yr' : '/mo';

        if (mobileLayout === 'grid') {
          return (
            <div className="grid grid-cols-2 gap-3">
              {academyTiers.map((tier) => {
                const isCurrent = entitlements?.activePlanCode === tier.code;
                const isPending = entitlements?.pendingRequestStatus === 'PENDING' && entitlements?.pendingPlanCode === tier.code;
                const price = billingCycle === 'YEARLY' ? tier.yearlyPrice : tier.monthlyPrice;
                const pal = getCardPalette(tier.code);
                const TierIcon = pal.Icon;

                return (
                  <div
                    key={`grid-${tier.code}`}
                    className={`rounded-[26px] border bg-card flex flex-col justify-between overflow-hidden transition-all ${
                      isCurrent ? 'border-2 border-emerald-500' : pal.cardBorder
                    }`}
                  >
                    <div className={`relative p-3.5 pb-3 overflow-hidden ${pal.heroBg}`}>
                      <div className={`absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                      <div className="relative z-10 space-y-2.5">
                        <div className="flex items-center justify-between gap-1">
                          <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                            <TierIcon className="w-3.5 h-3.5" />
                          </div>
                          {isCurrent ? (
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-emerald-500 text-white">Active</span>
                          ) : tier.popular ? (
                            <span style={pal.badgeStyle} className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${pal.badgeClass}`}>Popular</span>
                          ) : null}
                        </div>
                        <div>
                          <h3 style={pal.titleStyle} className={`text-[13.5px] font-black tracking-tight leading-tight truncate ${pal.priceText}`}>
                            {tier.name}
                          </h3>
                          <div className="flex items-baseline gap-0.5 mt-1">
                            <span style={pal.titleStyle} className={`text-xl font-black font-mono tracking-tight ${pal.priceText}`}>
                              ₹{price.toLocaleString('en-IN')}
                            </span>
                            <span style={pal.unitStyle} className={`text-[9.5px] font-semibold ${pal.unitText}`}>{unit}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 pt-2.5 flex-1 flex flex-col justify-between gap-2.5 bg-card">
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85">{tier.students}</span>
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85">{tier.centres}</span>
                      </div>

                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => setPlanDetailsModal(tier)}
                          className="w-full py-1.5 px-2 rounded-xl bg-surface border border-border/80 text-[10.5px] font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
                        >
                          <Info className="w-3 h-3 text-primary" />
                          <span>Details</span>
                        </button>

                        {isCurrent ? (
                          <div className="w-full py-2 px-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-black text-center">
                            Active
                          </div>
                        ) : isPending ? (
                          <div className="w-full py-2 px-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-black text-center">
                            Pending
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={actionLoading === `plan-${tier.code}`}
                            onClick={() => handleSubscribe(tier.code)}
                            className={`w-full py-2 px-2 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                          >
                            <span>{actionLoading === `plan-${tier.code}` ? '...' : 'Choose'}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        }

        if (mobileLayout === 'list') {
          return (
            <div className="space-y-3.5">
              {academyTiers.map((tier) => {
                const isCurrent = entitlements?.activePlanCode === tier.code;
                const isPending = entitlements?.pendingRequestStatus === 'PENDING' && entitlements?.pendingPlanCode === tier.code;
                const price = billingCycle === 'YEARLY' ? tier.yearlyPrice : tier.monthlyPrice;
                const pal = getCardPalette(tier.code);
                const TierIcon = pal.Icon;

                return (
                  <div
                    key={`list-${tier.code}`}
                    className={`rounded-[26px] border bg-card overflow-hidden transition-all ${
                      isCurrent ? 'border-2 border-emerald-500' : pal.cardBorder
                    }`}
                  >
                    <div className={`relative px-4 py-3.5 overflow-hidden flex items-center justify-between gap-3 ${pal.heroBg}`}>
                      <div className={`absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                      <div className="relative z-10 flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                          <TierIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 style={pal.titleStyle} className={`text-base font-black tracking-tight truncate ${pal.priceText}`}>
                              {tier.name}
                            </h3>
                            {isCurrent ? (
                              <span className="px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase bg-emerald-500 text-white">Active</span>
                            ) : tier.popular ? (
                              <span style={pal.badgeStyle} className={`px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase ${pal.badgeClass}`}>Popular</span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="relative z-10 text-right shrink-0">
                        <div style={pal.titleStyle} className={`text-xl font-black font-mono leading-none ${pal.priceText}`}>
                          ₹{price.toLocaleString('en-IN')}
                        </div>
                        <span style={pal.unitStyle} className={`text-[10px] font-semibold block mt-0.5 ${pal.unitText}`}>{unit}</span>
                      </div>
                    </div>

                    <div className="p-3.5 space-y-3 bg-card">
                      <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2">
                        <div className="flex-1 text-center px-2">
                          <div className="text-xs font-black text-foreground">{tier.students}</div>
                          <div className="text-[8.5px] font-bold uppercase tracking-wider text-text-muted">Students</div>
                        </div>
                        <div className="flex-1 text-center px-2">
                          <div className="text-xs font-black text-foreground">{tier.centres}</div>
                          <div className="text-[8.5px] font-bold uppercase tracking-wider text-text-muted">Centres</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPlanDetailsModal(tier)}
                          className="px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5 text-primary" />
                          <span>Details</span>
                        </button>

                        {isCurrent ? (
                          <div className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-black flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Current Plan</span>
                          </div>
                        ) : isPending ? (
                          <div className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={actionLoading === `plan-${tier.code}`}
                            onClick={() => handleSubscribe(tier.code)}
                            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                          >
                            <span>{actionLoading === `plan-${tier.code}` ? 'Processing...' : `Choose ${tier.name}`}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        }

        // Default: Horizontal Scrollable Stylish Membership Cards
        return (
          <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 hide-scrollbar">
            {academyTiers.map((tier) => {
              const isCurrent = entitlements?.activePlanCode === tier.code;
              const isPending = entitlements?.pendingRequestStatus === 'PENDING' && entitlements?.pendingPlanCode === tier.code;
              const price = billingCycle === 'YEARLY' ? tier.yearlyPrice : tier.monthlyPrice;
              const pal = getCardPalette(tier.code);
              const TierIcon = pal.Icon;

              return (
                <div
                  key={`scroll-${tier.code}`}
                  className={`snap-center shrink-0 w-[83%] max-w-[315px] rounded-[28px] border bg-card flex flex-col justify-between overflow-hidden transition-all ${
                    isCurrent ? 'border-2 border-emerald-500' : pal.cardBorder
                  }`}
                >
                  <div className={`relative p-5 pb-4.5 overflow-hidden ${pal.heroBg}`}>
                    <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent pointer-events-none" />

                    <div className="relative z-10 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                            <TierIcon className="w-4 h-4" />
                          </div>
                          <h3 style={pal.titleStyle} className={`text-lg font-black tracking-tight leading-tight truncate ${pal.priceText}`}>
                            {tier.name}
                          </h3>
                        </div>

                        {isCurrent ? (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-500 text-white">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Active
                          </span>
                        ) : tier.popular ? (
                          <span style={pal.badgeStyle} className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider backdrop-blur-md ${pal.badgeClass}`}>
                            <Crown className="w-2.5 h-2.5" /> Popular
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-end justify-between gap-2">
                        <div className="flex items-baseline gap-1">
                          <span style={pal.titleStyle} className={`text-3xl font-black font-mono tracking-tight leading-none ${pal.priceText}`}>
                            ₹{price.toLocaleString('en-IN')}
                          </span>
                          <span style={pal.unitStyle} className={`text-xs font-bold ${pal.unitText}`}>{unit}</span>
                        </div>

                        {billingCycle === 'YEARLY' && (
                          <span
                            style={
                              pal.isDarkHero
                                ? { color: '#6ee7b7', backgroundColor: 'rgba(16, 185, 129, 0.18)', borderColor: 'rgba(110, 231, 183, 0.35)' }
                                : undefined
                            }
                            className={`text-[9.5px] font-extrabold px-2.5 py-1 rounded-full border ${
                              pal.isDarkHero
                                ? 'text-emerald-300'
                                : 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            ₹{Math.round(price / 12).toLocaleString('en-IN')}/mo
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3.5 bg-card">
                    <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2.5">
                      <div className="flex-1 text-center px-2">
                        <div className="text-xs font-black text-foreground">{tier.students}</div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-text-muted mt-0.5">Students</div>
                      </div>
                      <div className="flex-1 text-center px-2">
                        <div className="text-xs font-black text-foreground">{tier.centres}</div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-text-muted mt-0.5">Centres</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPlanDetailsModal(tier)}
                        className="px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5 text-primary" />
                        <span>Details</span>
                      </button>

                      {isCurrent ? (
                        <div className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-black flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Current Plan</span>
                        </div>
                      ) : isPending ? (
                        <div className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pending</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={actionLoading === `plan-${tier.code}`}
                          onClick={() => handleSubscribe(tier.code)}
                          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                        >
                          <span>{actionLoading === `plan-${tier.code}` ? 'Processing...' : 'Choose Plan'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* ── Plan Details Modal ───────────────────────────────────────────── */}
      {planDetailsModal && (() => {
        const tier = planDetailsModal;
        const isCurrent = entitlements?.activePlanCode === tier.code;
        const price = billingCycle === 'YEARLY' ? tier.yearlyPrice : tier.monthlyPrice;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => setPlanDetailsModal(null)}
          >
            <div
              className="bg-card border border-border rounded-3xl w-full max-w-[380px] max-h-[85vh] overflow-y-auto shadow-2xl text-foreground animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 border-b border-border/70">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Plan Details</p>
                  <h3 className="text-base font-black text-foreground truncate">{tier.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPlanDetailsModal(null)}
                  className="w-8 h-8 rounded-full bg-surface hover:bg-surface-hover border border-border flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-baseline justify-between gap-2 p-3.5 rounded-2xl bg-surface border border-border">
                  <span className="text-xs font-semibold text-text-muted">
                    {billingCycle === 'YEARLY' ? 'Annual Price' : 'Monthly Price'}
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black font-mono text-foreground">
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-semibold text-text-muted">
                      /{billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 text-xs">
                  {tier.features.map((feat, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-foreground/90 font-medium">
                      <div className="w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {isCurrent ? (
                  <div className="w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-black text-center">
                    Current Active Plan
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={actionLoading === `plan-${tier.code}`}
                    onClick={() => {
                      setPlanDetailsModal(null);
                      handleSubscribe(tier.code);
                    }}
                    className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <span>Select {tier.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>

    {/* ── DESKTOP VIEW (md and above) — REDESIGNED ── */}
    <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6 text-foreground animate-in fade-in duration-300">
      {/* Streamlined Header & 3 Resource Quota Pods */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-start justify-between gap-6">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                Subscription &amp; Quotas
              </h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {entitlements?.activePlanName || 'No Active Plan'}
              </span>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-text-muted">
                {isInactive ? 'Subscription Required' : `${entitlements?.daysRemaining ?? 0} days left`}
              </span>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              Manage trainee capacity, coach staff logins, campus branches, and academy billing cycle.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center p-1 bg-surface border border-border/80 rounded-xl">
              <button
                type="button"
                onClick={() => setBillingCycle('MONTHLY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  billingCycle === 'MONTHLY'
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('YEARLY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  billingCycle === 'YEARLY'
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <span>Yearly</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold">
                  -20%
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 3 Resource Quota Pods */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
          {/* Students */}
          <div className="p-4 rounded-xl bg-surface/60 border border-border/70 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Active Trainees</span>
                <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                  <span className="text-2xl font-extrabold text-foreground">{entitlements?.currentStudents ?? 0}</span>
                  <span className="text-xs font-medium text-text-muted">
                    / {isUnlimitedStudents ? 'Unlimited' : (entitlements?.maxStudents ?? 0) === 0 ? 'Plan Required' : entitlements?.maxStudents}
                  </span>
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-border/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${studentPct > 90 ? 'bg-error' : studentPct > 75 ? 'bg-amber-500' : 'bg-primary'}`}
                style={{ width: `${studentPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-text-muted">
              <span>{entitlements?.studentsRemaining ?? 0} seats left</span>
              <button
                type="button"
                onClick={() => handleBuyAddon('STUDENT_PACK')}
                disabled={actionLoading === 'addon-STUDENT_PACK'}
                className="text-primary font-semibold hover:underline cursor-pointer"
              >
                +50 Pack (₹499)
              </button>
            </div>
          </div>

          {/* Coaches */}
          <div className="p-4 rounded-xl bg-surface/60 border border-border/70 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Coach Staff Logins</span>
                <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                  <span className="text-2xl font-extrabold text-foreground">{entitlements?.currentCoaches ?? 0}</span>
                  <span className="text-xs font-medium text-text-muted">
                    / {isUnlimitedCoaches ? 'Unlimited' : (entitlements?.maxCoaches ?? 0) === 0 ? 'Plan Required' : entitlements?.maxCoaches}
                  </span>
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-border/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${coachPct >= 100 ? 'bg-error' : 'bg-indigo-500'}`}
                style={{ width: `${coachPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-text-muted">
              <span>{entitlements?.coachesRemaining ?? 0} seats left</span>
              <button
                type="button"
                onClick={() => handleBuyAddon('COACH')}
                disabled={actionLoading === 'addon-COACH'}
                className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                +1 Coach (₹299)
              </button>
            </div>
          </div>

          {/* Campuses */}
          <div className="p-4 rounded-xl bg-surface/60 border border-border/70 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold text-text-muted block">Campuses &amp; Centres</span>
                <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                  <span className="text-2xl font-extrabold text-foreground">{entitlements?.currentCentres ?? 0}</span>
                  <span className="text-xs font-medium text-text-muted">
                    / {isUnlimitedCentres ? 'Unlimited' : (entitlements?.maxCentres ?? 0) === 0 ? 'Plan Required' : entitlements?.maxCentres}
                  </span>
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-border/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${centrePct >= 100 ? 'bg-error' : 'bg-emerald-500'}`}
                style={{ width: `${centrePct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-text-muted">
              <span>{entitlements?.centresRemaining ?? 0} slots left</span>
              <button
                type="button"
                onClick={() => handleBuyAddon('CAMPUS')}
                disabled={actionLoading === 'addon-CAMPUS'}
                className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
              >
                +1 Campus (₹799)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-error/10 border border-error/25 text-error text-xs font-semibold flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
      {entitlements?.pendingRequestStatus === 'PENDING' && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
          <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-foreground">Upgrade Request Pending Approval</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
                Pending
              </span>
            </div>
            <p className="text-xs text-text-muted">
              Requested <strong className="text-foreground">{entitlements.pendingPlanName || 'New Tier'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your current tier stays active until approved.
            </p>
          </div>
        </div>
      )}

      {/* 4-Column Plan Comparison Matrix */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-foreground">Academy Plans</h2>
          <p className="text-xs text-text-muted">Upgrade to expand trainee capacity, multi-campus branches, and coach payroll.</p>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {[
            {
              code: 'ACADEMY_STARTER',
              tag: '50 Students · 1 Centre',
              name: 'Starter Plan',
              price: billingCycle === 'YEARLY' ? '₹4,999' : '₹499',
              period: billingCycle === 'YEARLY' ? '/yr' : '/mo',
              features: ['Single Sport Academy', 'Maximum 50 students', '1 centre', 'Full access to all modules'],
              cta: 'Select Starter',
            },
            {
              code: 'ACADEMY_PRO',
              tag: '150 Students · 2 Centres',
              name: 'Pro Plan',
              price: billingCycle === 'YEARLY' ? '₹9,999' : '₹999',
              period: billingCycle === 'YEARLY' ? '/yr' : '/mo',
              popular: true,
              features: ['Single Sport Academy', 'Maximum 150 students', '2 centres', 'Full access to all modules'],
              cta: 'Select Pro',
            },
            {
              code: 'ACADEMY_BUSINESS',
              tag: '250 Students · 5 Centres',
              name: 'Business Plan',
              price: billingCycle === 'YEARLY' ? '₹14,999' : '₹1,499',
              period: billingCycle === 'YEARLY' ? '/yr' : '/mo',
              features: ['Single Sport Academy', 'Maximum 250 students', 'Maximum 5 centres', 'Full access to all modules'],
              cta: 'Select Business',
            },
            {
              code: 'ACADEMY_ENTERPRISE',
              tag: 'Unlimited · All Centres',
              name: 'Enterprise Plan',
              price: billingCycle === 'YEARLY' ? '₹24,999' : '₹2,499',
              period: billingCycle === 'YEARLY' ? '/yr' : '/mo',
              features: ['Single Sport Academy', 'Unlimited students', 'Unlimited centres', 'Full access to all modules'],
              cta: 'Select Enterprise',
            },
          ].map((tier) => {
            const isCurrent = entitlements?.activePlanCode === tier.code;
            return (
              <div
                key={tier.code}
                className={`rounded-2xl p-5 bg-card border flex flex-col justify-between space-y-4 shadow-xs ${
                  tier.popular ? 'border-primary/45 ring-1 ring-primary/20' : 'border-border/80'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                      {tier.tag}
                    </span>
                    {tier.popular && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/12 text-primary border border-primary/20">
                        Popular
                      </span>
                    )}
                    {isCurrent && !tier.popular && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        Current
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">{tier.name}</h3>
                    <div className="flex items-baseline gap-1 mt-1 tabular-nums">
                      <span className="text-2xl font-extrabold text-foreground">{tier.price}</span>
                      <span className="text-xs text-text-muted">{tier.period}</span>
                    </div>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-border/60 text-xs text-foreground/80">
                    {tier.features.map((f) => (
                      <div key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSubscribe(tier.code)}
                  disabled={actionLoading === `plan-${tier.code}` || isCurrent}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                    tier.popular
                      ? 'bg-primary text-primary-foreground shadow-xs hover:opacity-90'
                      : 'bg-surface border border-border/80 text-foreground hover:border-primary/40 hover:text-primary'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : actionLoading === `plan-${tier.code}` ? 'Processing...' : tier.cta}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Capacity Boosters */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-foreground">Capacity Booster Add-ons</h2>
          <p className="text-xs text-text-muted">Add resource packs individually without changing your plan tier.</p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { type: 'STUDENT_PACK' as const, title: '+50 Student Capacity', price: '₹499/mo', desc: 'Expands active student roster quota by 50 trainees for 30 days.', cta: 'Add +50 Trainees' },
            { type: 'CAMPUS' as const, title: '+1 Campus Centre', price: '₹799/mo', desc: 'Adds an additional training campus branch under your academy.', cta: 'Add +1 Campus' },
            { type: 'COACH' as const, title: '+1 Coach Account', price: '₹299/mo', desc: 'Adds one coach login with mobile attendance and shift access.', cta: 'Add +1 Coach' },
          ].map((b) => (
            <div key={b.type} className="rounded-2xl bg-card border border-border/80 p-5 flex flex-col justify-between gap-4 shadow-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-foreground">{b.title}</h4>
                  <span className="text-sm font-extrabold text-foreground tabular-nums">{b.price}</span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">{b.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => handleBuyAddon(b.type)}
                disabled={actionLoading === `addon-${b.type}`}
                className="w-full py-2 rounded-xl bg-surface border border-border/80 hover:border-primary/40 hover:text-primary text-foreground text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{actionLoading === `addon-${b.type}` ? 'Activating...' : b.cta}</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
    </>
  );
}

