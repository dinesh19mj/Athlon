'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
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
  RefreshCw,
  Info,
  ArrowRight,
  X,
} from 'lucide-react';
import Link from 'next/link';
import {
  ClubSubscriptionService,
  ClubEntitlements,
  ClubSubscriptionPlan
} from '@/lib/api/clubSubscription';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

export default function ClubSubscriptionHubPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';

  const { organizations, getActiveOrganization } = useWorkspaceStore();
  const currentOrganization = organizations.find((o) => o.id === orgId) || getActiveOrganization();

  const [entitlements, setEntitlements] = useState<ClubEntitlements | null>(null);
  const [plans, setPlans] = useState<ClubSubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [showPlanDetailsModal, setShowPlanDetailsModal] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [entData, plansData] = await Promise.all([
        ClubSubscriptionService.getEntitlements(orgId),
        ClubSubscriptionService.getPlans(),
      ]);
      setEntitlements(entData);
      setPlans(plansData);
      if (entData?.billingCycle) {
        setBillingCycle((entData.billingCycle.toUpperCase() as 'MONTHLY' | 'YEARLY') || 'MONTHLY');
      }
    } catch (err: any) {
      console.warn('Failed to load club entitlements, falling back:', err);
      // Fallback when entitlements API is unavailable: No Active Plan (no free trial)
      setEntitlements({
        organizationId: 0,
        organizationUuid: orgId,
        organizationName: currentOrganization?.name || 'Club Organization',
        activePlanCode: 'NONE',
        activePlanName: 'No Active Plan',
        subscriptionStatus: 'INACTIVE',
        billingCycle: 'MONTHLY',
        startDate: null,
        endDate: null,
        daysRemaining: 0,
        isTrialActive: false,
        isExpired: true,
        maxMembers: 0,
        currentMembers: 0,
        maxManagers: 0,
        currentManagers: 0,
        features: {
          CLUB_BATCH_MANAGEMENT: false,
          CLUB_ATTENDANCE: false,
          CLUB_FEE_TRACKING: false,
          CLUB_EXPENSE_KITTY: false,
          CLUB_LEADERBOARD: false,
          CLUB_MATCH_SCORING: false,
          CLUB_INVENTORY: false,
        },
      });
      setPlans([
        {
          planId: 101,
          planUuid: 'club-plan-uuid',
          planCode: 'CLUB_PLAN',
          name: 'Club Plan',
          description: 'Single sport club management with full access to all modules — members, attendance, matches, leaderboards, finances & inventory.',
          displayOrder: 1,
          monthlyPrice: 299,
          yearlyPrice: 2999,
          trialDays: 0,
          maxMembers: -1,
          maxManagers: -1,
          limits: { MAX_SPORTS: 1, MAX_MEMBERS: -1, MAX_MANAGERS: -1, MAX_BATCHES: -1, TRIAL_DAYS: 0 },
          features: {
            CLUB_BATCH_MANAGEMENT: true,
            CLUB_ATTENDANCE: true,
            CLUB_FEE_TRACKING: true,
            CLUB_EXPENSE_KITTY: true,
            CLUB_LEADERBOARD: true,
            CLUB_MATCH_SCORING: true,
            CLUB_INVENTORY: true,
            CLUB_PRIORITY_COURT: true,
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

  const handleSubscribe = async () => {
    setActionLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const updated = await ClubSubscriptionService.subscribe({
        organizationUuid: orgId,
        billingCycle,
        paymentReference: `WEB_CLUB_${Date.now()}`,
      });
      setEntitlements(updated);
      await useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'CLUB');
      if (updated?.pendingRequestStatus === 'PENDING') {
        setSuccessMessage(`Subscription request submitted for Admin Approval! Your pass will activate once verified.`);
      } else {
        setSuccessMessage(`Successfully activated Club Access Pass (${billingCycle === 'YEARLY' ? 'Annual' : 'Monthly'})!`);
      }
    } catch (err: any) {
      console.error('Subscription failed:', err);
      const msg = err?.data?.message || err?.message || 'Subscription payment simulation failed. Please try again.';
      setErrorMessage(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const activePlan = plans[0];
  const monthlyPrice = activePlan?.monthlyPrice ?? 299;
  const yearlyPrice = activePlan?.yearlyPrice ?? 2999;
  const currentPrice = billingCycle === 'YEARLY' ? yearlyPrice : monthlyPrice;

  const currentMembers = entitlements?.currentMembers ?? 0;
  const maxMembers = entitlements?.maxMembers ?? -1;
  const isUnlimitedMembers = maxMembers < 0;
  const memberUsagePercent = isUnlimitedMembers || maxMembers === 0 ? 0 : Math.min(100, Math.round((currentMembers / maxMembers) * 100));

  const daysRemaining = entitlements?.daysRemaining ?? 0;
  const isTrialActive = false;
  const isExpired = Boolean(entitlements?.isExpired);
  const isActivePaid = entitlements?.subscriptionStatus === 'ACTIVE' && !isExpired;

  return (
    <>
    {/* ── MOBILE VIEW (< md) — CLEAN COMPACT REDESIGN ── */}
    <div className="block md:hidden px-4 pt-4 pb-24 space-y-4 text-foreground">
      {/* ── Compact Header & Current Plan Card ────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black tracking-tight text-foreground truncate">
                Club Subscription
              </h1>
              <p className="text-[11px] text-text-muted truncate">
                {currentOrganization?.name || 'Club'} · Pass, quotas &amp; billing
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
              {isActivePaid ? 'Club Plan' : 'No Active Plan'}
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
            Requested <strong className="text-foreground">{entitlements.pendingPlanName || 'Club Plan'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your pass will activate once approved by Admin.
          </p>
        </div>
      )}

      {/* ── Compact 2×2 Quotas Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Members</span>
            <Users className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono text-foreground">{currentMembers}</span>
            <span className="text-[10px] text-text-muted font-mono truncate">
              / {isUnlimitedMembers ? 'Unlimited' : maxMembers === 0 ? 'Plan Req.' : maxMembers}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Sport</span>
            <Layers className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono text-foreground">1</span>
            <span className="text-[10px] text-text-muted font-mono">Sport</span>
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

      {/* ── Billing Cycle Toggle ──────────────────────────────────────────── */}
      <div className="pt-1 space-y-3">
        <div>
          <h2 className="text-sm font-black text-foreground">Club Plan</h2>
          <p className="text-[11px] text-text-muted">One simple plan with all club modules</p>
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

      {/* ── Stylish Membership Card (Matching Subscription Page) ─────────── */}
      <div
        className={`rounded-[28px] border bg-card overflow-hidden transition-all ${
          isActivePaid
            ? 'border-2 border-emerald-500'
            : 'border-primary/45 shadow-[0_14px_34px_-10px_var(--athlon-primary-glow,rgba(249,115,22,0.35))]'
        }`}
      >
        {/* Top Luxury Header */}
        <div className="relative p-5 pb-4.5 overflow-hidden bg-gradient-to-br from-zinc-900 via-neutral-900 to-stone-900 text-white">
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl pointer-events-none bg-primary/40" />
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent pointer-events-none" />

          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/30 flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4" />
                </div>
                <h3 style={{ color: '#ffffff' }} className="text-lg font-black tracking-tight leading-tight truncate">
                  Club Plan
                </h3>
              </div>

              {isActivePaid ? (
                <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-500 text-white">
                  <CheckCircle2 className="w-2.5 h-2.5" /> Active
                </span>
              ) : (
                <span
                  style={{ color: '#fde68a', backgroundColor: 'rgba(251, 191, 36, 0.18)', borderColor: 'rgba(253, 230, 138, 0.35)' }}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border backdrop-blur-md"
                >
                  All-in-One
                </span>
              )}
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="flex items-baseline gap-1">
                <span style={{ color: '#ffffff' }} className="text-3xl font-black font-mono tracking-tight leading-none">
                  ₹{currentPrice.toLocaleString('en-IN')}
                </span>
                <span style={{ color: 'rgba(255, 255, 255, 0.82)' }} className="text-xs font-bold">
                  {billingCycle === 'YEARLY' ? '/yr' : '/mo'}
                </span>
              </div>

              {billingCycle === 'YEARLY' && (
                <span
                  style={{ color: '#6ee7b7', backgroundColor: 'rgba(16, 185, 129, 0.18)', borderColor: 'rgba(110, 231, 183, 0.35)' }}
                  className="text-[9.5px] font-extrabold px-2.5 py-1 rounded-full border"
                >
                  ₹{Math.round(yearlyPrice / 12).toLocaleString('en-IN')}/mo
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Lower Body */}
        <div className="p-4 space-y-3.5 bg-card">
          <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2.5">
            <div className="flex-1 text-center px-2">
              <div className="text-xs font-black text-foreground">1 Sport</div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-text-muted mt-0.5">Sports</div>
            </div>
            <div className="flex-1 text-center px-2">
              <div className="text-xs font-black text-foreground">Unlimited</div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-text-muted mt-0.5">Members</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPlanDetailsModal(true)}
              className="px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-primary" />
              <span>Details</span>
            </button>

            {isActivePaid ? (
              <div className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-black flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Current Plan</span>
              </div>
            ) : entitlements?.pendingRequestStatus === 'PENDING' ? (
              <div className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Pending Approval</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSubscribe}
                disabled={actionLoading}
                className="flex-1 py-2.5 px-4 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-60"
              >
                <span>{actionLoading ? 'Submitting...' : 'Subscribe Now'}</span>
                {!actionLoading && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Plan Details Modal ───────────────────────────────────────────── */}
      {showPlanDetailsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setShowPlanDetailsModal(false)}
        >
          <div
            className="bg-card border border-border rounded-3xl w-full max-w-[380px] max-h-[85vh] overflow-y-auto shadow-2xl text-foreground animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 border-b border-border/70">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Plan Details</p>
                <h3 className="text-base font-black text-foreground truncate">Club Plan</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPlanDetailsModal(false)}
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
                    ₹{currentPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-semibold text-text-muted">
                    /{billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>

              <ul className="space-y-2 text-xs">
                {[
                  'Single Sport Club Management',
                  'Full Access to All Club Modules',
                  'Unlimited Members & Coordinators',
                  'Court Batch Slot Scheduling & Calendar',
                  'Member RSVP & Live Check-in Attendance',
                  'Shared Kitty & Expense Splitter',
                  'Member Fee Dues & Payment Tracking',
                  'Intra-Club Match Scoring & Leaderboard',
                  'Equipment Inventory & Feed Gallery',
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5 text-foreground/90 font-medium">
                    <div className="w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </div>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {isActivePaid ? (
                <div className="w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-black text-center">
                  Current Active Plan
                </div>
              ) : (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setShowPlanDetailsModal(false);
                    handleSubscribe();
                  }}
                  className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <span>Subscribe for ₹{currentPrice.toLocaleString('en-IN')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>

    {/* ── DESKTOP VIEW ── */}
    <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
      {successMessage && (
        <div className="px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {entitlements?.pendingRequestStatus === 'PENDING' && (
        <div className="px-4 py-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
          <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">Subscription Request Pending Approval</span>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
                Pending
              </span>
            </div>
            <p className="text-xs text-text-muted">
              Requested <strong className="text-foreground">{entitlements.pendingPlanName || 'Club Access Pass'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your current pass stays active until approved.
            </p>
          </div>
        </div>
      )}

      {/* Header & 3 Capacity KPI Pods */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                Subscription &amp; Club Pass
              </h1>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  isActivePaid
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                }`}
              >
                {isActivePaid ? `Active · ${daysRemaining}d Left` : 'Subscription Required'}
              </span>
            </div>
            <p className="text-sm text-text-muted mt-1">
              {currentOrganization?.name || 'Club'} — One all-inclusive pass for court batches, attendance, shared kitty, fees, and leaderboards.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-border/80 shrink-0">
            <button
              type="button"
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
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
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                billingCycle === 'YEARLY'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-foreground'
              }`}
            >
              <span>Annual</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  billingCycle === 'YEARLY'
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                Save 17%
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted">Member Roster</span>
              <span className="text-xs font-semibold text-primary tabular-nums">
                {isUnlimitedMembers ? 'Unlimited' : `${memberUsagePercent}%`}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold text-foreground">{currentMembers}</span>
              <span className="text-xs text-text-muted">
                / {isUnlimitedMembers ? 'Unlimited' : maxMembers === 0 ? 'Plan Required' : `${maxMembers} members`}
              </span>
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Sport Scope</p>
              <div className="flex items-baseline gap-1.5 tabular-nums mt-0.5">
                <span className="text-2xl font-bold text-foreground">1</span>
                <span className="text-xs text-text-muted">Single Sport</span>
              </div>
              <p className="text-[11px] text-text-muted mt-1">All club modules unlocked</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Plan Status</p>
              <div className="flex items-baseline gap-1.5 tabular-nums mt-0.5">
                <span className="text-2xl font-bold text-foreground">{daysRemaining}</span>
                <span className="text-xs text-text-muted">days left</span>
              </div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                {isActivePaid ? 'All modules unlocked' : 'Subscription required'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* All-in-One Plan Card */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs grid grid-cols-12 gap-6 items-center">
        <div className="col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
              All-in-One Plan
            </span>
            <span className="text-xs text-text-muted font-medium">No hidden tiers</span>
          </div>

          <div>
            <h2 className="text-xl font-bold text-foreground">Club Plan</h2>
            <p className="text-sm text-text-muted mt-1 leading-relaxed max-w-xl">
              Single sport club management with full access to all modules — members, daily attendance, match scoring, shared kitty expenses, finances, and live leaderboards.
            </p>
          </div>

          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-4xl font-bold text-foreground tabular-nums">₹{currentPrice.toLocaleString('en-IN')}</span>
            <span className="text-sm text-text-muted">
              {billingCycle === 'YEARLY' ? '/ year' : '/ month'}
            </span>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleSubscribe}
              disabled={actionLoading}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
            >
              {actionLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {isExpired
                      ? `Activate Pass · ₹${currentPrice}`
                      : `Subscribe for ₹${currentPrice} (${billingCycle === 'YEARLY' ? 'Annual' : 'Monthly'})`}
                  </span>
                </>
              )}
            </button>
            <p className="text-xs text-text-muted mt-2">
              Cancel anytime · Instant workspace activation
            </p>
          </div>
        </div>

        <div className="col-span-5 bg-surface/60 border border-border/70 rounded-xl p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Included in Club Plan
          </h3>
          <ul className="space-y-2.5 text-xs text-foreground">
            {[
              'Single Sport Club Management',
              'Full Access to All Club Modules',
              'Unlimited Members & Coordinators',
              'Court Batch Scheduling & Daily Attendance',
              'Shared Kitty & Expense Splitter',
              'Member Fee Dues & Payment Tracking',
              'Intra-Club Match Scoring & Leaderboard',
              'Equipment Inventory & Feed Gallery',
            ].map((feat) => (
              <li key={feat} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-primary" />
          <h3 className="text-base font-bold text-foreground">Frequently Asked Questions</h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            {
              q: 'What is included in the Club Plan?',
              a: `For ₹${monthlyPrice}/month (or ₹${yearlyPrice.toLocaleString('en-IN')}/year), your single-sport club gets full access to all modules including members, attendance, matches, leaderboards, finances, and inventory.`,
            },
            {
              q: 'How many sports does the Club Plan cover?',
              a: 'The Club Plan covers a single sport per club organization with no hidden tiers.',
            },
            {
              q: 'Are there any limits on members or admins?',
              a: 'No — the Club Plan includes unlimited active club members and coordinators.',
            },
            {
              q: 'Can members check attendance and expenses on mobile?',
              a: 'Yes — members can view sessions, mark RSVPs, inspect shared kitty transparency, and track leaderboard standings.',
            },
          ].map((faq, idx) => (
            <div
              key={faq.q}
              className="border border-border/70 rounded-xl p-4 bg-surface/50 hover:bg-surface/80 transition-colors cursor-pointer"
              onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                <span>{faq.q}</span>
                <span className="text-text-muted shrink-0">{openFaqIndex === idx ? '−' : '+'}</span>
              </div>
              {openFaqIndex === idx && (
                <p className="text-xs text-text-muted mt-2 leading-relaxed">{faq.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}

