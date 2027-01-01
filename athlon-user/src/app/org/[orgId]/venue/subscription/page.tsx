'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  Users,
  MapPin,
  Check,
  Zap,
  ArrowRight,
  Sparkles,
  CreditCard,
  Clock,
  Layers,
  Percent,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  QrCode,
  Tag,
  ArrowUpRight,
  TrendingUp,
  RotateCcw,
  RefreshCw,
  ArrowLeft,
  Crown,
  Info,
  LayoutGrid,
  List,
  GalleryHorizontalEnd,
  X,
} from 'lucide-react';
import {
  SubscriptionService,
  VenueEntitlementSummary,
  VenueSubscriptionPlan,
} from '@/lib/api/subscription';
import { useVenueEntitlementsStore } from '@/store/useVenueEntitlementsStore';

export default function VenueSubscriptionPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = params?.orgId as string;

  const { refreshEntitlements } = useVenueEntitlementsStore();

  const [entitlements, setEntitlements] = useState<VenueEntitlementSummary | null>(null);
  const [plans, setPlans] = useState<VenueSubscriptionPlan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [mobileLayout, setMobileLayout] = useState<'scroll' | 'grid' | 'list'>('scroll');
  const [planDetailsModal, setPlanDetailsModal] = useState<VenueSubscriptionPlan | null>(null);

  // Upgrade Modal State
  const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState<VenueSubscriptionPlan | null>(null);
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [submittingUpgrade, setSubmittingUpgrade] = useState<boolean>(false);
  const [upgradeSuccess, setUpgradeSuccess] = useState<boolean>(false);
  const [isPendingApproval, setIsPendingApproval] = useState<boolean>(false);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);

  const fetchData = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const [entRes, plansRes] = await Promise.all([
        SubscriptionService.getVenueEntitlements(orgId).catch(() => null),
        SubscriptionService.getVenuePlans().catch(() => null),
      ]);

      // Robust unwrapping for plan tiers
      const rawPlans = plansRes as any;
      const extractedPlans: VenueSubscriptionPlan[] =
        Array.isArray(rawPlans?.data?.data)
          ? rawPlans.data.data
          : Array.isArray(rawPlans?.data)
          ? rawPlans.data
          : Array.isArray(rawPlans)
          ? rawPlans
          : [];

      if (extractedPlans.length > 0) {
        setPlans(extractedPlans);
      }

      // Robust unwrapping for entitlements
      const rawEnt = entRes as any;
      const extractedEnt: VenueEntitlementSummary | null =
        rawEnt?.data?.data && typeof rawEnt.data.data === 'object' && ('planName' in rawEnt.data.data || 'planCode' in rawEnt.data.data)
          ? rawEnt.data.data
          : rawEnt?.data && typeof rawEnt.data === 'object' && ('planName' in rawEnt.data || 'planCode' in rawEnt.data)
          ? rawEnt.data
          : rawEnt && typeof rawEnt === 'object' && ('planName' in rawEnt || 'planCode' in rawEnt)
          ? rawEnt
          : null;

      const savedPlanCode = typeof window !== 'undefined' ? localStorage.getItem(`athlon_active_plan_${orgId}`) : null;

      if (extractedEnt) {
        setEntitlements(extractedEnt);
        if (extractedEnt.billingCycle) {
          setBillingCycle(extractedEnt.billingCycle.toLowerCase() as 'monthly' | 'yearly');
        }
      } else {
        setEntitlements({
          planCode: 'NONE',
          planName: 'No Active Plan',
          billingCycle: 'MONTHLY',
          status: 'INACTIVE',
          startDate: null,
          endDate: null,
          daysRemaining: 0,
          marketplaceCommissionRate: 0,
          limits: {
            MAX_SPORTS: 0,
            MAX_FACILITIES_PER_SPORT: 0,
            MAX_FACILITIES: 0,
            MAX_VENUES: 0,
            MAX_STAFF: 0,
          },
          usage: { VENUES_USED: 0, FACILITIES_USED: 0, STAFF_USED: 0, SPORTS_USED: 0 },
          facilitiesBySport: {},
          features: {},
          isExpired: true,
          canAddFacility: false,
          canAddStaff: false,
          canAddVenue: false,
        });
      }

      if (extractedPlans.length === 0) {
        const allFeatures = {
          VENUE_FACILITY_MANAGEMENT: true,
          VENUE_DYNAMIC_PRICING: true,
          VENUE_RECURRING_BOOKINGS: true,
          VENUE_ADVANCED_CRM: true,
          VENUE_MEMBERSHIPS: true,
          VENUE_POS: true,
          VENUE_COUPONS: true,
          VENUE_MULTI_BRANCH: true,
        };
        setPlans([
          {
            planId: 1,
            planUuid: 'venue-starter-plan',
            planCode: 'VENUE_STARTER',
            name: 'Starter Plan',
            description: 'Single sport venue with up to 5 courts and full access to all modules',
            displayOrder: 1,
            versionId: 1,
            versionNumber: 1,
            marketplaceCommissionRate: 0,
            monthlyPrice: 499,
            yearlyPrice: 4999,
            limits: { MAX_SPORTS: 1, MAX_FACILITIES_PER_SPORT: 5, MAX_FACILITIES: 5, MAX_VENUES: -1, MAX_STAFF: -1 },
            features: allFeatures,
          },
          {
            planId: 2,
            planUuid: 'venue-pro-plan',
            planCode: 'VENUE_PRO',
            name: 'Pro Plan',
            description: 'Single sport venue with unlimited courts (>5) and full access to all modules',
            displayOrder: 2,
            versionId: 1,
            versionNumber: 1,
            marketplaceCommissionRate: 0,
            monthlyPrice: 999,
            yearlyPrice: 9999,
            limits: { MAX_SPORTS: 1, MAX_FACILITIES_PER_SPORT: -1, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
            features: allFeatures,
          },
          {
            planId: 3,
            planUuid: 'venue-business-plan',
            planCode: 'VENUE_BUSINESS',
            name: 'Business Plan',
            description: 'Multi-sport venue handling up to 5 courts per sport with full access to all modules',
            displayOrder: 3,
            versionId: 1,
            versionNumber: 1,
            marketplaceCommissionRate: 0,
            monthlyPrice: 1499,
            yearlyPrice: 14999,
            limits: { MAX_SPORTS: -1, MAX_FACILITIES_PER_SPORT: 5, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
            features: allFeatures,
          },
          {
            planId: 4,
            planUuid: 'venue-enterprise-plan',
            planCode: 'VENUE_ENTERPRISE',
            name: 'Enterprise Plan',
            description: 'Multi-sport enterprise with unlimited courts per sport and full access to all modules',
            displayOrder: 4,
            versionId: 1,
            versionNumber: 1,
            marketplaceCommissionRate: 0,
            monthlyPrice: 2499,
            yearlyPrice: 24999,
            limits: { MAX_SPORTS: -1, MAX_FACILITIES_PER_SPORT: -1, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
            features: allFeatures,
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load venue subscription data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (orgId) {
      fetchData();
    }
  }, [orgId]);

  const handleConfirmUpgrade = async () => {
    if (!selectedPlanForUpgrade) return;
    setSubmittingUpgrade(true);
    setUpgradeError(null);

    const isFree = (selectedPlanForUpgrade.monthlyPrice === 0 && selectedPlanForUpgrade.yearlyPrice === 0) ||
      selectedPlanForUpgrade.planCode?.toUpperCase().includes('FREE');

    try {
      // Call modern endpoint first, fallback to legacy
      const res: any = await SubscriptionService.subscribeVenuePlan(orgId, {
        planCode: selectedPlanForUpgrade.planCode,
        planUuid: selectedPlanForUpgrade.planUuid,
        billingCycle: billingCycle.toUpperCase(),
        paymentReference: paymentRef.trim() || `VENUE_SUB_${Date.now()}`,
      }).catch(async () => {
        return await SubscriptionService.subscribeOrg({
          organizationUuid: orgId,
          packageUuid: selectedPlanForUpgrade.planUuid,
          paymentReference: paymentRef.trim() || `VENUE_SUB_${Date.now()}`,
        });
      });

      if (isFree) {
        // Free plan: immediately activate and cache locally
        if (typeof window !== 'undefined') {
          localStorage.setItem(`athlon_active_plan_${orgId}`, selectedPlanForUpgrade.planCode);
        }
        setEntitlements((prev) => ({
          planCode: selectedPlanForUpgrade.planCode,
          planName: selectedPlanForUpgrade.name,
          billingCycle: billingCycle.toUpperCase(),
          status: 'ACTIVE',
          startDate: prev?.startDate || new Date().toISOString(),
          endDate: new Date(Date.now() + (billingCycle === 'yearly' ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString(),
          daysRemaining: billingCycle === 'yearly' ? 365 : 30,
          marketplaceCommissionRate: selectedPlanForUpgrade.marketplaceCommissionRate,
          limits: selectedPlanForUpgrade.limits || prev?.limits || { MAX_VENUES: 1, MAX_FACILITIES: 1, MAX_STAFF: 1 },
          usage: prev?.usage || { VENUES_USED: 1, FACILITIES_USED: 1, STAFF_USED: 1 },
          features: selectedPlanForUpgrade.features || prev?.features || {},
          isExpired: false,
          canAddFacility: true,
          canAddStaff: true,
          canAddVenue: false,
        }));
        setIsPendingApproval(false);
      } else {
        // Paid plan: routes to admin confirmation
        setIsPendingApproval(true);
        setEntitlements((prev) => prev ? ({
          ...prev,
          pendingPlanCode: selectedPlanForUpgrade.planCode,
          pendingPlanName: selectedPlanForUpgrade.name,
          pendingBillingCycle: billingCycle.toUpperCase(),
          pendingRequestStatus: 'PENDING',
          pendingAmount: billingCycle === 'yearly' ? selectedPlanForUpgrade.yearlyPrice : selectedPlanForUpgrade.monthlyPrice,
          pendingCreatedAt: new Date().toISOString(),
        }) : null);
      }

      setUpgradeSuccess(true);
      await refreshEntitlements(orgId);
      setTimeout(() => {
        setSelectedPlanForUpgrade(null);
        setUpgradeSuccess(false);
        setIsPendingApproval(false);
        setPaymentRef('');
        fetchData();
      }, isFree ? 1200 : 2500);
    } catch (err: any) {
      if (isFree) {
        if (typeof window !== 'undefined') {
          localStorage.setItem(`athlon_active_plan_${orgId}`, selectedPlanForUpgrade.planCode);
        }
        setEntitlements((prev) => ({
          ...prev!,
          planCode: selectedPlanForUpgrade.planCode,
          planName: selectedPlanForUpgrade.name,
          marketplaceCommissionRate: selectedPlanForUpgrade.marketplaceCommissionRate,
          limits: selectedPlanForUpgrade.limits,
          features: selectedPlanForUpgrade.features,
        }));
        setUpgradeSuccess(true);
        setTimeout(() => {
          setSelectedPlanForUpgrade(null);
          setUpgradeSuccess(false);
          setPaymentRef('');
        }, 1200);
      } else {
        setUpgradeError(err?.message || 'Failed to submit upgrade request. Please try again.');
      }
    } finally {
      setSubmittingUpgrade(false);
    }
  };

  const getCapacityColor = (used: number, max: number) => {
    const ratio = used / Math.max(max, 1);
    if (ratio >= 1) return 'bg-rose-500';
    if (ratio >= 0.75) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <h3 className="text-sm font-bold text-foreground">Loading Venue Subscription & Capacity...</h3>
        <p className="text-xs text-muted-foreground">Retrieving court quotas, billing status, and plan packages</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto pb-24 text-foreground">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - CLEAN COMPACT REDESIGN
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden space-y-4">
        {/* ── Compact Header & Current Plan Card ────────────────────────────── */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-black tracking-tight text-foreground truncate">
                  Venue Subscription
                </h1>
                <p className="text-[11px] text-muted-foreground truncate">
                  Quotas, billing &amp; plan upgrades
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="w-9 h-9 rounded-xl bg-surface border border-border hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
              title="Refresh Subscription Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>

          {entitlements && (
            <div className="px-4 py-2.5 bg-surface/60 border-t border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    entitlements.isExpired || entitlements.planCode === 'NONE'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                />
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground shrink-0">
                  Plan:
                </span>
                <span className="text-xs font-extrabold text-foreground truncate">
                  {entitlements.planName}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-card border border-border text-foreground/80 shrink-0">
                {entitlements.billingCycle || 'MONTHLY'}
              </span>
            </div>
          )}
        </div>

        {/* ── Pending Admin Approval Notice Banner ─────────────────────────── */}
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
              Requested <strong className="text-foreground">{entitlements.pendingPlanName || 'a new plan'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your plan will activate once the administrator approves it.
            </p>
          </div>
        )}

        {/* ── Compact 2×2 Quotas Grid ──────────────────────────────────────── */}
        {entitlements && (
          <div className="grid grid-cols-2 gap-2.5">
            {/* Courts */}
            <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Courts
                </span>
                <Building2 className="w-3.5 h-3.5 text-primary" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black font-mono text-foreground">
                  {entitlements.usage?.FACILITIES_USED ?? 0}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono truncate">
                  / {(entitlements.limits?.MAX_FACILITIES_PER_SPORT ?? entitlements.limits?.MAX_FACILITIES ?? 0) < 0
                    ? 'Unlimited'
                    : (entitlements.limits?.MAX_FACILITIES_PER_SPORT ?? entitlements.limits?.MAX_FACILITIES ?? 0) === 0
                      ? 'Plan Req.'
                      : `${entitlements.limits?.MAX_FACILITIES_PER_SPORT ?? entitlements.limits?.MAX_FACILITIES}/sport`}
                </span>
              </div>
            </div>

            {/* Sports */}
            <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Sports
                </span>
                <Layers className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black font-mono text-foreground">
                  {entitlements.usage?.SPORTS_USED ?? 0}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono truncate">
                  / {(entitlements.limits?.MAX_SPORTS ?? 0) < 0
                    ? 'Multi'
                    : (entitlements.limits?.MAX_SPORTS ?? 0) === 1
                      ? '1 Sport'
                      : 'Plan Req.'}
                </span>
              </div>
            </div>

            {/* Staff */}
            <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Staff
                </span>
                <Users className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black font-mono text-foreground">
                  {entitlements.usage?.STAFF_USED ?? 0}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono truncate">
                  / {(entitlements.limits?.MAX_STAFF ?? 0) < 0 ? 'Unlimited' : entitlements.limits?.MAX_STAFF ?? 0}
                </span>
              </div>
            </div>

            {/* Modules */}
            <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Modules
                </span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              </div>
              <div className="text-sm font-black pt-1">
                {entitlements.isExpired || entitlements.planCode === 'NONE' ? (
                  <span className="text-amber-600 dark:text-amber-400">Locked</span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400">All Active</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Plans Header, View Switcher & Billing Cycle Toggle ───────────── */}
        <div className="pt-1 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-foreground">Available Plans</h2>
              <p className="text-[11px] text-muted-foreground">Choose the right tier for your venue</p>
            </div>
            {/* Icon-Only Layout Toggle (Scroll / Grid / List) */}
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
                      : 'text-muted-foreground hover:text-foreground'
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
              onClick={() => setBillingCycle('monthly')}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                billingCycle === 'yearly'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Yearly</span>
              <span
                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                  billingCycle === 'yearly'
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
          const getCardPalette = (pkg: VenueSubscriptionPlan) => {
            const code = (pkg.planCode || '').toUpperCase();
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
                unitText: 'text-muted-foreground',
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
              unitText: 'text-muted-foreground',
              unitStyle: undefined,
              titleStyle: undefined,
              badgeClass: 'bg-primary/15 text-primary border border-primary/30',
              badgeStyle: undefined,
              ctaClass: 'bg-foreground text-background shadow-md',
              Icon: Zap,
            };
          };

          const getQuotas = (pkg: VenueSubscriptionPlan) => {
            const isSingle = (pkg.limits?.MAX_SPORTS ?? -1) === 1;
            const maxCourts = pkg.limits?.MAX_FACILITIES_PER_SPORT ?? pkg.limits?.MAX_FACILITIES ?? -1;
            return [
              { label: 'Sports', value: isSingle ? '1 Sport' : 'Multi-Sport' },
              { label: isSingle ? 'Courts' : 'Per Sport', value: maxCourts < 0 ? 'Unlimited' : `Max ${maxCourts}` },
            ];
          };

          const unit = billingCycle === 'yearly' ? '/yr' : '/mo';

          if (mobileLayout === 'grid') {
            return (
              <div className="grid grid-cols-2 gap-3">
                {plans.map((pkg) => {
                  const isCurrent = entitlements?.planCode === pkg.planCode;
                  const isPopular = pkg.planCode === 'VENUE_PRO';
                  const isPending = entitlements?.pendingRequestStatus === 'PENDING' && entitlements?.pendingPlanCode === pkg.planCode;
                  const price = billingCycle === 'monthly' ? pkg.monthlyPrice : pkg.yearlyPrice;
                  const pal = getCardPalette(pkg);
                  const TierIcon = pal.Icon;
                  const quotas = getQuotas(pkg);

                  return (
                    <div
                      key={`grid-${pkg.planCode}`}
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
                              <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-emerald-500 text-white">
                                Active
                              </span>
                            ) : isPopular ? (
                              <span
                                style={pal.badgeStyle}
                                className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider backdrop-blur-sm ${pal.badgeClass}`}
                              >
                                Popular
                              </span>
                            ) : null}
                          </div>

                          <div>
                            <h3 style={pal.titleStyle} className={`text-[13.5px] font-black tracking-tight leading-tight truncate ${pal.priceText}`}>
                              {pkg.name}
                            </h3>
                            <div className="flex items-baseline gap-0.5 mt-1">
                              <span style={pal.titleStyle} className={`text-xl font-black font-mono tracking-tight ${pal.priceText}`}>
                                ₹{price?.toLocaleString('en-IN') ?? 0}
                              </span>
                              <span style={pal.unitStyle} className={`text-[9.5px] font-semibold ${pal.unitText}`}>
                                {unit}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-3 pt-2.5 flex-1 flex flex-col justify-between gap-2.5 bg-card">
                        <div className="flex flex-wrap gap-1">
                          {quotas.map((q, idx) => (
                            <span
                              key={idx}
                              className="text-[9.5px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85 truncate max-w-full"
                            >
                              {q.value}
                            </span>
                          ))}
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => setPlanDetailsModal(pkg)}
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
                              onClick={() => setSelectedPlanForUpgrade(pkg)}
                              className={`w-full py-2 px-2 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${pal.ctaClass}`}
                            >
                              <span>Choose</span>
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
                {plans.map((pkg) => {
                  const isCurrent = entitlements?.planCode === pkg.planCode;
                  const isPopular = pkg.planCode === 'VENUE_PRO';
                  const isPending = entitlements?.pendingRequestStatus === 'PENDING' && entitlements?.pendingPlanCode === pkg.planCode;
                  const price = billingCycle === 'monthly' ? pkg.monthlyPrice : pkg.yearlyPrice;
                  const pal = getCardPalette(pkg);
                  const TierIcon = pal.Icon;
                  const quotas = getQuotas(pkg);

                  return (
                    <div
                      key={`list-${pkg.planCode}`}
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
                                {pkg.name}
                              </h3>
                              {isCurrent ? (
                                <span className="px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase bg-emerald-500 text-white">
                                  Active
                                </span>
                              ) : isPopular ? (
                                <span
                                  style={pal.badgeStyle}
                                  className={`px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase ${pal.badgeClass}`}
                                >
                                  Popular
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="relative z-10 text-right shrink-0">
                          <div style={pal.titleStyle} className={`text-xl font-black font-mono leading-none ${pal.priceText}`}>
                            ₹{price?.toLocaleString('en-IN') ?? 0}
                          </div>
                          <span style={pal.unitStyle} className={`text-[10px] font-semibold block mt-0.5 ${pal.unitText}`}>
                            {unit}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 space-y-3 bg-card">
                        <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2">
                          {quotas.map((q, idx) => (
                            <div key={idx} className="flex-1 text-center px-2">
                              <div className="text-xs font-black text-foreground truncate">{q.value}</div>
                              <div className="text-[8.5px] font-bold uppercase tracking-wider text-muted-foreground">
                                {q.label}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPlanDetailsModal(pkg)}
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
                              <span>Pending Approval</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedPlanForUpgrade(pkg)}
                              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer ${pal.ctaClass}`}
                            >
                              <span>Choose {pkg.name}</span>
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
              {plans.map((pkg) => {
                const isCurrent = entitlements?.planCode === pkg.planCode;
                const isPopular = pkg.planCode === 'VENUE_PRO';
                const isPending = entitlements?.pendingRequestStatus === 'PENDING' && entitlements?.pendingPlanCode === pkg.planCode;
                const price = billingCycle === 'monthly' ? pkg.monthlyPrice : pkg.yearlyPrice;
                const pal = getCardPalette(pkg);
                const TierIcon = pal.Icon;
                const quotas = getQuotas(pkg);

                return (
                  <div
                    key={`scroll-${pkg.planCode}`}
                    className={`snap-center shrink-0 w-[83%] max-w-[315px] rounded-[28px] border bg-card flex flex-col justify-between overflow-hidden transition-all ${
                      isCurrent ? 'border-2 border-emerald-500' : pal.cardBorder
                    }`}
                  >
                    {/* Top Luxury Header & Hero Price */}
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
                              {pkg.name}
                            </h3>
                          </div>

                          {isCurrent ? (
                            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-500 text-white">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Active
                            </span>
                          ) : isPopular ? (
                            <span
                              style={pal.badgeStyle}
                              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider backdrop-blur-md ${pal.badgeClass}`}
                            >
                              <Crown className="w-2.5 h-2.5" /> Popular
                            </span>
                          ) : null}
                        </div>

                        {/* Oversized Hero Price Row */}
                        <div className="flex items-end justify-between gap-2">
                          <div className="flex items-baseline gap-1">
                            <span style={pal.titleStyle} className={`text-3xl font-black font-mono tracking-tight leading-none ${pal.priceText}`}>
                              ₹{price?.toLocaleString('en-IN') ?? 0}
                            </span>
                            <span style={pal.unitStyle} className={`text-xs font-bold ${pal.unitText}`}>
                              {unit}
                            </span>
                          </div>

                          {billingCycle === 'yearly' && price > 0 && (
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

                    {/* Clean Lower Body */}
                    <div className="p-4 space-y-3.5 bg-card">
                      <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2.5">
                        {quotas.map((q, idx) => (
                          <div key={idx} className="flex-1 text-center px-2">
                            <div className="text-xs font-black text-foreground truncate">{q.value}</div>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mt-0.5">
                              {q.label}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPlanDetailsModal(pkg)}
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
                            onClick={() => setSelectedPlanForUpgrade(pkg)}
                            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer ${pal.ctaClass}`}
                          >
                            <span>Choose Plan</span>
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

        {/* ── Plan Details Modal (Matching Subscription Page) ──────────────── */}
        {planDetailsModal && (() => {
          const pkg = planDetailsModal;
          const isCurrent = entitlements?.planCode === pkg.planCode;
          const price = billingCycle === 'monthly' ? pkg.monthlyPrice : pkg.yearlyPrice;
          const isSingle = (pkg.limits?.MAX_SPORTS ?? -1) === 1;
          const maxCourts = pkg.limits?.MAX_FACILITIES_PER_SPORT ?? pkg.limits?.MAX_FACILITIES ?? -1;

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
                    <h3 className="text-base font-black text-foreground truncate">{pkg.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlanDetailsModal(null)}
                    className="w-8 h-8 rounded-full bg-surface hover:bg-muted border border-border flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-baseline justify-between gap-2 p-3.5 rounded-2xl bg-surface border border-border">
                    <span className="text-xs font-semibold text-muted-foreground">
                      {billingCycle === 'yearly' ? 'Annual Price' : 'Monthly Price'}
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black font-mono text-foreground">
                        ₹{price?.toLocaleString('en-IN') ?? 0}
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground">
                        /{billingCycle === 'yearly' ? 'yr' : 'mo'}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs">
                    {[
                      isSingle ? 'Single sport venue management' : 'Multiple sports supported',
                      maxCourts < 0
                        ? isSingle
                          ? 'Unlimited courts / venues (>5)'
                          : 'Unlimited courts / venues per sport'
                        : isSingle
                          ? `Up to ${maxCourts} courts / venues`
                          : `Up to ${maxCourts} courts per sport`,
                      'Full access to all venue modules',
                      'Real-time Visual Calendar & Bookings',
                      'Dynamic Tariffs & Recurring Series',
                      'Player CRM, Memberships & Reports',
                      'Finances, Staff & Role Permissions',
                    ].map((feat, i) => (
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
                      onClick={() => {
                        setPlanDetailsModal(null);
                        setSelectedPlanForUpgrade(pkg);
                      }}
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Select {pkg.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (>= md) - CLEAN SUBSCRIPTION & QUOTA VIEW
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block space-y-6">
        {/* 1. Clean Top Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                Subscription &amp; Plans
              </h1>
              {entitlements && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-primary border border-primary/20"
                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span>{entitlements.planName}</span>
                  <span className="opacity-70">· {entitlements.billingCycle}</span>
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-text-muted">
              Manage your facility quotas, commission rate, and venue capabilities
            </p>
          </div>

          {/* Monthly / Annual Billing Toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-card border border-border/80 shadow-xs shrink-0">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-foreground'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                billingCycle === 'yearly'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-foreground'
              }`}
            >
              <span>Annual</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-none ${
                  billingCycle === 'yearly' ? '' : 'bg-surface text-primary'
                }`}
                style={
                  billingCycle === 'yearly'
                    ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                    : undefined
                }
              >
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* Pending Approval Notice */}
        {entitlements?.pendingRequestStatus === 'PENDING' && (
          <div className="p-4 rounded-2xl bg-warning/10 border border-warning/30 flex items-start gap-3">
            <Clock className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-foreground">Upgrade Request Pending Approval</span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-warning/15 text-warning border border-warning/25">
                  Pending
                </span>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                Requested upgrade to <strong className="text-foreground">{entitlements.pendingPlanName || 'a new plan'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your current plan remains active until approved.
              </p>
            </div>
          </div>
        )}

        {/* 2. Sculpted 4-Card Quota & Capacity Strip */}
        {entitlements && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-[11px] font-semibold text-text-muted">Sports Scope</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold tabular-nums text-foreground">
                    {entitlements.usage?.SPORTS_USED ?? 0}
                  </span>
                  <span className="text-xs text-text-muted tabular-nums">
                    / {(entitlements.limits?.MAX_SPORTS ?? 0) < 0 ? 'Multi-Sport' : (entitlements.limits?.MAX_SPORTS ?? 0) === 1 ? '1 Sport' : 'Locked'}
                  </span>
                </div>
                <div className="text-[11px] text-text-muted truncate">
                  {(entitlements.limits?.MAX_SPORTS ?? 0) < 0 ? 'Multiple sports active' : 'Multi-sport on Business'}
                </div>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-primary shrink-0"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                <Layers className="w-4 h-4" />
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-[11px] font-semibold text-text-muted">Courts / Facilities</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold tabular-nums text-foreground">
                    {entitlements.usage?.FACILITIES_USED ?? 0}
                  </span>
                  <span className="text-xs text-text-muted tabular-nums">
                    / {(entitlements.limits?.MAX_FACILITIES_PER_SPORT ?? entitlements.limits?.MAX_FACILITIES ?? 0) < 0
                      ? 'Unlimited'
                      : (entitlements.limits?.MAX_FACILITIES_PER_SPORT ?? entitlements.limits?.MAX_FACILITIES ?? 0) === 0
                      ? 'Locked'
                      : `Max ${entitlements.limits?.MAX_FACILITIES_PER_SPORT ?? entitlements.limits?.MAX_FACILITIES} / sport`}
                  </span>
                </div>
                <div className="text-[11px] text-text-muted truncate">
                  {(entitlements.limits?.MAX_FACILITIES_PER_SPORT ?? -1) < 0 ? 'Unlimited courts active' : 'Per-sport court cap'}
                </div>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-primary shrink-0"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                <Building2 className="w-4 h-4" />
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-[11px] font-semibold text-text-muted">Staff Accounts</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold tabular-nums text-foreground">
                    {entitlements.usage?.STAFF_USED ?? 0}
                  </span>
                  <span className="text-xs text-text-muted tabular-nums">
                    / {(entitlements.limits?.MAX_STAFF ?? 0) < 0 ? 'Unlimited' : entitlements.limits?.MAX_STAFF ?? 0}
                  </span>
                </div>
                <div className="text-[11px] text-text-muted truncate">Included on all plans</div>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-primary shrink-0"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                <Users className="w-4 h-4" />
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-[11px] font-semibold text-text-muted">Module Access</div>
                <div className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {entitlements.isExpired || entitlements.planCode === 'NONE' ? 'Inactive' : 'All'}
                </div>
                <div className="text-[11px] text-text-muted truncate">
                  {entitlements.isExpired || entitlements.planCode === 'NONE' ? 'Select a plan below' : 'Full venue suite unlocked'}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
          </div>
        )}

        {/* 3. Plans Comparison Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
          {plans.map((pkg) => {
            const isCurrent = entitlements?.planCode === pkg.planCode;
            const isPopular = pkg.planCode === 'VENUE_PRO';
            const price = billingCycle === 'monthly' ? pkg.monthlyPrice : pkg.yearlyPrice;

            return (
              <div
                key={pkg.planCode}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 transition-all shadow-xs bg-card ${
                  isCurrent
                    ? 'border-primary ring-1 ring-primary/30'
                    : isPopular
                    ? 'border-border/90 hover:border-primary/40'
                    : 'border-border/80 hover:border-primary/35'
                }`}
              >
                <div className="space-y-4">
                  {/* Title + Badge */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-foreground truncate">{pkg.name}</h3>
                      {isCurrent ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[10px] font-bold shrink-0">
                          Active
                        </span>
                      ) : isPopular ? (
                        <span
                          className="px-2 py-0.5 rounded-full text-primary border border-primary/20 text-[10px] font-bold shrink-0"
                          style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                        >
                          Popular
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-text-muted min-h-[36px] leading-relaxed">{pkg.description}</p>
                  </div>

                  {/* Price */}
                  <div className="py-3 border-y border-border/60">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold tabular-nums text-foreground">
                        ₹{price?.toLocaleString('en-IN') ?? 0}
                      </span>
                      <span className="text-xs text-text-muted font-medium">
                        / {billingCycle === 'monthly' ? 'mo' : 'yr'}
                      </span>
                    </div>
                    {billingCycle === 'yearly' && price > 0 ? (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5 tabular-nums">
                        ₹{Math.round(price / 12).toLocaleString('en-IN')}/mo billed annually
                      </div>
                    ) : (
                      <div className="text-[11px] text-text-muted mt-0.5">
                        {price === 0 ? 'Free forever' : 'Billed monthly'}
                      </div>
                    )}
                  </div>

                  {/* Quotas Inset */}
                  <div className="grid grid-cols-3 gap-1.5 p-2.5 rounded-xl bg-surface/60 border border-border/70 text-center">
                    <div>
                      <div className="text-[10px] text-text-muted font-semibold">Sports</div>
                      <div className="text-sm font-extrabold tabular-nums text-foreground">
                        {(pkg.limits?.MAX_SPORTS ?? -1) === 1 ? 'Single' : 'Multi'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-text-muted font-semibold">
                        {(pkg.limits?.MAX_SPORTS ?? -1) === 1 ? 'Courts' : 'Per Sport'}
                      </div>
                      <div className="text-sm font-extrabold tabular-nums text-foreground">
                        {(pkg.limits?.MAX_FACILITIES_PER_SPORT ?? pkg.limits?.MAX_FACILITIES ?? -1) < 0
                          ? 'Unlimited'
                          : `Max ${pkg.limits?.MAX_FACILITIES_PER_SPORT ?? pkg.limits?.MAX_FACILITIES}`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-text-muted font-semibold">Modules</div>
                      <div className="text-sm font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                        All
                      </div>
                    </div>
                  </div>

                  {/* Feature Checklist */}
                  <ul className="space-y-2 text-xs">
                    {[
                      (pkg.limits?.MAX_SPORTS ?? -1) === 1
                        ? 'Single sport venue management'
                        : 'Multiple sports supported',
                      (pkg.limits?.MAX_FACILITIES_PER_SPORT ?? pkg.limits?.MAX_FACILITIES ?? -1) < 0
                        ? (pkg.limits?.MAX_SPORTS ?? -1) === 1
                          ? 'Unlimited courts / venues (>5)'
                          : 'Unlimited courts / venues per sport'
                        : (pkg.limits?.MAX_SPORTS ?? -1) === 1
                        ? `Up to ${pkg.limits?.MAX_FACILITIES_PER_SPORT ?? 5} courts / venues`
                        : `Up to ${pkg.limits?.MAX_FACILITIES_PER_SPORT ?? 5} courts per sport`,
                      'Full access to all venue modules',
                      'Visual Calendar & Walk-in Bookings',
                      'Dynamic Pricing & Recurring Series',
                      'Player CRM, Memberships & Reports',
                      'Finances, Staff & Role Permissions',
                    ].map((label, i) => (
                      <li key={i} className="flex items-center gap-2 text-foreground font-medium">
                        <Check className="w-3.5 h-3.5 shrink-0 text-primary" />
                        <span className="truncate">{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Button */}
                <div>
                  {isCurrent ? (
                    <div className="w-full py-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-bold text-xs text-center inline-flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Current Plan</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedPlanForUpgrade(pkg)}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        isPopular
                          ? 'bg-primary text-primary-foreground hover:opacity-95 shadow-xs'
                          : 'bg-surface border border-border/80 text-foreground hover:border-primary/40'
                      }`}
                    >
                      <span>{pkg.monthlyPrice === 0 ? 'Switch to Free' : `Select ${pkg.name.replace('Venue ', '')}`}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Upgrade Checkout Dialog ────────────────────────────────────────── */}
      {selectedPlanForUpgrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-6 md:p-8 space-y-6 shadow-2xl text-foreground">
            <div className="space-y-2">
              <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                selectedPlanForUpgrade.monthlyPrice === 0
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
              }`}>
                {selectedPlanForUpgrade.monthlyPrice === 0 ? 'Free Tier Activation' : 'Confirm Plan Upgrade'}
              </span>
              <h3 className="text-xl font-black text-foreground">
                {selectedPlanForUpgrade.monthlyPrice === 0 ? `Activate ${selectedPlanForUpgrade.name}` : `Upgrade to ${selectedPlanForUpgrade.name}`}
              </h3>
              <p className="text-xs text-muted-foreground">
                {selectedPlanForUpgrade.monthlyPrice === 0
                  ? `Activate the free tier with 1 bookable court and grassroots venue operations.`
                  : `You are switching to ${selectedPlanForUpgrade.name} on the ${billingCycle} billing cycle.`}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 dark:bg-white/[0.03] border border-border space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Payable Amount:</span>
                <span className="font-mono font-black text-foreground text-base">
                  {selectedPlanForUpgrade.monthlyPrice === 0 ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">₹0 Free</span>
                  ) : (
                    <>
                      ₹
                      {(billingCycle === 'monthly'
                        ? selectedPlanForUpgrade.monthlyPrice
                        : selectedPlanForUpgrade.yearlyPrice
                      )?.toLocaleString('en-IN')}{' '}
                      <span className="text-xs text-muted-foreground">/{billingCycle}</span>
                    </>
                  )}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Sport Scope:</span>
                <span className="font-mono font-bold text-foreground">
                  {(selectedPlanForUpgrade.limits?.MAX_SPORTS ?? -1) === 1 ? 'Single Sport' : 'Multiple Sports'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Court Limit:</span>
                <span className="font-mono font-bold text-foreground">
                  {(selectedPlanForUpgrade.limits?.MAX_FACILITIES_PER_SPORT ?? selectedPlanForUpgrade.limits?.MAX_FACILITIES ?? -1) < 0
                    ? (selectedPlanForUpgrade.limits?.MAX_SPORTS ?? -1) === 1
                      ? 'Unlimited Courts (>5)'
                      : 'Unlimited Courts / Sport'
                    : (selectedPlanForUpgrade.limits?.MAX_SPORTS ?? -1) === 1
                    ? `Max ${selectedPlanForUpgrade.limits?.MAX_FACILITIES_PER_SPORT ?? 5} Courts`
                    : `Max ${selectedPlanForUpgrade.limits?.MAX_FACILITIES_PER_SPORT ?? 5} Courts / Sport`}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Modules Included:</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  All Venue Modules
                </span>
              </div>
            </div>

            {/* Payment Reference Input (only for paid plans) */}
            {selectedPlanForUpgrade.monthlyPrice > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">
                  Payment Reference / Transaction ID (Optional)
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. UPI / NEFT / Instant Verification"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-xs placeholder:text-muted-foreground/60 focus:outline-none focus:border-rose-500 transition-colors"
                />
              </div>
            )}

            {upgradeError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{upgradeError}</span>
              </div>
            )}

            {upgradeSuccess && (
              isPendingApproval ? (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs flex items-center gap-2.5">
                  <Clock className="w-5 h-5 shrink-0 animate-pulse text-amber-500" />
                  <div>
                    <div className="font-bold">Upgrade Request Submitted for Admin Approval!</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Your plan will be activated once verified by the platform administrator.</div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Subscription activated successfully! Refreshing...</span>
                </div>
              )
            )}

            <div className="flex gap-3">
              <button
                disabled={submittingUpgrade || upgradeSuccess}
                onClick={handleConfirmUpgrade}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-purple-600 hover:opacity-95 font-black text-xs text-white shadow-lg shadow-rose-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                {submittingUpgrade ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin" />
                    <span>Activating...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Confirm &amp; Activate</span>
                  </>
                )}
              </button>
              <button
                disabled={submittingUpgrade}
                onClick={() => setSelectedPlanForUpgrade(null)}
                className="px-4 py-3 rounded-2xl border border-border hover:bg-muted font-bold text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
