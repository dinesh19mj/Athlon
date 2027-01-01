'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  UserCheck,
  Users,
  ShieldCheck,
  Check,
  Sparkles,
  ArrowLeft,
  Calendar,
  CreditCard,
  Clock,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Award,
  Lock,
  Layers,
  Crown,
  Flame,
  Zap,
  RefreshCw,
  Info,
  LayoutGrid,
  List,
  GalleryHorizontalEnd,
  ArrowRight,
  X,
} from 'lucide-react';
import Link from 'next/link';
import {
  CoachSubscriptionService,
  CoachEntitlements,
  CoachSubscriptionPlan
} from '@/lib/api/coachSubscription';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

export default function CoachSubscriptionHubPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';

  const { organizations, getActiveOrganization } = useWorkspaceStore();
  const currentOrganization = organizations.find((o) => o.id === orgId) || getActiveOrganization();

  const [entitlements, setEntitlements] = useState<CoachEntitlements | null>(null);
  const [plans, setPlans] = useState<CoachSubscriptionPlan[]>([]);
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
    rateCards: string;
    features: string[];
  } | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [entData, plansData] = await Promise.all([
        CoachSubscriptionService.getEntitlements(orgId),
        CoachSubscriptionService.getPlans(),
      ]);
      setEntitlements(entData);
      setPlans(plansData);
      if (entData?.billingCycle) {
        setBillingCycle((entData.billingCycle.toUpperCase() as 'MONTHLY' | 'YEARLY') || 'MONTHLY');
      }
    } catch (err: any) {
      console.warn('Failed to load coach entitlements, falling back:', err);
      // Fallback when entitlements API is unavailable: No Active Plan (no free/trial plan)
      setEntitlements({
        organizationId: 0,
        organizationUuid: orgId,
        organizationName: currentOrganization?.name || 'Coach Workspace',
        activePlanCode: 'NONE',
        activePlanName: 'No Active Plan',
        subscriptionStatus: 'INACTIVE',
        billingCycle: 'MONTHLY',
        startDate: null,
        endDate: null,
        daysRemaining: 0,
        isTrialActive: false,
        isExpired: true,
        maxTrainees: 0,
        currentTrainees: 0,
        traineesRemaining: 0,
        maxPackages: 0,
        currentPackages: 0,
        features: {},
      });
      setPlans([
        {
          planId: 201,
          planUuid: 'coach-starter-uuid',
          planCode: 'COACH_STARTER',
          name: 'Starter Plan',
          description: 'Single sport coach plan with up to 50 students, 3 package rate cards, and full access to all modules.',
          displayOrder: 1,
          monthlyPrice: 299,
          yearlyPrice: 2999,
          trialDays: 0,
          maxTrainees: 50,
          limits: { MAX_SPORTS: 1, MAX_TRAINEES: 50, MAX_PACKAGES: 3, TRIAL_DAYS: 0 },
          features: {
            COACH_CALENDAR: true,
            COACH_ATTENDANCE: true,
            COACH_FEE_TRACKING: true,
            COACH_PROFILE: true,
            COACH_DRILL_CARDS: true,
            COACH_AUTO_REMINDERS: true,
            COACH_VERIFIED_BADGE: true,
            COACH_VIDEO_ANALYSIS: true,
          },
        },
        {
          planId: 202,
          planUuid: 'coach-pro-uuid',
          planCode: 'COACH_PRO',
          name: 'Pro Plan',
          description: 'Single sport coach plan with unlimited students, unlimited package rate cards, and full access to all modules.',
          displayOrder: 2,
          monthlyPrice: 999,
          yearlyPrice: 9999,
          trialDays: 0,
          maxTrainees: -1,
          limits: { MAX_SPORTS: 1, MAX_TRAINEES: -1, MAX_PACKAGES: -1, TRIAL_DAYS: 0 },
          features: {
            COACH_CALENDAR: true,
            COACH_ATTENDANCE: true,
            COACH_FEE_TRACKING: true,
            COACH_PROFILE: true,
            COACH_DRILL_CARDS: true,
            COACH_AUTO_REMINDERS: true,
            COACH_VERIFIED_BADGE: true,
            COACH_VIDEO_ANALYSIS: true,
          },
        },
      ]);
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
    setActionLoading(planCode);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const updated = await CoachSubscriptionService.subscribe({
        organizationUuid: orgId,
        planCode,
        billingCycle,
        paymentReference: `WEB_COACH_${Date.now()}`,
      });
      setEntitlements(updated);
      await useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'COACH');
      if (updated?.pendingRequestStatus === 'PENDING') {
        setSuccessMessage(`Subscription request for ${planCode === 'COACH_PRO' ? 'Coach Professional' : 'Coach Starter'} submitted for Admin Approval! Your plan will activate once approved.`);
      } else {
        setSuccessMessage(`Successfully switched to ${planCode === 'COACH_PRO' ? 'Coach Professional' : 'Coach Starter'}!`);
      }
    } catch (err: any) {
      console.error('Subscription failed:', err);
      const msg = err?.data?.message || err?.message || 'Subscription activation failed. Please try again.';
      setErrorMessage(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const currentTrainees = entitlements?.currentTrainees ?? 0;
  const maxTrainees = entitlements?.maxTrainees ?? 0;
  const isUnlimitedTrainees = maxTrainees < 0;
  const traineeUsagePercent = isUnlimitedTrainees || maxTrainees === 0
    ? 0
    : Math.min(100, Math.round((currentTrainees / maxTrainees) * 100));

  const daysRemaining = entitlements?.daysRemaining ?? 0;
  const isExpired = Boolean(entitlements?.isExpired);
  const activePlanCode = entitlements?.activePlanCode || 'NONE';
  const isActivePaid = entitlements?.subscriptionStatus === 'ACTIVE' && !isExpired && activePlanCode !== 'NONE';

  return (
    <>
    {/* ── MOBILE VIEW (< md) — CLEAN COMPACT REDESIGN ── */}
    <div className="block md:hidden px-4 pt-4 pb-24 space-y-4 text-foreground">
      {/* ── Compact Header & Current Plan Card ────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black tracking-tight text-foreground truncate">
                Coach Subscription
              </h1>
              <p className="text-[11px] text-text-muted truncate">
                {currentOrganization?.name || 'Coach'} · Roster, rate cards &amp; billing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadData()}
            disabled={isLoading}
            className="w-9 h-9 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-muted hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
            title="Refresh Subscription"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-surface/60 border-t border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isActivePaid ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted shrink-0">
              Plan:
            </span>
            <span className="text-xs font-extrabold text-foreground truncate">
              {isActivePaid ? entitlements?.activePlanName || 'Coach Plan' : 'No Active Plan'}
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-card border border-border text-foreground/80 shrink-0">
            {entitlements?.billingCycle || 'MONTHLY'}
          </span>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="font-semibold leading-snug">{successMessage}</span>
          </div>
          <button type="button" onClick={() => setSuccessMessage(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="font-semibold leading-snug">{errorMessage}</span>
          </div>
          <button type="button" onClick={() => setErrorMessage(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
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
            Requested <strong className="text-foreground">{entitlements.pendingPlanName || 'Coach Plan'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your plan will activate once approved by Admin.
          </p>
        </div>
      )}

      {/* ── Compact 2×2 Quotas Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Students</span>
            <Users className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono text-foreground">{currentTrainees}</span>
            <span className="text-[10px] text-text-muted font-mono truncate">
              / {isUnlimitedTrainees ? 'Unlimited' : maxTrainees === 0 ? 'Plan Req.' : maxTrainees}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
            <div className="h-full rounded-full bg-primary" style={{ width: `${traineeUsagePercent}%` }} />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Rate Cards</span>
            <CreditCard className="w-3.5 h-3.5 text-cyan-500" />
          </div>
          <div className="text-sm font-black pt-1 text-foreground">
            {activePlanCode === 'COACH_PRO' ? 'Unlimited' : isActivePaid ? 'Max 3' : 'Plan Req.'}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Validity</span>
            <Calendar className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono text-foreground">{daysRemaining}</span>
            <span className="text-[10px] text-text-muted font-mono">days left</span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Modules</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-sm font-black pt-1">
            {isActivePaid ? (
              <span className="text-emerald-600 dark:text-emerald-400">All Active</span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400">Locked</span>
            )}
          </div>
        </div>
      </div>

      {/* ── Plans Header, View Switcher & Billing Cycle Toggle ───────────── */}
      <div className="pt-1 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-foreground">Available Plans</h2>
            <p className="text-[11px] text-text-muted">Choose the right tier for your coaching</p>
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
              -17%
            </span>
          </button>
        </div>
      </div>

      {/* ── Stylish Membership Plan Cards (Matching Subscription Page) ────── */}
      {(() => {
        const coachTiers = [
          {
            code: 'COACH_STARTER',
            name: 'Starter Plan',
            monthlyPrice: 299,
            yearlyPrice: 2999,
            students: 'Max 50',
            rateCards: '3 Cards',
            popular: false,
            features: [
              'Single Sport Coach Workspace',
              'Maximum 50 Active Students',
              '3 Package Rate Cards',
              'Full Access to All Coach Modules',
              'Coaching Calendar, Attendance & Fee Tracking',
              'Drill Cards, Reminders & Verified Profile',
            ],
          },
          {
            code: 'COACH_PRO',
            name: 'Pro Plan',
            monthlyPrice: 999,
            yearlyPrice: 9999,
            students: 'Unlimited',
            rateCards: 'Unlimited',
            popular: true,
            features: [
              'Single Sport Coach Workspace',
              'Unlimited Active Students',
              'Unlimited Package Rate Cards',
              'Full Access to All Coach Modules',
              'Coaching Calendar, Attendance & Fee Tracking',
              'Verified Coach Badge & Top Search Ranking',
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
              {coachTiers.map((tier) => {
                const isCurrent = activePlanCode === tier.code && !isExpired;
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
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85">{tier.rateCards}</span>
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
                            disabled={actionLoading !== null}
                            onClick={() => handleSubscribe(tier.code)}
                            className={`w-full py-2 px-2 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                          >
                            <span>{actionLoading === tier.code ? '...' : 'Choose'}</span>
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
              {coachTiers.map((tier) => {
                const isCurrent = activePlanCode === tier.code && !isExpired;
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
                          <div className="text-xs font-black text-foreground">{tier.rateCards}</div>
                          <div className="text-[8.5px] font-bold uppercase tracking-wider text-text-muted">Rate Cards</div>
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
                            disabled={actionLoading !== null}
                            onClick={() => handleSubscribe(tier.code)}
                            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                          >
                            <span>{actionLoading === tier.code ? 'Processing...' : `Choose ${tier.name}`}</span>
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
            {coachTiers.map((tier) => {
              const isCurrent = activePlanCode === tier.code && !isExpired;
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
                        <div className="text-xs font-black text-foreground">{tier.rateCards}</div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-text-muted mt-0.5">Rate Cards</div>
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
                          disabled={actionLoading !== null}
                          onClick={() => handleSubscribe(tier.code)}
                          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                        >
                          <span>{actionLoading === tier.code ? 'Processing...' : 'Choose Plan'}</span>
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
        const isCurrent = activePlanCode === tier.code && !isExpired;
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
                    disabled={actionLoading !== null}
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

    {/* ── DESKTOP VIEW (>= md) ── */}
    <div className="hidden md:block min-h-screen bg-background text-foreground pb-20">
      {/* ── TOP NAV HEADER ─────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href={`/org/${orgId}/coaches`}
              className="p-2 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-foreground border border-border transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                  <span>Coach Pass &amp; Trainee Capacity</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/30">
                    2 PAID TIERS
                  </span>
                </h1>
              </div>
              <p className="text-xs text-text-muted hidden sm:block">
                Trainee client roster, 1-on-1 sessions, rate cards & progress reports
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadData()}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-surface hover:bg-surface-hover border border-border text-text-muted hover:text-foreground transition-all flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Alerts / Notifications */}
        {successMessage && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span className="text-sm font-semibold">{successMessage}</span>
            </div>
            <button onClick={() => setSuccessMessage(null)} className="text-xs opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
              <span className="text-sm font-semibold">{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-xs opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {/* ── PENDING ADMIN APPROVAL BANNER ──────────────────────────── */}
        {entitlements?.pendingRequestStatus === 'PENDING' && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-start gap-3 shadow-sm">
            <Clock className="w-5 h-5 shrink-0 mt-0.5 animate-pulse text-amber-500" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-foreground">Subscription Request Pending Admin Approval</span>
                <span className="text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30">
                  PENDING APPROVAL
                </span>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">
                You have requested <strong className="text-foreground">{entitlements.pendingPlanName || 'Coach Pass'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your current plan remains active until the platform administrator approves the request.
              </p>
            </div>
          </div>
        )}

        {/* ── 1. STATUS HERO BANNER ────────────────────────────────────────── */}
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-surface/60 to-surface/80 p-6 sm:p-8 shadow-xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  {isActivePaid ? 'Active Plan' : 'Subscription Required'}
                </span>
                <span className="text-xs font-mono text-text-muted">
                  Coach: {currentOrganization?.name || 'Private Coach'}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                {isActivePaid
                  ? `${entitlements?.activePlanName || 'Coach Plan'} Active`
                  : 'Activate Your Coach Plan'}
              </h2>

              <p className="text-sm text-text-muted leading-relaxed">
                {isActivePaid
                  ? `Your plan is active and renews in ${daysRemaining} days. Full access to all coaching modules is unlocked for your sport.`
                  : 'Subscribe to Starter Plan (₹299/month · up to 50 students & 3 rate cards) or Pro Plan (₹999/month · unlimited students & rate cards) to unlock all modules.'}
              </p>
            </div>

            {/* Subscription Metric */}
            <div className="shrink-0 flex items-center gap-4 bg-surface/80 border border-border/80 backdrop-blur-md p-4 rounded-2xl">
              <div className="relative w-16 h-16 rounded-full flex items-center justify-center border-4 border-amber-500/20">
                <div
                  className="absolute inset-0 rounded-full border-4 border-amber-500 border-t-transparent animate-spin-slow"
                  style={{ transform: `rotate(${Math.min(360, (daysRemaining / 30) * 360)}deg)` }}
                />
                <div className="text-center">
                  <span className="text-lg font-black leading-none">{daysRemaining}</span>
                  <span className="block text-[9px] uppercase font-bold text-text-muted">Days</span>
                </div>
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
                  {isActivePaid ? 'Active Tier' : 'Plan Status'}
                </span>
                <span className="text-sm font-bold text-foreground">
                  {!isActivePaid ? 'No Active Plan' : activePlanCode === 'COACH_PRO' ? 'Pro Plan (₹999/mo)' : 'Starter Plan (₹299/mo)'}
                </span>
                <span className="text-[11px] text-amber-500 font-semibold block">
                  {!isActivePaid ? 'Subscription Required' : isUnlimitedTrainees ? 'Unlimited Students' : `Up to ${maxTrainees} Students`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. CAPACITY & USAGE GAUGES ───────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Active Trainee Capacity */}
          <div className="p-5 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-amber-500" />
                  Active Trainees
                </span>
                <span className="text-xs font-bold font-mono text-amber-600 dark:text-amber-400">
                  {traineeUsagePercent}% Used
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-3xl font-black text-foreground">{currentTrainees}</span>
                <span className="text-sm font-semibold text-text-muted">
                  / {isUnlimitedTrainees ? 'Unlimited' : maxTrainees === 0 ? 'Plan Required' : `${maxTrainees} Max`}
                </span>
              </div>
            </div>
            <div>
              {!isUnlimitedTrainees && maxTrainees > 0 && (
                <div className="w-full h-2 rounded-full bg-surface border border-border overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500 rounded-full"
                    style={{ width: `${traineeUsagePercent}%` }}
                  />
                </div>
              )}
              <span className="text-[11px] text-text-muted mt-2 block">
                {isUnlimitedTrainees
                  ? 'Unlimited student roster unlocked'
                  : maxTrainees === 0
                  ? 'Subscribe to enroll students'
                  : `${Math.max(0, maxTrainees - currentTrainees)} student slots remaining`}
              </span>
            </div>
          </div>

          {/* Coaching Packages / Rate Cards */}
          <div className="p-5 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-cyan-500" />
                  Fee Rate Cards
                </span>
                <span className="text-xs font-bold font-mono text-cyan-600 dark:text-cyan-400">
                  {activePlanCode === 'COACH_PRO' ? 'UNLIMITED' : 'UP TO 3'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-3xl font-black text-foreground">
                  {activePlanCode === 'COACH_PRO' ? 'Unlimited' : '3 Cards'}
                </span>
                <span className="text-sm font-semibold text-text-muted">Active Packages</span>
              </div>
            </div>
            <span className="text-[11px] text-text-muted block">
              1-on-1 private drills, monthly clinics & sparring packages
            </span>
          </div>

          {/* Verification & Marketplace Ranking */}
          <div className="p-5 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Marketplace Status
                </span>
                <span className="text-xs font-bold font-mono text-emerald-500">
                  {activePlanCode === 'COACH_PRO' ? 'VERIFIED' : 'STANDARD'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-2xl font-black text-foreground">
                  {activePlanCode === 'COACH_PRO' ? 'Verified Coach' : 'Public Profile'}
                </span>
              </div>
            </div>
            <span className="text-[11px] text-text-muted block">
              {activePlanCode === 'COACH_PRO'
                ? 'Verified badge + top ranking in Athlon Coach Search'
                : 'Upgrade to Coach Pro to unlock the Verified Coach badge'}
            </span>
          </div>
        </div>

        {/* ── 3. BILLING CYCLE SWITCHER & 2-TIER PLAN CARDS ─────────────────── */}
        <div className="space-y-6 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-black text-foreground">Available Coach Plans</h3>
              <p className="text-xs text-text-muted">Choose the right tier to match your coaching roster size</p>
            </div>

            {/* Billing Cycle Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-border self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setBillingCycle('MONTHLY')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  billingCycle === 'MONTHLY'
                    ? 'bg-foreground text-background shadow-sm'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('YEARLY')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  billingCycle === 'YEARLY'
                    ? 'bg-foreground text-background shadow-sm'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <span>Annual Billing</span>
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                  SAVE ~17%
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* TIER 1: STARTER PLAN */}
            <div className="p-6 sm:p-8 rounded-3xl bg-card border-2 border-border hover:border-amber-500/40 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    SINGLE SPORT • 50 STUDENTS
                  </span>
                  <span className="text-xs font-bold text-text-muted">3 RATE CARDS</span>
                </div>

                <div>
                  <h4 className="text-2xl font-black text-foreground">Starter Plan</h4>
                  <p className="text-xs text-text-muted mt-1">
                    Single sport coach plan with up to 50 students, 3 package rate cards, and full access to all modules.
                  </p>
                </div>

                <div className="flex items-baseline gap-2 pt-2">
                  <span className="text-4xl font-black text-foreground">
                    ₹{billingCycle === 'YEARLY' ? '2,999' : '299'}
                  </span>
                  <span className="text-xs font-semibold text-text-muted">
                    {billingCycle === 'YEARLY' ? '/ year' : '/ month'}
                  </span>
                </div>

                <div className="pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-text-muted block mb-3">
                    Features Included:
                  </span>
                  <ul className="space-y-2.5 text-xs text-foreground/90">
                    {[
                      'Single Sport Coach Workspace',
                      'Maximum 50 Active Students',
                      '3 Package Rate Cards',
                      'Full Access to All Coach Modules',
                      'Coaching Calendar, Attendance & Fee Tracking',
                      'Drill Cards, Reminders & Verified Profile',
                    ].map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => handleSubscribe('COACH_STARTER')}
                  disabled={actionLoading !== null || (activePlanCode === 'COACH_STARTER' && !isExpired)}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
                    activePlanCode === 'COACH_STARTER' && !isExpired
                      ? 'bg-surface border border-border text-text-muted cursor-default'
                      : 'bg-foreground text-background hover:opacity-90 active:scale-[0.98]'
                  }`}
                >
                  {actionLoading === 'COACH_STARTER' ? (
                    <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : activePlanCode === 'COACH_STARTER' && !isExpired ? (
                    'Current Active Plan'
                  ) : (
                    `Select Starter Plan (₹${billingCycle === 'YEARLY' ? '2,999/yr' : '299/mo'})`
                  )}
                </button>
              </div>
            </div>

            {/* TIER 2: PRO PLAN */}
            <div className="p-6 sm:p-8 rounded-3xl bg-card border-2 border-orange-500/50 shadow-xl relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="space-y-4 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950">
                    👑 UNLIMITED STUDENTS
                  </span>
                  <span className="text-xs font-bold text-orange-500 uppercase tracking-wider">
                    Unlimited Rate Cards
                  </span>
                </div>

                <div>
                  <h4 className="text-2xl font-black text-foreground">Pro Plan</h4>
                  <p className="text-xs text-text-muted mt-1">
                    Single sport coach plan with unlimited students, unlimited package rate cards, and full access to all modules.
                  </p>
                </div>

                <div className="flex items-baseline gap-2 pt-2">
                  <span className="text-4xl font-black text-foreground">
                    ₹{billingCycle === 'YEARLY' ? '9,999' : '999'}
                  </span>
                  <span className="text-xs font-semibold text-text-muted">
                    {billingCycle === 'YEARLY' ? '/ year' : '/ month'}
                  </span>
                </div>

                <div className="pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-text-muted block mb-3">
                    Features Included:
                  </span>
                  <ul className="space-y-2.5 text-xs text-foreground/90">
                    {[
                      'Single Sport Coach Workspace',
                      'Unlimited Active Students',
                      'Unlimited Package Rate Cards',
                      'Full Access to All Coach Modules',
                      'Coaching Calendar, Attendance & Fee Tracking',
                      'Drill Cards, Reminders & Verified Profile',
                    ].map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-orange-500 shrink-0" />
                        <span className="font-semibold">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-6 relative z-10">
                <button
                  type="button"
                  onClick={() => handleSubscribe('COACH_PRO')}
                  disabled={actionLoading !== null || (activePlanCode === 'COACH_PRO' && !isExpired)}
                  className={`w-full py-3.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
                    activePlanCode === 'COACH_PRO' && !isExpired
                      ? 'bg-surface border border-border text-text-muted cursor-default'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:brightness-110 active:scale-[0.98] shadow-lg'
                  }`}
                >
                  {actionLoading === 'COACH_PRO' ? (
                    <span className="inline-block w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : activePlanCode === 'COACH_PRO' && !isExpired ? (
                    'Current Active Plan'
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Select Pro Plan (₹{billingCycle === 'YEARLY' ? '9,999/yr' : '999/mo'})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── 4. COACH FAQ SECTION ─────────────────────────────────────────── */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <HelpCircle className="w-5 h-5 text-amber-500" />
            <h3 className="text-lg font-black text-foreground">Frequently Asked Questions</h3>
          </div>

          <div className="space-y-3">
            {[
              {
                q: 'What is the difference between Starter Plan and Pro Plan?',
                a: 'Both plans cover a single sport with full access to every Coach module. Starter Plan (₹299/month) supports up to 50 students and 3 package rate cards, while Pro Plan (₹999/month) unlocks unlimited students and unlimited package rate cards.',
              },
              {
                q: 'How are active student limits counted?',
                a: 'Only currently enrolled, active student clients count toward your quota. Inactive, past, or graduated student profiles do not consume your capacity.',
              },
              {
                q: 'Can parents and trainees book 1-on-1 slots directly?',
                a: 'Yes, coaches can share their personalized Athlon booking link, allowing trainees or parents to select available coaching slots and confirm sessions seamlessly.',
              },
            ].map((faq, idx) => (
              <div
                key={faq.q}
                className="border border-border rounded-xl p-4 bg-surface/40 hover:bg-surface/80 transition-all cursor-pointer"
                onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
              >
                <div className="flex items-center justify-between font-bold text-sm">
                  <span>{faq.q}</span>
                  <span className="text-text-muted">{openFaqIndex === idx ? '−' : '+'}</span>
                </div>
                {openFaqIndex === idx && (
                  <p className="text-xs text-text-muted mt-2 leading-relaxed">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

